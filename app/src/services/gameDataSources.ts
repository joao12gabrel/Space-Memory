// v324 fontes externas de dados de jogos auditadas (pedido do Joao
// 2026-12-16): procurar bases/repositórios existentes para alimentar a
// nossa base de dados de jogos (v323) sem scraping proibido nem assets
// comerciais. Aceites com ganho real: Giant Bomb «concepts» (taxonomia
// de mecânicas, chave opcional dele nas Definições) e Wikidata (CC0,
// sem chave, CORS aberto). Catálogos só de títulos (IGDB/MobyGames/
// Hyprime/GameDataBase) não alimentam regras/HUD/controlos — ver doc.
export const gameDataSourcesVersion = 'fontes-dados-jogos-auditadas-v324';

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

export function validateGameDataSources(): boolean {
  const gb = parseGiantBombConcepts({ results: [{ name: 'Cover System', deck: 'Player takes cover behind objects.', site_detail_url: 'https://www.giantbomb.com/cover-system/3015-1/' }, { name: '', site_detail_url: 'http://inseguro' }] });
  const wd = parseWikidataGames({ results: { bindings: [{ game: { value: 'https://www.wikidata.org/entity/Q1' }, gameLabel: { value: 'Jogo Exemplo' }, genreLabel: { value: 'first-person shooter' } }, { game: { value: 'https://www.wikidata.org/entity/Q2' }, gameLabel: { value: 'Q2' } }] } });
  return gb.length === 1 && gb[0].origin === 'Giant Bomb' && /Cover System/.test(gb[0].title)
    && wd.length === 1 && wd[0].license.includes('CC0')
    && GAME_DATA_SOURCES_AUDIT.filter((s) => s.verdict === 'integrada').length >= 4
    && GAME_DATA_SOURCES_AUDIT.some((s) => s.name === 'IGDB' && s.verdict === 'recusada')
    && GAME_DATA_SOURCES_AUDIT.some((s) => s.name === 'MobyGames' && s.verdict === 'recusada')
    && wikidataGenreQuery('tower defense').includes('tower defense');
}
