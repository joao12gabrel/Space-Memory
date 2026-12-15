// v142 fundo-por-cor: remover só a cor ligada ao fundo (bordas ou ponto
// tocado), sem apagar brancos/cores iguais dentro do objeto identificado.
export interface Rgb { r: number; g: number; b: number }
export interface ProtectBox { x: number; y: number; w: number; h: number }

export function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '').trim();
  const value = Number.parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (!Number.isFinite(value)) return { r: 255, g: 255, b: 255 };
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

export function colorNamePt(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const max = Math.max(r, g, b); const min = Math.min(r, g, b);
  if (r > 235 && g > 235 && b > 235) return 'branco';
  if (max < 35) return 'preto';
  if (max - min < 18) return max > 170 ? 'cinzento claro' : 'cinzento';
  if (r >= g && r >= b) return g > 150 && b < 110 ? 'amarelo/laranja' : 'vermelho/rosa';
  if (g >= r && g >= b) return 'verde';
  return 'azul';
}

/** Cor dominante das bordas (amostra quantizada), para sugerir o fundo. */
export function detectBorderColor(px: Uint8ClampedArray, width: number, height: number): { hex: string; share: number } {
  const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();
  let total = 0;
  const sample = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    if (px[i + 3] < 24) return;
    const key = `${px[i] >> 4},${px[i + 1] >> 4},${px[i + 2] >> 4}`;
    const bucket = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
    bucket.count++; bucket.r += px[i]; bucket.g += px[i + 1]; bucket.b += px[i + 2];
    buckets.set(key, bucket); total++;
  };
  const stepX = Math.max(1, Math.floor(width / 160));
  const stepY = Math.max(1, Math.floor(height / 160));
  const bandX = Math.max(1, Math.floor(width * 0.025));
  const bandY = Math.max(1, Math.floor(height * 0.025));
  for (let x = 0; x < width; x += stepX) for (let y = 0; y < bandY; y += stepY) { sample(x, y); sample(x, height - 1 - y); }
  for (let y = 0; y < height; y += stepY) for (let x = 0; x < bandX; x += stepX) { sample(x, y); sample(width - 1 - x, y); }
  let best: { count: number; r: number; g: number; b: number } | null = null;
  for (const bucket of buckets.values()) if (!best || bucket.count > best.count) best = bucket;
  if (!best || !total) return { hex: '#ffffff', share: 0 };
  return {
    hex: rgbToHex({ r: best.r / best.count, g: best.g / best.count, b: best.b / best.count }),
    share: best.count / total,
  };
}

/**
 * Flood-fill a partir das bordas (ou do ponto tocado): só píxeis da cor
 * escolhida ligados ao fundo ficam transparentes. A caixa do objeto
 * identificado (com margem interior) é protegida.
 */
export function removeConnectedColorBackground(
  px: Uint8ClampedArray,
  width: number,
  height: number,
  options: {
    color: Rgb;
    tolerance: number;
    seedPoint?: { x: number; y: number };
    protectBox?: ProtectBox;
  },
): { removed: number; coverage: number } {
  const { color, seedPoint, protectBox } = options;
  const tolerance = Math.max(4, Math.min(140, options.tolerance));
  const tolSq = tolerance * tolerance;
  const feather = tolerance + 20;
  const featherSq = feather * feather;
  const n = width * height;
  const visited = new Uint8Array(n);
  const stack = new Int32Array(n);
  let stackSize = 0;

  // Caixa protegida com inset de 5% para a borda do objeto ainda limpar.
  let px0 = -1; let py0 = -1; let px1 = -1; let py1 = -1;
  if (protectBox && protectBox.w > 0.04 && protectBox.h > 0.04) {
    const insetX = protectBox.w * 0.05; const insetY = protectBox.h * 0.05;
    px0 = Math.floor((protectBox.x + insetX) * width);
    py0 = Math.floor((protectBox.y + insetY) * height);
    px1 = Math.ceil((protectBox.x + protectBox.w - insetX) * width);
    py1 = Math.ceil((protectBox.y + protectBox.h - insetY) * height);
  }
  const isProtected = (x: number, y: number) => px0 >= 0 && x >= px0 && x < px1 && y >= py0 && y < py1;
  const distSq = (idx: number) => {
    const i = idx * 4;
    const dr = px[i] - color.r; const dg = px[i + 1] - color.g; const db = px[i + 2] - color.b;
    return dr * dr + dg * dg + db * db;
  };
  const push = (idx: number) => {
    if (visited[idx]) return;
    const x = idx % width; const y = (idx / width) | 0;
    if (isProtected(x, y) || px[idx * 4 + 3] < 12 || distSq(idx) > tolSq) return;
    visited[idx] = 1;
    stack[stackSize++] = idx;
  };

  if (seedPoint) {
    push(Math.max(0, Math.min(height - 1, Math.floor(seedPoint.y))) * width + Math.max(0, Math.min(width - 1, Math.floor(seedPoint.x))));
  } else {
    for (let x = 0; x < width; x++) { push(x); push((height - 1) * width + x); }
    for (let y = 0; y < height; y++) { push(y * width); push(y * width + width - 1); }
  }

  let removed = 0;
  while (stackSize > 0) {
    const cur = stack[--stackSize];
    const x = cur % width; const y = (cur / width) | 0;
    const d = distSq(cur);
    const i = cur * 4;
    // Perto do limite da tolerância, alfa parcial para borda suave.
    px[i + 3] = d <= tolSq * 0.64 ? 0 : Math.round(px[i + 3] * Math.min(0.65, (Math.sqrt(d) / tolerance - 0.8) / 0.2 * 0.65));
    if (px[i + 3] < 128) removed++;
    if (x > 0) push(cur - 1);
    if (x < width - 1) push(cur + 1);
    if (y > 0) push(cur - width);
    if (y < height - 1) push(cur + width);
  }

  // Feather: vizinhos não removidos mas próximos da cor perdem algum alfa.
  if (removed > 0) {
    const softened = new Uint8Array(n);
    for (let idx = 0; idx < n; idx++) {
      if (!visited[idx]) continue;
      const x = idx % width; const y = (idx / width) | 0;
      const neighbours = [x > 0 ? idx - 1 : -1, x < width - 1 ? idx + 1 : -1, y > 0 ? idx - width : -1, y < height - 1 ? idx + width : -1];
      for (const nb of neighbours) {
        if (nb < 0 || visited[nb] || softened[nb]) continue;
        const nx = nb % width; const ny = (nb / width) | 0;
        if (isProtected(nx, ny)) continue;
        const d = distSq(nb);
        if (d < featherSq && px[nb * 4 + 3] > 0) {
          const ratio = Math.max(0.25, Math.min(1, (Math.sqrt(d) - tolerance) / 20));
          px[nb * 4 + 3] = Math.round(px[nb * 4 + 3] * ratio);
          softened[nb] = 1;
        }
      }
    }
  }
  return { removed, coverage: removed / Math.max(1, n) };
}
