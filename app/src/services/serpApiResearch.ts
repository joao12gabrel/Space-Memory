// serpapi-pesquisa-fontes-v289
// SerpApi opcional com a chave da pessoa, guardada só no cofre do aparelho.
// A pesquisa envia apenas a query minimizada diretamente do navegador para
// a SerpApi; a chave nunca entra em backups, prompts, fontes ou logs da app.
// Sem chave (ou se a SerpApi falhar/CORS bloquear), as fontes atuais continuam.
import type { WebSource } from '../types/spaceMemory';
import { recordSerpApiSpend } from './serpApiBudget'; // v322 contador/teto: nunca estourar 250/mês

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

const clean = (value: unknown, max = 420) => String(value || '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, max);
const httpsUrl = (value: unknown) => {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' ? url.toString() : '';
  } catch { return ''; }
};

export function buildSerpApiSearchUrl(query: string, apiKey: string): string {
  const params = new URLSearchParams({
    engine: 'google',
    q: clean(query, 160),
    hl: 'pt',
    gl: 'pt',
    num: '5',
    api_key: apiKey.trim(),
  });
  return `https://serpapi.com/search.json?${params.toString()}`;
}

export function parseSerpApiOrganicResults(data: unknown, date: string, limit = 5): WebSource[] {
  const rows = Array.isArray((data as any)?.organic_results) ? (data as any).organic_results : [];
  const out: WebSource[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const url = httpsUrl(row?.link);
    const title = clean(row?.title, 140);
    if (!url || !title || seen.has(url)) continue;
    seen.add(url);
    out.push({
      title,
      url,
      snippet: clean(row?.snippet || row?.rich_snippet?.top?.detected_extensions?.join(' · ') || 'Resultado de pesquisa web; abrir a fonte para confirmar.'),
      date: clean(row?.date, 40) || date,
      origin: 'SerpApi · Google',
    });
    if (out.length >= limit) break;
  }
  return out;
}

export async function searchSerpApiSources(
  query: string,
  apiKey: string,
  date: string,
  opts: { signal?: AbortSignal; fetchFn?: FetchFn; countBudget?: boolean } = {},
): Promise<WebSource[]> {
  const key = apiKey.trim();
  const cleanQuery = clean(query, 160);
  if (!key || cleanQuery.length < 2) return [];
  // v322: teto diário/mensal manda — sem orçamento, fontes grátis continuam.
  if (opts.countBudget !== false && !recordSerpApiSpend(1).ok) return [];
  const doFetch = opts.fetchFn || fetch;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  const onAbort = () => controller?.abort();
  opts.signal?.addEventListener?.('abort', onAbort, { once: true });
  try {
    const res = await doFetch(buildSerpApiSearchUrl(cleanQuery, key), {
      headers: { Accept: 'application/json' },
      signal: controller?.signal,
    });
    if (!res.ok) return [];
    const text = await res.text();
    if (!text || text.length > 2_500_000) return [];
    return parseSerpApiOrganicResults(JSON.parse(text), date, 5);
  } catch {
    return [];
  } finally {
    if (timer) clearTimeout(timer);
    opts.signal?.removeEventListener?.('abort', onAbort);
  }
}

export function validateSerpApiResearch(): boolean {
  const parsed = parseSerpApiOrganicResults({
    organic_results: [
      { title: 'Regras do futebol', link: 'https://example.com/futebol', snippet: 'Campo, equipas e golos.' },
      { title: 'Duplicado', link: 'https://example.com/futebol', snippet: 'não entra' },
      { title: 'Inseguro', link: 'http://example.com/x', snippet: 'não entra' },
    ],
  }, '15/12/2026');
  const url = new URL(buildSerpApiSearchUrl('regras futebol 11 contra 11', 'chave-de-teste'));
  return parsed.length === 1
    && parsed[0].origin === 'SerpApi · Google'
    && parsed[0].url === 'https://example.com/futebol'
    && url.hostname === 'serpapi.com'
    && url.searchParams.get('engine') === 'google'
    && url.searchParams.get('hl') === 'pt'
    && url.searchParams.get('gl') === 'pt';
}
