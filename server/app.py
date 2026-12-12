"""Space Memory - servidor leve, gratuito e sem dependencias externas.

Funciona com Python 3.11+ (biblioteca padrao):
    python server/app.py

Variaveis de ambiente opcionais:
    PORT                  porta (predefinida: 8000)
    SPACE_MEMORY_DB       caminho da base SQLite
    SPACE_MEMORY_TOKEN    se definido, exige cabecalho X-Space-Token
    AI_API_URL            endpoint compativel com OpenAI /chat/completions
    AI_API_KEY            chave desse endpoint (nunca guardar no Git)
    AI_MODEL              nome do modelo externo

Sem IA externa, responde localmente com memoria, regras, skills e tarefas.
Os pedidos de conversa sao processados um de cada vez (fila sequencial),
para funcionar bem em telemoveis e servidores pequenos/gratuitos.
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
SEED_FILE = ROOT / "data" / "seed.json"
DB_PATH = Path(os.environ.get("SPACE_MEMORY_DB", ROOT / "data" / "space_memory.db"))
TOKEN = os.environ.get("SPACE_MEMORY_TOKEN", "")
CHAT_LOCK = threading.Lock()
KINDS = {"memory", "skill", "rule", "task", "idea", "reference"}
STOP = {"a", "o", "e", "de", "do", "da", "em", "no", "na", "para", "por", "com", "que", "um", "uma", "os", "as", "ao", "se", "me", "te", "eu", "tu", "ele", "ela", "isto", "isso"}


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKD", text or "")
    return "".join(c for c in text if not unicodedata.combining(c)).lower()


def tokenize(text: str) -> list[str]:
    return [w for w in re.findall(r"[a-z0-9]+", normalize(text)) if len(w) > 2 and w not in STOP]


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


def image_prompt(idea: str) -> dict:
    idea = (idea or "uma aventura no espaco").strip()
    return {
        "idea": idea,
        "prompt_pt": f"Ilustracao simples e expressiva: {idea}. Personagens stickman claros, fundo limpo, cores vivas, composicao vertical 9:16, sem texto, sem marcas de agua.",
        "prompt_en": f"Simple expressive illustration: {idea}. Clear stickman characters, clean background, vivid colours, vertical 9:16 composition, no text, no watermark.",
        "negative": "blurry, deformed hands, extra limbs, unreadable text, watermark, logo",
        "checklist": ["Uma ideia por imagem", "Personagem grande e legivel no telemovel", "Contraste forte", "Sem texto dentro da imagem"],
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
        return None
    kind = {"lembra": "memory", "memoria": "memory", "tarefa": "task", "regra": "rule", "skill": "skill", "ideia": "idea"}[normalize(m.group(1))]
    body = m.group(2).strip()
    add_item(con, kind, body[:80], body, classify(body))
    con.commit()
    return f"Guardado como {kind}: {body}"


def local_reply(text: str, items: list[dict]) -> str:
    intent = classify(text)
    useful = [it for it in items if it["kind"] != "rule"][:4]
    lines = []
    if intent == "conteudo":
        lines += ["Plano rapido de conteudo:", "1. Gancho nos primeiros 2 segundos (pergunta ou conflito).", "2. Uma ideia por video, cenas curtas stickman.", "3. Final com pergunta para comentarios.", "4. Titulo curto + thumbnail com 2-3 palavras."]
    elif intent == "imagem":
        p = image_prompt(text)
        lines += ["Prompt de imagem pronto:", p["prompt_pt"], "", "English:", p["prompt_en"]]
    elif intent == "codigo":
        lines += ["Vamos por passos pequenos:", "1. Reproduzir o problema.", "2. Isolar a causa (mensagem de erro exacta).", "3. Corrigir so o necessario.", "4. Testar no telemovel e guardar no GitHub."]
    elif intent == "treino_ia":
        lines += ["Treino gratuito: usa training/kaggle_train.py no Kaggle.", "Comeca pelo classificador leve (intencao/feedback), exporta o modelo e so depois tenta fine-tuning de um modelo pequeno com LoRA."]
    elif intent == "tarefas":
        lines += ["Organiza assim: escreve 'tarefa: ...' para guardar, e escolhe no maximo 3 tarefas para hoje."]
    else:
        lines += ["Percebi. Vou usar a tua memoria e regras guardadas para responder de forma pratica e directa."]
    if useful:
        lines += ["", "Da tua memoria/skills:"] + [f"- {it['title']}: {it['body'][:220]}" for it in useful]
    lines += ["", "Dica: escreve 'lembra: ...', 'tarefa: ...', 'regra: ...' ou 'ideia: ...' para eu guardar."]
    return "\n".join(lines)


def external_reply(text: str, items: list[dict]) -> str | None:
    url, key, model = os.environ.get("AI_API_URL"), os.environ.get("AI_API_KEY"), os.environ.get("AI_MODEL")
    if not (url and key and model):
        return None
    context = "\n".join(f"[{it['kind']}] {it['title']}: {it['body']}" for it in items)
    payload = {"model": model, "messages": [
        {"role": "system", "content": "Es o Space Memory, assistente pessoal em portugues de Portugal. Responde de forma pratica, curta e honesta. Nunca inventes que viste a internet. Usa esta memoria:\n" + context},
        {"role": "user", "content": text}], "temperature": 0.6}
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + key})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            data = json.loads(r.read().decode())
        return data["choices"][0]["message"]["content"].strip()
    except Exception:
        return None  # cai para a resposta local; nunca bloqueia o utilizador


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_json(self, obj, status=200):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Space-Token, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers(); self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_json({"ok": True})

    def authorized(self):
        if not TOKEN:
            return True
        return self.headers.get("X-Space-Token") == TOKEN or self.headers.get("Authorization") == "Bearer " + TOKEN

    def read_json(self):
        try:
            return json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        except Exception:
            return {}

    def do_GET(self):
        path = urlparse(self.path).path
        if path in ("/", "/index.html"):
            body = WEB_FILE.read_bytes() if WEB_FILE.exists() else b"Space Memory"
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body); return
        if path == "/api/health":
            return self.send_json({"ok": True, "service": "space-memory", "time": now(), "external_ai": bool(os.environ.get("AI_API_URL"))})
        if not self.authorized():
            return self.send_json({"error": "unauthorized"}, 401)
        con = db(); seed_if_empty(con)
        if path == "/api/state":
            msgs = [dict(r) for r in con.execute("SELECT * FROM messages ORDER BY id DESC LIMIT 60")][::-1]
            return self.send_json({"items": all_items(con), "messages": msgs})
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
            return self.send_json(image_prompt(str(data.get("idea", ""))))
        if path == "/api/import":
            n = 0
            for it in data.get("items", []):
                add_item(con, it.get("kind", "memory"), it.get("title", ""), it.get("body", ""), it.get("tags", "")); n += 1
            con.commit(); return self.send_json({"ok": True, "imported": n})
        if path == "/api/analysis":
            items = all_items(con)
            fb = [r[0] for r in con.execute("SELECT rating FROM feedback")]
            tags = Counter(t.strip() for it in items for t in it["tags"].split(",") if t.strip())
            return self.send_json({"counts": Counter(it["kind"] for it in items), "top_tags": tags.most_common(10),
                "feedback_positive_pct": round(100 * sum(1 for x in fb if x > 0) / len(fb), 1) if fb else None,
                "suggestions": ["Guardar 3 tarefas maximo por dia", "Dar feedback as respostas para treinar no Kaggle", "Exportar a memoria semanalmente"]})
        if path == "/api/chat":
            text = str(data.get("message", "")).strip()[:4000]
            if not text:
                return self.send_json({"error": "empty_message"}, 400)
            client_id = str(data.get("client_id") or "")[:100] or None
            with CHAT_LOCK:  # um pedido de cada vez: estavel em telemovel/servidor gratis
                if client_id:
                    old = con.execute("SELECT id FROM messages WHERE client_id=? AND role='assistant'", (client_id + ":a",)).fetchone()
                    if old:
                        row = con.execute("SELECT * FROM messages WHERE id=?", (old[0],)).fetchone()
                        return self.send_json({"reply": row["body"], "message_id": row["id"], "deduplicated": True})
                intent = classify(text)
                con.execute("INSERT OR IGNORE INTO messages(client_id,role,body,intent,created_at) VALUES(?,?,?,?,?)", (client_id, "user", text, intent, now()))
                reply = command(con, text)
                if reply is None:
                    items = relevant(con, text)
                    reply = external_reply(text, items) or local_reply(text, items)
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
