// trace-pintura-clone-v161: pintura realista no trace (preenchimento que
// preserva luz/sombra/textura da foto), clone stamp e mudar a cor dos
// traços já desenhados. Funções puras, testáveis sem browser.

export interface PaintPoint { x: number; y: number }

export function hexToRgb(hex: string): [number, number, number] {
  const h = String(hex || '').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [17, 24, 39];
}

/**
 * Pinta os píxeis da máscara de forma realista: em vez de cor chapada,
 * mantém a luminância/textura da foto de referência e tinge para a cor
 * escolhida (strength 0..1). Sem foto, cria sombreado suave por gradiente
 * diagonal para não ficar plano. Devolve RGBA (alfa 255 na máscara).
 */
export function realisticPaintPixels(
  mask: Uint8Array,
  photo: Uint8ClampedArray | null,
  width: number,
  height: number,
  colorHex: string,
  strength = 0.72,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(width * height * 4);
  const [cr, cg, cb] = hexToRgb(colorHex);
  const s = Math.min(1, Math.max(0, strength));
  // luminância média da região (para normalizar o sombreado)
  let lumSum = 0, lumCount = 0;
  if (photo) {
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i]) continue;
      const p = i * 4;
      lumSum += 0.2126 * photo[p] + 0.7152 * photo[p + 1] + 0.0722 * photo[p + 2];
      lumCount++;
    }
  }
  const meanLum = lumCount ? lumSum / lumCount : 128;
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    const p = i * 4;
    const x = i % width, y = Math.floor(i / width);
    let shade: number; // 0..~1.6 multiplicador de luz
    let texR = 0, texG = 0, texB = 0;
    if (photo) {
      const lum = 0.2126 * photo[p] + 0.7152 * photo[p + 1] + 0.0722 * photo[p + 2];
      shade = Math.min(1.65, Math.max(0.12, lum / Math.max(24, meanLum)));
      texR = photo[p]; texG = photo[p + 1]; texB = photo[p + 2];
    } else {
      // sem foto: luz suave vinda do canto superior esquerdo
      const t = (x / Math.max(1, width) + y / Math.max(1, height)) / 2;
      shade = 1.18 - t * 0.42;
      texR = cr; texG = cg; texB = cb;
    }
    const painted = (base: number, tex: number) => {
      const tinted = Math.min(255, base * shade);
      // mistura textura original (realismo) com a cor tingida sombreada
      return Math.round(tex * (1 - s) + tinted * s);
    };
    out[p] = painted(cr, texR);
    out[p + 1] = painted(cg, texG);
    out[p + 2] = painted(cb, texB);
    out[p + 3] = 255;
  }
  return out;
}

/** Deslocamento constante do clone stamp: destino - origem. */
export function cloneOffset(firstDest: PaintPoint, source: PaintPoint): PaintPoint {
  return { x: firstDest.x - source.x, y: firstDest.y - source.y };
}

/** Ponto de origem correspondente a um ponto de destino do clone. */
export function cloneSourcePoint(dest: PaintPoint, firstDest: PaintPoint, source: PaintPoint): PaintPoint {
  return { x: source.x + (dest.x - firstDest.x), y: source.y + (dest.y - firstDest.y) };
}

export interface RecolorableStroke { color: string; points: PaintPoint[]; tool: string }

/** Índice do traço mais perto do toque (para recolorir tocando nele). */
export function nearestStrokeIndex(strokes: RecolorableStroke[], at: PaintPoint, maxDist = 70): number {
  let best = -1, bestDist = maxDist;
  strokes.forEach((st, idx) => {
    if (st.tool === 'eraser') return;
    for (const pt of st.points) {
      const d = Math.hypot(pt.x - at.x, pt.y - at.y);
      if (d < bestDist) { bestDist = d; best = idx; }
    }
  });
  return best;
}

/** Recolore traços sem mutar os originais; devolve quantos mudaram. */
export function recolorStrokes<T extends RecolorableStroke>(strokes: T[], color: string, mode: 'last' | 'all'): { strokes: T[]; changed: number } {
  const validIdx = strokes.map((st, i) => (st.tool === 'eraser' ? -1 : i)).filter((i) => i >= 0);
  if (!validIdx.length) return { strokes, changed: 0 };
  const targets = new Set(mode === 'last' ? [validIdx[validIdx.length - 1]] : validIdx);
  let changed = 0;
  const next = strokes.map((st, i) => {
    if (!targets.has(i) || st.color === color) return st;
    changed++;
    return { ...st, color };
  });
  return { strokes: next, changed };
}

export const tracePaintVersion = 'trace-pintura-clone-v161';
