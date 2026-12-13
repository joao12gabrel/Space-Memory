"""Space Memory API — servidor próprio, gratuito, só biblioteca padrão Python.

Endpoints:
  GET  /health      estado + provedores configurados
  POST /chat        {messages:[{role,content}]} ou {message:"..."}
  POST /image       {prompt:"..."} -> {url}
  GET  /references  lista referências de vídeo guardadas
  POST /references  {url,title,author,theme,notes}
  POST /learn       {kind, text, context} feedback/aprendizagens
  GET  /export      dataset de destilação (referências+aprendizagens)

Chaves SÓ por variáveis de ambiente (nunca no código/Git):
  GROQ_API_KEY, OPENROUTER_API_KEY, GEMINI_API_KEY (opcionais)
  SPACE_MEMORY_TOKEN (opcional: exige header X-Space-Token)
  PORT, API_STORE (ficheiro JSON de dados)
Sem chaves, /chat usa LLM7 anónimo gratuito. Nunca inventa respostas:
se todos os provedores falharem devolve 502 com o erro.
"""
from __future__ import annotations
import base64, hashlib, json, os, re, threading, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STORE = Path(os.environ.get("API_STORE", ROOT / "data" / "api_store.json"))
TOKEN = os.environ.get("SPACE_MEMORY_TOKEN", "")
LOCK = threading.Lock()
PROVIDERS = [
    ("groq", "https://api.groq.com/openai/v1/chat/completions",
     os.environ.get("GROQ_API_KEY", ""), "llama-3.3-70b-versatile", "Llama 3.3 70B (Groq)"),
    ("openrouter", "https://openrouter.ai/api/v1/chat/completions",
     os.environ.get("OPENROUTER_API_KEY", ""), "nvidia/nemotron-3-ultra-550b-a55b:free",
     "Nemotron 3 Ultra free (OpenRouter)"),
    ("gemini", "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
     os.environ.get("GEMINI_API_KEY", ""), "gemini-2.5-flash", "Gemini 2.5 Flash (Google)"),
    ("llm7", "https://api.llm7.io/v1/chat/completions", "", "gpt-oss:20b", "gpt-oss:20b (LLM7)"),
]

def now(): return datetime.now(timezone.utc).isoformat(timespec="seconds")
def load_store():
    try: return json.loads(STORE.read_text(encoding="utf-8"))
    except Exception: return {"references": [], "learnings": []}
def save_store(data):
    STORE.parent.mkdir(parents=True, exist_ok=True)
    tmp = STORE.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(STORE)

def call_provider(url, key, model, messages):
    body = json.dumps({"model": model, "messages": messages}).encode()
    req = urllib.request.Request(url, data=body, headers={
        "Content-Type": "application/json",
        **({"Authorization": "Bearer " + key} if key else {})})
    with urllib.request.urlopen(req, timeout=25) as r:
        j = json.loads(r.read().decode("utf-8"))
    txt = j["choices"][0]["message"]["content"]
    if not txt or not txt.strip(): raise ValueError("resposta vazia")
    return txt.strip()

def chat(messages):
    errors = []
    for name, url, key, model, label in PROVIDERS:
        if name != "llm7" and not key: continue
        try: return {"text": call_provider(url, key, model, messages), "model": label, "provider": name}
        except Exception as e: errors.append(f"{name}: {e}")
    raise RuntimeError("nenhum provedor respondeu (" + "; ".join(errors) + ")")

def _img_post(url, key, payload, timeout=110):
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={
        "Content-Type": "application/json", "Authorization": "Bearer " + key})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            body, ctype = r.read(), r.headers.get_content_type()
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", "replace")[:300]
        raise RuntimeError(f"HTTP {e.code} {detail}")
    if ctype.startswith("image/"):
        return "data:" + ctype + ";base64," + base64.b64encode(body).decode()
    try:
        j=json.loads(body.decode("utf-8","replace"))
        img=(j.get("result") or {}).get("image") or j.get("image")
        if img: return "data:image/png;base64," + img
    except Exception: pass
    raise RuntimeError(f"resposta sem imagem ({ctype}): {body[:200]!r}")

_IMG_CACHE={}
def image_route(prompt, seed=0, cf_account="", cf_token="", hf_key="", quality="eco"):
    """Imagem económica por omissão. Leonardo Phoenix 1024/25 passos custava
    ~2370 neurons (só ~4/dia nos 10000 grátis). Eco tenta SDXL-Lightning
    768/4 passos e modelos SD baratos; se estiverem descontinuados, Phoenix
    512/12 passos (~650 neurons, ~15/dia). Alta = Phoenix 1024/25.
    Cache em memória: mesmo prompt+qualidade não gasta outra vez."""
    quality = quality if quality in ("eco","alta") else "eco"
    cf_account = cf_account or os.environ.get("CLOUDFLARE_ACCOUNT_ID", "")
    cf_token = cf_token or os.environ.get("CLOUDFLARE_API_TOKEN", "")
    hf_key = hf_key or os.environ.get("HF_TOKEN", "")
    key=hashlib.sha256((quality+"|"+prompt.strip().lower()).encode()).hexdigest()
    if key in _IMG_CACHE:
        return {**_IMG_CACHE[key], "cached": True, "neuronsEstimate": 0}
    errors=[]
    def done(url,model,neurons):
        out={"url":url,"model":model,"quality":quality,"neuronsEstimate":neurons,
             "quota":"10000 neurons/dia grátis; repõe às 00:00 UTC","cached":False}
        if len(_IMG_CACHE)>=20:_IMG_CACHE.pop(next(iter(_IMG_CACHE)))
        _IMG_CACHE[key]=out;return out
    if cf_account and cf_token and re.fullmatch(r"[A-Za-z0-9_-]{8,64}", cf_account):
        base="https://api.cloudflare.com/client/v4/accounts/"+cf_account+"/ai/run/"
        tries=[]
        if quality=="alta":
            tries=[("@cf/leonardo/phoenix-1.0",{"prompt":prompt,"width":1024,"height":1024,"num_steps":25},"Leonardo Phoenix alta 1024 (Cloudflare)",2370)]
        else:
            tries=[
             ("@cf/bytedance/stable-diffusion-xl-lightning",{"prompt":prompt,"width":768,"height":768,"num_steps":4,"guidance":1.5},"SDXL-Lightning eco 768/4 passos (Cloudflare)",0),
             ("@cf/lykon/dreamshaper-8-lcm",{"prompt":prompt,"width":768,"height":768,"num_steps":8,"guidance":2},"DreamShaper LCM eco (Cloudflare)",0),
             ("@cf/stabilityai/stable-diffusion-xl-base-1.0",{"prompt":prompt,"width":768,"height":768,"num_steps":12},"SDXL eco 768/12 passos (Cloudflare)",0),
             ("@cf/leonardo/phoenix-1.0",{"prompt":prompt,"width":512,"height":512,"num_steps":12},"Leonardo Phoenix eco 512/12 passos (Cloudflare)",650)]
        for model,payload,label,neurons in tries:
            try:return done(_img_post(base+model,cf_token,payload),label,neurons)
            except Exception as e:errors.append(f"{label}: {e}")
    if hf_key:
        try:
            url=_img_post("https://router.huggingface.co/hf-inference/models/stabilityai/stable-diffusion-3-medium-diffusers",hf_key,{"inputs":prompt})
            return done(url,"Stable Diffusion 3 Medium (Hugging Face)",0)
        except Exception as e:errors.append(f"Hugging Face: {e}")
    raise RuntimeError("imagem real falhou ("+("; ".join(errors) or "sem chaves Cloudflare/HF")+")")

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Space-Token")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Content-Length", str(len(body))); self.end_headers()
        self.wfile.write(body)
    def do_OPTIONS(self): self.send_json(200, {"ok": True})
    def authorized(self):
        return not TOKEN or self.headers.get("X-Space-Token") == TOKEN
    def body_json(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > 200_000: raise ValueError("pedido demasiado grande")
        data = json.loads(self.rfile.read(n).decode("utf-8") or "{}") if n else {}
        if not isinstance(data, dict): raise ValueError("JSON tem de ser um objeto")
        return data
    def do_GET(self):
        p = self.path.split("?")[0]
        if p in ("/", "/health"):
            return self.send_json(200, {"ok": True, "service": "Space Memory API", "version": 1,
                "providers": {n: bool(k) or n == "llm7" for n, _, k, _, _ in PROVIDERS},
                "endpoints": ["/health", "/chat", "/image", "/references", "/learn", "/export"]})
        if not self.authorized(): return self.send_json(401, {"error": "token inválido"})
        if p == "/references":
            with LOCK: return self.send_json(200, {"references": load_store()["references"]})
        if p == "/export":
            with LOCK: data = load_store()
            return self.send_json(200, {"exportedAt": now(), **data})
        return self.send_json(404, {"error": "endpoint não existe"})
    def do_POST(self):
        p = self.path.split("?")[0]
        if not self.authorized(): return self.send_json(401, {"error": "token inválido"})
        try: data = self.body_json()
        except Exception: return self.send_json(400, {"error": "JSON inválido ou demasiado grande"})
        try:
            if p == "/chat":
                msgs = data.get("messages") or [{"role": "user", "content": str(data.get("message", ""))}]
                if (not isinstance(msgs, list) or len(msgs) > 40 or
                        any(not isinstance(m, dict) or not isinstance(m.get("content"), str) for m in msgs)):
                    return self.send_json(400, {"error": "messages inválidas"})
                msgs = [{"role": str(m.get("role", "user"))[:20], "content": m["content"][:8000]} for m in msgs]
                if not msgs or not msgs[-1]["content"].strip():
                    return self.send_json(400, {"error": "mensagem vazia"})
                return self.send_json(200, chat(msgs))
            if p == "/image":
                prompt = str(data.get("prompt", "")).strip()
                if not prompt: return self.send_json(400, {"error": "prompt vazio"})
                try: seed = int(data.get("seed", 0))
                except (TypeError, ValueError): return self.send_json(400, {"error": "seed inválida"})
                return self.send_json(200, image_route(prompt[:500], seed,
                    str(data.get("cfAccount", ""))[:64],
                    str(data.get("cfToken", ""))[:300],
                    str(data.get("hfKey", ""))[:300], str(data.get("quality","eco"))[:10]))
            if p == "/references":
                ref = {k: str(data.get(k, ""))[:500] for k in ("url", "title", "author", "theme", "notes")}
                if not ref["url"].startswith(("http://", "https://")):
                    return self.send_json(400, {"error": "url tem de ser http(s)"})
                ref["addedAt"] = now()
                with LOCK:
                    s = load_store(); s["references"]=(s["references"]+[ref])[-500:]; save_store(s)
                return self.send_json(201, {"saved": ref})
            if p == "/learn":
                item = {"kind": str(data.get("kind", "feedback"))[:50],
                        "text": str(data.get("text", ""))[:2000],
                        "context": str(data.get("context", ""))[:2000], "addedAt": now()}
                if not item["text"]: return self.send_json(400, {"error": "text em falta"})
                with LOCK:
                    s = load_store(); s["learnings"]=(s["learnings"]+[item])[-1000:]; save_store(s)
                return self.send_json(201, {"saved": item})
            return self.send_json(404, {"error": "endpoint não existe"})
        except RuntimeError as e:
            return self.send_json(502, {"error": str(e)})
        except Exception as e:
            return self.send_json(500, {"error": str(e)})

if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    print(f"Space Memory API em http://0.0.0.0:{port}")
    ThreadingHTTPServer(("0.0.0.0", port), Handler).serve_forever()
