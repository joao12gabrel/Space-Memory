# v293 — Arena FPS a sério + híbrido cena×blueprint

Problema (Joao, 2026-12-15 à noite): ao pedir um jogo de tiro/FPS, o
texto prometia «arena fechada com paredes, cobertura e spawns», mas o
mapa visível era o terreno genérico inicial (planície/cidade com
árvores/água), igual aos outros géneros.

## Causa confirmada no código
- A cena FPS só criava 3 inimigos + 2 coberturas: sem chão de arena,
  paredes ou spawn. O chão vinha do terreno procedural genérico.
- O FPS herdava o ambiente do projeto anterior (o blueprint aceitava o
  ambiente passado pela rota) e altura/árvores/água do mundo antigo.
- O plano afirmava «✓ Mapa/câmara/controlos são do género (não
  herdados de outro jogo)» sem verificar a cena aplicada.
- O híbrido visual+código comparava dados com regras soltas; para
  shooter só tinha «inimigo perto do spawn». Nunca comparava a cena
  com o blueprint/género.

## Correções
- **Arena FPS real na cena** (`fpsArenaObjects`, reutilizado pelo
  híbrido): chão de betão, linha central, 4 paredes + cantos
  reforçados, spawn do jogador marcado, 5 coberturas, caixa de
  munições, kit de vida, alvo e 3 inimigos longe do spawn — objetos
  nomeados/visíveis no Estúdio.
- **Ambiente `arena`** novo: terreno plano de betão, sem árvores,
  água, flores ou rochas de decoração (ThreeViewport,
  RealisticViewport, terreno 2D e física/colisores). FPS/sobrevivência
  nunca herda ambiente/altura/árvores/água do projeto anterior;
  ressincronização de projetos antigos também força arena.
- **Texto só com o verificado**: a mensagem de criação conta os
  objetos reais da cena («Verificado na cena aplicada: chão ✓ ·
  4/4 paredes · spawn ✓ · 5 coberturas · munições ✓ · 3 inimigos
  (mais perto a 12 m) · ambiente arena fechada ✓»). A afirmação não
  verificada «não herdados» saiu do plano.
- **Híbrido cena×blueprint**: nova regra `fps-sem-arena` (chão/
  paredes/spawn/coberturas/munições/ambiente) e equivalentes óbvios
  `genero-sem-mapa` (futebol sem balizas/bola, pesca sem cais/peixes,
  kart sem pista, plataformas sem plataformas, sandbox sem blocos,
  endless sem túnel/comboios, puzzle sem labirinto, luta sem ringue).
  Corre logo na criação (chat do zero, chat criador, multi-parte e
  seletor de mapa do Estúdio), antes da mensagem final, e corrige
  automaticamente dizendo o que corrigiu; no painel continua um
  clique («Construir a arena FPS» / «Reconstruir o mapa do género»).
  No híbrido triplo, adversários de futebol perto da bola já não
  contam como «inimigos colados ao spawn» (só inimigos shooter).
- Bugs pré-existentes encontrados pelos validadores: na
  ressincronização, `ammoEnabled`/`inventoryEnabled` estavam dentro
  de um comentário (nunca desligavam); expectativa antiga do validador
  de rotas para «futebol estilo Minecraft» (híbrido sandbox desde
  v291).

## Verificação
Validadores blueprint/híbrido/géneros/skill/controlos/painel/rotas
verdes (incl. FPS a partir de floresta/pesca → arena; triplo 76
objetos e puros Subway/futebol/Minecraft sem diagnóstico híbrido),
TypeScript limpo, build Vite e tester completo. Prova final de
toque/FPS/Android e SerpApi com a chave do Joao continua no telemóvel
dele; reteste no browser pelo agente principal com feedback dentro
da app (Fixe/Mais ou menos/Não fixe), dois prompts por jogo.
