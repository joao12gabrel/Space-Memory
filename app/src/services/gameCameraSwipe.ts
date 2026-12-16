// glb-npc-inimigo-heroi-bracos-swipe-camara-v228: câmara por deslize do
// dedo (touchscreen) no preview do jogo. Arrastar para a direita roda a
// vista para a direita, para a esquerda roda para a esquerda; arrastar
// para cima/baixo inclina a câmara dentro de limites seguros (nunca
// debaixo do terreno). Puro/testável, sem API nem tokens.
export const cameraSwipeVersion = 'velocidade-viva-deslizar-natural-vida-aberta-voxel-chunks-v303 swipe-animais-semaforos-som-espacial-v236 swipe-opcional-lava-mortal-agua-aviso-v230 glb-npc-inimigo-heroi-bracos-swipe-camara-v228';

/** v230: deslizar NAO e para todos os jogos. A IA liga so nos generos em
 * que rodar a vista com o dedo ajuda (tiro/aventura/corrida/desporto/
 * sobrevivencia/furtivo/luta/simulacao); plataformas/puzzle/endless/
 * tower/ritmo/estrategia ficam sem deslize (conflita com os controlos).
 * A pessoa pode sempre pedir ligar/desligar para este jogo. */
export function swipeCameraForGenre(_profileId?: string | undefined | null): boolean {
  void _profileId;
  return true; // v236: deslizar funciona em TODOS os jogos (era o bug: plataformas/puzzle/endless nasciam sem deslize)
}
/** Escolha explicita da pessoa ganha sempre; sem escolha, ligado (v236).
 *  So desliga se a pessoa pedir «sem deslize» para aquele jogo. */
export function resolveSwipeCamera(explicit: boolean | undefined | null, _profileId?: string | undefined | null): boolean {
  void _profileId;
  return explicit !== false;
}

export interface SwipeDelta { yawDelta: number; pitchDelta: number }

/** Converte o movimento do dedo (px) em rotação da câmara (graus). */
export function swipeCameraDelta(dx: number, dy: number): SwipeDelta {
  const clampPx = (v: number) => Math.max(-90, Math.min(90, Number.isFinite(v) ? v : 0));
  return {
    yawDelta: Math.abs(dx)<0.6?0:clampPx(dx) * -0.26, // v303 sinal corrigido: camara atras do alvo, yaw+ rodava a vista p/ esquerda; deslizar direita -> vista roda direita, como o dedo pede
    pitchDelta: clampPx(dy) * -0.14, // deslizar cima (dy<0) -> câmara sobe
  };
}

/** Inclinação manual acumulada, limitada para nunca ir debaixo do chão. */
export function clampSwipePitchOffset(offset: number): number {
  return Math.max(-10, Math.min(30, Number.isFinite(offset) ? offset : 0));
}

/** Pitch final da câmara com o deslize aplicado (12°..72°, v215). */
export function swipePitch(basePitch: number, offset: number): number {
  return Math.max(12, Math.min(72, basePitch + clampSwipePitchOffset(offset)));
}

/** v236 inercia: ao soltar o dedo a camara continua e abranda suave. */
export function swipeInertiaStep(velocityDegPerSec: number, dt: number): { yawDelta: number; velocity: number } {
  const v = Number.isFinite(velocityDegPerSec) ? velocityDegPerSec : 0;
  const step = Math.max(0, Math.min(0.05, Number.isFinite(dt) ? dt : 0));
  const velocity = v * Math.exp(-4.2 * step);
  return { yawDelta: velocity * step, velocity: Math.abs(velocity) < 2 ? 0 : velocity };
}
