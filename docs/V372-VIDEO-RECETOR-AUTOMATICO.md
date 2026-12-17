# v372 — Vídeo: recetor automático com servidor/token

Joao (2026-12-17 00:29): forma gratuita com servidor/token para o
clipe voltar sozinho à app, sem importar à mão.

## Como funciona (grátis, servidor que já existe)
1. **Servidor** `space-memory-api` (Render free, já dele): novos
   endpoints `POST /video/inbox` (notebook envia `clipe.mp4`),
   `GET /video/inbox` + `GET /video/inbox/<id>` (app procura/descarrega),
   `POST /video/inbox/delete` (app apaga após importar).
   Auth por token, scope `video`; sem token configurado no servidor
   recusa **503** — nunca caixa aberta. Só mp4/webm verdadeiro
   (magic bytes), máx. 25MB, por pessoa, retenção **10 clipes / 7 dias**
   com limpeza automática. Render free é efémero: caixa de correio
   temporária, não arquivo; servidor dorme após ~15min (primeira
   chamada acorda, ~1min).
2. **Notebook**: última célula envia o clipe com o token pedido em
   `getpass` (escondido) — o token **nunca** vai dentro do notebook
   nem no chat. URL do servidor (não é segredo) vai embutida se
   estiver nas Definições; sem isso explica e mantém import manual.
3. **App**: cartão «📥 Recetor automático» em Vídeos; com servidor+
   token nas Definições procura ao abrir e de minuto a minuto (ou
   botão «Procurar vídeos novos»), importa para a Biblioteca ligado
   ao pedido (marca «pronto»), respeita retenção local e apaga da
   caixa. Clipe >6MB fica na caixa com aviso honesto. Dedupe por
   `inboxId`. Sem configuração, o cartão mostra os passos exatos.

## Passo que é do Joao (conta/token dele, nunca no chat)
1. Render → `space-memory-api` → Environment →
   `SPACE_MEMORY_TOKEN` = palavra-passe longa inventada por ele.
   (O deploy do código novo vem deste push, se o serviço seguir o repo.)
2. App → Definições → URL da API Render =
   `https://space-memory-api.onrender.com` e «O meu token Render» =
   o mesmo token.
3. Descarregar notebook novo do pedido, correr no Kaggle/Colab e, na
   última célula, colar o token quando pedir. Abrir Vídeos: o clipe
   entra sozinho na Biblioteca.

Gerar continua no Kaggle/Colab (GPU grátis); isto automatiza só o
regresso. Sem jogos, sem contas criadas por Muse, sem chaves no chat.

Testes: `validateVideoInbox`, `validateVideoInboxNotebook`, tester
completo verde, `tests/test_api.py` com recetor (503 sem token, 401
token errado, 415 não-vídeo, 201→lista→download→delete→404), tsc
limpo, build Vite OK (marcador v372 no bundle). Prova pendente: token
do Joao no Render/Definições + primeiro clipe real a voltar sozinho
no telemóvel.
