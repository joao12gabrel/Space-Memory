// v377 modo leve no telemóvel (Joao 2026-12-17 01:39): vídeo até 10s,
// sem som, sem cloud, só processador do telemóvel.
// HONESTO: difusão de vídeo on-device existe em investigação nativa
// (SnapGen-V 0.6B no iPhone, Neodragon/MobileWan em NPU Snapdragon) mas
// sem pesos abertos utilizáveis numa web app hoje — CogVideoX/Wan dão OOM
// no telemóvel. O que corre JÁ aqui é movimento real sobre a foto da
// pessoa (câmara virtual: zoom/pan/parallax leve) renderizado frame a
// frame em Canvas e gravado com MediaRecorder. Não é difusão IA nem
// qualidade GPU; é o degrau leve real, rotulado como tal.
export const videoOnDeviceVersion = 'video-on-device-leve-v377';

export type OnDeviceEffect = 'zoom-in' | 'zoom-out' | 'pan' | 'parallax';
export const ON_DEVICE_EFFECTS: { id: OnDeviceEffect; label: string; hint: string }[] = [
  { id: 'zoom-in', label: '🔍 Aproximar', hint: 'Câmara avança devagar para a foto' },
  { id: 'zoom-out', label: '🌅 Afastar', hint: 'Câmara recua e revela a cena' },
  { id: 'pan', label: '↔️ Deslizar', hint: 'Câmara desliza na horizontal' },
  { id: 'parallax', label: '🪟 Parallax', hint: 'Fundo e frente mexem a ritmos diferentes' },
];
export const ON_DEVICE_SECONDS = [3, 5, 10] as const;
export const clampOnDeviceSeconds = (s: number) => Math.max(3, Math.min(10, Math.round(s) || 5));
export const ON_DEVICE_NOTE = '📱 Modo leve no telemóvel: movimento real sobre a tua foto, até 10s, sem som e sem cloud — corre no processador. Não é difusão IA (isso ainda exige GPU/NPU nativa); para cena nova a partir de texto usa o Kaggle/Colab.';
export const ON_DEVICE_RESEARCH = 'Investigação 2026-12-17: SnapGen-V (0.6B, 4 passos, ~4s num iPhone 16 Pro Max) e Neodragon/MobileWan (NPU Snapdragon, destilação+quantização 8-bit) provam vídeo on-device em nativo, mas sem pesos web abertos; modelos abertos atuais (Wan/CogVideoX) não cabem na memória do telemóvel. Caminho nosso: movimento leve já + vigiar pesos leves abertos para WebGPU/WASM.';

export interface OnDeviceCaps { mediaRecorder: boolean; canvasStream: boolean; webgpu: boolean; wasm: boolean; deviceMemoryGb?: number; cores?: number }
export function onDeviceCaps(): OnDeviceCaps {
  const nav = typeof navigator !== 'undefined' ? navigator as Navigator & { gpu?: unknown; deviceMemory?: number } : undefined;
  return {
    mediaRecorder: typeof MediaRecorder !== 'undefined',
    canvasStream: typeof HTMLCanvasElement !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype,
    webgpu: !!nav?.gpu,
    wasm: typeof WebAssembly !== 'undefined',
    deviceMemoryGb: nav?.deviceMemory,
    cores: nav?.hardwareConcurrency,
  };
}
export const onDeviceSupported = (c: OnDeviceCaps = onDeviceCaps()) => c.mediaRecorder && c.canvasStream;

/** Plano de frames reduzidos: leve para o processador (24fps, 540×960). */
export function onDevicePlan(seconds: number) {
  const secs = clampOnDeviceSeconds(seconds);
  return { seconds: secs, fps: 24, frames: secs * 24, width: 540, height: 960, sound: false, cloud: false };
}

const ease = (t: number) => t * t * (3 - 2 * t); // smoothstep

/** Desenha um frame do movimento (t 0..1) — testável sem gravar. */
export function drawOnDeviceFrame(ctx: CanvasRenderingContext2D, img: HTMLImageElement, effect: OnDeviceEffect, t: number, w: number, h: number) {
  const e = ease(Math.max(0, Math.min(1, t)));
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  const cover = (scale: number, dx: number, dy: number, alpha = 1, blur = 0) => {
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * scale;
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.save(); ctx.globalAlpha = alpha;
    if (blur) (ctx as CanvasRenderingContext2D & { filter: string }).filter = `blur(${blur}px)`;
    ctx.drawImage(img, (w - dw) / 2 + dx, (h - dh) / 2 + dy, dw, dh);
    ctx.restore();
  };
  if (effect === 'zoom-in') cover(1.02 + 0.22 * e, 0, 0);
  else if (effect === 'zoom-out') cover(1.24 - 0.22 * e, 0, 0);
  else if (effect === 'pan') cover(1.18, (e - 0.5) * w * 0.16, 0);
  else { // parallax: fundo desfocado mexe pouco, frente mexe mais
    cover(1.3, (e - 0.5) * w * 0.05, 0, 1, 14);
    cover(1.06 + 0.05 * e, (e - 0.5) * w * -0.07, (e - 0.5) * h * 0.02);
  }
}

/** Renderiza o clipe no telemóvel (tempo real, sem som) → Blob webm/mp4. */
export async function renderOnDeviceClip(imageUrl: string, effect: OnDeviceEffect, seconds: number,
  onProgress?: (pct: number) => void): Promise<{ blob: Blob; mime: string }> {
  if (!onDeviceSupported()) throw new Error('Este browser não grava vídeo local (MediaRecorder). Usa o Kaggle/Colab.');
  const plan = onDevicePlan(seconds);
  const img = new Image();
  await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error('Não consegui abrir a foto.')); img.src = imageUrl; });
  const canvas = document.createElement('canvas');
  canvas.width = plan.width; canvas.height = plan.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível neste telemóvel.');
  const mime = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)) || '';
  const stream = canvas.captureStream(plan.fps);
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 2_500_000 } : undefined);
  const chunks: Blob[] = [];
  rec.ondataavailable = (ev) => { if (ev.data.size) chunks.push(ev.data); };
  const done = new Promise<void>((resolve) => { rec.onstop = () => resolve(); });
  drawOnDeviceFrame(ctx, img, effect, 0, plan.width, plan.height);
  rec.start(250);
  const t0 = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      const t = (performance.now() - t0) / (plan.seconds * 1000);
      drawOnDeviceFrame(ctx, img, effect, Math.min(1, t), plan.width, plan.height);
      onProgress?.(Math.min(100, Math.round(t * 100)));
      if (t >= 1) resolve(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop(); await done;
  const blob = new Blob(chunks, { type: rec.mimeType || mime || 'video/webm' });
  if (!blob.size) throw new Error('A gravação local ficou vazia — tenta outra foto/efeito.');
  return { blob, mime: blob.type };
}

export function validateVideoOnDevice(): boolean {
  const plan = onDevicePlan(99);
  return videoOnDeviceVersion.includes('v377')
    && ON_DEVICE_EFFECTS.length === 4 && clampOnDeviceSeconds(99) === 10 && clampOnDeviceSeconds(1) === 3
    && plan.frames === 240 && plan.sound === false && plan.cloud === false
    && ON_DEVICE_NOTE.includes('Não é difusão IA') && ON_DEVICE_NOTE.includes('sem cloud')
    && ON_DEVICE_RESEARCH.includes('SnapGen-V') && ON_DEVICE_RESEARCH.includes('WebGPU');
}
