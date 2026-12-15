# v222 — Água com física, lava/vulcão, gelo e poeiras

Pedido do Joao (2026-12-15 07:49): água pouco realista/quase não aparece;
movimento da água como física, reagir quando o personagem toca/entrar;
lava e vulcão com fogo no topo (ilha), efeitos de gelo, poeiras de calor
e de frio à volta do mundo — detalhe melhor que as ferramentas do mercado.

## Água (`agua-fisica-lava-vulcao-gelo-poeiras-v222`)
- Malha segmentada 56×56 com **ondas nos vértices** (3 ondas cruzadas),
  mais opaca/visível, brilho clearcoat e espuma.
- **Ripples**: anéis que expandem e morrem onde o jogador mexe na água,
  somados à superfície; **salpicos** com gravidade ao mexer/entrar/cair.
- **Física no preview** (`waterInteraction`): entrar abranda (×0,68; fundo
  ×0,52), arrasto horizontal, flutuação (buoyancy) e, em água funda,
  animação **nadar** + saltar para subir. Salpico + som ao entrar e ao
  aterrar na água; mensagem honesta no HUD.

## Vulcão/lava/fogo
- `world.volcano` (ilha/montanhas por omissão; chat “mete um vulcão com
  lava”, “tira o vulcão”; botão 🌋 no painel Mundo). Cone de rocha longe
  do spawn, cratera com lava emissiva pulsante, **lava a escorrer** pela
  encosta, luz laranja que tremeluz e **fogo/brasas a subir**.

## Gelo e poeiras ambientais
- Cristais de gelo translúcidos nas zonas de neve/montanha.
- Poeiras por ambiente (`ambientFx` auto/calor/frio/brasas/pólen/off):
  calor deriva no deserto/cânion, neve cai no frio, brasas sobem com
  vulcão, pólen flutua no resto. Chat: “poeira de calor”, “poeira de
  frio”, “sem poeiras”. Botões no painel Mundo.

## Testes (antes de entregar, como pedido)
- Unitário tsx: ondas mexem, ripple nasce/morre, água rasa/funda/seco,
  chat vulcão/lava/poeiras, vulcão longe do spawn e **movimento**:
  frente z→−5,4, trás volta, lado x→4,4, salta e aterra, apoios de pé,
  pernas opostas — `AGUA LAVA GELO POEIRAS MOVIMENTO V222 OK`.
- `tsc --noEmit` limpo · build Vite OK · tester automático 🎉 tudo verde
  com check v222.

Limite honesto: física leve própria (não é simulação de fluidos completa);
prova visual/toque/som final é no Android do Joao.
