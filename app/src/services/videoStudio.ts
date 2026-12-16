// v357 aba Vídeos (Joao 2026-12-16: objetivo original chat/imagem/vídeo;
// jogos NÃO removidos nesta versão). Modelos abertos correm fora do
// telemóvel (Kaggle/Colab, GPU grátis com limites) — a app prepara o
// pedido, guarda a fila e os clipes validados, nunca finge geração local.
export const videoStudioVersion = 'videos-design-notebook-v359';

export type VideoModelId = 'ecto-wan' | 'cogvideox-2b' | 'ltx-video';
export interface VideoModel {
  id: VideoModelId; name: string; engine: string;
  maxSeconds: number; resolutions: string[]; fps: number;
  license: string; limits: string; bestFor: string; repo: string;
}
export const VIDEO_MODELS: VideoModel[] = [
  {
    id: 'ecto-wan', name: 'Ecto / Wan', engine: 'Motor Ecto (Apache 2.0) + Wan 2.1/2.2',
    maxSeconds: 5, resolutions: ['480p', '720p'], fps: 16,
    license: 'Ecto e Wan Apache 2.0 (uso livre, comercial incluído)',
    limits: 'Clipe curto (3–5s) por pedido; minutos de espera na GPU grátis; sessão Kaggle/Colab desliga ao fim de horas e a quota semanal acaba.',
    bestFor: 'Qualidade geral e imagem→vídeo com a mesma personagem.',
    repo: 'github.com/SVJSimplify/Ecto-Inference-Engine · Wan-Video/Wan2.2',
  },
  {
    id: 'cogvideox-2b', name: 'CogVideoX-2B', engine: 'CogVideoX 2B (GPU pequena)',
    maxSeconds: 6, resolutions: ['480p', '720p'], fps: 8,
    license: 'Pesos 2B Apache 2.0 (a versão 5B tem licença própria — não usamos)',
    limits: 'Até ~6s a 720×480; corre em GPU pequena (4GB), mas é lento e o movimento é mais simples.',
    bestFor: 'Testes rápidos e leves quando a GPU grátis é fraca.',
    repo: 'github.com/zai-org/CogVideo',
  },
  {
    id: 'ltx-video', name: 'LTX-Video', engine: 'LTX-Video (rápido)',
    maxSeconds: 5, resolutions: ['480p', '720p'], fps: 24,
    license: 'Código Apache 2.0; pesos com licença comunitária (grátis abaixo do limite de receita indicado)',
    limits: 'Clipe curto (até ~5s); rápido a gerar, mas qualidade/consistência variáveis; confirmar licença da versão usada.',
    bestFor: 'Iterar depressa: várias tentativas do mesmo prompt.',
    repo: 'github.com/Lightricks/LTX-Video',
  },
];
export const videoModel = (id: VideoModelId): VideoModel =>
  VIDEO_MODELS.find((m) => m.id === id) || VIDEO_MODELS[0];

export type VideoRequestStatus = 'fila' | 'enviado' | 'pronto' | 'falhou';
export interface VideoRequest {
  id: string; modelId: VideoModelId; prompt: string; negative?: string;
  seconds: number; resolution: string; referenceName?: string;
  status: VideoRequestStatus; createdAt: number; note?: string;
}
export interface VideoClip {
  id: string; title: string; modelId: VideoModelId; prompt: string;
  url: string; seconds: number; createdAt: number;
  feedback?: 'fixe' | 'nao-fixe'; feedbackNote?: string;
}
const REQ_KEY = 'sm_video_requests_v357';
const CLIP_KEY = 'sm_video_clips_v357';
const SEQ_KEY = 'sm_video_sequence_v357';
const load = <T,>(key: string): T[] => {
  try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; }
  catch { return []; }
};
const save = (key: string, v: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; }
};
export const loadVideoRequests = () => load<VideoRequest>(REQ_KEY).slice(0, 60);
export const saveVideoRequests = (r: VideoRequest[]) => save(REQ_KEY, r.slice(0, 60));
export const loadVideoClips = () => load<VideoClip>(CLIP_KEY).slice(0, 80);
export const saveVideoClips = (c: VideoClip[]) => save(CLIP_KEY, c.slice(0, 80));
export const loadVideoSequence = () => load<string>(SEQ_KEY).slice(0, 40);
export const saveVideoSequence = (s: string[]) => save(SEQ_KEY, s.slice(0, 40));

export function clampSeconds(modelId: VideoModelId, seconds: number): number {
  return Math.max(2, Math.min(videoModel(modelId).maxSeconds, Math.round(seconds) || 3));
}
/** Pacote do pedido para correr no Kaggle/Colab (sem chaves, sem dados pessoais). */
export function videoRequestPackage(req: VideoRequest): string {
  const m = videoModel(req.modelId);
  return JSON.stringify({
    tipo: 'space-memory-pedido-video', versao: 359,
    modelo: m.name, motor: m.engine, repo: m.repo, licenca: m.license,
    prompt: req.prompt, negativo: req.negative || '',
    segundos: clampSeconds(req.modelId, req.seconds), resolucao: req.resolution, fps: m.fps,
    imagemReferencia: req.referenceName || null,
    destino: 'Kaggle/Colab (GPU grátis) — gerar fora do telemóvel e devolver o clipe para validar na app',
    limites: m.limits,
  }, null, 2);
}
export const VIDEO_QUEUE_STEPS = [
  '1) Escolhe o modelo e escreve o prompt (imagem de referência opcional, da Galeria).',
  '2) «Adicionar à fila» guarda o pedido; descarrega/copia o pacote do pedido.',
  '3) No Kaggle/Colab (a tua sessão, GPU grátis com limites), corre o modelo aberto com esse pacote — a geração é lá fora, não no telemóvel.',
  '4) Traz o clipe de volta (ficheiro ou link), valida com Fixe/Não fixe e junta clipes em sequência (6×5s ≈ 30s).',
] as const;
export function sequenceTotalSeconds(clips: VideoClip[], sequence: string[]): number {
  const byId = new Map(clips.map((c) => [c.id, c]));
  return sequence.reduce((sum, id) => sum + (byId.get(id)?.seconds || 0), 0);
}

/** v359 estado honesto da ligação: não há ligação automática à conta
 *  Kaggle/Colab do Joao — a app prepara pacote+notebook e ele corre na
 *  sessão dele (login dele). Nunca prometer envio direto. */
export const VIDEO_CONNECTION = {
  automatica: false,
  titulo: 'Ligação Kaggle/Colab: manual e honesta',
  detalhe: 'A app não entra na tua conta nem envia sozinha. Ela prepara o pacote e o notebook prontos; tu abres o Kaggle/Colab com o teu login, corres, e trazes o clipe de volta para validar.',
  kaggle: 'https://www.kaggle.com/code',
  colab: 'https://colab.research.google.com/',
} as const;
export const VIDEO_STATUS_META: Record<VideoRequestStatus,{label:string;hint:string}> = {
  fila:{label:'Na fila',hint:'Pronto a descarregar pacote/notebook'},
  enviado:{label:'Pacote descarregado',hint:'Corre no Kaggle/Colab e traz o clipe'},
  pronto:{label:'Clipe recebido',hint:'Valida com Fixe/Não fixe'},
  falhou:{label:'Falhou',hint:'Tenta outro modelo/seed ou prompt mais simples'},
};
export function videoStats(requests:VideoRequest[],clips:VideoClip[]){
  return { pedidos:requests.length, naFila:requests.filter(r=>r.status==='fila').length,
    clipes:clips.length, fixe:clips.filter(c=>c.feedback==='fixe').length,
    naoFixe:clips.filter(c=>c.feedback==='nao-fixe').length };
}
/** Notebook .ipynb pronto a correr no Kaggle/Colab (GPU grátis).
 *  Sem chaves: o pedido vai embutido; saída clipe.mp4 para trazer à app. */
export function videoRequestNotebook(req:VideoRequest):string{
  const m=videoModel(req.modelId); const secs=clampSeconds(req.modelId,req.seconds);
  const frames=Math.max(17,Math.round(secs*m.fps));
  const code=[
    '# Space Memory — pedido de vídeo (v359)','import json, torch',
    `PEDIDO = json.loads(${JSON.stringify(JSON.stringify({modelo:m.name,prompt:req.prompt,negativo:req.negative||'',segundos:secs,resolucao:req.resolution,fps:m.fps,referencia:req.referenceName||null}))})`,
    'print(PEDIDO)','print("GPU:", torch.cuda.get_device_name(0) if torch.cuda.is_available() else "SEM GPU — ativa GPU grátis nas definições do notebook")',
  ].join('\n');
  const gen = req.modelId==='cogvideox-2b'
    ? ['from diffusers import CogVideoXPipeline','from diffusers.utils import export_to_video',
       'pipe = CogVideoXPipeline.from_pretrained("THUDM/CogVideoX-2b", torch_dtype=torch.float16).to("cuda")',
       `frames = pipe(prompt=PEDIDO["prompt"], num_videos_per_prompt=1, num_inference_steps=50, num_frames=${frames}, guidance_scale=6).frames[0]`,
       `export_to_video(frames, "clipe.mp4", fps=${m.fps})`].join('\n')
    : req.modelId==='ltx-video'
    ? ['from diffusers import LTXPipeline','from diffusers.utils import export_to_video',
       'pipe = LTXPipeline.from_pretrained("Lightricks/LTX-Video", torch_dtype=torch.bfloat16).to("cuda")',
       `frames = pipe(prompt=PEDIDO["prompt"], negative_prompt=PEDIDO["negativo"] or "worst quality, deformed", num_frames=${frames}, num_inference_steps=40).frames[0]`,
       `export_to_video(frames, "clipe.mp4", fps=${m.fps})`].join('\n')
    : ['from diffusers import WanPipeline','from diffusers.utils import export_to_video',
       'pipe = WanPipeline.from_pretrained("Wan-AI/Wan2.1-T2V-1.3B-Diffusers", torch_dtype=torch.float16).to("cuda")',
       `frames = pipe(prompt=PEDIDO["prompt"], negative_prompt=PEDIDO["negativo"] or "blurry, deformed", num_frames=${frames}, num_inference_steps=40).frames[0]`,
       `export_to_video(frames, "clipe.mp4", fps=${m.fps})`].join('\n');
  const cell=(type:string,src:string)=>({cell_type:type,metadata:{},source:src.split('\n').map(l=>l+'\n'),...(type==='code'?{execution_count:null,outputs:[]}:{})});
  return JSON.stringify({cells:[
    cell('markdown',`# ${m.name} — ${req.prompt}\nLicença: ${m.license}\nLimites: ${m.limits}\nCorre as células com GPU grátis ligada. No fim descarrega **clipe.mp4** e traz para a app (Vídeos → Trazer o clipe) para validar Fixe/Não fixe.`),
    cell('code','!pip -q install -U diffusers transformers accelerate imageio imageio-ffmpeg'),
    cell('code',code), cell('code',gen),
    cell('markdown','Pronto: descarrega `clipe.mp4` e valida na app. Se falhar (sem GPU/memória), tenta 480p, menos segundos ou CogVideoX-2B.'),
  ],metadata:{kernelspec:{display_name:'Python 3',language:'python',name:'python3'}},nbformat:4,nbformat_minor:5},null,2);
}
/** Fluxo testado: pedido → pacote → notebook → clipe → Fixe. */
export function validateVideoFlow():boolean{
  const req:VideoRequest={id:'fluxo',modelId:'ecto-wan',prompt:'cão a sorrir na neve',seconds:5,resolution:'720p',status:'fila',createdAt:0};
  const pkg=JSON.parse(videoRequestPackage(req)); const nb=JSON.parse(videoRequestNotebook(req));
  const clip:VideoClip={id:'c1',title:'cão',modelId:req.modelId,prompt:req.prompt,url:'https://exemplo/clipe.mp4',seconds:5,createdAt:0,feedback:'fixe'};
  const st=videoStats([req],[clip]);
  return pkg.prompt===req.prompt && pkg.destino.includes('Kaggle/Colab')
    && nb.nbformat===4 && nb.cells.length===5 && JSON.stringify(nb).includes('clipe.mp4')
    && !/api[_-]?key|sk-/i.test(videoRequestNotebook(req))
    && VIDEO_CONNECTION.automatica===false && st.fixe===1 && st.naFila===1
    && VIDEO_STATUS_META.fila.label.length>2;
}

export function validateVideoStudio(): boolean {
  const req: VideoRequest = { id: 't', modelId: 'cogvideox-2b', prompt: 'gato a correr', seconds: 99, resolution: '480p', status: 'fila', createdAt: 0 };
  const pkg = videoRequestPackage(req);
  return VIDEO_MODELS.length === 3
    && VIDEO_MODELS.every((m) => m.license.length > 10 && m.limits.length > 20 && m.maxSeconds >= 5)
    && clampSeconds('ecto-wan', 99) === 5 && clampSeconds('cogvideox-2b', 99) === 6 && clampSeconds('ltx-video', 1) === 2
    && pkg.includes('Kaggle/Colab') && pkg.includes('Apache') && !/api[_-]?key|sk-/i.test(pkg)
    && VIDEO_QUEUE_STEPS.length === 4
    && validateVideoFlow() && sequenceTotalSeconds([{ id: 'a', title: '', modelId: 'ecto-wan', prompt: '', url: '', seconds: 5, createdAt: 0 }], ['a', 'a']) === 10;
}
