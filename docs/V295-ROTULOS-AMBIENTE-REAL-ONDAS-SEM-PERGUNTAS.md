# v295 — Rótulos do ambiente real + sobrevivência por ondas + sem perguntas

Defeitos do teste browser v293 (2026-12-16): a arena FPS e o futebol
puros estavam certos na cena, mas o texto vazava o ambiente herdado —
FPS «em floresta»/«floresta à noite» com arena fechada, futebol «em
ilha/lago» com campo, áudio «arena aventura leve e luminosa» num
pedido noturno; «FPS de sobrevivência» reutilizava o molde FPS sem
mecânica própria; futebol com «sem perguntas» fez perguntas.

## Correções
- **Rótulos do ambiente real**: título/resumo/plano nascem da
  cena/género aplicados (FPS/sobrevivência = arena fechada, futebol =
  campo de relva, pesca = lago/cais, Subway = túnel fechado, luta =
  ringue…), nunca do ambiente herdado/anterior. O blueprint força o
  ambiente do género (sports/platform/puzzle = plains, fighting =
  arena) e o chat criador/skill do zero idem — «floresta»/«ilha» do
  jogo anterior já não aparecem em FPS/futebol.
- **Áudio pela hora real**: ambiente `arena` tem clima próprio
  («arena tensa de combate»); noite força «noturno tenso e escuro»
  (música/ambiente/escala), nunca «aventura leve e luminosa» à noite.
  A descrição de áudio da ficha segue noite/género.
- **Sobrevivência por ondas** (`survival-waves`): «FPS de
  sobrevivência/ondas/zumbis» liga sistema próprio — variável `onda`
  + `inimigos_restantes` no HUD, portão de entrada das ondas e
  reabastecimento (munições/vida) entre ondas como objetos visíveis,
  onda 1 com 3 inimigos longe do spawn; no preview, limpar a onda
  avança o contador, repõe inimigos mais resistentes pelo fundo da
  arena e reabastece munições (+24) e vida (+30). A disposição de
  coberturas/inimigos da arena varia com a seed do pedido (3 layouts),
  para não ser sempre o mesmo molde. Texto só afirma o verificado
  («Ondas verificadas na cena: …»).
- **Sem perguntas a sério**: «cria já/sem perguntas/faz logo/sem
  confirmar» suprime perguntas de refinamento em todos os géneros
  (ficha, skill do zero e plano) e a app diz os defaults assumidos
  (ex.: futebol = contra IA, 5v5, 180s; FPS = 1ª pessoa, arena, 3
  inimigos; sobrevivência = onda 1 com 3 inimigos).

## Verificação
Validadores blueprint/géneros/skill/híbrido/snapshots verdes
(incl. FPS à noite a partir de floresta → «em arena fechada» sem
«floresta»; futebol a partir de ilha → «em campo de relva» sem
«ilha/lago»; sobrevivência com ondas/portão/reabastecimento e seed a
variar a arena; futebol/FPS «sem perguntas» com 0 perguntas e
defaults ditos). Varredura: FPS 23 objetos, sobrevivência 26,
futebol 43, triplo 76, Subway 119, Minecraft 35, pesca 36, kart 32,
plataformas 14 — sem regressão; snapshot/rollback v294 intacto.
TypeScript limpo, build Vite, tester completo com check v295.
Prova final no telemóvel do Joao: cabeçalho v295, criar FPS à noite,
sobrevivência por ondas (limpar a onda 1 e ver a onda 2) e futebol
«sem perguntas», com feedback dentro da app.
