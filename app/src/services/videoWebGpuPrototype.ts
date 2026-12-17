// v380 protótipo on-device real (Joao 2026-12-17 02:04): Diffusers.js
// (Apache-2.0) + Wan 2.1 1.3B (Apache-2.0) via WebGPU, texto->vídeo.
// HONESTO: download ~6,7GB, preview, pode dar OOM no telemóvel; só corre
// após teste de capacidade + confirmação explícita. Sem CausVid (LoRA
// não-comercial). Imagem->vídeo on-device fica p/ Android NPU
// (MobileWan/ExecuTorch/LiteRT). Nunca zoom fingido.
export const videoWebGpuVersion = 'video-webgpu-prototipo-v380';
export const WEBGPU_PROTOTYPE = {
  titulo: '🧪 Protótipo no processador (WebGPU)',
  modelo: 'Wan-AI/Wan2.1-T2V-1.3B-Diffusers',
  biblioteca: '@huggingface/diffusers@0.0.1-preview.1',
  downloadGb: 6.7,
  plano: { frames: 17, width: 256, height: 448, steps: 12, fps: 8 },
  aviso: 'Experimental: descarrega ~6,7GB (Wi-Fi!), pode aquecer, demorar muito ou fechar por falta de memória. Se falhar, a ponte GPU Kaggle/Colab continua a gerar a cena real.',
  imagem: 'Imagem→vídeo no processador ainda não corre na web: caminho Android NPU (MobileWan/ExecuTorch/LiteRT).',
} as const;

export interface WebGpuCaps {
  secure: boolean; webgpu: boolean; adapter: boolean; maxBufferMb?: number;
  deviceMemoryGb?: number; cores?: number; storageFreeGb?: number; webCodecs: boolean;
  veredito: 'sem-webgpu' | 'sem-espaco' | 'risco-alto' | 'experimental';
  resumo: string;
}

type GpuLike = { requestAdapter: () => Promise<{ limits?: { maxBufferSize?: number } } | null> };

export async function probeWebGpuCaps(): Promise<WebGpuCaps> {
  const nav = typeof navigator !== 'undefined'
    ? navigator as Navigator & { gpu?: GpuLike; deviceMemory?: number; storage?: { estimate: () => Promise<{ quota?: number; usage?: number }> } }
    : undefined;
  let adapter = false; let maxBufferMb: number | undefined;
  if (nav?.gpu) {
    try {
      const a = await nav.gpu.requestAdapter();
      adapter = !!a;
      if (a?.limits?.maxBufferSize) maxBufferMb = Math.round(a.limits.maxBufferSize / 1048576);
    } catch { adapter = false; }
  }
  let storageFreeGb: number | undefined;
  try {
    const est = await nav?.storage?.estimate();
    if (est?.quota) storageFreeGb = Math.round(((est.quota - (est.usage || 0)) / 1073741824) * 10) / 10;
  } catch { /* sem estimativa */ }
  const caps: Omit<WebGpuCaps, 'veredito' | 'resumo'> = {
    secure: typeof window !== 'undefined' && window.isSecureContext,
    webgpu: !!nav?.gpu, adapter, maxBufferMb,
    deviceMemoryGb: nav?.deviceMemory, cores: nav?.hardwareConcurrency,
    storageFreeGb, webCodecs: typeof VideoEncoder !== 'undefined',
  };
  const veredito: WebGpuCaps['veredito'] = !caps.webgpu || !caps.adapter ? 'sem-webgpu'
    : caps.storageFreeGb !== undefined && caps.storageFreeGb < WEBGPU_PROTOTYPE.downloadGb + 1 ? 'sem-espaco'
    : (caps.deviceMemoryGb !== undefined && caps.deviceMemoryGb < 6) ? 'risco-alto' : 'experimental';
  const resumo = veredito === 'sem-webgpu' ? 'Este browser/telemóvel não expõe WebGPU utilizável — protótipo local não corre aqui; usa a ponte GPU ou futuro Android NPU.'
    : veredito === 'sem-espaco' ? `Espaço livre estimado ${caps.storageFreeGb}GB < download ${WEBGPU_PROTOTYPE.downloadGb}GB — não descarregar.`
    : veredito === 'risco-alto' ? `WebGPU existe, mas RAM reportada ${caps.deviceMemoryGb}GB: risco alto de fechar (OOM). Só tentar em Wi-Fi, ligado à corrente.`
    : 'WebGPU disponível: protótipo experimental pode ser tentado (17 frames, 256×448, 12 passos), sem garantia.';
  return { ...caps, veredito, resumo };
}

/** Corre Diffusers.js lazy via CDN (CSP já permite jsdelivr). Só chamar
 *  após confirmação do download. Devolve Blob MP4 ou erro honesto. */
export async function runWebGpuPrototype(prompt: string, onStage?: (s: string) => void): Promise<Blob> {
  if (!prompt.trim()) throw new Error('Escreve a cena primeiro.');
  onStage?.('A carregar Diffusers.js (biblioteca WebGPU)…');
  const url = 'https://cdn.jsdelivr.net/npm/@huggingface/diffusers@0.0.1-preview.1/+esm';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const lib = await import(/* @vite-ignore */ url) as any;
  const WanPipeline = lib.WanPipeline || lib.default?.WanPipeline;
  if (!WanPipeline?.from_pretrained) throw new Error('Diffusers.js preview sem WanPipeline neste browser — protótipo não correu, nada foi fingido.');
  onStage?.(`A descarregar/carregar Wan 2.1 1.3B (~${WEBGPU_PROTOTYPE.downloadGb}GB, fica em cache)…`);
  const pipe = await WanPipeline.from_pretrained(WEBGPU_PROTOTYPE.modelo);
  try { pipe.enable_model_cpu_offload?.(); } catch { /* offload opcional */ }
  const p = WEBGPU_PROTOTYPE.plano;
  onStage?.(`A gerar no processador: ${p.frames} frames ${p.width}×${p.height}, ${p.steps} passos…`);
  const out = await pipe({ prompt: prompt.trim(), num_frames: p.frames, width: p.width, height: p.height, num_inference_steps: p.steps });
  const frames = out?.frames?.[0] ?? out?.frames ?? out;
  onStage?.('A codificar MP4 (WebCodecs)…');
  if (typeof lib.export_to_video === 'function') {
    const blob = await lib.export_to_video(frames, undefined, p.fps);
    if (blob instanceof Blob && blob.size) return blob;
  }
  throw new Error('O modelo correu mas não devolveu MP4 utilizável neste browser — clipe não guardado.');
}

export function validateVideoWebGpuPrototype(): boolean {
  return videoWebGpuVersion.includes('v380')
    && WEBGPU_PROTOTYPE.downloadGb === 6.7 && WEBGPU_PROTOTYPE.plano.frames === 17
    && WEBGPU_PROTOTYPE.aviso.includes('falta de memória')
    && WEBGPU_PROTOTYPE.imagem.includes('NPU');
}
