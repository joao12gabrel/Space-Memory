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
