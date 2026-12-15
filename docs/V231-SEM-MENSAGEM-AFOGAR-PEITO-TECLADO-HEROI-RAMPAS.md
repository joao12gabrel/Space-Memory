# v231 — Sem mensagem de obstáculo, afogar ao peito, teclado, herói, rampas

Pedido do Joao (2026-12-15): a mensagem “Objeto sólido — não atravessa”
não é para aparecer; água aos pés anda, ao peito afoga-se; teclado/gamepad
frente=frente, trás=trás, direita/esquerda certas, salto em botão separado;
herói com roupa/braços/pernas melhores; subir caminhos/rampas sem saltar.

## Feito
- Mensagem de obstáculo removida (parede/árvore/objeto e arma bloqueada):
  para/desliza em silêncio, com faíscas/som quando aplicável.
- Água por zonas: rasa (pés/joelhos) anda a 82%, cintura abranda a 56%,
  peito/fundo afoga-se — animação `drown` (braços a bater, cabeça a lutar),
  aviso “volta para a margem”, perde vida após 3,5 s, não nada para cima.
- Teclado: removida a inversão da câmara à frente; setas/WASD só movem em
  todos os 14 perfis (endless/luta/ritmo já não usam ▲/▼ para saltar/agachar);
  salto é A/Espaço, botão separado do D-pad.
- Herói: casaco curto com peito/gola/fecho/bolsos, cinto com fivela,
  ombros mais fora, braços mais finos/soltos, calças e sapatos com volume.
- Rampas: subir custa velocidade (grade), descer desliza ligeiro, encosta
  quase vertical (>~52°) trava/desliza; caminhos sobem-se sem saltar.

## Testes antes de entregar
- Simulação: controlos nos 4 modos de câmara, teclas nos 14 perfis,
  água rasa/cintura/peito, afogamento após graça, rampa 0,55 sobe
  z→−8,75 e pés→4,81 sem saltar, pose drown/braços fora —
  `SEM MENSAGEM AFOGAR PEITO TECLADO HEROI RAMPAS V231 OK`.
- `tsc --noEmit` limpo; build Vite; tester automático com check v231.
- Prova final visual/toque/teclado no Android do Joao.
