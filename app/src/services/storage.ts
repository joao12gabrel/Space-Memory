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
  userName: 'João',
  providerPreference: 'auto',
  groqKey: '',
  groqModel: 'llama-3.3-70b-versatile',
  openRouterKey: '',
  openRouterModel: 'meta/muse-ember-1.1:free',
  geminiKey: '',
  gemmaModel: 'gemma-4-31b-it',
  sambaNovaKey: '',
  cohereKey: '',
  zroKey: '',
  nvidiaKey: '',
  nvidiaModel: 'auto',
  metaImageKey: '',
  metaImageEnabled: false,
  metaImageMode: 'after-free',
  metaImageConfirmEach: true,
  renderApiUrl: 'https://space-memory-api.onrender.com',
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: 'llama3.2',
  customEndpointUrl: '',
  customEndpointKey: '',
  customEndpointModel: 'auto',
  githubToken: '',
  githubRepo: 'joao12gabrel/Space-Memory',
  kaggleUsername: '',
  kaggleKey: '',
  kaggleDatasetSlug: 'space-memory-training',
  kaggleLastTestAt: '',
  kaggleLastTestOk: false,
  kaggleLastTransferAt: '',
  kaggleLastTransferStatus: '',
  hfToken: '',
  aiHordeKey: '',
  webSearchEnabled: true,
  reasoningMode: 'medium',
  saveGemmaDualAi: true,
  autoLearnEnabled: true,
  imagePriority: ['ovh', 'kavel', 'aihorde', 'render'],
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

export function normalizeProject(project: Project): Project {
  const rawConversations = Array.isArray(project.conversations) ? project.conversations : [];
  const conversations: Conversation[] =
    rawConversations.length > 0
      ? rawConversations.map((c, idx) => ({
          id: c.id || `conv_${project.id}_${idx}`,
          title: (c.title || '').trim() || (idx === 0 ? 'Conversa geral' : `Conversa ${idx + 1}`),
          createdAt: c.createdAt || project.createdAt || Date.now(),
          updatedAt: c.updatedAt || project.updatedAt || Date.now(),
          messages: Array.isArray(c.messages) ? c.messages : [],
        }))
      : [
          {
            id: `conv_${project.id}_geral`,
            title: 'Conversa geral',
            createdAt: project.createdAt || Date.now(),
            updatedAt: project.updatedAt || Date.now(),
            messages: Array.isArray(project.messages) ? project.messages : [],
          },
        ];

  const activeConv =
    conversations.find((c) => c.id === project.activeConversationId) ?? conversations[0];

  return {
    ...project,
    conversations,
    activeConversationId: activeConv.id,
    messages: activeConv.messages,
  };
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

export function loadProjects(): Project[] {
  const parsed = safeParse<Project[]>(localStorage.getItem(STORAGE_KEYS.PROJECTS), []);
  if (!Array.isArray(parsed) || parsed.length === 0) {
    return createDefaultProjects();
  }
  return parsed.map(normalizeProject);
}

export function saveProjects(projects: Project[]): void {
  scheduleWrite(STORAGE_KEYS.PROJECTS, () => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
    } catch {
      try {
        localStorage.setItem(
          STORAGE_KEYS.PROJECTS,
          JSON.stringify(compactProjectsForStorage(projects))
        );
      } catch {
        // Evita bloquear a app se a quota estiver esgotada
      }
    }
  });
}

export function loadActiveProjectId(projects: Project[]): string {
  const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_PROJECT);
  if (saved && projects.some((p) => p.id === saved)) {
    return saved;
  }
  return projects[0]?.id ?? 'geral';
}

export function saveActiveProjectId(id: string): void {
  scheduleWrite(
    STORAGE_KEYS.ACTIVE_PROJECT,
    () => {
      try {
        localStorage.setItem(STORAGE_KEYS.ACTIVE_PROJECT, id);
      } catch {
        // Ignora erro de quota
      }
    },
    120
  );
}

export function loadRules(): UserRule[] {
  const parsed = safeParse<UserRule[]>(localStorage.getItem(STORAGE_KEYS.RULES), []);
  if (!Array.isArray(parsed) || parsed.length === 0) {
    return createDefaultRules();
  }
  return parsed;
}

export function saveRules(rules: UserRule[]): void {
  scheduleWrite(STORAGE_KEYS.RULES, () => {
    try {
      localStorage.setItem(STORAGE_KEYS.RULES, JSON.stringify(rules));
    } catch {
      // Ignora erro de quota
    }
  });
}

export function loadLessons(): LearnedLesson[] {
  const parsed = safeParse<LearnedLesson[]>(localStorage.getItem(STORAGE_KEYS.LESSONS), []);
  // v102: seed-merge por id das lições diárias verificadas. O efeito de
  // gravação na App persiste o resultado em sm_lessons_v2 sem apagar as
  // lições existentes nem criar duplicados em aberturas seguintes.
  return mergeSeededLessons(Array.isArray(parsed) ? parsed : []);
}

export function saveLessons(lessons: LearnedLesson[]): void {
  scheduleWrite(STORAGE_KEYS.LESSONS, () => {
    try {
      localStorage.setItem(STORAGE_KEYS.LESSONS, JSON.stringify(lessons.slice(0, 120)));
    } catch {
      // Ignora erro de quota
    }
  });
}

export function loadMemoryProfile(): MemoryProfile {
  const parsed = safeParse<Partial<MemoryProfile>>(
    localStorage.getItem(STORAGE_KEYS.MEMORY_PROFILE),
    {}
  );
  const def = createDefaultMemoryProfile();
  return {
    workStyle:
      Array.isArray(parsed.workStyle) && parsed.workStyle.length > 0
        ? parsed.workStyle
        : def.workStyle,
    preferredStack: Array.isArray(parsed.preferredStack) ? parsed.preferredStack : def.preferredStack,
    facts: Array.isArray(parsed.facts) ? parsed.facts : [],
    updatedAt: parsed.updatedAt || def.updatedAt,
  };
}

export function saveMemoryProfile(profile: MemoryProfile): void {
  scheduleWrite(STORAGE_KEYS.MEMORY_PROFILE, () => {
    try {
      localStorage.setItem(STORAGE_KEYS.MEMORY_PROFILE, JSON.stringify(profile));
    } catch {
      // Ignora erro de quota
    }
  });
}

export function loadGallery(): GalleryItem[] {
  const parsed = safeParse<GalleryItem[]>(localStorage.getItem(STORAGE_KEYS.GALLERY), []);
  return Array.isArray(parsed) ? parsed : [];
}

export const GALLERY_MAX_ITEMS = 240;
const GALLERY_DB = 'space-memory-gallery-v94';
function galleryDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(GALLERY_DB, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('items')) req.result.createObjectStore('items', { keyPath: 'id' }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}
export async function loadGalleryIndexedDb(): Promise<GalleryItem[]> {
  const db = await galleryDb(); if (!db) return [];
  return new Promise((resolve) => {
    try {
      const req = db.transaction('items', 'readonly').objectStore('items').getAll();
      req.onsuccess = () => resolve((Array.isArray(req.result) ? req.result : []).sort((a,b)=>b.createdAt-a.createdAt).slice(0,GALLERY_MAX_ITEMS));
      req.onerror = () => resolve([]);
    } catch { resolve([]); }
  });
}
async function saveGalleryIndexedDb(items: GalleryItem[]): Promise<void> {
  const db = await galleryDb(); if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction('items', 'readwrite'); const store = tx.objectStore('items');
      store.clear(); items.slice(0,GALLERY_MAX_ITEMS).forEach((item)=>store.put(item));
      tx.oncomplete = () => resolve(); tx.onerror = () => resolve(); tx.onabort = () => resolve();
    } catch { resolve(); }
  });
}
export function saveGallery(items: GalleryItem[]): void {
  const capped = items.slice(0, GALLERY_MAX_ITEMS);
  void saveGalleryIndexedDb(capped);
  scheduleWrite(STORAGE_KEYS.GALLERY, () => {
    for (const n of [40, 24, 12]) {
      try { localStorage.setItem(STORAGE_KEYS.GALLERY, JSON.stringify(capped.slice(0,n))); return; } catch { /* tenta menos */ }
    }
  });
}

export function loadSettings(): AppSettings {
  const parsed = safeParse<Partial<AppSettings> & { imagePriority?: string[] }>(
    localStorage.getItem(STORAGE_KEYS.SETTINGS),
    {}
  );
  const validEngines: FreeImageEngineId[] = ['ovh', 'kavel', 'aihorde', 'render'];
  const filtered = Array.isArray(parsed.imagePriority)
    ? parsed.imagePriority.filter((e): e is FreeImageEngineId =>
        validEngines.includes(e as FreeImageEngineId)
      )
    : [];

  const upgradedPriority = DEFAULT_SETTINGS.imagePriority;

  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    hfToken: parsed.hfToken || '',
    aiHordeKey: parsed.aiHordeKey || '',
    reasoningMode: ['basic','medium','super'].includes(parsed.reasoningMode as string) ? parsed.reasoningMode! : 'medium',
    saveGemmaDualAi: parsed.saveGemmaDualAi !== false,
    metaImageEnabled: parsed.metaImageEnabled === true,
    metaImageMode: parsed.metaImageMode === 'meta-first' ? 'meta-first' : 'after-free',
    metaImageConfirmEach: parsed.metaImageConfirmEach !== false,
    imagePriority: upgradedPriority,
  };
}

export function saveSettings(settings: AppSettings): void {
  scheduleWrite(
    STORAGE_KEYS.SETTINGS,
    () => {
      try {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
      } catch {
        // Ignora erro de quota
      }
    },
    180
  );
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
  const {
    groqKey: _g,
    openRouterKey: _o,
    geminiKey: _gem,
    sambaNovaKey: _sn,
    cohereKey: _co,
    zroKey: _zro,
    nvidiaKey: _nv,
    metaImageKey: _meta,
    githubToken: _gh,
    kaggleKey: _kk,
    hfToken: _hf,
    aiHordeKey: _ah,
    customEndpointKey: _ce,
    ...safeSettings
  } = settings;
  return {
    version: 3,
    exportedAt: new Date().toISOString(),
    activeProjectId,
    projects,
    rules,
    lessons,
    memoryProfile,
    gallery,
    settings: safeSettings,
  };
}

export function exportTrainingJsonl(
  projects: Project[],
  lessons: LearnedLesson[],
  rules: UserRule[],
  gallery: GalleryItem[] = [],
  memoryProfile?: MemoryProfile
): string {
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
        timestamp: new Date(img.createdAt).toISOString(),
      })
    );
  }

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
  const activeRules = rules.filter((r) => r.active).map((r) => r.text);
  const demos: Array<{ question: string; context_rules: string[]; answer: string; score: number }> = [];

  for (const rawProject of projects) {
    const project = normalizeProject(rawProject);
    for (const conv of project.conversations || []) {
      for (let i = 0; i < conv.messages.length - 1; i++) {
        const q = conv.messages[i];
        const a = conv.messages[i + 1];
        if (q.role === 'user' && a.role === 'assistant') {
          const score = a.feedback?.vote === 'up' ? 1.0 : a.feedback?.vote === 'down' ? 0.2 : 0.7;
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
      signature: 'SpaceMemoryAssistant(question, context_rules, learned_lessons) -> answer',
      instructions: activeRules,
      learned_lessons: lessons.map((l) => ({
        category: l.category,
        sentiment: l.sentiment,
        summary: l.summary,
      })),
      image_examples: gallery.map((g) => ({
        prompt: g.prompt,
        mode: g.mode,
        provider: g.provider,
        svg_code: g.svgCode ?? null,
      })),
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
    if (g.svgCode) {
      lines.push(
        JSON.stringify({
          conversations: [
            { from: 'system', value: systemText },
            { from: 'human', value: `Desenha por código SVG: ${g.prompt}` },
            { from: 'gpt', value: g.svgCode },
          ],
        })
      );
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
  const datasetJsonl = exportUnslothDataset(projects, lessons, rules, gallery);
  return [
    '# Configuração Axolotl gerada pela Space Memory (treino gratuito Kaggle / Colab / HF)',
    'base_model: Qwen/Qwen2.5-3B-Instruct',
    'model_type: AutoModelForCausalLM',
    'load_in_4bit: true',
    'adapter: qlora',
    'sequence_len: 2048',
    'sample_packing: true',
    'datasets:',
    '  - path: space_memory_unsloth.jsonl',
    '    type: sharegpt',
    '    conversation: chatml',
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
      recreation_prompt: img.recreationPrompt ?? null,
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
  const approved = gallery.filter((g)=>g.feedback==='ok'||g.pinned).length;
  const rejected = gallery.filter((g)=>g.feedback==='nok').length;
  return JSON.stringify({
    version: 96,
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
  return { metadataJson, datasetJsonl, unslothJsonl, notebookIpynb, imageJsonl, imageConfigJson, imageNotebookIpynb };
}
