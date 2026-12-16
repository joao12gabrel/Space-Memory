// fundo-u2netp-v148: U²-Netp (Apache-2.0, 4,6 MB) em Web Worker —
// identifica o sujeito/objeto principal sem chave, sem upload e sem
// bloquear a página. ONNX Runtime Web (MIT) e o modelo são descarregados
// só ao tocar no botão e ficam em cache do navegador.
// Poof opcional: API profissional com 100 créditos grátis/mês e chave do
// utilizador guardada só no telemóvel (Definições), fora dos backups.

export const U2NETP_MODEL_URL =
  'https://huggingface.co/BritishWerewolf/U-2-Netp/resolve/main/onnx/model.onnx';
export const U2NETP_LICENSE = 'Apache-2.0';
export const POOF_REMOVE_URL = 'https://api.poof.bg/v1/remove';
export const POOF_SIGNUP_URL = 'https://dash.poof.bg/auth/sign-up';

const ORT_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.30.0/dist/';
const MODEL_CACHE = 'space-memory-u2netp-v148';
export const U2NETP_SIZE = 320;

/** Curva suave da máscara: corta fundo fraco sem comer bordas do sujeito. */
export function maskAlpha(value: number): number {
  const v = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return Math.max(0, Math.min(1, (v - 0.08) / 0.84));
}

export function maskCoverage(mask: Float32Array): number {
  if (!mask.length) return 0;
  let sum = 0;
  for (const v of mask) sum += maskAlpha(v);
  return sum / mask.length;
}

// completar-contorno-v328: backlog do Joao (2026-12-15) — depois do recorte,
// fechar pequenas falhas junto ao objeto, suavizar a borda e pintar a franja
// com a cor dos píxeis vizinhos do objeto, leve e sem inventar objeto novo.
// Método (lição diária 2026-12-15/16): fecho morfológico do alfa (dilatar→
// erodir, fecha buracos/falhas mais estreitos que 2×raio sem fazer o objeto
// crescer), curva suave que corta a franja mais fraca, feather só no alfa e
// descontaminação F=(C-(1-a)*B)/a na banda semitransparente, com B estimado
// dos vizinhos transparentes; píxeis preenchidos pelo fecho recebem a cor
// propagada dos vizinhos opacos do objeto.
export interface ContourStats {
  closedPixels: number;
  decontaminatedPixels: number;
  radius: number;
}

function separableExtreme(
  src: Float32Array, width: number, height: number, radius: number, wantMax: boolean,
): Float32Array {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let best = src[row + x];
      for (let k = -radius; k <= radius; k++) {
        const xx = Math.min(width - 1, Math.max(0, x + k));
        const v = src[row + xx];
        if (wantMax ? v > best : v < best) best = v;
      }
      tmp[row + x] = best;
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let best = tmp[y * width + x];
      for (let k = -radius; k <= radius; k++) {
        const yy = Math.min(height - 1, Math.max(0, y + k));
        const v = tmp[yy * width + x];
        if (wantMax ? v > best : v < best) best = v;
      }
      out[y * width + x] = best;
    }
  }
  return out;
}

function boxBlurChannel(
  src: Float32Array, width: number, height: number, radius: number,
): Float32Array {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const span = radius * 2 + 1;
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let sum = 0;
    for (let k = -radius; k <= radius; k++) sum += src[row + Math.min(width - 1, Math.max(0, k))];
    for (let x = 0; x < width; x++) {
      tmp[row + x] = sum / span;
      const leave = src[row + Math.max(0, x - radius)];
      const enter = src[row + Math.min(width - 1, x + radius + 1)];
      sum += enter - leave;
    }
  }
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let k = -radius; k <= radius; k++) sum += tmp[Math.min(height - 1, Math.max(0, k)) * width + x];
    for (let y = 0; y < height; y++) {
      out[y * width + x] = sum / span;
      const leave = tmp[Math.max(0, y - radius) * width + x];
      const enter = tmp[Math.min(height - 1, y + radius + 1) * width + x];
      sum += enter - leave;
    }
  }
  return out;
}

/**
 * Completa o contorno de um recorte RGBA no lugar (RGB original + alfa do
 * recorte). Não cria objeto novo: só fecha falhas pequenas, suaviza a borda
 * e limpa a cor da franja. Devolve contagens para registo/feedback.
 */
export function completeContour(
  rgba: Uint8ClampedArray, width: number, height: number,
): ContourStats {
  const n = width * height;
  const stats: ContourStats = { closedPixels: 0, decontaminatedPixels: 0, radius: 0 };
  if (!n || rgba.length < n * 4 || width < 3 || height < 3) return stats;
  const radius = Math.min(width, height) >= 720 ? 2 : 1;
  stats.radius = radius;

  const alpha0 = new Float32Array(n);
  for (let i = 0; i < n; i++) alpha0[i] = rgba[i * 4 + 3] / 255;

  // 1) Fecho morfológico: dilatar depois erodir fecha buracos/falhas
  // estreitos sem aumentar o objeto; nunca reduz o alfa original.
  const dilated = separableExtreme(alpha0, width, height, radius, true);
  const closedRaw = separableExtreme(dilated, width, height, radius, false);
  const closed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    closed[i] = Math.max(alpha0[i], closedRaw[i]);
    if (closed[i] - alpha0[i] > 0.25) stats.closedPixels++;
  }

  // 2) Curva suave (corta a franja mais contaminada) + feather só no alfa.
  const curved = new Float32Array(n);
  for (let i = 0; i < n; i++) curved[i] = Math.max(0, Math.min(1, (closed[i] - 0.04) / 0.96));
  const feathered = boxBlurChannel(curved, width, height, 1);
  const alpha = new Float32Array(n);
  for (let i = 0; i < n; i++) alpha[i] = Math.max(0, Math.min(1, curved[i] * 0.65 + feathered[i] * 0.35));

  // 3) Cores vizinhas: objeto opaco (para pintar falhas/franja) e fundo
  // transparente (para descontaminar), por média ponderada local.
  const colorRadius = radius + 2;
  const channels: Float32Array[] = [];
  for (let c = 0; c < 3; c++) {
    const fg = new Float32Array(n);
    const bg = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = alpha0[i];
      fg[i] = rgba[i * 4 + c] * a * a;
      bg[i] = rgba[i * 4 + c] * (1 - a);
    }
    channels.push(boxBlurChannel(fg, width, height, colorRadius));
    channels.push(boxBlurChannel(bg, width, height, colorRadius));
  }
  const fgWeight = boxBlurChannel(
    Float32Array.from(alpha0, (a) => a * a), width, height, colorRadius,
  );
  const bgWeight = boxBlurChannel(
    Float32Array.from(alpha0, (a) => 1 - a), width, height, colorRadius,
  );

  for (let i = 0; i < n; i++) {
    const a = alpha[i];
    const p = i * 4;
    if (a < 0.02) { rgba[p + 3] = 0; continue; }
    const filled = closed[i] - alpha0[i] > 0.25 && alpha0[i] < 0.5;
    if (a < 0.97 || filled) {
      for (let c = 0; c < 3; c++) {
        const fgColor = fgWeight[i] > 0.001 ? channels[c * 2][i] / fgWeight[i] : rgba[p + c];
        if (filled) {
          // Falha fechada: pinta com a cor vizinha do objeto, não com o fundo.
          rgba[p + c] = Math.round(Math.max(0, Math.min(255, fgColor)));
        } else if (bgWeight[i] > 0.001 && a > 0.05) {
          const bgColor = channels[c * 2 + 1][i] / bgWeight[i];
          const clean = (rgba[p + c] - (1 - a) * bgColor) / a;
          const mixed = rgba[p + c] * 0.15 + Math.max(0, Math.min(255, clean)) * 0.85;
          rgba[p + c] = Math.round(Math.max(0, Math.min(255, mixed)));
        }
      }
      stats.decontaminatedPixels++;
    }
    rgba[p + 3] = Math.round(a * 255);
  }
  return stats;
}

const workerSource = `
const ORT_BASE = ${JSON.stringify(ORT_BASE)};
const MODEL_URL = ${JSON.stringify(U2NETP_MODEL_URL)};
const MODEL_CACHE = ${JSON.stringify(MODEL_CACHE)};
const SIZE = ${U2NETP_SIZE};
async function modelBytes() {
  try {
    const cache = await caches.open(MODEL_CACHE);
    const hit = await cache.match(MODEL_URL);
    if (hit) return await hit.arrayBuffer();
    const res = await fetch(MODEL_URL);
    if (!res.ok) throw new Error('modelo HTTP ' + res.status);
    const copy = res.clone();
    const bytes = await res.arrayBuffer();
    if (bytes.byteLength < 1000000) throw new Error('modelo incompleto');
    await cache.put(MODEL_URL, copy);
    return bytes;
  } catch (e) {
    const res = await fetch(MODEL_URL);
    if (!res.ok) throw new Error('modelo HTTP ' + res.status);
    return await res.arrayBuffer();
  }
}
self.onmessage = async (event) => {
  try {
    const { rgba } = event.data;
    self.postMessage({ stage: 'runtime' });
    const ort = await import(ORT_BASE + 'ort.wasm.min.mjs');
    ort.env.wasm.wasmPaths = ORT_BASE;
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.proxy = false;
    self.postMessage({ stage: 'modelo' });
    const bytes = await modelBytes();
    const session = await ort.InferenceSession.create(bytes, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
    });
    self.postMessage({ stage: 'inferencia' });
    const px = new Uint8ClampedArray(rgba);
    let max = 1;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i] > max) max = px[i];
      if (px[i + 1] > max) max = px[i + 1];
      if (px[i + 2] > max) max = px[i + 2];
    }
    const mean = [0.485, 0.456, 0.406];
    const std = [0.229, 0.224, 0.225];
    const n = SIZE * SIZE;
    const input = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) {
        input[c * n + i] = (px[i * 4 + c] / max - mean[c]) / std[c];
      }
    }
    const feeds = {};
    feeds[session.inputNames[0]] = new ort.Tensor('float32', input, [1, 3, SIZE, SIZE]);
    const outputs = await session.run(feeds);
    const raw = outputs[session.outputNames[0]].data;
    const mask = new Float32Array(raw.length);
    let mn = Infinity, mx = -Infinity;
    for (const v of raw) { if (v < mn) mn = v; if (v > mx) mx = v; }
    const normalize = mn < 0 || mx > 1;
    for (let i = 0; i < raw.length; i++) {
      mask[i] = normalize ? (raw[i] - mn) / Math.max(1e-6, mx - mn) : raw[i];
    }
    try { await session.release(); } catch {}
    self.postMessage({ stage: 'pronto', mask: mask.buffer }, [mask.buffer]);
  } catch (e) {
    self.postMessage({ stage: 'erro', error: String(e && e.message || e) });
  }
};
`;

/**
 * Corre U²-Netp num Worker descartável (terminado no fim/timeout, para nunca
 * deixar a página encravada). Recebe RGBA já reduzido a 320×320.
 */
export function runU2NetpMask(
  rgba320: Uint8ClampedArray,
  onStage?: (stage: string) => void,
  timeoutMs = 90000,
): Promise<Float32Array> {
  if (rgba320.length !== U2NETP_SIZE * U2NETP_SIZE * 4) {
    return Promise.reject(new Error('imagem de entrada inválida para U²-Netp'));
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
    const worker = new Worker(url, { type: 'module' });
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      fn();
    };
    const timer = setTimeout(
      () => finish(() => reject(new Error('tempo limite da IA leve excedido'))),
      timeoutMs,
    );
    worker.onmessage = (event: MessageEvent) => {
      const data = event.data || {};
      if (data.stage === 'pronto' && data.mask) {
        const mask = new Float32Array(data.mask);
        finish(() => (mask.length === U2NETP_SIZE * U2NETP_SIZE
          ? resolve(mask)
          : reject(new Error('máscara inválida da IA leve'))));
      } else if (data.stage === 'erro') {
        finish(() => reject(new Error(data.error || 'IA leve falhou')));
      } else if (data.stage) {
        onStage?.(String(data.stage));
      }
    };
    worker.onerror = (event) => finish(() => reject(new Error(event.message || 'worker da IA leve falhou')));
    const copy = new Uint8ClampedArray(rgba320);
    worker.postMessage({ rgba: copy.buffer }, [copy.buffer]);
  });
}

/** Poof (opcional): envia a imagem e recebe PNG transparente. */
export async function removeBackgroundWithPoof(blob: Blob, apiKey: string): Promise<Blob> {
  const key = apiKey.trim();
  if (!key) throw new Error('falta a chave Poof nas Definições');
  const form = new FormData();
  form.append('file', blob, 'space-memory.png');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const res = await fetch(POOF_REMOVE_URL, {
      method: 'POST',
      headers: { 'x-api-key': key },
      body: form,
      signal: controller.signal,
    });
    if (!res.ok) {
      let detail = '';
      try { detail = (await res.text()).slice(0, 180); } catch { /* sem corpo */ }
      throw new Error(`Poof HTTP ${res.status}${detail ? `: ${detail}` : ''}`);
    }
    const out = await res.blob();
    if (!out.size || !/^image\//.test(out.type || 'image/png')) {
      throw new Error('Poof não devolveu uma imagem válida');
    }
    return out;
  } finally {
    clearTimeout(timer);
  }
}
