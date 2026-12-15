// limpar-textura-real-v169: remover texto/logo sem blur.
// O método antigo era difusão (média dos vizinhos) a ≤1024px: apagava, mas
// deixava uma mancha desfocada, sobretudo em estrada/erva/pele com textura.
// Aqui o modo principal é exemplar-based (estilo Criminisi/Content-Aware):
// copia píxeis REAIS de remendos vizinhos parecidos, à resolução total do
// editor, preservando grão, linhas e textura. Fundo liso continua disponível
// (difusão) para céu/parede uniformes.
export type CleanMode = 'texture' | 'smooth';
export interface CleanStats { filled: number; total: number; coverage: number; mode: CleanMode; patches: number; dilated: number }

const yieldFrame = () => new Promise<void>((r) => setTimeout(r, 0));

function dilateMask(mask: Uint8Array, w: number, h: number, radius: number): Uint8Array {
  if (radius <= 0) return mask;
  let cur = mask;
  for (let pass = 0; pass < radius; pass++) {
    const next = new Uint8Array(cur);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (cur[i]) continue;
      if ((x > 0 && cur[i - 1]) || (x < w - 1 && cur[i + 1]) || (y > 0 && cur[i - w]) || (y < h - 1 && cur[i + w])) next[i] = 1;
    }
    cur = next;
  }
  return cur;
}

function diffusionFill(px: Uint8ClampedArray, w: number, h: number, unknown: Uint8Array): number {
  const queue = new Int32Array(w * h); const inQ = new Uint8Array(w * h);
  let head = 0, tail = 0, filled = 0;
  const enqueue = (idx: number) => {
    if (!unknown[idx] || inQ[idx]) return;
    const x = idx % w, y = (idx / w) | 0;
    if ((x > 0 && !unknown[idx - 1]) || (x < w - 1 && !unknown[idx + 1]) || (y > 0 && !unknown[idx - w]) || (y < h - 1 && !unknown[idx + w])) { inQ[idx] = 1; queue[tail++] = idx; }
  };
  for (let i = 0; i < w * h; i++) if (unknown[i]) enqueue(i);
  while (head < tail) {
    const idx = queue[head++]; if (!unknown[idx]) continue;
    const x = idx % w, y = (idx / w) | 0;
    let sr = 0, sg = 0, sb = 0, sa = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const nb = ny * w + nx; if (unknown[nb]) continue;
      const p = nb * 4; sr += px[p]; sg += px[p + 1]; sb += px[p + 2]; sa += px[p + 3]; n++;
    }
    if (!n) continue;
    const p = idx * 4;
    px[p] = Math.round(sr / n); px[p + 1] = Math.round(sg / n); px[p + 2] = Math.round(sb / n); px[p + 3] = Math.round(sa / n);
    unknown[idx] = 0; filled++;
    if (x > 0) enqueue(idx - 1); if (x < w - 1) enqueue(idx + 1);
    if (y > 0) enqueue(idx - w); if (y < h - 1) enqueue(idx + w);
  }
  return filled;
}

export async function inpaintPixels(
  px: Uint8ClampedArray, w: number, h: number, rawMask: Uint8Array, mode: CleanMode = 'texture',
): Promise<CleanStats> {
  const originalCount = rawMask.reduce((a, b) => a + b, 0);
  // 2px extra apaga o halo/franja das letras; sem isto fica o contorno do texto.
  const mask = dilateMask(rawMask, w, h, mode === 'texture' ? 2 : 1);
  const unknown = new Uint8Array(mask);
  const total = unknown.reduce((a, b) => a + b, 0);
  const stats: CleanStats = { filled: 0, total, coverage: total / Math.max(1, w * h), mode, patches: 0, dilated: total - originalCount };
  if (!total) return stats;
  if (mode === 'smooth' || total > w * h * 0.55) { stats.filled = diffusionFill(px, w, h, unknown); return stats; }

  const sourceKnown = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) sourceKnown[i] = mask[i] ? 0 : 1;
  const confidence = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) confidence[i] = unknown[i] ? 0 : 1;
  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (unknown[y * w + x]) {
    if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  const R = Math.max(maxX - minX, maxY - minY) > 90 ? 4 : 3; // remendo 7x7 ou 9x9
  let remaining = total;
  let seed = 123456789;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  const patchConfidence = (cx: number, cy: number) => {
    let sum = 0, n = 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= w || y >= h) continue;
      sum += confidence[y * w + x]; n++;
    }
    return n ? sum / n : 0;
  };
  const gradientAt = (cx: number, cy: number) => {
    const at = (x: number, y: number) => { const p = (Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4; return (px[p] + px[p + 1] + px[p + 2]) / 3; };
    return Math.min(1, (Math.abs(at(cx + 1, cy) - at(cx - 1, cy)) + Math.abs(at(cx, cy + 1) - at(cx, cy - 1))) / 180);
  };

  while (remaining > 0) {
    // Fronteira: desconhecido com vizinho conhecido. Prioridade = confiança
    // do remendo + estrutura (linhas fortes continuam primeiro, não borram).
    let bestIdx = -1, bestPriority = -1;
    for (let y = Math.max(0, minY - 1); y <= Math.min(h - 1, maxY + 1); y++) {
      for (let x = Math.max(0, minX - 1); x <= Math.min(w - 1, maxX + 1); x++) {
        const idx = y * w + x; if (!unknown[idx]) continue;
        const edge = (x > 0 && !unknown[idx - 1]) || (x < w - 1 && !unknown[idx + 1]) || (y > 0 && !unknown[idx - w]) || (y < h - 1 && !unknown[idx + w]);
        if (!edge) continue;
        const priority = patchConfidence(x, y) + 0.35 * gradientAt(x, y);
        if (priority > bestPriority) { bestPriority = priority; bestIdx = idx; }
      }
    }
    if (bestIdx < 0) break;
    const tx = bestIdx % w, ty = (bestIdx / w) | 0;
    const conf = patchConfidence(tx, ty);

    // Procurar remendo-fonte totalmente conhecido e parecido nos píxeis já
    // conhecidos do alvo. Local primeiro (textura do sítio), amostras globais
    // depois. Cópia de píxeis reais = grão/linhas preservados, sem blur.
    let bestSource = -1, bestError = Infinity;
    const trySource = (sx: number, sy: number) => {
      if (sx < R || sy < R || sx >= w - R || sy >= h - R) return;
      let error = 0, compared = 0;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const sIdx = (sy + dy) * w + (sx + dx); if (!sourceKnown[sIdx]) return; // fonte inteira conhecida: nunca copiar letras
        const tIdx = (ty + dy) * w + (tx + dx); if (unknown[tIdx]) continue;
        const tp = tIdx * 4, sp = sIdx * 4;
        const dr = px[tp] - px[sp], dg = px[tp + 1] - px[sp + 1], db = px[tp + 2] - px[sp + 2];
        error += dr * dr + dg * dg + db * db; compared++;
        if (error >= bestError) return;
      }
      if (compared >= 4 && error < bestError) { bestError = error; bestSource = sy * w + sx; }
    };
    const searchR = 150;
    for (let sy = Math.max(R, ty - searchR); sy <= Math.min(h - 1 - R, ty + searchR); sy += 3)
      for (let sx = Math.max(R, tx - searchR); sx <= Math.min(w - 1 - R, tx + searchR); sx += 3) trySource(sx, sy);
    for (let k = 0; k < 220; k++) trySource(R + Math.floor(rand() * Math.max(1, w - 2 * R)), R + Math.floor(rand() * Math.max(1, h - 2 * R)));
    if (bestSource >= 0) { // refinar à volta do melhor (passo 1)
      const bx = bestSource % w, by = (bestSource / w) | 0;
      for (let sy = by - 3; sy <= by + 3; sy++) for (let sx = bx - 3; sx <= bx + 3; sx++) trySource(sx, sy);
    }
    if (bestSource < 0) break; // sem fonte: difusão trata do resto abaixo
    const sx = bestSource % w, sy = (bestSource / w) | 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const tIdx = y * w + x; if (!unknown[tIdx]) continue;
      const sp = ((sy + dy) * w + (sx + dx)) * 4, tp = tIdx * 4;
      px[tp] = px[sp]; px[tp + 1] = px[sp + 1]; px[tp + 2] = px[sp + 2]; px[tp + 3] = px[sp + 3];
      unknown[tIdx] = 0; confidence[tIdx] = conf; remaining--; stats.filled++;
    }
    stats.patches++;
    if (stats.patches % 18 === 0) await yieldFrame(); // não travar o telemóvel
    if (stats.patches > 4000) break;
  }
  if (remaining > 0) stats.filled += diffusionFill(px, w, h, unknown);
  return stats;
}
