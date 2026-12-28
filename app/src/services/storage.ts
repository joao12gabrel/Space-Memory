import {
  AppSettings,
  ChatMessage,
  Conversation,
  FreeImageEngineId,
  GalleryItem,
  LearnedLesson,
  MemoryProfile,
  Project,
  RuleScope,
  SpaceMemoryBackup,
  UserRule,
} from '../types/spaceMemory';
import { mergeSeededLessons } from './seededLessons';
import { mergeSecrets, rememberSecrets, saveSecretsToVault, stripSecrets } from './keyVault'; // xss-csp-cofre-chaves-token-pessoa-v242
import { buildSelfEvalPack, exportSelfEvalJsonl, FREE_DATASET_CATALOG } from './distillation';

const STORAGE_KEYS = {
  PROJECTS: 'sm_projects_v2',
  ACTIVE_PROJECT: 'sm_active_project_v2',
  RULES: 'sm_rules_v2',
  LESSONS: 'sm_lessons_v2',
  MEMORY_PROFILE: 'sm_memory_profile_v1',
  GALLERY: 'sm_gallery_v2',
  SETTINGS: 'sm_settings_v2',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  userName: '', // v239: sem nome pessoal por omissao
  providerPreference: 'auto',
  groqKey: '',
  groqModel: 'openai/gpt-oss-120b', // v136 Llama saiu do Groq free (404)
  openRouterKey: '',
  openRouterModel: 'nvidia/nemotron-3-ultra-550b-a55b:free',
  geminiKey: '',
  gemmaModel: 'gemma-4-31b-it',
  sambaNovaKey: '',
  cohereKey: '',
  zroKey: '',
  nvidiaKey: '',
  nvidiaModel: 'auto',
  metaImageKey: '',
  metaImageEnabled: false,
  imageGenerationEnabled: true, imageGenerationChoiceMade: false, // interruptor-imagem-v444: geração ligada por defeito, como já funcionava na prática
  metaImageMode: 'after-free',
  metaImageConfirmEach: true,
  renderApiUrl: '', // v239: servidor pessoal nao vem ligado para outra pessoa
  renderToken: '', renderAdminToken: '',
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: 'llama3.2',
  customEndpointUrl: '',
  customEndpointKey: '',
  customEndpointModel: 'auto',
  slmEnabled: false,
  slmEndpointUrl: '',
  slmApiKey: '',
  slmModel: 'SLM4ALL-v1',
  githubToken: '',
  githubRepo: '', // v239: repo de outra pessoa nao vem por omissao
  kaggleUsername: '',
  kaggleKey: '',
  kaggleDatasetSlug: 'space-memory-training',
  kaggleLastTestAt: '',
  kaggleLastTestOk: false,
  kaggleLastTransferAt: '',
  kaggleLastTransferStatus: '',
  hfToken: '',
  aiHordeKey: '',
  pexelsKey: '',
  pixabayKey: '',
  unsplashKey: '',
  poofKey: '',
  rawgKey: '',
  serpApiKey: '',
  agnesKey: '',
  giantBombKey: '',
  polyPizzaKey: '',
  webSearchEnabled: true,
  reasoningMode: 'medium',
  saveGemmaDualAi: true,
  autoLearnEnabled: true,
  datasetStudyEnabled: true,
  imagePriority: ['cloudflare'], // ponte-cloudflare-v406 única rota
  cloudflareWorkerUrl: 'https://space-memory-ponte.creatorpiano.workers.dev', // pré-preenchido v406
};

export function createDefaultConversation(
  title = 'Conversa geral',
  messages: ChatMessage[] = []
): Conversation {
  const now = Date.now();
  return {
    id: `conv_${now}_${Math.random().toString(36).slice(2, 6)}`,
    title,
    createdAt: now,
    updatedAt: now,
    messages,
  };
}


// --- Validação defensiva (batch A): dados locais/importados são entrada
// não confiável. Nada de spread cego: tipos, enums, URLs e tamanhos são
// verificados campo a campo; chaves futuras/desconhecidas são descartadas.
export const STORAGE_WARNING_EVENT = 'sm-storage-warning';
export function warnStorage(message: string): void {
  try {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(STORAGE_WARNING_EVENT, { detail: message }));
  } catch { /* aviso é best-effort */ }
}
const isRecord = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const asStr = (v: unknown, max = 2000): string => (typeof v === 'string' ? v.slice(0, max) : '');
const asNum = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const asBool = (v: unknown, fallback = false): boolean => (typeof v === 'boolean' ? v : fallback);
const asStrArray = (v: unknown, maxItems = 40, maxLen = 240): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').map((x) => x.slice(0, maxLen)).slice(0, maxItems) : [];
const asId = (v: unknown, fallback: string): string => {
  const id = asStr(v, 120).trim();
  return /^[A-Za-z0-9][A-Za-z0-9_.:-]*$/.test(id) ? id : fallback;
};
export function isSafeMediaUrl(v: unknown): v is string {
  if (typeof v !== 'string' || !v || v.length > 12_000_000) return false;
  if (/^data:image\/(png|jpe?g|webp|gif|bmp);base64,[A-Za-z0-9+/=\s]+$/i.test(v)) return true;
  if (/^blob:/i.test(v)) return true;
  try {
    const u = new URL(v, 'https://space-memory.invalid/');
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch { return false; }
}
function validateAttachment(raw: unknown, idx: number): ChatMessage['attachments'] extends Array<infer T> | undefined ? T | null : never {
  if (!isRecord(raw)) return null as never;
  const kind = raw.kind === 'image' || raw.kind === 'video' || raw.kind === 'file' ? raw.kind : null;
  if (!kind) return null as never;
  const dataUrl = isSafeMediaUrl(raw.dataUrl) ? raw.dataUrl : undefined;
  if (kind === 'image' && !dataUrl) return null as never;
  const frames = Array.isArray(raw.videoFrames)
    ? raw.videoFrames.filter(isRecord).map((f) => ({ timeLabel: asStr(f.timeLabel, 40), dataUrl: isSafeMediaUrl(f.dataUrl) ? f.dataUrl : '' })).filter((f) => f.dataUrl).slice(0, 8)
    : undefined;
  return {
    id: asId(raw.id, `att_restored_${idx}`), name: asStr(raw.name, 240) || 'anexo', kind,
    mimeType: asStr(raw.mimeType, 120) || 'application/octet-stream',
    size: Math.max(0, Math.min(100_000_000, asNum(raw.size))),
    dataUrl, textContent: asStr(raw.textContent, 200_000) || undefined,
    transcriptText: asStr(raw.transcriptText, 200_000) || undefined,
    videoFrames: frames?.length ? frames : undefined,
    durationSec: asNum(raw.durationSec) || undefined,
    width: asNum(raw.width) || undefined, height: asNum(raw.height) || undefined,
  } as never;
}
function validateSource(raw: unknown): ChatMessage['sources'] extends Array<infer T> | undefined ? T | null : never {
  if (!isRecord(raw)) return null as never;
  let url = '';
  try { const u = new URL(asStr(raw.url, 2000)); if (u.protocol === 'https:' || u.protocol === 'http:') url = u.toString(); } catch { /* inválida */ }
  if (!url) return null as never;
  return {
    title: asStr(raw.title, 300) || url, url, snippet: asStr(raw.snippet, 2000),
    fullContent: asStr(raw.fullContent, 20_000) || undefined,
    // Data = quando a app consultou a fonte; nunca inventar data de publicação.
    date: /^\d{2}\/\d{2}\/\d{4}$/.test(asStr(raw.date, 20)) ? asStr(raw.date, 20) : '',
    origin: asStr(raw.origin, 120) || undefined,
  } as never;
}
export function validateMessage(raw: unknown, idx = 0): ChatMessage | null {
  if (!isRecord(raw)) return null;
  if (raw.role !== 'user' && raw.role !== 'assistant') return null;
  const content = asStr(raw.content, 200_000);
  const attachments = Array.isArray(raw.attachments)
    ? raw.attachments.map(validateAttachment).filter(Boolean).slice(0, 4) as ChatMessage['attachments']
    : undefined;
  if (!content && !attachments?.length) return null;
  const sources = Array.isArray(raw.sources) ? raw.sources.map(validateSource).filter(Boolean).slice(0, 12) as ChatMessage['sources'] : undefined;
  const quote = isRecord(raw.quote) && (raw.quote.role === 'user' || raw.quote.role === 'assistant')
    ? { id: asId(raw.quote.id, `quote_${idx}`), role: raw.quote.role as 'user' | 'assistant', excerpt: asStr(raw.quote.excerpt, 500), content: asStr(raw.quote.content, 16_000) || undefined }
    : undefined;
  // v399 miniatura chat realmente: generatedImage validado campo a campo
  // (URL imagem segura, tamanhos limitados) — antes era apagado em cada
  // normalizeProject/mutate e a imagem nunca aparecia na bolha do chat.
  // quality/previews continuam fora: qualidade é recalculada na UI.
  const giRaw = isRecord(raw.generatedImage) ? raw.generatedImage : null;
  const giUrl = giRaw && isSafeMediaUrl(giRaw.url) ? giRaw.url : '';
  const giState = (giRaw && (giRaw.state==='gerando'||giRaw.state==='pronta'||giRaw.state==='erro') ? giRaw.state : (giUrl ? 'pronta' : undefined)) as 'gerando'|'pronta'|'erro'|undefined;
  const generatedImage = giRaw && (giUrl || giState) ? {
    id: asId(giRaw.id, `img_restored_${idx}`), url: giUrl,
    prompt: asStr(giRaw.prompt, 2000), mode: giRaw.mode==='code' ? 'code' as const : 'real' as const,
    projectId: asId(giRaw.projectId, ''), folderName: asStr(giRaw.folderName,120)||undefined,
    originalUrl: isSafeMediaUrl(giRaw.originalUrl) ? giRaw.originalUrl : undefined,
    provider: asStr(giRaw.provider,200)||undefined,
    width: asNum(giRaw.width)||undefined, height: asNum(giRaw.height)||undefined,
    licensedFallback: asBool(giRaw.licensedFallback)||undefined,
    saved: asBool(giRaw.saved)||undefined, state: giState,
    candidates: Array.isArray(giRaw.candidates) ? giRaw.candidates.filter(isRecord).filter(c=>isSafeMediaUrl(c.url)).slice(0,4).map((c,ci)=>({
      id: asId(c.id,`cand_${idx}_${ci}`), url: c.url as string, prompt: asStr(c.prompt,2000),
      provider: asStr(c.provider,200)||'Motor real', width: asNum(c.width,512), height: asNum(c.height,512),
      licensedFallback: asBool(c.licensedFallback)||undefined, saved: asBool(c.saved)||undefined,
      best: asBool(c.best)||undefined, reason: asStr(c.reason,500)||undefined,
      tags: asStrArray(c.tags,8,60).length?asStrArray(c.tags,8,60):undefined,
    })) : undefined,
  } : undefined;
  return {
    id: asId(raw.id, `msg_restored_${idx}`), role: raw.role, content,
    createdAt: asNum(raw.createdAt, Date.now()), attachments: attachments?.length ? attachments : undefined,
    quote, sources: sources?.length ? sources : undefined,
    searchNote: asStr(raw.searchNote, 500) || undefined,
    providerLabel: asStr(raw.providerLabel, 160) || undefined,
    feedback: isRecord(raw.feedback) && (raw.feedback.vote === 'up' || raw.feedback.vote === 'mid' || raw.feedback.vote === 'down')
      ? { vote: raw.feedback.vote, note: asStr(raw.feedback.note, 1000) || undefined, savedAt: asNum(raw.feedback.savedAt, Date.now()) } : undefined,
    suggestions: asStrArray(raw.suggestions, 8, 240).length ? asStrArray(raw.suggestions, 8, 240) : undefined,
    generatedImage,
    // chat-audio-v478/chat-video-estudio-v478 cartoes validados campo a campo
    generatedAudio: isRecord(raw.generatedAudio) && (raw.generatedAudio.kind==='musica'||raw.generatedAudio.kind==='narracao') ? {
      id: asId(raw.generatedAudio.id, `audio_${idx}`), kind: raw.generatedAudio.kind,
      title: asStr(raw.generatedAudio.title, 500), motor: asStr(raw.generatedAudio.motor, 120),
      licenca: asStr(raw.generatedAudio.licenca, 60),
      state: raw.generatedAudio.state==='pronto' ? 'pronto' as const : 'fila' as const,
      requestId: asStr(raw.generatedAudio.requestId, 120) || undefined,
      url: typeof raw.generatedAudio.url==='string' && raw.generatedAudio.url.startsWith('data:audio') ? raw.generatedAudio.url : undefined,
    } : undefined,
    generatedVideo: isRecord(raw.generatedVideo) ? {
      id: asId(raw.generatedVideo.id, `video_${idx}`), title: asStr(raw.generatedVideo.title, 500),
      modelId: asStr(raw.generatedVideo.modelId, 60), seconds: asNum(raw.generatedVideo.seconds, 0),
      aspect: asStr(raw.generatedVideo.aspect, 20) || '9:16',
      requestId: asStr(raw.generatedVideo.requestId, 120) || undefined,
      url: typeof raw.generatedVideo.url==='string' && raw.generatedVideo.url.startsWith('data:video') ? raw.generatedVideo.url : undefined,
    } : undefined,
  };
}
export function validateProjects(input: unknown): Project[] {
  if (!Array.isArray(input)) return [];
  const seenProjects = new Set<string>();
  const projects: Project[] = [];
  input.slice(0, 200).forEach((raw, pIdx) => {
    if (!isRecord(raw)) return;
    const id = asId(raw.id, `proj_restored_${pIdx}`);
    if (seenProjects.has(id)) return;
    seenProjects.add(id);
    const rawConvs = Array.isArray(raw.conversations) ? raw.conversations : [];
    const seenConvs = new Set<string>();
    const conversations: Conversation[] = [];
    rawConvs.slice(0, 200).forEach((rc, cIdx) => {
      if (!isRecord(rc)) return;
      const cid = asId(rc.id, `conv_${id}_${cIdx}`);
      if (seenConvs.has(cid)) return;
      seenConvs.add(cid);
      const seenMsgs = new Set<string>();
      const messages = (Array.isArray(rc.messages) ? rc.messages : [])
        .map(validateMessage).filter((m): m is ChatMessage => Boolean(m))
        .filter((m) => !seenMsgs.has(m.id) && (seenMsgs.add(m.id), true));
      conversations.push({
        id: cid, title: asStr(rc.title, 160).trim() || (cIdx === 0 ? 'Conversa geral' : `Conversa ${cIdx + 1}`),
        createdAt: asNum(rc.createdAt, asNum(raw.createdAt, Date.now())),
        updatedAt: asNum(rc.updatedAt, asNum(raw.updatedAt, Date.now())), messages,
      });
    });
    if (!conversations.length) {
      const messages = (Array.isArray(raw.messages) ? raw.messages : []).map(validateMessage).filter((m): m is ChatMessage => Boolean(m));
      conversations.push({ id: `conv_${id}_geral`, title: 'Conversa geral', createdAt: asNum(raw.createdAt, Date.now()), updatedAt: asNum(raw.updatedAt, Date.now()), messages });
    }
    const active = conversations.find((c) => c.id === raw.activeConversationId) ?? conversations[0];
    projects.push({
      id, name: asStr(raw.name, 160).trim() || 'Projeto', createdAt: asNum(raw.createdAt, Date.now()),
      updatedAt: asNum(raw.updatedAt, Date.now()), messages: active.messages, conversations,
      activeConversationId: active.id, memorySummary: asStr(raw.memorySummary, 1000) || undefined,
      topicKeywords: asStrArray(raw.topicKeywords, 20, 80),
      icon: asStr(raw.icon, 8) || undefined, color: /^#[0-9a-f]{6}$/i.test(asStr(raw.color, 20)) ? asStr(raw.color, 20) : undefined,
      topic: asStr(raw.topic, 80) || undefined, skillSummary: asStr(raw.skillSummary, 1000) || undefined, // v208
    });
  });
  return projects;
}
export function normalizeProject(project: Project): Project {
  const validated = validateProjects([project]);
  if (validated.length) return validated[0];
  const now = Date.now();
  const conv: Conversation = { id: 'conv_geral', title: 'Conversa geral', createdAt: now, updatedAt: now, messages: [] };
  return { id: 'geral', name: 'Geral', createdAt: now, updatedAt: now, messages: [], conversations: [conv], activeConversationId: conv.id };
}
export function validateRules(input: unknown): UserRule[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  return input.slice(0, 300).flatMap((raw, i) => {
    if (!isRecord(raw) || !asStr(raw.text, 1000).trim()) return [];
    const id = asId(raw.id, `rule_restored_${i}`);
    if (seen.has(id)) return [];
    seen.add(id);
    const scope: RuleScope = raw.scope === 'project' || raw.scope === 'chat' ? raw.scope : 'general';
    return [{
      id, text: asStr(raw.text, 1000).trim(), scope,
      projectId: scope === 'project' ? asId(raw.projectId, '') || undefined : undefined,
      chatId: scope === 'chat' ? asId(raw.chatId, '') || undefined : undefined,
      active: asBool(raw.active, true), source: raw.source === 'auto' ? 'auto' as const : 'manual' as const,
      createdAt: asNum(raw.createdAt, Date.now()),
    }];
  }).filter((r) => r.scope === 'general' || (r.scope === 'project' ? Boolean(r.projectId) : Boolean(r.chatId)));
}
export function validateLessons(input: unknown): LearnedLesson[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  return input.slice(0, 500).flatMap((raw, i) => {
    if (!isRecord(raw) || !asStr(raw.summary, 2000).trim()) return [];
    const id = asId(raw.id, `lesson_restored_${i}`);
    if (seen.has(id)) return [];
    seen.add(id);
    return [{
      id, summary: asStr(raw.summary, 2000).trim(), context: asStr(raw.context, 4000) || undefined,
      category: (['preference', 'feedback', 'fact', 'style'].includes(String(raw.category)) ? raw.category : 'style') as LearnedLesson['category'],
      sentiment: (['positive', 'negative', 'neutral'].includes(String(raw.sentiment)) ? raw.sentiment : 'neutral') as LearnedLesson['sentiment'],
      createdAt: asNum(raw.createdAt, Date.now()),
    }];
  });
}
export function validateMemoryProfile(input: unknown): MemoryProfile {
  const def = createDefaultMemoryProfile();
  if (!isRecord(input)) return def;
  const facts = Array.isArray(input.facts) ? input.facts.slice(0, 200).flatMap((raw, i) => {
    if (!isRecord(raw) || !asStr(raw.value, 1000).trim()) return [];
    return [{
      id: asId(raw.id, `mem_restored_${i}`), label: asStr(raw.label, 120) || 'Memória',
      value: asStr(raw.value, 1000).trim(),
      category: (['perfil', 'estilo', 'ferramenta', 'projeto'].includes(String(raw.category)) ? raw.category : 'perfil') as MemoryProfile['facts'][number]['category'],
      projectId: asId(raw.projectId, '') || undefined,
      source: raw.source === 'manual' ? 'manual' as const : 'auto' as const,
      updatedAt: asNum(raw.updatedAt, Date.now()),
    }];
  }) : [];
  return {
    workStyle: asStrArray(input.workStyle, 20, 160).length ? asStrArray(input.workStyle, 20, 160) : def.workStyle,
    preferredStack: asStrArray(input.preferredStack, 20, 160), facts,
    updatedAt: asNum(input.updatedAt, def.updatedAt),
  };
}
export function validateGallery(input: unknown): GalleryItem[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const items: GalleryItem[] = [];
  for (const raw of input.slice(0, 1000)) {
    if (!isRecord(raw) || !isSafeMediaUrl(raw.imageUrl)) continue;
    const id = asId(raw.id, '');
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const item = { ...(raw as unknown as GalleryItem) };
    item.id = id;
    item.projectId = asId(raw.projectId, '') || undefined;
    item.prompt = asStr(raw.prompt, 4000);
    item.name = asStr(raw.name, 240) || undefined;
    item.visionTitle = asStr(raw.visionTitle, 300) || undefined;
    item.meaning = asStr(raw.meaning, 2000) || undefined;
    item.mode = raw.mode === 'code' ? 'code' : 'real';
    item.provider = asStr(raw.provider, 240) || 'Galeria';
    item.imageUrl = raw.imageUrl;
    item.originalUrl = isSafeMediaUrl(raw.originalUrl) ? raw.originalUrl : undefined;
    item.svgCode = asStr(raw.svgCode, 500_000) || undefined;
    item.createdAt = asNum(raw.createdAt, Date.now());
    item.width = Math.max(1, Math.min(20000, asNum(raw.width, 768)));
    item.height = Math.max(1, Math.min(20000, asNum(raw.height, 768)));
    item.pinned = asBool(raw.pinned);
    item.feedback = raw.feedback === 'ok' || raw.feedback === 'nok' ? raw.feedback : undefined;
    item.tags = asStrArray(raw.tags, 40, 80);
    item.objects = asStrArray(raw.objects, 60, 120);
    item.colors = asStrArray(raw.colors, 30, 80);
    item.description = asStr(raw.description, 8000) || undefined;
    item.recreationPrompt = asStr(raw.recreationPrompt, 8000) || undefined;
    item.sourceUrl = (() => { try { const u = new URL(asStr(raw.sourceUrl, 2000)); return u.protocol.startsWith('http') ? u.toString() : undefined; } catch { return undefined; } })();
    if (Array.isArray(item.layers)) {
      item.layers = item.layers.filter((l) => isRecord(l) && (!l.dataUrl || isSafeMediaUrl(l.dataUrl))).slice(0, 60) as GalleryItem['layers'];
    } else item.layers = undefined;
    items.push(item);
  }
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export function getActiveConversation(project: Project): Conversation {
  const normalized = normalizeProject(project);
  return (
    normalized.conversations!.find((c) => c.id === normalized.activeConversationId) ??
    normalized.conversations![0]
  );
}

export function getAllProjectMessages(project: Project): ChatMessage[] {
  const normalized = normalizeProject(project);
  return (normalized.conversations || []).flatMap((c) => c.messages);
}

export function deriveConversationTitle(prompt: string): string {
  const clean = prompt.replace(/\s+/g, ' ').trim();
  if (!clean) return 'Conversa geral';
  return clean.length > 36 ? `${clean.slice(0, 35).trim()}…` : clean;
}

export function createDefaultProjects(): Project[] {
  const now = Date.now();
  const baseConv: Conversation = {
    id: 'conv_geral',
    title: 'Conversa geral',
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
  return [
    {
      id: 'geral',
      name: 'Geral',
      createdAt: now,
      updatedAt: now,
      messages: [],
      conversations: [baseConv],
      activeConversationId: baseConv.id,
    },
  ];
}

export function createDefaultRules(): UserRule[] {
  return [
    {
      id: 'rule_pt_pt',
      text: 'Responder sempre em português de Portugal claro e objetivo.',
      scope: 'general',
      active: true,
      source: 'manual',
      createdAt: Date.now(),
    },
  ];
}

export function createDefaultMemoryProfile(): MemoryProfile {
  return {
    workStyle: ['Português de Portugal (pt-PT)', 'Preferência por ferramentas gratuitas'],
    preferredStack: ['Android / Mobile'],
    facts: [],
    updatedAt: Date.now(),
  };
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}


// Migração v71: traz funções/memória/lições/config da app antiga (mesma origem)
// para o design novo, sem apagar nada do telemóvel.
function legacy<T>(key:string, fb:T):T{ return safeParse<T>(localStorage.getItem(key), fb); }
function migrateLegacyOnce():void{
 try{
  if(localStorage.getItem('sm_migrated_v71')) return;
  const providers=legacy<any>('sm_providers',{}); const apiUrl=localStorage.getItem('sm_api_url')||'';
  if(!localStorage.getItem(STORAGE_KEYS.SETTINGS) && (providers.groqKey||providers.openrouterKey||apiUrl)){
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({...DEFAULT_SETTINGS,
      groqKey:providers.groqKey||'', openRouterKey:providers.openrouterKey||providers.openRouterKey||'',
      renderApiUrl:apiUrl||DEFAULT_SETTINGS.renderApiUrl}));
  }
  const lib=legacy<any[]>('sm_library',[]);
  if(!localStorage.getItem(STORAGE_KEYS.GALLERY) && Array.isArray(lib) && lib.length){
    localStorage.setItem(STORAGE_KEYS.GALLERY, JSON.stringify(lib.map((x:any,i:number)=>({
      id:String(x.id||('legacy_'+i)), prompt:String(x.prompt||x.title||'Imagem guardada'),
      mode:x.svgCode?'code':'real', provider:String(x.provider||x.model||'Biblioteca antiga'),
      imageUrl:String(x.imageUrl||x.url||x.dataUrl||x.src||''), svgCode:x.svgCode,
      createdAt:Number(x.createdAt||x.ts||Date.now()), width:Number(x.width||768), height:Number(x.height||768)}))
      .filter((x:any)=>x.imageUrl)));
  }
  const lessons=[...legacy<any[]>('sm_lessons',[]),...legacy<any[]>('sm_harness_lessons',[]),...legacy<any[]>('sm_learnings',[])];
  if(!localStorage.getItem(STORAGE_KEYS.LESSONS) && lessons.length){
    localStorage.setItem(STORAGE_KEYS.LESSONS, JSON.stringify(lessons.map((x:any,i:number)=>({
      id:String(x.id||('legacy_lesson_'+i)), category:'style',
      summary:String(x.summary||x.text||x.lesson||x.content||x).slice(0,500),
      sentiment:'neutral', createdAt:Number(x.createdAt||x.ts||Date.now())})).filter((x:any)=>x.summary)));
  }
  const rules=legacy<any[]>('sm_instructions_v43',[]);
  if(!localStorage.getItem(STORAGE_KEYS.RULES) && Array.isArray(rules) && rules.length){
    localStorage.setItem(STORAGE_KEYS.RULES, JSON.stringify(rules.map((x:any,i:number)=>({
      id:String(x.id||('legacy_rule_'+i)), text:String(x.text||x.rule||x), scope:x.scope||'general',
      projectId:x.projectId, chatId:x.chatId, active:x.active!==false, source:'manual',
      createdAt:Number(x.createdAt||Date.now())}))));
  }
  const memories=legacy<any[]>('sm_memories',[]);
  if(!localStorage.getItem(STORAGE_KEYS.MEMORY_PROFILE) && Array.isArray(memories) && memories.length){
    const def=createDefaultMemoryProfile();
    localStorage.setItem(STORAGE_KEYS.MEMORY_PROFILE, JSON.stringify({...def,
      facts:memories.map((x:any,i:number)=>({id:String(x.id||('legacy_mem_'+i)),label:'Memória',
      value:String(x.text||x.value||x.content||x),category:'perfil',source:'manual',updatedAt:Date.now()}))}));
  }
  localStorage.setItem('sm_migrated_v71','1');
 }catch{/* migração nunca bloqueia a app */}
}
if(typeof window!=='undefined') migrateLegacyOnce();

const pendingWrites = new Map<string, () => void>();
const pendingTimers = new Map<string, number>();

function flushPendingWrite(key: string): void {
  const timer = pendingTimers.get(key);
  if (timer !== undefined) {
    window.clearTimeout(timer);
    pendingTimers.delete(key);
  }
  const task = pendingWrites.get(key);
  if (task) {
    pendingWrites.delete(key);
    task();
  }
}

if (typeof window !== 'undefined') {
  const flushAll = () => {
    for (const key of Array.from(pendingWrites.keys())) {
      flushPendingWrite(key);
    }
  };
  window.addEventListener('pagehide', flushAll);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushAll(); });
  window.addEventListener('beforeunload', flushAll);
}

function scheduleWrite(key: string, writer: () => void, delayMs = 420): void {
  if (typeof window === 'undefined') {
    writer();
    return;
  }
  pendingWrites.set(key, writer);
  const existing = pendingTimers.get(key);
  if (existing !== undefined) {
    window.clearTimeout(existing);
  }
  const timer = window.setTimeout(() => {
    pendingTimers.delete(key);
    const task = pendingWrites.get(key);
    if (!task) return;
    pendingWrites.delete(key);
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void })
      .requestIdleCallback;
    if (ric) {
      ric(() => task(), { timeout: 500 });
    } else {
      task();
    }
  }, delayMs);
  pendingTimers.set(key, timer);
}

function compactProjectsForStorage(projects: Project[]): Project[] {
  return projects.map((p) => ({
    ...p,
    conversations: (p.conversations || []).map((c) => ({
      ...c,
      messages: c.messages.slice(-40).map((m, idx, arr) => {
        // Preserva anexos das últimas 8 mensagens; nas mais antigas remove base64 pesado
        if (idx < arr.length - 8 && m.attachments?.length) {
          return {
            ...m,
            attachments: m.attachments.map((a) => ({
              ...a,
              dataUrl: undefined,
              videoFrames: undefined,
            })),
          };
        }
        return m;
      }),
    })),
  }));
}

function preserveCorruptRaw(key: string, raw: string | null): void {
  if (!raw) return;
  try {
    const backupKey = `${key}_corrupt_backup`;
    if (!localStorage.getItem(backupKey)) localStorage.setItem(backupKey, raw.slice(0, 120_000)); // v268: backup corrupto nao pode comer a quota
  } catch { /* quota: não bloquear arranque */ }
}
export function loadProjects(): Project[] {
  const raw = localStorage.getItem(STORAGE_KEYS.PROJECTS);
  const parsed = safeParse<unknown>(raw, null);
  const projects = validateProjects(parsed);
  if (!projects.length) {
    if (raw && raw !== '[]') preserveCorruptRaw(STORAGE_KEYS.PROJECTS, raw);
    return createDefaultProjects();
  }
  return projects;
}
// v268: conversas completas em IndexedDB (quota grande); localStorage só
// guarda cópia compacta de arranque. Anexos base64 já não enchem a quota
// de ~5MB nem fazem falhar definições/lições/feedback.
const PROJECTS_DB = 'space-memory-projects-v268';
function projectsDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => { try {
    if (typeof indexedDB === 'undefined') return resolve(null);
    const req = indexedDB.open(PROJECTS_DB, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('kv')) req.result.createObjectStore('kv'); };
    req.onsuccess = () => resolve(req.result); req.onerror = () => resolve(null); req.onblocked = () => resolve(null);
  } catch { resolve(null); } });
}
export async function loadProjectsIndexedDb(): Promise<Project[]> {
  const db = await projectsDb(); if (!db) return [];
  return new Promise((resolve) => { try {
    const req = db.transaction('kv', 'readonly').objectStore('kv').get('projects');
    req.onsuccess = () => resolve(validateProjects(req.result)); req.onerror = () => resolve([]);
  } catch { resolve([]); } });
}
export function mergeProjectsByUpdated(primary: Project[], secondary: Project[]): Project[] {
  const byId = new Map<string, Project>();
  validateProjects(secondary).forEach((p) => byId.set(p.id, p));
  const msgCount = (p: Project) => (p.conversations || []).reduce((a, c) => a + c.messages.length, 0);
  validateProjects(primary).forEach((p) => { const old = byId.get(p.id); if (!old || (p.updatedAt || 0) > (old.updatedAt || 0) || ((p.updatedAt || 0) === (old.updatedAt || 0) && msgCount(p) >= msgCount(old))) byId.set(p.id, p); });
  return Array.from(byId.values());
}
export function validateProjectsStorageV268(): boolean {
  const a = [{ id:'g', name:'G', createdAt:1, updatedAt:2, messages:[], conversations:[{id:'c',title:'C',createdAt:1,updatedAt:2,messages:[{id:'m',role:'user',content:'ola',createdAt:1}]}] }] as unknown as Project[];
  return mergeProjectsByUpdated(a, []).length === 1 && compactProjectsForStorage(a)[0].conversations?.[0].messages.length === 1;
}
let projectsSaveQueue: Promise<unknown> = Promise.resolve();
export function saveProjects(projects: Project[]): void {
  const snapshot = projects;
  projectsSaveQueue = projectsSaveQueue.catch(() => undefined).then(async () => {
    let idbOk = false;
    const db = await projectsDb();
    if (db) idbOk = await new Promise<boolean>((resolve) => { try {
      const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(snapshot, 'projects');
      tx.oncomplete = () => resolve(true); tx.onerror = () => resolve(false); tx.onabort = () => resolve(false);
    } catch { resolve(false); } });
    scheduleWrite(STORAGE_KEYS.PROJECTS, () => {
      try { localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(compactProjectsForStorage(snapshot))); }
      catch { try { localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(compactProjectsForStorage(snapshot).slice(0, 3))); } catch { /* IDB guarda completo */ } }
      if (!idbOk) warnStorage('Base local grande indisponível: guardei só cópia compacta das conversas. Exporta um backup nas Definições.');
    });
  });
}
export function loadActiveProjectId(projects: Project[]): string {
  const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_PROJECT);
  if (saved && projects.some((p) => p.id === saved)) return saved;
  return projects[0]?.id ?? 'geral';
}
export function saveActiveProjectId(id: string): void {
  try { localStorage.setItem(STORAGE_KEYS.ACTIVE_PROJECT, id); }
  catch { warnStorage('Não consegui guardar o projeto ativo (armazenamento cheio).'); }
}
export function loadRules(): UserRule[] {
  const rules = validateRules(safeParse<unknown>(localStorage.getItem(STORAGE_KEYS.RULES), []));
  return rules.length ? rules : createDefaultRules();
}
export function saveRules(rules: UserRule[]): void {
  scheduleWrite(STORAGE_KEYS.RULES, () => {
    try { localStorage.setItem(STORAGE_KEYS.RULES, JSON.stringify(rules)); }
    catch { warnStorage('Não consegui guardar as regras (armazenamento cheio).'); }
  });
}
export function loadLessons(): LearnedLesson[] {
  return mergeSeededLessons(validateLessons(safeParse<unknown>(localStorage.getItem(STORAGE_KEYS.LESSONS), [])));
}
export function saveLessons(lessons: LearnedLesson[]): void {
  if (lessons.length > 120) warnStorage(`Tens ${lessons.length} lições; só as 120 mais recentes ficam guardadas no telemóvel. Exporta o pacote Kaggle/backup para não perderes as antigas.`);
  scheduleWrite(STORAGE_KEYS.LESSONS, () => {
    try { localStorage.setItem(STORAGE_KEYS.LESSONS, JSON.stringify(lessons.slice(0, 120))); }
    catch { warnStorage('Não consegui guardar as lições (armazenamento cheio).'); }
  });
}
export function loadMemoryProfile(): MemoryProfile {
  return validateMemoryProfile(safeParse<unknown>(localStorage.getItem(STORAGE_KEYS.MEMORY_PROFILE), {}));
}
export function saveMemoryProfile(profile: MemoryProfile): void {
  scheduleWrite(STORAGE_KEYS.MEMORY_PROFILE, () => {
    try { localStorage.setItem(STORAGE_KEYS.MEMORY_PROFILE, JSON.stringify(profile)); }
    catch { warnStorage('Não consegui guardar a memória (armazenamento cheio).'); }
  });
}

// --- Galeria: tombstones impedem imagens apagadas de ressuscitar via
// IndexedDB/backup/merge; fixadas têm prioridade no teto, com aviso.
export const GALLERY_MAX_ITEMS = 240;
const GALLERY_TOMBSTONES_KEY = 'sm_gallery_tombstones_v1';
export function loadGalleryTombstones(): Set<string> {
  const parsed = safeParse<unknown>(typeof localStorage === 'undefined' ? null : localStorage.getItem(GALLERY_TOMBSTONES_KEY), []);
  const ids = new Set<string>();
  if (Array.isArray(parsed)) for (const x of parsed) {
    const id = isRecord(x) ? asId(x.id, '') : asId(x, '');
    if (id) ids.add(id);
  }
  return ids;
}
export function markGalleryDeleted(ids: string[]): void {
  const clean = ids.map((id) => asId(id, '')).filter(Boolean);
  if (!clean.length) return;
  const existing = safeParse<Array<{ id: string; deletedAt: number }>>(localStorage.getItem(GALLERY_TOMBSTONES_KEY), []);
  const byId = new Map<string, number>();
  (Array.isArray(existing) ? existing : []).forEach((x) => { if (isRecord(x) && asId(x.id, '')) byId.set(asId(x.id, ''), asNum(x.deletedAt, Date.now())); });
  clean.forEach((id) => byId.set(id, Date.now()));
  const list = Array.from(byId.entries()).sort((a, b) => b[1] - a[1]).slice(0, 500).map(([id, deletedAt]) => ({ id, deletedAt }));
  try { localStorage.setItem(GALLERY_TOMBSTONES_KEY, JSON.stringify(list)); }
  catch { warnStorage('Não consegui registar a imagem apagada; ela pode reaparecer ao reabrir. Liberta espaço e apaga outra vez.'); }
}
export function capGalleryItems(items: GalleryItem[], warn = false): GalleryItem[] {
  const tombstones = loadGalleryTombstones();
  const alive = validateGallery(items).filter((g) => !tombstones.has(g.id));
  if (alive.length <= GALLERY_MAX_ITEMS) return alive;
  const pinned = alive.filter((g) => g.pinned);
  const rest = alive.filter((g) => !g.pinned);
  const kept = [...pinned.slice(0, GALLERY_MAX_ITEMS), ...rest.slice(0, Math.max(0, GALLERY_MAX_ITEMS - pinned.length))]
    .sort((a, b) => b.createdAt - a.createdAt);
  if (warn) {
    warnStorage(pinned.length > GALLERY_MAX_ITEMS
      ? `Tens ${pinned.length} imagens fixadas e o limite da galeria é ${GALLERY_MAX_ITEMS}: nem todas cabem. Desafixa ou exporta algumas.`
      : `Galeria no limite de ${GALLERY_MAX_ITEMS} imagens: as mais antigas não fixadas deixam de ficar guardadas. Fixadas foram preservadas.`);
  }
  return kept;
}
function mergeGalleryItem(primary: GalleryItem, secondary: GalleryItem): GalleryItem {
  // v260: a cópia rápida localStorage é compacta (sem camadas/original e às
  // vezes sem píxeis grandes). Ela NÃO pode apagar a cópia completa do
  // IndexedDB ao hidratar. Campos recentes do primary vencem; campos pesados
  // ausentes são recuperados do secondary.
  const fullerUrl = (a?: string, b?: string) => (a && (!b || a.length >= b.length) ? a : b);
  return {
    ...secondary, ...primary,
    imageUrl: fullerUrl(primary.imageUrl, secondary.imageUrl) || primary.imageUrl,
    originalUrl: primary.originalUrl || secondary.originalUrl,
    layers: primary.layers?.length ? primary.layers : secondary.layers,
    adjustments: primary.adjustments || secondary.adjustments,
    svgCode: primary.svgCode || secondary.svgCode,
    description: (primary.description?.length || 0) >= (secondary.description?.length || 0) ? primary.description : secondary.description,
    recreationPrompt: (primary.recreationPrompt?.length || 0) >= (secondary.recreationPrompt?.length || 0) ? primary.recreationPrompt : secondary.recreationPrompt,
    tags: primary.tags?.length ? primary.tags : secondary.tags,
    objects: primary.objects?.length ? primary.objects : secondary.objects,
    objectBoxes: primary.objectBoxes?.length ? primary.objectBoxes : secondary.objectBoxes,
  };
}
export function mergeGalleryItems(primary: GalleryItem[], secondary: GalleryItem[]): GalleryItem[] {
  const byId = new Map<string, GalleryItem>();
  validateGallery(secondary).forEach((item) => byId.set(item.id, item));
  validateGallery(primary).forEach((item) => {
    const old = byId.get(item.id);
    byId.set(item.id, old ? mergeGalleryItem(item, old) : item);
  });
  return capGalleryItems(Array.from(byId.values()));
}
export function validateGalleryMergeStorage(): boolean {
  const full = { id:'x', projectId:'editadas', prompt:'foto', imageUrl:'data:image/png;base64,'+'A'.repeat(5000), originalUrl:'data:image/png;base64,orig', layers:[{id:'l',name:'carro',type:'image',visible:true,opacity:1,blendMode:'source-over',dataUrl:'data:image/png;base64,layer'}], createdAt:2 } as unknown as GalleryItem;
  const compact = { ...full, name:'Foto nova', imageUrl:'https://example.com/thumb.jpg', originalUrl:undefined, layers:undefined } as GalleryItem;
  const merged = mergeGalleryItems([compact],[full])[0];
  return merged?.name==='Foto nova' && merged.imageUrl.length>4000 && !!merged.originalUrl && merged.layers?.[0]?.name==='carro';
}
/** Aprendizagem por visão só pode tocar campos de aprendizagem — nunca
 * nome/prompt/píxeis/projeto/fixada/feedback/fonte da imagem atual. */
export function mergeImageLearningFields(current: GalleryItem, learned: GalleryItem): GalleryItem {
  return {
    ...current,
    visionTitle: learned.visionTitle, meaning: learned.meaning, description: learned.description,
    recreationPrompt: learned.recreationPrompt, tags: learned.tags, style: learned.style,
    composition: learned.composition, colors: learned.colors, objects: learned.objects,
    objectBoxes: learned.objectBoxes, context: learned.context, visionProvider: learned.visionProvider,
    learnedAt: learned.learnedAt, learningStatus: learned.learningStatus, learningError: learned.learningError,
  };
}
export function loadGallery(): GalleryItem[] {
  return capGalleryItems(validateGallery(safeParse<unknown>(localStorage.getItem(STORAGE_KEYS.GALLERY), [])));
}
const GALLERY_DB = 'space-memory-gallery-v94';
function galleryDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(GALLERY_DB, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('items')) req.result.createObjectStore('items', { keyPath: 'id' }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
}
export async function loadGalleryIndexedDb(): Promise<GalleryItem[]> {
  const db = await galleryDb(); if (!db) return [];
  return new Promise((resolve) => {
    try {
      const req = db.transaction('items', 'readonly').objectStore('items').getAll();
      req.onsuccess = () => resolve(capGalleryItems(validateGallery(req.result)));
      req.onerror = () => resolve([]);
    } catch { resolve([]); }
  });
}
async function saveGalleryIndexedDb(items: GalleryItem[]): Promise<boolean> {
  const db = await galleryDb(); if (!db) return false;
  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction('items', 'readwrite'); const store = tx.objectStore('items');
      store.clear(); items.forEach((item) => store.put(item));
      tx.oncomplete = () => resolve(true); tx.onerror = () => resolve(false); tx.onabort = () => resolve(false);
    } catch { resolve(false); }
  });
}
export const galleryStorageVersion = 'galeria-indexeddb-merge-fila-v260';
function compactGalleryForLocalCopy(items: GalleryItem[], maxDataUrl = 450_000): GalleryItem[] {
  return items.map((item) => ({
    ...item,
    imageUrl: item.imageUrl?.startsWith('data:') && item.imageUrl.length > maxDataUrl ? '' : item.imageUrl,
    originalUrl: item.originalUrl?.startsWith('data:') ? undefined : item.originalUrl,
    layers: undefined, adjustments: undefined, svgCode: undefined,
    description: item.description?.slice(0, 500), recreationPrompt: item.recreationPrompt?.slice(0, 500),
  })).filter((item) => item.imageUrl);
}
export function validateGalleryStorageCompaction(): boolean {
  const huge = 'data:image/png;base64,' + 'A'.repeat(600_000);
  const out = compactGalleryForLocalCopy([{ id: 'x', projectId: 'geral', prompt: 'x', imageUrl: huge, originalUrl: huge, createdAt: 1 } as GalleryItem]);
  return out.length === 0;
}
let gallerySaveQueue: Promise<unknown> = Promise.resolve();
let gallerySaveGeneration = 0;
export function saveGallery(items: GalleryItem[]): void {
  const capped = capGalleryItems(items, true);
  const generation = ++gallerySaveGeneration;
  // v260: gravações IndexedDB serializadas. Sem isto, duas gravações rápidas
  // (editar -> mover -> feedback) podiam terminar fora de ordem e a antiga
  // apagar a nova. Só a geração mais recente escreve a cópia rápida.
  gallerySaveQueue = gallerySaveQueue.catch(() => undefined).then(async () => {
  const idbOk = await saveGalleryIndexedDb(capped);
  if (generation !== gallerySaveGeneration) return;
  {
    scheduleWrite(STORAGE_KEYS.GALLERY, () => {
      for (const [n, maxDataUrl] of [[capped.length, 450_000], [40, 300_000], [24, 180_000], [12, 90_000], [0, 0]] as const) {
        try {
          const copy = n === 0 ? [] : compactGalleryForLocalCopy(capped.slice(0, n), maxDataUrl);
          localStorage.setItem(STORAGE_KEYS.GALLERY, JSON.stringify(copy));
          if (!idbOk && capped.length) warnStorage('A galeria completa não coube na base local (IndexedDB). Mantive uma cópia reduzida; exporta um backup.');
          return;
        } catch { /* tenta cópia mais leve */ }
      }
      if (!idbOk) warnStorage('Não consegui guardar a galeria (armazenamento cheio). Exporta um backup.');
    });
  }
  });
}

// --- Definições: validação completa; importação de backup só aceita
// preferências inofensivas (nunca endpoints, rotas, chaves ou Meta off).
const PROVIDER_PREFS = ['auto', 'gemma', 'render', 'groq', 'openrouter', 'gemini', 'sambanova', 'cohere', 'zro', 'nvidia', 'ollama', 'custom', 'slm', 'local'];
function safeEndpoint(v: unknown, fallback: string): string {
  const raw = asStr(v, 500).trim();
  if (!raw) return fallback;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return fallback;
    if (u.username || u.password) return fallback;
    return raw.replace(/\/$/, '');
  } catch { return fallback; }
}
export function sanitizeSettings(input: unknown): AppSettings {
  const p: Record<string, unknown> = isRecord(input) ? input : {};
  const str = (key: keyof AppSettings, max = 500) => asStr(p[key], max);
  const validEngines: FreeImageEngineId[] = ['cloudflare']; // ponte-cloudflare-v406 migra prioridades antigas
  const priority = Array.isArray(p.imagePriority)
    ? Array.from(new Set(p.imagePriority.filter((e): e is FreeImageEngineId => validEngines.includes(e as FreeImageEngineId))))
    : [];
  const groqModel = str('groqModel', 160);
  const openRouterModel = str('openRouterModel', 200);
  return {
    userName: str('userName', 80).trim(),
    providerPreference: (PROVIDER_PREFS.includes(String(p.providerPreference)) ? p.providerPreference : 'auto') as AppSettings['providerPreference'],
    groqKey: str('groqKey'), groqModel: !groqModel || /^llama-3\.[13]-/.test(groqModel) ? DEFAULT_SETTINGS.groqModel : groqModel,
    openRouterKey: str('openRouterKey'),
    openRouterModel: !openRouterModel || /muse-ember/i.test(openRouterModel) ? DEFAULT_SETTINGS.openRouterModel : openRouterModel,
    geminiKey: str('geminiKey'), gemmaModel: str('gemmaModel', 120) || DEFAULT_SETTINGS.gemmaModel,
    sambaNovaKey: str('sambaNovaKey'), cohereKey: str('cohereKey'), zroKey: str('zroKey'),
    nvidiaKey: str('nvidiaKey'), nvidiaModel: str('nvidiaModel', 200) || 'auto',
    metaImageKey: str('metaImageKey'), metaImageEnabled: p.metaImageEnabled === true, imageGenerationChoiceMade: p.imageGenerationChoiceMade === true, imageGenerationEnabled: p.imageGenerationChoiceMade === true ? p.imageGenerationEnabled === true : true, // interruptor-imagem-v444 migração: o «false» antigo era defeito nunca escolhido e os caminhos principais geravam FLUX na mesma; só um desligar explícito (v444+) é respeitado
    metaImageMode: p.metaImageMode === 'meta-first' ? 'meta-first' : 'after-free',
    metaImageConfirmEach: p.metaImageConfirmEach !== false,
    renderApiUrl: safeEndpoint(p.renderApiUrl, ''), renderToken: str('renderToken'), renderAdminToken: str('renderAdminToken'),
    ollamaUrl: safeEndpoint(p.ollamaUrl, DEFAULT_SETTINGS.ollamaUrl),
    ollamaModel: str('ollamaModel', 160) || DEFAULT_SETTINGS.ollamaModel,
    customEndpointUrl: safeEndpoint(p.customEndpointUrl, ''), customEndpointKey: str('customEndpointKey'),
    customEndpointModel: str('customEndpointModel', 200) || 'auto',
    slmEnabled: p.slmEnabled === true, slmEndpointUrl: safeEndpoint(p.slmEndpointUrl, ''),
    slmApiKey: str('slmApiKey'), slmModel: str('slmModel', 160) || DEFAULT_SETTINGS.slmModel,
    githubToken: str('githubToken'), githubRepo: /^[\w.-]+\/[\w.-]+$/.test(str('githubRepo', 200)) ? str('githubRepo', 200) : '',
    kaggleUsername: str('kaggleUsername', 120), kaggleKey: str('kaggleKey'),
    kaggleDatasetSlug: /^[\w-]+$/.test(str('kaggleDatasetSlug', 120)) ? str('kaggleDatasetSlug', 120) : DEFAULT_SETTINGS.kaggleDatasetSlug,
    kaggleLastTestAt: str('kaggleLastTestAt', 80) || undefined,
    kaggleLastTestOk: p.kaggleLastTestOk === true,
    kaggleLastTransferAt: str('kaggleLastTransferAt', 80) || undefined,
    kaggleLastTransferStatus: str('kaggleLastTransferStatus', 500) || undefined,
    hfToken: str('hfToken'), aiHordeKey: str('aiHordeKey'),
    pexelsKey: str('pexelsKey'), pixabayKey: str('pixabayKey'), unsplashKey: str('unsplashKey'), poofKey: str('poofKey'), rawgKey: str('rawgKey'), serpApiKey: str('serpApiKey'), agnesKey: str('agnesKey'), giantBombKey: str('giantBombKey'), polyPizzaKey: str('polyPizzaKey'),
    webSearchEnabled: p.webSearchEnabled !== false,
    reasoningMode: (['basic', 'medium', 'super'].includes(String(p.reasoningMode)) ? p.reasoningMode : 'medium') as AppSettings['reasoningMode'],
    saveGemmaDualAi: p.saveGemmaDualAi !== false,
    autoLearnEnabled: p.autoLearnEnabled !== false,
    datasetStudyEnabled: p.datasetStudyEnabled !== false,
    imagePriority: priority.length ? priority : [...DEFAULT_SETTINGS.imagePriority],
    cloudflareWorkerUrl: safeEndpoint(p.cloudflareWorkerUrl, DEFAULT_SETTINGS.cloudflareWorkerUrl),
  };
}
export function loadSettings(): AppSettings {
  const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
  const parsed = safeParse<unknown>(raw, null);
  if (raw && !isRecord(parsed)) preserveCorruptRaw(STORAGE_KEYS.SETTINGS, raw);
  const settings = sanitizeSettings(parsed);
  rememberSecrets(settings); // migracao v242: texto antigo entra no cofre
  return mergeSecrets(settings);
}
/** Flush síncrono: definições (chaves incluídas) ficam gravadas já, sem
 * esperar pelo debounce — fechar a app a seguir não as perde. */
export function saveSettings(settings: AppSettings): boolean {
  flushPendingWrite(STORAGE_KEYS.SETTINGS);
  try {
    const clean = sanitizeSettings(settings);
    rememberSecrets(clean);
    void saveSecretsToVault(clean);
    // v242: localStorage guarda so preferencias; segredos cifrados no cofre.
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(stripSecrets(clean)));
    return true;
  } catch {
    warnStorage('Não consegui guardar as definições/chaves: armazenamento do browser cheio. Liberta espaço e volta a colar as chaves.');
    return false;
  }
}
/** Só preferências inofensivas podem vir de um backup. Endpoints, rotas,
 * modelos, chaves (presentes ou futuras) e desligar a confirmação Meta
 * NUNCA são importados — ficam sempre os valores deste telemóvel. */
export function sanitizeImportedSettings(input: unknown): Partial<AppSettings> {
  if (!isRecord(input)) return {};
  const out: Partial<AppSettings> = {};
  if (typeof input.userName === 'string' && input.userName.trim()) out.userName = input.userName.trim().slice(0, 80);
  if (['basic', 'medium', 'super'].includes(String(input.reasoningMode))) out.reasoningMode = input.reasoningMode as AppSettings['reasoningMode'];
  if (typeof input.webSearchEnabled === 'boolean') out.webSearchEnabled = input.webSearchEnabled;
  if (typeof input.autoLearnEnabled === 'boolean') out.autoLearnEnabled = input.autoLearnEnabled;
  if (typeof input.datasetStudyEnabled === 'boolean') out.datasetStudyEnabled = input.datasetStudyEnabled;
  return out;
}
export function sanitizeBackup(input: unknown): SpaceMemoryBackup | null {
  if (!isRecord(input)) return null;
  const projects = validateProjects(input.projects);
  if (!projects.length) return null;
  const activeProjectId = projects.some((p) => p.id === input.activeProjectId) ? String(input.activeProjectId) : projects[0].id;
  return {
    version: Math.min(3, Math.max(1, Math.floor(asNum(input.version, 3)))),
    exportedAt: asStr(input.exportedAt, 80),
    activeProjectId, projects,
    rules: validateRules(input.rules),
    lessons: validateLessons(input.lessons),
    memoryProfile: isRecord(input.memoryProfile) ? validateMemoryProfile(input.memoryProfile) : undefined,
    gallery: capGalleryItems(validateGallery(input.gallery)),
    settings: sanitizeImportedSettings(input.settings),
  };
}

export function extractRulesFromPrompt(
  text: string,
  activeProjectId: string,
  activeChatId: string
): { text: string; scope: RuleScope }[] {
  const clean = text.trim();
  if (clean.length < 10 || clean.length > 260) return [];

  const clauses = clean
    .split(/(?<=[.!?;\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const triggers = /^(quero que|sempre\b|nunca\b|prefiro\b|responde sempre|evita\b|não uses\b)/i;
  const results: { text: string; scope: RuleScope }[] = [];

  for (const clause of clauses) {
    if (!triggers.test(clause)) continue;

    let scope: RuleScope = 'general';
    if (/(neste projeto|para este projeto|no projeto)/i.test(clause)) {
      scope = 'project';
    } else if (/(nesta conversa|neste chat|agora|só aqui)/i.test(clause)) {
      scope = 'chat';
    }

    const normalized = clause.charAt(0).toUpperCase() + clause.slice(1);
    if (!results.some((r) => r.text.toLowerCase() === normalized.toLowerCase())) {
      results.push({ text: normalized, scope });
    }
  }

  void activeProjectId;
  void activeChatId;
  return results;
}

export function exportFullBackup(
  activeProjectId: string,
  projects: Project[],
  rules: UserRule[],
  lessons: LearnedLesson[],
  gallery: GalleryItem[],
  settings: AppSettings,
  memoryProfile?: MemoryProfile
): SpaceMemoryBackup {
  // Backup nunca leva chaves, endpoints nem preferências de rota/Meta:
  // só preferências inofensivas (a importação volta a filtrar na mesma).
  const { customEndpointKey: _ce, slmApiKey: _slm, ..._rest } = settings;
  void _ce; void _slm; void _rest;
  return {
    version: 3,
    exportedAt: new Date().toISOString(),
    activeProjectId,
    projects: validateProjects(projects),
    rules: validateRules(rules),
    lessons: validateLessons(lessons),
    memoryProfile: memoryProfile ? validateMemoryProfile(memoryProfile) : undefined,
    gallery: capGalleryItems(validateGallery(gallery)),
    settings: sanitizeImportedSettings(settings),
  };
}


// v123: tarefas de imagem para treino (geração/edição/desenho/feedback) e
// auto-evolução texto+imagem: chat/galeria -> feedback -> lições -> exports
// DSPy/Unsloth/Axolotl/Kaggle -> modelo próprio -> volta à app.
export type ImageTrainingTask = 'image_generation' | 'image_editing' | 'drawing' | 'vision_learning' | 'feedback_preference';
export function imageTrainingTask(img: GalleryItem): ImageTrainingTask {
  if ((img.tags || []).includes('desenho-manual')) return 'drawing';
  if (img.originalUrl && img.originalUrl !== img.imageUrl) return 'image_editing';
  if (img.learningStatus === 'learned' || img.sourceKind === 'meta-ai' || img.sourceKind === 'external') return 'vision_learning';
  return 'image_generation';
}
export function imageTrainingRecord(img: GalleryItem) {
  return {
    id: img.id,
    task: imageTrainingTask(img),
    prompt: img.prompt,
    caption: img.recreationPrompt || img.description || img.prompt,
    description: img.description ?? null,
    name: img.name ?? null, vision_title: img.visionTitle ?? null, meaning: img.meaning ?? null, recreation_prompt: img.recreationPrompt ?? null,
    mode: img.mode,
    provider: img.provider,
    project_id: img.projectId ?? 'geral',
    source_kind: img.sourceKind ?? 'generated',
    style: img.style ?? null,
    tags: img.tags ?? [],
    objects: img.objects ?? [],
    object_boxes: img.objectBoxes ?? [],
    colors: img.colors ?? [],
    composition: img.composition ?? null,
    context: img.context ?? null,
    feedback: img.feedback ?? null,
    feedback_note: img.feedbackNote ?? null,
    pinned: Boolean(img.pinned),
    drawing_guess: img.drawingGuess ?? null,
    vision_validation: img.visionValidation ?? null,
    captcha_annotations: img.captchaAnnotations ?? [],
    adjustments: img.adjustments ?? null,
    layers: (img.layers || []).map((l) => ({ name: l.name, type: l.type, visible: l.visible, opacity: l.opacity, blend_mode: l.blendMode, text: l.text ?? null, source_prompt: l.sourcePrompt ?? null })),
    has_before_after: Boolean(img.originalUrl && img.originalUrl !== img.imageUrl),
    before_image_data_url: img.originalUrl?.startsWith('data:') ? img.originalUrl : null,
    after_image_data_url: img.imageUrl.startsWith('data:') ? img.imageUrl : null,
    source_url: img.sourceUrl || (img.imageUrl.startsWith('http') ? img.imageUrl : null),
    license: img.license ?? null,
    attribution: img.attribution ?? null,
    svg_code: img.svgCode ?? null,
    training_use: img.feedback === 'nok' ? 'negative_preference_only' : 'positive_or_unrated',
    score: img.feedback === 'ok' || img.pinned ? 1 : img.feedback === 'nok' ? 0 : 0.5,
    timestamp: new Date(img.createdAt).toISOString(),
  };
}

// v130: imagens de bancos stock ficam fora de qualquer export de treino/dataset.
export function trainableGallery(gallery: GalleryItem[] = []): GalleryItem[] {
  return gallery.filter((g) => !g.trainingExcluded);
}

export function exportPreferencePairs(galleryIn: GalleryItem[] = [], projects: Project[] = []): string {
  const gallery = trainableGallery(galleryIn);
  const lines: string[] = [];
  const approved = gallery.filter((g) => g.feedback === 'ok' || g.pinned);
  const rejected = gallery.filter((g) => g.feedback === 'nok');
  for (const bad of rejected) {
    const good = approved.find((g) => (g.projectId || 'geral') === (bad.projectId || 'geral')) || approved[0];
    lines.push(JSON.stringify({
      type: 'preference_pair_dpo',
      source: 'image_feedback',
      prompt: `Gera/edita uma imagem: ${bad.recreationPrompt || bad.prompt}`,
      chosen: good ? (good.recreationPrompt || good.description || good.prompt) : `Versão corrigida sem: ${bad.feedbackNote || 'o erro rejeitado'}`,
      rejected: `${bad.recreationPrompt || bad.prompt}${bad.feedbackNote ? ` (rejeitada porque: ${bad.feedbackNote})` : ''}`,
      avoid: bad.feedbackNote ?? null,
      task: imageTrainingTask(bad),
    }));
  }
  for (const img of gallery.filter((g) => g.originalUrl && g.originalUrl !== g.imageUrl)) {
    lines.push(JSON.stringify({
      type: 'preference_pair_dpo',
      source: 'before_after_editing',
      prompt: `Edita esta imagem: ${img.feedbackNote || img.prompt}`,
      chosen: `Depois (editada e guardada): ${img.recreationPrompt || img.description || img.prompt}`,
      rejected: `Antes (original por editar): ${img.prompt}`,
      avoid: img.feedback === 'nok' ? (img.feedbackNote ?? null) : null,
      task: 'image_editing',
    }));
  }
  for (const rawProject of projects) {
    const project = normalizeProject(rawProject);
    for (const conv of project.conversations || []) {
      for (let i = 0; i < conv.messages.length - 1; i++) {
        const q = conv.messages[i]; const a = conv.messages[i + 1];
        if (q.role === 'user' && a.role === 'assistant' && a.feedback?.vote === 'down') {
          lines.push(JSON.stringify({
            type: 'preference_pair_dpo', source: 'chat_feedback', prompt: q.content,
            chosen: a.feedback.note ? `Resposta corrigida tendo em conta: ${a.feedback.note}` : 'Resposta direta, correta e sem repetir a pergunta (corrigir a rejeitada).',
            rejected: a.content, avoid: a.feedback.note ?? null, task: 'chat',
          }));
        }
      }
    }
  }
  return lines.join('\n');
}

export function buildSelfEvolutionReport(projects: Project[], lessons: LearnedLesson[], galleryIn: GalleryItem[] = []) {
  const gallery = trainableGallery(galleryIn);
  const byTask = (t: ImageTrainingTask) => gallery.filter((g) => imageTrainingTask(g) === t).length;
  const approved = gallery.filter((g) => g.feedback === 'ok' || g.pinned).length;
  const rejected = gallery.filter((g) => g.feedback === 'nok').length;
  const chatPairs = projects.reduce((n, raw) => n + (normalizeProject(raw).conversations || []).reduce((m, c) => m + c.messages.filter((x) => x.role === 'assistant').length, 0), 0);
  const next: string[] = [];
  if (approved < 20) next.push(`Aprovar/fixar mais imagens (${approved}/20) para LoRA de estilo começar a valer a pena.`);
  if (rejected < 5) next.push(`Rejeitar com motivo mais imagens más (${rejected}/5) para pares de preferência DPO fortes.`);
  if (lessons.length < 100) next.push(`Continuar a conversar/corrigir: ${lessons.length}/100 lições para destilação de texto sólida.`);
  if (!gallery.some((g) => g.originalUrl)) next.push('Editar imagens (antes/depois) para ensinar edição, não só geração.');
  if (!next.length) next.push('Dados suficientes para sessão Kaggle: Unsloth texto + LoRA imagem + DPO preferências.');
  return {
    version: 124,
    loop: 'chat+galeria -> feedback/edição/desenho -> lições+preferências -> DSPy/Unsloth/Axolotl/Kaggle -> modelo próprio -> volta à app como rota',
    counts: {
      chat_answers: chatPairs,
      lessons: lessons.length,
      images_total: gallery.length,
      image_generation: byTask('image_generation'),
      image_editing_before_after: byTask('image_editing'),
      drawing_manual: byTask('drawing'),
      vision_learned: byTask('vision_learning'),
      approved_or_pinned: approved,
      rejected_with_reason: gallery.filter((g) => g.feedback === 'nok' && g.feedbackNote).length,
      preference_pairs: exportPreferencePairs(gallery, projects).split('\n').filter(Boolean).length,
    },
    readiness: {
      text_distillation: lessons.length >= 100 ? 'pronto' : 'a acumular',
      image_style_lora: approved >= 20 ? 'pronto para começar' : 'a acumular aprovadas',
      preference_dpo: rejected >= 5 ? 'pronto para começar' : 'a acumular rejeitadas com motivo',
    },
    next_actions: next,
  };
}

export function exportTrainingJsonl(
  projects: Project[],
  lessons: LearnedLesson[],
  rules: UserRule[],
  gallery: GalleryItem[] = [],
  memoryProfile?: MemoryProfile
): string {
  gallery = trainableGallery(gallery); // v130 stock fora do treino
  const lines: string[] = [];
  const activeRules = rules.filter((r) => r.active).map((r) => r.text);

  if (memoryProfile) {
    lines.push(
      JSON.stringify({
        type: 'memory_profile',
        work_style: memoryProfile.workStyle,
        preferred_stack: memoryProfile.preferredStack,
        facts: memoryProfile.facts.map((f) => ({
          label: f.label,
          value: f.value,
          category: f.category,
        })),
        timestamp: new Date(memoryProfile.updatedAt).toISOString(),
      })
    );
  }

  for (const rawProject of projects) {
    const project = normalizeProject(rawProject);
    for (const conv of project.conversations || []) {
      for (let i = 0; i < conv.messages.length - 1; i++) {
        const current = conv.messages[i];
        const next = conv.messages[i + 1];
        if (current.role === 'user' && next.role === 'assistant') {
          lines.push(
            JSON.stringify({
              type: 'chat',
              project: project.name,
              conversation: conv.title,
              project_summary: project.memorySummary ?? null,
              system_rules: activeRules,
              prompt: current.content,
              response: next.content,
              feedback: next.feedback ?? null,
              previews: (next.previews || current.previews || []).map((p:any)=>({kind:p.kind,url:p.url,title:p.title,author:p.authorOrDomain,read_status:p.readStatus,transcript:p.transcript||null,context_summary:p.contextSummary||p.extractedText?.slice(0,600)||null,extracted_text:p.extractedText?.slice(0,3000)||null})),
              timestamp: new Date(next.createdAt).toISOString(),
            })
          );
        }
      }
    }
  }

  for (const img of gallery) {
    lines.push(
      JSON.stringify({
        type: 'image_studio',
        prompt: img.prompt,
        mode: img.mode,
        provider: img.provider,
        width: img.width,
        height: img.height,
        project_id: img.projectId ?? 'geral',
        feedback: img.feedback ?? null,
        pinned: Boolean(img.pinned),
        has_svg_code: Boolean(img.svgCode),
        svg_code: img.svgCode ?? null,
        layers_count: img.layers?.length ?? 1,
        layers: (img.layers || []).map((l) => ({ name:l.name,type:l.type,visible:l.visible,opacity:l.opacity,blend_mode:l.blendMode,text:l.text ?? null,source_prompt:l.sourcePrompt ?? null })),
        adjustments: img.adjustments ?? null,
        training_use: img.feedback === 'nok' ? 'negative_preference_only' : 'positive_or_unrated',
        task: imageTrainingTask(img),
        caption: img.recreationPrompt || img.description || img.prompt,
        description: img.description ?? null,
        name: img.name ?? null, vision_title: img.visionTitle ?? null, meaning: img.meaning ?? null, recreation_prompt: img.recreationPrompt ?? null,
        style: img.style ?? null,
        tags: img.tags ?? [],
        objects: img.objects ?? [],
        object_boxes: img.objectBoxes ?? [],
        feedback_note: img.feedbackNote ?? null,
        drawing_guess: img.drawingGuess ?? null,
        vision_validation: img.visionValidation ?? null,
        captcha_annotations: img.captchaAnnotations ?? [],
        has_before_after: Boolean(img.originalUrl && img.originalUrl !== img.imageUrl),
        before_image_data_url: img.originalUrl?.startsWith('data:') ? img.originalUrl : null,
        after_image_data_url: img.imageUrl.startsWith('data:') ? img.imageUrl : null,
        source_kind: img.sourceKind ?? 'generated',
        license: img.license ?? null,
        attribution: img.attribution ?? null,
        timestamp: new Date(img.createdAt).toISOString(),
      })
    );
  }
  const pref = exportPreferencePairs(gallery, projects);
  if (pref) lines.push(...pref.split('\n'));
  lines.push(JSON.stringify({ type: 'self_evolution_report', ...buildSelfEvolutionReport(projects, lessons, gallery) }));

  for (const lesson of lessons) {
    lines.push(
      JSON.stringify({
        type: 'lesson',
        category: lesson.category,
        sentiment: lesson.sentiment,
        summary: lesson.summary,
        context: lesson.context ?? null,
        timestamp: new Date(lesson.createdAt).toISOString(),
      })
    );
  }

  const selfEval = exportSelfEvalJsonl(buildSelfEvalPack(lessons, gallery, projects));
  if (selfEval) lines.push(...selfEval.split('\n'));
  return lines.join('\n');
}

export function exportDspyBundle(
  projects: Project[],
  lessons: LearnedLesson[],
  rules: UserRule[],
  gallery: GalleryItem[] = []
): string {
  gallery = trainableGallery(gallery); // v130 stock fora do treino
  const activeRules = rules.filter((r) => r.active).map((r) => r.text);
  const demos: Array<{ question: string; context_rules: string[]; answer: string; score: number }> = [];

  for (const rawProject of projects) {
    const project = normalizeProject(rawProject);
    for (const conv of project.conversations || []) {
      for (let i = 0; i < conv.messages.length - 1; i++) {
        const q = conv.messages[i];
        const a = conv.messages[i + 1];
        if (q.role === 'user' && a.role === 'assistant') {
          const score = a.feedback?.vote === 'up' ? 1.0 : a.feedback?.vote === 'mid' ? 0.55 : a.feedback?.vote === 'down' ? 0.2 : 0.7; // v270 mid nao e positivo nem negativo
          demos.push({
            question: q.content,
            context_rules: activeRules,
            answer: a.content,
            score,
          });
        }
      }
    }
  }

  return JSON.stringify(
    {
      framework: 'DSPy',
      version: 124,
      signatures: [
        'SpaceMemoryAssistant(question, context_rules, learned_lessons) -> answer',
        'ImagePrompt(prompt, style, project) -> recreation_prompt, tags, objects',
        'ImageEdit(prompt, feedback_note, before_caption) -> edit_actions, after_caption',
        'DrawingGuess(strokes_summary) -> guess, suggestions',
        'VisionValidate(description, objects, colors) -> right, wrong, correction',
      ],
      self_evolution: buildSelfEvolutionReport(projects, lessons, gallery),
      instructions: activeRules,
      learned_lessons: lessons.map((l) => ({
        category: l.category,
        sentiment: l.sentiment,
        summary: l.summary,
      })),
      image_examples: gallery.map((g) => imageTrainingRecord(g)),
      image_trainset: gallery.map((g) => ({
        task: imageTrainingTask(g),
        question: g.feedbackNote ? `Edita/gera: ${g.prompt}. Feedback do João: ${g.feedbackNote}` : `Gera/descreve: ${g.prompt}`,
        context_rules: activeRules,
        answer: g.recreationPrompt || g.description || g.prompt,
        score: g.feedback === 'ok' || g.pinned ? 1 : g.feedback === 'nok' ? 0 : 0.5,
        feedback: g.feedback ?? null,
        feedback_note: g.feedbackNote ?? null,
      })),
      preference_pairs: exportPreferencePairs(gallery, projects).split('\n').filter(Boolean).map((l) => JSON.parse(l)),
      trainset: demos,
    },
    null,
    2
  );
}

export function exportUnslothDataset(
  projects: Project[],
  lessons: LearnedLesson[],
  rules: UserRule[],
  gallery: GalleryItem[] = []
): string {
  gallery = trainableGallery(gallery); // v130 stock fora do treino
  const systemText = [
    'És a Space Memory, assistente pessoal em português de Portugal.',
    ...rules.filter((r) => r.active).map((r) => `- ${r.text}`),
    ...lessons.slice(0, 12).map((l) => `- Lição (${l.sentiment}): ${l.summary}`),
  ].join('\n');

  const lines: string[] = [];
  for (const rawProject of projects) {
    const project = normalizeProject(rawProject);
    for (const conv of project.conversations || []) {
      for (let i = 0; i < conv.messages.length - 1; i++) {
        const q = conv.messages[i];
        const a = conv.messages[i + 1];
        if (q.role === 'user' && a.role === 'assistant' && a.feedback?.vote !== 'down') {
          lines.push(
            JSON.stringify({
              conversations: [
                { from: 'system', value: systemText },
                { from: 'human', value: q.content },
                { from: 'gpt', value: a.content },
              ],
            })
          );
        }
      }
    }
  }

  for (const g of gallery) {
    const task = imageTrainingTask(g);
    if (g.svgCode) {
      lines.push(JSON.stringify({
        task: 'drawing_code_svg', feedback: g.feedback ?? null,
        conversations: [
          { from: 'system', value: systemText },
          { from: 'human', value: `Desenha por código SVG: ${g.prompt}` },
          { from: 'gpt', value: g.svgCode },
        ],
      }));
    }
    if (g.feedback !== 'nok') {
      // Geração/visão/desenho aprovados ou por avaliar: prompt -> descrição rica.
      lines.push(JSON.stringify({
        task, feedback: g.feedback ?? null, training_use: 'positive_or_unrated',
        conversations: [
          { from: 'system', value: systemText },
          { from: 'human', value: task === 'drawing' ? `Desenhei à mão e o assistente percebeu: ${g.drawingGuess || g.prompt}. Como continuo?` : `Cria/descreve esta imagem: ${g.prompt}` },
          { from: 'gpt', value: [g.recreationPrompt || g.description || g.prompt, g.style ? `Estilo: ${g.style}` : '', (g.tags || []).length ? `Tags: ${(g.tags || []).join(', ')}` : '', (g.objects || []).length ? `Objetos: ${(g.objects || []).join(', ')}` : ''].filter(Boolean).join('\n') },
        ],
      }));
    } else {
      // Rejeitada: ensina a evitar, nunca como exemplo positivo.
      lines.push(JSON.stringify({
        task: 'feedback_preference', feedback: 'nok', training_use: 'negative_preference_only',
        conversations: [
          { from: 'system', value: systemText },
          { from: 'human', value: `O que devo evitar ao gerar/editar: ${g.prompt}?` },
          { from: 'gpt', value: `Evita: ${g.feedbackNote || 'o resultado rejeitado pelo João'}. Faz a versão corrigida mantendo o resto.` },
        ],
      }));
    }
    if (g.originalUrl && g.originalUrl !== g.imageUrl) {
      lines.push(JSON.stringify({
        task: 'image_editing', feedback: g.feedback ?? null,
        conversations: [
          { from: 'system', value: systemText },
          { from: 'human', value: `Edita esta imagem com linguagem natural: ${g.feedbackNote || g.prompt}` },
          { from: 'gpt', value: `Edição aplicada e guardada em antes/depois: ${g.recreationPrompt || g.description || g.prompt}. Ajustes: ${g.adjustments ? JSON.stringify(g.adjustments) : 'ferramentas da app'}; camadas: ${(g.layers || []).map((l) => l.type).join(', ') || 'base'}.` },
        ],
      }));
    }
    for (const ann of g.captchaAnnotations || []) {
      lines.push(JSON.stringify({
        task: 'vision_captcha', feedback: ann.correct ? 'ok' : 'nok',
        conversations: [
          { from: 'system', value: systemText },
          { from: 'human', value: `Na imagem "${g.prompt}", o que está no ponto ${ann.x}%,${ann.y}%?` },
          { from: 'gpt', value: `Isto é: ${ann.label}.${ann.correct ? '' : ` (A IA tinha adivinhado "${ann.aiGuess}" e o João corrigiu.)`}` },
        ],
      }));
    }
    if (g.visionValidation) {
      lines.push(JSON.stringify({
        task: 'vision_validation', feedback: g.feedback ?? null,
        conversations: [
          { from: 'system', value: systemText },
          { from: 'human', value: `Valida a descrição desta imagem: ${g.description || g.prompt}` },
          { from: 'gpt', value: `Certo: ${g.visionValidation.right.join('; ') || '—'}. Errado: ${g.visionValidation.wrong.join('; ') || '—'}.${g.visionValidation.note ? ` Nota do João: ${g.visionValidation.note}` : ''}` },
        ],
      }));
    }
  }

  if (lines.length === 0) {
    lines.push(
      JSON.stringify({
        conversations: [
          { from: 'system', value: systemText },
          { from: 'human', value: 'Apresenta-te em português de Portugal.' },
          { from: 'gpt', value: 'Olá! Sou a Space Memory, a tua assistente pessoal com memória local.' },
        ],
      })
    );
  }

  return lines.join('\n');
}

export function exportAxolotlConfig(
  projects: Project[],
  lessons: LearnedLesson[],
  rules: UserRule[],
  gallery: GalleryItem[] = []
): string {
  gallery = trainableGallery(gallery); // v130 stock fora do treino
  const datasetJsonl = exportUnslothDataset(projects, lessons, rules, gallery);
  const report = buildSelfEvolutionReport(projects, lessons, gallery);
  return [
    '# Configuração Axolotl gerada pela Space Memory (treino gratuito Kaggle / Colab / HF)',
    '# v123: texto + imagem (geração/edição/desenho/feedback) + preferências DPO',
    `# Contagens: ${JSON.stringify(report.counts)}`,
    `# Prontidão: ${JSON.stringify(report.readiness)}`,
    '# Ficheiros do pacote: space_memory_unsloth.jsonl (ShareGPT texto+imagem),',
    '#   space_memory_imagens.jsonl (píxeis+captions p/ LoRA imagem),',
    '#   space_memory_preferencias.jsonl (pares DPO chosen/rejected),',
    '#   space_memory_dspy.json (assinaturas+trainset+auto-evolução).',
    'base_model: Qwen/Qwen2.5-3B-Instruct',
    'model_type: AutoModelForCausalLM',
    'load_in_4bit: true',
    'adapter: qlora',
    'sequence_len: 2048',
    'sample_packing: true',
    'datasets:',
    '  - path: space_memory_unsloth.jsonl  # chat + geração/edição/desenho/feedback de imagem',
    '    type: sharegpt',
    '    conversation: chatml',
    '# Opcional DPO (descomentar com Axolotl recente; pares chosen/rejected):',
    '#  - path: space_memory_preferencias.jsonl',
    '#    type: dpo',
    '# Imagem LoRA (SDXL) corre no notebook de imagens com space_memory_imagens.jsonl,',
    '# não neste YAML de texto: ver space_memory_imagem_config.json (RUN_LORA).',
    'lora_r: 16',
    'lora_alpha: 32',
    'lora_dropout: 0.05',
    'micro_batch_size: 2',
    'gradient_accumulation_steps: 4',
    'num_epochs: 2',
    'learning_rate: 0.0002',
    'output_dir: ./space-memory-lora',
    '',
    '# Primeiras linhas do dataset (incluindo exemplos SVG da galeria):',
    ...datasetJsonl
      .split('\n')
      .slice(0, 6)
      .map((line) => `# ${line}`),
  ].join('\n');
}

export function exportKaggleImages(gallery: GalleryItem[] = []): string {
  gallery = trainableGallery(gallery); // v130 stock fora do treino
  return gallery.slice(0, GALLERY_MAX_ITEMS).map((img, index) => {
    const ext = img.svgCode ? 'svg' : img.imageUrl.startsWith('data:image/jpeg') ? 'jpg' : img.imageUrl.startsWith('data:image/webp') ? 'webp' : 'png';
    return JSON.stringify({
      type: 'image_training',
      id: img.id,
      index,
      file_name: `images/${String(index).padStart(4,'0')}_${img.id}.${ext}`,
      caption: img.recreationPrompt || img.description || img.prompt,
      prompt: img.recreationPrompt || img.prompt,
      description: img.description ?? null,
      name: img.name ?? null, vision_title: img.visionTitle ?? null, meaning: img.meaning ?? null, recreation_prompt: img.recreationPrompt ?? null,
      tags: img.tags ?? [],
      style: img.style ?? null,
      composition: img.composition ?? null,
      colors: img.colors ?? [],
      objects: img.objects ?? [],
      object_boxes: img.objectBoxes ?? [],
      object_memory: { task:'detection_segmentation_recolor', mask_source:'vision_box_approx_until_sam2_kaggle', layer_roles:['background','foreground_object','part','text'] },
      context: img.context ?? null,
      source_kind: img.sourceKind ?? 'generated',
      original_file_name: img.originalFileName ?? null,
      vision_provider: img.visionProvider ?? null,
      learned_at: img.learnedAt ? new Date(img.learnedAt).toISOString() : null,
      learning_status: img.learningStatus ?? null,
      feedback_note: img.feedbackNote ?? null,
      task: imageTrainingTask(img),
      drawing_guess: img.drawingGuess ?? null,
      has_before_after: Boolean(img.originalUrl && img.originalUrl !== img.imageUrl),
      before_image_data_url: img.originalUrl?.startsWith('data:') ? img.originalUrl : null,
      vision_validation: img.visionValidation ?? null,
      captcha_annotations: img.captchaAnnotations ?? [],
      mode: img.mode,
      provider: img.provider,
      project_id: img.projectId ?? 'geral',
      feedback: img.feedback ?? null,
      pinned: Boolean(img.pinned),
      width: img.width,
      height: img.height,
      adjustments: img.adjustments ?? null,
      layers: (img.layers || []).map((l) => ({ name:l.name,type:l.type,visible:l.visible,opacity:l.opacity,blend_mode:l.blendMode,text:l.text ?? null,source_prompt:l.sourcePrompt ?? null })),
      svg_code: img.svgCode ?? null,
      image_data_url: img.imageUrl.startsWith('data:') ? img.imageUrl : null,
      source_url: img.sourceUrl || (img.imageUrl.startsWith('http') ? img.imageUrl : null),
      creator: img.creator ?? null,
      license: img.license ?? null,
      attribution: img.attribution ?? null,
      training_use: img.feedback === 'nok' ? 'negative_preference_only' : 'positive_or_unrated',
      created_at: new Date(img.createdAt).toISOString(),
    });
  }).join('\n');
}

export function kaggleImageConfig(gallery: GalleryItem[] = []): string {
  gallery = trainableGallery(gallery); // v130 stock fora do treino
  const approved = gallery.filter((g)=>g.feedback==='ok'||g.pinned).length;
  const rejected = gallery.filter((g)=>g.feedback==='nok').length;
  return JSON.stringify({
    version: 124,
    task: 'image_lora_style_and_preference',
    manifest: 'space_memory_imagens.jsonl',
    counts: { total: gallery.length, approved_or_pinned: approved, rejected, unrated: gallery.length-approved-rejected, external_learned_pairs: gallery.filter((g)=>g.learningStatus==='learned').length, meta_ai_external: gallery.filter((g)=>g.sourceKind==='meta-ai').length },
    caption_priority: ['recreation_prompt','description','prompt'],
    object_memory_sources: [{name:'COCO',annotations:'CC BY 4.0',images:'Flickr individual'},{name:'Open Images',annotations:'CC BY 4.0',images:'CC BY 2.0 com atribuição'},{name:'Visual Genome',annotations:'CC BY 4.0',images:'Flickr individual'},{name:'Wikidata',annotations:'CC0'}],
    free_dataset_catalog: FREE_DATASET_CATALOG,
    external_image_learning: 'Imagem externa/Meta AI importada -> visão descreve contexto/estilo/tags/objetos/cores -> par imagem+prompt na galeria -> caption Kaggle. Feedback OK aprova; Não OK só preferência negativa.',
    prepare: { extract_images: true, captions_txt: true, dedupe_sha256: true, resize_max: 768, validation_fraction: 0.12, approved_repeat: 2, rejected_positive_training: false },
    lora: { enabled_by_default: false, base_model: 'stabilityai/stable-diffusion-xl-base-1.0', resolution: 768, rank: 16, learning_rate: 0.0001, epochs: 8, batch_size: 1, gradient_accumulation: 4, mixed_precision: 'fp16', checkpoint_every_epochs: 2 },
    kaggle: { accelerator: 'GPU T4 x2 or P100', internet: true, persistence: 'save checkpoints to /kaggle/working and download/version them' },
    note: 'RUN_LORA=False por defeito: primeiro prepara/valida dados. Só treina positivos; Não OK fica como preferência negativa, nunca como exemplo positivo.'
  }, null, 2);
}

export function buildKagglePackage(
  projects: Project[],
  lessons: LearnedLesson[],
  rules: UserRule[],
  gallery: GalleryItem[],
  settings: AppSettings
): {
  metadataJson: string;
  datasetJsonl: string;
  unslothJsonl: string;
  notebookIpynb: string;
  imageJsonl: string;
  imageConfigJson: string;
  imageNotebookIpynb: string;
  dspyJson: string;
  axolotlYaml: string;
  preferencesJsonl: string;
  evolutionJson: string;
} {
  const username = (settings.kaggleUsername || 'seu-utilizador').trim();
  const slug = (settings.kaggleDatasetSlug || 'space-memory-training').trim();

  const metadataJson = JSON.stringify(
    {
      title: 'Space Memory Personal Training Data',
      id: `${username}/${slug}`,
      licenses: [{ name: 'CC0-1.0' }],
    },
    null,
    2
  );

  const datasetJsonl = exportTrainingJsonl(projects, lessons, rules, gallery);
  const unslothJsonl = exportUnslothDataset(projects, lessons, rules, gallery);
  const imageJsonl = exportKaggleImages(gallery);
  const imageConfigJson = kaggleImageConfig(gallery);

  const notebookIpynb = JSON.stringify(
    {
      cells: [
        {
          cell_type: 'markdown',
          metadata: {},
          source: [
            '# Space Memory — Treino Gratuito no Kaggle (Unsloth + DSPy + Imagens SVG)\n',
            'Este notebook usa os dados exportados da tua app (conversas, lições, feedback e imagens SVG).\n',
          ],
        },
        {
          cell_type: 'code',
          execution_count: null,
          metadata: {},
          outputs: [],
          source: [
            'import json\n',
            `with open('space_memory_treino.jsonl', 'r', encoding='utf-8') as f:\n`,
            '    rows = [json.loads(line) for line in f if line.strip()]\n',
            `print('Total de registos carregados:', len(rows))\n`,
            `print('Imagens na amostra:', sum(1 for r in rows if r.get('type') == 'image_studio'))\n`,
          ],
        },
      ],
      metadata: {
        kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
        language_info: { name: 'python' },
      },
      nbformat: 4,
      nbformat_minor: 4,
    },
    null,
    2
  );

  const imageNotebookIpynb = JSON.stringify({
      cells: [
        { cell_type:'markdown', metadata:{}, source:['# Space Memory — Imagens, feedback e LoRA no Kaggle\n','1) Add Data: dataset com `space_memory_imagens.jsonl` + `space_memory_imagem_config.json`. 2) Settings: GPU T4 x2/P100 + Internet ON. 3) Run All prepara imagens/captions e métricas. 4) `RUN_LORA=False` por defeito; muda para True só com dados aprovados suficientes.\n'] },
        { cell_type:'code', execution_count:null, metadata:{}, outputs:[], source:[
          'import base64, hashlib, json, random, re\n','from pathlib import Path\n','RUN_LORA=False\n','root=Path("/kaggle/input") if Path("/kaggle/input").exists() else Path(".")\n','manifest=next(root.rglob("space_memory_imagens.jsonl"), Path("space_memory_imagens.jsonl"))\n','rows=[json.loads(x) for x in manifest.read_text(encoding="utf-8").splitlines() if x.strip()]\n','out=Path("/kaggle/working/space-memory-images") if Path("/kaggle/working").exists() else Path("space-memory-images")\n','(out/"images").mkdir(parents=True,exist_ok=True)\n','seen=set(); kept=[]; rejected=[]\n','for r in rows:\n','    if r.get("feedback")=="nok": rejected.append(r); continue\n','    data=r.get("image_data_url")\n','    if not data or "," not in data: continue\n','    raw=base64.b64decode(data.split(",",1)[1]); digest=hashlib.sha256(raw).hexdigest()\n','    if digest in seen: continue\n','    seen.add(digest); name=Path(r["file_name"]).name; (out/"images"/name).write_bytes(raw); (out/"images"/(Path(name).stem+".txt")).write_text(r["caption"],encoding="utf-8"); kept.append({**r,"file_name":"images/"+name,"sha256":digest})\n','random.Random(42).shuffle(kept); nval=max(1,int(len(kept)*0.12)) if len(kept)>8 else 0\n','(out/"train.jsonl").write_text("\\n".join(json.dumps(x,ensure_ascii=False) for x in kept[nval:]),encoding="utf-8")\n','(out/"validation.jsonl").write_text("\\n".join(json.dumps(x,ensure_ascii=False) for x in kept[:nval]),encoding="utf-8")\n','(out/"rejected_preferences.jsonl").write_text("\\n".join(json.dumps(x,ensure_ascii=False) for x in rejected),encoding="utf-8")\n','metrics={"total":len(rows),"kept_positive":len(kept),"rejected":len(rejected),"validation":nval}\n','(out/"metrics.json").write_text(json.dumps(metrics,indent=2),encoding="utf-8"); print(metrics)\n'] },
        { cell_type:'code', execution_count:null, metadata:{}, outputs:[], source:[
          '# LoRA SDXL opcional (GPU). Não corre sem RUN_LORA=True na célula anterior.\n','if RUN_LORA:\n','    import subprocess,sys\n','    subprocess.check_call([sys.executable,"-m","pip","install","-q","diffusers","transformers","accelerate","peft","datasets"])\n','    print("Dependências instaladas. Usa train.jsonl + images/*.txt; base stabilityai/stable-diffusion-xl-base-1.0, rank 16, lr 1e-4, 768px, checkpoints em /kaggle/working.")\n','else:\n','    print("Preparação concluída. RUN_LORA=False: nenhum treino GPU foi iniciado.")\n'] },
      ], metadata:{kernelspec:{display_name:'Python 3',language:'python',name:'python3'},language_info:{name:'python'}}, nbformat:4, nbformat_minor:4
    }, null, 2);
  return {
    metadataJson, datasetJsonl, unslothJsonl, notebookIpynb, imageJsonl, imageConfigJson, imageNotebookIpynb,
    dspyJson: exportDspyBundle(projects, lessons, rules, gallery),
    axolotlYaml: exportAxolotlConfig(projects, lessons, rules, gallery),
    preferencesJsonl: exportPreferencePairs(gallery, projects),
    evolutionJson: JSON.stringify(buildSelfEvolutionReport(projects, lessons, gallery), null, 2),
  };
}

export const chatThumbnailV399Version = 'chat-miniatura-v399';
export function validateChatThumbnailV399(): boolean {
  const m = validateMessage({ id:'m1', role:'assistant', content:'ok', createdAt:1,
    generatedImage:{ id:'img1', url:'data:image/png;base64,iVBORw0KGgo=', prompt:'gato', mode:'real', projectId:'geral', saved:true, state:'pronta' } });
  const bad = validateMessage({ id:'m2', role:'assistant', content:'ok', createdAt:1,
    generatedImage:{ id:'x', url:'javascript:alert(1)', prompt:'x', mode:'real', projectId:'geral' } });
  return !!m?.generatedImage?.url.startsWith('data:image/png') && m.generatedImage.state==='pronta' && !bad?.generatedImage;
}
