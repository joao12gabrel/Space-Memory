# v431 — Segurança: CSP, cache e export sem segredos

Resposta à análise externa da v430 (Joao aprovou melhorar). O que ela
apontou e o estado real no código:

## 1. CSP apertada (`app/index.html`, servido em `web/index.html`)
- `script-src` **sem `'unsafe-inline'`**: o script inline de verificação
  de atualização saiu para `app/public/update-check.js` (servido como
  `./update-check.js`, CURRENT=431). Restam `'self'`, `'wasm-unsafe-eval'`
  (WASM: Pyodide/ONNX/Rapier), `blob:` (workers/sandbox) e
  `https://cdn.jsdelivr.net` (Pyodide, onnxruntime, transformers, draco —
  carregados dinamicamente; SRI não se aplica a import dinâmico/importScripts
  e vendorizar são dezenas de MB, por isso jsDelivr fica, só para scripts).
- `connect-src` deixou de ser `https: http: ws: wss:` aberto: lista
  explícita dos domínios realmente usados (Groq, OpenRouter, Gemini,
  SambaNova, Cohere, Zro, `*.onrender.com`, `*.workers.dev` para o Worker
  FLUX do utilizador, Openverse/Wikimedia/Wikipedia/Wikidata, Pexels,
  Unsplash, Pixabay, SerpApi, GitHub, Kaggle, Hugging Face, jsDelivr,
  fontes Google, allorigins, r.jina.ai, StackExchange, noembed, YouTube,
  RAWG, Giant Bomb, FreeToGame, Poly Haven, Sketchfab, Poly Pizza, Poof,
  storage.googleapis.com) + `http://localhost:*`/`127.0.0.1:*` (Ollama/SLM
  locais). **Limite honesto:** um endpoint próprio remoto fora desta lista
  (custom/SLM noutro domínio) passa a ser bloqueado pela CSP — é a troca
  consciente por fechar a exfiltração; localhost continua a funcionar.
- `frame-src` fechado: `'self' blob: data:` + YouTube (embeds). Antes era
  `https:` aberto.
- `img-src`/`media-src` mantêm `https:` (sem `http:`): imagens/vídeos de
  referência licenciada vêm de qualquer origem; imagem não executa código.
- `style-src` mantém `'unsafe-inline'`: estilos inline do React/Tailwind;
  injeção de estilo é risco muito menor que script e removê-lo parte a UI.
- `frame-ancestors 'none'` acrescentado (anti-clickjacking via meta CSP).
- GitHub Pages não permite headers HTTP: CSP continua via `<meta>`, que é
  mais fraca que header — limite da hospedagem, registado.

## 2. SRI / externos
- Único recurso externo no HTML: CSS de fontes Google. SRI impossível:
  o CSS varia por User-Agent. Risco limitado a estilo (style-src só
  fonts.googleapis.com; font-src só fonts.gstatic.com).
- Scripts externos só jsDelivr, dinâmicos (ver acima). Sem analytics/CDN
  de UI. Todo o resto é bundle próprio com hash.

## 3. Cache / versões presas
- Assets do Vite já saem com hash no nome (`assets/index-<hash>.js`).
- Service worker: cache renomeada `sm-static-v431` (estava v419 — caches
  antigas são apagadas no activate), HTML/`version.json` sempre
  `no-store`, só assets versionados entram em cache.
- `update-check.js` com CURRENT=431 + banner de nova versão;
  `version.json` coerente: version 431, hash c431f00e0001 =
  `APP_BUILD_HASH` em `appVersion.ts`.

## 4. Export/backup sem segredos — auditado e testado
- `exportFullBackup` só inclui preferências inofensivas via allowlist
  (`sanitizeImportedSettings`: nome, modo de raciocínio, 3 interruptores);
  chaves/tokens/endpoints nunca entram. Importação volta a filtrar.
- Novo `validateExportNoSecrets`/`validateSecurityV431`
  (`seguranca-csp-cache-export-v431`): falha se o JSON contiver valores
  de segredo conhecidos ou qualquer nome de campo de chave/token.
  Ligado ao testador das Definições e ao `tests/tester.mjs`.
- Cofre AES-GCM (v242) mantém-se: localStorage sem chaves em claro.

## Limites honestos
- CSP em `<meta>` ≠ header; XSS na mesma origem continua o risco residual
  principal (mitigado: zero `innerHTML`/`dangerouslySetInnerHTML`, React
  escapa o chat).
- Endpoint próprio remoto fora da lista connect-src fica bloqueado.
- Prova final continua a ser o telemóvel do Joao a abrir a v431.
