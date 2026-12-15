// v147 limpeza-neve-residuos · v142 fundo-por-cor: remover só a cor ligada ao fundo (bordas ou ponto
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
 *
 * v147 limpeza-neve-residuos: neve não é branco puro — sombra azul/cinzenta
 * (ex.: gato na neve) escapava à distância euclidiana ao #ffffff e ficavam
 * manchas brancas isoladas. Para alvos claros/neutros usa-se um predicado
 * de neve (luminância alta + saturação baixa + tom frio), limpeza de
 * componentes residuais rodeados de transparência e erosão da franja clara.
 * Brancos dentro do sujeito (peito/focinho) ficam: estão rodeados de pelo
 * opaco, não de transparência, e a caixa identificada continua protegida.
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
): { removed: number; coverage: number; residualRemoved: number } {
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

  // Neve/branco fotográfico: alvo claro e pouco saturado.
  const targetMax = Math.max(color.r, color.g, color.b);
  const targetMin = Math.min(color.r, color.g, color.b);
  const snowMode = targetMin >= 200 && targetMax - targetMin <= 48;
  const snowMinLum = Math.max(148, 238 - tolerance * 1.18); // tol 46 → ~184
  const snowMaxSpread = 52 + tolerance * 0.4; // tol 46 → ~70
  const snowMaxDist = Math.max(96, tolerance * 2.45);
  const luminance = (idx: number) => {
    const i = idx * 4;
    return 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
  };
  const isSnowLike = (idx: number) => {
    const i = idx * 4;
    const r = px[i]; const g = px[i + 1]; const b = px[i + 2];
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    return luminance(idx) >= snowMinLum && spread <= snowMaxSpread && b >= r - 26 && distSq(idx) <= snowMaxDist * snowMaxDist;
  };
  const isCandidate = (idx: number) => (snowMode ? isSnowLike(idx) : distSq(idx) <= tolSq);

  const push = (idx: number) => {
    if (visited[idx]) return;
    const x = idx % width; const y = (idx / width) | 0;
    if (isProtected(x, y) || px[idx * 4 + 3] < 12 || !isCandidate(idx)) return;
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
    const i = cur * 4;
    if (snowMode) {
      px[i + 3] = 0;
    } else {
      const d = distSq(cur);
      px[i + 3] = d <= tolSq * 0.64 ? 0 : Math.round(px[i + 3] * Math.min(0.65, (Math.sqrt(d) / tolerance - 0.8) / 0.2 * 0.65));
    }
    if (px[i + 3] < 128) removed++;
    if (x > 0) push(cur - 1);
    if (x < width - 1) push(cur + 1);
    if (y > 0) push(cur - width);
    if (y < height - 1) push(cur + width);
  }

  // Feather: vizinhos não removidos mas próximos da cor perdem algum alfa.
  if (removed > 0 && !snowMode) {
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

  // v147: manchas de neve desligadas do flood (sombras/pegadas cortaram a
  // ligação). Um componente claro rodeado sobretudo de transparência é
  // resíduo de fundo; branco do sujeito está rodeado de pelo opaco.
  let residualRemoved = 0;
  if (snowMode && removed > 0) {
    const seen = new Uint8Array(n);
    const comp = new Int32Array(n);
    for (let start = 0; start < n; start++) {
      if (seen[start] || px[start * 4 + 3] <= 24 || !isSnowLike(start)) continue;
      let size = 0; let sp = 0;
      stack[sp++] = start; seen[start] = 1;
      let touchBorder = false; let insideProtect = 0;
      let transparentAdj = 0; let opaqueAdj = 0; let lumSum = 0; let sumX = 0; let sumY = 0;
      while (sp > 0) {
        const cur = stack[--sp];
        comp[size++] = cur;
        const x = cur % width; const y = (cur / width) | 0;
        if (x === 0 || y === 0 || x === width - 1 || y === height - 1) touchBorder = true;
        if (isProtected(x, y)) insideProtect++;
        lumSum += luminance(cur); sumX += x; sumY += y;
        const neighbours = [x > 0 ? cur - 1 : -1, x < width - 1 ? cur + 1 : -1, y > 0 ? cur - width : -1, y < height - 1 ? cur + width : -1];
        for (const nb of neighbours) {
          if (nb < 0) { transparentAdj++; continue; }
          if (px[nb * 4 + 3] <= 24) { transparentAdj++; continue; }
          if (!isSnowLike(nb)) { opaqueAdj++; continue; }
          if (!seen[nb]) { seen[nb] = 1; stack[sp++] = nb; }
        }
      }
      const mostlyProtected = size > 0 && insideProtect / size > 0.55;
      const transparentRatio = transparentAdj / Math.max(1, transparentAdj + opaqueAdj);
      const avgLum = size ? lumSum / size : 0;
      const centroidDistSq = size ? Math.pow((sumX / size) / width - 0.5, 2) * 4 + Math.pow((sumY / size) / height - 0.5, 2) * 4 : 0;
      const isResidual = !mostlyProtected && (
        touchBorder ||
        (size >= Math.max(48, n * 0.0006) && transparentRatio > 0.42) ||
        (size >= Math.max(160, n * 0.0022) && transparentRatio > 0.28) ||
        (size >= 40 && avgLum > 212 && transparentRatio > 0.62) ||
        (size >= n * 0.012 && avgLum > 198 && centroidDistSq > 0.42)
      );
      if (isResidual) {
        for (let k = 0; k < size; k++) px[comp[k] * 4 + 3] = 0;
        residualRemoved += size;
        removed += size;
      }
    }

    // Franja clara junto à transparência: uma passagem de erosão suave para
    // não ficar halo branco/verde à volta do sujeito.
    const fringe: number[] = [];
    for (let idx = 0; idx < n; idx++) {
      if (px[idx * 4 + 3] <= 24) continue;
      const x = idx % width; const y = (idx / width) | 0;
      if (isProtected(x, y)) continue;
      const lum = luminance(idx);
      const i = idx * 4;
      const spread = Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2]);
      if (lum < snowMinLum - 14 || spread > snowMaxSpread + 18) continue;
      const nearTransparent =
        (x > 0 && px[(idx - 1) * 4 + 3] <= 24) || (x < width - 1 && px[(idx + 1) * 4 + 3] <= 24) ||
        (y > 0 && px[(idx - width) * 4 + 3] <= 24) || (y < height - 1 && px[(idx + width) * 4 + 3] <= 24);
      if (nearTransparent) fringe.push(idx);
    }
    for (const idx of fringe) {
      const lum = luminance(idx);
      px[idx * 4 + 3] = Math.round(px[idx * 4 + 3] * (lum > 212 ? 0.12 : lum > 192 ? 0.35 : 0.6));
    }
  }
  return { removed, coverage: removed / Math.max(1, n), residualRemoved };
}
