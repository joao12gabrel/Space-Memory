# v310 — Acessórios por género, orientação, HUD/troca de armas, edição por chat

Pedido do Joao (2026-12-16): acessórios autênticos de cada jogo (Subway tem
moedas, foguete, poderes), personagem virado corretamente (nunca de lado),
HUD da arma e troca de arma como num jogo a sério, e editar arma/efeito/HUD
pelo chat através do híbrido.

## O que entrou
- **Novo `genreAccessories.ts`**: catálogo por género — só o que pertence.
  Endless/Subway: moedas + power-ups íman, foguete/jetpack, super salto,
  prancha/hoverboard, multiplicador ×2. Shooter: armas trocáveis + HUD de
  arma, granada só se pedida. Futebol/pesca: nada disto.
- **Power-ups endless reais** (antes excluídos do endless): nascem nas
  faixas a cada ~6 linhas (reciclados, determinísticos), visíveis na cena
  do blueprint (íman/jetpack/prancha nomeados) e no runtime com efeito:
  íman atrai moedas das faixas vizinhas, jetpack voa sobre
  obstáculos/comboios, super salto salta mais alto, prancha protege de uma
  batida, multiplicador dobra moedas/pontos. Tempo restante no HUD.
  `powerupsEnabled` ligado nas bases endless; híbrido deteta endless sem
  power-ups e liga num clique.
- **Orientação correta**: jogador nasce `ry=180` (frente do jogo, de costas
  para a câmara, nunca herdado/de lado); inimigos da arena/faixas/monstro
  encaram o jogador (antes de costas, ry=180). Híbrido ganha regra
  `orientacao-personagem`: verifica rotação de jogador e
  inimigos/NPC de combate (formações de futebol, peões e figurantes com
  rota própria ficam), corrige num clique/chat e na autocorreção da
  criação. A visão da cena fotografada confirma o mesmo no feedback.
- **HUD de arma**: chip tocável com arma atual + efeito + munições/reserva
  + próxima arma (toca para trocar; Tab/V/LB continuam). Estilo
  visível/grande/discreto editável.
- **Edição por chat via híbrido**: «não gostei da arma, troca para
  espingarda com efeito neon», «muda o HUD da arma para maior», «põe
  granadas» aplicam direto no jogo aberto com snapshot antes («voltar
  atrás» desfaz), sem código para copiar. Jogo sem armas (futebol) fica
  puro: a app explica e oferece híbrido em vez de contaminar. Criação de
  jogo novo continua a vencer a edição.
- Arma/efeito/HUD/granadas guardados na lógica do jogo (sanitizados);
  preview arranca com a arma escolhida e diz o efeito ao trocar.

## Prova
`validateGenreAccessories` (catálogo por género, orientação de lado vs
correta, parse de edição com fixtures incl. pergunta/criação recusadas) +
`validateHybridFix` + `validateBlueprintEcs` nas Definições; varredura
endless/FPS/futebol/cidade com orientação 0 problemas; tsc limpo; build
Vite OK (marcador `acessorios-genero-orientacao-hud-armas-chat-v310`);
tester 229 ✅ 0 ❌.

## Falta provar no telemóvel do Joao
Cabeçalho v310; apanhar íman/jetpack/prancha no Subway e ver efeito+HUD;
personagem de costas a correr; chip da arma a trocar ao toque; editar arma
pelo chat e voltar atrás. Nota: versões v300–v309 de outros agentes
entraram em paralelo na mesma árvore; esta construiu sobre elas sem
reverter (marcador renomeado de v300 para v310).
