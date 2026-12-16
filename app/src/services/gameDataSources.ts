// fontes-dados-jogos-auditadas-v324
// v324 fontes externas de dados de jogos auditadas (pedido do Joao
// 2026-12-16): procurar bases/repositórios existentes para alimentar a
// nossa base de dados de jogos (v323) sem scraping proibido nem assets
// comerciais. Aceites com ganho real: Giant Bomb «concepts» (taxonomia
// de mecânicas, chave opcional dele nas Definições) e Wikidata (CC0,
// sem chave, CORS aberto). Catálogos só de títulos (IGDB/MobyGames/
// Hyprime/GameDataBase) não alimentam regras/HUD/controlos — ver doc.
export const gameDataSourcesVersion = 'fontes-gratis-ligadas-v325';

export interface GameDataSourceAudit {
  name: string; verdict: 'integrada' | 'catalogo' | 'recusada';
  provides: string; key: string; limits: string; terms: string; url: string;
}
export const GAME_DATA_SOURCES_AUDIT: GameDataSourceAudit[] = [
  { name: 'Giant Bomb (concepts)', verdict: 'integrada', provides: 'taxonomia de conceitos/mecânicas de jogo (ex. cover system) + jogos por conceito — alimenta regras, não só títulos', key: 'chave grátis opcional nas Definições (conta dele)', limits: '200 pedidos/recurso/hora, deteção de velocidade', terms: 'uso não comercial; comercial só com permissão', url: 'https://www.giantbomb.com/api/' },
  { name: 'Wikidata', verdict: 'integrada', provides: 'factos CC0 de jogos/géneros via SPARQL, sem chave, CORS aberto', key: 'sem chave', limits: 'uso justo, timeout de query', terms: 'CC0', url: 'https://www.wikidata.org/' },
  { name: 'FreeToGame', verdict: 'integrada', provides: 'catálogo free-to-play género/tags/screenshots de referência (já v257)', key: 'sem chave', limits: '~10 pedidos/s', terms: 'atribuição com link; screenshots só referência', url: 'https://www.freetogame.com/' },
  { name: 'RAWG', verdict: 'integrada', provides: 'géneros/tags/screenshots (já v257)', key: 'chave opcional nas Definições', limits: 'plano grátis com limites', terms: 'atribuição com link; screenshots só referência', url: 'https://rawg.io/' },
  { name: 'Quaternius', verdict: 'catalogo', provides: 'packs low-poly animados; maioria CC0, 2 kits recentes com licença própria QAL (sem redistribuir assets)', key: 'sem chave (download manual)', limits: 'sem API pública', terms: 'licença por pack — verificar antes de usar', url: 'https://quaternius.com/' },
  { name: 'OpenGameArt', verdict: 'catalogo', provides: 'arte/áudio da comunidade; licença por item (CC0/CC-BY/CC-BY-SA/OGA-BY/GPL)', key: 'sem chave (manual)', limits: 'sem API pública estável', terms: 'GPL/share-alike têm obrigações — só CC0/CC-BY com atribuição', url: 'https://opengameart.org/' },
  { name: 'Poly Pizza', verdict: 'integrada', provides: 'pesquisa de modelos low-poly GLB (Kenney/Quaternius/KayKit/Google Poly), filtro CC0, atribuição por modelo', key: 'chave grátis opcional nas Definições', limits: 'API com chave grátis', terms: 'CC0 ou CC BY por modelo — filtrar CC0, guardar atribuição', url: 'https://poly.pizza/' },
  { name: 'Openverse áudio', verdict: 'integrada', provides: 'efeitos/música CC0/CC BY (Freesound/Jamendo/Wikimedia) sem chave — já ligado no áudio do jogo', key: 'sem chave', limits: 'limite anónimo (429 possível)', terms: 'filtrar CC0/CC BY; NC/ND fora', url: 'https://openverse.org/audio' },
  { name: 'ambientCG', verdict: 'catalogo', provides: 'texturas PBR CC0 com API pública', key: 'sem chave', limits: 'uso justo', terms: 'CC0', url: 'https://ambientcg.com/' },
  { name: 'Kenney áudio/UI', verdict: 'catalogo', provides: 'packs CC0 de sons/UI/modelos, download manual', key: 'sem chave', limits: 'sem API', terms: 'CC0', url: 'https://kenney.nl/' },
  { name: 'Mixkit / SFXMint', verdict: 'recusada', provides: 'sons grátis mas licença própria/limites de download e API — Openverse CC0 cobre sem risco', key: 'sem chave/conta', limits: 'downloads limitados', terms: 'licença própria, verificar por item', url: 'https://mixkit.co/' },
  { name: 'IGDB', verdict: 'recusada', provides: 'catálogo enorme de títulos/capas/screenshots, sem regras/HUD/controlos', key: 'conta Twitch + Client ID/Secret (segredo não pode ir no browser, sem CORS)', limits: '4 pedidos/s', terms: 'grátis não comercial; comercial por parceria + atribuição', url: 'https://api-docs.igdb.com/' },
  { name: 'MobyGames', verdict: 'recusada', provides: 'catálogo histórico/créditos, sem regras de género', key: 'API paga (Hobbyist ~$9.99/mês)', limits: '0.2 pedidos/s no hobbyist', terms: 'subscrição; comercial muito mais caro', url: 'https://www.mobygames.com/info/api/' },
  { name: 'Hyprime / GameDataBase / datasets HF-Kaggle', verdict: 'recusada', provides: 'catálogos de títulos/géneros (ODbL e afins), sem mecânicas/HUD/controlos utilizáveis', key: 'sem chave (download pesado)', limits: 'ficheiros grandes, desatualizam', terms: 'ODbL exige partilha igual da base derivada', url: 'https://huggingface.co/datasets/aurostron/hyprime' },
];

export interface ExternalGameFact { title: string; url: string; snippet: string; origin: string; license: string }
const clean = (v: unknown, n = 220) => String(v ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const https = (v: unknown) => { const s = String(v ?? ''); return s.startsWith('https://') ? s : ''; };

/** Giant Bomb /concepts: mecânicas nomeadas com descrição — o que
 *  alimenta regras (ex. «Cover System»), ao contrário de catálogos. */
export function parseGiantBombConcepts(data: unknown, limit = 4): ExternalGameFact[] {
  const rows = (data as { results?: unknown[] })?.results;
  if (!Array.isArray(rows)) return [];
  const out: ExternalGameFact[] = [];
  for (const row of rows) {
    const r = row as Record<string, unknown>;
    const title = clean(r.name, 90); const url = https(r.site_detail_url);
    if (!title || !url) continue;
    out.push({ title: `Conceito/mecânica: ${title}`, url, snippet: clean(r.deck || r.description), origin: 'Giant Bomb', license: 'Referência Giant Bomb (uso não comercial; não copiar texto/arte)' });
    if (out.length >= limit) break;
  }
  return out;
}
export async function searchGiantBombConcepts(query: string, apiKey: string, opts: { signal?: AbortSignal; fetchFn?: typeof fetch } = {}): Promise<ExternalGameFact[]> {
  if (!apiKey.trim()) return [];
  const doFetch = opts.fetchFn || fetch;
  const url = `https://www.giantbomb.com/api/concepts/?api_key=${encodeURIComponent(apiKey.trim())}&format=json&limit=10&filter=name:${encodeURIComponent(query.slice(0, 60))}&field_list=name,deck,site_detail_url`;
  const res = await doFetch(url, { signal: opts.signal });
  if (!res.ok) return [];
  return parseGiantBombConcepts(await res.json());
}

/** Wikidata SPARQL (CC0, sem chave, CORS): jogos conhecidos do género
 *  como referência factual — nunca regras inventadas a partir de títulos. */
export function parseWikidataGames(data: unknown, limit = 4): ExternalGameFact[] {
  const rows = (data as { results?: { bindings?: unknown[] } })?.results?.bindings;
  if (!Array.isArray(rows)) return [];
  const out: ExternalGameFact[] = [];
  for (const row of rows) {
    const r = row as Record<string, { value?: string }>;
    const title = clean(r.gameLabel?.value, 90); const url = https(r.game?.value);
    if (!title || !url || /^Q\d+$/.test(title)) continue;
    out.push({ title, url, snippet: clean(r.genreLabel?.value ? `Género Wikidata: ${r.genreLabel.value}` : 'Jogo no Wikidata (factos CC0)'), origin: 'Wikidata', license: 'CC0 (factos Wikidata)' });
    if (out.length >= limit) break;
  }
  return out;
}
export function wikidataGenreQuery(genreLabelEn: string): string {
  const safe = genreLabelEn.replace(/["\\]/g, '').slice(0, 60);
  return `SELECT ?game ?gameLabel ?genreLabel WHERE { ?genre rdfs:label "${safe}"@en. ?game wdt:P31/wdt:P279* wd:Q7889; wdt:P136 ?genre. SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en". } } LIMIT 8`;
}
export async function searchWikidataGames(genreLabelEn: string, opts: { signal?: AbortSignal; fetchFn?: typeof fetch } = {}): Promise<ExternalGameFact[]> {
  const doFetch = opts.fetchFn || fetch;
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(wikidataGenreQuery(genreLabelEn))}`;
  const res = await doFetch(url, { signal: opts.signal, headers: { Accept: 'application/sparql-results+json' } });
  if (!res.ok) return [];
  return parseWikidataGames(await res.json());
}

/** Poly Pizza: modelos GLB pesquisáveis, só CC0/CC BY com atribuição. */
export interface PolyPizzaModel { title: string; url: string; downloadUrl: string; license: string; attribution: string }
export function parsePolyPizzaModels(data: unknown, limit = 6): PolyPizzaModel[] {
  const rows = (data as { results?: unknown[] })?.results;
  if (!Array.isArray(rows)) return [];
  const out: PolyPizzaModel[] = [];
  for (const row of rows) {
    const r = row as Record<string, unknown>;
    const title = clean(r.Title || r.title, 90); const downloadUrl = https(r.Download || r.download);
    const lic = clean(r.Licence || r.License || r.license, 40);
    if (!title || !downloadUrl || /NC|ND|GPL/i.test(lic)) continue;
    out.push({ title, url: https(r.URL || r.url) || downloadUrl, downloadUrl, license: lic || 'CC0/CC BY (verificar na página)', attribution: clean(r.Attribution || r.attribution, 160) });
    if (out.length >= limit) break;
  }
  return out;
}
export async function searchPolyPizzaModels(query: string, apiKey: string, opts: { signal?: AbortSignal; fetchFn?: typeof fetch } = {}): Promise<PolyPizzaModel[]> {
  if (!apiKey.trim()) return [];
  const doFetch = opts.fetchFn || fetch;
  const res = await doFetch(`https://api.poly.pizza/v1.1/search/${encodeURIComponent(query.slice(0, 60))}?License=1&Limit=12`, { signal: opts.signal, headers: { 'x-auth-token': apiKey.trim() } });
  if (!res.ok) return [];
  return parsePolyPizzaModels(await res.json());
}

export function validateGameDataSources(): boolean {
  const gb = parseGiantBombConcepts({ results: [{ name: 'Cover System', deck: 'Player takes cover behind objects.', site_detail_url: 'https://www.giantbomb.com/cover-system/3015-1/' }, { name: '', site_detail_url: 'http://inseguro' }] });
  const wd = parseWikidataGames({ results: { bindings: [{ game: { value: 'https://www.wikidata.org/entity/Q1' }, gameLabel: { value: 'Jogo Exemplo' }, genreLabel: { value: 'first-person shooter' } }, { game: { value: 'https://www.wikidata.org/entity/Q2' }, gameLabel: { value: 'Q2' } }] } });
  return gb.length === 1 && gb[0].origin === 'Giant Bomb' && /Cover System/.test(gb[0].title)
    && wd.length === 1 && wd[0].license.includes('CC0')
    && GAME_DATA_SOURCES_AUDIT.filter((s) => s.verdict === 'integrada').length >= 4
    && GAME_DATA_SOURCES_AUDIT.some((s) => s.name === 'IGDB' && s.verdict === 'recusada')
    && GAME_DATA_SOURCES_AUDIT.some((s) => s.name === 'MobyGames' && s.verdict === 'recusada')
    && wikidataGenreQuery('tower defense').includes('tower defense')
    && parsePolyPizzaModels({ results: [{ Title: 'Comboio', Download: 'https://static.poly.pizza/x.glb', Licence: 'CC0' }, { Title: 'Mau', Download: 'https://static.poly.pizza/y.glb', Licence: 'CC BY-NC' }] }).length === 1
    && GAME_DATA_SOURCES_AUDIT.some((s) => s.name === 'Poly Pizza' && s.verdict === 'integrada')
    && GAME_DATA_SOURCES_AUDIT.some((s) => s.name === 'Openverse áudio' && s.verdict === 'integrada');
}
