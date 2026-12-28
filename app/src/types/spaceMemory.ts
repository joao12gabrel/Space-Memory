export type AppTab = 'chat' | 'images' | 'videos'; // v358 foco Conversa·Imagens·Vídeos (Jogo 3D removido, backup/jogo-3d-v357)

export type RuleScope = 'general' | 'project' | 'chat';

export interface UserRule {
  id: string;
  text: string;
  scope: RuleScope;
  projectId?: string;
  chatId?: string;
  active: boolean;
  source: 'manual' | 'auto';
  createdAt: number;
}

export interface LearnedLesson {
  id: string;
  category: 'preference' | 'feedback' | 'fact' | 'style';
  summary: string;
  context?: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  createdAt: number;
}

export interface MemoryFact {
  id: string;
  label: string;
  value: string;
  category: 'perfil' | 'estilo' | 'ferramenta' | 'projeto';
  projectId?: string;
  source: 'auto' | 'manual';
  updatedAt: number;
}

export interface MemoryProfile {
  workStyle: string[];
  preferredStack: string[];
  facts: MemoryFact[];
  updatedAt: number;
}

export interface VideoKeyframe {
  timeLabel: string;
  dataUrl: string;
}

export interface ChatAttachment {
  id: string;
  name: string;
  kind: 'image' | 'file' | 'video';
  mimeType: string;
  size: number;
  dataUrl?: string;
  textContent?: string;
  transcriptText?: string;
  videoFrames?: VideoKeyframe[];
  durationSec?: number;
  width?: number;
  height?: number;
}

export interface WebSource {
  title: string;
  url: string;
  snippet: string;
  fullContent?: string;
  date: string;
  origin?: string;
  imageUrl?: string; license?: string; attribution?: string; // v257 fontes de jogo
}

export interface WebPreviewItem {
  id: string;
  kind: 'youtube' | 'website' | 'google';
  url: string;
  title: string;
  authorOrDomain: string;
  embedUrl?: string;
  thumbnailUrl?: string;
  frameUrls?: string[]; // v247 fotogramas publicos leves (URLs, sem guardar video)
  extractedText: string;
  transcript?: string;
  contextSummary?: string;
  readStatus: 'full' | 'partial' | 'metadata';
  fetchedAt: number;
}

export interface TutorialSuggestion { kind: 'youtube' | 'tiktok' | 'instagram' | 'web'; label: string; url: string; }
export interface AnswerTask { text: string; due?: string; }
export interface AnswerChart { title: string; points: { label: string; value: number }[]; }

export interface AnswerQuality {
  confidence: number;
  level: 'alta' | 'média' | 'baixa';
  basis: string;
  facts: string[];
  assumptions: string[];
  followUps: string[];
  researchPrompt: string;
  clarificationQuestion?: string;
  needsClarification?: boolean;
  tutorials?: TutorialSuggestion[];
  tasks?: AnswerTask[];
  chart?: AnswerChart | null;
}

export interface MessageFeedback {
  vote: 'up' | 'mid' | 'down'; // v270 mais ou menos
  note?: string;
  savedAt: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  attachments?: ChatAttachment[];
  quote?: { id: string; role: 'user' | 'assistant'; excerpt: string; content?: string };
  sources?: WebSource[];
  previews?: WebPreviewItem[];
  searchNote?: string;
  quality?: AnswerQuality;
  providerLabel?: string;
  feedback?: MessageFeedback;
  pinned?: boolean; // chat-melhorias-v430 fixar mensagem
  generatedImage?: {
    id: string;
    url: string;
    prompt: string;
    mode: ImageGenerationMode;
    projectId: string;
    folderName?: string; // v262 etiqueta da pasta no preview do chat
    // antes-depois-download-exato-v182: antes p/ comparar no chat.
    originalUrl?: string;
    // v339 imagem no chat: candidatas reais e escolha da pessoa.
    provider?: string; width?: number; height?: number;
    licensedFallback?: boolean; saved?: boolean; state?: 'gerando'|'pronta'|'erro'; // v398 estado bolha chat
    queueRequestId?: string; engine?: 'flux'|'kaggle'|'ambas'; // chat-imagem-obrigatoria-v428 SDXL pendente no chat
    candidates?: Array<{ id: string; url: string; prompt: string; provider: string; width: number; height: number; licensedFallback?: boolean; saved?: boolean; best?: boolean; reason?: string; tags?: string[]; validation?: { status: 'matches' | 'mismatch' | 'unverified'; score?: number; missing: string[]; note: string; at: number } }>; // v340
  };
  // chat-audio-v478: musica/narracao pedida no chat, cartao de audio
  generatedAudio?: {
    id: string;
    kind: 'musica' | 'narracao';
    title: string;
    motor: string;
    licenca: string;
    state: 'fila' | 'pronto';
    requestId?: string;
    url?: string;
  };
  // chat-video-estudio-v478: video pedido no chat, cartao na conversa
  generatedVideo?: {
    id: string; title: string; modelId: string; seconds: number;
    aspect: string; requestId?: string; url?: string;
  };
  projectAction?: {
    projectId: string;
    projectName: string;
    action: 'created' | 'switched';
  };
  // chat-galeria-tarefas-v175: resultado da camada de tarefa chat↔galeria
  // (passos executados, fotos envolvidas e próximos pedidos clicáveis).
  galleryTask?: {
    title: string;
    steps: string[];
    items: Array<{ id: string; name: string; url: string; projectId: string; originalUrl?: string }>; // antes-depois-download-exato-v182
    suggestions: string[];
  };
  // ideias-jogo-sprites-assets-chat-v199: próximos pedidos clicáveis
  // (ideias de jogo/sprites/assets executáveis com um toque).
  suggestions?: string[];
  // chat-ab-dual-v409: A = uma IA, B = Dual; a escolha treina a
  // preferência de rota por tipo de pergunta (ver services/chatAb).
  abTest?: {
    prompt: string;
    tier: 'simple' | 'medium' | 'complex';
    a: { content: string; providerLabel: string };
    b: { content: string; providerLabel: string };
    winner?: 'single' | 'dual';
  };
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  conversations?: Conversation[];
  activeConversationId?: string;
  memorySummary?: string;
  topicKeywords?: string[];
  icon?: string; color?: string; topic?: string; skillSummary?: string; // chat-limpo-projeto-automatico-v208
}

export type ImageGenerationMode = 'real' | 'code';

export type BlendMode = 'source-over' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten';

export interface EditorLayer {
  id: string;
  name: string;
  type: 'image' | 'paint' | 'text' | 'object';
  visible: boolean;
  opacity: number;
  blendMode: BlendMode;
  dataUrl?: string;
  text?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  scale?: number;
  rotation?: number;
  fontSize?: number;
  color?: string;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  hueRotate?: number;
  blur?: number;
  sourcePrompt?: string;
  locked?: boolean; // camadas-imagem-multiplas-v154
  tintColor?: string; // editor-recolorir-camada-v160: pintar só esta camada
  tintStrength?: number; // 0..1 intensidade da pintura
  shadow?: number; // contorno/brilho da camada (px)
  flipH?: boolean;
  fontFamily?: string; // auditoria-abas-v168: fonte do texto
  textOutline?: boolean; // auditoria-abas-v168: contorno do texto liga/desliga
  textStyle?: string; // estilos-texto-v169: normal/classico/neon/ouro/3d/caixa/cinema…
  fontWeight?: number; // estilos-texto-v169
  fontStyle?: 'normal' | 'italic'; // estilos-texto-v169
  letterSpacing?: number; // estilos-texto-v169 (px)
  textAlign?: 'left' | 'center' | 'right'; // estilos-texto-v169
}

export interface ImageAdjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  effect: 'none' | 'grayscale' | 'sepia' | 'invert' | 'blur' | 'vignette' | 'vivid' | 'warm' | 'cool' | 'noir' | 'pastel' | 'dramatic' | 'fade' | 'neon'; // filtros-v160
  rotation: number;
  flipH: boolean;
  temperature?: number; // auditoria-abas-v168: -50 frio .. +50 quente
  // editor-avancado-v180: curvas/níveis/nitidez/intensidade do filtro rápido
  effectIntensity?: number; // 0..100 (100 = filtro rápido a sério)
  sharpness?: number; // 0..100 nitidez real (unsharp)
  levelsBlack?: number; // 0..200 ponto preto
  levelsWhite?: number; // 55..255 ponto branco
  levelsGamma?: number; // % meios-tons (100 = neutro)
  curveShadows?: number; // -50..50
  curveMidtones?: number; // -50..50
  curveHighlights?: number; // -50..50
}

export interface ObjectBox { label:string; labelPt?:string; parts?:string[]; colors?:string[]; confidence?:number; layerRole?:string; box:{x:number;y:number;w:number;h:number}; }
export interface GalleryItem {
  id: string;
  projectId?: string;
  prompt: string;
  // v134: nome dado pelo João (pesquisável) + título/significado percebidos pela visão.
  name?: string;
  visionTitle?: string;
  meaning?: string;
  mode: ImageGenerationMode;
  provider: string;
  imageUrl: string;
  svgCode?: string;
  createdAt: number;
  width: number;
  height: number;
  layers?: EditorLayer[];
  // v138: dimensões reais da tela do editor (proporção original preservada).
  editorWidth?: number;
  editorHeight?: number;
  adjustments?: ImageAdjustments;
  feedback?: 'ok' | 'nok';
  feedbackNote?: string;
  // v144: feedback específico da remoção de fundo (método/sujeito/tolerância)
  // guardado como lição para melhorar a próxima remoção.
  bgRemovalFeedback?: { vote: 'ok' | 'nok'; method: 'leve-cor' | 'ia-pesada' | 'u2netp' | 'poof'; subject?: string; color?: string; tolerance?: number; coverage?: number; note?: string; at: number };
  pinned?: boolean;
  // v95: aprendizagem por imagem externa (ex.: gerada no Meta AI e importada).
  sourceKind?: 'generated' | 'external' | 'meta-ai' | 'imported';
  originalFileName?: string;
  description?: string;
  recreationPrompt?: string;
  tags?: string[];
  style?: string;
  composition?: string;
  colors?: string[];
  objects?: string[];
  objectBoxes?: ObjectBox[];
  context?: string;
  visionProvider?: string;
  learnedAt?: number;
  learningStatus?: 'pending' | 'learned' | 'error';
  learningError?: string;
  sourceUrl?: string;
  creator?: string;
  license?: string;
  attribution?: string;
  visionValidation?: { right: string[]; wrong: string[]; note?: string; validatedAt: number };
  captchaAnnotations?: Array<{ id:string; x:number; y:number; label:string; aiGuess:string; correct:boolean; prompt:string; createdAt:number }>;
  // v119: desenho manual/trace + antes/depois + swipe feedback.
  originalUrl?: string;
  drawingGuess?: string;
  swipeReviewedAt?: number;
  // v130: bancos stock (Pexels/Pixabay/Unsplash) — uso pessoal/edição, fora de dataset/treino IA.
  trainingExcluded?: boolean;
}

export type ReasoningMode = 'basic' | 'medium' | 'super';

export type ChatProviderPreference = 'auto' | 'gemma' | 'render' | 'groq' | 'openrouter' | 'gemini' | 'sambanova' | 'cohere' | 'zro' | 'nvidia' | 'ollama' | 'custom' | 'slm' | 'local'; // slm-api-v184

export type FreeImageEngineId = 'cloudflare'; // ponte-cloudflare-v406 única rota

export interface AppSettings {
  userName: string;
  providerPreference: ChatProviderPreference;
  groqKey: string;
  groqModel: string;
  openRouterKey: string;
  openRouterModel: string;
  geminiKey: string;
  gemmaModel: string;
  sambaNovaKey: string;
  cohereKey: string;
  zroKey: string;
  nvidiaKey: string;
  nvidiaModel: string;
  metaImageKey: string;
  metaImageEnabled: boolean;
  imageGenerationEnabled: boolean; // interruptor-imagem-v444: ligado por defeito (FLUX/a nossa/Ambas); desligado = só referências licenciadas, em todos os caminhos
  imageGenerationChoiceMade?: boolean; // v444: true só quando a pessoa mexeu no interruptor (migração do defeito antigo)
  metaImageMode: 'after-free' | 'meta-first';
  metaImageConfirmEach: boolean;
  renderApiUrl: string;
  renderToken: string; // v242 token mascarado por pessoa, so no cofre
  renderAdminToken: string; // v242 admin Render, so no cofre
  ollamaUrl: string;
  ollamaModel: string;
  customEndpointUrl: string;
  customEndpointKey: string;
  customEndpointModel: string;
  // v184: SLM local/API do Joao (ex.: SLM4ALL-v1 servido por ele,
  // OpenAI-compatível). Chave só neste aparelho, fora dos backups.
  slmEnabled: boolean;
  slmEndpointUrl: string;
  slmApiKey: string;
  slmModel: string;
  githubToken: string;
  githubRepo: string;
  kaggleUsername: string;
  kaggleKey: string;
  kaggleDatasetSlug: string;
  kaggleLastTestAt?: string;
  kaggleLastTestOk?: boolean;
  kaggleLastTransferAt?: string;
  kaggleLastTransferStatus?: string;
  hfToken: string;
  aiHordeKey: string;
  // v130: chaves grátis opcionais de bancos de imagens (só neste aparelho, fora dos backups).
  pexelsKey: string;
  pixabayKey: string;
  unsplashKey: string;
  // v148: Poof opcional (100 créditos grátis/mês), só neste aparelho.
  poofKey: string;
  rawgKey: string; // v257 RAWG opcional, so neste aparelho/cofre
  serpApiKey: string; // v289 SerpApi opcional, so neste aparelho/cofre
  agnesKey: string; // agnes-video-nuvem-v475 chave gratuita Agnes AI, so neste aparelho/cofre
  giantBombKey: string;
  polyPizzaKey: string; // v325 Poly Pizza opcional (modelos GLB CC0), so neste aparelho/cofre // v324 Giant Bomb opcional (conceitos/mecanicas), so neste aparelho/cofre
  webSearchEnabled: boolean;
  reasoningMode: ReasoningMode;
  saveGemmaDualAi: boolean;
  autoLearnEnabled: boolean;
  // v132: estudo diário limitado de datasets licenciados CC (nunca stock).
  datasetStudyEnabled: boolean;
  imagePriority: FreeImageEngineId[];
  cloudflareWorkerUrl: string; // ponte-cloudflare-v406 URL do Worker do Joao (não é segredo)
}

export interface AutoTestResult {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
  durationMs: number;
}

export interface SpaceMemoryBackup {
  version: number;
  exportedAt: string;
  activeProjectId: string;
  projects: Project[];
  rules: UserRule[];
  lessons: LearnedLesson[];
  memoryProfile?: MemoryProfile;
  gallery: GalleryItem[];
  settings: Partial<AppSettings>;
}
