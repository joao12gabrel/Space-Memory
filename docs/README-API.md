# Space Memory API — a nossa API (grátis)

Servidor próprio em `api/app.py`, só Python padrão, sem custos.
É ele que fala com os modelos (NVIDIA/Groq/OpenRouter/LLM7), gera
URLs de imagem, guarda referências de vídeo e aprendizagens.

## Endpoints
- `GET /health` — estado e provedores ligados
- `POST /chat` — `{"messages":[...]}` → `{"text","model"}`
- `POST /image` — `{"prompt":"gato astronauta"}` → `{"url"}`
- `GET/POST /references` — referências de vídeo para aprender
- `POST /learn` — feedback/aprendizagens
- `GET /export` — dataset de destilação

## Pôr online grátis no Render (3 passos, ~5 min)
1. render.com → **New → Blueprint** → escolhe o repositório `Space-Memory`.
   Ele lê o `render.yaml` e cria o serviço `space-memory-api` (plano free).
2. No serviço criado → **Environment** → adiciona as chaves que tiveres
   (opcionais): `NVIDIA_API_KEY`, `GROQ_API_KEY`. Sem chaves também
   funciona (LLM7 gratuito). **Nunca** metas chaves no GitHub.
3. Copia o URL do serviço (ex.: `https://space-memory-api.onrender.com`),
   abre o Space Memory → Definições de modelos → cola em
   **"URL da nossa API"** → Guardar. Testa com "olá".

Nota: no plano free do Render o serviço "adormece" sem uso e a
primeira resposta pode demorar ~30-60s. É normal.

## Chave NVIDIA grátis (para gerar com Llama 3.3 70B)
A conta e a chave são tuas — ninguém as pode criar por ti.
1. Vai a **build.nvidia.com** → **Sign up** (cria conta gratuita).
2. Escolhe um modelo, ex.: **Llama 3.3 70B Instruct** → **Get API Key**.
3. Copia a chave `nvapi-…` e cola num sítio só:
   - na app: Definições de modelos → "Chave NVIDIA NIM" (fica só no teu aparelho), **ou**
   - no Render: Environment → `NVIDIA_API_KEY` (a nossa API passa a usá-la para todos).
4. **Nunca envies a chave por chat** a ninguém, nem a mim.

## Testar local
`python3 api/app.py` → abre `http://localhost:8000/health`
Testes: `python3 -m unittest discover -s tests -v`
