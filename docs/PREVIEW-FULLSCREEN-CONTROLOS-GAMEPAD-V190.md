# v190 — Preview fullscreen + controlos completos + gamepad

Pedido do João (2026-12-15 05:15): a pré-visualização não fica na mesma
página — abre página separada em tela cheia, com controlos completos (não só
◀ ▶ saltar), pré-definidos por género, teclado/gamepad conhecidos pelo jogo.

## O que entrou
- **Página separada em tela cheia**: canvas ocupa todo o ecrã (resize + DPR),
  tenta `requestFullscreen` + lock horizontal ao abrir; botão ⛶ quando o
  Android exige toque. HUD e controlos são overlay sobre o jogo.
- **D-pad completo**: ◀ ▶ andar, ▲ ▼ profundidade (longe/perto no 3D),
  AGACHAR por baixo. **Botões A/X/Y/LT**: saltar, atacar (acerto +5 e
  empurra inimigo), interagir (NPC/item), correr; 📷 roda a câmara.
- **5 perfis pré-definidos** (`gameControls.ts`): Plataformas, Aventura/RPG,
  FPS/Arena, Corrida, Puzzle — cada um com teclado, toque e gamepad.
  Escolhe-se no Estúdio (Regras do jogo), no preview (🎮) ou pelo chat:
  “controlos de aventura/FPS/corrida/puzzle/plataformas”. Referências da
  skill 3D (Minecraft, FPS, corrida…) aplicam o perfil do género sozinhas.
- **Teclado**: setas/WASD mover+profundidade, Espaço saltar, J/F atacar,
  E interagir, Shift correr, C agachar, Q câmara, P pausa, R reiniciar.
- **Gamepad standard** (Xbox/PlayStation, Bluetooth/USB): analógico e D-pad,
  A saltar, B agachar, X/RT atacar, Y interagir, LT correr, RB câmara,
  Start pausa, Back reiniciar; nome do comando aparece no HUD.
- **Nova aba** também fullscreen: HTML autónomo com D-pad, A/B/X/Y, teclado,
  gamepad e botão ⛶ tela cheia horizontal.
- Pausa com overlay, mensagens de ação, vibração tátil em acertos/dano.

## Limite honesto
Fullscreen automático pode ser recusado pelo Android sem gesto do
utilizador — nesse caso a página já ocupa todo o ecrã e o botão ⛶ entra em
tela cheia horizontal. Gamepad precisa de estar ligado ao telemóvel e
premir um botão para o browser o revelar. Prova final no telemóvel do João.
