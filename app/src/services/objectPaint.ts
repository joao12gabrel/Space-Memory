// editor-objeto-pintar-v162: selecionar um objeto tocando nele (região
// ligada de cor parecida, limitada à caixa da visão quando existe) e
// pintar/recolorir SÓ essa seleção, preservando luz/sombra/textura.
// Pincel automático: cada toque soma a região daquele ponto/objeto.
import { hexToRgbLocal, recolorPixels } from './layerRecolor';

export interface NormBox { x: number; y: number; w: number; h: number }
export interface ObjectSelection {
  mask: Uint8Array;
  width: number;
  height: number;
  coverage: number; // 0..1 da imagem
  sampleHex: string;
  label: string;
}

// mascara-sem-travar-v165: distância ao quadrado (sem sqrt) — o flood da
// máscara corre até 1024px no telemóvel e cada sqrt/array por píxel conta.
function colorDistSq(data: Uint8ClampedArray, i: number, r: number, g: number, b: number): number {
  const dr = data[i] - r, dg = data[i + 1] - g, db = data[i + 2] - b;
  // Distância ponderada (olho humano é mais sensível ao verde).
  return 0.30 * dr * dr + 0.59 * dg * dg + 0.11 * db * db;
}

/**
 * Região ligada ao ponto tocado com cor parecida à do toque.
 * tolerance ~10 (só quase igual) .. 90 (família de cor larga, pele/pelo).
 * box normalizada (0..1) da visão limita a expansão ao objeto identificado.
 */
export function selectConnectedColorRegion(
  data: Uint8ClampedArray, width: number, height: number,
  seed: { x: number; y: number }, tolerance = 42, box?: NormBox,
): { mask: Uint8Array; count: number; sample: { r: number; g: number; b: number } } {
  const mask = new Uint8Array(width * height);
  const sx = Math.max(0, Math.min(width - 1, Math.floor(seed.x)));
  const sy = Math.max(0, Math.min(height - 1, Math.floor(seed.y)));
  const si = (sy * width + sx) * 4;
  const sample = { r: data[si], g: data[si + 1], b: data[si + 2] };
  if (data[si + 3] < 12) return { mask, count: 0, sample };
  const x0 = box ? Math.max(0, Math.floor((box.x - 0.02) * width)) : 0;
  const y0 = box ? Math.max(0, Math.floor((box.y - 0.02) * height)) : 0;
  const x1 = box ? Math.min(width - 1, Math.ceil((box.x + box.w + 0.02) * width)) : width - 1;
  const y1 = box ? Math.min(height - 1, Math.ceil((box.y + box.h + 0.02) * height)) : height - 1;
  const tol = Math.max(6, Math.min(110, tolerance));
  const tolSq = tol * tol;
  const tolMeanSq = (tol * 0.72) * (tol * 0.72);
  // Cor média móvel da região: acompanha gradientes suaves (pele, pelo,
  // carroceria) sem saltar para o fundo de outra cor.
  let mr = sample.r, mg = sample.g, mb = sample.b, seen = 1;
  // mascara-sem-travar-v165: pilha tipada pré-alocada, vizinhos inline.
  const stack = new Int32Array(width * height);
  let sp = 0;
  stack[sp++] = sy * width + sx;
  mask[sy * width + sx] = 1;
  let count = 0;
  const sr = sample.r, sg = sample.g, sb = sample.b;
  while (sp > 0) {
    const idx = stack[--sp];
    count++;
    const x = idx % width, y = (idx / width) | 0;
    const i = idx * 4;
    seen++;
    const lr = 1 / Math.min(seen, 4000);
    mr += (data[i] - mr) * lr; mg += (data[i + 1] - mg) * lr; mb += (data[i + 2] - mb) * lr;
    if (x > x0 && !mask[idx - 1]) {
      const ni = (idx - 1) * 4;
      if (data[ni + 3] >= 12 && (colorDistSq(data, ni, sr, sg, sb) <= tolSq || colorDistSq(data, ni, mr, mg, mb) <= tolMeanSq)) {
        mask[idx - 1] = 1; stack[sp++] = idx - 1;
      }
    }
    if (x < x1 && !mask[idx + 1]) {
      const ni = (idx + 1) * 4;
      if (data[ni + 3] >= 12 && (colorDistSq(data, ni, sr, sg, sb) <= tolSq || colorDistSq(data, ni, mr, mg, mb) <= tolMeanSq)) {
        mask[idx + 1] = 1; stack[sp++] = idx + 1;
      }
    }
    if (y > y0 && !mask[idx - width]) {
      const ni = (idx - width) * 4;
      if (data[ni + 3] >= 12 && (colorDistSq(data, ni, sr, sg, sb) <= tolSq || colorDistSq(data, ni, mr, mg, mb) <= tolMeanSq)) {
        mask[idx - width] = 1; stack[sp++] = idx - width;
      }
    }
    if (y < y1 && !mask[idx + width]) {
      const ni = (idx + width) * 4;
      if (data[ni + 3] >= 12 && (colorDistSq(data, ni, sr, sg, sb) <= tolSq || colorDistSq(data, ni, mr, mg, mb) <= tolMeanSq)) {
        mask[idx + width] = 1; stack[sp++] = idx + width;
      }
    }
  }
  return { mask, count, sample };
}

/** Pinta só os píxeis da máscara, preservando luz/sombra (recolor v160). */
export function recolorMaskedPixels(
  data: Uint8ClampedArray, mask: Uint8Array, targetHex: string, strength = 0.85,
): number {
  // Copia só a seleção, recolorir com a lógica testada e devolver.
  const copy = new Uint8ClampedArray(data.length);
  let selected = 0;
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p]) continue;
    const i = p * 4;
    copy[i] = data[i]; copy[i + 1] = data[i + 1]; copy[i + 2] = data[i + 2]; copy[i + 3] = data[i + 3];
    selected++;
  }
  if (!selected) return 0;
  recolorPixels(copy, targetHex, strength);
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p]) continue;
    const i = p * 4;
    data[i] = copy[i]; data[i + 1] = copy[i + 1]; data[i + 2] = copy[i + 2];
  }
  return selected;
}

/** Caixa da visão mais pequena que contém o ponto normalizado. */
export function smallestBoxAt<T extends { box: NormBox }>(boxes: T[], nx: number, ny: number): T | undefined {
  return boxes
    .filter((b) => nx >= b.box.x - 0.02 && nx <= b.box.x + b.box.w + 0.02 && ny >= b.box.y - 0.02 && ny <= b.box.y + b.box.h + 0.02)
    .sort((a, b) => a.box.w * a.box.h - b.box.w * b.box.h)[0];
}

export function rgbHex(r: number, g: number, b: number): string {
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}
export { hexToRgbLocal };
export const objectPaintVersion = 'editor-objeto-pintar-v162';
