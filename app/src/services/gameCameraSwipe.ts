// glb-npc-inimigo-heroi-bracos-swipe-camara-v228: câmara por deslize do
// dedo (touchscreen) no preview do jogo. Arrastar para a direita roda a
// vista para a direita, para a esquerda roda para a esquerda; arrastar
// para cima/baixo inclina a câmara dentro de limites seguros (nunca
// debaixo do terreno). Puro/testável, sem API nem tokens.
export const cameraSwipeVersion = 'glb-npc-inimigo-heroi-bracos-swipe-camara-v228';

export interface SwipeDelta { yawDelta: number; pitchDelta: number }

/** Converte o movimento do dedo (px) em rotação da câmara (graus). */
export function swipeCameraDelta(dx: number, dy: number): SwipeDelta {
  const clampPx = (v: number) => Math.max(-90, Math.min(90, Number.isFinite(v) ? v : 0));
  return {
    yawDelta: clampPx(dx) * 0.24,   // deslizar direita -> vista roda direita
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
