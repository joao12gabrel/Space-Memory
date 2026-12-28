// v357 aba Vídeos (Joao 2026-12-16: objetivo original chat/imagem/vídeo;
// jogos NÃO removidos nesta versão). Modelos abertos correm fora do
// telemóvel (Kaggle/Colab, GPU grátis com limites) — a app prepara o
// pedido, guarda a fila e os clipes validados, nunca finge geração local.
import { receiverTokenPythonLines, receiverTokenCell } from './receiverToken';
export const videoStudioVersion = 'token-uma-vez-lote-v389 videos-estudio-texto-imagem-v362 videos-estudio-composer-v367 videos-fila-honesta-v368 videos-melhorar-prompt-v369 videos-fluxo-corrigido-v371 video-recetor-automatico-v372 space-memory-video-v374 space-memory-video-modulo-v375 video-mobile-presets-v376 video-on-device-leve-v377 video-geracao-real-v378 video-on-device-roadmap-v379 video-webgpu-prototipo-v380 videos-estudio-limpo-v381 aprendizagem-destilacao-v381 placa-fraca-v381';

/** v374 Space Memory Video — o nosso gerador (Joao 2026-12-17 01:15):
 *  a nossa AI prepara/melhor prompt e variantes, modelo aberto gera na
 *  GPU Kaggle/Colab, recetor Render devolve, Biblioteca/player mostra e
 *  Fixe/Não fixe ensina. Honesto: não é modelo próprio treinado nem
 *  geração instantânea no telemóvel. */
export const SPACE_MEMORY_VIDEO = {
  nome: 'Space Memory Video',
  titulo: '🎬 Space Memory Video — o nosso gerador',
  promessa: 'A nossa AI melhora a ideia, o modelo aberto gera na GPU grátis, o clipe volta sozinho à Biblioteca e o teu Fixe ensina a próxima.',
  honesto: 'Não é um modelo próprio já treinado nem gera instantâneo no telemóvel: gerar demora minutos no Kaggle/Colab, dentro da quota grátis.',
  pipeline: [
    { id:'ideia', label:'💡 Ideia', detalhe:'Texto ou foto tua' },
    { id:'nossa-ai', label:'🧠 Nossa AI', detalhe:'Melhora prompt + variantes' },
    { id:'gpu', label:'⚙️ GPU aberta', detalhe:'Wan/CogVideoX/LTX no Kaggle/Colab' },
    { id:'recetor', label:'📥 Recetor', detalhe:'Render devolve o clipe' },
    { id:'player', label:'▶️ Biblioteca', detalhe:'Player, sequência e Fixe/Não fixe' },
  ],
} as const;
/** v375 módulo próprio space-memory-video/ (README/licença/arquitetura/
 *  datasets 602 vídeo + 240 imagem); integração na app mantida. */
export const SPACE_MEMORY_VIDEO_MODULE = { pasta:'space-memory-video/', datasets:{ video:602, imagem:240 }, kaggle:'training/space-memory-video-v375/' } as const;
export function validateSpaceMemoryVideoModule(): boolean {
  return SPACE_MEMORY_VIDEO_MODULE.pasta==='space-memory-video/' && SPACE_MEMORY_VIDEO_MODULE.datasets.video===602 && SPACE_MEMORY_VIDEO_MODULE.datasets.imagem===240;
}
export function validateSpaceMemoryVideo(): boolean {
  const req: VideoRequest = { id:'smv', modelId:'cogvideox-2b', mode:'texto', prompt:'gato a dançar', seconds:6, resolution:'480p', status:'fila', createdAt:0 };
  const pkg = JSON.parse(videoRequestPackage(req));
  const nb = videoRequestNotebook(req, 'https://space-memory-api.onrender.com');
  return SPACE_MEMORY_VIDEO.pipeline.length === 5
    && SPACE_MEMORY_VIDEO.honesto.includes('Não é um modelo próprio')
    && pkg.gerador === 'Space Memory Video' && pkg.pipeline.length === 5
    && nb.includes('Space Memory Video') && nb.includes('o nosso gerador')
    && nb.includes('/video/inbox?') && !/api[_-]?key|sk-/i.test(nb);
}

export type VideoModelId = 'ecto-wan' | 'cogvideox-2b' | 'ltx-video' | 'agnes'; // agnes-video-nuvem-v475
export interface VideoModel {
  id: VideoModelId; name: string; engine: string;
  maxSeconds: number; resolutions: string[]; fps: number;
  license: string; limits: string; bestFor: string; repo: string; imageToVideo: boolean;
}
export const VIDEO_MODELS: VideoModel[] = [
  {
    id: 'ecto-wan', name: 'Ecto / Wan', engine: 'Motor Ecto (Apache 2.0) + Wan 2.1/2.2',
    maxSeconds: 15, resolutions: ['480p', '720p'], fps: 16, // duracao-gpu-forte-v477 arquitetura até 15s
    license: 'Ecto e Wan Apache 2.0 (uso livre, comercial incluído)',
    limits: 'Curto de propósito (2–5s): o Wan é o mais pesado na GPU grátis e clipes longos estouram memória/tempo. Para mais segundos usa LTX, CogVideoX ou Agnes.', // duracao-maior-v477
    bestFor: 'Qualidade geral e imagem→vídeo com a mesma personagem.',
    repo: 'github.com/SVJSimplify/Ecto-Inference-Engine · Wan-Video/Wan2.2', imageToVideo: true,
  },
  {
    id: 'cogvideox-2b', name: 'CogVideoX-2B', engine: 'CogVideoX 2B (GPU pequena)',
    maxSeconds: 15, resolutions: ['480p', '720p'], fps: 8, // duracao-gpu-forte-v477
    license: 'Pesos 2B Apache 2.0 (a versão 5B tem licença própria — não usamos)',
    limits: 'Até ~10s (8fps, mais frames = mais minutos de GPU); nativo 720×480, corre em GPU pequena, movimento mais simples.', // duracao-maior-v477
    bestFor: 'Testes rápidos e leves de texto→vídeo quando a GPU grátis é fraca (2B não faz imagem→vídeo).',
    repo: 'github.com/zai-org/CogVideo', imageToVideo: false,
  },
  {
    id: 'ltx-video', name: 'LTX-Video', engine: 'LTX-Video (rápido)',
    maxSeconds: 15, resolutions: ['480p', '720p'], fps: 24, // duracao-gpu-forte-v477
    license: 'Código Apache 2.0; pesos com licença comunitária (grátis abaixo do limite de receita indicado)',
    limits: 'Até ~10s a 24fps (240 frames — demora mais na GPU grátis); 5s é o rápido provado. Qualidade/consistência variáveis.', // duracao-maior-v477
    bestFor: 'Iterar depressa: várias tentativas do mesmo prompt.',
    repo: 'github.com/Lightricks/LTX-Video', imageToVideo: true,
  },
  {
    id: 'agnes', name: 'Agnes (nuvem, grátis)', engine: 'Agnes AI agnes-video-2.5-flash (nuvem, chave gratuita tua)',
    maxSeconds: 12, resolutions: ['720P'], fps: 24,
    license: 'Serviço Agnes AI com termos próprios; modelo Flash grátis em promoção (preço pode mudar). App de referência MIT.',
    limits: 'Texto→vídeo 4–12s a 720P com a tua chave gratuita nas Definições. Fila gratuita pode encher (retry ~15 min). 9:16 tem defeito de rotação conhecido — 3:4 é o vertical seguro. Primeiro frame @mia é fase 3.',
    bestFor: 'Vídeo rápido sem Kaggle nem quota GPU: gera na nuvem e volta sozinho à Biblioteca.',
    repo: 'github.com/lcy362/agnes-video-generator', imageToVideo: false,
  },
];
export const videoModel = (id: VideoModelId): VideoModel =>
  VIDEO_MODELS.find((m) => m.id === id) || VIDEO_MODELS[0];

/** formato-todos-modelos-v477: perspetiva do vídeo igual em TODOS os
 *  modelos (Joao: Agnes tinha 16:9, LTX/Wan/CogVideoX não tinham).
 *  9:16 primeiro — é o formato dele. Tamanho real honesto por modelo:
 *  cada motor tem limites (CogVideoX-2B nativo 720×480; LTX múltiplos
 *  de 32; Wan 480×832 vertical provado; Agnes 720P). */
export const VIDEO_ASPECTS = ['9:16', '3:4', '1:1', '16:9'] as const;
export type VideoAspect = typeof VIDEO_ASPECTS[number];
export const VIDEO_DEFAULT_ASPECT: VideoAspect = '9:16';
export const normalizeVideoAspect = (v: unknown): VideoAspect =>
  (VIDEO_ASPECTS as readonly string[]).includes(String(v)) ? v as VideoAspect : VIDEO_DEFAULT_ASPECT;
export function videoDimensions(modelId: VideoModelId, resolution: string, aspect?: VideoAspect): { width: number; height: number; label: string } {
  const a = normalizeVideoAspect(aspect);
  const table: Record<string, Record<VideoAspect, [number, number]>> = {
    agnes: { '9:16': [720, 1280], '3:4': [720, 960], '1:1': [720, 720], '16:9': [1280, 720] },
    'cogvideox-2b': { '9:16': [272, 480], '3:4': [368, 480], '1:1': [480, 480], '16:9': [720, 480] },
    'ltx-video-720p': { '9:16': [704, 1248], '3:4': [704, 960], '1:1': [704, 704], '16:9': [1248, 704] },
    'ecto-wan-720p': { '9:16': [720, 1280], '3:4': [720, 960], '1:1': [720, 720], '16:9': [1280, 720] },
    kaggle480: { '9:16': [480, 832], '3:4': [480, 640], '1:1': [480, 480], '16:9': [832, 480] },
  };
  const key = modelId === 'agnes' ? 'agnes'
    : modelId === 'cogvideox-2b' ? 'cogvideox-2b'
    : resolution === '720p' ? `${modelId}-720p` : 'kaggle480';
  const [width, height] = table[key][a];
  return { width, height, label: `${width}×${height}` };
}
/** duracao-maior-v477: durações honestas por modelo (Joao pediu >5s).
 *  Agnes até 12s (limite dela); LTX/CogVideoX até 10s com mais frames
 *  e mais tempo de GPU; Wan fica curto 2–5s (pesado na GPU grátis).
 *  Nunca 15s onde o modelo/GPU não aguenta. */
export const VIDEO_DURATIONS: Record<VideoModelId, number[]> = {
  agnes: [4, 5, 6, 8, 10, 12],
  'ltx-video': [4, 5, 6, 8, 10, 15],
  'cogvideox-2b': [4, 5, 6, 8, 10, 15],
  'ecto-wan': [2, 4, 5, 8, 10, 15],
};
/** Limite honesto HOJE na GPU grátis; acima disto a UI marca
 *  «precisa GPU forte» (preparado para a GPU alugada futura) e não
 *  finge que gera agora. Agnes 12s já é real na nuvem. */
export const VIDEO_FREE_MAX_SECONDS: Record<VideoModelId, number> = {
  agnes: 12, 'ltx-video': 10, 'cogvideox-2b': 10, 'ecto-wan': 5,
};
export const videoNeedsStrongGpu = (modelId: VideoModelId, seconds: number): boolean =>
  seconds > VIDEO_FREE_MAX_SECONDS[modelId];
export function validateVideoDurationsV477(): boolean {
  return VIDEO_DURATIONS.agnes.at(-1) === 12
    && VIDEO_DURATIONS['ltx-video'].includes(15) && VIDEO_DURATIONS['cogvideox-2b'].includes(15)
    && VIDEO_DURATIONS['ecto-wan'].at(-1) === 15
    && clampSeconds('ltx-video', 99) === 15 && clampSeconds('agnes', 99) === 12
    && videoNeedsStrongGpu('ltx-video', 15) && !videoNeedsStrongGpu('ltx-video', 10)
    && videoNeedsStrongGpu('ecto-wan', 8) && !videoNeedsStrongGpu('ecto-wan', 5)
    && !videoNeedsStrongGpu('agnes', 12);
}
export function validateExtendVideoV477(): boolean {
  const req: VideoRequest = { id: 'e2', modelId: 'ltx-video', mode: 'imagem', prompt: 'continua a dançar',
    seconds: 5, resolution: '480p', aspect: '9:16', status: 'fila', createdAt: 0,
    extendsClipId: 'clip_cena1', sceneNumber: 2, extendFromTitle: 'Dança cena 1' };
  const pkg = JSON.parse(videoRequestPackage(req));
  return pkg.extensao?.deClipe === 'clip_cena1' && pkg.extensao?.cena === 2
    && String(pkg.extensao?.uso).includes('sem regenerar')
    && videoRequestNotebook(req).includes('extensao');
}
export function validateVideoAspectV477(): boolean {
  const reqs = (['agnes', 'ltx-video', 'ecto-wan', 'cogvideox-2b'] as VideoModelId[]).map((modelId) => {
    const req: VideoRequest = { id: 'f', modelId, mode: 'texto', prompt: 'gato', seconds: 5,
      resolution: modelId === 'agnes' ? '720P' : '480p', aspect: '9:16', status: 'fila', createdAt: 0 };
    return { req, pkg: JSON.parse(videoRequestPackage(req)), nb: videoRequestNotebook(req) };
  });
  return VIDEO_ASPECTS[0] === '9:16' && VIDEO_ASPECTS.length === 4
    && videoDimensions('ltx-video', '480p', '9:16').label === '480×832'
    && videoDimensions('ecto-wan', '480p', '1:1').label === '480×480'
    && videoDimensions('cogvideox-2b', '720p', '16:9').label === '720×480'
    && videoDimensions('agnes', '720P', '9:16').label === '720×1280'
    && reqs.every(({ pkg, nb }) => pkg.formato === '9:16' && pkg.largura > 0 && pkg.altura > pkg.largura
      && nb.includes('formato') && nb.includes('height=') && nb.includes('width='))
    && normalizeVideoDraft({ aspect: 'lixo' as VideoAspect }).aspect === '9:16';
}

/** v376 concorrência mobile (pesquisa 2026-12-17, space-memory-video/
 *  CONCORRENCIA.md): concorrentes cobram créditos/marca de água/filas
 *  longas e open-source exige GPU forte/desktop. Vantagem nossa:
 *  telemóvel simples, sem créditos nem marca de água, presets leves de
 *  1 toque com estimativa honesta de tempo/quota — sem fingir instantâneo. */
export type VideoPresetId = 'rapido' | 'equilibrado' | 'qualidade';
export interface VideoPreset { id: VideoPresetId; label: string; hint: string;
  modelId: VideoModelId; seconds: number; resolution: string; steps: number; estimativa: string }
export const VIDEO_PRESETS: VideoPreset[] = [
  { id:'rapido', label:'⚡ Rápido', hint:'Testar ideia depressa, leve na quota',
    modelId:'ltx-video', seconds:3, resolution:'480p', steps:25, estimativa:'~2–6 min na GPU grátis' },
  { id:'equilibrado', label:'🎬 Equilibrado', hint:'Bom para a maioria dos clipes',
    modelId:'ecto-wan', seconds:5, resolution:'480p', steps:40, estimativa:'~5–15 min na GPU grátis' },
  { id:'qualidade', label:'💎 Qualidade', hint:'Mais detalhe, mais espera/quota',
    modelId:'ecto-wan', seconds:5, resolution:'720p', steps:50, estimativa:'~10–25 min na GPU grátis' },
];
export const videoPreset = (id?: string): VideoPreset =>
  VIDEO_PRESETS.find((x) => x.id === id) || VIDEO_PRESETS[1];
export const VIDEO_MOBILE_ADVANTAGE = 'Só telemóvel, sem créditos nem marca de água: escreve ou anexa foto, 1 toque no preset, gera na GPU grátis e volta sozinho à Biblioteca. Demora minutos — não é instantâneo.';
export function validateVideoMobilePresets(): boolean {
  const req: VideoRequest = { id:'p1', modelId:'ltx-video', mode:'texto', prompt:'gato', seconds:3,
    resolution:'480p', preset:'rapido', status:'fila', createdAt:0 };
  const pkg = JSON.parse(videoRequestPackage(req));
  const nb = videoRequestNotebook(req);
  return VIDEO_PRESETS.length === 3
    && VIDEO_PRESETS.every((x) => x.steps >= 20 && x.estimativa.includes('min'))
    && videoPreset('rapido').steps < videoPreset('qualidade').steps
    && pkg.preset === 'rapido' && pkg.passos === 25 && String(pkg.estimativa).includes('min')
    && nb.includes('num_inference_steps=25') && !nb.includes('num_inference_steps=${steps}')
    && VIDEO_MOBILE_ADVANTAGE.includes('sem créditos') && VIDEO_MOBILE_ADVANTAGE.includes('não é instantâneo');
}

/** v378 correcção Joao 2026-12-17 02:00: zoom/parallax sobre foto foi
 *  rejeitado — NÃO é geração e sai da frente. Caminho único: geração
 *  real híbrida ideia -> nossa AI -> GPU aberta Kaggle/Colab -> recetor
 *  -> Biblioteca. Cena nova (ex. gato a andar na rua) não nasce só do
 *  CPU do telemóvel hoje; o telemóvel comanda, a GPU cria a cena. */
export const VIDEO_REAL_GENERATION = {
  titulo: '🎬 Gerar vídeo real — cena nova',
  exemplo: 'Um gato a andar na rua, câmara a segui-lo de lado, luz de fim de tarde',
  cta: '▶ Criar vídeo real',
  honesto: 'Isto cria uma cena nova com IA (não é zoom numa foto). A cena nasce na GPU aberta Kaggle/Colab e volta sozinha à Biblioteca pelo recetor; só com o CPU do telemóvel ainda não dá para inventar a cena.',
  estados: ['1 Ideia escrita', '2 Nossa AI prepara', '3 GPU aberta gera a cena', '4 Recetor devolve', '5 Biblioteca: valida Fixe/Não fixe'],
} as const;
export function validateVideoRealGeneration(): boolean {
  const req: VideoRequest = { id:'gato', modelId:'ecto-wan', mode:'texto', prompt:VIDEO_REAL_GENERATION.exemplo, seconds:5, resolution:'480p', preset:'equilibrado', status:'fila', createdAt:0 };
  const pkg = JSON.parse(videoRequestPackage(req));
  return VIDEO_REAL_GENERATION.exemplo.includes('gato a andar na rua')
    && VIDEO_REAL_GENERATION.honesto.includes('não é zoom')
    && VIDEO_REAL_GENERATION.estados.length === 5
    && pkg.prompt === VIDEO_REAL_GENERATION.exemplo && pkg.versao === 381;
}

/** v379 direcção Joao 02:01: quebrar o impossível — texto/imagem->vídeo
 *  gerados pelo processador do telemóvel. Pesquisa 2026-12-17 (fontes em
 *  space-memory-video/ON-DEVICE.md): Diffusers.js (Apache-2.0) corre
 *  Wan 2.1 1.3B no browser via WebGPU (6,7GB — grande demais p/ telemóvel
 *  comum hoje); MobileWan (BSD-3-Clause-Clear, checkpoint HF) destila
 *  Wan2.2-5B p/ NPU Snapdragon (480x832, 81 frames, 3 passos DMD);
 *  Neodragon/SnapGen-V provam NPU mas sem pesos web abertos. Caminho:
 *  protótipo WebGPU baixa resolução/frames + quantização GGUF, depois
 *  Android NPU (ExecuTorch/LiteRT). Até lá, híbrido GPU é a ponte.
 *  Zoom continua rejeitado e fora da UI. */
export const VIDEO_ON_DEVICE_ROADMAP = {
  objetivo: '🎯 Objetivo: gerar no processador do telemóvel (texto e imagem → vídeo)',
  hoje: 'Hoje: híbrido GPU Kaggle/Colab gera a cena real; telemóvel comanda e valida. On-device real ainda exige modelo minúsculo destilado/quantizado — não fingimos com zoom.',
  passos: [
    '1 Protótipo WebGPU: Diffusers.js + Wan 2.1 1.3B GGUF, 17–33 frames, 256–480p, poucos passos (CausVid), só com WebGPU e aviso de download/memória',
    '2 Medir no Android real: RAM, tempo/frame, calor; se OOM, baixar resolução/frames ou parar honestamente',
    '3 Android NPU: MobileWan/ExecuTorch/LiteRT quantizado (W8A16/INT8), imagem→vídeo com foto de partida',
    '4 Nossa camada: prompt/variantes/Fixe ensinam; modelo aberto faz a cena; Biblioteca guarda',
  ],
  fontes: ['huggingface/diffusers.js (Apache-2.0)', 'Qualcomm-AI-research/MobileWan (BSD-3-Clause-Clear)', 'Neodragon/SnapGen-V (investigação NPU)'],
} as const;
export function validateVideoOnDeviceRoadmap(): boolean {
  return VIDEO_ON_DEVICE_ROADMAP.passos.length === 4
    && VIDEO_ON_DEVICE_ROADMAP.hoje.includes('não fingimos com zoom')
    && VIDEO_ON_DEVICE_ROADMAP.fontes.some((f) => f.includes('Diffusers.js') || f.includes('diffusers.js'))
    && VIDEO_ON_DEVICE_ROADMAP.passos[0].includes('WebGPU');
}

export type VideoRequestStatus = 'fila' | 'enviado' | 'pronto' | 'falhou';
/** v362 modos claros do estúdio (Joao: texto→vídeo ou imagem→vídeo). */
export type VideoMode = 'texto' | 'imagem' | 'frames'; // videos-flow-frame-frame-v475
export const VIDEO_MODES: { id: VideoMode; label: string; hint: string }[] = [
  { id: 'texto', label: '✍️ Texto → Vídeo', hint: 'Descreve a cena; o modelo inventa tudo a partir do texto.' },
  { id: 'imagem', label: '🖼️ Imagem → Vídeo', hint: 'A tua foto/Galeria ganha movimento; a pessoa e o lugar vêm da imagem.' },
  { id: 'frames', label: '🎞️ Frame → Frame', hint: 'Imagem inicial + imagem final: o modelo cria o movimento entre as duas.' },
];
export const videoModeOf = (r: { mode?: VideoMode; referenceName?: string; referenceThumb?: string }): VideoMode =>
  r.mode || (r.referenceName || r.referenceThumb ? 'imagem' : 'texto');
/** Image-to-video exige foto e modelo que o suporte (CogVideoX-2B é só texto). */
export function validateVideoMode(mode: VideoMode, modelId: VideoModelId, hasReference: boolean, hasLastFrame = false): string | null {
  if (mode === 'imagem' && !hasReference) return 'Imagem → Vídeo precisa de uma foto: escolhe da Galeria ou carrega a tua.';
  if (mode === 'imagem' && !videoModel(modelId).imageToVideo)
    return `${videoModel(modelId).name} é só texto→vídeo. Para imagem→vídeo escolhe Ecto/Wan ou LTX-Video.`;
  // videos-flow-frame-frame-v475
  if (mode === 'frames' && !hasReference) return 'Frame → Frame precisa da imagem inicial: escolhe da Biblioteca ou importa.';
  if (mode === 'frames' && !hasLastFrame) return 'Frame → Frame precisa da imagem final: escolhe da Biblioteca ou importa.';
  if (mode === 'frames' && modelId === 'cogvideox-2b')
    return 'CogVideoX-2B é só texto→vídeo. Para Frame → Frame escolhe Agnes, Wan ou LTX.';
  return null;
}
/** Frame inicial/final registado no pedido/clipe (miniatura leve). */
export interface VideoFrameRef { name: string; thumb?: string; handle?: string }
export interface VideoCharacterRef { handle: string; name: string; roles: string[] } // biblioteca-personagens-fotos-v475 origem
export interface VideoRequest {
  id: string; modelId: VideoModelId; prompt: string; negative?: string; mode?: VideoMode;
  seconds: number; resolution: string; aspect?: VideoAspect; referenceName?: string; // formato-todos-modelos-v477
  // v360: foto da referência na fila — id da Galeria + miniatura leve
  // (nunca a imagem inteira, para não carregar a memória do telemóvel).
  referenceId?: string; referenceThumb?: string;
  status: VideoRequestStatus; createdAt: number; statusAt?: number; note?: string; preset?: VideoPresetId; // v400 idade real do estado
  characterRefs?: VideoCharacterRef[]; // biblioteca-personagens-fotos-v475
  frameStart?: VideoFrameRef; frameEnd?: VideoFrameRef; // videos-flow-frame-frame-v475
  referenceVideo?: { name: string; handle?: string }; // videos-flow-video-referencia-v475 vídeo de referência (estilo/movimento)
  extendsClipId?: string; sceneNumber?: number; extendFromTitle?: string; // estender-video-v477 Auto Extend
}
export interface VideoClip {
  id: string; title: string; modelId: VideoModelId; prompt: string; mode?: VideoMode;
  url: string; seconds: number; createdAt: number; aspect?: VideoAspect; // formato-todos-modelos-v477
  feedback?: 'fixe' | 'nao-fixe'; feedbackNote?: string;
  // v360: referência que gerou o clipe + tamanho local (0 = só link).
  referenceId?: string; referenceName?: string; referenceThumb?: string;
  sizeBytes?: number;
  // v372 id na caixa do servidor (dedupe da importação automática).
  inboxId?: string; requestId?: string; // v400 liga clipe ao pedido
  preset?: VideoPresetId; // v381 lição de destilação guarda preset usado
  characterRefs?: VideoCharacterRef[]; // biblioteca-personagens-fotos-v475
  frameStart?: VideoFrameRef; frameEnd?: VideoFrameRef; // videos-flow-frame-frame-v475
  referenceVideo?: { name: string; handle?: string }; // videos-flow-video-referencia-v475 vídeo de referência (estilo/movimento)
  extendsClipId?: string; sceneNumber?: number; extendFromTitle?: string; // estender-video-v477 cadeia cena 1 → cena 2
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
export const loadVideoRequests = () => load<VideoRequest>(REQ_KEY).slice(0, 60).map((r:any)=>({ ...r, status:['fila','enviado','pronto','falhou'].includes(r?.status)?r.status:'fila', createdAt:Number(r?.createdAt)||Date.now(), statusAt:Number(r?.statusAt)||Number(r?.createdAt)||Date.now() })); // v400 pedidos antigos normalizados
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
    tipo: 'space-memory-pedido-video', gerador: SPACE_MEMORY_VIDEO.nome, versao: 381, pipeline: SPACE_MEMORY_VIDEO.pipeline.map((x) => x.label), modo: videoModeOf(req) === 'frames' ? 'frame-para-frame' : videoModeOf(req) === 'imagem' ? 'imagem-para-video' : 'texto-para-video',
    frameInicial: req.frameStart ? { nome: req.frameStart.name, personagem: req.frameStart.handle || null } : null, // videos-flow-frame-frame-v475
    frameFinal: req.frameEnd ? { nome: req.frameEnd.name, personagem: req.frameEnd.handle || null } : null,
    extensao: req.extendsClipId ? { deClipe: req.extendsClipId, deTitulo: req.extendFromTitle || null, cena: req.sceneNumber || 2, uso: 'último frame do clipe anterior como frame inicial; gerar só a cena nova, sem regenerar a anterior' } : null, // estender-video-v477
    videoReferencia: req.referenceVideo ? { nome: req.referenceVideo.name, handle: req.referenceVideo.handle || null, uso: 'copiar estilo/movimento desta referência' } : null, // videos-flow-video-referencia-v475
    modelo: m.name, motor: m.engine, repo: m.repo, licenca: m.license,
    prompt: req.prompt, negativo: req.negative || '', personagens: req.characterRefs || [], // biblioteca-personagens-fotos-v475 origem (sem fotos no pacote)
    segundos: clampSeconds(req.modelId, req.seconds), resolucao: req.resolution, formato: normalizeVideoAspect(req.aspect), largura: videoDimensions(req.modelId, req.resolution, req.aspect).width, altura: videoDimensions(req.modelId, req.resolution, req.aspect).height, tamanhoReal: videoDimensions(req.modelId, req.resolution, req.aspect).label, precisaGpuForte: videoNeedsStrongGpu(req.modelId, clampSeconds(req.modelId, req.seconds)), fps: m.fps, // formato-todos-modelos-v477
    preset: videoPreset(req.preset).id, passos: videoPreset(req.preset).steps, estimativa: videoPreset(req.preset).estimativa,
    imagemReferencia: videoModeOf(req) === 'imagem' ? (req.referenceName || 'referencia.jpg') : null,
    destino: 'Kaggle/Colab (GPU grátis) — gerar fora do telemóvel e devolver o clipe para validar na app',
    limites: m.limits,
  }, null, 2);
}
export const VIDEO_QUEUE_STEPS = [
  '1) Escolhe Texto → Vídeo ou Imagem → Vídeo (foto tua ou da Galeria) e o modelo.',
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
  titulo: 'Gerar no Kaggle/Colab; regresso automático pela tua caixa',
  detalhe: 'A app não entra na tua conta nem gera sozinha. Tu corres o notebook com o teu login; no fim ele envia o clipe para a caixa do teu servidor (token) e a app importa para a Biblioteca. Sem recetor configurado, trazes o clipe.mp4 à mão.',
  kaggle: 'https://www.kaggle.com/code',
  colab: 'https://colab.research.google.com/',
} as const;
export const VIDEO_STATUS_META: Record<VideoRequestStatus,{label:string;hint:string}> = {
  fila:{label:'⏳ Ainda não gerado — na fila',hint:'Descarrega o notebook e corre no Kaggle/Colab'},
  enviado:{label:'📓 Notebook descarregado — ainda não gerado',hint:'Corre no Kaggle/Colab (GPU ligada) e traz o clipe.mp4'},
  pronto:{label:'✅ Gerado — na Biblioteca',hint:'Valida com Fixe/Não fixe'},
  falhou:{label:'Falhou',hint:'Tenta outro modelo/seed ou prompt mais simples'},
};
export function videoStats(requests:VideoRequest[],clips:VideoClip[]){
  // v371 contadores coerentes: «por gerar» = fila + notebook descarregado
  // (antes o cabeçalho contava só fila e o banner contava os dois).
  const porGerar=requests.filter(r=>r.status==='fila'||r.status==='enviado').length;
  return { pedidos:requests.length, naFila:porGerar, porGerar,
    prontos:requests.filter(r=>r.status==='pronto').length,
    clipes:clips.length, fixe:clips.filter(c=>c.feedback==='fixe').length,
    naoFixe:clips.filter(c=>c.feedback==='nao-fixe').length,
    porValidar:clips.filter(c=>!c.feedback).length };
}
// v400 estado antigo honesto: notebook descarregado há muito não é
// «a gerar» confirmado; clipe na Biblioteca reconcilia pedido pronto.
export const videoOldStateVersion = 'video-estado-antigo-v400';
const normPrompt = (x:string)=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export function reconcileVideoRequests(requests:VideoRequest[],clips:VideoClip[]):VideoRequest[]{
  return requests.map((r)=>{
    if(r.status==='pronto') return r;
    const hit=clips.some((c)=>c.requestId===r.id || (normPrompt(c.prompt)===normPrompt(r.prompt) && c.createdAt>=r.createdAt-60000));
    return hit ? { ...r, status:'pronto' as const, statusAt:Date.now() } : r;
  });
}
export function deriveVideoRequestState(r:VideoRequest,now=Date.now()):{status:VideoRequestStatus;label:string;hint:string;stale:boolean}{
  const ageMin=Math.max(0,(now-(r.statusAt||r.createdAt))/60000);
  if(r.status==='enviado'&&ageMin>45) return {status:r.status,stale:true,label:'📓 Notebook descarregado — geração não confirmada',hint:'Estado antigo: confirma no Kaggle/Colab se ainda corre, procura no recetor ou gera outra vez; não afirmo que está a gerar'};
  if(r.status==='fila'&&ageMin>1440) return {status:r.status,stale:true,label:'⏳ Pedido antigo — ainda não gerado',hint:'Está guardado há mais de um dia e não gera sozinho; toca Gerar no Kaggle/Colab quando quiseres'};
  return {status:r.status,stale:false,label:VIDEO_STATUS_META[r.status].label,hint:VIDEO_STATUS_META[r.status].hint};
}
export function validateVideoOldStateV400():boolean{
  const old:VideoRequest={id:'old',modelId:'cogvideox-2b',prompt:'gato na rua',seconds:3,resolution:'480p',status:'enviado',createdAt:0,statusAt:0};
  const clip:VideoClip={id:'c',requestId:'old',title:'gato',modelId:'cogvideox-2b',prompt:'gato na rua',url:'x',seconds:3,createdAt:10};
  return videoOldStateVersion.includes('v400')&&deriveVideoRequestState(old,2*3600000).stale&&deriveVideoRequestState(old,2*3600000).label.includes('não confirmada')&&reconcileVideoRequests([old],[clip])[0].status==='pronto';
}
/** Notebook .ipynb pronto a correr no Kaggle/Colab (GPU grátis).
 *  Sem chaves: o pedido vai embutido; saída clipe.mp4 para trazer à app. */
function videoPedidoCode(req:VideoRequest):string{
  const m=videoModel(req.modelId); const secs=clampSeconds(req.modelId,req.seconds);
  const code=[
    '# 🎬 Space Memory Video — o nosso gerador (v374)','import json, torch','print("🎬 Space Memory Video — a gerar na GPU aberta; no fim o clipe volta à Biblioteca da app.")',
    `PEDIDO = json.loads(${JSON.stringify(JSON.stringify({modelo:m.name,prompt:req.prompt,negativo:req.negative||'',segundos:secs,resolucao:req.resolution,formato:normalizeVideoAspect(req.aspect),largura:videoDimensions(req.modelId,req.resolution,req.aspect).width,altura:videoDimensions(req.modelId,req.resolution,req.aspect).height,precisaGpuForte:videoNeedsStrongGpu(req.modelId,secs),extensao:req.extendsClipId?{deClipe:req.extendsClipId,cena:req.sceneNumber||2,uso:'ultimo frame como frame inicial'}:null,fps:m.fps,referencia:req.referenceName||null,modo:videoModeOf(req)}))})`,
    'print(PEDIDO)','print("GPU:", torch.cuda.get_device_name(0) if torch.cuda.is_available() else "SEM GPU — ativa GPU grátis nas definições do notebook")',
  ].join('\n');
  return code;
}
function videoGenCode(req:VideoRequest, outFile='clipe.mp4'):string{
  const m=videoModel(req.modelId); const secs=clampSeconds(req.modelId,req.seconds); const steps=videoPreset(req.preset).steps;
  const frames=Math.max(17,Math.round(secs*m.fps)); const dims=videoDimensions(req.modelId,req.resolution,req.aspect); // formato-todos-modelos-v477
  const isImage = videoModeOf(req)==='imagem';
  const genImage = req.modelId==='ltx-video'
    ? ['from diffusers import LTXImageToVideoPipeline','from diffusers.utils import export_to_video, load_image',
       'pipe = LTXImageToVideoPipeline.from_pretrained("Lightricks/LTX-Video", torch_dtype=torch.bfloat16)\npipe.enable_model_cpu_offload()',
       '# Carrega a tua foto como referencia.jpg nesta sessão antes desta célula',
       'img = load_image("referencia.jpg")',
       `frames = pipe(image=img, prompt=PEDIDO["prompt"], negative_prompt=PEDIDO["negativo"] or "worst quality, deformed", num_frames=${frames}, height=${dims.height}, width=${dims.width}, num_inference_steps=${steps}).frames[0]`,
       `export_to_video(frames, "${outFile}", fps=${m.fps})`].join('\n')
    : ['from diffusers import WanImageToVideoPipeline','from diffusers.utils import export_to_video, load_image',
       'pipe = WanImageToVideoPipeline.from_pretrained("Wan-AI/Wan2.1-I2V-14B-480P-Diffusers", torch_dtype=torch.float16)\npipe.enable_model_cpu_offload()',
       '# Carrega a tua foto como referencia.jpg nesta sessão antes desta célula (modelo pesado: pode pedir GPU forte)',
       'img = load_image("referencia.jpg")',
       `frames = pipe(image=img, prompt=PEDIDO["prompt"], negative_prompt=PEDIDO["negativo"] or "blurry, deformed", num_frames=${frames}, height=${dims.height}, width=${dims.width}, num_inference_steps=${steps}).frames[0]`,
       `export_to_video(frames, "${outFile}", fps=${m.fps})`].join('\n');
  const genText = req.modelId==='cogvideox-2b'
    ? ['from diffusers import CogVideoXPipeline','from diffusers.utils import export_to_video',
       'pipe = CogVideoXPipeline.from_pretrained("THUDM/CogVideoX-2b", torch_dtype=torch.float16)\npipe.enable_model_cpu_offload()',
       `frames = pipe(prompt=PEDIDO["prompt"], num_videos_per_prompt=1, num_inference_steps=${steps}, num_frames=${frames}, height=${dims.height}, width=${dims.width}, guidance_scale=6).frames[0]`,
       `export_to_video(frames, "${outFile}", fps=${m.fps})`].join('\n')
    : req.modelId==='ltx-video'
    ? ['from diffusers import LTXPipeline','from diffusers.utils import export_to_video',
       'pipe = LTXPipeline.from_pretrained("Lightricks/LTX-Video", torch_dtype=torch.bfloat16)\npipe.enable_model_cpu_offload()',
       `frames = pipe(prompt=PEDIDO["prompt"], negative_prompt=PEDIDO["negativo"] or "worst quality, deformed", num_frames=${frames}, height=${dims.height}, width=${dims.width}, num_inference_steps=${steps}).frames[0]`,
       `export_to_video(frames, "${outFile}", fps=${m.fps})`].join('\n')
    : ['from diffusers import WanPipeline','from diffusers.utils import export_to_video',
       'pipe = WanPipeline.from_pretrained("Wan-AI/Wan2.1-T2V-1.3B-Diffusers", torch_dtype=torch.float16)\npipe.enable_model_cpu_offload()',
       `frames = pipe(prompt=PEDIDO["prompt"], negative_prompt=PEDIDO["negativo"] or "blurry, deformed", num_frames=${frames}, height=${dims.height}, width=${dims.width}, num_inference_steps=${steps}).frames[0]`,
       `export_to_video(frames, "${outFile}", fps=${m.fps})`].join('\n');
  const thumbB64 = isImage && req.referenceThumb?.startsWith('data:') ? req.referenceThumb.split(',')[1] : '';
  const embedPhoto = thumbB64 ? ['import base64',`open("referencia.jpg","wb").write(base64.b64decode("${thumbB64}"))`,'print("referencia.jpg pronta (foto do pedido embutida)")'].join('\n')+'\n' : '';
  const gen = (isImage ? embedPhoto : '') + (isImage ? genImage : genText);
  return gen + '\nimport gc; gc.collect()\ntry:\n    torch.cuda.empty_cache()\nexcept Exception:\n    pass';
}
export function videoRequestNotebook(req:VideoRequest, inboxServerUrl=''):string{
  const m=videoModel(req.modelId); const isImage = videoModeOf(req)==='imagem';
  const code = videoPedidoCode(req); const gen = videoGenCode(req);
  const cell=(type:string,src:string)=>({cell_type:type,metadata:{},source:src.split('\n').map(l=>l+'\n'),...(type==='code'?{execution_count:null,outputs:[]}:{})});
  return JSON.stringify({cells:[
    cell('markdown',`# 🎬 Space Memory Video — o nosso gerador\n## ${m.name} (${isImage ? 'Imagem → Vídeo' : 'Texto → Vídeo'}) — ${req.prompt}\nA nossa AI preparou este pedido; o modelo aberto gera aqui na GPU grátis (minutos, não instantâneo). No fim a última célula envia o clipe para a Biblioteca da app.\n${isImage ? 'Antes de gerar: carrega a tua foto nesta sessão com o nome **referencia.jpg**.\n' : ''}Licença: ${m.license}\nLimites: ${m.limits}\nCorre as células com GPU grátis ligada. No fim descarrega **clipe.mp4** e traz para a app (Vídeos → Trazer o clipe) para validar Fixe/Não fixe.`),
    cell('code','!pip -q install -U diffusers transformers accelerate imageio imageio-ffmpeg'),
    cell('code',code), cell('code',gen),
    cell('code', videoInboxUploadCell(req, inboxServerUrl)),
    cell('markdown','Pronto: se a célula acima disse ENVIADO, abre a app (Vídeos) — o clipe entra sozinho na Biblioteca. Senão descarrega `clipe.mp4` e importa à mão. Se falhar (sem GPU/memória), tenta 480p, menos segundos ou CogVideoX-2B.'),
  ],metadata:{kernelspec:{display_name:'Python 3',language:'python',name:'python3'}},nbformat:4,nbformat_minor:5},null,2);
}
/** Fluxo testado: pedido → pacote → notebook → clipe → Fixe. */
export function validateVideoFlow():boolean{
  const req:VideoRequest={id:'fluxo',modelId:'ecto-wan',prompt:'cão a sorrir na neve',seconds:5,resolution:'720p',status:'fila',createdAt:0};
  const pkg=JSON.parse(videoRequestPackage(req)); const nb=JSON.parse(videoRequestNotebook(req));
  const clip:VideoClip={id:'c1',title:'cão',modelId:req.modelId,prompt:req.prompt,url:'https://exemplo/clipe.mp4',seconds:5,createdAt:0,feedback:'fixe'};
  const st=videoStats([req],[clip]);
  return pkg.prompt===req.prompt && pkg.destino.includes('Kaggle/Colab')
    && nb.nbformat===4 && nb.cells.length===6 && JSON.stringify(nb).includes('clipe.mp4')
    && !/api[_-]?key|sk-/i.test(videoRequestNotebook(req))
    && VIDEO_CONNECTION.automatica===false && st.fixe===1 && st.naFila===1
    && VIDEO_STATUS_META.fila.label.length>2;
}


// ---- v360 miniatura + retenção leve (Joao: foto não aparecia na fila;
// 20 vídeos não podem carregar a memória — apagar antigos com regra) ----
/** Resolve a foto da referência: miniatura guardada, senão Galeria por id,
 *  senão por nome (pedidos antigos só tinham o nome, ex. «Cão na neve»). */
export function referenceThumbFor(
  item: { referenceId?: string; referenceName?: string; referenceThumb?: string },
  gallery: { id: string; name?: string; visionTitle?: string; imageUrl: string }[],
): string | undefined {
  if (item.referenceThumb) return item.referenceThumb;
  const byId = item.referenceId ? gallery.find((g) => g.id === item.referenceId) : undefined;
  if (byId?.imageUrl) return byId.imageUrl;
  const name = (item.referenceName || '').trim().toLowerCase();
  if (!name) return undefined;
  return gallery.find((g) => (g.name || '').trim().toLowerCase() === name
    || (g.visionTitle || '').trim().toLowerCase() === name)?.imageUrl;
}
export interface VideoRetention { keep: number; auto: boolean }
const RET_KEY = 'sm_video_retention_v360';
export const VIDEO_KEEP_OPTIONS = [5, 10, 15, 20] as const;
export const clampKeep = (n: number) => Math.max(3, Math.min(30, Math.round(n) || 10));
export function loadVideoRetention(): VideoRetention {
  try {
    const v = JSON.parse(localStorage.getItem(RET_KEY) || '{}');
    return { keep: clampKeep(Number(v.keep) || 10), auto: v.auto !== false };
  } catch { return { keep: 10, auto: true }; }
}
export const saveVideoRetention = (r: VideoRetention) =>
  save(RET_KEY, { keep: clampKeep(r.keep), auto: !!r.auto });
/** Plano de retenção: mantém os últimos `keep` clipes não-Fixe; Fixe são
 *  protegidos e nunca entram no plano automático (só apagar à mão,
 *  confirmando). Devolve os antigos a apagar, do mais velho para o novo. */
export function planRetention(clips: VideoClip[], keep: number): VideoClip[] {
  const unprotected = clips.filter((c) => c.feedback !== 'fixe')
    .sort((a, b) => b.createdAt - a.createdAt);
  return unprotected.slice(clampKeep(keep)).sort((a, b) => a.createdAt - b.createdAt);
}
export const applyRetention = (clips: VideoClip[], keep: number): VideoClip[] => {
  const drop = new Set(planRetention(clips, keep).map((c) => c.id));
  return clips.filter((c) => !drop.has(c.id));
};
/** Bytes reais guardados no telemóvel (data URL ≈ base64; link ≈ 0). */
export function dataUrlBytes(url: string): number {
  if (!url.startsWith('data:')) return 0;
  const b64 = url.slice(url.indexOf(',') + 1);
  return Math.max(0, Math.floor(b64.length * 3 / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0));
}
export function videoStorageUsage(clips: VideoClip[], requests: VideoRequest[]) {
  const clipBytes = clips.reduce((sum, c) => sum + (c.sizeBytes ?? dataUrlBytes(c.url))
    + dataUrlBytes(c.referenceThumb || ''), 0);
  const thumbBytes = requests.reduce((sum, r) => sum + dataUrlBytes(r.referenceThumb || ''), 0);
  return {
    bytes: clipBytes + thumbBytes, clipBytes, thumbBytes,
    localClips: clips.filter((c) => c.url.startsWith('data:')).length,
    linkClips: clips.filter((c) => !c.url.startsWith('data:')).length,
    fixeProtegidos: clips.filter((c) => c.feedback === 'fixe').length,
  };
}
export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}
/** 20 vídeos com keep=10 apaga os 10 antigos; Fixe antigo fica protegido. */
export function validateVideoRetention(): boolean {
  const mk = (i: number, fixe = false): VideoClip => ({
    id: `c${i}`, title: `clipe ${i}`, modelId: 'ecto-wan', prompt: '', seconds: 5,
    url: 'data:video/mp4;base64,AAAA', createdAt: i, feedback: fixe ? 'fixe' : undefined,
  });
  const twenty = Array.from({ length: 20 }, (_, i) => mk(i + 1));
  const plan = planRetention(twenty, 10);
  const withFixe = [mk(0, true), ...twenty];
  const kept = applyRetention(withFixe, 10);
  const usage = videoStorageUsage(twenty, []);
  const thumb = referenceThumbFor({ referenceName: 'Cão na neve' },
    [{ id: 'g1', name: 'Cão na neve', imageUrl: 'data:image/jpeg;base64,AA' }]);
  return plan.length === 10 && plan[0].id === 'c1' && plan[9].id === 'c10'
    && kept.some((c) => c.id === 'c0') && kept.length === 11
    && planRetention(withFixe, 10).every((c) => c.feedback !== 'fixe')
    && clampKeep(1) === 3 && clampKeep(99) === 30
    && usage.localClips === 20 && usage.bytes > 0 && formatBytes(1536) === '2 KB'
    && thumb === 'data:image/jpeg;base64,AA'
    && referenceThumbFor({}, []) === undefined;
}

export function validateVideoStudio(): boolean {
  const req: VideoRequest = { id: 't', modelId: 'cogvideox-2b', prompt: 'gato a correr', seconds: 99, resolution: '480p', status: 'fila', createdAt: 0 };
  const pkg = videoRequestPackage(req);
  return VIDEO_MODELS.length === 4
    && VIDEO_MODELS.every((m) => m.license.length > 10 && m.limits.length > 20 && m.maxSeconds >= 5)
    && clampSeconds('ecto-wan', 99) === 5 && clampSeconds('cogvideox-2b', 99) === 6 && clampSeconds('ltx-video', 1) === 2
    && pkg.includes('Kaggle/Colab') && pkg.includes('Apache') && !/api[_-]?key|sk-/i.test(pkg)
    && VIDEO_QUEUE_STEPS.length === 4
    && validateVideoFlow() && validateVideoRetention() && validateVideoLibrary() && validateVideoModeStudio() && sequenceTotalSeconds([{ id: 'a', title: '', modelId: 'ecto-wan', prompt: '', url: '', seconds: 5, createdAt: 0 }], ['a', 'a']) === 10;
}


// ---- v361 Rascunhos vs Biblioteca (Joao: organização tipo Galeria;
// rascunhos = pedidos/fila, biblioteca = vídeos gerados dentro da app
// para selecionar e treinar/validar, sem gastar Google/sistema externo) ----
export type VideoLibraryFilter = 'todos' | 'fixe' | 'nao-fixe' | 'por-validar';
export const VIDEO_LIBRARY_FILTERS: { id: VideoLibraryFilter; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'fixe', label: '👍 Fixe' },
  { id: 'nao-fixe', label: '👎 Não fixe' },
  { id: 'por-validar', label: 'Por validar' },
];
export function filterVideoClips(clips: VideoClip[], filter: VideoLibraryFilter): VideoClip[] {
  if (filter === 'fixe') return clips.filter((c) => c.feedback === 'fixe');
  if (filter === 'nao-fixe') return clips.filter((c) => c.feedback === 'nao-fixe');
  if (filter === 'por-validar') return clips.filter((c) => !c.feedback);
  return clips;
}
/** Resumo de treino da biblioteca: o que já ensina a app, tudo local. */
export function videoTrainingSummary(clips: VideoClip[]) {
  return {
    total: clips.length,
    bons: clips.filter((c) => c.feedback === 'fixe').length,
    maus: clips.filter((c) => c.feedback === 'nao-fixe').length,
    porValidar: clips.filter((c) => !c.feedback).length,
  };
}
/** v381 Joao 02:06/02:07: estúdio limpo (prompt/foto+Criar primeiro,
 *  presets/modelos recolhidos) e o nosso aprende também com o open
 *  source: cada clipe validado vira lição p/ dataset de destilação.
 *  Honesto: recolher lições NÃO é treino feito nem modelo próprio. */
export const VIDEO_STUDIO_CLEAN = {
  titulo: 'Estúdio limpo: prompt primeiro',
  ordem: ['Modo texto/imagem', 'Foto (opcional)', 'Prompt', 'Criar vídeo real', 'Opções avançadas recolhidas'],
  avancadas: '⚙️ Opções avançadas — preset, modelo e detalhes',
} as const;
export const VIDEO_LEARNING = {
  titulo: '🧠 O nosso aprende com o open source',
  honesto: 'Fixe vira exemplo bom e Não fixe vira correção: prompt, modelo e preset de cada clipe entram no dataset de destilação. Isto ainda não é treino feito nem modelo próprio — é a matéria para destilar depois.',
  botao: 'Descarregar lições (dataset)',
} as const;
export function videoDistillationDataset(clips: VideoClip[]): string {
  return clips.filter((c) => c.feedback).map((c) => JSON.stringify({
    tipo: c.feedback === 'fixe' ? 'licao-positiva' : 'licao-correcao',
    feedback: c.feedback, prompt: c.prompt, modelo: c.modelId,
    preset: c.preset || null, modo: videoModeOf(c), segundos: c.seconds,
    origem: 'open-source + validacao nossa (Fixe/Nao fixe)',
    nota: c.feedbackNote || null, criadoEm: c.createdAt,
  })).join('\n');
}
export function validateVideoLearning(): boolean {
  const mk = (id: string, feedback?: VideoClip['feedback']): VideoClip => ({
    id, title: id, modelId: 'ecto-wan', prompt: 'gato a andar na rua', url: 'https://exemplo/x.mp4',
    seconds: 5, createdAt: 0, feedback, preset: 'equilibrado',
  });
  const lines = videoDistillationDataset([mk('a','fixe'), mk('b','nao-fixe'), mk('c')]).split('\n').filter(Boolean);
  const first = JSON.parse(lines[0] || '{}');
  return VIDEO_STUDIO_CLEAN.ordem[3].includes('Criar')
    && VIDEO_LEARNING.honesto.includes('ainda não é treino feito')
    && lines.length === 2 && first.tipo === 'licao-positiva'
    && first.modelo === 'ecto-wan' && first.preset === 'equilibrado';
}

/** v381 Joao 02:07: gerar através da placa da pessoa mesmo fraca.
 *  Modo placa fraca automático: baixa resolução/frames/passos,
 *  offload/quantização quando aplicável, estimativa honesta e
 *  fallback (GPU aberta) sem fingir que correu se não correr. */
export const VIDEO_WEAK_GPU = {
  titulo: '🪫 Placa fraca — automático',
  plano: { resolucao: '256×448', frames: 17, passos: 8, segundos: 2 },
  tecnicas: ['quantização GGUF/INT8 quando o modelo suporta', 'offload sequencial CPU↔GPU (não carregar tudo na placa)', 'frames e passos mínimos, sobe só se a placa aguentar'],
  estimativa: 'Placa fraca: minutos por clipe curto e qualidade baixa; se faltar memória, pára e cai para a GPU aberta — sem fingir.',
  fallback: 'Fallback honesto: Kaggle/Colab GPU grátis gera a cena e o recetor devolve à Biblioteca.',
} as const;
export function weakGpuPlan(caps?: { adapter?: boolean; deviceMemoryGb?: number; maxBufferMb?: number }) {
  const fraco = !caps?.adapter || (caps.deviceMemoryGb !== undefined && caps.deviceMemoryGb < 6)
    || (caps.maxBufferMb !== undefined && caps.maxBufferMb < 512);
  return { ...VIDEO_WEAK_GPU.plano, passos: fraco ? 6 : VIDEO_WEAK_GPU.plano.passos,
    modo: fraco ? 'placa-fraca' : 'placa-normal', estimativa: VIDEO_WEAK_GPU.estimativa };
}
/** v382 teste browser: fila de modelos cortada na horizontal e ideias
 *  rápidas só com 1 visível sem controlo. Mobile: modelos em grelha
 *  com wrap (cabem no ecrã) e ideias navegáveis anterior/seguinte. */
export const VIDEO_MOBILE_LAYOUT_V382 = {
  modelos: 'grelha com wrap — os 3 modelos cabem no telemóvel, sem corte horizontal',
  ideias: 'ideias navegáveis com anterior/seguinte e contador',
} as const;
export function validateVideoMobileLayoutV382(): boolean {
  return VIDEO_MODELS.length === 4 && VIDEO_STUDIO_IDEAS.length >= 4
    && VIDEO_MOBILE_LAYOUT_V382.modelos.includes('wrap')
    && VIDEO_MOBILE_LAYOUT_V382.ideias.includes('anterior/seguinte');
}

export function validateVideoWeakGpu(): boolean {
  const fraco = weakGpuPlan({ adapter: true, deviceMemoryGb: 4, maxBufferMb: 256 });
  const normal = weakGpuPlan({ adapter: true, deviceMemoryGb: 12, maxBufferMb: 2048 });
  return fraco.modo === 'placa-fraca' && fraco.passos < normal.passos
    && VIDEO_WEAK_GPU.tecnicas.some((t) => t.includes('offload'))
    && VIDEO_WEAK_GPU.estimativa.includes('sem fingir')
    && VIDEO_WEAK_GPU.fallback.includes('Kaggle');
}

export function validateVideoLibrary(): boolean {
  const mk = (id: string, feedback?: VideoClip['feedback']): VideoClip => ({
    id, title: id, modelId: 'ecto-wan', prompt: '', url: 'https://exemplo/x.mp4',
    seconds: 5, createdAt: 0, feedback,
  });
  const clips = [mk('a', 'fixe'), mk('b', 'nao-fixe'), mk('c')];
  const sum = videoTrainingSummary(clips);
  return VIDEO_LIBRARY_FILTERS.length === 4
    && filterVideoClips(clips, 'todos').length === 3
    && filterVideoClips(clips, 'fixe')[0].id === 'a'
    && filterVideoClips(clips, 'nao-fixe')[0].id === 'b'
    && filterVideoClips(clips, 'por-validar')[0].id === 'c'
    && sum.total === 3 && sum.bons === 1 && sum.maus === 1 && sum.porValidar === 1;
}

/** v362 fluxo estúdio: texto e imagem, foto obrigatória no modo imagem,
 *  CogVideoX-2B recusado em imagem→vídeo, notebook I2V com referencia.jpg,
 *  estados ainda-não-gerado claros. */
export function validateVideoModeStudio(): boolean {
  const imgReq: VideoRequest = { id: 'i', modelId: 'ltx-video', mode: 'imagem', prompt: 'sorri e acena',
    seconds: 5, resolution: '720p', referenceName: 'minha-foto.jpg', status: 'fila', createdAt: 0 };
  const txtReq: VideoRequest = { id: 't2', modelId: 'cogvideox-2b', mode: 'texto', prompt: 'gato a dançar',
    seconds: 6, resolution: '480p', status: 'fila', createdAt: 0 };
  const imgPkg = JSON.parse(videoRequestPackage(imgReq));
  const imgNb = videoRequestNotebook(imgReq);
  const txtNb = videoRequestNotebook(txtReq);
  return VIDEO_MODES.length === 3
    && validateVideoMode('frames', 'agnes', true, true) === null
    && validateVideoMode('frames', 'agnes', true, false) !== null
    && validateVideoMode('frames', 'cogvideox-2b', true, true) !== null
    && validateVideoMode('imagem', 'ltx-video', true) === null
    && validateVideoMode('imagem', 'ltx-video', false) !== null
    && validateVideoMode('imagem', 'cogvideox-2b', true) !== null
    && validateVideoMode('texto', 'cogvideox-2b', false) === null
    && videoModeOf({ referenceName: 'x.jpg' }) === 'imagem' && videoModeOf({}) === 'texto'
    && imgPkg.modo === 'imagem-para-video' && imgPkg.imagemReferencia === 'minha-foto.jpg'
    && imgNb.includes('LTXImageToVideoPipeline') && imgNb.includes('referencia.jpg')
    && txtNb.includes('CogVideoXPipeline') && !txtNb.includes('ImageToVideo')
    && VIDEO_STATUS_META.fila.label.includes('Ainda não gerado')
    && VIDEO_STATUS_META.pronto.label.includes('Biblioteca');
}

/** v365 estúdio tipo chat/criação: ideias rápidas, palco e percurso visível. */
export const VIDEO_STUDIO_IDEAS = [
  'Um gato a andar na rua, câmara a segui-lo de lado, luz de fim de tarde',
  'Um cão a andar na rua e um gato a dançar no meio da rua, luz de fim de tarde',
  'Ela sorri e acena na praia ao pôr do sol, câmara lenta',
  'Um barco pequeno a atravessar o rio com neblina da manhã',
  'Chuva suave numa rua antiga, reflexos nas pedras, câmara a avançar',
] as const;
export interface VideoStudioStage { id: string; label: string; done: boolean; hint: string }
export function videoStudioStages(requests: VideoRequest[], clips: VideoClip[]): VideoStudioStage[] {
  const hasRequest = requests.length > 0;
  const sent = requests.some((r) => r.status === 'enviado' || r.status === 'pronto');
  const hasClip = clips.length > 0;
  const validated = clips.some((c) => !!c.feedback);
  return [
    { id: 'ideia', label: 'Ideia', done: hasRequest || hasClip, hint: 'Escreve o prompt ou anima uma foto' },
    { id: 'pedido', label: 'Pedido', done: sent || hasClip, hint: 'Notebook pronto para Kaggle/Colab' },
    { id: 'gerar', label: 'Gerar', done: hasClip, hint: 'GPU grátis fora do telemóvel' },
    { id: 'biblioteca', label: 'Biblioteca', done: validated, hint: 'Valida Fixe/Não fixe e aprende' },
  ];
}
export function validateVideoStudioChat(): boolean {
  const stages = videoStudioStages([], []);
  const req: VideoRequest = { id: 's', modelId: 'ecto-wan', mode: 'texto', prompt: 'x', seconds: 5, resolution: '720p', status: 'enviado', createdAt: 0 };
  const clip: VideoClip = { id: 'c', title: 'c', modelId: 'ecto-wan', prompt: 'x', url: 'https://exemplo/x.mp4', seconds: 5, createdAt: 0, feedback: 'fixe' };
  return VIDEO_STUDIO_IDEAS.length >= 4 && stages.length === 4 && !stages[0].done
    && videoStudioStages([req], [])[1].done && videoStudioStages([req], [clip]).every((x) => x.done);
}

export function videoWaitLabel(createdAt:number, now=Date.now()):string{
  const min=Math.max(0,Math.floor((now-createdAt)/60000));
  if(min<1) return 'agora mesmo';
  if(min<60) return `há ${min} min`;
  return `há ${Math.floor(min/60)}h ${min%60}min`;
}
export const VIDEO_NOT_GENERATING='⚠️ Não está a gerar sozinho: a app é estática, sem servidor/GPU. Só gera quando correres o notebook no Kaggle/Colab.';
export function validateVideoQueueHonesty():boolean{
  const req:VideoRequest={id:'q',modelId:'ltx-video',mode:'imagem',prompt:'gato a mexer',seconds:5,resolution:'720p',referenceName:'gato.jpg',referenceThumb:'data:image/jpeg;base64,/9j/AA==',status:'fila',createdAt:0};
  const nb=videoRequestNotebook(req);
  return videoWaitLabel(0,11*60000)==='há 11 min' && VIDEO_NOT_GENERATING.includes('Não está a gerar sozinho')
    && nb.includes('referencia.jpg') && nb.includes('base64') && nb.includes('enable_model_cpu_offload');
}
/** v367 composer tipo chat: modelo compacto + foto anexada visível. */
export const VIDEO_COMPOSER = { attachLabel: 'Anexar foto', sendLabel: 'Criar vídeo', placeholder: 'Descreve o vídeo… ou anexa uma foto e diz o movimento' };
export function validateVideoComposerDesign(): boolean {
  return VIDEO_MODELS.length === 4 && VIDEO_COMPOSER.attachLabel.includes('foto')
    && VIDEO_COMPOSER.placeholder.includes('anexa') && validateVideoStudioChat();
}

/** v369 melhorar prompt + sugestões em baixo (Joao 2026-12-17 00:19):
 *  câmara, luz, movimento e emoção tocáveis. Modelo real melhora quando
 *  há rota; sem modelo, regras locais de escrita — ditas honestamente,
 *  nunca apresentadas como IA. Não gera vídeo, só melhora o texto. */
export interface VideoPromptSuggestion { category: string; label: string; fragment: string }
export const VIDEO_PROMPT_SUGGESTIONS: VideoPromptSuggestion[] = [
  { category: '🎥 Câmara', label: 'Câmara lenta', fragment: 'câmara lenta suave' },
  { category: '🎥 Câmara', label: 'Aproximar devagar', fragment: 'câmara a aproximar devagar do rosto' },
  { category: '🎥 Câmara', label: 'Seguir ao lado', fragment: 'câmara a seguir ao lado em movimento' },
  { category: '💡 Luz', label: 'Pôr do sol', fragment: 'luz dourada de pôr do sol' },
  { category: '💡 Luz', label: 'Luz suave', fragment: 'luz suave e natural, sombras delicadas' },
  { category: '💡 Luz', label: 'Noite c/ néon', fragment: 'noite com luzes néon e reflexos no chão' },
  { category: '🏃 Movimento', label: 'Vento no cabelo', fragment: 'vento leve a mexer o cabelo e a roupa' },
  { category: '🏃 Movimento', label: 'Sorrir e acenar', fragment: 'sorri e acena para a câmara' },
  { category: '🏃 Movimento', label: 'Andar p/ câmara', fragment: 'anda em direção à câmara com passos naturais' },
  { category: '❤️ Emoção', label: 'Alegria', fragment: 'expressão alegre e natural' },
  { category: '❤️ Emoção', label: 'Calma', fragment: 'ambiente calmo e sereno' },
  { category: '❤️ Emoção', label: 'Cinematográfico', fragment: 'estilo cinematográfico, cores ricas, detalhe realista' },
];
export function appendPromptSuggestion(prompt: string, fragment: string): string {
  const base = prompt.trim().replace(/[.,\s]+$/, '');
  if (!base) return fragment[0].toUpperCase() + fragment.slice(1);
  if (base.toLowerCase().includes(fragment.toLowerCase())) return prompt.trim();
  return `${base}, ${fragment}`;
}
/** Fallback honesto local: acrescenta só o que falta (câmara/luz/moção/
 *  qualidade), sem inventar sujeito nem fingir IA. */
export function improveVideoPromptLocal(prompt: string, mode: VideoMode): { text: string; added: string[] } {
  let text = prompt.trim(); const added: string[] = [];
  if (!text) return { text, added };
  const has = (re: RegExp) => re.test(text.toLowerCase());
  const add = (frag: string, label: string) => { text = appendPromptSuggestion(text, frag); added.push(label); };
  if (!has(/câmara|camera|plano|zoom/)) add(mode === 'imagem' ? 'câmara lenta a aproximar devagar' : 'câmara lenta suave', 'câmara');
  if (!has(/luz|sol|noite|néon|neon|sombra/)) add('luz natural suave', 'luz');
  if (mode === 'imagem' && !has(/sorri|acena|anda|mexe|vento|olha|pisca/)) add('movimento natural e subtil, pisca e sorri', 'movimento');
  if (!has(/cinematogr|realista|detalhe/)) add('estilo cinematográfico, detalhe realista', 'qualidade');
  return { text, added };
}
export const VIDEO_PROMPT_HELPER_NOTE = '✨ Aprimorar prompt só melhora o texto — não gera o vídeo. Escreve em português: com modelo disponível usa IA real e passa a inglês; sem modelo usa regras locais de escrita, ditas como tal. Os @nomes selecionados ficam.';
// videos-flow-aprimorar-prompt-v475: PT -> EN local honesto (dicionario
// de cenas comuns + camara/luz/qualidade), @nomes intactos.
const PT_EN: [RegExp, string][] = [
  [/a dançar|dançando|danca/g, 'dancing'], [/a andar|andando|caminhando/g, 'walking'],
  [/a correr|correndo/g, 'running'], [/a sorrir|sorrindo/g, 'smiling'],
  [/a acenar|acenando/g, 'waving'], [/a olhar para a câmara/g, 'looking at the camera'],
  [/na praia/g, 'on the beach'], [/na rua/g, 'on the street'], [/em lisboa/g, 'in Lisbon'],
  [/no jardim/g, 'in the garden'], [/em casa/g, 'at home'], [/no quarto/g, 'in the bedroom'],
  [/ao pôr do sol/g, 'at sunset'], [/de manhã/g, 'in the morning'], [/à noite/g, 'at night'],
  [/um gato/g, 'a cat'], [/uma mulher/g, 'a woman'], [/um homem/g, 'a man'],
  [/gato laranja/g, 'orange cat'], [/cabelo ruivo/g, 'red hair'],
  [/câmara lenta/g, 'slow camera movement'], [/luz natural/g, 'natural light'],
  [/estilo cinematográfico/g, 'cinematic style'], [/detalhe realista/g, 'realistic detail'],
  [/movimento natural/g, 'natural movement'], [/com alegria/g, 'joyfully'],
  [/e depois/g, 'and then'], [/depois/g, 'then'], [/com /g, 'with '], [/ na /g, ' in the '],
  [/ no /g, ' in the '], [/ em /g, ' in '], [/ a /g, ' '],
];
export function aprimorarPromptLocalEn(prompt: string, mode: VideoMode): { text: string; added: string[] } {
  const mentions = (prompt.match(/@[a-zA-Z][a-zA-Z0-9_-]*(?::[a-zA-Z][a-zA-Z0-9_-]*)?/g) || []);
  let text = ` ${prompt.trim().toLowerCase()} `;
  for (const [re, en] of PT_EN) text = text.replace(re, en);
  text = text.replace(/\s{2,}/g, ' ').trim();
  // repoe @nomes exatamente como estavam (minusculas forcadas acima)
  for (const m of mentions) text = text.replace(new RegExp(m.toLowerCase().replace(':', '\\:'), 'g'), m);
  const added: string[] = ['inglês'];
  const has = (re: RegExp) => re.test(text);
  const add = (frag: string, label: string) => { text = appendPromptSuggestion(text, frag); added.push(label); };
  if (!has(/camera|shot|zoom/)) add(mode === 'imagem' || mode === 'frames' ? 'slow smooth camera push-in' : 'smooth slow camera movement', 'câmara');
  if (!has(/light|sunset|night|shadow/)) add('soft natural light', 'luz');
  if (!has(/cinematic|photorealistic|realistic/)) add('cinematic style, photorealistic detail', 'qualidade');
  return { text, added };
}
export function validateAprimorarPromptV475(): boolean {
  const r = aprimorarPromptLocalEn('@mia a dançar na praia ao pôr do sol com @bigodes', 'texto');
  const g = aprimorarPromptLocalEn('um gato laranja a andar na rua', 'texto');
  return r.text.includes('@mia') && r.text.includes('@bigodes') && /dancing/.test(r.text)
    && /beach/.test(r.text) && /sunset/.test(r.text) && /camera/.test(r.text)
    && /orange cat/.test(g.text) && /walking/.test(g.text) && /street/.test(g.text);
}
export function validateVideoPromptHelper(): boolean {
  const local = improveVideoPromptLocal('um gato na rua', 'texto');
  const img = improveVideoPromptLocal('o meu gato', 'imagem');
  const rich = improveVideoPromptLocal('gato, câmara lenta, luz de pôr do sol, estilo cinematográfico realista', 'texto');
  return VIDEO_PROMPT_SUGGESTIONS.length >= 12
    && ['🎥 Câmara', '💡 Luz', '🏃 Movimento', '❤️ Emoção'].every((c) => VIDEO_PROMPT_SUGGESTIONS.some((x) => x.category === c))
    && appendPromptSuggestion('gato', 'luz suave') === 'gato, luz suave'
    && appendPromptSuggestion('gato, luz suave', 'luz suave') === 'gato, luz suave'
    && local.text.includes('câmara') && local.text.includes('luz') && local.added.length >= 3
    && img.text.includes('movimento natural') && rich.added.length === 0
    && VIDEO_PROMPT_HELPER_NOTE.includes('não gera');
}


/** v371 correções do teste browser 2026-12-17: folha de passos
 *  Kaggle/Colab com escolha, contadores coerentes, palco com um só
 *  estado, formulário persistente. Sem geração falsa, sem jogos. */
export const videoNotebookName = (req: VideoRequest) => `video-${req.id}.ipynb`;
export interface VideoGenerateGuide { titulo: string; ficheiro: string; kaggle: string[]; colab: string[] }
export function videoGenerateGuide(req: VideoRequest): VideoGenerateGuide {
  const f = videoNotebookName(req);
  return {
    titulo: `Gerar «${req.prompt.slice(0, 60)}» (${videoModel(req.modelId).name}, ${clampSeconds(req.modelId, req.seconds)}s)`,
    ficheiro: f,
    kaggle: [
      `Descarrega o notebook ${f} (botão abaixo) — fica nos Downloads do telemóvel/computador.`,
      'Abre o Kaggle com o teu login → Create → New Notebook → File → Import Notebook e carrega esse .ipynb (upload).',
      'Nas definições do notebook (Settings): Accelerator = GPU (T4 grátis) e Internet = On. Sem GPU não gera.',
      'Run All (correr todas as células) e espera minutos — só aí o vídeo está a gerar, gastando minutos da quota.',
      'No fim, em Output, descarrega clipe.mp4.',
      'Corre a última célula: pede o token (escondido) e envia o clipe sozinho para a tua caixa. Abre a app (Vídeos) — entra na Biblioteca. Sem recetor configurado, importa clipe.mp4 à mão em Biblioteca → Ficheiro.',
      'Para a sessão no Kaggle (Stop session / desligar) para não gastar quota à toa.',
    ],
    colab: [
      `Descarrega o notebook ${f} (botão abaixo).`,
      'Abre o Colab com o teu login → Ficheiro → Carregar notebook (upload) e escolhe esse .ipynb.',
      'Ambiente de execução → Alterar tipo de ambiente → GPU (T4 grátis). Sem GPU não gera.',
      'Ambiente de execução → Executar tudo (Run All) e espera minutos.',
      'Nos ficheiros da sessão, descarrega clipe.mp4.',
      'Corre a última célula: pede o token (escondido) e envia o clipe sozinho para a tua caixa. Abre a app (Vídeos) — entra na Biblioteca. Sem recetor configurado, importa clipe.mp4 à mão em Biblioteca → Ficheiro.',
      'Ambiente de execução → Desligar e eliminar ambiente, para parar a sessão.',
    ],
  };
}
/** Palco com UM estado coerente: o selo descreve exatamente o que se vê. */
export type VideoStageKind = 'foto' | 'ideia' | 'clipe' | 'pedido' | 'vazio';
export function videoStageState(o: { hasPhoto: boolean; prompt: string; requests: VideoRequest[]; clips: VideoClip[] }):
  { kind: VideoStageKind; badge: string } {
  if (o.hasPhoto) return { kind: 'foto', badge: '🖼️ Foto de partida — ainda não gerado' };
  if (o.prompt.trim()) return { kind: 'ideia', badge: '✍️ Ideia a escrever — ainda não gerado' };
  if (o.clips[0]) return { kind: 'clipe', badge: '✅ Último clipe — na Biblioteca' };
  if (o.requests[0]) return { kind: 'pedido', badge: VIDEO_STATUS_META[o.requests[0].status].label };
  return { kind: 'vazio', badge: '⏳ Ainda não gerado' };
}
/** Formulário do estúdio persistente (não se perde ao sair/recarregar). */
export interface VideoDraft { modelId: VideoModelId; mode: VideoMode; prompt: string; negative: string; preset?: VideoPresetId;
  seconds: number; resolution: string; aspect?: VideoAspect; referenceId: string; ownPhotoName?: string; ownPhotoUrl?: string } // formato-todos-modelos-v477
const DRAFT_KEY = 'sm_video_draft_v371';
export const VIDEO_DRAFT_DEFAULT: VideoDraft = { modelId: 'ecto-wan', mode: 'texto', prompt: '', preset: 'equilibrado',
  negative: '', seconds: 5, resolution: '720p', aspect: VIDEO_DEFAULT_ASPECT, referenceId: '' };
export function normalizeVideoDraft(v: Partial<VideoDraft> | null | undefined): VideoDraft {
  const d = { ...VIDEO_DRAFT_DEFAULT, ...(v || {}) };
  if (!VIDEO_MODELS.some((m) => m.id === d.modelId)) d.modelId = 'ecto-wan';
  if (d.mode !== 'imagem') d.mode = 'texto';
  d.preset = videoPreset(d.preset).id;
  d.seconds = clampSeconds(d.modelId, Number(d.seconds) || 5);
  if (!videoModel(d.modelId).resolutions.includes(d.resolution)) d.resolution = videoModel(d.modelId).resolutions[0];
  d.aspect = normalizeVideoAspect(d.aspect); // formato-todos-modelos-v477
  d.prompt = String(d.prompt || '').slice(0, 2000); d.negative = String(d.negative || '').slice(0, 500);
  d.referenceId = String(d.referenceId || '');
  // foto própria só persiste se leve (miniatura); nunca encher o telemóvel
  if (!d.ownPhotoUrl || d.ownPhotoUrl.length > 400000) { delete d.ownPhotoUrl; delete d.ownPhotoName; }
  return d;
}
export function loadVideoDraft(): VideoDraft {
  try { return normalizeVideoDraft(JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null')); }
  catch { return { ...VIDEO_DRAFT_DEFAULT }; }
}
export const saveVideoDraft = (d: VideoDraft) => save(DRAFT_KEY, normalizeVideoDraft(d));
export function validateVideoFlowFixes(): boolean {
  const req: VideoRequest = { id: 'abc', modelId: 'cogvideox-2b', mode: 'texto', prompt: 'gato a dançar',
    seconds: 6, resolution: '480p', status: 'enviado', createdAt: 0 };
  const g = videoGenerateGuide(req);
  const stats = videoStats([req, { ...req, id: 'd', status: 'fila' }, { ...req, id: 'e', status: 'pronto' }],
    [{ id: 'c', title: 'c', modelId: 'ecto-wan', prompt: '', url: 'https://e/x.mp4', seconds: 5, createdAt: 0 }]);
  const draft = normalizeVideoDraft({ modelId: 'cogvideox-2b', mode: 'imagem', prompt: 'x', seconds: 99, resolution: '4k' });
  return g.ficheiro === 'video-abc.ipynb' && g.kaggle.length >= 7 && g.colab.length >= 7
    && g.kaggle.join(' ').includes('GPU') && g.kaggle.join(' ').includes('Run All')
    && g.kaggle.join(' ').includes('clipe.mp4') && g.kaggle.join(' ').includes('Biblioteca')
    && /[Pp]ara a sessão/.test(g.kaggle.join(' ')) && g.colab.join(' ').includes('Executar tudo')
    && stats.pedidos === 3 && stats.porGerar === 2 && stats.naFila === 2 && stats.prontos === 1 && stats.porValidar === 1
    && videoStageState({ hasPhoto: true, prompt: 'x', requests: [req], clips: [] }).kind === 'foto'
    && videoStageState({ hasPhoto: false, prompt: 'x', requests: [], clips: [{ id: 'c', title: '', modelId: 'ecto-wan', prompt: '', url: '', seconds: 5, createdAt: 0 }] }).kind === 'ideia'
    && videoStageState({ hasPhoto: false, prompt: '', requests: [req], clips: [] }).badge.includes('Notebook descarregado')
    && draft.seconds === 6 && draft.resolution === '480p' && draft.mode === 'imagem';
}

/** v372 célula final do notebook: envia clipe.mp4 para a caixa do
 *  servidor do Joao (Render grátis) com o token pedido em getpass —
 *  o token NUNCA vai dentro do notebook. Sem servidor/token, explica
 *  e não falha a geração (fallback manual continua). */
export function videoInboxUploadCell(req: VideoRequest, inboxServerUrl = '', outFile = 'clipe.mp4', includeTokenDef = true): string {
  const server = /^https:\/\//.test(inboxServerUrl.trim()) ? inboxServerUrl.trim().replace(/\/$/, '') : '';
  const qs = new URLSearchParams({ requestId: req.id, title: req.prompt.slice(0, 80),
    prompt: req.prompt.slice(0, 400), model: req.modelId, seconds: String(clampSeconds(req.modelId, req.seconds)) });
  return [
    '# v372/v389 enviar o clipe para a app — token UM SÓ, uma vez por sessão',
    'import urllib.request, urllib.error, os',
    ...(includeTokenDef ? receiverTokenPythonLines() : []),
    `SERVIDOR = ${JSON.stringify(server)}  # URL do servidor (não é segredo); vazio = ainda não configurado`,
    `PEDIDO_QS = ${JSON.stringify(qs.toString())}`,
    `if not os.path.exists(${JSON.stringify(outFile)}):`,
    `    print("Sem ${outFile} — a geração falhou antes; nada a enviar.")`,
    'elif not SERVIDOR:',
    '    print("Recetor não configurado: na app, Definições → Recetor de Vídeo / Render (URL + token); depois descarrega um notebook novo. Por agora descarrega clipe.mp4 e importa à mão na Biblioteca.")',
    'else:',
    '    token = obter_token_recetor()  # v389 Secrets ou colado uma vez; reutiliza em todos os pedidos',
    `    dados = open(${JSON.stringify(outFile)},"rb").read()`,
    '    pedido = urllib.request.Request(SERVIDOR + "/video/inbox?" + PEDIDO_QS, data=dados, method="POST",',
    '        headers={"X-Space-Token": token, "Content-Type": "video/mp4"})',
    '    try:',
    '        with urllib.request.urlopen(pedido, timeout=120) as r:',
    '            print("ENVIADO para a caixa do servidor:", r.status, "— abre a app (Vídeos) e o clipe entra na Biblioteca.")',
    '    except urllib.error.HTTPError as e:',
    '        detalhe = e.read().decode()[:300]',
    '        print("TOKEN RECUSADO (401): token colado não é igual ao RENDER_TOKEN do Render — copia outra vez, sem espaços, e corre só esta célula (apaga _SM_TOKEN se colaste errado)." if e.code == 401 else f"Servidor recusou: {e.code} {detalhe} — descarrega clipe.mp4 e importa à mão.")',
    '    except Exception as e:',
    '        print("Não consegui enviar (servidor a dormir?):", e, "— espera 1 min e corre só esta célula outra vez, ou importa à mão.")',
  ].join('\n');
}
export function validateVideoInboxNotebook(): boolean {
  const req: VideoRequest = { id: 'vid_9', modelId: 'cogvideox-2b', mode: 'texto', prompt: 'gato a dançar', seconds: 6, resolution: '480p', status: 'enviado', createdAt: 0 };
  const nb = videoRequestNotebook(req, 'https://space-memory-api.onrender.com');
  const semServidor = videoRequestNotebook(req);
  return nb.includes('/video/inbox?') && nb.includes('getpass') && nb.includes('.strip()') && nb.includes('TOKEN RECUSADO (401)') && nb.includes('ENVIADO')
    && nb.includes('requestId=vid_9') && !/smp_[a-z0-9]/i.test(nb)
    && semServidor.includes('Recetor não configurado')
    && JSON.parse(nb).cells.length === 6;
}

/** v389 lote: vários pedidos de vídeo numa só sessão Kaggle/Colab,
 *  token colado UMA vez no início (ou vindo dos Secrets) e reutilizado
 *  em todos os envios. Gera um a um (GPU grátis), cada clipe volta
 *  sozinho à Biblioteca ligado ao seu pedido. */
export function videoBatchNotebook(reqs: VideoRequest[], inboxServerUrl = ''): string {
  const cell = (type: string, src: string) => ({ cell_type: type, metadata: {}, source: src.split('\n').map((l) => l + '\n'), ...(type === 'code' ? { execution_count: null, outputs: [] } : {}) });
  const cells: ReturnType<typeof cell>[] = [
    cell('markdown', `# 🎬 Space Memory Video — lote de ${reqs.length} pedido(s), token uma vez\nCorre **Run All** com GPU grátis + Internet on. O token é **um só para todos**: cola uma vez no início (ou guarda-o nos Kaggle Secrets como **RENDER_TOKEN** e nunca mais colas). Gera um vídeo de cada vez; cada clipe volta sozinho à Biblioteca da app.`),
    cell('code', '!pip -q install -U diffusers transformers accelerate imageio imageio-ffmpeg'),
    cell('code', receiverTokenCell()),
  ];
  reqs.forEach((req, i) => {
    const out = `clipe_${req.id}.mp4`;
    cells.push(cell('markdown', `## ${i + 1}/${reqs.length} — ${req.prompt}`));
    cells.push(cell('code', videoPedidoCode(req)));
    cells.push(cell('code', videoGenCode(req, out)));
    cells.push(cell('code', videoInboxUploadCell(req, inboxServerUrl, out, false)));
  });
  cells.push(cell('markdown', 'Pronto: abre a app (Vídeos) — os clipes entram sozinhos na Biblioteca. Para a sessão para poupar quota.'));
  return JSON.stringify({ cells, metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' } }, nbformat: 4, nbformat_minor: 5 }, null, 2);
}
export function validateVideoBatchNotebook(): boolean {
  const a: VideoRequest = { id: 'vid_a', modelId: 'cogvideox-2b', mode: 'texto', prompt: 'gato na rua', seconds: 3, resolution: '480p', status: 'fila', createdAt: 0 };
  const b: VideoRequest = { id: 'vid_b', modelId: 'cogvideox-2b', mode: 'texto', prompt: 'barco no rio', seconds: 6, resolution: '480p', status: 'fila', createdAt: 0 };
  const nb = videoBatchNotebook([a, b], 'https://space-memory-api.onrender.com');
  const parsed = JSON.parse(nb);
  return parsed.cells.length === 3 + 2 * 4 + 1
    && nb.includes('requestId=vid_a') && nb.includes('requestId=vid_b')
    && nb.includes('clipe_vid_a.mp4') && nb.includes('clipe_vid_b.mp4')
    && (nb.match(/getpass\.getpass/g) || []).length === 1  // só na célula inicial do token; cache _SM_TOKEN serve todos
    && nb.includes('_SM_TOKEN') && nb.includes('RENDER_TOKEN')
    && !/smp_[a-z0-9]/i.test(nb);
}
