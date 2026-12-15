// fontes-jogos-alem-wikipedia-v257: referências de jogos com imagens,
// género/tags e descrição. FreeToGame sem chave (atribuição + link),
// RAWG só com chave própria da pessoa (atribuição), Openverse CC para
// imagens licenciadas. Screenshots são referência visual: nunca copiar
// assets/nome/arte para dentro do jogo criado.
export const gameReferenceSourcesVersion = 'fontes-jogos-alem-wikipedia-v257';

export interface GameReferenceSource {
  title: string; url: string; origin: string; snippet: string;
  imageUrl?: string; license?: string; attribution?: string;
}
type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;
const clean = (v: unknown, n = 320) => String(v || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const norm = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const https = (v: unknown) => /^https:\/\//i.test(String(v || '')) ? String(v) : '';

export function isGameReferenceQuery(query: string): boolean {
  return /\b(jogo|jogos|game|games|gameplay|subway|endless|shooter|fps|corrida|racing|pesca|fishing|plataforma|platformer|futebol|soccer|aventura|adventure|puzzle|luta|fighting|sobrevivencia|survival)\b/i.test(norm(query));
}
export function freeToGameCategory(query: string): string {
  const t = norm(query);
  if (/shooter|tiros|fps|disparar/.test(t)) return 'shooter';
  if (/corrida|racing|carro|carros/.test(t)) return 'racing';
  if (/futebol|soccer|desporto|esporte|sports/.test(t)) return 'sports';
  if (/luta|fighting|combate/.test(t)) return 'fighting';
  if (/estrategia|strategy|torre|tower/.test(t)) return 'strategy';
  if (/cartas|card/.test(t)) return 'card';
  if (/mmo|mmorpg/.test(t)) return 'mmorpg';
  return '';
}
export function parseFreeToGameList(data: unknown, query: string, limit = 3): GameReferenceSource[] {
  const rows = Array.isArray(data) ? data : [];
  const terms = norm(query).split(/[^a-z0-9]+/).filter((x) => x.length >= 4 && !['jogo','jogos','game','games','regras','genero','gameplay','referencias'].includes(x));
  return rows.map((r: any) => {
    const hay = norm(`${r?.title || ''} ${r?.genre || ''} ${r?.short_description || ''} ${r?.platform || ''}`);
    const score = terms.reduce((a, term) => a + (hay.includes(term) ? 2 : 0), 0) + (/browser/i.test(String(r?.platform || '')) ? 0.2 : 0);
    return { r, score };
  }).filter(({ r }) => r?.title && https(r?.game_url || r?.freetogame_profile_url))
    .sort((a, b) => b.score - a.score).slice(0, limit).map(({ r }) => ({
      title: clean(r.title, 90),
      url: https(r.freetogame_profile_url) || https(r.game_url),
      origin: 'FreeToGame',
      snippet: clean(`${r.genre || 'Jogo'} · ${r.platform || ''} · ${r.short_description || ''} Referência de género/gameplay; não copiar assets.`),
      imageUrl: https(r.thumbnail) || undefined,
      license: 'Referência FreeToGame (screenshot do jogo; não reutilizar como asset)',
      attribution: 'Dados de jogos por FreeToGame.com',
    }));
}
export function parseFreeToGameDetail(data: unknown): GameReferenceSource | null {
  const r: any = data;
  if (!r?.title) return null;
  const shot = Array.isArray(r.screenshots) ? r.screenshots.find((s: any) => https(s?.image)) : null;
  return {
    title: clean(r.title, 90), url: https(r.freetogame_profile_url) || https(r.game_url), origin: 'FreeToGame',
    snippet: clean(`${r.genre || ''} · ${r.description || r.short_description || ''}`),
    imageUrl: https(shot?.image) || https(r.thumbnail) || undefined,
    license: 'Referência FreeToGame (screenshot do jogo; não reutilizar como asset)',
    attribution: 'Dados de jogos por FreeToGame.com',
  };
}
export function parseRawgList(data: unknown, limit = 3): GameReferenceSource[] {
  const rows = Array.isArray((data as any)?.results) ? (data as any).results : [];
  return rows.slice(0, limit).filter((r: any) => r?.name && r?.slug).map((r: any) => ({
    title: clean(r.name, 90), url: `https://rawg.io/games/${encodeURIComponent(String(r.slug))}`, origin: 'RAWG',
    snippet: clean(`${(r.genres || []).map((g: any) => g.name).join(', ')} · tags: ${(r.tags || []).slice(0, 6).map((g: any) => g.name).join(', ')} · lançado ${r.released || 's/d'}. Referência de género/gameplay; não copiar assets.`),
    imageUrl: https(r.background_image) || undefined,
    license: 'Referência RAWG (imagem do jogo; não reutilizar como asset)',
    attribution: 'Dados e imagens de referência por RAWG.io',
  }));
}
export function parseOpenverseImages(data: unknown, limit = 2): GameReferenceSource[] {
  const rows = Array.isArray((data as any)?.results) ? (data as any).results : [];
  return rows.slice(0, limit).filter((r: any) => https(r?.foreign_landing_url || r?.url)).map((r: any) => ({
    title: clean(r.title || 'Imagem licenciada', 90), url: https(r.foreign_landing_url) || https(r.url), origin: 'Openverse',
    snippet: clean(`Imagem CC de referência visual (${r.license || 'licença no resultado'} ${r.license_version || ''}); confirmar licença antes de reutilizar.`),
    imageUrl: https(r.thumbnail) || https(r.url) || undefined,
    license: clean(`${r.license || ''} ${r.license_version || ''}`, 40),
    attribution: clean(r.attribution || r.creator || 'Openverse', 240),
  }));
}
async function getJson(doFetch: FetchFn, url: string, signal?: AbortSignal): Promise<unknown> {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 4500) : null;
  const onAbort = () => ctrl?.abort();
  signal?.addEventListener?.('abort', onAbort, { once: true });
  try {
    const res = await doFetch(url, { headers: { Accept: 'application/json' }, signal: ctrl?.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (text.length > 2_500_000) throw new Error('resposta grande');
    return JSON.parse(text);
  } finally { if (timer) clearTimeout(timer); signal?.removeEventListener?.('abort', onAbort); }
}
/** Pesquisa fontes de jogo além da Wikipédia. Nunca lança: fonte que falha
 * simplesmente não entra, e o blueprint diz honestamente o que voltou. */
export async function searchGameReferenceSources(
  query: string,
  opts: { rawgKey?: string; signal?: AbortSignal; fetchFn?: FetchFn } = {},
): Promise<GameReferenceSource[]> {
  if (!isGameReferenceQuery(query)) return [];
  const doFetch = opts.fetchFn || fetch;
  const category = freeToGameCategory(query);
  const tasks: Array<Promise<GameReferenceSource[]>> = [
    (async () => {
      const url = `https://www.freetogame.com/api/games?sort-by=popularity${category ? `&category=${encodeURIComponent(category)}` : ''}`;
      const list = parseFreeToGameList(await getJson(doFetch, url, opts.signal), query, 2);
      // Detalhe do melhor resultado traz screenshots reais do jogo.
      return list;
    })().catch(() => []),
    (async () => {
      const q = encodeURIComponent(`${query} game screenshot gameplay`.slice(0, 140));
      return parseOpenverseImages(await getJson(doFetch,
        `https://api.openverse.org/v1/images/?q=${q}&license_type=commercial,modification&page_size=4`, opts.signal), 2);
    })().catch(() => []),
  ];
  const rawgKey = String(opts.rawgKey || '').trim();
  if (rawgKey) tasks.push((async () => {
    const q = encodeURIComponent(query.slice(0, 120));
    return parseRawgList(await getJson(doFetch,
      `https://api.rawg.io/api/games?key=${encodeURIComponent(rawgKey)}&search=${q}&page_size=3`, opts.signal), 3);
  })().catch(() => []));
  const settled = await Promise.allSettled(tasks);
  const out: GameReferenceSource[] = []; const seen = new Set<string>();
  for (const s of settled) if (s.status === 'fulfilled') for (const r of s.value) {
    if (!seen.has(r.url)) { seen.add(r.url); out.push(r); }
  }
  // Fontes de jogo primeiro; Wikipédia (quando vier do aiRouter) fica depois.
  return out.slice(0, 5);
}
export const GAME_REFERENCE_SOURCES_CATALOG = [
  { name: 'FreeToGame', key: 'sem chave', use: 'catálogo free-to-play: género, plataforma, descrição, thumbnail e screenshots no detalhe', terms: 'atribuição com link; máx. ~10 pedidos/s; screenshots só referência' },
  { name: 'RAWG', key: 'chave própria opcional nas Definições', use: '500 mil+ jogos: géneros, tags, screenshots, plataformas', terms: 'atribuição com link; screenshots só referência' },
  { name: 'Openverse', key: 'sem chave (anónimo limitado)', use: 'imagens CC com licença/atribuição por resultado', terms: 'respeitar licença de cada imagem' },
  { name: 'GitHub', key: 'sem chave (token opcional)', use: 'repos/lógica de jogos open-source', terms: 'licença de cada repo' },
  { name: 'Wikipedia', key: 'sem chave', use: 'regras/história do género (complemento, não fonte única)', terms: 'CC BY-SA' },
] as const;
export function validateGameReferenceSources(): boolean {
  const ftg = parseFreeToGameList([
    { title: 'Arena Shooter X', genre: 'Shooter', platform: 'Web Browser', short_description: 'FPS arena', thumbnail: 'https://example.com/a.jpg', game_url: 'https://example.com/a', freetogame_profile_url: 'https://www.freetogame.com/a' },
    { title: 'Farm Valley', genre: 'Simulation', platform: 'PC', short_description: 'farm', thumbnail: 'https://example.com/b.jpg', game_url: 'https://example.com/b' },
  ], 'jogo shooter arena');
  const rawg = parseRawgList({ results: [{ name: 'Metro Runner', slug: 'metro-runner', background_image: 'https://example.com/m.jpg', genres: [{ name: 'Action' }], tags: [{ name: 'endless' }], released: '2020-01-01' }] });
  const ov = parseOpenverseImages({ results: [{ title: 'City game', foreign_landing_url: 'https://example.com/c', thumbnail: 'https://example.com/c.jpg', license: 'by', license_version: '4.0', attribution: 'Foto por Ana, CC BY 4.0' }] });
  return isGameReferenceQuery('cria jogo tipo Subway') && freeToGameCategory('jogo de tiros') === 'shooter'
    && ftg[0]?.origin === 'FreeToGame' && !!ftg[0]?.imageUrl && /FreeToGame/.test(ftg[0]?.attribution || '')
    && rawg[0]?.origin === 'RAWG' && !!rawg[0]?.imageUrl && ov[0]?.origin === 'Openverse'
    && GAME_REFERENCE_SOURCES_CATALOG.length >= 5;
}
