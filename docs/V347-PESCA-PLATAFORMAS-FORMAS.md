# v347 — Pesca no lago, plataformas só estrelas, formas reconhecíveis

Correções do teste longo v306/v336 (2026-12-16), sem retirar funções.
HUD essencial/dessincronia de v311–v321 confirmados sem regressão.

## Pesca
- Causa: o mundo herdava altura/água do projeto anterior; o cais e os
  peixes ficavam em terra e o lago só aparecia no horizonte.
- Lago de pesca visível sob o cais + margem de areia; mundo da pesca
  fixo (altura baixa, água junto ao cais, sem vulcão herdado).
- Peixes com cauda dentro da água; cana com linha, carreto e bóia na
  água; pescador nasce no cais, chapéu, sem armas (preview também
  bloqueia armas herdadas em pesca/plataformas/futebol).
- Controlos coerentes: X lançar cana, Y recolher na mordida; HUD só
  contador de peixes.

## Plataformas
- HUD só ⭐ estrelas (sem moedas/corações/taça por defeito; moedas só
  se pedidas). Essencial do género = contador de estrelas.
- X = Impulso (dash real), nunca «Atacar»; Y checkpoint.
- Bandeira de meta/checkpoint com mastro e pano (não cone), plataformas
  de relva texturadas, árvores com copa de folhas.

## Formas reconhecíveis (render)
- Estrela extrudida em forma de estrela (nunca esfera), árvore tronco +
  copa de folhas texturada (nunca cone liso), peixe corpo+cauda+olho,
  bandeira mastro+pano, cone de trânsito listrado com base, junco em
  caules finos, painel/cartaz com moldura. Comboio texturado (v320)
  mantido; obstáculos com a textura do que são.

Testes: `validateGenreSceneFixes` + check v345 nas Definições,
`validateEssentialHud`/`validateGameControls` alargados, tsc, build,
tester. Prova pendente: cabeçalho v345 servido e teste no telemóvel
(cais sobre o lago, peixes na água, HUD plataformas só estrelas).
