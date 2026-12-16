// glb-endireitar-camara-closeup-audio-v205 + audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204: skill de áudio de
// jogo que se adapta a CADA projeto (aprende género/ambiente/gosto e reutiliza
// sem refazer), roteamento por buses (música/ambiente/efeitos/UI) com ducking,
// sons sintetizados próprios (sem quota) e sons externos licenciados
// pesquisados/importados DENTRO da app via Openverse (CC0/CC BY, sem chave;
// Freesound/Jamendo/Wikimedia indexados). Kenney/OpenGameArt continuam no
// catálogo de packs. Sem Google/Bing, sem scraping, licença/atribuição guardadas.
import { normText } from './chatGalleryTasks';
import type { Studio3DProject } from './studio3d';
import { soundVariation, spatialAudioFor } from './gameLife'; // v236 som espacial/variado

export const gameAudioVersion = 'casas-portas-escadas-subterraneo-folego-missoes-projeto-v237 swipe-animais-semaforos-som-espacial-v236 morte-mensagens-ambiente-contagem-publico-v232 andar-realista-bracos-pes-poeira-sons-v219 musica-livre-comercial-fontes-v209 glb-endireitar-camara-closeup-audio-v205 audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204';
export type AudioBus = 'music' | 'ambience' | 'sfx' | 'ui';
export type AudioEvent = 'jump' | 'land' | 'coin' | 'hit' | 'attack' | 'interact' | 'win' | 'lose' | 'ui' | 'music' | 'ambience' | 'step' | 'run' | 'splash' | 'cheer' | 'clap' | 'boo' | 'count' | 'go' | 'death' | 'shot' | 'punch' | 'sword' | 'knife' | 'animal' | 'breath' | 'door'; // v236 tiro/soco/espada/faca/animal espaciais
export const AUDIO_EVENT_LABEL: Record<AudioEvent, string> = {
  jump: '🦘 Salto', land: '🦶 Aterragem', coin: '🪙 Moeda/ponto', hit: '💥 Dano/impacto',
  attack: '⚔️ Ataque', interact: '💬 Interagir', win: '🏆 Vitória', lose: '💀 Derrota',
  ui: '🔘 Botões/UI', music: '🎵 Música da cena', ambience: '🌿 Ambiente da cena',
  step:'👣 Passo a andar', run:'🏃 Passo a correr', splash:'💦 Passo na água',
  shot:'🔫 Tiro (espacial)', punch:'🥊 Soco', sword:'⚔️ Espada', knife:'🔪 Faca', animal:'🐶 Animal', cheer:'🎉 Público a gritar/euforia', clap:'👏 Palmas do público', boo:'😖 Vaia/irritação do público', count:'3️⃣ Contagem 3-2-1', go:'🚀 LUTA/START', death:'💀 Morte (WASTED)', breath:'😮‍💨 Fôlego/uff cansado', door:'🚪 Porta da casa',
};
export const AUDIO_BUS_LABEL: Record<AudioBus, string> = { music: '🎵 Música', ambience: '🌿 Ambiente', sfx: '💥 Efeitos', ui: '🔘 UI' };
export const eventBus = (e: AudioEvent): AudioBus => e === 'music' ? 'music' : e === 'ambience' ? 'ambience' : e === 'ui' ? 'ui' : 'sfx';

export interface AudioAssignment {
  title: string; url: string; source: string; license: string;
  creator?: string; sourceUrl?: string; attribution?: string; durationSec?: number;
}
export interface ProjectAudioProfile {
  projectKey: string; projectName: string; enabled: boolean;
  volumes: Record<AudioBus, number>;
  assignments: Partial<Record<AudioEvent, AudioAssignment>>;
  learned: { environment: string; genre: string; mood: string; preferences: string[]; searches: string[]; uses: number };
  updatedAt: number;
}
const KEY = 'sm_game_audio_v204';
export const clampVolume = (v: unknown, fb = 0.5) => Math.max(0, Math.min(1, typeof v === 'number' && Number.isFinite(v) ? v : fb));
export const audioProjectKey = (name: string) => normText(name || 'jogo').replace(/\s+/g, '-').slice(0, 60) || 'jogo';

const MOOD_BY_ENV: Record<string, { mood: string; musicQuery: string; ambienceQuery: string; scale: number[] }> = {
  plains: { mood: 'aventura leve e luminosa', musicQuery: 'adventure orchestral loop', ambienceQuery: 'birds meadow wind', scale: [261.6, 329.6, 392, 523.3] },
  forest: { mood: 'floresta calma e misteriosa', musicQuery: 'forest ambient piano', ambienceQuery: 'forest birds leaves', scale: [220, 261.6, 329.6, 440] },
  mountains: { mood: 'épico de altitude', musicQuery: 'epic mountain adventure', ambienceQuery: 'mountain wind', scale: [196, 246.9, 293.7, 392] },
  desert: { mood: 'deserto quente e espaçoso', musicQuery: 'desert ambient', ambienceQuery: 'desert wind', scale: [220, 261.6, 311.1, 440] },
  snow: { mood: 'neve fria e cristalina', musicQuery: 'winter ambient piano', ambienceQuery: 'winter wind snow', scale: [293.7, 349.2, 440, 587.3] },
  island: { mood: 'ilha tropical relaxada', musicQuery: 'tropical island loop', ambienceQuery: 'ocean waves seagulls', scale: [261.6, 329.6, 392, 493.9] },
  city: { mood: 'cidade energética', musicQuery: 'city electronic loop', ambienceQuery: 'city street traffic', scale: [220, 277.2, 329.6, 440] },
  canyon: { mood: 'cânion western espaçoso', musicQuery: 'western canyon ambient', ambienceQuery: 'canyon wind birds', scale: [196, 233.1, 293.7, 392] },
  arena: { mood: 'arena tensa de combate', musicQuery: 'tense arena combat loop', ambienceQuery: 'arena crowd echo', scale: [196, 233.1, 293.7, 392] }, // v295 arena não é «aventura leve»
};
const NIGHT_MOOD = { mood: 'noturno tenso e escuro', musicQuery: 'dark night tension ambient', ambienceQuery: 'night crickets wind', scale: [174.6, 220, 261.6, 349.2] }; // v295 noite nunca «leve e luminosa»
export const audioMoodFor = (environment?: string, timeOfDay?: string) => timeOfDay === 'night' ? NIGHT_MOOD : MOOD_BY_ENV[environment || 'plains'] || MOOD_BY_ENV.plains; // v295

export function defaultAudioProfile(project: Pick<Studio3DProject, 'name' | 'world' | 'game'>): ProjectAudioProfile {
  const environment = (project.world as { environment?: string } | undefined)?.environment || 'plains';
  const timeOfDay = (project.world as { timeOfDay?: string } | undefined)?.timeOfDay; // v295
  return {
    projectKey: audioProjectKey(project.name), projectName: project.name || 'Jogo', enabled: true,
    volumes: { music: 0.5, ambience: 0.55, sfx: 0.9, ui: 0.7 },
    assignments: {},
    learned: {
      environment, genre: project.game?.controlProfile || 'platform',
      mood: audioMoodFor(environment, timeOfDay).mood, preferences: [], searches: [], uses: 0, // v295
    },
    updatedAt: Date.now(),
  };
}
function loadAll(): Record<string, ProjectAudioProfile> {
  try { const raw = JSON.parse(localStorage.getItem(KEY) || '{}'); return raw && typeof raw === 'object' ? raw : {}; } catch { return {}; }
}
export function loadAudioProfile(project: Pick<Studio3DProject, 'name' | 'world' | 'game'>): ProjectAudioProfile {
  const base = defaultAudioProfile(project);
  const saved = loadAll()[base.projectKey];
  if (!saved) return base;
  // Skill adaptativa: o projeto manda — ambiente/género atuais atualizam o
  // perfil aprendido, mas volumes/atribuições/gosto guardados não se perdem.
  return {
    ...base, ...saved, projectName: base.projectName,
    volumes: { music: clampVolume(saved.volumes?.music, base.volumes.music), ambience: clampVolume(saved.volumes?.ambience, base.volumes.ambience),
      sfx: clampVolume(saved.volumes?.sfx, base.volumes.sfx), ui: clampVolume(saved.volumes?.ui, base.volumes.ui) },
    assignments: saved.assignments || {},
    learned: { ...base.learned, ...(saved.learned || {}), environment: base.learned.environment, genre: base.learned.genre, mood: base.learned.mood },
  };
}
export function saveAudioProfile(profile: ProjectAudioProfile): ProjectAudioProfile {
  const next = { ...profile, updatedAt: Date.now(), volumes: {
    music: clampVolume(profile.volumes?.music), ambience: clampVolume(profile.volumes?.ambience),
    sfx: clampVolume(profile.volumes?.sfx, 0.9), ui: clampVolume(profile.volumes?.ui, 0.7) } };
  try {
    const all = loadAll(); all[next.projectKey] = next;
    const entries = Object.entries(all).sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0)).slice(0, 24);
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch { /* quota: perfil fica em memória nesta sessão */ }
  return next;
}
export function learnAudioPreference(profile: ProjectAudioProfile, note: string): ProjectAudioProfile {
  const clean = note.trim().slice(0, 120); if (!clean) return profile;
  const preferences = [clean, ...profile.learned.preferences.filter((p) => p !== clean)].slice(0, 12);
  return saveAudioProfile({ ...profile, learned: { ...profile.learned, preferences, uses: profile.learned.uses + 1 } });
}
export function audioCreditsManifest(profile: ProjectAudioProfile): string {
  const rows = (Object.entries(profile.assignments) as Array<[AudioEvent, AudioAssignment]>)
    .map(([event, a]) => ({ event, title: a.title, source: a.source, license: a.license, creator: a.creator || '', sourceUrl: a.sourceUrl || '', attribution: a.attribution || `${a.title} — ${a.creator || a.source}, ${a.license}` }));
  return JSON.stringify({ project: profile.projectName, generatedBy: `Space Memory ${gameAudioVersion}`, credits: rows }, null, 2);
}
export function audioProfileSummary(profile: ProjectAudioProfile): string {
  const assigned = Object.entries(profile.assignments) as Array<[AudioEvent, AudioAssignment]>;
  return [
    `🔊 **Skill de áudio adaptativa — ${profile.projectName}** (${gameAudioVersion})`,
    `• Aprendido deste projeto: ambiente **${profile.learned.environment}**, género **${profile.learned.genre}**, clima **${profile.learned.mood}**${profile.learned.preferences.length ? `; gosto: ${profile.learned.preferences.slice(0, 3).join(' · ')}` : ''}. Reutiliza sem refazer quando voltares a este jogo.`,
    `• Buses: ${(['music', 'ambience', 'sfx', 'ui'] as AudioBus[]).map((b) => `${AUDIO_BUS_LABEL[b]} ${Math.round(profile.volumes[b] * 100)}%`).join(' · ')} · som ${profile.enabled ? 'ligado' : 'desligado'}.`,
    assigned.length
      ? `• Sons externos ligados:\n${assigned.map(([e, a]) => `  - ${AUDIO_EVENT_LABEL[e]}: **${a.title}** (${a.source} · ${a.license})`).join('\n')}`
      : '• Ainda sem sons externos: usa os sintetizados próprios (salto/moeda/dano/ataque/vitória + música/ambiente por ambiente). Diz “procura som de moeda para o jogo” ou “mete música de aventura no jogo”.',
    '• Fontes dentro da app: Openverse áudio CC0/CC BY sem chave (Freesound/Jamendo/Wikimedia) + importar ficheiro/URL teu. Licença/atribuição guardadas; exporta créditos no painel 🔊 Áudio.',
  ].join('\n');
}

// ---------- Pesquisa externa licenciada (Openverse áudio, sem chave) ----------
export interface ExternalSound extends AudioAssignment { id: string; kind: 'sound' | 'music'; }
const PT_SOUND_WORDS: Record<string, string> = {
  moeda: 'coin pickup', moedas: 'coin pickup', salto: 'jump', saltar: 'jump', dano: 'hit hurt',
  impacto: 'impact hit', ataque: 'sword swing attack', espada: 'sword swing', vitoria: 'victory fanfare',
  derrota: 'game over', clique: 'ui click', botao: 'button click', vento: 'wind ambience',
  chuva: 'rain ambience', passaro: 'birds', passaros: 'birds singing', floresta: 'forest ambience',
  mar: 'ocean waves', praia: 'beach waves', cidade: 'city ambience', aventura: 'adventure',
  musica: 'music loop', ambiente: 'ambience loop', explosao: 'explosion', tiro: 'gunshot',
  motor: 'engine', carro: 'car engine', porta: 'door creak', passos: 'footsteps', agua: 'water splash',
  // v205 mais categorias pesquisaveis por linguagem natural
  magia: 'magic spell', feitico: 'magic spell cast', poder: 'power up', nivel: 'level up',
  estrela: 'star pickup sparkle', chave: 'key pickup unlock', tesouro: 'treasure chest open',
  sino: 'bell ding', alarme: 'alarm alert', erro: 'error buzz', sucesso: 'success chime',
  compra: 'cash register coin', loja: 'shop bell', inventario: 'inventory open', menu: 'menu select',
  correr: 'running footsteps', nadar: 'swimming water', voar: 'whoosh fly', cair: 'fall whoosh',
  bater: 'punch hit', murro: 'punch', chute: 'kick hit', arco: 'bow arrow shoot', flecha: 'arrow whoosh',
  laser: 'laser shoot', robo: 'robot beep servo', nave: 'spaceship engine', espaco: 'space ambience',
  noite: 'night crickets ambience', caverna: 'cave dripping ambience', castelo: 'castle ambience',
  neve: 'snow footsteps wind', deserto: 'desert wind ambience', montanha: 'mountain wind birds',
  trovoada: 'thunder storm', relampago: 'thunder crack', fogo: 'fire crackling', lava: 'lava bubbling',
  gelo: 'ice crack', vidro: 'glass break', madeira: 'wood creak knock', pedra: 'stone scrape',
  animal: 'animal call', cao: 'dog bark', gato: 'cat meow', cavalo: 'horse gallop neigh',
  corrida: 'racing engine speed', futebol: 'football kick crowd', golo: 'goal crowd cheer',
  terror: 'horror ambience drone', tensao: 'tension drone', epico: 'epic orchestral', calmo: 'calm piano',
  alegre: 'happy ukulele', triste: 'sad piano', batalha: 'battle drums', chefe: 'boss battle',
  vila: 'village ambience birds', taverna: 'tavern ambience', mercado: 'market crowd ambience',
};
export const englishSoundQuery = (q: string) => normText(q).split(/\s+/).map((w) => PT_SOUND_WORDS[w] || w).join(' ').trim() || q;

export interface AudioSearchSuggestion { label: string; query: string; kind: 'sound' | 'music'; event: AudioEvent }
export const AUDIO_SEARCH_SUGGESTIONS: AudioSearchSuggestion[] = [
  { label: '🪙 Moeda', query: 'moeda', kind: 'sound', event: 'coin' },
  { label: '🦘 Salto', query: 'salto', kind: 'sound', event: 'jump' },
  { label: '⚔️ Espada', query: 'espada', kind: 'sound', event: 'attack' },
  { label: '✨ Magia', query: 'magia', kind: 'sound', event: 'attack' },
  { label: '💥 Explosão', query: 'explosao', kind: 'sound', event: 'hit' },
  { label: '👣 Passos', query: 'passos', kind: 'sound', event: 'step' },
  { label: '🏃 Correr', query: 'correr', kind: 'sound', event: 'run' },
  { label: '💦 Água', query: 'agua', kind: 'sound', event: 'splash' },
  { label: '🏆 Vitória', query: 'vitoria', kind: 'sound', event: 'win' },
  { label: '💀 Derrota', query: 'derrota', kind: 'sound', event: 'lose' },
  { label: '🔘 Clique UI', query: 'clique', kind: 'sound', event: 'ui' },
  { label: '🌲 Floresta', query: 'floresta', kind: 'sound', event: 'ambience' },
  { label: '🌊 Mar', query: 'mar', kind: 'sound', event: 'ambience' },
  { label: '🌧️ Chuva', query: 'chuva', kind: 'sound', event: 'ambience' },
  { label: '🌙 Noite', query: 'noite', kind: 'sound', event: 'ambience' },
  { label: '🏰 Castelo', query: 'castelo', kind: 'sound', event: 'ambience' },
  { label: '🪐 Espaço', query: 'espaco', kind: 'sound', event: 'ambience' },
  { label: '🎵 Aventura', query: 'aventura', kind: 'music', event: 'music' },
  { label: '⚔️ Batalha', query: 'batalha', kind: 'music', event: 'music' },
  { label: '😌 Calma', query: 'calmo', kind: 'music', event: 'music' },
  { label: '😄 Alegre', query: 'alegre', kind: 'music', event: 'music' },
  { label: '👹 Chefe', query: 'chefe', kind: 'music', event: 'music' },
  { label: '🏎️ Corrida', query: 'corrida', kind: 'music', event: 'music' },
  { label: '👻 Terror', query: 'terror', kind: 'music', event: 'music' },
];
export function parseOpenverseAudio(data: unknown, kind: 'sound' | 'music', limit = 12): ExternalSound[] {
  const results = (data as { results?: any[] })?.results || [];
  return results
    .filter((r) => r?.url && ['cc0', 'by', 'pdm'].includes(String(r.license || '').toLowerCase()))
    .slice(0, limit)
    .map((r) => {
      const lic = String(r.license).toUpperCase();
      const license = lic === 'PDM' ? 'Public Domain' : lic === 'CC0' ? 'CC0' : `CC ${lic}${r.license_version ? ` ${r.license_version}` : ''}`;
      const creator = String(r.creator || 'autor desconhecido');
      const title = String(r.title || 'Som sem título').slice(0, 90);
      const sourceUrl = String(r.foreign_landing_url || '');
      return {
        id: `openverse_${r.id}`, kind, title, url: String(r.url),
        source: `Openverse${r.source ? ` · ${r.source}` : ''}`, license, creator, sourceUrl,
        attribution: String(r.attribution || `${title} — ${creator}, ${license}${sourceUrl ? `: ${sourceUrl}` : ''}`),
        durationSec: r.duration ? Math.round(Number(r.duration) / 1000) : undefined,
      };
    });
}
const audioSearchCache = new Map<string, { at: number; sounds: ExternalSound[] }>();
export async function searchExternalSounds(
  query: string, kind: 'sound' | 'music',
  options: { fetchFn?: typeof fetch; limit?: number } = {},
): Promise<ExternalSound[]> {
  const doFetch = options.fetchFn ?? ((url: string, init?: RequestInit) => fetch(url, init));
  // Sem filtro category: ao vivo, category=sound_effect devolve 0 para
  // termos comuns (coin/jump). Fallback: frase completa -> palavras-chave.
  const english = englishSoundQuery(query);
  const attempts = Array.from(new Set([
    kind === 'music' && !/music|loop|song/.test(english) ? `${english} music` : english,
    english.split(/\s+/).slice(0, 2).join(' '),
    english.split(/\s+/)[0],
  ].filter(Boolean)));
  // v205: fundir varias tentativas (mais resultados uteis), deduplicar e
  // ordenar por duracao: efeito curto primeiro, musica longa primeiro.
  const cacheKey = options.fetchFn ? '' : `${kind}:${english}`;
  const cached = cacheKey ? audioSearchCache.get(cacheKey) : undefined;
  if (cached && Date.now() - cached.at < 5 * 60_000) return cached.sounds.slice(0, options.limit ?? 12);
  const byId = new Map<string, ExternalSound>();
  let lastError: Error | null = null;
  for (const attempt of attempts) {
    try {
      const params = new URLSearchParams({ q: attempt, license: 'cc0,by', page_size: String(Math.max(options.limit ?? 12, 20)) });
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 12000) : null;
      let res: Response;
      try { res = await doFetch(`https://api.openverse.org/v1/audio/?${params.toString()}`, { headers: { Accept: 'application/json' }, signal: ctrl?.signal }); }
      catch (e) { if (ctrl?.signal.aborted) throw new Error('Openverse áudio demorou mais de 12s (timeout)'); throw e; }
      finally { if (timer) clearTimeout(timer); }
      if (!res.ok) throw new Error(`Openverse áudio HTTP ${res.status}${res.status === 429 ? ' (limite anónimo; tenta daqui a pouco)' : ''}`);
      for (const snd of parseOpenverseAudio(await res.json(), kind, 20)) if (!byId.has(snd.id)) byId.set(snd.id, snd);
      if (byId.size >= (options.limit ?? 12)) break;
    } catch (e) { lastError = e instanceof Error ? e : new Error('Openverse indisponível'); if (byId.size) break; }
  }
  if (!byId.size && lastError) throw lastError;
  const sounds = [...byId.values()].sort((a, b) => kind === 'music'
    ? (b.durationSec || 0) - (a.durationSec || 0)
    : (a.durationSec || 999) - (b.durationSec || 999)).slice(0, options.limit ?? 12);
  if (!sounds.length) throw new Error(`Sem sons CC0/CC BY para “${query}” no Openverse. Tenta outro termo — nada foi fingido.`);
  if (cacheKey) { if (audioSearchCache.size > 40) audioSearchCache.clear(); audioSearchCache.set(cacheKey, { at: Date.now(), sounds }); }
  return sounds;
}
export const guessAudioEvent = (query: string, kind: 'sound' | 'music'): AudioEvent => {
  if (kind === 'music') return 'music';
  const t = normText(query);
  if (/moeda|coin|ponto|pickup|estrela/.test(t)) return 'coin';
  if (/passo|footstep|andar/.test(t)) return 'step';
  if (/correr|running/.test(t)) return 'run';
  if (/agua|splash|salpico/.test(t)) return 'splash';
  if (/salto|jump/.test(t)) return 'jump';
  if (/aterra|land|queda/.test(t)) return 'land';
  if (/faca|knife/.test(t)) return 'knife';
  if (/espada|sword/.test(t)) return 'sword';
  if (/tiro|shoot|gunshot|disparo/.test(t)) return 'shot';
  if (/soco|murro|punch/.test(t)) return 'punch';
  if (/cao|gato|cavalo|passaro|animal|latido|miado/.test(t)) return 'animal';
  if (/ataque/.test(t)) return 'attack';
  if (/vitoria|victory|win|fanfarra/.test(t)) return 'win';
  if (/derrota|game over|lose/.test(t)) return 'lose';
  if (/clique|click|botao|ui/.test(t)) return 'ui';
  if (/ambiente|vento|chuva|floresta|mar|passaro|ambience/.test(t)) return 'ambience';
  if (/dano|hit|impacto|explosao/.test(t)) return 'hit';
  return 'interact';
};

// ---------- Motor WebAudio: buses, ducking, síntese própria ----------
interface Engine {
  ctx: AudioContext; master: GainNode; buses: Record<AudioBus, GainNode>;
  ambientNodes: AudioNode[]; musicTimer: number; external: Map<string, HTMLAudioElement[]>; poolIdx: Map<string, number>;
}
let engine: Engine | null = null;
const failedSceneUrls = new Set<string>(); // evita loop de fallback amb<->música
function ensureEngine(profile: ProjectAudioProfile): Engine | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!engine) {
    const ctx = new AC();
    const master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
    const buses = {} as Record<AudioBus, GainNode>;
    (Object.keys(AUDIO_BUS_LABEL) as AudioBus[]).forEach((b) => { const g = ctx.createGain(); g.connect(master); buses[b] = g; });
    engine = { ctx, master, buses, ambientNodes: [], musicTimer: 0, external: new Map(), poolIdx: new Map() };
  }
  (Object.keys(AUDIO_BUS_LABEL) as AudioBus[]).forEach((b) => {
    engine!.buses[b].gain.setTargetAtTime(profile.enabled ? clampVolume(profile.volumes[b]) : 0, engine!.ctx.currentTime, 0.03);
  });
  if (engine.ctx.state === 'suspended') void engine.ctx.resume().catch(() => undefined);
  return engine;
}
let spatialDest: AudioNode | null = null; let pitchMul = 1; // v236
function tone(eng: Engine, bus: AudioBus, freqIn: number, dur: number, type: OscillatorType, vol: number, slideToIn?: number, delay = 0) {
  const freq = freqIn * pitchMul; const slideTo = slideToIn ? slideToIn * pitchMul : undefined;
  const t0 = eng.ctx.currentTime + delay;
  const osc = eng.ctx.createOscillator(); const gain = eng.ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(spatialDest || eng.buses[bus]); osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function noise(eng: Engine, bus: AudioBus, dur: number, vol: number, filterFreq: number, delay = 0) {
  const t0 = eng.ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(eng.ctx.sampleRate * dur));
  const buffer = eng.ctx.createBuffer(1, len, eng.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = eng.ctx.createBufferSource(); src.buffer = buffer;
  const filter = eng.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = filterFreq;
  const gain = eng.ctx.createGain(); gain.gain.value = vol;
  filter.frequency.value = filterFreq * pitchMul; src.connect(filter); filter.connect(gain); gain.connect(spatialDest || eng.buses[bus]); src.start(t0);
}
function synthEvent(eng: Engine, event: AudioEvent, profile: ProjectAudioProfile) {
  const scale = audioMoodFor(profile.learned.environment).scale;
  switch (event) {
    case 'jump': tone(eng, 'sfx', 300, 0.18, 'sine', 0.28, 620); noise(eng,'sfx',0.08,0.10,900); break;
    case 'step': noise(eng,'sfx',0.09,0.20,520+Math.random()*180); tone(eng,'sfx',92+Math.random()*22,0.07,'sine',0.13,58); break;
    case 'run': noise(eng,'sfx',0.11,0.32,760+Math.random()*260); tone(eng,'sfx',105+Math.random()*28,0.09,'sine',0.20,62); break;
    case 'splash': noise(eng,'sfx',0.22,0.30,2400); noise(eng,'sfx',0.16,0.18,1100,0.05); break;
    case 'land': noise(eng, 'sfx', 0.16, 0.5, 420); tone(eng, 'sfx', 110, 0.14, 'sine', 0.4, 60); break;
    case 'coin': tone(eng, 'sfx', 988, 0.09, 'square', 0.22); tone(eng, 'sfx', 1319, 0.22, 'square', 0.22, undefined, 0.08); break;
    case 'hit': noise(eng, 'sfx', 0.25, 0.7, 900); tone(eng, 'sfx', 180, 0.28, 'sawtooth', 0.35, 70); break;
    case 'attack': noise(eng, 'sfx', 0.18, 0.45, 2600); tone(eng, 'sfx', 880, 0.16, 'triangle', 0.3, 240); break;
    case 'interact': tone(eng, 'sfx', scale[1], 0.14, 'sine', 0.4); tone(eng, 'sfx', scale[2], 0.2, 'sine', 0.4, undefined, 0.1); break;
    case 'win': scale.concat([scale[3] * 2]).forEach((f, i) => tone(eng, 'sfx', f, 0.34, 'triangle', 0.42, undefined, i * 0.13)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(eng, 'sfx', f, 0.36, 'triangle', 0.4, undefined, i * 0.17)); break;
    case 'ui': tone(eng, 'ui', 660, 0.07, 'sine', 0.35, 880); break;
    // v232 publico sintetizado: gritos (vozes desafinadas a subir), palmas
    // (ruido curto repetido), vaia (tom a descer), contagem e morte grave.
    case 'cheer': for(let i=0;i<7;i++)tone(eng,'sfx',520+Math.random()*520,0.5,'sawtooth',0.10,900+Math.random()*500,i*0.07); noise(eng,'sfx',0.8,0.16,1800); break;
    case 'clap': for(let i=0;i<9;i++)noise(eng,'sfx',0.05,0.30,3200,i*0.11+Math.random()*0.03); break;
    case 'boo': for(let i=0;i<5;i++)tone(eng,'sfx',300+Math.random()*80,0.55,'sawtooth',0.09,170,i*0.09); break;
    case 'count': tone(eng,'ui',440,0.16,'square',0.32); break;
    case 'go': tone(eng,'ui',880,0.42,'square',0.36,1320); noise(eng,'sfx',0.5,0.14,2200); break;
    case 'death': tone(eng,'sfx',196,1.1,'sine',0.5,49); noise(eng,'sfx',0.7,0.22,500); break;
    case 'shot': noise(eng,'sfx',0.16,0.85,5200); tone(eng,'sfx',150,0.18,'sawtooth',0.45,55); noise(eng,'sfx',0.35,0.20,900,0.03); break; // v236 tiro seco+eco
    case 'punch': noise(eng,'sfx',0.10,0.55,1100); tone(eng,'sfx',95,0.12,'sine',0.55,48); break;
    case 'sword': noise(eng,'sfx',0.22,0.34,4200); tone(eng,'sfx',1450,0.20,'triangle',0.16,520); break;
    case 'knife': noise(eng,'sfx',0.12,0.28,5600); tone(eng,'sfx',1900,0.10,'triangle',0.10,760); break;
    case 'animal': tone(eng,'sfx',620,0.14,'triangle',0.30,880); tone(eng,'sfx',740,0.16,'triangle',0.26,520,0.15); break;
    case 'breath': noise(eng,'sfx',0.34,0.30,900); noise(eng,'sfx',0.26,0.22,650,0.20); break; // v237 uff cansado
    case 'door': tone(eng,'sfx',180,0.22,'triangle',0.30,120); noise(eng,'sfx',0.18,0.16,700,0.05); break; // v237 porta
    default: break;
  }
}
function duckMusic(eng: Engine, profile: ProjectAudioProfile) {
  const t = eng.ctx.currentTime;
  eng.buses.music.gain.cancelScheduledValues(t);
  eng.buses.music.gain.setTargetAtTime(clampVolume(profile.volumes.music) * 0.35, t, 0.03);
  eng.buses.music.gain.setTargetAtTime(profile.enabled ? clampVolume(profile.volumes.music) : 0, t + 0.45, 0.25);
}
export interface PlayAudioOptions { distance?: number; pan?: number; listener?: {x:number;z:number}; source?: {x:number;z:number}; cameraYaw?: number }
const occurrenceByEvent = new Map<string, number>();
export function playGameAudio(profile: ProjectAudioProfile, event: AudioEvent, options: PlayAudioOptions = {}): boolean {
  if (!profile.enabled) return false;
  const eng = ensureEngine(profile); if (!eng) return false;
  if (event === 'hit' || event === 'win' || event === 'lose') duckMusic(eng, profile);
  // v236 espacial: distancia/lado/abafamento + variacao por ocorrencia
  const occ = (occurrenceByEvent.get(event) || 0) + 1; occurrenceByEvent.set(event, occ);
  pitchMul = soundVariation(event, profile.learned.environment, occ);
  const spatial = options.listener && options.source
    ? spatialAudioFor(options.listener, options.source, options.cameraYaw || 0)
    : options.distance !== undefined
      ? spatialAudioFor({x:0,z:0},{x:(options.pan||0)*options.distance,z:-Math.sqrt(Math.max(0,options.distance**2-((options.pan||0)*options.distance)**2))},0)
      : null;
  let spatialNodes: AudioNode[] = [];
  if (spatial) {
    const g = eng.ctx.createGain(); g.gain.value = Math.max(0.02, spatial.gain);
    const f = eng.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = spatial.lowpassHz;
    let head: AudioNode = g;
    if (typeof eng.ctx.createStereoPanner === 'function') { const panNode = eng.ctx.createStereoPanner(); panNode.pan.value = spatial.pan; g.connect(panNode); head = panNode; }
    head.connect(f); f.connect(eng.buses[eventBus(event)]);
    spatialDest = g; spatialNodes = [g, f];
    window.setTimeout(() => { spatialNodes.forEach((n) => { try { n.disconnect(); } catch { /* ok */ } }); }, 4000);
  }
  const assigned = profile.assignments[event];
  if (assigned?.url && event !== 'music' && event !== 'ambience') {
    try {
      // v207 pool de 4 por URL (moedas rápidas não se cortam) e SEM
      // crossOrigin: não passa por WebAudio, e 'anonymous' fazia falhar
      // qualquer servidor sem CORS. Falha -> síntese (fallback audível).
      let pool = eng.external.get(assigned.url);
      if (!pool) {
        if (eng.external.size > 24) { const first = eng.external.keys().next().value; if (first) eng.external.delete(first); }
        pool = Array.from({ length: 4 }, () => { const a = new Audio(assigned.url); a.preload = 'auto'; return a; });
        eng.external.set(assigned.url, pool);
      }
      const idx = (eng.poolIdx.get(assigned.url) || 0) % pool.length;
      eng.poolIdx.set(assigned.url, idx + 1);
      const audio = pool[idx];
      audio.volume = clampVolume(profile.volumes[eventBus(event)], 0.9) * (spatial ? spatial.gain : 1); audio.playbackRate = Math.max(0.7, Math.min(1.4, pitchMul));
      try { audio.currentTime = 0; } catch { /* stream sem seek */ }
      void audio.play().catch(() => synthEvent(eng, event, profile));
      spatialDest = null; return true;
    } catch { /* cai para síntese */ }
  }
  synthEvent(eng, event, profile);
  spatialDest = null; pitchMul = 1;
  return true;
}
export function startSceneAudio(profile: ProjectAudioProfile): boolean {
  if (!profile.enabled) return false;
  const eng = ensureEngine(profile); if (!eng) return false;
  stopSceneAudio();
  // Ambiente externo ou vento/água sintetizado com LFO (loop sem ficheiro).
  const amb = profile.assignments.ambience;
  if (amb?.url && !failedSceneUrls.has(amb.url)) {
    const audio = new Audio(amb.url); audio.loop = true; // sem crossOrigin (ver playGameAudio)
    audio.volume = clampVolume(profile.volumes.ambience, 0.55);
    eng.external.set(`scene:${amb.url}`, [audio]);
    // Fallback: externo falhou (CORS/rede/formato) -> ambiente sintetizado.
    const fallback = () => { failedSceneUrls.add(amb.url); if (engine === eng) startSceneAudio({ ...profile, assignments: { ...profile.assignments, ambience: undefined } }); };
    audio.addEventListener('error', fallback, { once: true });
    void audio.play().catch(fallback);
  } else {
    const len = eng.ctx.sampleRate * 3;
    const buffer = eng.ctx.createBuffer(1, len, eng.ctx.sampleRate);
    const data = buffer.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
    const src = eng.ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = eng.ctx.createBiquadFilter(); filter.type = 'lowpass';
    filter.frequency.value = profile.learned.environment === 'island' ? 900 : 520;
    const gain = eng.ctx.createGain(); gain.gain.value = 0.5;
    const lfo = eng.ctx.createOscillator(); lfo.frequency.value = 0.13;
    const lfoGain = eng.ctx.createGain(); lfoGain.gain.value = 220;
    lfo.connect(lfoGain); lfoGain.connect(filter.frequency);
    src.connect(filter); filter.connect(gain); gain.connect(eng.buses.ambience);
    src.start(); lfo.start(); eng.ambientNodes = [src, lfo, gain, filter];
  }
  // Música externa em loop ou pad generativo na escala do ambiente.
  const music = profile.assignments.music;
  if (music?.url && !failedSceneUrls.has(music.url)) {
    const audio = new Audio(music.url); audio.loop = true;
    audio.volume = clampVolume(profile.volumes.music, 0.5);
    eng.external.set(`scene:${music.url}`, [audio]);
    const fallback = () => { failedSceneUrls.add(music.url); if (engine === eng) startSceneAudio({ ...profile, assignments: { ...profile.assignments, music: undefined } }); };
    audio.addEventListener('error', fallback, { once: true });
    void audio.play().catch(fallback);
  } else {
    const scale = audioMoodFor(profile.learned.environment).scale;
    let step = 0;
    const chord = () => {
      if (!engine) return;
      const root = scale[step % scale.length];
      [root / 2, root, root * 1.5].forEach((f) => tone(eng, 'music', f, 2.6, 'triangle', 0.11));
      if (step % 2 === 0) tone(eng, 'music', scale[(step + 2) % scale.length] * 2, 0.5, 'sine', 0.06, undefined, 0.7);
      step += 1;
    };
    chord();
    eng.musicTimer = window.setInterval(chord, 2400);
  }
  return true;
}
export function stopSceneAudio(): void {
  if (!engine) return;
  engine.ambientNodes.forEach((n) => { try { (n as AudioBufferSourceNode).stop?.(); } catch { /* já parado */ } try { n.disconnect(); } catch { /* ok */ } });
  engine.ambientNodes = [];
  if (engine.musicTimer) { clearInterval(engine.musicTimer); engine.musicTimer = 0; }
  engine.external.forEach((pool, key) => { if (key.startsWith('scene:')) { pool.forEach((a) => a.pause()); engine!.external.delete(key); } });
}
export const GAME_AUDIO_HELP = [
  `🔊 **Áudio do jogo — skill adaptativa por projeto** (${gameAudioVersion})`,
  '• `/sons` ou “mostra os sons do jogo” — perfil aprendido deste projeto (ambiente/género/clima/volumes/atribuições).',
  '• “procura som de moeda para o jogo” · “mete música de aventura no jogo” · “procura ambiente de floresta para o jogo” — Openverse CC0/CC BY dentro da app, importa e liga ao evento.',
  '• “liga o som do jogo” / “desliga o som do jogo” · “volume da música 40” · “testa os sons do jogo”.',
  '• No Estúdio 3D → 🔊 Áudio: buses música/ambiente/efeitos/UI, testar cada evento, importar ficheiro/URL, exportar créditos.',
  '• Sons espaciais/variados v236: volume, lado e abafamento pela distância (tiro longe baixo/abafado, perto alto/nítido) e tom diferente a cada ocorrência/ambiente — nunca o mesmo som clássico repetido. Troca qualquer som no painel ou pelo chat.\n' +
  '• Sem sons externos, a síntese própria dá vida: salto, aterragem, moeda, dano, ataque, vitória/derrota + música/ambiente do ambiente. O preview toca ao primeiro toque (regra do browser).',
].join('\n');

export interface AudioChatCommand {
  kind: 'help' | 'summary' | 'search' | 'toggle' | 'volume' | 'test' | 'sources';
  query?: string; soundKind?: 'sound' | 'music'; event?: AudioEvent;
  bus?: AudioBus; volume?: number; enabled?: boolean; instruction: string;
}
export function parseAudioChatCommand(raw: string): AudioChatCommand | null {
  const text = raw.trim(); const t = normText(text);
  if (!t) return null;
  if (/^\/(sons?|audio|musica)\b/.test(t)) {
    const rest = text.replace(/^\/(sons?|audio|musica)\s*/i, '').trim();
    if (!rest || /^(ajuda|help)$/i.test(rest)) return { kind: 'help', instruction: text };
    const kind = /musica|music/.test(normText(rest)) || /^\/musica/.test(t) ? 'music' : 'sound';
    const query = rest.replace(/^(musica|music|som|sons|audio|ambiente)\s+(de\s+)?/i, '').trim() || rest;
    return { kind: 'search', query, soundKind: kind, event: guessAudioEvent(rest, kind), instruction: text };
  }
  if (/^\/(fontes-musica|fontesmusica|musica-livre)\b/.test(t) || /\b(fontes?|sites?)\b.{0,30}\b(musica|sons)\b.{0,30}\b(gratis|livre|comercial|jogo)/.test(t) || /\bmusica\b.{0,24}\b(gratis|livre)\b.{0,24}\b(comercial|jogo)/.test(t) || /\bbandlab\b/.test(t)) {
    return { kind: 'sources', instruction: text };
  }
  if (/\b(mostra|ver|lista|resumo)\b.{0,24}\b(sons|audio|musica)\b.{0,20}\bjogo\b/.test(t) || /\bskill de audio\b/.test(t)) {
    return { kind: 'summary', instruction: text };
  }
  if (/\b(liga|ligar|ativa|ativar|desliga|desligar|silencia|silenciar|mute)\b.{0,24}\b(som|sons|audio|musica)\b/.test(t) && /\bjogo\b/.test(t)) {
    return { kind: 'toggle', enabled: !/\b(desliga|desligar|silencia|silenciar|mute)\b/.test(t), instruction: text };
  }
  const vol = t.match(/\bvolume\b.{0,20}\b(musica|ambiente|efeitos?|sfx|ui|botoes?)\b\D{0,12}(\d{1,3})\b/);
  if (vol) {
    const bus: AudioBus = vol[1] === 'musica' ? 'music' : vol[1] === 'ambiente' ? 'ambience' : /ui|bot/.test(vol[1]) ? 'ui' : 'sfx';
    return { kind: 'volume', bus, volume: Math.min(100, Number(vol[2])) / 100, instruction: text };
  }
  if (/\btesta(r)?\b.{0,20}\bsons?\b.{0,20}\bjogo\b/.test(t)) return { kind: 'test', instruction: text };
  const search = text.match(/^(?:procura|procurar|busca|buscar|pesquisa|pesquisar|encontra|arranja|mete|coloca|poe|põe|adiciona|importa)\s+(?:um\s+|uma\s+)?(som|sons|musica|música|ambiente|audio|áudio)\s+(?:de\s+|do\s+|da\s+)?(.+)$/i);
  if (search && /\bjogo\b/.test(t)) {
    const kind = /musica|música/.test(normText(search[1])) ? 'music' : 'sound';
    const query = search[2].replace(/\s+(para|no|ao)\s+o?\s*jogo.*$/i, '').trim();
    if (query) return { kind: 'search', query, soundKind: kind, event: guessAudioEvent(`${search[1]} ${query}`, kind), instruction: text };
  }
  return null;
}

// ---------- musica-livre-comercial-fontes-v209 ----------
// Fontes de música/sons gratuitas para uso comercial e jogos. Regra da app:
// só entra automaticamente o que é CC0/CC BY (comercial permitido; CC BY
// exige atribuição, que guardamos/exportamos). NC/ND/SA ficam fora da
// pesquisa automática. BandLab é para CRIAR música (não é biblioteca livre
// com API): exporta de lá e importa o ficheiro no painel Áudio.
export interface CommercialMusicSource { name: string; url: string; license: string; kind: string; note: string; inApp: boolean }
export const COMMERCIAL_MUSIC_SOURCES: CommercialMusicSource[] = [
  { name: 'Openverse áudio', url: 'https://openverse.org/audio', license: 'CC0/CC BY (filtrado na app)', kind: 'música + efeitos', inApp: true,
    note: 'Pesquisa/importação dentro da app sem chave (Freesound/Jamendo/Wikimedia). É a fonte principal: “mete música de aventura no jogo”.' },
  { name: 'Kevin MacLeod / Incompetech', url: 'https://incompetech.com/music/royalty-free/', license: 'CC BY 4.0', kind: 'música de jogo/filme', inApp: false,
    note: 'Clássico dos jogos indie: uso comercial com atribuição “Kevin MacLeod (incompetech.com)”. Descarrega e importa no painel Áudio.' },
  { name: 'Free Music Archive', url: 'https://freemusicarchive.org/', license: 'CC por faixa (ver cada uma)', kind: 'música', inApp: false,
    note: 'Filtra por CC0/CC BY para comercial; evita NC/ND. Confirma a licença da faixa antes de publicar.' },
  { name: 'Pixabay Music', url: 'https://pixabay.com/music/', license: 'Pixabay Content License', kind: 'música + efeitos', inApp: false,
    note: 'Uso comercial sem atribuição obrigatória, mas não redistribuir o ficheiro sozinho como stock. Importa o download no painel.' },
  { name: 'Uppbeat (free tier)', url: 'https://uppbeat.io/', license: 'Grátis com atribuição/créditos', kind: 'música', inApp: false,
    note: 'Plano grátis com limites e atribuição; confirma os termos da faixa. Bom para loops de jogo.' },
  { name: 'Kenney Audio', url: 'https://kenney.nl/assets/category:Audio', license: 'CC0', kind: 'efeitos/UI de jogo', inApp: false,
    note: 'Packs de sons de jogo CC0 (UI, impactos, jingles). Descarrega o pack e importa os ficheiros.' },
  { name: 'OpenGameArt', url: 'https://opengameart.org/', license: 'CC0/CC-BY/GPL por item', kind: 'música + efeitos', inApp: false,
    note: 'Feito para jogos; confirma a licença de cada item (GPL tem obrigações próprias).' },
  { name: 'BandLab', url: 'https://www.bandlab.com/', license: 'A tua criação', kind: 'criar música', inApp: false,
    note: 'Estúdio online grátis para compores a tua música (loops/instrumentos). Não é biblioteca livre pesquisável na app: exporta MP3/WAV e importa em Jogo 3D → Áudio.' },
];
export function isCommercialSafeLicense(license: string): boolean {
  const l = String(license || '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ');
  if (/\bNC\b|NONCOMMERCIAL|NON COMMERCIAL|\bND\b|NODERIV/.test(l)) return false;
  return /CC0|PUBLIC DOMAIN|PDM|CC BY(?!\s*NC)|PIXABAY/.test(l);
}
export const commercialMusicSourcesText = () => [
  '🎵 **Música grátis para uso comercial/jogos** (musica-livre-comercial-fontes-v209)',
  'Dentro da app, já: **Openverse CC0/CC BY** — diz “mete música de aventura no jogo” ou /musica batalha; importa, liga à cena e guarda atribuição/créditos. CC0 = sem atribuição; CC BY = comercial com crédito (exportamos os créditos). NC/ND ficam fora.',
  ...COMMERCIAL_MUSIC_SOURCES.filter((s) => !s.inApp).map((s) => `• **${s.name}** (${s.license}) — ${s.note} ${s.url}`),
  'Depois de descarregar de fora: Jogo 3D → 🔊 Áudio → importar ficheiro/URL e ligar ao evento. Nunca uses música comercial conhecida sem licença — mesmo “só para testar” publicado pode dar strike.',
].join('\n');
