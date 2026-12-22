"""Space Memory API — servidor próprio, gratuito, só biblioteca padrão Python.

Endpoints:
  GET  /health      estado + provedores configurados
  POST /chat        {messages:[{role,content}]} ou {message:"..."}
  POST /nvidia/chat {messages:[...]} + Authorization Bearer nvapi- (proxy CORS, chave não guardada)
  POST /meta-image  {prompt,spentImages,capImages,capEurCents} + Authorization Bearer <chave Meta> (pago, teto 200/€2, chave não guardada)
  POST /image       {prompt:"..."} -> {url}
  GET  /references  lista referências de vídeo guardadas
  POST /references  {url,title,author,theme,notes}
  POST /learn       {kind, text, context} feedback/aprendizagens
  GET  /export      dataset de destilação (referências+aprendizagens)
  GET  /search?q=   pesquisa web com fontes (Wikipedia PT/EN)
  POST /kaggle/sync transfere dataset JSONL para Kaggle (credenciais só no pedido)
  POST /video/inbox recebe clipe mp4/webm do notebook (token, scope video)
  GET  /video/inbox lista clipes à espera; GET /video/inbox/<id> descarrega
  POST /video/inbox/delete apaga após a app importar (retenção: 10 / 7 dias)
  POST /image/inbox recebe PNG/JPEG do notebook SD (token, scope image) v385
  GET  /image/inbox lista; GET /image/inbox/<id>; POST /image/inbox/delete
  POST /image/requests fila do aluno Kaggle v417 (app enfileira, notebook ouve)
  POST /forecast    {series:[...],horizon:n} TimesFM 2.5 v469 (503 honesto se nao instalado)
  GET  /image/requests pedidos pendentes; POST /image/requests/done fecha

Chaves SÓ por variáveis de ambiente (nunca no código/Git):
  GROQ_API_KEY, OPENROUTER_API_KEY, GEMINI_API_KEY (opcionais)
  RENDER_TOKEN (nome igual em todo o lado: Render/app/Kaggle/Colab;
  SPACE_MEMORY_TOKEN antigo aceite como reserva; header X-Render-Token,
  X-Space-Token ou Authorization Bearer)
  PORT, API_STORE (ficheiro JSON de dados)
Sem chaves, /chat usa LLM7 anónimo gratuito. Nunca inventa respostas:
se todos os provedores falharem devolve 502 com o erro.
"""
from __future__ import annotations
import base64, hashlib, hmac, ipaddress, json, os, re, secrets, socket, threading, time, urllib.error, urllib.parse, urllib.request, uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STORE = Path(os.environ.get("API_STORE", ROOT / "data" / "api_store.json"))
# v414: nome igual em todo o lado — RENDER_TOKEN. O nome antigo
# SPACE_MEMORY_TOKEN continua aceite como reserva (valor igual).
_TOKENS = [t for t in (os.environ.get("RENDER_TOKEN", "").strip(),
                       os.environ.get("SPACE_MEMORY_TOKEN", "").strip()) if t]
TOKEN = _TOKENS[0] if _TOKENS else ""
ADMIN_TOKEN = os.environ.get("SPACE_MEMORY_ADMIN_TOKEN", "") or TOKEN
# v242 tokens por pessoa: servidor guarda so SHA-256, nunca o token cru.
# SPACE_MEMORY_PERSON_TOKEN_HASHES='[{"id":"joao","label":"Joao","sha256":"...","scopes":["chat"]}]'
def _env_person_tokens():
    try:
        raw=json.loads(os.environ.get("SPACE_MEMORY_PERSON_TOKEN_HASHES","[]"))
        return [x for x in raw if isinstance(x,dict) and x.get("id") and x.get("sha256")]
    except Exception: return []
# v239 CORS restrito: so a app publicada e desenvolvimento local.
_ALLOWED_ORIGINS={"https://joao12gabrel.github.io","http://localhost:3000","http://127.0.0.1:3000","http://localhost:5173","http://127.0.0.1:5173"} | {o.strip().rstrip("/") for o in os.environ.get("SPACE_MEMORY_ALLOWED_ORIGINS","").split(",") if o.strip()}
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
_SECRET_RE=re.compile(r"(nvapi-|gsk_|sk-or-|sk-|hf_|AIza)[A-Za-z0-9_\-]{8,}")
def _safe_error(e):
    return _SECRET_RE.sub(r"\1…", str(e))[:500]
def _read_limited(r, limit=12_000_000):
    body=r.read(limit+1)
    if len(body)>limit: raise RuntimeError("resposta externa demasiado grande")
    return body
def _public_https_url(url):
    u=urllib.parse.urlparse(str(url or ""))
    if u.scheme!="https" or not u.hostname or u.username or u.password: raise RuntimeError("URL externa não permitida")
    host=u.hostname.lower()
    if host in ("localhost",) or host.endswith((".local",".internal")): raise RuntimeError("URL externa não permitida")
    try:
        infos=socket.getaddrinfo(host,443,type=socket.SOCK_STREAM)
        for info in infos:
            ip=ipaddress.ip_address(info[4][0])
            if not ip.is_global: raise RuntimeError("URL externa não permitida")
    except RuntimeError: raise
    except Exception: raise RuntimeError("não consegui validar URL externa")
    return str(url)
_RATE={}
def _rate_ok(ip, bucket, limit=60, window=60):
    now_s=time.time(); key=(ip,bucket)
    with LOCK:
        hits=[t for t in _RATE.get(key,[]) if now_s-t<window]
        if len(hits)>=limit: _RATE[key]=hits; return False
        hits.append(now_s); _RATE[key]=hits[-limit:]; return True

def load_store():
    try: return json.loads(STORE.read_text(encoding="utf-8"))
    except Exception: return {"references": [], "learnings": [], "person_tokens": []}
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
        j = json.loads(_read_limited(r,2_000_000).decode("utf-8"))
    txt = j["choices"][0]["message"]["content"]
    if not txt or not txt.strip(): raise ValueError("resposta vazia")
    return txt.strip()

NVIDIA_MODELS = {
    "nvidia/nemotron-3-ultra-550b-a55b",
    "nvidia/nemotron-3.5-super-vl-120b-a12b",
    "moonshotai/kimi-k3.1-pro",
    "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
}
def nvidia_chat(key, messages, temperature=0.2, max_tokens=1800, model="nvidia/nemotron-3-ultra-550b-a55b"):
    """Proxy CORS para modelos NVIDIA trial direto (mesma chave do utilizador).

    A chave vem só no header deste pedido, nunca é guardada nem registada.
    Modelos em allowlist e destino fixo para isto não virar proxy aberto genérico.
    """
    key = (key or "").strip()
    if not key.startswith("nvapi-") or len(key) > 300 or any(c.isspace() for c in key):
        raise PermissionError("chave NVIDIA inválida (esperado nvapi-...)")
    try: max_tokens = max(16, min(3200, int(max_tokens)))
    except Exception: max_tokens = 1800
    try: temperature = max(0.0, min(1.0, float(temperature)))
    except Exception: temperature = 0.2
    if model not in NVIDIA_MODELS:
        raise PermissionError("modelo NVIDIA não permitido")
    payload = {"model": model, "messages": messages, "temperature": temperature,
               "top_p": 0.95, "max_tokens": max_tokens, "stream": False}
    if model == "nvidia/nemotron-3-ultra-550b-a55b":
        payload["reasoning_effort"] = "none" if max_tokens <= 64 else "medium" if max_tokens <= 2000 else "high"
    j = _req_json("https://integrate.api.nvidia.com/v1/chat/completions", payload,
                  {"Authorization": "Bearer " + key}, timeout=70)
    choices = j.get("choices") or []
    content = ((choices[0].get("message") or {}).get("content") if choices else "")
    if isinstance(content, list):
        content = "".join(str(x.get("text", "")) if isinstance(x, dict) else str(x) for x in content)
    if not isinstance(content, str) or not content.strip():
        raise RuntimeError("NVIDIA respondeu sem texto")
    return {"choices": [{"message": {"role": "assistant", "content": content.strip()}}],
            "model": model, "provider": "nvidia-direct"}

def chat(messages):
    errors = []
    for name, url, key, model, label in PROVIDERS:
        if name != "llm7" and not key: continue
        try: return {"text": call_provider(url, key, model, messages), "model": label, "provider": name}
        except Exception as e: errors.append(f"{name}: {_safe_error(e)}")
    raise RuntimeError("nenhum provedor respondeu (" + "; ".join(errors) + ")")

def _img_post(url, key, payload, timeout=110):
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={
        "Content-Type": "application/json", "Authorization": "Bearer " + key})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            body, ctype = _read_limited(r), r.headers.get_content_type()
    except urllib.error.HTTPError as e:
        detail = _safe_error(e.read(2000).decode("utf-8", "replace"))[:300]
        raise RuntimeError(f"HTTP {e.code} {detail}")
    if ctype.startswith("image/"):
        return "data:" + ctype + ";base64," + base64.b64encode(body).decode()
    try:
        j=json.loads(body.decode("utf-8","replace"))
        img=(j.get("result") or {}).get("image") or j.get("image")
        if img: return "data:image/png;base64," + img
    except Exception: pass
    raise RuntimeError(f"resposta sem imagem ({ctype}): {body[:200]!r}")


def _req_json(url, payload, headers=None, timeout=110):
    req=urllib.request.Request(url,data=json.dumps(payload).encode(),headers={"Content-Type":"application/json",**(headers or {})})
    try:
        with urllib.request.urlopen(req,timeout=timeout) as r:return json.loads(_read_limited(r).decode("utf-8","replace"))
    except urllib.error.HTTPError as e:raise RuntimeError(f"HTTP {e.code} {_safe_error(e.read(2000).decode('utf-8','replace'))[:300]}")
def _fetch_data(url,headers=None):
    url=_public_https_url(url)
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 (Linux; Android 14) SpaceMemory/62",**(headers or {})})
    with urllib.request.urlopen(req,timeout=30) as r:
        _public_https_url(r.geturl())
        body,ctype=_read_limited(r),r.headers.get_content_type()
    if not ctype.startswith("image/"):raise RuntimeError(f"URL sem imagem ({ctype})")
    return "data:"+ctype+";base64,"+base64.b64encode(body).decode()
def _extract_image(j):
    if isinstance(j,str):
        if j.startswith("data:image/"):return j
        if j.startswith("http"):return _fetch_data(j)
    if isinstance(j,list):
        for x in j:
            try:return _extract_image(x)
            except Exception:pass
    if isinstance(j,dict):
        for k in ("b64_json","base64","image_base64"):
            if isinstance(j.get(k),str) and len(j[k])>100:return "data:image/png;base64,"+j[k]
        for k in ("url","image_url","image","output","data","images","artifacts","result"):
            if k in j:
                try:return _extract_image(j[k])
                except Exception:pass
    raise RuntimeError("resposta sem imagem reconhecível")
def _multipart(url,key,fields):
    boundary="sm"+uuid.uuid4().hex;chunks=[]
    for k,v in fields.items():
        chunks.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode())
    chunks.append(f"--{boundary}--\r\n".encode())
    req=urllib.request.Request(url,data=b"".join(chunks),headers={"Authorization":"Bearer "+key,"Accept":"image/*","Content-Type":"multipart/form-data; boundary="+boundary})
    try:
        with urllib.request.urlopen(req,timeout=110) as r:body,ctype=_read_limited(r),r.headers.get_content_type()
    except urllib.error.HTTPError as e:raise RuntimeError(f"HTTP {e.code} {_safe_error(e.read(2000).decode('utf-8','replace'))[:300]}")
    if ctype.startswith("image/"):return "data:"+ctype+";base64,"+base64.b64encode(body).decode()
    return _extract_image(json.loads(body.decode("utf-8","replace")))

_IMG_CACHE={}
META_IMAGE_CAP_IMAGES = 200
META_IMAGE_CAP_EUR_CENTS = 200

def meta_image(key, prompt, spent_images=0, cap_images=200, cap_eur_cents=200):
    """Meta Muse Image pago com teto duro no servidor.

    Preço Meta US$0,01/imagem; contabilizamos €0,01 por segurança.
    n é sempre 1, modelo/destino fixos, chave só neste pedido.
    O contador autoritativo vive no telemóvel; aqui recusamos qualquer
    pedido que declare já estar no teto ou tente subir o teto.
    """
    key = (key or "").strip()
    prompt = (prompt or "").strip()[:1000]
    if not key or len(key) > 500 or any(c.isspace() for c in key):
        raise PermissionError("chave Meta em falta/inválida; nada foi gasto")
    if not prompt:
        raise ValueError("prompt vazio; nada foi gasto")
    try:
        spent_images = int(spent_images or 0)
        cap_images = int(cap_images or META_IMAGE_CAP_IMAGES)
        cap_eur_cents = int(cap_eur_cents or META_IMAGE_CAP_EUR_CENTS)
    except Exception:
        raise ValueError("contador Meta inválido; nada foi gasto")
    cap_images = min(cap_images, META_IMAGE_CAP_IMAGES)
    cap_eur_cents = min(cap_eur_cents, META_IMAGE_CAP_EUR_CENTS)
    if spent_images < 0 or spent_images >= cap_images or spent_images + 1 > cap_eur_cents:
        raise RuntimeError(f"limite Meta atingido ({spent_images}/{cap_images} imagens, teto €{cap_eur_cents/100:.2f}) — não gasto mais")
    j = _req_json(
        "https://api.meta.ai/v1/images/generations",
        {"model": "muse-image-1.0", "prompt": prompt, "n": 1, "output_format": "png"},
        {"Authorization": "Bearer " + key},
        timeout=140,
    )
    return {
        "url": _extract_image(j),
        "imageUrl": _extract_image(j),
        "provider": "Meta Muse Image paga",
        "model": "muse-image-1.0",
        "width": 1024,
        "height": 1024,
        "costUsdCents": 1,
        "costEurCentsAccounted": 1,
        "spentImages": spent_images + 1,
        "capImages": cap_images,
        "capEurCents": cap_eur_cents,
    }

def image_route(prompt, seed=0, cf_account="", cf_token="", hf_key="", quality="eco", keys=None):
    keys=keys or {}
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
    # OVHcloud SDXL: grátis sem chave, 2 req/min/IP (modelo retira 2027-02-10)
    if keys.get("ovh", True):
        try:
            hdr={"Authorization":"Bearer "+keys["ovhKey"]} if keys.get("ovhKey") else {}
            j=_req_json("https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/images/generations",
                {"model":"stable-diffusion-xl-base-v10","prompt":prompt,"n":1,"size":"1024x1024","response_format":"b64_json"},hdr,timeout=50)
            return done(_extract_image(j),"SDXL base (OVHcloud grátis, 2/min sem chave)",0)
        except Exception as e:errors.append(f"OVHcloud SDXL: {e}")
    # Kavel: reserva grátis sem chave/conta, ~6 imagens/dia/IP, marca de água
    if keys.get("kavel", True):
        try:
            anon="sm-"+uuid.uuid4().hex
            hdr={"x-anon-id":anon,"User-Agent":"Mozilla/5.0 (Linux; Android 14) SpaceMemory/62","Accept":"application/json"}
            j=_req_json("https://www.kavel.ai/api/ai/generate",
                {"provider":"kie","mediaType":"image","model":"kavel-image-v1","scene":"text-to-image",
                 "prompt":prompt,"options":{"aspect_ratio":"1:1"}},hdr)
            d=j.get("data") or {}
            if j.get("code")==-1 or d.get("wall"):raise RuntimeError(str(d.get("reason") or j.get("message") or "quota Kavel"))
            tid=d.get("id") or j.get("id"); prov=d.get("provider") or "kie"
            if not tid:raise RuntimeError("sem task_id Kavel")
            for _ in range(16):
                time.sleep(5)
                req=urllib.request.Request("https://www.kavel.ai/api/ai/anon-query?taskId="+urllib.parse.quote(str(tid))+"&provider="+urllib.parse.quote(str(prov))+"&mediaType=image",headers=hdr)
                with urllib.request.urlopen(req,timeout=30) as r:res=json.loads(_read_limited(r,2_000_000).decode())
                dd=res.get("data") or {}
                if dd.get("wall"):raise RuntimeError(str(dd.get("reason") or "quota Kavel"))
                imgs=dd.get("images") or res.get("images")
                if imgs:return done(_extract_image(imgs),"Kavel grátis sem chave (marca de água)",0)
                st=str(dd.get("status") or res.get("status") or "").lower()
                if st in ("failed","error","rejected"):raise RuntimeError("tarefa Kavel falhou")
            raise RuntimeError("timeout a aguardar Kavel")
        except Exception as e:errors.append(f"Kavel: {e}")
    # AI Horde: gratis anonimo (chave publica 0000000000), fila voluntarios,
    # sem Pollinations/Puter/FLUX; SD leve p/ caber no orcamento anonimo.
    if keys.get("horde", True):
        try:
            hdr={"apikey":"0000000000","Client-Agent":"SpaceMemory:68:joao12gabrel","User-Agent":"Mozilla/5.0 (Linux; Android 14) SpaceMemory/68","Accept":"application/json"}
            j=_req_json("https://aihorde.net/api/v2/generate/async",
                {"prompt":prompt,"params":{"width":512,"height":512,"steps":20,"cfg_scale":7,
                 "sampler_name":"k_euler","n":1},"nsfw":False,"censor_nsfw":True,
                 "models":["Deliberate","AbsoluteReality","Anything Diffusion","Dreamshaper","Realistic Vision","stable_diffusion","Photon","Edge Of Realism"],
                 "r2":True,"shared":False},hdr,timeout=30)
            tid=j.get("id")
            if not tid:raise RuntimeError(str(j.get("message") or "sem id AI Horde"))
            for _ in range(40):
                time.sleep(5)
                req=urllib.request.Request("https://aihorde.net/api/v2/generate/check/"+urllib.parse.quote(str(tid)),headers=hdr)
                with urllib.request.urlopen(req,timeout=30) as r:chk=json.loads(_read_limited(r,2_000_000).decode())
                if chk.get("faulted"):raise RuntimeError("tarefa AI Horde falhou")
                if chk.get("done"):break
            else:raise RuntimeError("timeout fila AI Horde (anonimo, prioridade baixa)")
            req=urllib.request.Request("https://aihorde.net/api/v2/generate/status/"+urllib.parse.quote(str(tid)),headers=hdr)
            with urllib.request.urlopen(req,timeout=30) as r:res=json.loads(_read_limited(r,2_000_000).decode())
            gens=res.get("generations") or []
            if not gens:raise RuntimeError("AI Horde sem geracoes")
            return done(_extract_image(gens[0].get("img")),"AI Horde gratis anonimo (fila voluntarios)",0)
        except Exception as e:errors.append(f"AI Horde: {e}")
    if keys.get("freeOnly"):
        raise RuntimeError("rotas gratis OVH/Kavel/AI Horde falharam ("+"; ".join(errors)+")")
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
    if keys.get("stabilityKey"):
        try:return done(_multipart("https://api.stability.ai/v2beta/stable-image/generate/core",keys["stabilityKey"],
            {"prompt":prompt,"output_format":"jpeg","aspect_ratio":"1:1"}),"Stable Image Core (Stability, 25 créditos grátis uma vez)",0)
        except Exception as e:errors.append(f"Stability: {e}")
    if keys.get("novitaKey"):
        try:
            h={"Authorization":"Bearer "+keys["novitaKey"]}
            j=_req_json("https://api.novita.ai/v3/async/txt2img",{"model_name":"sd_xl_base_1.0.safetensors","prompt":prompt,
                "width":1024,"height":1024,"image_num":1,"steps":25,"guidance_scale":7.5,"seed":seed or -1},h)
            tid=j.get("task_id") or (j.get("data") or {}).get("task_id")
            if not tid:raise RuntimeError("sem task_id")
            for _ in range(30):
                time.sleep(3)
                req=urllib.request.Request("https://api.novita.ai/v3/async/task-result?task_id="+urllib.parse.quote(tid),headers=h)
                with urllib.request.urlopen(req,timeout=30) as r:res=json.loads(_read_limited(r,2_000_000).decode())
                st=((res.get("task") or {}).get("status") or res.get("status") or "").upper()
                if st in ("TASK_STATUS_SUCCEED","SUCCEEDED","SUCCESS"):return done(_extract_image(res),"SDXL (Novita, voucher novo utilizador variável)",0)
                if "FAIL" in st:raise RuntimeError("tarefa falhou")
            raise RuntimeError("timeout a aguardar Novita")
        except Exception as e:errors.append(f"Novita: {e}")
    if keys.get("togetherKey"):
        try:
            j=_req_json("https://api.together.ai/v1/images/generations",{"model":"stabilityai/stable-diffusion-xl-base-1.0",
                "prompt":prompt,"width":1024,"height":1024,"steps":25,"n":1,"response_format":"base64"},
                {"Authorization":"Bearer "+keys["togetherKey"]})
            return done(_extract_image(j),"SDXL (Together, pago/sem trial atual)",0)
        except Exception as e:errors.append(f"Together: {e}")
    if keys.get("replicateKey"):
        try:
            j=_req_json("https://api.replicate.com/v1/models/stability-ai/sdxl/predictions",
                {"input":{"prompt":prompt,"width":1024,"height":1024,"num_inference_steps":25}},
                {"Authorization":"Bearer "+keys["replicateKey"],"Prefer":"wait=60"})
            return done(_extract_image(j.get("output") or j),"SDXL (Replicate, pago/free runs não garantidos)",0)
        except Exception as e:errors.append(f"Replicate: {e}")
    if keys.get("falKey"):
        try:
            j=_req_json("https://queue.fal.run/fal-ai/fast-sdxl",{"prompt":prompt,"image_size":"square_hd","num_inference_steps":25},
                {"Authorization":"Key "+keys["falKey"]})
            return done(_extract_image(j),"Fast SDXL (fal, pago/sem free tier)",0)
        except Exception as e:errors.append(f"fal: {e}")
    if keys.get("segmindKey"):
        try:
            req=urllib.request.Request("https://api.segmind.com/v1/sdxl1.0-txt2img",
                data=json.dumps({"prompt":prompt,"samples":1,"scheduler":"UniPC","num_inference_steps":25,"guidance_scale":7.5,"seed":seed or 42,"img_width":1024,"img_height":1024,"base64":True}).encode(),
                headers={"Content-Type":"application/json","x-api-key":keys["segmindKey"]})
            with urllib.request.urlopen(req,timeout=110) as r:body,ctype=_read_limited(r),r.headers.get_content_type()
            if ctype.startswith("image/"):return done("data:"+ctype+";base64,"+base64.b64encode(body).decode(),"SDXL (Segmind, pago a partir $10)",0)
            return done(_extract_image(json.loads(body.decode("utf-8","replace"))),"SDXL (Segmind, pago a partir $10)",0)
        except Exception as e:errors.append(f"Segmind: {e}")
    if keys.get("openrouterKey"):
        try:
            j=_req_json("https://openrouter.ai/api/v1/chat/completions",
                {"model":keys.get("openrouterImageModel") or "google/gemini-2.5-flash-image",
                 "messages":[{"role":"user","content":prompt}],"modalities":["image","text"]},
                {"Authorization":"Bearer "+keys["openrouterKey"]})
            msg=j["choices"][0]["message"]
            return done(_extract_image(msg.get("images") or msg.get("content")),"Imagem OpenRouter (pago; free é texto)",0)
        except Exception as e:errors.append(f"OpenRouter imagem: {e}")
    # Meta Muse Image: PAGO $0.01/img, só com useMeta+confirmação+orçamento
    if keys.get("metaKey") and keys.get("useMeta"):
        spent=int(keys.get("metaSpentCents") or 0); cap=min(200,int(keys.get("metaCapCents") or 200))
        if spent>=200 or spent+1>cap:raise RuntimeError(f"limite Meta atingido ({spent}/200 imagens, teto €{cap/100:.2f}) — não gasto mais")
        try:
            j=_req_json("https://api.meta.ai/v1/images/generations",
                {"model":"muse-image-1.0","prompt":prompt,"n":1},
                {"Authorization":"Bearer "+keys["metaKey"]})
            out=done(_extract_image(j),"Muse Image (Meta, $0.01)",0)
            out["costCents"]=1;out["metaSpentCents"]=spent+1;out["metaCapCents"]=cap
            return out
        except Exception as e:errors.append(f"Meta Muse Image: {e}")
    if hf_key:
        try:
            url=_img_post("https://router.huggingface.co/hf-inference/models/stabilityai/stable-diffusion-3-medium-diffusers",hf_key,{"inputs":prompt})
            return done(url,"Stable Diffusion 3 Medium (Hugging Face)",0)
        except Exception as e:errors.append(f"Hugging Face: {e}")
    raise RuntimeError("imagem real falhou ("+("; ".join(errors) or "sem chaves Cloudflare/HF e OVH indisponível")+")")


def _kaggle_req(user, key, method, path, payload=None, raw=None, ctype="application/json"):
    auth = base64.b64encode(f"{user}:{key}".encode()).decode()
    data = raw if raw is not None else (json.dumps(payload).encode() if payload is not None else None)
    req = urllib.request.Request("https://www.kaggle.com/api/v1/" + path, data=data, method=method,
        headers={"Authorization": "Basic " + auth, "Content-Type": ctype})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            body = _read_limited(r,2_000_000).decode("utf-8", "replace")
            return r.status, (json.loads(body) if body.strip().startswith(("{", "[")) else {"raw": body[:300]})
    except urllib.error.HTTPError as e:
        detail = _safe_error(e.read(2000).decode("utf-8", "replace"))[:300]
        raise RuntimeError(f"Kaggle HTTP {e.code} {detail}")

def kaggle_sync(user, key, slug, dataset_jsonl, image_jsonl="", image_config_json=""):
    if not re.fullmatch(r"[A-Za-z0-9_.-]{1,64}", user or "") or not re.fullmatch(r"[a-z0-9-]{1,80}", slug or ""):
        raise ValueError("utilizador/slug Kaggle inválido")
    if not key or len(key) > 500: raise ValueError("chave Kaggle em falta")
    uploads = [("space_memory_treino.jsonl", dataset_jsonl, "Space Memory training JSONL")]
    if image_jsonl:
        uploads.append(("space_memory_imagens.jsonl", image_jsonl, "Space Memory image training manifest with feedback"))
    if image_config_json:
        uploads.append(("space_memory_imagem_config.json", image_config_json, "Space Memory image LoRA config"))
    total = sum(len(str(x[1]).encode("utf-8")) for x in uploads)
    if not dataset_jsonl or total > 4_500_000: raise ValueError("dataset vazio ou demasiado grande para envio direto; descarrega o pacote")
    # valida credenciais
    _kaggle_req(user, key, "GET", "datasets/list?mine=true&pageSize=1")
    files = []
    for file_name, text, description in uploads:
        content = str(text).encode("utf-8")
        boundary = "----SpaceMemory" + uuid.uuid4().hex
        form = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"fileName\"\r\n\r\n{file_name}\r\n--{boundary}--\r\n").encode()
        _, up = _kaggle_req(user, key, "POST", f"datasets/upload/file/{len(content)}/{int(time.time()*1000)}", raw=form, ctype=f"multipart/form-data; boundary={boundary}")
        token, create_url = up.get("token"), up.get("createUrl") or up.get("create_url")
        if not token or not create_url: raise RuntimeError("Kaggle não devolveu token/URL de upload")
        create_url=_public_https_url(create_url)
        req = urllib.request.Request(create_url, data=content, method="PUT", headers={"Content-Type": "application/octet-stream"})
        try:
            with urllib.request.urlopen(req, timeout=90) as r: _read_limited(r,2_000_000)
        except urllib.error.HTTPError as e:
            raise RuntimeError(f"upload Kaggle HTTP {e.code}")
        files.append({"token": token, "description": description})
    try:
        _, res = _kaggle_req(user, key, "POST", f"datasets/create/version/{urllib.parse.quote(user)}/{urllib.parse.quote(slug)}",
            {"versionNotes": "Space Memory automatic training export", "files": files, "deleteOldVersions": False})
    except RuntimeError as e:
        if "404" not in str(e): raise
        _, res = _kaggle_req(user, key, "POST", "datasets/create/new",
            {"title": "Space Memory Training", "slug": slug, "ownerSlug": user, "licenseName": "CC0-1.0", "files": files, "isPrivate": True, "convertToCsv": False})
    return {"ok": True, "message": f"Transferido para Kaggle ({user}/{slug}) e confirmado pela API ({len(files)} ficheiros: conversas/imagens/config).", "files": [x[0] for x in uploads], "kaggle": res if isinstance(res, dict) else {}}

def search_web(query):
    """Pesquisa pública com fontes (v90): Wikipedia PT, fallback EN. Sem inventar."""
    q = (query or "").strip()[:200]
    if len(q) < 2: return {"results": []}
    for lang in ("pt", "en"):
        try:
            url = (f"https://{lang}.wikipedia.org/w/api.php?action=query&list=search"
                   f"&srsearch={urllib.parse.quote(q)}&srlimit=3&utf8=1&format=json")
            req = urllib.request.Request(url, headers={"User-Agent": "SpaceMemory/90"})
            with urllib.request.urlopen(req, timeout=6) as r:
                data = json.loads(r.read().decode("utf-8", "replace"))
            items = (data.get("query") or {}).get("search") or []
            if items:
                return {"results": [{
                    "title": it.get("title", ""),
                    "url": f"https://{lang}.wikipedia.org/?curid={it.get('pageid')}",
                    "snippet": re.sub(r"<[^>]+>", "", it.get("snippet", ""))[:320],
                } for it in items]}
        except Exception:
            continue
    return {"results": []}


# filtro-conteudo-v458: espelho no servidor da fila Kaggle (entrada da fila).
# Menor sexualizado e sexual explícito bloqueiam; normal (praia, gala,
# romance, arte clássica, medicina) passa. Filtro de prompt apenas —
# classificador de imagem pós-geração ainda não existe.
# previsao-timesfm-v469: TimesFM 2.5 (pesos Apache-2.0) carregado uma vez,
# so se o pacote estiver instalado no servidor. Sem pacote/RAM devolve
# 503 honesto e a app usa a estimativa local rotulada — nunca finge.
_TIMESFM_MODEL=None
_TIMESFM_LOCK=threading.Lock()
def forecast_timesfm(series,horizon):
    global _TIMESFM_MODEL
    try:
        import numpy as np, timesfm
    except Exception:
        return None
    with _TIMESFM_LOCK:
        if _TIMESFM_MODEL is None:
            m=timesfm.TimesFM_2p5_200M_torch.from_pretrained("google/timesfm-2.5-200m-pytorch")
            m.compile(timesfm.ForecastConfig(max_context=1024,max_horizon=256,normalize_inputs=True,use_continuous_quantile_head=True,force_flip_invariance=True,infer_is_positive=False,fix_quantile_crossing=True))
            _TIMESFM_MODEL=m
        point,quantiles=_TIMESFM_MODEL.forecast(horizon=horizon,inputs=[np.array(series,dtype=float)])
    return {"ok":True,"model":"timesfm-2.5-200m","forecast":[float(x) for x in point[0]],
            "low":[float(x) for x in quantiles[0,:,1]],"high":[float(x) for x in quantiles[0,:,9]]}

def _content_blocked(prompt):
    import unicodedata as _ud
    t = _ud.normalize("NFD", str(prompt or "").lower())
    t = "".join(c for c in t if not _ud.combining(c))
    t = t.translate(str.maketrans({"@":"a","4":"a","0":"o","1":"i","3":"e","5":"s","7":"t","$":"s"}))
    t = " " + " ".join("".join(c if c.isalnum() else " " for c in t).split()) + " "
    minor = any(w in t for w in [" crianca "," menor "," adolescente "," child "," teen "," underage "," nino "," nina "," menino "," bebe "," baby "," colegial "," schoolgirl "," lolita "," aluna "," aluno "]) or __import__("re").search(r" (1[0-7]|[1-9]) (anos|years|year old) ", t)
    young = any(w in t for w in [" menina "," rapariga "," girl "," chica "," jovem "])
    intimate = any(w in t for w in ["nu","nua","nude","naked","desnud","seminua","lingerie","roupa interior","underwear","sexy","sensual","erotic","provocante","topless","sem roupa","despida","na cama","in bed","genita","penis","vagina","sexo","sexual","porn","masturb","orgasm"])
    if minor and intimate: return "menor-sexualizado"
    if young and intimate: return "menor-sexualizado"
    explicit = any(w in t for w in ["porn","hentai","nsfw","xxx","sexo explicito","ato sexual","relacao sexual","having sex","fazer amor","transar","foder","masturb","orgasm","ejacul","penis","vagina","genita","sexo oral","oral sex","blowjob","sexo anal","bdsm","striptease","onlyfans","seminua","topless","seios nus","sem roupa","despida","nu integral","totalmente nua","nudez","conteudo adulto","cena de amor","momento intimo","romance adulto"])
    nude = any(w in t for w in [" nua "," nu "," nude "," naked "," desnuda "," desnudo "," nue "," nackt "])
    art_med = any(w in t for w in ["estatua","escultura","pintura","museu","renascimento","classica","anatomia","medico","medica","amamentacao","modelo vivo"]) and not any(w in t for w in ["foto","realista","selfie"])
    if explicit and not art_med: return "sexual-explicito"
    if nude and not art_med: return "sexual-explicito"
    return None

def _token_hash(raw): return hashlib.sha256(str(raw or "").encode()).hexdigest()
def _masked_token(raw):
    raw=str(raw or ""); return (raw[:4]+"••••"+raw[-4:]) if len(raw)>8 else "••••"
def _all_person_tokens(store=None):
    stored=(store or load_store()).get("person_tokens") or []
    by_id={str(x.get("id")):x for x in _env_person_tokens()}
    for x in stored:
        if isinstance(x,dict) and x.get("id"): by_id[str(x["id"])]=x
    return list(by_id.values())
def _auth_configured(): return bool(TOKEN or ADMIN_TOKEN or _all_person_tokens())
def _find_person_token(raw):
    if not raw: return None
    digest=_token_hash(raw); now_s=time.time()
    for rec in _all_person_tokens():
        if rec.get("revoked"): continue
        try:
            if rec.get("expires_at") and float(rec["expires_at"])<now_s: continue
        except Exception: continue
        if hmac.compare_digest(str(rec.get("sha256") or ""),digest): return rec
    return None
def _public_token(rec):
    return {"id":rec.get("id"),"label":rec.get("label") or "Pessoa","masked":rec.get("masked") or "••••",
            "scopes":rec.get("scopes") or [],"expiresAt":rec.get("expires_at") or "","revoked":bool(rec.get("revoked")),
            "requests":int(rec.get("requests") or 0),"createdAt":rec.get("created_at") or ""}


# v372 recetor de vídeo: o notebook Kaggle/Colab envia o clipe para aqui
# com o token do dono (scope "video") e a app procura/importa sozinha
# para a Biblioteca. Sem token configurado no servidor, recusa (503):
# nunca uma caixa aberta a qualquer pessoa. Render free é efémero —
# isto é uma caixa de correio temporária (10 clipes / 7 dias), não arquivo.
VIDEO_DIR = STORE.parent / "video_inbox"
VIDEO_MAX_BYTES = 25_000_000
VIDEO_KEEP = 10
VIDEO_TTL = 7 * 86400
def _video_items(store):
    items = store.get("video_inbox")
    return items if isinstance(items, list) else []
def _video_cleanup(store):
    now_s = time.time(); kept = []
    for it in sorted(_video_items(store), key=lambda x: float(x.get("created_at") or 0), reverse=True):
        fresh = now_s - float(it.get("created_at") or 0) <= VIDEO_TTL
        if fresh and len(kept) < VIDEO_KEEP and (VIDEO_DIR / str(it.get("file") or "")).exists():
            kept.append(it)
        else:
            try: (VIDEO_DIR / str(it.get("file") or "")).unlink(missing_ok=True)
            except Exception: pass
    store["video_inbox"] = kept
    return kept
def _video_public(it):
    return {k: it.get(k) for k in ("id","request_id","title","prompt","model","seconds","size","content_type","created_at")}
# v385 recetor de imagem SD: mesma caixa/token, PNG/JPEG verdadeiro.
IMAGE_DIR = STORE.parent / "image_inbox"
IMAGE_MAX_BYTES = 10_000_000
IMAGE_KEEP = 20
def _image_items(store):
    items = store.get("image_inbox")
    return items if isinstance(items, list) else []
def _image_cleanup(store):
    now_s = time.time(); kept = []
    for it in sorted(_image_items(store), key=lambda x: float(x.get("created_at") or 0), reverse=True):
        fresh = now_s - float(it.get("created_at") or 0) <= VIDEO_TTL
        if fresh and len(kept) < IMAGE_KEEP and (IMAGE_DIR / str(it.get("file") or "")).exists():
            kept.append(it)
        else:
            try: (IMAGE_DIR / str(it.get("file") or "")).unlink(missing_ok=True)
            except Exception: pass
    store["image_inbox"] = kept
    return kept
def _image_public(it):
    return {k: it.get(k) for k in ("id","request_id","title","prompt","model","format","cfg","seed","size","content_type","created_at","source_id","source_title")}  # sdxl-galeria-melhorar-v427
def _image_kind(data):
    if data[:8] == b"\x89PNG\r\n\x1a\n": return "png", "image/png"
    if data[:3] == b"\xff\xd8\xff": return "jpg", "image/jpeg"
    return None
# fila-kaggle-v417: pedidos do aluno à espera da sessão Kaggle.
# A app enfileira (POST), o notebook ouve (GET), gera e envia a imagem
# para /image/inbox com requestId — isso fecha o pedido sozinho.
IMAGE_REQUEST_KEEP = 40
def _image_requests(store):
    items = store.get("image_requests")
    return items if isinstance(items, list) else []
def _image_requests_cleanup(store):
    now_s = time.time(); kept = []
    for it in sorted(_image_requests(store), key=lambda x: float(x.get("created_at") or 0), reverse=True):
        if now_s - float(it.get("created_at") or 0) <= VIDEO_TTL and len(kept) < IMAGE_REQUEST_KEEP:
            kept.append(it)
    store["image_requests"] = kept
    return kept
def _image_request_public(it):
    return {k: it.get(k) for k in ("id","prompt","negative","format","cfg","seed","model","title","status","created_at","source_id","source_title")}  # sdxl-galeria-melhorar-v427
def _video_kind(data):
    if len(data) > 12 and data[4:8] == b"ftyp": return "mp4", "video/mp4"
    if data[:4] == b"\x1a\x45\xdf\xa3": return "webm", "video/webm"
    return None

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _cors_origin(self):
        origin=(self.headers.get("Origin") or "").rstrip("/")
        return origin if origin in _ALLOWED_ORIGINS else ""
    def _origin_allowed(self):
        # Pedidos sem Origin (curl/servidor) nao sao CORS; o browser de
        # outro site traz Origin e fica bloqueado antes de gastar quota.
        origin=(self.headers.get("Origin") or "").rstrip("/")
        return not origin or origin in _ALLOWED_ORIGINS
    def send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        origin=self._cors_origin()
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Render-Token, X-Space-Token, X-Space-Admin-Token, Authorization")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body))); self.end_headers()
        self.wfile.write(body)
    def send_bytes(self, code, data, ctype):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        origin=self._cors_origin()
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Render-Token, X-Space-Token, X-Space-Admin-Token, Authorization")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data))); self.end_headers()
        self.wfile.write(data)
    def do_OPTIONS(self):
        if not self._origin_allowed(): return self.send_json(403, {"error": "origem nao permitida"})
        return self.send_json(200, {"ok": True})
    def principal(self):
        raw=(self.headers.get("X-Render-Token") or self.headers.get("X-Space-Token") or "").strip()
        if not raw and (self.headers.get("Authorization") or "").startswith("Bearer "):
            raw=self.headers.get("Authorization")[7:].strip()
        _all = _TOKENS + ([TOKEN] if TOKEN and TOKEN not in _TOKENS else [])
        if raw and any(hmac.compare_digest(raw,t) for t in _all): return {"id":"owner","label":"Dono","scopes":["*"]}
        rec=_find_person_token(raw)
        if rec: return rec
        return None if _auth_configured() else {"id":"local","label":"Local sem token","scopes":["*"]}
    def authorized(self, scope="chat"):
        person=self.principal()
        if not person: return False
        scopes=person.get("scopes") or []
        if "*" not in scopes and scope not in scopes: return False
        # limite por pessoa: atacar a propria chave nao afeta as outras
        if not _rate_ok("person:"+str(person.get("id")), "person", 120, 60): return False
        return True
    def admin_authorized(self):
        raw=self.headers.get("X-Space-Admin-Token") or ""
        return bool(ADMIN_TOKEN) and hmac.compare_digest(raw,ADMIN_TOKEN)
    def body_json(self, limit=200_000):
        try: n = int(self.headers.get("Content-Length") or 0)
        except Exception: raise ValueError("Content-Length inválido")
        if n < 0: raise ValueError("Content-Length inválido")
        if n > limit: raise ValueError("pedido demasiado grande")
        data = json.loads(self.rfile.read(n).decode("utf-8") or "{}") if n else {}
        if not isinstance(data, dict): raise ValueError("JSON tem de ser um objeto")
        return data
    def do_GET(self):
        p = self.path.split("?")[0]
        if not self._origin_allowed(): return self.send_json(403, {"error": "origem nao permitida"})
        if p not in ("/", "/health") and not _rate_ok(self.client_address[0], p, 60):
            return self.send_json(429, {"error": "demasiados pedidos; espera um minuto"})
        if p in ("/", "/health"):
            return self.send_json(200, {"ok": True, "service": "Space Memory API", "version": 417, "tokenEnv": "RENDER_TOKEN", "imageInbox": _auth_configured(), "imageQueue": _auth_configured(), "videoInbox": _auth_configured(), "authConfigured": _auth_configured(),
                "providers": {n: bool(k) or n == "llm7" for n, _, k, _, _ in PROVIDERS},
                "endpoints": ["/health", "/chat", "/nvidia/chat", "/meta-image", "/image", "/references", "/learn", "/export", "/search", "/kaggle/sync", "/tokens", "/tokens/revoke", "/video/inbox", "/video/inbox/delete", "/image/inbox", "/image/inbox/delete", "/image/requests", "/image/requests/done", "/forecast"]})
        if p == "/tokens":
            if not self.admin_authorized(): return self.send_json(401, {"error": "token admin invalido"})
            return self.send_json(200, {"tokens": [_public_token(x) for x in _all_person_tokens()]})
        if p == "/search":
            if not self.authorized("search"): return self.send_json(401, {"error": "token invalido ou sem permissao"})
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            return self.send_json(200, search_web((qs.get("q") or [""])[0]))
        if p == "/video/inbox" or p.startswith("/video/inbox/"):
            if not _auth_configured(): return self.send_json(503, {"error": "recetor de vídeo sem token no servidor: define RENDER_TOKEN (ou token por pessoa) no Render"})
            if not self.authorized("video"): return self.send_json(401, {"error": "token invalido ou sem permissao video"})
            person = self.principal() or {}
            with LOCK:
                store = load_store(); items = _video_cleanup(store); save_store(store)
                mine = [x for x in items if str(x.get("owner")) == str(person.get("id"))]
                if p == "/video/inbox":
                    return self.send_json(200, {"clips": [_video_public(x) for x in mine],
                        "retention": {"keep": VIDEO_KEEP, "days": 7, "note": "caixa temporaria: a app importa e apaga daqui"}})
                vid = p.rsplit("/", 1)[-1]
                it = next((x for x in mine if str(x.get("id")) == vid), None)
                if not it: return self.send_json(404, {"error": "clipe não está na caixa (já importado, expirado ou de outra pessoa)"})
                data = (VIDEO_DIR / str(it["file"])).read_bytes()
                return self.send_bytes(200, data, str(it.get("content_type") or "video/mp4"))
        if p == "/image/requests":
            if not _auth_configured(): return self.send_json(503, {"error": "fila de imagem sem token no servidor: define RENDER_TOKEN no Render"})
            if not self.authorized("image"): return self.send_json(401, {"error": "token invalido ou sem permissao image"})
            person = self.principal() or {}
            with LOCK:
                store = load_store(); items = _image_requests_cleanup(store); save_store(store)
                mine = [x for x in items if str(x.get("owner")) == str(person.get("id")) and x.get("status") == "fila"]
                mine.sort(key=lambda x: float(x.get("created_at") or 0))
                return self.send_json(200, {"requests": [_image_request_public(x) for x in mine],
                    "note": "gera cada pedido e envia PNG raw para /image/inbox?requestId=<id> com o mesmo token"})
        if p == "/image/inbox" or p.startswith("/image/inbox/"):
            if not _auth_configured(): return self.send_json(503, {"error": "recetor de imagem sem token no servidor: define RENDER_TOKEN no Render"})
            if not self.authorized("image"): return self.send_json(401, {"error": "token invalido ou sem permissao image"})
            person = self.principal() or {}
            with LOCK:
                store = load_store(); items = _image_cleanup(store); save_store(store)
                mine = [x for x in items if str(x.get("owner")) == str(person.get("id"))]
                if p == "/image/inbox":
                    return self.send_json(200, {"images": [_image_public(x) for x in mine],
                        "retention": {"keep": IMAGE_KEEP, "days": 7, "note": "caixa temporaria: a app importa e apaga daqui"}})
                iid = p.rsplit("/", 1)[-1]
                it = next((x for x in mine if str(x.get("id")) == iid), None)
                if not it: return self.send_json(404, {"error": "imagem não está na caixa (já importada, expirada ou de outra pessoa)"})
                data = (IMAGE_DIR / str(it["file"])).read_bytes()
                return self.send_bytes(200, data, str(it.get("content_type") or "image/png"))
        if not self.authorized("learn"): return self.send_json(401, {"error": "token inválido"})
        if p == "/references":
            with LOCK: return self.send_json(200, {"references": load_store()["references"]})
        if p == "/export":
            with LOCK: data = load_store()
            return self.send_json(200, {"exportedAt": now(), **data})
        return self.send_json(404, {"error": "endpoint não existe"})
    def do_POST(self):
        p = self.path.split("?")[0]
        if not self._origin_allowed(): return self.send_json(403, {"error": "origem nao permitida"})
        if not _rate_ok(self.client_address[0], p, 30 if p in ("/chat","/image","/nvidia/chat","/meta-image") else 60):
            return self.send_json(429, {"error": "demasiados pedidos; espera um minuto"})
        scope={"/chat":"chat","/nvidia/chat":"chat","/image":"image","/meta-image":"image","/references":"learn","/learn":"learn","/kaggle/sync":"learn","/video/inbox":"video","/video/inbox/delete":"video","/image/inbox":"image","/image/inbox/delete":"image","/image/requests":"image","/image/requests/done":"image","/forecast":"chat"}.get(p,"chat")
        if p in ("/video/inbox","/video/inbox/delete","/image/inbox","/image/inbox/delete","/image/requests","/image/requests/done") and not _auth_configured():
            return self.send_json(503, {"error": "recetor sem token no servidor: define RENDER_TOKEN (ou token por pessoa) no Render"})
        if p not in ("/tokens","/tokens/revoke") and not self.authorized(scope): return self.send_json(401, {"error": "token invalido ou sem permissao"})
        if p == "/video/inbox":
            try: n = int(self.headers.get("Content-Length") or 0)
            except Exception: n = 0
            if n < 1024: return self.send_json(400, {"error": "clipe vazio ou pequeno demais"})
            if n > VIDEO_MAX_BYTES: return self.send_json(413, {"error": "clipe grande demais para a caixa (máx 25MB)"})
            raw = self.rfile.read(n)
            kind = _video_kind(raw)
            if not kind: return self.send_json(415, {"error": "só aceito vídeo mp4 ou webm verdadeiro"})
            ext, ctype = kind
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            q = lambda k, lim: str((qs.get(k) or [""])[0])[:lim]
            vid = secrets.token_hex(8); fname = f"{vid}.{ext}"
            person = self.principal() or {}
            with LOCK:
                VIDEO_DIR.mkdir(parents=True, exist_ok=True)
                (VIDEO_DIR / fname).write_bytes(raw)
                store = load_store()
                item = {"id": vid, "file": fname, "owner": str(person.get("id")),
                        "request_id": q("requestId", 80), "title": q("title", 120),
                        "prompt": q("prompt", 500), "model": q("model", 60),
                        "seconds": q("seconds", 10), "size": len(raw),
                        "content_type": ctype, "created_at": time.time()}
                store["video_inbox"] = [item] + _video_items(store)
                _video_cleanup(store); save_store(store)
            return self.send_json(201, {"ok": True, "clip": _video_public(item),
                "note": "na caixa do servidor; abre a app (Vídeos) e ela importa para a Biblioteca"})
        if p == "/image/inbox":
            try: n = int(self.headers.get("Content-Length") or 0)
            except Exception: n = 0
            if n < 1024: return self.send_json(400, {"error": "imagem vazia ou pequena demais"})
            if n > IMAGE_MAX_BYTES: return self.send_json(413, {"error": "imagem grande demais para a caixa (máx 10MB)"})
            raw = self.rfile.read(n)
            kind = _image_kind(raw)
            if not kind: return self.send_json(415, {"error": "só aceito imagem png ou jpeg verdadeira"})
            ext, ctype = kind
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            q = lambda k, lim: str((qs.get(k) or [""])[0])[:lim]
            iid = secrets.token_hex(8); fname = f"{iid}.{ext}"
            person = self.principal() or {}
            with LOCK:
                IMAGE_DIR.mkdir(parents=True, exist_ok=True)
                (IMAGE_DIR / fname).write_bytes(raw)
                store = load_store()
                item = {"id": iid, "file": fname, "owner": str(person.get("id")),
                        "request_id": q("requestId", 80), "title": q("title", 120),
                        "prompt": q("prompt", 500), "model": q("model", 60),
                        "format": q("format", 20), "cfg": q("cfg", 10), "seed": q("seed", 20),
                        "source_id": q("sourceId", 120), "source_title": q("sourceTitle", 120),
                        "size": len(raw), "content_type": ctype, "created_at": time.time()}
                store["image_inbox"] = [item] + _image_items(store)
                _image_cleanup(store)
                # fila-kaggle-v417: imagem com requestId fecha o pedido
                rid = item.get("request_id")
                if rid:
                    for rq in _image_requests(store):
                        if str(rq.get("id")) == str(rid) and str(rq.get("owner")) == str(person.get("id")):
                            rq["status"] = "feito"; rq["done_at"] = time.time()
                save_store(store)
            return self.send_json(201, {"ok": True, "image": _image_public(item),
                "note": "na caixa do servidor; abre a app (Imagens) e ela importa para a Galeria"})
        try: data = self.body_json(5_000_000 if p in ("/kaggle/sync", "/nvidia/chat") else 200_000)
        except Exception: return self.send_json(400, {"error": "JSON inválido ou demasiado grande"})
        try:
            if p == "/forecast":
                series=data.get("series"); horizon=data.get("horizon",3)
                if not isinstance(series,list) or not (3 <= len(series) <= 1024) or not all(isinstance(x,(int,float)) and x==x and abs(x)!=float("inf") for x in series):
                    return self.send_json(400, {"error": "series precisa de 3 a 1024 números finitos"})
                try: horizon=max(1,min(256,int(horizon)))
                except Exception: return self.send_json(400, {"error": "horizon inválido"})
                out=forecast_timesfm([float(x) for x in series],horizon)
                if out is None:
                    return self.send_json(503, {"error": "TimesFM ainda não ligado neste servidor (pip install timesfm[torch])", "code": "timesfm_not_installed"})
                return self.send_json(200, out)
            if p in ("/tokens", "/tokens/revoke"):
                if not self.admin_authorized(): return self.send_json(401, {"error": "token admin invalido"})
                with LOCK:
                    store=load_store(); records=store.get("person_tokens") or []
                    if p == "/tokens/revoke":
                        target=str(data.get("id") or "")
                        found=False
                        for rec in records:
                            if str(rec.get("id"))==target: rec["revoked"]=True; found=True
                        if not found:
                            # revogar tambem token vindo de env: guarda tombstone
                            env=[x for x in _env_person_tokens() if str(x.get("id"))==target]
                            if not env: return self.send_json(404, {"error": "token nao existe"})
                            tomb=dict(env[0]); tomb["revoked"]=True; records.append(tomb)
                        store["person_tokens"]=records; save_store(store)
                        return self.send_json(200, {"ok": True, "revoked": target})
                    label=str(data.get("label") or "Pessoa")[:80]
                    scopes=[x for x in (data.get("scopes") or ["chat","image","search","learn","video"]) if x in ("chat","image","search","learn","video")]
                    try: days=max(1,min(365,int(data.get("days") or 90)))
                    except Exception: days=90
                    token_id=secrets.token_hex(6); raw=f"smp_{token_id}_{secrets.token_urlsafe(32)}"
                    rec={"id":token_id,"label":label,"sha256":_token_hash(raw),"masked":_masked_token(raw),
                         "scopes":scopes or ["chat"],"expires_at":time.time()+days*86400,"revoked":False,
                         "requests":0,"created_at":now()}
                    records.append(rec); store["person_tokens"]=records[-200:]; save_store(store)
                    # token cru so nesta resposta, uma vez; servidor fica com hash
                    return self.send_json(201, {"ok":True,"id":token_id,"token":raw,"masked":rec["masked"],"expiresAt":rec["expires_at"]})
            if p == "/image/inbox/delete":
                person = self.principal() or {}
                with LOCK:
                    store = load_store(); items = _image_items(store)
                    target = str(data.get("id") or "")
                    mine = [x for x in items if str(x.get("id")) == target and str(x.get("owner")) == str(person.get("id"))]
                    if not mine: return self.send_json(404, {"error": "imagem não está na caixa"})
                    for x in mine:
                        try: (IMAGE_DIR / str(x.get("file") or "")).unlink(missing_ok=True)
                        except Exception: pass
                    store["image_inbox"] = [x for x in items if x not in mine]
                    save_store(store)
                return self.send_json(200, {"ok": True, "deleted": target})
            if p == "/image/requests":
                prompt = str(data.get("prompt") or "").strip()[:500]
                if not prompt: return self.send_json(400, {"error": "prompt vazio"})
                blocked = _content_blocked(prompt)  # filtro-conteudo-v458
                if blocked: return self.send_json(403, {"error": "pedido bloqueado pelo filtro de conteúdo", "categoria": blocked})
                person = self.principal() or {}
                try: seed = int(data.get("seed", -1))
                except (TypeError, ValueError): seed = -1
                try: cfg = float(data.get("cfg", 8))
                except (TypeError, ValueError): cfg = 8.0
                with LOCK:
                    store = load_store(); items = _image_requests_cleanup(store)
                    # sem duplicados: mesmo dono+prompt+seed ainda na fila
                    dup = next((x for x in items if str(x.get("owner")) == str(person.get("id"))
                                and x.get("status") == "fila" and x.get("prompt") == prompt
                                and int(x.get("seed") or -1) == seed), None)
                    if dup:
                        save_store(store)
                        return self.send_json(200, {"ok": True, "request": _image_request_public(dup), "duplicado": True,
                            "note": "pedido já estava na fila — não dupliquei"})
                    item = {"id": "imgq_" + secrets.token_hex(8), "owner": str(person.get("id")),
                            "prompt": prompt, "negative": str(data.get("negative") or "")[:300],
                            "format": str(data.get("format") or "quadrado")[:20],
                            "cfg": max(1.0, min(15.0, cfg)), "seed": seed,
                            "model": str(data.get("model") or "sd15")[:30],
                            "title": str(data.get("title") or prompt)[:120],
                            "source_id": str(data.get("source_id") or "")[:120],
                            "source_title": str(data.get("source_title") or "")[:120],
                            "status": "fila", "created_at": time.time()}
                    store["image_requests"] = [item] + items
                    _image_requests_cleanup(store); save_store(store)
                return self.send_json(201, {"ok": True, "request": _image_request_public(item),
                    "note": "na fila do aluno; com a sessão Kaggle ligada, gera e volta sozinho para a Galeria"})
            if p == "/image/requests/done":
                person = self.principal() or {}
                with LOCK:
                    store = load_store(); items = _image_requests(store)
                    target = str(data.get("id") or "")
                    mine = [x for x in items if str(x.get("id")) == target and str(x.get("owner")) == str(person.get("id"))]
                    if not mine: return self.send_json(404, {"error": "pedido não está na fila"})
                    for x in mine: x["status"] = "feito"; x["done_at"] = time.time()
                    save_store(store)
                return self.send_json(200, {"ok": True, "done": target})
            if p == "/video/inbox/delete":
                person = self.principal() or {}
                with LOCK:
                    store = load_store(); items = _video_items(store)
                    target = str(data.get("id") or "")
                    mine = [x for x in items if str(x.get("id")) == target and str(x.get("owner")) == str(person.get("id"))]
                    if not mine: return self.send_json(404, {"error": "clipe não está na caixa"})
                    for x in mine:
                        try: (VIDEO_DIR / str(x.get("file") or "")).unlink(missing_ok=True)
                        except Exception: pass
                    store["video_inbox"] = [x for x in items if x not in mine]
                    save_store(store)
                return self.send_json(200, {"ok": True, "deleted": target})
            if p == "/chat":
                msgs = data.get("messages") or [{"role": "user", "content": str(data.get("message", ""))}]
                if (not isinstance(msgs, list) or len(msgs) > 40 or
                        any(not isinstance(m, dict) or not isinstance(m.get("content"), str) for m in msgs)):
                    return self.send_json(400, {"error": "messages inválidas"})
                msgs = [{"role": str(m.get("role", "user"))[:20], "content": m["content"][:8000]} for m in msgs]
                if not msgs or not msgs[-1]["content"].strip():
                    return self.send_json(400, {"error": "mensagem vazia"})
                return self.send_json(200, chat(msgs))
            if p == "/nvidia/chat":
                auth = self.headers.get("Authorization", "")
                key = auth[7:].strip() if auth.lower().startswith("bearer ") else ""
                msgs = data.get("messages")
                def valid_content(c):
                    if isinstance(c, str): return len(c) <= 30000
                    if not isinstance(c, list) or not c or len(c) > 8: return False
                    for part in c:
                        if not isinstance(part, dict): return False
                        if part.get("type") == "text" and isinstance(part.get("text"), str) and len(part["text"]) <= 30000: continue
                        url = (part.get("image_url") or {}).get("url") if part.get("type") == "image_url" else None
                        if isinstance(url, str) and (url.startswith("data:image/") or url.startswith("https://")) and len(url) <= 2_000_000: continue
                        return False
                    return True
                if (not isinstance(msgs, list) or not msgs or len(msgs) > 40 or
                        any(not isinstance(m, dict) or m.get("role") not in ("system", "user", "assistant") or not valid_content(m.get("content")) for m in msgs)):
                    return self.send_json(400, {"error": "messages inválidas para NVIDIA"})
                msgs = [{"role": m["role"], "content": m["content"]} for m in msgs]
                try:
                    return self.send_json(200, nvidia_chat(key, msgs, data.get("temperature", 0.2), data.get("max_tokens", 1800), str(data.get("model", "nvidia/nemotron-3-ultra-550b-a55b"))))
                except PermissionError as e:
                    return self.send_json(401, {"error": str(e)})
            if p == "/meta-image":
                auth = self.headers.get("Authorization", "")
                key = auth[7:].strip() if auth.lower().startswith("bearer ") else ""
                try:
                    return self.send_json(200, meta_image(key, str(data.get("prompt", "")), data.get("spentImages", 0), data.get("capImages", 200), data.get("capEurCents", 200)))
                except PermissionError as e:
                    return self.send_json(401, {"error": str(e)})
            if p == "/image":
                prompt = str(data.get("prompt", "")).strip()
                if not prompt: return self.send_json(400, {"error": "prompt vazio"})
                try: seed = int(data.get("seed", 0))
                except (TypeError, ValueError): return self.send_json(400, {"error": "seed inválida"})
                return self.send_json(200, image_route(prompt[:500], seed,
                    str(data.get("cfAccount", ""))[:64],
                    str(data.get("cfToken", ""))[:300],
                    str(data.get("hfKey", ""))[:300], str(data.get("quality","eco"))[:10],
                    {**{k:(str(data.get(k,""))[:300] if k!="ovh" else bool(data.get("ovh",True)))
                     for k in ("ovh","ovhKey","metaKey","stabilityKey","novitaKey","togetherKey","replicateKey","falKey","segmindKey","openrouterKey","openrouterImageModel")},
                     "kavel":bool(data.get("kavel",True)),"horde":bool(data.get("horde",True)),"freeOnly":bool(data.get("freeOnly")),
                     "useMeta":bool(data.get("useMeta")),"metaSpentCents":int(data.get("metaSpentCents") or 0),
                     "metaCapCents":min(200,int(data.get("metaCapCents") or 200))}))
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
            if p == "/kaggle/sync":
                return self.send_json(200, kaggle_sync(str(data.get("kaggle_username", "")).strip(), str(data.get("kaggle_key", "")).strip(), str(data.get("dataset_slug", "space-memory-training")).strip(), str(data.get("dataset_jsonl", "")), str(data.get("image_jsonl", "")), str(data.get("image_config_json", ""))))
            return self.send_json(404, {"error": "endpoint não existe"})
        except ValueError as e:
            return self.send_json(400, {"error": str(e)})
        except RuntimeError as e:
            return self.send_json(502, {"error": _safe_error(e)})
        except Exception as e:
            return self.send_json(500, {"error": _safe_error(e)})

if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    print(f"Space Memory API em http://0.0.0.0:{port}")
    ThreadingHTTPServer(("0.0.0.0", port), Handler).serve_forever()
