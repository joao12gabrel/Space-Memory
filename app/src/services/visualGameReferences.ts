// Referências visuais na pesquisa/análise de jogo (pedido do Joao
// 2026-12-16): além de texto/fontes, a IA vê imagens do género e vídeos
// YouTube como referência, compara com a cena fotografada e aponta
// divergências estéticas concretas (paleta, layout, HUD, câmara,
// elementos em falta/a mais) como sugestões do híbrido um clique/chat.
//
// Regras duras: nada de scraping Google/Bing Images. Imagens só de fontes
// licenciadas já ligadas (Openverse/Wikimedia CC sem chave; stock
// Pexels/Pixabay/Unsplash com chave da pessoa, referência/edição, nunca
// treino) e screenshots de referência FreeToGame/RAWG (comparar, nunca
// copiar assets/arte/nome comercial). YouTube só metadados/frames
// públicos leves: com chave SerpApi da pessoa, engine youtube devolve
// título/canal/miniatura pública; sem chave não há pesquisa YouTube
// grátis honesta (oEmbed só serve para link conhecido) — diz-se isso.
// Chaves só nas Definições do telemóvel, nunca em chat/logs/fontes.
import { searchGameReferenceSources, gameReferenceEnglishQuery } from './gameReferenceSources';
import { searchLicensedImages, type LicensedImageSource } from './imageWebSearch';
import { callStructuredModel } from './aiRouter';
import { guessResearchGenre } from './researchMemory';
import { recordSerpApiSpend } from './serpApiBudget'; // v322 YouTube via SerpApi também conta no teto
import type { AppSettings } from '../types/spaceMemory';

export const visualGameReferencesVersion = 'referencias-visuais-genero-comparacao-cena-v306';

export interface VisualReference {
  kind: 'imagem' | 'youtube';
  title: string;
  url: string; // página da fonte/vídeo
  thumbUrl?: string; // miniatura pública pequena
  origin: string; // Openverse/Wikimedia/Pexels/FreeToGame/RAWG/YouTube via SerpApi
  license: string;
  attribution: string;
  note: string; // o que esta referência mostra (descrição curta)
}
export interface VisualComparison {
  ran: boolean;
  model: string;
  ms: number;
  divergences: string[]; // estética/layout/HUD/câmara concretos
  missing: string[];
  extra: string[];
  summary: string;
  note: string; // honesto: o que foi comparado e o que não foi
}
export interface LearnedVisualRefs {
  genre: string;
  at: number;
  refs: VisualReference[];
  lessons: string[]; // o que a referência ensinou (divergências confirmadas)
  confirmed: boolean; // «Fixe» confirmou
  failedNote?: string; // «Não fixe» força nova pesquisa
  uses: number;
}

const clean = (v: unknown, n = 200) => String(v || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const https = (v: unknown) => /^https:\/\//i.test(String(v || '')) ? String(v) : '';
type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

// ---------- YouTube leve via SerpApi (chave da pessoa) ----------
export function buildSerpApiYoutubeUrl(query: string, apiKey: string): string {
  const params = new URLSearchParams({
    engine: 'youtube',
    search_query: clean(query, 120),
    hl: 'pt',
    gl: 'PT',
    api_key: apiKey.trim(),
  });
  return `https://serpapi.com/search.json?${params.toString()}`;
}
export function parseSerpApiYoutubeResults(data: unknown, limit = 2): VisualReference[] {
  const rows = Array.isArray((data as any)?.video_results) ? (data as any).video_results : [];
  const out: VisualReference[] = [];
  for (const row of rows) {
    const url = https(row?.link);
    const title = clean(row?.title, 120);
    if (!url || !title || !/youtube\.com|youtu\.be/.test(url)) continue;
    const thumb = https(row?.thumbnail?.static || row?.thumbnail?.rich || row?.thumbnail) || undefined;
    out.push({
      kind: 'youtube', title, url, thumbUrl: thumb,
      origin: 'YouTube via SerpApi',
      license: 'Referência YouTube (metadados/miniatura pública; vídeo não descarregado, não reutilizar como asset)',
      attribution: clean(row?.channel?.name || 'Canal YouTube', 80),
      note: clean(`${row?.channel?.name || ''} · ${row?.length || ''} · ${row?.description || 'gameplay de referência do género'}`),
    });
    if (out.length >= limit) break;
  }
  return out;
}
export async function searchYoutubeReferences(query: string, apiKey: string, opts: { signal?: AbortSignal; fetchFn?: FetchFn; countBudget?: boolean } = {}): Promise<VisualReference[]> {
  const key = apiKey.trim();
  if (!key) return []; // sem chave não há pesquisa YouTube grátis honesta
  if (opts.countBudget !== false && !recordSerpApiSpend(1).ok) return []; // v322 teto manda
  const doFetch = opts.fetchFn || fetch;
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 8000) : null;
  const onAbort = () => ctrl?.abort();
  opts.signal?.addEventListener?.('abort', onAbort, { once: true });
  try {
    const res = await doFetch(buildSerpApiYoutubeUrl(`${gameReferenceEnglishQuery(query)} gameplay`, key), {
      headers: { Accept: 'application/json' }, signal: ctrl?.signal,
    });
    if (!res.ok) return [];
    const text = await res.text();
    if (!text || text.length > 2_500_000) return [];
    return parseSerpApiYoutubeResults(JSON.parse(text), 2);
  } catch { return []; } finally {
    if (timer) clearTimeout(timer);
    opts.signal?.removeEventListener?.('abort', onAbort);
  }
}

// ---------- recolha de referências visuais do género ----------
export async function collectVisualReferences(settings: AppSettings, prompt: string, opts: { signal?: AbortSignal } = {}): Promise<VisualReference[]> {
  const stockSources: LicensedImageSource[] = ['Openverse', 'Wikimedia Commons'];
  if (settings.pexelsKey?.trim()) stockSources.push('Pexels');
  if (settings.pixabayKey?.trim()) stockSources.push('Pixabay');
  if (settings.unsplashKey?.trim()) stockSources.push('Unsplash');
  const [gameRefs, licensed, youtube] = await Promise.allSettled([
    searchGameReferenceSources(prompt, { rawgKey: settings.rawgKey, signal: opts.signal }),
    searchLicensedImages(gameReferenceEnglishQuery(prompt), {
      sources: stockSources, limit: 6,
      keys: { pexelsKey: settings.pexelsKey, pixabayKey: settings.pixabayKey, unsplashKey: settings.unsplashKey },
    }),
    searchYoutubeReferences(prompt, settings.serpApiKey || '', { signal: opts.signal }),
  ]);
  const out: VisualReference[] = [];
  const seen = new Set<string>();
  const push = (r: VisualReference) => {
    const k = r.thumbUrl || r.url;
    if (!r.url || seen.has(k)) return;
    seen.add(k); out.push(r);
  };
  if (gameRefs.status === 'fulfilled') for (const r of gameRefs.value) {
    if (!r.imageUrl) continue;
    push({ kind: 'imagem', title: r.title, url: r.url, thumbUrl: r.imageUrl, origin: r.origin,
      license: r.license || 'referência (não reutilizar como asset)', attribution: r.attribution || r.origin, note: clean(r.snippet) });
  }
  if (licensed.status === 'fulfilled') for (const r of licensed.value.results.slice(0, 3)) {
    push({ kind: 'imagem', title: r.title, url: r.sourceUrl, thumbUrl: r.thumbUrl, origin: r.source,
      license: r.license, attribution: r.attribution, note: clean(`Imagem licenciada de referência visual (${r.license}); comparar paleta/layout, nunca copiar.` ) });
  }
  if (youtube.status === 'fulfilled') youtube.value.forEach(push);
  // Leve no telemóvel: no máximo 4 referências, imagens primeiro.
  return out.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'imagem' ? -1 : 1)).slice(0, 4);
}

// ---------- aprendizagem por género (como a pesquisa de texto) ----------
const KEY = 'space-memory-visual-refs-v306';
function loadAll(): LearnedVisualRefs[] {
  try { const raw = localStorage.getItem(KEY); const list = raw ? JSON.parse(raw) : []; return Array.isArray(list) ? list.filter((r) => r && r.genre) : []; }
  catch { return []; }
}
function saveAll(list: LearnedVisualRefs[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 24))); } catch { /* quota: sem fingir que guardou */ }
}
export function loadVisualRefs(genre: string): LearnedVisualRefs | null {
  return loadAll().find((r) => r.genre === genre) || null;
}
export function reusableVisualRefs(genre: string): LearnedVisualRefs | null {
  const r = loadVisualRefs(genre);
  return r && r.confirmed && !r.failedNote && r.refs.length >= 1 ? r : null;
}
export function recordVisualRefs(genre: string, refs: VisualReference[], lessons: string[] = []): LearnedVisualRefs {
  const prev = loadVisualRefs(genre);
  const entry: LearnedVisualRefs = {
    genre, at: Date.now(),
    refs: refs.filter((r) => https(r.url)).slice(0, 4),
    lessons: Array.from(new Set([...(prev?.lessons || []), ...lessons.map((l) => clean(l, 160)).filter(Boolean)])).slice(0, 8),
    confirmed: !!(prev?.confirmed && !prev.failedNote && refs.length),
    uses: prev?.uses || 0,
  };
  saveAll([entry, ...loadAll().filter((r) => r.genre !== genre)]);
  return entry;
}
export function markVisualRefsReused(genre: string): void {
  const list = loadAll(); const r = list.find((x) => x.genre === genre);
  if (r) { r.uses += 1; saveAll(list); }
}
/** «Fixe» confirma as referências do género; «Não fixe» força nova pesquisa. */
export function applyFeedbackToVisualRefs(vote: 'up' | 'down', genre: string, note = ''): string {
  const list = loadAll(); const r = list.find((x) => x.genre === genre);
  if (!r) return '';
  if (vote === 'up') { r.confirmed = true; r.failedNote = undefined; saveAll(list); return `🖼 Referências visuais de ${genre} confirmadas pelo teu «Fixe» — reutilizo-as nas próximas criações.`; }
  r.confirmed = false; r.failedNote = clean(note, 200) || 'feedback Não fixe'; saveAll(list);
  return `🖼 Referências visuais de ${genre} marcadas como falhadas pelo teu «Não fixe» — na próxima criação pesquiso referências novas.`;
}

// ---------- comparação visual cena × referências ----------
export function parseVisualComparisonJson(text: string): Omit<VisualComparison, 'ran' | 'model' | 'ms' | 'note'> | null {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const raw = JSON.parse(match[0]) as Record<string, unknown>;
    const arr = (v: unknown) => Array.isArray(v) ? v.map((x) => clean(x, 160)).filter(Boolean).slice(0, 6) : [];
    return {
      divergences: arr(raw.divergences), missing: arr(raw.missing), extra: arr(raw.extra),
      summary: clean(raw.summary, 300),
    };
  } catch { return null; }
}

export async function compareSceneWithReferences(settings: AppSettings, input: {
  prompt: string; genre: string; sceneImageDataUrl?: string; refs: VisualReference[];
}): Promise<VisualComparison> {
  const started = Date.now();
  const base = { divergences: [] as string[], missing: [] as string[], extra: [] as string[], summary: '' };
  if (!input.sceneImageDataUrl) {
    return { ...base, ran: false, model: '', ms: 0,
      note: 'Comparação visual: não — sem fotografia da cena agora; comparei só dados × plano, sem fingir que vi a cena nem as referências.' };
  }
  if (!input.refs.length) {
    return { ...base, ran: false, model: '', ms: 0,
      note: 'Comparação visual: não — nenhuma referência visual licenciada voltou agora (fontes sem resultados/chave); não inventei referências.' };
  }
  const system = 'És o comparador visual de jogos do Space Memory. Responde SÓ com JSON válido, sem markdown: {"divergences":[],"missing":[],"extra":[],"summary":"frase curta pt-PT"}. A imagem é a fotografia da cena aplicada do nosso jogo. As referências são descritas em texto (título/fonte/descrição) — compara paleta, layout, HUD, câmara e elementos do género. Nunca peças para copiar assets, arte, logótipos ou nome comercial das referências; sugere só melhorias próprias e concretas. Não inventes o que não se vê na fotografia.';
  const user = [
    `Pedido da pessoa: “${input.prompt.slice(0, 300)}” (género: ${input.genre}).`,
    'Referências visuais do género (só para comparar, nunca copiar):',
    ...input.refs.map((r, i) => `${i + 1}. [${r.origin}] ${r.title} — ${r.note}`),
    'Lista divergências estéticas concretas da nossa cena face ao que este género costuma mostrar, o que falta e o que está a mais.',
  ].join('\n');
  const res = await callStructuredModel(settings, { system, user, imageDataUrl: input.sceneImageDataUrl, timeoutMs: 20000, prefer: 'gemini' });
  const ms = Date.now() - started;
  if (!res) {
    return { ...base, ran: false, model: '', ms,
      note: 'Comparação visual: não — sem modelo de visão/chave disponível agora; referências recolhidas mas não comparadas, sem fingir visão.' };
  }
  const parsed = parseVisualComparisonJson(res.text);
  if (!parsed) {
    return { ...base, ran: true, model: res.label, ms,
      note: `Comparação visual: sim (${res.label}) mas a resposta não veio em JSON válido — não apliquei nada dela.` };
  }
  return { ...parsed, ran: true, model: res.label, ms,
    note: `Comparação visual: sim — fotografia da cena × ${input.refs.length} referência(s) do género descritas ao modelo ${res.label} (${(ms / 1000).toFixed(1)}s). As miniaturas das referências não foram enviadas ao modelo (só título/fonte/descrição), por direitos e peso; nada das referências é copiado para o jogo.` };
}

// ---------- nota leve para a mensagem (miniaturas pequenas com fonte) ----------
export function visualRefsNote(refs: VisualReference[], opts: { reused: boolean; genre: string; serpApiOn: boolean }): string {
  if (!refs.length) {
    return `🖼 Referências visuais: nenhuma voltou agora das fontes licenciadas${opts.serpApiOn ? ' nem do YouTube via SerpApi' : ' (YouTube precisa da tua chave SerpApi nas Definições; sem ela não há pesquisa YouTube grátis honesta)'}. Sem scraping de imagens, sem referências inventadas.`;
  }
  const lines = refs.map((r) => `- ${r.kind === 'youtube' ? '▶️' : '🖼'} [${r.title}](${r.url}) · ${r.origin} · ${r.license}`);
  return [
    opts.reused
      ? `🖼 Reutilizei as referências visuais aprendidas de ${opts.genre} (confirmadas pelo teu feedback) — sem pesquisar de novo:`
      : `🖼 Referências visuais do género recolhidas agora (licenciadas/YouTube leve, só para comparar — nunca copiar assets):`,
    ...lines,
  ].join('\n');
}

export function validateVisualGameReferences(): boolean {
  const yt = parseSerpApiYoutubeResults({ video_results: [
    { title: 'FPS arena gameplay', link: 'https://www.youtube.com/watch?v=abc123', channel: { name: 'Canal X' }, length: '10:00', thumbnail: { static: 'https://i.ytimg.com/vi/abc123/hq.jpg' } },
    { title: 'Fora', link: 'https://example.com/video' },
  ] });
  const parsed = parseVisualComparisonJson('lixo {"divergences":["HUD com taça"],"missing":["mira"],"extra":["árvores"],"summary":"ok"} fim');
  const note = visualRefsNote(yt, { reused: false, genre: 'fps', serpApiOn: true });
  const empty = visualRefsNote([], { reused: false, genre: 'fps', serpApiOn: false });
  const url = new URL(buildSerpApiYoutubeUrl('fps gameplay', 'chave-teste'));
  return yt.length === 1 && yt[0].kind === 'youtube' && /não descarregado/.test(yt[0].license)
    && parsed?.divergences[0] === 'HUD com taça' && parsed.missing[0] === 'mira'
    && parseVisualComparisonJson('sem json') === null
    && note.includes('YouTube via SerpApi') && empty.includes('SerpApi')
    && url.hostname === 'serpapi.com' && url.searchParams.get('engine') === 'youtube'
    && guessResearchGenre('jogo de futebol') === 'sports';
}
