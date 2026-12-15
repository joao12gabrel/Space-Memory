# v212 — Preview jogável em Three.js: personagem visível, mapa a sério

## Causa (prints v211, Cidade voxel em tela cheia)
O preview jogável ainda desenhava a cena no canvas 2D próprio
(`projectScene`), sem corte de plano próximo: terreno/prédios entre a
câmara e o jogador eram ampliados em placas diagonais escuras que
tapavam o ecrã inteiro, e o personagem (malha GLB antiga esparsa)
ficava reduzido a pontinhos verdes atrás delas. O Estúdio já usava
Three.js (v208), o jogo não.

## Correção
- **Three.js (open source, MIT) também no preview em tela cheia**:
  GLB original com texturas/skinning/clips, terreno HD, céu/sol/
  nuvens/pássaros, sombras, fog — o mesmo motor do Estúdio.
  O estado físico (jogador, inimigos, itens, obstáculos endless,
  câmara, frame) alimenta o viewport por refs, sem re-render React.
  Canvas fica só para partículas/efeitos e pausa; se o Three.js
  falhar, cai para o canvas com aviso (reserva honesta).
- **Anel luminoso pulsante** no chão marca o personagem — vê-se
  sempre onde ele está.
- **Malha GLB antiga esparsa** ganha corpo sólido por baixo: nunca
  um fantasma de pontinhos.
- **Cidade a sério**: ruas de asfalto + passeios desenhados no
  terreno, prédios com janelas, sem folha de água sobre as ruas,
  prédios afastados do spawn (nunca entre câmara e jogador).
- **Endless**: o mundo acompanha o jogador por múltiplos do loop.
- **Reserva canvas**: corte de plano próximo (`near-plane-v212`) —
  nada de placas gigantes entre câmara e jogador.

## Limites honestos
Partículas do canvas são projetadas com a câmara antiga (aproximação
visual). Prova final de toque/FPS/GLB é no Android do Joao: abrir
v212 → Jogo 3D → Jogar: personagem visível com anel, cidade com
ruas/prédios/janelas e céu.
