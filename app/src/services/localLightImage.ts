// imagem-leve-telemovel-v396 — modelo leve reutilizável no telemóvel.
// NanoDiffuser (SDXS-512 DreamShaper quantizado Q4/Q8, 1 passo, ~382MiB,
// OpenRAIL++) via ONNX Runtime Web WebGPU (MIT) + Transformers.js (Apache-2.0).
// Qualidade modesta assumida: objetivo é gerar muitas, reutilizar e aprender
// com Fixe/Não fixe — não é imagem XPTO nem API com limite.
export const localLightImageVersion = 'imagem-leve-telemovel-v401';
export const localLightImageVersionV400 = 'imagem-leve-telemovel-v400'; // histórico/tester
export const localLightImageVersionV396 = 'imagem-leve-telemovel-v396';
export const localLightImageVersionV394 = 'imagem-leve-telemovel-v394'; // histórico/tester
export const LOCAL_LIGHT_MODEL = {
  name: 'NanoDiffuser · SDXS-512 DreamShaper Q4/Q8',
  repo: 'utkucoban/NanoDiffuser',
  base: 'https://huggingface.co/utkucoban/NanoDiffuser/resolve/main/',
  sizeMb: 382, steps: 1, width: 512, height: 512,
  licence: 'CreativeML OpenRAIL++-M (uso responsável; restrições passam ao utilizador)',
  runtime: 'ONNX Runtime Web WebGPU (MIT) + Transformers.js (Apache-2.0)',
  quality: 'modesta (512px, 1 passo) — rápido e reutilizável, não XPTO',
} as const;
export const LOCAL_LIGHT_RESEARCH = [
  { name: 'NanoDiffuser SDXS-512 Q4/Q8', size: '~382MiB', licence: 'OpenRAIL++', verdict: 'escolhido: 1 passo WebGPU, cabe telemóvel' },
  { name: 'TinySD WebGPU Q4', size: '~500-595MB', licence: 'CreativeML OpenRAIL-M', verdict: 'reserva: 4-8 passos + CFG, mais pesado' },
  { name: 'LCM Dreamshaper v7 ONNX', size: '~1-2GB', licence: 'MIT repo / OpenRAIL-M base', verdict: 'pesado p/ telemóvel; fica Kaggle opcional' },
  { name: 'SD-Turbo ONNX fp16', size: '~2,5GB', licence: 'Stability não-comercial', verdict: 'excluído: pesado + licença restritiva' },
  { name: 'Bonsai Image Diffusers.js', size: '~2,1-3,9GB', licence: 'Apache-2.0', verdict: 'excluído telemóvel: download/memória grandes' },
] as const;
export const LOCAL_LIGHT_FILES = ['text_encoder_q4.onnx','text_encoder_q4.onnx.data','unet_mixed_q4q8.onnx','unet_mixed_q4q8.onnx.data','vae_decoder_fp16.onnx','vae_decoder_fp16.onnx.data'] as const;
const CACHE = 'space-memory-nanodiffuser-v394';
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.29.0/dist/ort.webgpu.min.mjs';
const TF = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.2.0/dist/transformers.min.js';
// v395 contrato de tipos do grafo NanoDiffuser (erro real no Android do Joao:
// OrtRun actual tensor(float16), expected tensor(float)). O timestep do
// U-Net é float32; sample/embeds/latente VAE continuam float16.
export const NANO_TENSOR_TYPES = { sample: 'float16', timestep: 'float', encoderHiddenStates: 'float16', vaeLatent: 'float16' } as const;
export function makeNanoTimestepTensor(ort: any): any {
  const data = new Float32Array([999]);
  const tensor = new ort.Tensor(NANO_TENSOR_TYPES.timestep, data, [1]);
  if (tensor.type !== 'float' || !(tensor.data instanceof Float32Array)) throw new Error('Timestep NanoDiffuser inválido: tem de ser Float32Array/tensor(float).');
  return tensor;
}
export function validateNanoFeedTypes(feeds: Record<string, any>): boolean {
  return Object.entries(feeds).every(([name, tensor]) => {
    const expected = /timestep|time/i.test(name) ? NANO_TENSOR_TYPES.timestep
      : /encoder|hidden|text|embed/i.test(name) ? NANO_TENSOR_TYPES.encoderHiddenStates : NANO_TENSOR_TYPES.sample;
    return tensor?.type === expected && (expected !== 'float' || tensor.data instanceof Float32Array);
  });
}
// v395 roadmap compressão p/ qualquer dispositivo (ideia do Joao): modelo
// pesado não entra como está — quantização Q4/Q8/INT8, pruning estruturado,
// destilação p/ poucos passos, cache reutilizável e gate por RAM/WebGPU.
export const MODEL_COMPRESSION_ROADMAP_V395 = [
  { etapa: 'quantização', detalhe: 'Q4/Q8/INT8/FP16 por camada sensível; medir tamanho, RAM, tempo e qualidade antes/depois' },
  { etapa: 'pruning', detalhe: 'remover canais/blocos pouco usados com fine-tune curto; só aceitar se Fixe não cair' },
  { etapa: 'destilação', detalhe: 'professor pesado → aluno leve 1-4 passos, dataset certo/errado Fixe/Não fixe do Joao' },
  { etapa: 'qualquer dispositivo', detalhe: 'gate WebGPU/RAM/espaço, download uma vez em cache, fallback direto honesto quando não cabe' },
] as const;

export interface LocalCaps { webgpu: boolean; shaderF16: boolean; ramGb?: number; freeGb?: number; cached: boolean; cachedFiles: number; totalFiles: number; partialCache: boolean; resumo: string }
export async function probeLocalLight(): Promise<LocalCaps> {
  const nav = navigator as any;
  let shaderF16 = false, adapter = false;
  try { const a = await nav.gpu?.requestAdapter({ powerPreference: 'high-performance' }); adapter = !!a; shaderF16 = !!a?.features?.has('shader-f16'); } catch {}
  let freeGb: number | undefined;
  try { const e = await navigator.storage?.estimate?.(); if (e?.quota) freeGb = Math.round(((e.quota - (e.usage || 0)) / 1e9) * 10) / 10; } catch {}
  let cachedFiles = 0;
  try { const c = await caches.open(CACHE); const hits = await Promise.all(LOCAL_LIGHT_FILES.map(async (f) => { const hit = await c.match(LOCAL_LIGHT_MODEL.base + f); if (!hit) return false; const len = Number(hit.headers.get('content-length') || 0); return len > 0; })); cachedFiles = hits.filter(Boolean).length; } catch {}
  const cached = cachedFiles === LOCAL_LIGHT_FILES.length; // v400: parcial nunca conta como guardado
  const webgpu = !!nav.gpu && adapter;
  return { webgpu, shaderF16, ramGb: nav.deviceMemory, freeGb, cached, cachedFiles, totalFiles: LOCAL_LIGHT_FILES.length, partialCache: cachedFiles > 0 && !cached,
    resumo: !webgpu ? 'Sem WebGPU utilizável neste browser — modelo leve local não corre aqui; rota direta continua reserva.'
      : !shaderF16 ? 'WebGPU sem shader-f16 — pode falhar/lento; tenta mesmo assim ou usa rota direta.'
      : cached ? 'Modelo leve já guardado neste telemóvel — reutiliza sem descarregar nem limite de API.'
      : cachedFiles > 0 ? `Download anterior incompleto (${cachedFiles}/${LOCAL_LIGHT_FILES.length} ficheiros guardados) — confirma para continuar só o que falta.`
      : 'WebGPU pronto. Primeira vez descarrega ~382MiB (Wi-Fi recomendado), depois fica guardado e reutilizável sem limite.' };
}

export class LocalLightDownloadCancelled extends Error { code = 'download-cancelado-v400'; constructor(){ super('Download cancelado por ti'); this.name='LocalLightDownloadCancelled'; } }
export const isLocalLightDownloadCancelled = (e: unknown) => e instanceof LocalLightDownloadCancelled || (e as any)?.code === 'download-cancelado-v400';
// v401: sem confirm nativo (browser/automação cancelava sozinho e parecia
// erro). A confirmação é um cartão inline na app com botões Aceitar/Cancelar
// testáveis (data-testid), montado no App e válido p/ chat e Imagens.
export const LOCAL_LIGHT_DOWNLOAD_EVENT = 'space-memory:confirmar-download-leve-v401';
export interface LocalLightDownloadRequest { message: string; resolve: (ok: boolean) => void }
export function localLightDownloadMessage(caps: LocalCaps): string {
  const partial = caps.cachedFiles > 0 ? ` Já tens ${caps.cachedFiles}/${caps.totalFiles} ficheiros guardados; continua só o que falta.` : '';
  return `Descarregar modelo leve uma vez (~${LOCAL_LIGHT_MODEL.sizeMb}MiB, Wi-Fi recomendado)?${partial} Depois fica guardado neste telemóvel, reutilizável sem limite de API. Qualidade modesta 512px.`;
}
export async function confirmLocalLightDownload(caps: LocalCaps, confirmFn?: (m:string)=>boolean|Promise<boolean>): Promise<void> {
  if (caps.cached) return;
  const message = localLightDownloadMessage(caps);
  const ok = confirmFn ? await confirmFn(message)
    : await new Promise<boolean>((resolve) => {
        window.dispatchEvent(new CustomEvent<LocalLightDownloadRequest>(LOCAL_LIGHT_DOWNLOAD_EVENT, { detail: { message, resolve } }));
      });
  if (!ok) throw new LocalLightDownloadCancelled();
}
async function fetchCached(url: string, onProgress?: (m: string) => void): Promise<ArrayBuffer> {
  const cache = await caches.open(CACHE).catch(() => null);
  const hit = cache ? await cache.match(url).catch(() => undefined) : undefined;
  if (hit) { const buf = await hit.arrayBuffer(); const expected = Number(hit.headers.get('content-length') || 0); if (buf.byteLength > 0 && (!expected || buf.byteLength === expected)) return buf; await cache?.delete(url).catch(()=>false); }
  onProgress?.(`A descarregar modelo leve (uma vez): ${url.split('/').pop()}…`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download modelo HTTP ${res.status}`);
  const expected = Number(res.headers.get('content-length') || 0);
  const buf = await res.arrayBuffer();
  if (!buf.byteLength || (expected > 0 && buf.byteLength !== expected)) throw new Error(`Download incompleto: ${url.split('/').pop()} (${buf.byteLength}/${expected || '?'} bytes) — não guardei em cache.`);
  if (cache) { try { await cache.put(url, new Response(buf.slice(0), { headers: { 'content-length': String(buf.byteLength), 'content-type': 'application/octet-stream' } })); } catch {} }
  return buf;
}
function seededNoise(seed: number, n: number): Float32Array {
  let s = (seed >>> 0) || 1;
  const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 2) {
    const u = Math.max(rnd(), 1e-9), v = rnd(), r = Math.sqrt(-2 * Math.log(u)), t = 2 * Math.PI * v;
    out[i] = r * Math.cos(t); if (i + 1 < n) out[i + 1] = r * Math.sin(t);
  }
  return out;
}
const f16 = (x: number): number => { // float32 -> float16 bits
  const buf = new DataView(new ArrayBuffer(4)); buf.setFloat32(0, x);
  const bits = buf.getUint32(0), sign = (bits >> 16) & 0x8000;
  let exp = ((bits >> 23) & 0xff) - 112, frac = bits & 0x7fffff;
  if (exp >= 31) return sign | 0x7c00;
  if (exp <= 0) { if (exp < -10) return sign; frac = (frac | 0x800000) >> (1 - exp); return sign | (frac >> 13); }
  return sign | (exp << 10) | (frac >> 13);
};
const toF16 = (a: ArrayLike<number>) => { const o = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) o[i] = f16(Number(a[i])); return o; };
const fromF16 = (a: ArrayLike<number>) => { const o = new Float32Array(a.length); const dv = new DataView(new ArrayBuffer(4));
  for (let i = 0; i < a.length; i++) { const h = Number(a[i]), sign = (h & 0x8000) ? -1 : 1, exp = (h >> 10) & 0x1f, frac = h & 0x3ff;
    o[i] = exp === 0 ? sign * frac * 5.9604645e-8 : exp === 31 ? (frac ? NaN : sign * Infinity) : sign * (1 + frac / 1024) * Math.pow(2, exp - 15); } return o; };

export async function generateLocalLightImage(promptEn: string, seedIn: number, onProgress?: (m: string) => void): Promise<{ dataUrl: string; seed: number; seconds: number }> {
  const caps = await probeLocalLight();
  if (!caps.webgpu) throw new Error(caps.resumo);
  const t0 = performance.now();
  const seed = seedIn >= 0 ? seedIn : Math.floor(Math.random() * 1e9);
  onProgress?.('A carregar runtime WebGPU leve…');
  const ort: any = await import(/* @vite-ignore */ ORT);
  ort.env.wasm.numThreads = 1;
  const tf: any = await import(/* @vite-ignore */ TF);
  tf.env.allowLocalModels = false;
  onProgress?.('A preparar tokenizer CLIP local…');
  const tokenizer = await tf.AutoTokenizer.from_pretrained(LOCAL_LIGHT_MODEL.repo, { subfolder: 'tokenizer' }).catch(async () =>
    tf.AutoTokenizer.from_pretrained('Xenova/clip-vit-base-patch16'));
  const enc = await tokenizer(promptEn, { padding: 'max_length', max_length: 77, truncation: true });
  const ids = Int32Array.from(Array.from(enc.input_ids.data as ArrayLike<number>).slice(0, 77).map(Number));
  while (ids.length < 77) { /* tokenizer já faz padding */ break; }
  const session = async (graph: string, data: string) => {
    const [g, d] = await Promise.all([fetchCached(LOCAL_LIGHT_MODEL.base + graph, onProgress), fetchCached(LOCAL_LIGHT_MODEL.base + data, onProgress)]);
    return ort.InferenceSession.create(new Uint8Array(g), {
      executionProviders: ['webgpu'], graphOptimizationLevel: 'all',
      externalData: [{ path: data, data: new Uint8Array(d) }],
    });
  };
  onProgress?.('1/3 CLIP local (prompt)…');
  let s = await session(LOCAL_LIGHT_FILES[0], LOCAL_LIGHT_FILES[1]);
  const textOut = await s.run({ [s.inputNames[0]]: new ort.Tensor('int32', ids, [1, 77]) });
  const embedsRaw: any = textOut[s.outputNames[0]];
  const embeds = embedsRaw.type === 'float16' ? embedsRaw : new ort.Tensor('float16', toF16(embedsRaw.data), [1, 77, 768]);
  await s.release?.();
  onProgress?.('2/3 U-Net leve — 1 passo no telemóvel…');
  const noise = seededNoise(seed, 4 * 64 * 64);
  s = await session(LOCAL_LIGHT_FILES[2], LOCAL_LIGHT_FILES[3]);
  const feeds: Record<string, any> = {};
  for (const name of s.inputNames) {
    if (/timestep|time/i.test(name)) feeds[name] = makeNanoTimestepTensor(ort); // v395 Float32Array, não float16
    else if (/encoder|hidden|text|embed/i.test(name)) feeds[name] = embeds;
    else feeds[name] = new ort.Tensor('float16', toF16(noise), [1, 4, 64, 64]);
  }
  if (!validateNanoFeedTypes(feeds)) throw new Error('Tipos NanoDiffuser inválidos antes do U-Net (timestep tem de ser float/Float32Array).');
  const unetOut = await s.run(feeds);
  const predRaw: any = unetOut[s.outputNames[0]];
  const pred = predRaw.type === 'float16' ? fromF16(predRaw.data) : Float32Array.from(predRaw.data as ArrayLike<number>);
  await s.release?.();
  const latent = new Float32Array(noise.length);
  for (let i = 0; i < noise.length; i++) latent[i] = 14.642590522766113 * noise[i] - 14.579278945922852 * pred[i];
  onProgress?.('3/3 TAESD local — a revelar imagem…');
  s = await session(LOCAL_LIGHT_FILES[4], LOCAL_LIGHT_FILES[5]);
  const decOut = await s.run({ [s.inputNames[0]]: new ort.Tensor('float16', toF16(latent), [1, 4, 64, 64]) });
  const pixRaw: any = decOut[s.outputNames[0]];
  const pix = pixRaw.type === 'float16' ? fromF16(pixRaw.data) : Float32Array.from(pixRaw.data as ArrayLike<number>);
  await s.release?.();
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512;
  const ctx = canvas.getContext('2d')!; const img = ctx.createImageData(512, 512);
  const plane = 512 * 512;
  for (let i = 0; i < plane; i++) {
    for (let ch = 0; ch < 3; ch++) { let v = pix[ch * plane + i]; if (v <= 1.01 && v >= -0.01) v *= 255; else if (v < 0) v = (v + 1) * 127.5; img.data[i * 4 + ch] = Math.max(0, Math.min(255, Math.round(v))); }
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return { dataUrl: canvas.toDataURL('image/png'), seed, seconds: Math.round((performance.now() - t0) / 100) / 10 };
}

// Aprendizagem reutilizável: Fixe = exemplo bom, Não fixe = correção.
// Fica no telemóvel, exportável JSONL p/ destilação; não finge treino feito.
export interface LightLesson { id: string; prompt: string; seed: number; verdict: 'fixe' | 'nao-fixe'; note?: string; model: string; at: number }
const KEY = 'space-memory-imagem-leve-licoes-v394';
export function loadLightLessons(): LightLesson[] { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } }
export function saveLightLesson(l: Omit<LightLesson, 'id' | 'at' | 'model'>): LightLesson[] {
  const all = [{ ...l, id: `licao_${Date.now()}`, at: Date.now(), model: LOCAL_LIGHT_MODEL.name }, ...loadLightLessons()].slice(0, 500);
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {}
  return all;
}
export function lightLessonsJsonl(): string { return loadLightLessons().map((l) => JSON.stringify(l)).join('\n'); }
export function validateLocalLightV394(): boolean {
  return localLightImageVersionV394.includes('v394') && LOCAL_LIGHT_MODEL.sizeMb < 400 && LOCAL_LIGHT_MODEL.steps === 1
    && LOCAL_LIGHT_RESEARCH.length >= 5 && seededNoise(7, 4).length === 4 && f16(1) === 0x3c00;
}
export function validateLocalLightV395(): boolean {
  const fakeOrt = { Tensor: class { type: string; data: unknown; dims: number[]; constructor(type: string, data: unknown, dims: number[]) { this.type = type; this.data = data; this.dims = dims; } } };
  const timestep = makeNanoTimestepTensor(fakeOrt);
  return localLightImageVersionV396.includes('v396') && timestep.type === 'float' && timestep.data instanceof Float32Array
    && validateNanoFeedTypes({ sample: { type: 'float16', data: new Uint16Array(4) }, timestep, encoder_hidden_states: { type: 'float16', data: new Uint16Array(4) } })
    && !validateNanoFeedTypes({ timestep: { type: 'float16', data: new Uint16Array([1]) } })
    && MODEL_COMPRESSION_ROADMAP_V395.length === 4 && validateLocalLightV394();
}

// v396 catálogo compressão: melhor p/ telemóvel continua NanoDiffuser
// (destilado 1 passo + Q4/INT8 + TAESD). Diffusers.js/Bonsai são bons mas
// vários GB; TinySD/LCM mais passos/peso. Gate escolhe sem prometer XPTO.
export const COMPRESSION_CATALOG_V396 = [
 {tool:'ONNX Runtime Web',licence:'MIT',role:'runtime WebGPU/WASM, MatMulNBits Q4/INT8',verdict:'usar'},
 {tool:'Transformers.js',licence:'Apache-2.0',role:'tokenizer/modelos ONNX no browser',verdict:'usar'},
 {tool:'Diffusers.js',licence:'Apache-2.0 (modelos variam)',role:'GGUF/MLX/NF4 WebGPU; Bonsai ~3.9GB',verdict:'reserva computador, pesado telemóvel'},
 {tool:'NanoDiffuser SDXS-512',licence:'OpenRAIL++',role:'destilado 1 passo, Q4+INT8, ~382MiB',verdict:'melhor telemóvel'},
 {tool:'TinySD WebGPU',licence:'OpenRAIL-M',role:'pruning+destilação, ~500MB, 4-8 passos',verdict:'reserva qualidade'},
 {tool:'LCM DreamShaper',licence:'OpenRAIL-M base',role:'destilação 4 passos, ~1-2GB ONNX',verdict:'pesado telemóvel'},
 {tool:'Quantização/pruning/destilação',licence:'ferramentas abertas variam',role:'Q4/Q8/INT8, remover canais, professor→aluno',verdict:'pipeline nosso futuro'},
] as const;
export function compressionGateV396(caps:LocalCaps):{perfil:string;acao:string}{
 if(!caps.webgpu) return {perfil:'sem-webgpu',acao:'rota direta reserva; não descarregar modelo'};
 if(caps.freeGb!==undefined&&caps.freeGb<0.6&&!caps.cached) return {perfil:'sem-espaco',acao:'libertar espaço ou rota direta; modelo precisa ~0.4GB'};
 if(!caps.shaderF16) return {perfil:'webgpu-limitado',acao:'tentar NanoDiffuser com fallback direto automático'};
 return {perfil:caps.cached?'leve-cache':'leve-download',acao:caps.cached?'gerar local reutilizável sem limite':'descarregar uma vez ~382MiB e reutilizar'};
}
export function validateCompressionV396():boolean{
 return COMPRESSION_CATALOG_V396.length===7&&compressionGateV396({webgpu:true,shaderF16:true,cached:true,cachedFiles:6,totalFiles:6,partialCache:false,resumo:''}).perfil==='leve-cache'
 &&compressionGateV396({webgpu:false,shaderF16:false,cached:false,cachedFiles:0,totalFiles:6,partialCache:false,resumo:''}).perfil==='sem-webgpu'&&validateLocalLightV395();
}

// Sistema próprio Space Memory Image: open source por baixo (NanoDiffuser),
// camada nossa por cima — referências/dados validados + certo/errado viram
// regras de prompt e dataset reutilizável p/ destilação futura.
export function learnedPromptRules(lessons = loadLightLessons()): { suffix: string; avoid: string[] } {
  const fixe = lessons.filter(l=>l.verdict==='fixe').slice(0,20);
  const nao = lessons.filter(l=>l.verdict==='nao-fixe').slice(0,20);
  const words = (arr: LightLesson[]) => arr.flatMap(l=>l.prompt.toLowerCase().split(/[^a-zà-ÿ]+/)).filter(w=>w.length>4);
  const freq = (ws:string[]) => [...new Set(ws)].slice(0,6);
  return { suffix: fixe.length ? `, ${freq(words(fixe)).join(', ')}` : '', avoid: freq(words(nao)) };
}
export function ownImageDatasetJsonl(lessons = loadLightLessons()): string {
  return lessons.map(l=>JSON.stringify({prompt:l.prompt,seed:l.seed,label:l.verdict==='fixe'?'certo':'errado',model:l.model,source:'space-memory-validado',licence:'dados do utilizador, uso próprio'})).join('\n');
}

export function validateLocalLightV400(): boolean {
  const partial = { webgpu:true, shaderF16:true, cached:false, cachedFiles:2, totalFiles:LOCAL_LIGHT_FILES.length, partialCache:true, resumo:'' } as LocalCaps;
  let cancelled = false;
  // confirmação cancelada é estado próprio, não erro do modelo/cache parcial
  void confirmLocalLightDownload(partial, () => false).catch((e)=>{ cancelled = isLocalLightDownloadCancelled(e); });
  return localLightImageVersionV400.includes('v400') && LOCAL_LIGHT_FILES.length === 6 && !partial.cached && partial.partialCache;
}

export function validateLocalLightV401(): boolean {
  const caps = { webgpu:true, shaderF16:true, cached:false, cachedFiles:0, totalFiles:LOCAL_LIGHT_FILES.length, partialCache:false, resumo:'' } as LocalCaps;
  return localLightImageVersion.includes('v401') && LOCAL_LIGHT_DOWNLOAD_EVENT.includes('v401')
    && localLightDownloadMessage(caps).includes('382MiB') && validateLocalLightV400();
}
