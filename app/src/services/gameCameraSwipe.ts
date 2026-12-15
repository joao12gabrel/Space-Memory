// glb-npc-inimigo-heroi-bracos-swipe-camara-v228: câmara por deslize do
// dedo (touchscreen) no preview do jogo. Arrastar para a direita roda a
// vista para a direita, para a esquerda roda para a esquerda; arrastar
// para cima/baixo inclina a câmara dentro de limites seguros (nunca
// debaixo do terreno). Puro/testável, sem API nem tokens.
export const cameraSwipeVersion = 'swipe-opcional-lava-mortal-agua-aviso-v230 glb-npc-inimigo-heroi-bracos-swipe-camara-v228';

/** v230: deslizar NAO e para todos os jogos. A IA liga so nos generos em
 * que rodar a vista com o dedo ajuda (tiro/aventura/corrida/desporto/
 * sobrevivencia/furtivo/luta/simulacao); plataformas/puzzle/endless/
 * tower/ritmo/estrategia ficam sem deslize (conflita com os controlos).
 * A pessoa pode sempre pedir ligar/desligar para este jogo. */
const SWIPE_GENRES = new Set(['fps', 'adventure', 'racing', 'sports', 'survival', 'stealth', 'fighting', 'simulation']);
export function swipeCameraForGenre(profileId: string | undefined | null): boolean {
  return SWIPE_GENRES.has(String(profileId || '').toLowerCase());
}
/** Escolha explicita da pessoa ganha sempre; sem escolha, decide o genero. */
export function resolveSwipeCamera(explicit: boolean | undefined | null, profileId: string | undefined | null): boolean {
  return typeof explicit === 'boolean' ? explicit : swipeCameraForGenre(profileId);
}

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
