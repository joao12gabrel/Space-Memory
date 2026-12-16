// v357 aba Vídeos (Joao 2026-12-16: objetivo original chat/imagem/vídeo;
// jogos NÃO removidos nesta versão). Modelos abertos correm fora do
// telemóvel (Kaggle/Colab, GPU grátis com limites) — a app prepara o
// pedido, guarda a fila e os clipes validados, nunca finge geração local.
export const videoStudioVersion = 'aba-videos-modelos-abertos-v357';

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
    tipo: 'space-memory-pedido-video', versao: 357,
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
export function validateVideoStudio(): boolean {
  const req: VideoRequest = { id: 't', modelId: 'cogvideox-2b', prompt: 'gato a correr', seconds: 99, resolution: '480p', status: 'fila', createdAt: 0 };
  const pkg = videoRequestPackage(req);
  return VIDEO_MODELS.length === 3
    && VIDEO_MODELS.every((m) => m.license.length > 10 && m.limits.length > 20 && m.maxSeconds >= 5)
    && clampSeconds('ecto-wan', 99) === 5 && clampSeconds('cogvideox-2b', 99) === 6 && clampSeconds('ltx-video', 1) === 2
    && pkg.includes('Kaggle/Colab') && pkg.includes('Apache') && !/api[_-]?key|sk-/i.test(pkg)
    && VIDEO_QUEUE_STEPS.length === 4
    && sequenceTotalSeconds([{ id: 'a', title: '', modelId: 'ecto-wan', prompt: '', url: '', seconds: 5, createdAt: 0 }], ['a', 'a']) === 10;
}
