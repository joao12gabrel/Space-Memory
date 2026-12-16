// v341 SerpApi Google Imagens como REFERÊNCIA (ideia do Joao: mais fontes
// para validar/aprender). Só com a chave dele em Definições e dentro do
// orçamento/contador SerpApi existente. Resultados são de terceiros com
// origem indicada: nunca imagem gerada, nunca guardar como própria, nunca
// treino, nunca copiar asset. Sem scraping: é a API oficial da SerpApi.
import { recordSerpApiSpend } from './serpApiBudget';

export interface ImageReferenceResult {
  id: string;
  title: string;
  sourceName: string;
  sourceUrl: string; // página de origem
  thumbUrl?: string;
  origin: 'SerpApi · Google Imagens';
  referenceOnly: true;
  trainingExcluded: true;
  note: string;
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;
const clean = (v: unknown, n = 160) => String(v || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const https = (v: unknown) => { try { const u = new URL(String(v || '')); return u.protocol === 'https:' ? u.toString() : ''; } catch { return ''; } };

export function buildSerpApiImagesUrl(query: string, apiKey: string): string {
  const params = new URLSearchParams({
    engine: 'google_images', q: clean(query, 160), hl: 'pt', gl: 'pt',
    safe: 'active', api_key: apiKey.trim(),
  });
  return `https://serpapi.com/search.json?${params.toString()}`;
}

export function parseSerpApiImageResults(data: unknown, limit = 3): ImageReferenceResult[] {
  const rows = Array.isArray((data as any)?.images_results) ? (data as any).images_results : [];
  const out: ImageReferenceResult[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const sourceUrl = https(row?.link);
    const title = clean(row?.title, 120);
    if (!sourceUrl || !title || seen.has(sourceUrl)) continue;
    seen.add(sourceUrl);
    out.push({
      id: `serpimg_${out.length}_${sourceUrl.slice(0, 60)}`,
      title,
      sourceName: clean(row?.source, 60) || 'fonte na página de origem',
      sourceUrl,
      thumbUrl: https(row?.thumbnail) || undefined,
      origin: 'SerpApi · Google Imagens',
      referenceOnly: true,
      trainingExcluded: true,
      note: 'Referência de terceiros para validar/comparar — não gerada, não guardar como tua, não usar em treino.',
    });
    if (out.length >= limit) break;
  }
  return out;
}

export async function searchSerpApiImageReferences(
  query: string, apiKey: string,
  opts: { signal?: AbortSignal; fetchFn?: FetchFn; countBudget?: boolean; limit?: number } = {},
): Promise<ImageReferenceResult[]> {
  const key = apiKey.trim();
  if (!key || clean(query).length < 2) return [];
  if (opts.countBudget !== false && !recordSerpApiSpend(1).ok) return []; // teto manda
  const doFetch = opts.fetchFn || fetch;
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 8000) : null;
  const onAbort = () => ctrl?.abort();
  opts.signal?.addEventListener?.('abort', onAbort, { once: true });
  try {
    const res = await doFetch(buildSerpApiImagesUrl(query, key), { headers: { Accept: 'application/json' }, signal: ctrl?.signal });
    if (!res.ok) return [];
    const text = await res.text();
    if (!text || text.length > 2_500_000) return [];
    return parseSerpApiImageResults(JSON.parse(text), opts.limit ?? 3);
  } catch { return []; } finally {
    if (timer) clearTimeout(timer);
    opts.signal?.removeEventListener?.('abort', onAbort);
  }
}

export function imageReferencesNote(refs: ImageReferenceResult[]): string {
  if (!refs.length) return '';
  const lines = refs.map((r) => `- [${r.title}](${r.sourceUrl}) · ${r.sourceName} · via ${r.origin}`);
  return `\n\n🔎 Referências encontradas (SerpApi · Google Imagens, só para validar/comparar — não geradas, não são tuas, não entram em treino):\n${lines.join('\n')}\nDiz-me com Fixe/Não fixe se condizem com o que pediste; isso alimenta a memória de imagens.`;
}

export function validateSerpApiImageReferences(): boolean {
  const parsed = parseSerpApiImageResults({ images_results: [
    { title: 'Cão deitado', link: 'https://example.com/cao', source: 'Example', thumbnail: 'https://example.com/t.jpg' },
    { title: 'Dup', link: 'https://example.com/cao', source: 'Example' },
    { title: 'Inseguro', link: 'http://example.com/x', source: 'X' },
  ] });
  const url = new URL(buildSerpApiImagesUrl('cão deitado', 'chave-de-teste'));
  return parsed.length === 1 && parsed[0].referenceOnly && parsed[0].trainingExcluded
    && parsed[0].origin === 'SerpApi · Google Imagens'
    && url.hostname === 'serpapi.com' && url.searchParams.get('engine') === 'google_images'
    && /não geradas/.test(imageReferencesNote(parsed));
}
