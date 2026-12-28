// limpar-textura-real-v169: remover texto/logo sem blur.
// O método antigo era difusão (média dos vizinhos) a ≤1024px: apagava, mas
// deixava uma mancha desfocada, sobretudo em estrada/erva/pele com textura.
// Aqui o modo principal é exemplar-based (estilo Criminisi/Content-Aware):
// copia píxeis REAIS de remendos vizinhos parecidos, à resolução total do
// editor, preservando grão, linhas e textura. Fundo liso continua disponível
// (difusão) para céu/parede uniformes.
export type CleanMode = 'texture' | 'smooth';
// apagar-nitido-v474: qualidade do exemplar. 'sharp' = remendos maiores,
// procura mais larga e grão restaurado (mais lento); 'fast' = remendos
// menores. Nenhum dos dois cai em difusão por limite de remendos — era isso
// que desfocava máscaras grandes (pele/mãos) na v473.
export type InpaintQuality = 'sharp' | 'fast';
export interface InpaintOptions { quality?: InpaintQuality }
export interface CleanStats { filled: number; total: number; coverage: number; mode: CleanMode; patches: number; dilated: number; quality: InpaintQuality; diffusionFilled: number; complex: boolean; smoothFast: boolean }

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
  px: Uint8ClampedArray, w: number, h: number, rawMask: Uint8Array, mode: CleanMode = 'texture', options: InpaintOptions = {},
): Promise<CleanStats> {
  const originalCount = rawMask.reduce((a, b) => a + b, 0);
  // 2px extra apaga o halo/franja das letras; sem isto fica o contorno do texto.
  const mask = dilateMask(rawMask, w, h, mode === 'texture' ? 2 : 1);
  const unknown = new Uint8Array(mask);
  const total = unknown.reduce((a, b) => a + b, 0);
  const quality: InpaintQuality = options.quality ?? 'sharp';
  const stats: CleanStats = { filled: 0, total, coverage: total / Math.max(1, w * h), mode, patches: 0, dilated: total - originalCount, quality, diffusionFilled: 0, complex: false, smoothFast: false };
  if (!total) return stats;
  if (mode === 'smooth' || total > w * h * 0.55) { stats.filled = diffusionFill(px, w, h, unknown); stats.diffusionFilled = stats.filled; return stats; }

  const sourceKnown = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) sourceKnown[i] = mask[i] ? 0 : 1;
  const confidence = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) confidence[i] = unknown[i] ? 0 : 1;
  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (unknown[y * w + x]) {
    if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  const bigMask = Math.max(maxX - minX, maxY - minY) > 90;
  // Remendo maior em máscaras grandes: copia textura/grão reais em blocos
  // maiores e enche sem bater em limites que forçavam difusão (blur v473).
  const R = quality === 'sharp' ? (bigMask ? 8 : 4) : (bigMask ? 4 : 3);
  const patchCap = Math.ceil(total / (quality === 'sharp' ? 5 : 8)) + 3000;
  let remaining = total;
  let seed = 123456789;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  // Integral da máscara: validar remendo-fonte inteiro conhecido em O(1),
  // em vez de varrer o remendo por cada candidato.
  const integral = new Int32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += mask[y * w + x]; integral[(y + 1) * (w + 1) + x + 1] = integral[y * (w + 1) + x + 1] + row; } }
  const sourcePatchClean = (sx: number, sy: number) => {
    const x0 = sx - R, y0 = sy - R, x1 = sx + R + 1, y1 = sy + R + 1;
    return integral[y1 * (w + 1) + x1] - integral[y0 * (w + 1) + x1] - integral[y1 * (w + 1) + x0] + integral[y0 * (w + 1) + x0] === 0;
  };
  // Mapa de gradiente pré-calculado (estrutura) — também mede complexidade.
  const grad = new Float32Array(w * h);
  const lumAt = (x: number, y: number) => { const p = (Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4; return (px[p] + px[p + 1] + px[p + 2]) / 3; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) grad[y * w + x] = Math.min(1, (Math.abs(lumAt(x + 1, y) - lumAt(x - 1, y)) + Math.abs(lumAt(x, y + 1) - lumAt(x, y - 1))) / 180);
  { // zona complexa: muitas arestas fortes na fronteira (pele/mãos/rosto)
    let edgeN = 0, strong = 0;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const i = y * w + x; if (!unknown[i]) continue;
      const nb = [i - 1, i + 1, i - w, i + w].filter((j) => j >= 0 && j < w * h && !unknown[j]);
      if (nb.length) { edgeN++; if (nb.some((j) => grad[j] > 0.22)) strong++; }
    }
    stats.complex = stats.coverage > 0.18 || (edgeN > 0 && strong / edgeN > 0.16);
  }

  // apagar-estrutura-v475: fundo mesmo liso (céu/parede, gradiente quase
  // zero à volta) — difusão harmónica é o preenchimento CERTO e rápido;
  // exemplar aqui só gastava segundos do telemóvel sem ganhar nada.
  // Com textura/grão (pele, erva, tijolo) nunca entra aqui.
  {
    let gSum = 0, gN = 0;
    for (let y = Math.max(0, minY - 4); y <= Math.min(h - 1, maxY + 4); y++)
      for (let x = Math.max(0, minX - 4); x <= Math.min(w - 1, maxX + 4); x++) {
        const i = y * w + x; if (unknown[i]) continue;
        const near = (x > 0 && unknown[i - 1]) || (x < w - 1 && unknown[i + 1]) || (y > 0 && unknown[i - w]) || (y < h - 1 && unknown[i + w])
          || (x > 3 && unknown[i - 4]) || (x < w - 4 && unknown[i + 4]) || (y > 3 && unknown[i - 4 * w]) || (y < h - 4 && unknown[i + 4 * w]);
        if (near) { gSum += grad[i]; gN++; }
      }
    if (gN > 20 && gSum / gN < 0.012) {
      stats.smoothFast = true;
      stats.filled = diffusionFill(px, w, h, unknown);
      stats.diffusionFilled = stats.filled;
      return stats;
    }
  }

  const patchConfidence = (cx: number, cy: number) => {
    let sum = 0, n = 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= w || y >= h) continue;
      sum += confidence[y * w + x]; n++;
    }
    return n ? sum / n : 0;
  };

  // Fronteira mantida incrementalmente: varrer a caixa toda por remendo era
  // o custo dominante em máscaras grandes no telemóvel.
  // apagar-estrutura-v475: coerência de deslocamento (PatchMatch): guardar
  // de onde veio cada píxel preenchido e propor o mesmo deslocamento aos
  // vizinhos — mantém a fase de padrões (linhas de tijolo/argamassa,
  // tábuas, riscas) em vez de fragmentos partidos no centro da máscara.
  const offsetX = new Int32Array(w * h); const offsetY = new Int32Array(w * h);
  const hasOffset = new Uint8Array(w * h);
  const inFrontier = new Uint8Array(w * h);
  let frontier: number[] = [];
  const maybeFrontier = (idx: number) => {
    if (!unknown[idx] || inFrontier[idx]) return;
    const x = idx % w, y = (idx / w) | 0;
    if ((x > 0 && !unknown[idx - 1]) || (x < w - 1 && !unknown[idx + 1]) || (y > 0 && !unknown[idx - w]) || (y < h - 1 && !unknown[idx + w])) { inFrontier[idx] = 1; frontier.push(idx); }
  };
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) maybeFrontier(y * w + x);

  while (remaining > 0) {
    let bestIdx = -1, bestPriority = -1;
    const nextFrontier: number[] = [];
    for (const idx of frontier) {
      if (!unknown[idx]) { inFrontier[idx] = 0; continue; }
      nextFrontier.push(idx);
      const x = idx % w, y = (idx / w) | 0;
      const priority = patchConfidence(x, y) + 0.35 * grad[idx];
      if (priority > bestPriority) { bestPriority = priority; bestIdx = idx; }
    }
    frontier = nextFrontier;
    if (bestIdx < 0) break;
    const tx = bestIdx % w, ty = (bestIdx / w) | 0;
    const conf = patchConfidence(tx, ty);

    // Remendo-fonte totalmente conhecido e parecido nos píxeis já conhecidos
    // do alvo (cor + gradiente, erro normalizado). Cópia de píxeis reais =
    // grão/linhas preservados, sem blur.
    let bestSource = -1, bestError = Infinity;
    let bestOffset = [0, 0, 0]; // correção de tom por remendo (apagar-nitido-v474)
    const trySource = (sx: number, sy: number) => {
      if (sx < R || sy < R || sx >= w - R || sy >= h - R) return;
      if (!sourcePatchClean(sx, sy)) return;
      let error = 0, compared = 0;
      const sumT = [0, 0, 0], sumS = [0, 0, 0];
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const tIdx = (ty + dy) * w + (tx + dx); if (unknown[tIdx]) continue;
        const sIdx = (sy + dy) * w + (sx + dx);
        const tp = tIdx * 4, sp = sIdx * 4;
        const dr = px[tp] - px[sp], dg = px[tp + 1] - px[sp + 1], db = px[tp + 2] - px[sp + 2];
        const dgr = (grad[tIdx] - grad[sIdx]) * 160; // estrutura manda: linha tem de continuar linha
        error += dr * dr + dg * dg + db * db + dgr * dgr; compared++;
        sumT[0] += px[tp]; sumT[1] += px[tp + 1]; sumT[2] += px[tp + 2];
        sumS[0] += px[sp]; sumS[1] += px[sp + 1]; sumS[2] += px[sp + 2];
        if (compared >= 6 && error / compared >= bestError) return;
      }
      if (compared >= 4) {
        const dist = Math.hypot(sx - tx, sy - ty);
        const score = error / compared + dist * 0.3; // perto ganha em empate: gradiente de pele coerente
        if (score < bestError) { bestError = score; bestSource = sy * w + sx; bestOffset = [0, 1, 2].map((c) => Math.max(-28, Math.min(28, (sumT[c] - sumS[c]) / compared))); }
      }
    };
    // candidatos de coerência: mesmo deslocamento dos vizinhos já cheios
    for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) {
      const nx = tx + dx, ny = ty + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const ni = ny * w + nx;
      if (hasOffset[ni]) trySource(tx + offsetX[ni], ty + offsetY[ni]);
    }
    const searchR = quality === 'sharp' ? 170 : 130;
    const step = quality === 'sharp' ? 3 : 4;
    for (let sy = Math.max(R, ty - searchR); sy <= Math.min(h - 1 - R, ty + searchR); sy += step)
      for (let sx = Math.max(R, tx - searchR); sx <= Math.min(w - 1 - R, tx + searchR); sx += step) trySource(sx, sy);
    const samples = quality === 'sharp' ? 300 : 140;
    for (let k = 0; k < samples; k++) trySource(R + Math.floor(rand() * Math.max(1, w - 2 * R)), R + Math.floor(rand() * Math.max(1, h - 2 * R)));
    if (bestSource >= 0) {
      const bx = bestSource % w, by = (bestSource / w) | 0;
      for (let sy = by - step; sy <= by + step; sy++) for (let sx = bx - step; sx <= bx + step; sx++) trySource(sx, sy);
    }
    if (bestSource < 0) break; // sem fonte: difusão trata do resto abaixo
    const sx = bestSource % w, sy = (bestSource / w) | 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const tIdx = y * w + x; if (!unknown[tIdx]) continue;
      const sp = ((sy + dy) * w + (sx + dx)) * 4, tp = tIdx * 4;
      px[tp] = Math.max(0, Math.min(255, px[sp] + bestOffset[0])); px[tp + 1] = Math.max(0, Math.min(255, px[sp + 1] + bestOffset[1])); px[tp + 2] = Math.max(0, Math.min(255, px[sp + 2] + bestOffset[2])); px[tp + 3] = px[sp + 3];
      unknown[tIdx] = 0; confidence[tIdx] = conf; remaining--; stats.filled++; offsetX[tIdx] = sx - tx; offsetY[tIdx] = sy - ty; hasOffset[tIdx] = 1;
      if (x > 0) maybeFrontier(tIdx - 1); if (x < w - 1) maybeFrontier(tIdx + 1);
      if (y > 0) maybeFrontier(tIdx - w); if (y < h - 1) maybeFrontier(tIdx + w);
    }
    stats.patches++;
    if (stats.patches % 24 === 0) await yieldFrame(); // não travar o telemóvel
    if (stats.patches > patchCap) break;
  }
  if (remaining > 0) { const d = diffusionFill(px, w, h, unknown); stats.filled += d; stats.diffusionFilled += d; }

  // apagar-nitido-v474: detalhe/grão de volta no interior preenchido e
  // suavização SÓ na transição (1–2px). Sem isto, remendos copiados de pele
  // lisa liam-se como mancha desfocada ao lado da pele com grão.
  {
    const filledMask = mask;
    // distância aproximada à borda (BFS limitado a 3 anéis)
    const dist = new Int16Array(w * h).fill(-1);
    let ring: number[] = [];
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const i = y * w + x; if (!filledMask[i]) continue;
      if ((x > 0 && !filledMask[i - 1]) || (x < w - 1 && !filledMask[i + 1]) || (y > 0 && !filledMask[i - w]) || (y < h - 1 && !filledMask[i + w])) { dist[i] = 1; ring.push(i); }
    }
    for (let d = 2; d <= 3; d++) {
      const next: number[] = [];
      for (const i of ring) {
        const x = i % w, y = (i / w) | 0;
        for (const j of [i - 1, i + 1, i - w, i + w]) {
          if (j < 0 || j >= w * h || dist[j] !== -1 || !filledMask[j]) continue;
          const jx = j % w; if (Math.abs(jx - x) > 1) continue;
          dist[j] = d; next.push(j);
        }
      }
      ring = next;
    }
    // amplitude do grão real no anel conhecido à volta da máscara
    let resSum = 0, resN = 0;
    const blurAt = (src: Uint8ClampedArray, x: number, y: number, c: number) => {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        s += src[(ny * w + nx) * 4 + c]; n++;
      }
      return s / Math.max(1, n);
    };
    for (let y = Math.max(1, minY - 6); y <= Math.min(h - 2, maxY + 6); y++) for (let x = Math.max(1, minX - 6); x <= Math.min(w - 2, maxX + 6); x++) {
      const i = y * w + x; if (filledMask[i]) continue;
      const near = filledMask[i - 1] || filledMask[i + 1] || filledMask[i - w] || filledMask[i + w]
        || filledMask[i - 3] || filledMask[i + 3] || filledMask[i - 3 * w] || filledMask[i + 3 * w];
      if (!near) continue;
      resSum += Math.abs(px[i * 4] - blurAt(px, x, y, 0)); resN++;
    }
    const grainAmp = Math.min(5, (resN ? resSum / resN : 0) * 0.18);
    const snap = new Uint8ClampedArray(px);
    const unsharp = quality === 'sharp' ? 0.15 : 0.1;
    let gseed = 987654321;
    const grnd = () => { gseed = (gseed * 1664525 + 1013904223) >>> 0; return gseed / 4294967296 - 0.5; };
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const i = y * w + x; if (!filledMask[i]) continue;
      const d = dist[i] === -1 ? 4 : dist[i];
      const p = i * 4;
      if (d <= 2) {
        // transição suave só aqui: mistura pequena com vizinhos conhecidos
        const mix = d === 1 ? 0.2 : 0.08;
        for (let c = 0; c < 3; c++) {
          let s = 0, n = 0;
          for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < w * h && !filledMask[j]) { s += snap[j * 4 + c]; n++; }
          if (n) px[p + c] = Math.round(snap[p + c] * (1 - mix) + (s / n) * mix);
        }
      } else {
        const g = grnd() * 2 * grainAmp;
        for (let c = 0; c < 3; c++) {
          const detail = snap[p + c] - blurAt(snap, x, y, c);
          px[p + c] = Math.max(0, Math.min(255, Math.round(snap[p + c] + detail * unsharp + g)));
        }
      }
    }
  }
  return stats;
}
