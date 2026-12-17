"""Space Memory - servidor leve, gratuito e sem dependencias externas.

Funciona com Python 3.11+ (biblioteca padrao):
    python server/app.py

Variaveis de ambiente opcionais:
    PORT                  porta (predefinida: 8000)
    SPACE_MEMORY_DB       caminho da base SQLite
    RENDER_TOKEN          se definido, exige X-Render-Token (SPACE_MEMORY_TOKEN antigo = reserva)
    AI_API_URL            endpoint compativel com OpenAI /chat/completions
    AI_API_KEY            chave desse endpoint (nunca guardar no Git)
    AI_MODEL              nome do modelo externo

Sem IA externa, responde localmente com memoria da conversa, respostas
de vida, regras, skills e tarefas. Nunca repete a saudacao: o cabecalho
da app ja sauda o Joao uma vez.
"""
from __future__ import annotations

import json
import os
import re
import sqlite3
import threading
import unicodedata
import urllib.request
from collections import Counter
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent.parent
WEB_FILE = ROOT / "web" / "index.html"
APP_JS_FILE = ROOT / "web" / "app-v2.js"
SEED_FILE = ROOT / "data" / "seed.json"
DB_PATH = Path(os.environ.get("SPACE_MEMORY_DB", ROOT / "data" / "space_memory.db"))
_TOKENS=[t for t in (os.environ.get("RENDER_TOKEN","").strip(),os.environ.get("SPACE_MEMORY_TOKEN","").strip()) if t]
TOKEN = _TOKENS[0] if _TOKENS else ""
CHAT_LOCK = threading.Lock()
KINDS = {"memory", "skill", "rule", "task", "idea", "reference"}
STOP = {"a", "o", "e", "de", "do", "da", "em", "no", "na", "para", "por", "com", "que", "um", "uma", "os", "as", "ao", "se", "me", "te", "eu", "tu", "ele", "ela", "isto", "isso"}
STYLE_LOCK = (
    "ESTETICA EXATA SPACE MEMORY, NAO ALTERAR: mascote robo pequeno e redondo, "
    "cabeca e corpo brancos #FFFFFF num so bloco arredondado com contorno preto "
    "grosso e limpo, bone verde #65A30D com pala lima #A6F750, antena cinzenta "
    "fina com estrela lima #A6F750 na ponta, olhos pretos grandes e brilhantes "
    "com reflexo branco, bochechas rosa #FFB3A7, sorriso pequeno, lenco laranja "
    "#F58220 com sombra #D96C12 ao pescoco; fundo preto espacial #050505 com "
    "grelha subtil, estrelas brancas e lima e brilho lima suave; ilustracao "
    "vetorial limpa, cores planas, proporcoes iguais as da referencia, sem "
    "fotorealismo, sem 3D, sem personagens extra, sem texto extra, sem "
    "logotipos, sem marca de agua."
)


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKD", text or "")
    return "".join(c for c in text if not unicodedata.combining(c)).lower()


def tokenize(text: str) -> list[str]:
    return [w for w in re.findall(r"[a-z0-9]+", normalize(text)) if len(w) > 2 and w not in STOP]


def strip_greeting(text: str) -> str:
    t = re.sub(r"^(ola|olá|oi|bom dia|boa tarde|boa noite)(\s*,?\s*(joao|joão))?\s*[!.,:—-]*\s*", "", (text or "").strip(), flags=re.I)
    t = re.sub(r"^👋\s*", "", t)
    return t[:1].upper() + t[1:] if t else t


def classify(text: str) -> str:
    t = normalize(text)
    groups = {
        "conteudo": ["video", "youtube", "tiktok", "stickman", "roteiro", "thumbnail", "canal", "shorts"],
        "imagem": ["imagem", "desenha", "foto", "ilustracao", "prompt de imagem"],
        "codigo": ["codigo", "python", "github", "bug", "erro", "servidor", "site", "app"],
        "estudo": ["estuda", "explica", "aprende", "escola", "aula", "resumo"],
        "tarefas": ["tarefa", "lembra-me", "agenda", "plano", "organiza"],
        "treino_ia": ["kaggle", "treina", "dataset", "modelo", "fine-tuning", "lora"],
    }
    best, score = "geral", 0
    for name, words in groups.items():
        hits = sum(1 for w in words if w in t)
        if hits > score:
            best, score = name, hits
    return best


def relevance(query: str, item: dict) -> float:
    q = Counter(tokenize(query))
    if not q:
        return 0.0
    hay = Counter(tokenize(item.get("title", "") + " " + item.get("body", "") + " " + item.get("tags", "")))
    return sum(min(q[w], hay.get(w, 0)) for w in q) + float(item.get("score") or 0) * 0.05


def image_prompt(idea: str, reference: dict | None = None) -> dict:
    idea = (idea or "mascote no espaco com planetas").strip()
    ref = ""
    if reference:
        palette = ", ".join(str(c) for c in reference.get("palette", [])[:5])
        ref = (
            f" IMAGEM DE REFERENCIA ANEXA ({reference.get('count', 1)} ficheiro(s), "
            f"{reference.get('orientation', 'quadrada')}, cores dominantes {palette}): "
            "usa-a como fonte visual principal - preserva exatamente a pose, "
            "proporcoes, bone, antena com estrela, lenco, cores, contorno e "
            "composicao da referencia; muda apenas o que a cena pede; nao "
            "redesenhes o mascote noutro estilo. Anexa a referencia no Google "
            "Flow ou no Gemini (Nano Banana) e cola este prompt."
        )
    return {
        "idea": idea,
        "prompt_pt": f"{idea}. {STYLE_LOCK} Mascote centrado e grande, composicao vertical 9:16 salvo formato pedido na cena, espaco livre em baixo.{ref}",
        "prompt_en": f"{idea}. EXACT SPACE MEMORY AESTHETIC, DO NOT CHANGE: small round robot mascot, white #FFFFFF head and body in one rounded block with thick clean black outline, green #65A30D cap with lime #A6F750 brim, thin grey antenna with lime star on top, big shiny black eyes with white highlight, pink #FFB3A7 cheeks, small smile, orange #F58220 scarf with #D96C12 shadow; black space background #050505 with subtle grid, white and lime stars, soft lime glow; clean vector illustration, flat colours, same proportions as the reference, no photorealism, no 3D, no extra characters, no text, no logos, no watermark. Mascot centred and large, free space at the bottom." + (" Attached reference image: use it as the main visual source and preserve exactly its pose, proportions, cap, star antenna, scarf, colours, outline and composition; change only what the scene asks." if reference else ""),
        "negative": "blurry, deformed, extra limbs, extra characters, unreadable text, watermark, logo, photorealistic, 3d render, different mascot, different colours",
        "checklist": ["Mesmo robo: bone verde, antena com estrela, lenco laranja", "Cores exatas #FFFFFF #65A30D #A6F750 #F58220 #050505", "Referencia anexada no Flow/Nano Banana quando existir", "Sem texto extra nem marca de agua"],
    }


def db() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    con.executescript("""
    CREATE TABLE IF NOT EXISTS items(
      id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '', tags TEXT NOT NULL DEFAULT '', score REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS messages(
      id INTEGER PRIMARY KEY AUTOINCREMENT, client_id TEXT UNIQUE, role TEXT NOT NULL,
      body TEXT NOT NULL, intent TEXT NOT NULL DEFAULT 'geral', created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS feedback(
      id INTEGER PRIMARY KEY AUTOINCREMENT, message_id INTEGER, rating INTEGER NOT NULL,
      note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
    """)
    return con


def seed_if_empty(con: sqlite3.Connection) -> None:
    if con.execute("SELECT COUNT(*) FROM items").fetchone()[0] or not SEED_FILE.exists():
        return
    try:
        data = json.loads(SEED_FILE.read_text(encoding="utf-8"))
    except Exception:
        return
    for it in data.get("items", []):
        add_item(con, it.get("kind", "memory"), it.get("title", ""), it.get("body", ""), it.get("tags", ""))
    con.commit()


def add_item(con, kind, title, body="", tags="") -> int:
    kind = kind if kind in KINDS else "memory"
    cur = con.execute("INSERT INTO items(kind,title,body,tags,created_at,updated_at) VALUES(?,?,?,?,?,?)", (kind, title.strip()[:200], body.strip()[:8000], tags.strip()[:300], now(), now()))
    return int(cur.lastrowid)


def all_items(con) -> list[dict]:
    return [dict(r) for r in con.execute("SELECT * FROM items ORDER BY score DESC, id DESC")]


def relevant(con, query, limit=6) -> list[dict]:
    items = all_items(con)
    ranked = sorted(items, key=lambda it: relevance(query, it), reverse=True)
    picked = [it for it in ranked if relevance(query, it) > 0][:limit]
    rules = [it for it in items if it["kind"] == "rule"][:4]
    seen, out = set(), []
    for it in rules + picked:
        if it["id"] not in seen:
            seen.add(it["id"]); out.append(it)
    return out


def command(con, text: str) -> str | None:
    m = re.match(r"(?i)^(lembra|memoria|tarefa|regra|skill|ideia)\s*:\s*(.+)$", text.strip())
    if not m:
        m2 = re.match(r"(?i)^lembra que\s+(.+)$", text.strip())
        if not m2:
            return None
        body = m2.group(1).strip()
        add_item(con, "memory", body[:80], body, classify(body))
        con.commit()
        return f"Guardado na memoria: {body}"
    kind = {"lembra": "memory", "memoria": "memory", "tarefa": "task", "regra": "rule", "skill": "skill", "ideia": "idea"}[normalize(m.group(1))]
    body = m.group(2).strip()
    add_item(con, kind, body[:80], body, classify(body))
    con.commit()
    return f"Guardado como {kind}: {body}"


def life_reply(text: str, items: list[dict], history: list[dict] | None = None) -> str | None:
    t = normalize(text).strip(" !.,")
    history = history or []
    user_texts = [str(m.get("text") or m.get("body") or "") for m in history if m.get("role") == "user"]
    memories = [it for it in items if it["kind"] == "memory"]
    if re.fullmatch(r"(ola|oi|bom dia|boa tarde|boa noite)(,? joao)?", t) or t.startswith("ola quem es"):
        return "Estou aqui, Joao. Como estas hoje - e o que queres fazer?"
    if "como estas" in t or "tudo bem" in t:
        return "Estou pronto para te ajudar. E tu, como estas hoje, a serio?"
    if "o que sabes" in t and ("mim" in t or "vida" in t):
        if memories:
            return "Do que me disseste e guardei:\n" + "\n".join(f"- {it['body'][:220]}" for it in memories[:10]) + "\nSe alguma coisa mudou, diz-me e eu atualizo."
        return "Ainda nao guardei factos sobre a tua vida. Conta-me onde vives, o que fazes, do que gostas e o que queres alcancar - eu memorizo."
    if "o que falamos" in t or "resume" in t and "conversa" in t:
        prev = [x for x in user_texts[-7:] if normalize(x) != t]
        if prev:
            return "Na nossa conversa falaste disto:\n" + "\n".join(f"- {x[:180]}" for x in prev) + "\nQueres continuar algum destes assuntos?"
        return "Ainda falamos pouco nesta conversa. Diz-me por onde queres comecar."
    if "cansad" in t or "exausto" in t or "sem energia" in t:
        return "Isso pesa, Joao. Agua, uma pausa curta sem ecra e, se puderes, 20 minutos de descanso. O cansaco e mais do corpo, da cabeca ou de dormir mal?"
    if "triste" in t or "em baixo" in t or "sinto-me mal" in t:
        return "Lamento que estejas assim. Nao tens de carregar isso sozinho. Queres contar-me o que aconteceu, ou pensamos juntos num passo pequeno para hoje? Se alguma vez sentires que podes magoar-te, procura ajuda imediata junto de alguem de confianca ou dos servicos de emergencia."
    if "ansios" in t or "stress" in t or "preocupad" in t:
        return "Vamos abrandar: o que esta sob o teu controlo hoje, e o que nao esta? Diz-me a preocupacao principal numa frase e tratamos dela passo a passo."
    if "dormi mal" in t or "insonia" in t or "nao consigo dormir" in t:
        return "Dormir mal estraga o dia seguinte. Hoje: luz do dia, menos cafeina a tarde e ecras fora da cama. Ha quanto tempo isto anda assim?"
    if "feliz" in t or "contente" in t or "correu bem" in t or "consegui" in t:
        return "Boa, Joao. O que correu bem e o que fizeste para isso acontecer? Assim repetimos a receita."
    if "sem motivacao" in t or "procrastin" in t:
        return "Motivacao costuma vir depois de comecar. Escolhe a versao de 5 minutos da tarefa. Qual e a tarefa que estas a adiar?"
    if "nao sei o que fazer" in t or "ajuda-me a decidir" in t:
        return "Vamos decidir com calma: diz-me as opcoes, o que ganhas e perdes em cada uma, e o que a tua vida precisa mais agora."
    if "mudar de vida" in t or "melhorar a minha vida" in t or "habitos" in t or "rotina" in t:
        return "Mudanca que dura e pequena e repetida: escolhe uma area - sono, corpo, trabalho, dinheiro ou relacoes - e um habito de 10 minutos por dia durante uma semana. Qual atacamos primeiro?"
    if "obrigado" in t:
        return "De nada, Joao. Estou aqui para o proximo passo."
    if t in ("adeus", "ate logo"):
        return "Ate ja, Joao. A conversa e as memorias ficam guardadas."
    return None


def local_reply(text: str, items: list[dict], history: list[dict] | None = None) -> str:
    life = life_reply(text, items, history)
    if life:
        return life
    intent = classify(text)
    useful = [it for it in items if it["kind"] != "rule"][:4]
    lines = []
    if intent == "conteudo":
        lines += ["Plano rapido de conteudo:", "1. Gancho nos primeiros 2 segundos (pergunta ou conflito).", "2. Uma ideia por video, cenas curtas.", "3. Final com pergunta para comentarios.", "4. Titulo curto + thumbnail com 2-3 palavras."]
    elif intent == "imagem":
        p = image_prompt(text)
        lines += ["Prompt de imagem pronto (estetica exata, para Flow/Nano Banana):", p["prompt_pt"], "", "English:", p["prompt_en"]]
    elif intent == "codigo":
        lines += ["Vamos por passos pequenos:", "1. Reproduzir o problema.", "2. Isolar a causa (mensagem de erro exacta).", "3. Corrigir so o necessario.", "4. Testar no telemovel e guardar no GitHub."]
    elif intent == "treino_ia":
        lines += ["Treino gratuito: usa training/kaggle_train.py no Kaggle.", "Comeca pelo classificador leve (intencao/feedback), exporta o modelo e so depois tenta fine-tuning de um modelo pequeno com LoRA."]
    elif intent == "tarefas":
        lines += ["Organiza assim: escreve 'tarefa: ...' para guardar, e escolhe no maximo 3 tarefas para hoje."]
    else:
        lines += ["Percebi. Vou usar a nossa conversa, a tua memoria e as regras guardadas para responder de forma pratica e directa."]
    if useful:
        lines += ["", "Da tua memoria/skills:"] + [f"- {it['title']}: {it['body'][:220]}" for it in useful]
    lines += ["", "Dica: escreve 'lembra que ...', 'tarefa: ...', 'regra: ...' ou 'ideia: ...' para eu guardar."]
    return strip_greeting("\n".join(lines))


def external_reply(text: str, items: list[dict], history: list[dict] | None = None) -> str | None:
    url, key, model = os.environ.get("AI_API_URL"), os.environ.get("AI_API_KEY"), os.environ.get("AI_MODEL")
    if not (url and key and model):
        return None
    context = "\n".join(f"[{it['kind']}] {it['title']}: {it['body']}" for it in items)
    messages = [{"role": "system", "content": "Es o Space Memory, assistente pessoal do Joao, em portugues de Portugal. A saudacao ja foi feita no cabecalho da app: nunca comeces com Ola, Bom dia ou outra saudacao, e nao a repitas em mensagens seguintes. Usa o historico da conversa e a memoria para responder sobre a vida do Joao de forma pratica, curta e honesta, sem inventar factos. Memoria:\n" + context}]
    for m in (history or [])[-12:]:
        role = "user" if m.get("role") == "user" else "assistant"
        body = str(m.get("text") or m.get("body") or "")[:2000]
        if body:
            messages.append({"role": role, "content": body})
    messages.append({"role": "user", "content": text})
    payload = {"model": model, "messages": messages, "temperature": 0.6}
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + key})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            data = json.loads(r.read().decode())
        return strip_greeting(data["choices"][0]["message"]["content"].strip())
    except Exception:
        return None


def analysis_payload(con) -> dict:
    items = all_items(con)
    fb = [r[0] for r in con.execute("SELECT rating FROM feedback")]
    tags = Counter(t.strip() for it in items for t in it["tags"].split(",") if t.strip())
    return {"counts": dict(Counter(it["kind"] for it in items)), "top_tags": tags.most_common(10),
            "feedback_positive_pct": round(100 * sum(1 for x in fb if x > 0) / len(fb), 1) if fb else None,
            "suggestions": ["Guardar 3 tarefas maximo por dia", "Dar feedback as respostas para treinar no Kaggle", "Exportar a memoria semanalmente"]}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_json(self, obj, status=200):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Render-Token, X-Space-Token, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers(); self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_json({"ok": True})

    def authorized(self):
        if not TOKEN:
            return True
        raw=(self.headers.get("X-Render-Token") or self.headers.get("X-Space-Token") or "").strip()
        return bool(raw) and raw in _TOKENS or any(self.headers.get("Authorization")=="Bearer "+t for t in _TOKENS)

    def read_json(self):
        try:
            return json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        except Exception:
            return {}

    def send_file(self, path: Path, content_type: str):
        body = path.read_bytes() if path.exists() else b"Space Memory"
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers(); self.wfile.write(body)

    def do_GET(self):
        path = urlparse(self.path).path
        if path in ("/", "/index.html"):
            return self.send_file(WEB_FILE, "text/html; charset=utf-8")
        if path == "/app-v2.js":
            return self.send_file(APP_JS_FILE, "text/javascript; charset=utf-8")
        if path == "/api/health":
            return self.send_json({"ok": True, "service": "space-memory", "time": now(), "external_ai": bool(os.environ.get("AI_API_URL"))})
        if not self.authorized():
            return self.send_json({"error": "unauthorized"}, 401)
        con = db(); seed_if_empty(con)
        if path == "/api/state":
            msgs = [dict(r) for r in con.execute("SELECT * FROM messages ORDER BY id DESC LIMIT 60")][::-1]
            return self.send_json({"items": all_items(con), "messages": msgs})
        if path == "/api/analysis":
            return self.send_json(analysis_payload(con))
        if path == "/api/export":
            return self.send_json({"exported_at": now(), "items": all_items(con),
                "messages": [dict(r) for r in con.execute("SELECT * FROM messages ORDER BY id")],
                "feedback": [dict(r) for r in con.execute("SELECT * FROM feedback ORDER BY id")]})
        return self.send_json({"error": "not_found"}, 404)

    def do_DELETE(self):
        if not self.authorized():
            return self.send_json({"error": "unauthorized"}, 401)
        q = parse_qs(urlparse(self.path).query)
        con = db()
        con.execute("DELETE FROM items WHERE id=?", (q.get("id", [0])[0],)); con.commit()
        return self.send_json({"ok": True})

    def do_POST(self):
        path = urlparse(self.path).path
        if not self.authorized():
            return self.send_json({"error": "unauthorized"}, 401)
        data = self.read_json(); con = db(); seed_if_empty(con)
        if path == "/api/items":
            iid = add_item(con, data.get("kind", "memory"), data.get("title", ""), data.get("body", ""), data.get("tags", ""))
            con.commit(); return self.send_json({"ok": True, "id": iid})
        if path == "/api/feedback":
            rating = 1 if int(data.get("rating", 0)) > 0 else -1
            con.execute("INSERT INTO feedback(message_id,rating,note,created_at) VALUES(?,?,?,?)", (data.get("message_id"), rating, str(data.get("note", ""))[:500], now()))
            con.commit(); return self.send_json({"ok": True})
        if path == "/api/image-prompt":
            reference = data.get("reference") if isinstance(data.get("reference"), dict) else None
            return self.send_json(image_prompt(str(data.get("idea", "")), reference))
        if path == "/api/import":
            n = 0
            for it in data.get("items", []):
                add_item(con, it.get("kind", "memory"), it.get("title", ""), it.get("body", ""), it.get("tags", "")); n += 1
            con.commit(); return self.send_json({"ok": True, "imported": n})
        if path == "/api/analysis":
            return self.send_json(analysis_payload(con))
        if path == "/api/chat":
            text = str(data.get("message") or data.get("text") or "").strip()[:4000]
            if not text:
                return self.send_json({"error": "empty_message"}, 400)
            client_id = str(data.get("client_id") or "")[:100] or None
            client_history = data.get("history") if isinstance(data.get("history"), list) else []
            with CHAT_LOCK:
                if client_id:
                    old = con.execute("SELECT id FROM messages WHERE client_id=? AND role='assistant'", (client_id + ":a",)).fetchone()
                    if old:
                        row = con.execute("SELECT * FROM messages WHERE id=?", (old[0],)).fetchone()
                        return self.send_json({"reply": strip_greeting(row["body"]), "message_id": row["id"], "deduplicated": True})
                db_history = [{"role": r["role"], "text": r["body"]} for r in con.execute("SELECT role, body FROM messages ORDER BY id DESC LIMIT 12")][::-1]
                history = client_history[-12:] if client_history else db_history
                intent = classify(text)
                con.execute("INSERT OR IGNORE INTO messages(client_id,role,body,intent,created_at) VALUES(?,?,?,?,?)", (client_id, "user", text, intent, now()))
                reply = command(con, text)
                if reply is None:
                    items = relevant(con, text)
                    reply = external_reply(text, items, history) or local_reply(text, items, history)
                reply = strip_greeting(reply) or "Estou aqui."
                cur = con.execute("INSERT OR IGNORE INTO messages(client_id,role,body,intent,created_at) VALUES(?,?,?,?,?)", ((client_id + ":a") if client_id else None, "assistant", reply, intent, now()))
                con.commit()
                return self.send_json({"reply": reply, "intent": intent, "message_id": cur.lastrowid})
        return self.send_json({"error": "not_found"}, 404)


def main():
    port = int(os.environ.get("PORT", "8000"))
    con = db(); seed_if_empty(con); con.close()
    print(f"Space Memory em http://0.0.0.0:{port}")
    ThreadingHTTPServer(("0.0.0.0", port), Handler).serve_forever()


if __name__ == "__main__":
    main()
