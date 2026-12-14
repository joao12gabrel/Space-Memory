// Pesquisa de imagens na web — SÓ fontes licenciadas com API pública:
// Openverse (CC0/CC BY/CC BY-SA) e Wikimedia Commons (CC0/CC BY/CC BY-SA/domínio público).
// Sem raspar Google Imagens/Bing: imagens de terceiros sem licença clara não entram,
// nem para biblioteca, nem para dataset/treino. Atribuição guardada em cada importação.
// image-web-search-v129

export type LicensedImageSource = 'Openverse' | 'Wikimedia Commons';

export interface LicensedImageResult {
  id: string;
  source: LicensedImageSource;
  title: string;
  thumbUrl: string;
  imageUrl: string;
  sourceUrl: string;
  creator: string;
  license: string;
  licenseUrl?: string;
  attribution: string;
  tags: string[];
  width?: number;
  height?: number;
}

export interface LicensedImageSearchOutcome {
  results: LicensedImageResult[];
  errors: string[];
}

export function stripHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Só licenças que permitem reutilizar, modificar e usar no dataset com atribuição. */
export function isAllowedLicense(license: string): boolean {
  const l = license.toLowerCase().replace(/[_-]+/g, ' ').trim();
  if (!l) return false;
  if (/\bnc\b|noncommercial|non commercial|\bnd\b|no derivatives|gfdl|fair use|all rights/.test(l)) return false;
  return /^(cc0|cc by|cc by sa|public domain|pd\b|pdm)/.test(l) || l.includes('public domain');
}

function attributionLine(title: string, creator: string, license: string, source: string, sourceUrl: string): string {
  return `${title} — ${creator}, ${license}, via ${source}: ${sourceUrl}`;
}

export function parseOpenverseResults(data: unknown, query: string): LicensedImageResult[] {
  const results = (data as { results?: Array<Record<string, unknown>> })?.results || [];
  const out: LicensedImageResult[] = [];
  for (const r of results) {
    const imageUrl = typeof r.url === 'string' ? r.url : '';
    if (!imageUrl) continue;
    const rawLicense = String(r.license || '').toUpperCase();
    const license = `${rawLicense === 'CC0' || rawLicense.startsWith('CC ') ? rawLicense : `CC ${rawLicense}`} ${String(r.license_version || '')}`.trim();
    if (!isAllowedLicense(license)) continue;
    const title = stripHtml(r.title) || query;
    const creator = stripHtml(r.creator) || 'autor desconhecido';
    const sourceUrl = String(r.foreign_landing_url || r.detail_url || imageUrl);
    out.push({
      id: `openverse_${String(r.id || imageUrl)}`,
      source: 'Openverse',
      title,
      thumbUrl: typeof r.thumbnail === 'string' && r.thumbnail ? r.thumbnail : imageUrl,
      imageUrl,
      sourceUrl,
      creator,
      license,
      licenseUrl: typeof r.license_url === 'string' ? r.license_url : undefined,
      attribution: attributionLine(title, creator, license, 'Openverse', sourceUrl),
      tags: Array.isArray(r.tags) ? r.tags.map((t) => stripHtml((t as { name?: string })?.name ?? t)).filter(Boolean).slice(0, 8) : [],
      width: typeof r.width === 'number' ? r.width : undefined,
      height: typeof r.height === 'number' ? r.height : undefined,
    });
  }
  return out;
}

export function parseWikimediaResults(data: unknown, query: string): LicensedImageResult[] {
  const pages = (data as { query?: { pages?: Record<string, Record<string, unknown>> } })?.query?.pages || {};
  const out: LicensedImageResult[] = [];
  for (const page of Object.values(pages)) {
    const info = (page.imageinfo as Array<Record<string, unknown>> | undefined)?.[0];
    if (!info || typeof info.url !== 'string') continue;
    const mime = String(info.mime || '');
    if (mime && !/^image\/(jpeg|png|webp|gif)$/.test(mime)) continue;
    const meta = (info.extmetadata || {}) as Record<string, { value?: unknown }>;
    const license = stripHtml(meta.LicenseShortName?.value);
    if (!isAllowedLicense(license)) continue;
    const rawTitle = String(page.title || query).replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ');
    const title = stripHtml(rawTitle) || query;
    const creator = stripHtml(meta.Artist?.value) || 'autor desconhecido';
    const sourceUrl = String(info.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(String(page.title || ''))}`);
    out.push({
      id: `wikimedia_${String(page.pageid || info.url)}`,
      source: 'Wikimedia Commons',
      title,
      thumbUrl: typeof info.thumburl === 'string' && info.thumburl ? info.thumburl : info.url,
      imageUrl: info.url,
      sourceUrl,
      creator,
      license,
      licenseUrl: stripHtml(meta.LicenseUrl?.value) || undefined,
      attribution: attributionLine(title, creator, license, 'Wikimedia Commons', sourceUrl),
      tags: stripHtml(meta.Categories?.value).split('|').map((t) => t.trim()).filter(Boolean).slice(0, 8),
      width: typeof info.width === 'number' ? info.width : undefined,
      height: typeof info.height === 'number' ? info.height : undefined,
    });
  }
  return out;
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

export async function searchLicensedImages(
  query: string,
  options: { sources?: LicensedImageSource[]; limit?: number; fetchFn?: FetchFn } = {},
): Promise<LicensedImageSearchOutcome> {
  const q = query.trim();
  if (!q) return { results: [], errors: [] };
  const sources = options.sources?.length ? options.sources : (['Openverse', 'Wikimedia Commons'] as LicensedImageSource[]);
  const limit = Math.min(24, Math.max(4, options.limit ?? 18));
  const doFetch = options.fetchFn ?? ((url: string, init?: RequestInit) => fetch(url, init));
  const jobs: Array<Promise<LicensedImageResult[]>> = [];

  if (sources.includes('Openverse')) {
    const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license=cc0,by,by-sa&filter_dead=false&page_size=${limit}`;
    jobs.push((async () => {
      const res = await doFetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`Openverse HTTP ${res.status}`);
      return parseOpenverseResults(await res.json(), q);
    })());
  }
  if (sources.includes('Wikimedia Commons')) {
    const params = new URLSearchParams({
      action: 'query', format: 'json', origin: '*',
      generator: 'search', gsrsearch: `filetype:bitmap ${q}`, gsrnamespace: '6', gsrlimit: String(limit),
      prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '640',
    });
    jobs.push((async () => {
      const res = await doFetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`Wikimedia Commons HTTP ${res.status}`);
      return parseWikimediaResults(await res.json(), q);
    })());
  }

  const settled = await Promise.allSettled(jobs);
  const results: LicensedImageResult[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const s of settled) {
    if (s.status === 'rejected') {
      errors.push(s.reason instanceof Error ? s.reason.message : 'Fonte indisponível');
      continue;
    }
    for (const item of s.value) {
      const key = item.imageUrl.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      results.push(item);
    }
  }
  // Intercala as fontes para não esconder uma atrás da outra.
  results.sort((a, b) => a.source.localeCompare(b.source));
  const interleaved: LicensedImageResult[] = [];
  const bySource = new Map<string, LicensedImageResult[]>();
  for (const r of results) bySource.set(r.source, [...(bySource.get(r.source) || []), r]);
  let added = true;
  while (added) {
    added = false;
    for (const list of bySource.values()) {
      const next = list.shift();
      if (next) { interleaved.push(next); added = true; }
    }
  }
  return { results: interleaved.slice(0, limit * 2), errors };
}
