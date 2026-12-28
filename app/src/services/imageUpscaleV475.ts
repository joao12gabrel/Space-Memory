// melhorar-imagem-v475: ampliação local honesta no editor.
// Não é IA generativa: amplia 2x (teto 2048px no lado maior, para o
// telemóvel aguentar) com suavização de alta qualidade e devolve detalhe
// com unsharp leve. Não inventa píxeis novos de conteúdo — quem quer
// detalhe inventado precisa de um modelo (FLUX/SDXL), dito na UI.
export const UPSCALE_MAX_SIDE = 2048;
export const UPSCALE_NOTE = 'Ampliação local 2× com detalhe — não é IA generativa, não inventa conteúdo novo.';

export interface UpscalePlan { width: number; height: number; scale: number; alreadyBig: boolean }

export function upscalePlan(w: number, h: number): UpscalePlan {
  const width = Math.max(1, Math.round(w) || 1);
  const height = Math.max(1, Math.round(h) || 1);
  const long = Math.max(width, height);
  if (long >= UPSCALE_MAX_SIDE) return { width, height, scale: 1, alreadyBig: true };
  const scale = Math.min(2, UPSCALE_MAX_SIDE / long);
  return { width: Math.round(width * scale), height: Math.round(height * scale), scale, alreadyBig: false };
}

/** Unsharp leve sobre píxeis RGBA: devolve detalhe sem halos fortes. */
export function sharpenPixels(px: Uint8ClampedArray, w: number, h: number, amount = 0.35): void {
  const snap = new Uint8ClampedArray(px);
  const blurAt = (x: number, y: number, c: number) => {
    let s = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      s += snap[(ny * w + nx) * 4 + c]; n++;
    }
    return s / Math.max(1, n);
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = (y * w + x) * 4;
    if (snap[p + 3] === 0) continue; // transparente fica transparente
    for (let c = 0; c < 3; c++) {
      const detail = snap[p + c] - blurAt(x, y, c);
      // limitar o reforço evita halos brancos/pretos nas arestas
      const boost = Math.max(-24, Math.min(24, detail * amount));
      px[p + c] = Math.max(0, Math.min(255, Math.round(snap[p + c] + boost)));
    }
  }
}

export function validateImageUpscaleV475(): boolean {
  const a = upscalePlan(512, 384);
  const b = upscalePlan(1500, 1000);
  const c = upscalePlan(3000, 2000);
  const px = new Uint8ClampedArray([100, 100, 100, 255, 200, 200, 200, 255, 100, 100, 100, 255, 200, 200, 200, 255]);
  sharpenPixels(px, 2, 2, 0.35);
  return a.width === 1024 && a.height === 768 && a.scale === 2 && !a.alreadyBig
    && Math.max(b.width, b.height) === UPSCALE_MAX_SIDE && b.scale < 2
    && c.alreadyBig && c.scale === 1
    && px[0] < 100 && px[4] > 200 && UPSCALE_NOTE.includes('não é IA generativa');
}
