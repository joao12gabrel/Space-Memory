// cv-local-v481 cv-visivel-v482: ferramentas tipo OpenCV sem IA e sem biblioteca pesada.
// Operacoes classicas sobre pixeis (canvas), no telemovel, sem quota:
// auto-contraste (histograma), nitidez (convolucao), suavizar ruido
// (blur 3x3 misturado), contornos (Sobel) e posterizar. Nao inventa
// conteudo novo: so transforma os pixeis que ja existem.
export type CvLocalOp = 'auto-contraste' | 'nitidez' | 'suavizar' | 'contornos' | 'posterizar' | 'cores-vivas' | 'preto-branco' | 'sepia' | 'inverter' | 'relevo';
export const CV_LOCAL_NOTE = 'Ferramentas locais tipo OpenCV, sem IA nem quota: transformam os píxeis da foto no aparelho. Desfazer volta atrás.';
export const CV_LOCAL_OPS: { id: CvLocalOp; label: string }[] = [
  { id: 'auto-contraste', label: '◐ Auto-contraste' },
  { id: 'nitidez', label: '✦ Nitidez' },
  { id: 'suavizar', label: '◌ Suavizar ruído' },
  { id: 'contornos', label: '✎ Contornos' },
  { id: 'posterizar', label: '▦ Posterizar' },
  { id: 'cores-vivas', label: '🌈 Cores vivas' },
  { id: 'preto-branco', label: '◑ Preto e branco' },
  { id: 'sepia', label: '🟤 Sépia' },
  { id: 'inverter', label: '◍ Inverter cores' },
  { id: 'relevo', label: '⛰ Relevo' },
];
const clamp = (v: number) => v < 0 ? 0 : v > 255 ? 255 : v;
const lum = (d: Uint8ClampedArray, i: number) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];

export function applyCvLocalOp(data: Uint8ClampedArray, w: number, h: number, op: CvLocalOp): void {
  if (w < 3 || h < 3 || data.length < w * h * 4) return;
  const src = new Uint8ClampedArray(data);
  if (op === 'auto-contraste') {
    // Estica o histograma por canal entre percentis 1% e 99% (ignora extremos).
    for (let ch = 0; ch < 3; ch++) {
      const hist = new Uint32Array(256);
      for (let i = ch; i < src.length; i += 4) hist[src[i]]++;
      const total = w * h; let lo = 0, hi = 255, acc = 0;
      for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= total * 0.01) { lo = v; break; } }
      acc = 0;
      for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= total * 0.01) { hi = v; break; } }
      if (hi - lo < 16) continue;
      const scale = 255 / (hi - lo);
      for (let i = ch; i < data.length; i += 4) data[i] = clamp((src[i] - lo) * scale);
    }
    return;
  }
  if (op === 'cores-vivas' || op === 'sepia' || op === 'inverter') {
    for (let i = 0; i < data.length; i += 4) {
      const r = src[i], g = src[i + 1], b = src[i + 2];
      if (op === 'inverter') { data[i] = 255 - r; data[i + 1] = 255 - g; data[i + 2] = 255 - b; }
      else if (op === 'sepia') {
        data[i] = clamp(r * 0.393 + g * 0.769 + b * 0.189);
        data[i + 1] = clamp(r * 0.349 + g * 0.686 + b * 0.168);
        data[i + 2] = clamp(r * 0.272 + g * 0.534 + b * 0.131);
      } else { const m = (r + g + b) / 3, k = 1.45;
        data[i] = clamp(m + (r - m) * k); data[i + 1] = clamp(m + (g - m) * k); data[i + 2] = clamp(m + (b - m) * k); }
    }
    return;
  }
  if (op === 'preto-branco') {
    // Limiar de Otsu sobre luminancia (classico OpenCV threshold).
    const hist = new Uint32Array(256);
    for (let i = 0; i < src.length; i += 4) hist[Math.round(lum(src, i))]++;
    const total = w * h; let sum = 0; for (let v = 0; v < 256; v++) sum += v * hist[v];
    let sumB = 0, wB = 0, best = 0, thr = 128;
    for (let v = 0; v < 256; v++) { wB += hist[v]; if (!wB) continue; const wF = total - wB; if (!wF) break;
      sumB += v * hist[v]; const mB = sumB / wB, mF = (sum - sumB) / wF, between = wB * wF * (mB - mF) * (mB - mF);
      if (between > best) { best = between; thr = v; } }
    for (let i = 0; i < data.length; i += 4) { const v = lum(src, i) > thr ? 255 : 0; data[i] = data[i + 1] = data[i + 2] = v; }
    return;
  }
  if (op === 'relevo') {
    const gray = new Float32Array(w * h);
    for (let px = 0, i = 0; px < w * h; px++, i += 4) gray[px] = lum(src, i);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const px = y * w + x, v = clamp(128 + (gray[px - w - 1] - gray[px + w + 1]) * 1.2);
      const i = px * 4; data[i] = data[i + 1] = data[i + 2] = v;
    }
    return;
  }
  if (op === 'posterizar') {
    const levels = 5, step = 255 / (levels - 1);
    for (let i = 0; i < data.length; i += 4)
      for (let ch = 0; ch < 3; ch++) data[i + ch] = clamp(Math.round(src[i + ch] / step) * step);
    return;
  }
  if (op === 'contornos') {
    // Sobel sobre luminancia: linhas escuras sobre papel claro (esboco p/ trace).
    const gray = new Float32Array(w * h);
    for (let p = 0, i = 0; p < w * h; p++, i += 4) gray[p] = lum(src, i);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      const gx = -gray[p - w - 1] - 2 * gray[p - 1] - gray[p + w - 1] + gray[p - w + 1] + 2 * gray[p + 1] + gray[p + w + 1];
      const gy = -gray[p - w - 1] - 2 * gray[p - w] - gray[p - w + 1] + gray[p + w - 1] + 2 * gray[p + w] + gray[p + w + 1];
      const edge = Math.min(255, Math.hypot(gx, gy) * 1.4);
      const v = clamp(252 - edge * 1.6);
      const i = p * 4; data[i] = data[i + 1] = data[i + 2] = v;
    }
    return;
  }
  // nitidez (kernel de realce) e suavizar (media 3x3 misturada a 65%)
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = (y * w + x) * 4;
    for (let ch = 0; ch < 3; ch++) {
      const c = src[p + ch];
      const blur = (src[p - w * 4 - 4 + ch] + src[p - w * 4 + ch] + src[p - w * 4 + 4 + ch]
        + src[p - 4 + ch] + c + src[p + 4 + ch]
        + src[p + w * 4 - 4 + ch] + src[p + w * 4 + ch] + src[p + w * 4 + 4 + ch]) / 9;
      data[p + ch] = op === 'nitidez' ? clamp(c + (c - blur) * 1.6) : clamp(c * 0.35 + blur * 0.65);
    }
  }
}

export function validateCvLocalV481(): boolean {
  // Prova sintetica: cada op muda pixeis sem rebentar nem tocar no alfa.
  for (const { id } of CV_LOCAL_OPS) {
    const w = 16, h = 16, d = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, v = x < w / 2 ? 60 + y * 4 : 190 - y * 3;
      d[i] = v; d[i + 1] = v * 0.8; d[i + 2] = 255 - v; d[i + 3] = 255;
    }
    const before = new Uint8ClampedArray(d);
    applyCvLocalOp(d, w, h, id);
    let changed = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] !== 255) return false;
      if (d[i] !== before[i] || d[i + 1] !== before[i + 1]) changed++;
    }
    if (changed < 10) return false;
  }
  return CV_LOCAL_NOTE.includes('sem IA') && CV_LOCAL_OPS.length === 10;
}

// cv-visivel-v482: palavra-chave no chat — foto anexada + "trace" gera
// as linhas de tracamento localmente (Sobel), sem IA nem quota.
export function isTraceChatRequest(text: string): boolean {
  const t = (text || '').toLowerCase();
  return /(^|\s)[\/-]?trace\b|tra[çc]amento|extrai(r)? (as )?linhas|contornos da (foto|imagem)|desenhar por cima/.test(t);
}
export async function traceLinesDataUrl(dataUrl: string): Promise<{ url: string; width: number; height: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = dataUrl;
  });
  const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(3, Math.round(img.naturalWidth * scale));
  const h = Math.max(3, Math.round(img.naturalHeight * scale));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h);
  applyCvLocalOp(d.data, w, h, 'contornos');
  ctx.putImageData(d, 0, 0);
  return { url: c.toDataURL('image/png'), width: w, height: h };
}
