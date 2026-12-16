# v318 — Endless runner com lógicas do género

Pedido do Joao (captura 2026-12-16): HUD sobreposto com vida 78/100 e
distância/moedas misturados, personagem enorme, faixas sem vida. Pesquisar
lógicas de endless runner e aplicar o que dá bons resultados.

## Lógicas pesquisadas (fontes grátis na web, sem chave)
- 3 faixas + 4 deslizes (esquerda/direita/saltar/rolar); cada obstáculo
  pede um verbo: barreira baixa = saltar, barra alta = rolar, comboio =
  mudar de faixa ou subir pela rampa para o teto.
- Velocidade sobe gradualmente com a distância até um teto; abertura calma.
- Padrões em blocos justos: nunca bloquear as 3 faixas, sempre uma livre;
  dificuldade por bandas de distância.
- Moedas em linhas/arcos a indicar o caminho seguro; power-ups
  temporizados com tempo no HUD (íman, jetpack, super salto, prancha,
  multiplicador).
- Perseguidor + tropeçar: erro pequeno aproxima o perseguidor e abranda;
  segundo erro seguido termina; bater de frente termina logo.
- Missões curtas que dão segundo objetivo e sobem o multiplicador;
  recorde guardado; moedas para loja/skins.

## O que entrou
- `endlessLife.ts` (lógica pura testável): velocidade por distância,
  multiplicador ×1–×5 (×2 extra com power-up), bandas de dificuldade,
  tropeçar/apanhado/bater, perseguidor, missões, recorde local.
- HUD limpo num chip único topo-centro: distância · pontos · moedas · ×,
  power-up ativo com tempo, missão seguinte por baixo; **sem barra de
  vida no endless puro** (blueprint `health:false` + preview esconde).
- Obstáculos justos por banda (2 faixas bloqueadas no máximo), rampa
  antes de alguns comboios (sobe para cima), moedas em arco sobre
  barreiras baixas e em linha na faixa livre.
- Perseguidor visível atrás no arranque e quando tropeças; tropeçar
  abranda e avisa, segundo tropeço seguido = apanhado, comboio/bloco
  de frente = fim. Prancha continua a proteger uma batida.
- Deslizar natural ao dedo no endless: esquerda/direita muda de faixa,
  cima salta, baixo rola (antes rodava a câmara). Câmara mais longe
  (zoom 1.62) a ver as 3 faixas, personagem à escala humana de costas.
- Missões (30 moedas, 500 m, 10 saltos, 3 power-ups), recorde de
  distância/pontos guardado no telemóvel, moedas para a loja/skins.
- Género puro sem tiros/vida; híbrido Subway+tiros mantém vida/munições.

## Testes
- `validateEndlessLife`: velocidade sobe e tem teto, faixa livre,
  bandas, multiplicador, tropeçar→apanhado, comboio=bater, missões.
- Blueprint: endless puro nasce sem vida/tiros, com moedas.
- tsc limpo, build Vite OK (marcador `endless-runner-logicas-genero-v318`),
  tester completo verde. Check v318 nas Definições.

## Por provar no telemóvel do Joao
Cabeçalho v318, HUD sem sobreposições, deslizar a mudar de faixa/saltar/
rolar, perseguidor e tropeçar, rampa para o comboio, velocidade a subir,
recorde/missões e feedback dentro da app.
