# v320 — Texturas por objeto + personagem do género

Pedido do Joao (2026-12-16): comboio com textura mais realista, obstáculos
com a sua textura/forma reconhecível, desenhar com código de estilo onde
não há textura («desenhar com CSS» traduzido para materiais/primitivas
compostas no Three.js, não HTML por cima do jogo), personagem melhor por
género, jogo rápido sem efeitos onde não devem aparecer.

## O que entrou
- Novos materiais procedurais próprios em `materials3d.ts` (sem downloads,
  sem assets copiados, canvas 128px em cache como os outros): `train`
  (banda de janelas, faixa laranja, painéis/portas, saia escura), `hazard`
  (listras diagonais laranja/branco com moldura), `crate` (tábuas + cruz),
  `roof` (fileiras de telhas), `rail` (travessas + carris brilhantes),
  `glass` (gradiente + caixilho + reflexo), `rubber` (piso do pneu).
- `mapLife.materialForObjectName`: a textura da própria coisa ganha ao
  genérico — comboio já não é «metal», barreira é listrada, caixa de
  madeira tem cruz, pneu é borracha, carril/travessa, janela/vidro,
  telhado. `applyGenreMaterials` sobe material genérico (metal/madeira/
  pedra/liso) para a textura específica; escolha específica fica.
- Endless: comboios nascem `train` com frente para-brisas `glass` e dois
  faróis emissivos; barreiras nascem `hazard`. Props de vida: caixa
  `crate`, cones `hazard`, pneu `rubber`.
- Personagem por género (`gameSkins.GENRE_DEFAULT_SKIN`): corredor
  (endless/plataformas), futebolista, pescador, lutador, soldado
  (FPS/ondas), construtor (sandbox), motoqueiro (kart), cavaleiro
  (tower), ninja (esconde-esconde), explorador (aventura/terror/labirinto).
  Loja equipada continua a mandar (v317). Escala humana, orientação de
  costas e animação sincronizada já vinham de v283/v303/v310.
- Híbrido continua a detetar placeholder/sem textura (`formas-placeholder`,
  `materiais-genero`) e a corrigir num clique; varredura sem placeholders.

## Limites honestos
Textura procedural desenhada, não fotografia nem modelo AAA; leve no
Android (cache partilhada, sem downloads). Sensação/FPS reais só o
telemóvel do Joao prova.
