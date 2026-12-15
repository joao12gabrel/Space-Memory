// editor-mascara-objeto-v163: máscara de objeto selecionado por toque.
// A seleção pode virar camada nomeada (ex.: "copo"), ser separada da base,
// apagada da imagem (ficando camada oculta recuperável) ou ficar sozinha.
export interface MaskBounds { x: number; y: number; width: number; height: number; count: number }

export function maskBounds(mask: Uint8Array, width: number, height: number): MaskBounds | null {
  let minX = width, minY = height, maxX = -1, maxY = -1, count = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!mask[y * width + x]) continue;
      count++;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (!count || maxX < minX || maxY < minY) return null;
  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1, count };
}

/** Píxeis só da máscara (recorte do objeto) ou só fora dela (base sem objeto). */
export function extractMaskedPixels(
  data: Uint8ClampedArray, mask: Uint8Array, mode: 'keep' | 'remove',
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data.length);
  for (let p = 0; p < mask.length; p++) {
    const inside = !!mask[p];
    if ((mode === 'keep') !== inside) continue;
    const i = p * 4;
    out[i] = data[i]; out[i + 1] = data[i + 1]; out[i + 2] = data[i + 2]; out[i + 3] = data[i + 3];
  }
  return out;
}

/**
 * Guarda anti-ecrã-transparente: uma separação fundo/frente só é segura se
 * o sujeito ocupar uma parte real mas não quase tudo. Fora disto o editor
 * mantém a imagem original e sugere IA leve/máscara, em vez de esconder tudo.
 */
export function isSafeSubjectCoverage(foregroundCoverage: number): boolean {
  return foregroundCoverage >= 0.03 && foregroundCoverage <= 0.97;
}

export function normalizeMaskName(name: string, fallback = 'objeto'): string {
  const clean = name.replace(/\s+/g, ' ').trim().slice(0, 48);
  return clean || fallback;
}

export const maskObjectVersion = 'editor-mascara-objeto-v163';
