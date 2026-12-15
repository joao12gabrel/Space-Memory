# v239 — Auditoria de segurança entrada → saída + boas-vindas chaves próprias

Marcador: `auditoria-seguranca-boas-vindas-chaves-v239`

**Não é lançamento público nem partilha.** A app continua pessoal; isto prepara
a segurança para o futuro sem divulgar nada.

## Revisto
- Entrada: chat/links/YouTube, anexos, imagens, GLB, backups JSON,
  SceneDocument, biblioteca de fundos, link de jogo partilhado `#jogo=`.
- Processamento: markdown React sem HTML cru, SVG IA sanitizado, código em
  iframe sandbox, sandbox JS em Worker, validação de storage/backup.
- Chaves/dados: definições locais, backups, exports treino/Kaggle, Render.
- Saída: downloads, HTML/PWA/APK, link offline, fontes externas, API Render.

## Corrigido nesta versão
1. **Boas-vindas chaves próprias** (`WelcomeKeysModal`): só instalação nova
   sem chaves e sem trabalho anterior. Explica chaves só no aparelho, dados
   locais, quotas próprias, servidor opcional próprio; botões Groq/OpenRouter/
   Google AI Studio, colar chaves ou continuar sem chaves. Quem já usa a app
   não é interrompido.
2. **Sem defaults pessoais para outra pessoa:** nome, URL Render e repo GitHub
   deixam de vir preenchidos com os do dono. Definições já guardadas no
   telemóvel do Joao ficam intactas. Reserva Kavel via servidor só usa Render
   definido pela própria pessoa.
3. **Link de jogo partilhado:** já não substitui automaticamente. Pede
   confirmação, faz backup do jogo atual, sanitiza a cena com
   `sanitizeStudio3DProject`, limita link a 20 000 caracteres e
   descompressão a 2 MB (anti zip-bomb), volta a remover segredos.
4. **CSP + referrer:** `Content-Security-Policy` no index (`object-src none`,
   `base-uri self`, tipos controlados) e `referrer no-referrer`.
5. **Iframes/mensagens:** página externa sem `allow-forms/allow-popups`;
   consola do código só aceita mensagens do próprio iframe sandbox, tipos
   conhecidos e texto limitado.
6. **Importações:** biblioteca de fundos com teto 25 MB (backup/SceneDocument
   já tinham tetos e validação).
7. **API Render:** CORS deixou de ser `*`: só origem da app publicada +
   localhost, extensível por `SPACE_MEMORY_ALLOWED_ORIGINS`; origem estranha
   de browser recebe 403 antes de gastar quota. Cabeçalhos `nosniff`,
   `no-referrer`, `no-store`; rate-limit também em GET; health v239.

## Já estava bem (verificado)
- Sem segredos reais no código/frontend/GitHub (scan de padrões de chaves).
- Backup exporta sem chaves/endpoints; importar backup nunca aceita chaves,
  endpoints, rotas nem desligar confirmação Meta.
- Storage valida projetos/mensagens/galeria/definições campo a campo.
- Código do chat corre em iframe `sandbox="allow-scripts"` (origem opaca).
- SVG da IA rejeita script/eventos/links externos/raster embutido.
- API: SSRF protegido em URLs externas, corpos limitados, erros sem chaves,
  rate-limit POST, token opcional `SPACE_MEMORY_TOKEN`.

## Riscos restantes honestos
- Chaves no browser vivem em `localStorage`: qualquer XSS futuro na app ou
  extensão maliciosa poderia lê-las. CSP/sandbox reduzem, não eliminam.
  Nunca colar chaves em sites/chats; usar chaves grátis revogáveis.
- API Render sem `SPACE_MEMORY_TOKEN` continua chamável por pedidos sem
  `Origin` (curl/scripts): CORS protege browsers, não é autenticação.
  Antes de divulgar, definir token no Render ou contas/limites por pessoa.
- Endpoints personalizados definidos pela pessoa recebem a chave dessa
  pessoa por desenho; só usar endpoints de confiança.
- `npm audit` não correu neste ambiente (registry bloqueou o endpoint de
  auditoria com 403); dependências não foram auditadas por essa via.
- Prova final no Android do Joao: cabeçalho v239, boas-vindas só em
  instalação limpa, link partilhado pede confirmação, chat/imagens/jogo
  normais sem regressão da CSP.
