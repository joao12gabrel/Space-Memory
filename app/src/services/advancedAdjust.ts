// editor-avancado-v180: curvas, níveis, nitidez real, intensidade dos
// filtros rápidos e recorte livre — o que faltava face a Photoshop/Canva
// (auditoria v168 tinha deixado isto como lacuna conhecida).
import type { ImageAdjustments } from '../types/spaceMemory';

export const ADVANCED_DEFAULTS = {
  effectIntensity: 100,
  sharpness: 0,
  levelsBlack: 0,
  levelsWhite: 255,
  levelsGamma: 100, // % (100 = neutro)
  curveShadows: 0,
  curveMidtones: 0,
  curveHighlights: 0,
} as const;

export function isToneActive(a: ImageAdjustments): boolean {
  return (
    (a.levelsBlack ?? 0) > 0 ||
    (a.levelsWhite ?? 255) < 255 ||
    (a.levelsGamma ?? 100) !== 100 ||
    (a.curveShadows ?? 0) !== 0 ||
    (a.curveMidtones ?? 0) !== 0 ||
    (a.curveHighlights ?? 0) !== 0
  );
}

export function isAdvancedActive(a: ImageAdjustments): boolean {
  return isToneActive(a) || (a.sharpness ?? 0) > 0;
}

const clamp255 = (v: number) => Math.max(0, Math.min(255, Math.round(v)));

// Curva tonal: pontos de controlo sombras/meios/luzes com interpolação
// suave (smoothstep) entre eles — subir sombras clareia só os escuros,
// baixar luzes escurece só os claros, como a curva do Photoshop.
export function buildToneLut(a: ImageAdjustments): Uint8ClampedArray {
  const black = Math.max(0, Math.min(200, a.levelsBlack ?? 0));
  const white = Math.max(black + 10, Math.min(255, a.levelsWhite ?? 255));
  const gamma = Math.max(0.2, Math.min(3, (a.levelsGamma ?? 100) / 100));
  const pts: Array<[number, number]> = [
    [0, 0],
    [64, 64 + (a.curveShadows ?? 0)],
    [128, 128 + (a.curveMidtones ?? 0)],
    [192, 192 + (a.curveHighlights ?? 0)],
    [255, 255],
  ];
  const curve = (x: number): number => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      if (x >= x0 && x <= x1) {
        const t = x1 === x0 ? 0 : (x - x0) / (x1 - x0);
        const s = t * t * (3 - 2 * t);
        return y0 + (y1 - y0) * s;
      }
    }
    return x;
  };
  const lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) {
    // Níveis: ponto preto/branco + gama (meios-tons).
    let v = ((i - black) / (white - black)) * 255;
    v = Math.max(0, Math.min(255, v));
    v = 255 * Math.pow(v / 255, 1 / gamma);
    lut[i] = clamp255(curve(v));
  }
  return lut;
}

// Aplica curvas/níveis (LUT) e nitidez real (unsharp mask 3×3) aos píxeis.
// Só mexe onde há imagem (alfa > 0): o fundo transparente/xadrez da prévia
// fica intacto e o PNG exportado mantém a transparência.
export function applyToneAndSharpness(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  a: ImageAdjustments
): void {
  if (isToneActive(a)) {
    const lut = buildToneLut(a);
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      data[i] = lut[data[i]];
      data[i + 1] = lut[data[i + 1]];
      data[i + 2] = lut[data[i + 2]];
    }
  }
  const amount = Math.max(0, Math.min(100, a.sharpness ?? 0)) / 100;
  if (amount <= 0 || width < 3 || height < 3) return;
  const src = new Uint8ClampedArray(data);
  const k = amount * 1.4; // força do unsharp (0..1.4)
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      if (src[idx + 3] === 0) continue;
      for (let ch = 0; ch < 3; ch++) {
        const c = src[idx + ch];
        const blur =
          (src[idx - width * 4 + ch] +
            src[idx + width * 4 + ch] +
            src[idx - 4 + ch] +
            src[idx + 4 + ch]) /
          4;
        data[idx + ch] = clamp255(c + (c - blur) * k);
      }
    }
  }
}

// Intensidade dos filtros rápidos: interpola cada função CSS para a
// identidade (grayscale 100% a 50% -> 50%; saturate 165% a 50% -> 132.5%).
export function scaleCssFilter(filter: string, intensity: number): string {
  const t = Math.max(0, Math.min(100, intensity)) / 100;
  if (!filter || t >= 1) return filter;
  return filter.replace(/([a-z-]+)\((-?[\d.]+)(%|px|deg)?\)/g, (_m, fn, raw, unit) => {
    const v = Number(raw);
    const identity = fn === 'brightness' || fn === 'contrast' || fn === 'saturate' ? 100 : 0;
    const scaled = identity + (v - identity) * t;
    return `${fn}(${Math.round(scaled * 10) / 10}${unit || ''})`;
  });
}

// Recorte livre: percentagens cortadas de cada lado -> retângulo em píxeis,
// sempre com pelo menos 8px de lado para nunca gerar imagem vazia.
export function freeCropRect(
  width: number,
  height: number,
  leftPct: number,
  topPct: number,
  rightPct: number,
  bottomPct: number
): { sx: number; sy: number; cw: number; ch: number } {
  const clampPct = (v: number) => Math.max(0, Math.min(90, v));
  let sx = Math.round((width * clampPct(leftPct)) / 100);
  let sy = Math.round((height * clampPct(topPct)) / 100);
  let ex = width - Math.round((width * clampPct(rightPct)) / 100);
  let ey = height - Math.round((height * clampPct(bottomPct)) / 100);
  if (ex - sx < 8) { sx = Math.max(0, Math.min(sx, width - 8)); ex = sx + Math.min(8, width); }
  if (ey - sy < 8) { sy = Math.max(0, Math.min(sy, height - 8)); ey = sy + Math.min(8, height); }
  return { sx, sy, cw: Math.max(1, ex - sx), ch: Math.max(1, ey - sy) };
}
