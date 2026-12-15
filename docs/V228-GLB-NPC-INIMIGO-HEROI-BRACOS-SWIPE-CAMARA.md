# v228 — GLB só NPC/inimigo, herói braços fora, swipe câmara

Pedido do Joao (2026-12-15): GLB não anda de forma fiável — tirar do jogador,
usar só como NPC/inimigo; o personagem articulado (Three.js) é o jogador, mas
os braços ficavam dentro do corpo; deslizar o dedo no ecrã deve rodar a câmara.

## Feito
- **GLB nunca jogador**: migração automática de projetos guardados (GLB
  jogador → NPC com comportamento vaguear, objetivo e fala), importações
  (Assets/chat/Game Studio AI/Imagens) entram como NPC (ou prop de cenário),
  sem despromover o herói; papel "Jogador" desativado para GLB nas
  Propriedades; SceneDocument/CommandBus recusam GLB jogador; botões de
  troca de personagem já não incluem GLB. GLB NPC/inimigo continua com ator,
  cérebro local, spawn, objetivo, espectador e chat do jogo.
- **Herói braços fora do corpo**: causa era pivô x=±0,30 com raio 0,09 a
  entrar no tronco (meia largura 0,23) e rotação z com sinal trocado (rodava
  para dentro). Agora ombros x=±0,37 com esferas de ombro visíveis, tronco
  mais estreito, braços mais finos e inclinação base ~17° para fora
  (`heroArmOutwardZ`, geometria testável em `rigAnimation.ts`).
- **Swipe touchscreen**: deslizar o dedo no preview roda a câmara
  direita/esquerda e inclina cima/baixo (pitch limitado 12–72°, nunca
  debaixo do terreno); a câmara manual não luta com o follow durante 2,6 s;
  botões/HUD ficam por cima da camada de deslize.
- Skill/chat atualizados com a regra nova.

## Testes
- Unitário: migração GLB→NPC, herói jogador, import sem despromover, GLB
  inimigo, braço fora do tronco, sinal outward, pernas opostas, apoios por
  distância, swipe yaw/pitch/limites — `GLB NPC HEROI BRACOS SWIPE MOVIMENTO V228 OK`.
- `tsc --noEmit` limpo; build Vite; tester automático verde com check v228.
- Prova final visual/toque no Android do Joao.
