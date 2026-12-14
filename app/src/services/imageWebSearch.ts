// Pesquisa de imagens na web — SÓ fontes licenciadas com API pública:
// Openverse/Wikimedia (CC0/CC BY/CC BY-SA/domínio público, sem chave) +
// Pexels/Pixabay/Unsplash (bancos grandes, chave grátis opcional do utilizador).
// Sem raspar Google Imagens/Bing. Atribuição guardada em cada importação.
// Bancos stock: termos restringem treino IA/ML — importadas ficam fora do dataset.
// image-web-search-v130

export type LicensedImageSource = 'Openverse' | 'Wikimedia Commons' | 'Pexels' | 'Pixabay' | 'Unsplash';

export const STOCK_IMAGE_SOURCES: LicensedImageSource[] = ['Pexels', 'Pixabay', 'Unsplash'];

export interface StockImageKeys { pexelsKey?: string; pixabayKey?: string; unsplashKey?: string }

export const STOCK_SOURCE_INFO: Record<string, { keyUrl: string; license: string; note: string }> = {
  Pexels: { keyUrl: 'https://www.pexels.com/api/', license: 'Pexels License', note: 'Chave grátis em pexels.com/api (200 pedidos/hora).' },
  Pixabay: { keyUrl: 'https://pixabay.com/api/docs/', license: 'Pixabay Content License', note: 'Chave grátis em pixabay.com/api/docs (100 pedidos/min).' },
  Unsplash: { keyUrl: 'https://unsplash.com/oauth/applications', license: 'Unsplash License', note: 'Access Key grátis em unsplash.com/oauth/applications (50 pedidos/hora demo).' },
};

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
  /** Unsplash: ping obrigatório quando a foto é usada/importada. */
  downloadTriggerUrl?: string;
  /** Bancos stock: fora de dataset/treino IA pelos termos da fonte. */
  trainingExcluded?: boolean;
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


export function parsePexelsResults(data: unknown, query: string): LicensedImageResult[] {
  const photos = (data as { photos?: Array<Record<string, unknown>> })?.photos || [];
  const out: LicensedImageResult[] = [];
  for (const r of photos) {
    const src = (r.src || {}) as Record<string, string>;
    const imageUrl = src.large || src.original || src.medium || '';
    if (!imageUrl) continue;
    const title = stripHtml(r.alt) || query;
    const creator = stripHtml(r.photographer) || 'autor desconhecido';
    const sourceUrl = String(r.url || imageUrl);
    out.push({
      id: `pexels_${String(r.id || imageUrl)}`, source: 'Pexels', title,
      thumbUrl: src.medium || src.small || imageUrl, imageUrl, sourceUrl, creator,
      license: 'Pexels License', licenseUrl: 'https://www.pexels.com/license/',
      attribution: attributionLine(title, creator, 'Pexels License', 'Pexels', sourceUrl),
      tags: [], width: typeof r.width === 'number' ? r.width : undefined,
      height: typeof r.height === 'number' ? r.height : undefined, trainingExcluded: true,
    });
  }
  return out;
}

export function parsePixabayResults(data: unknown, query: string): LicensedImageResult[] {
  const hits = (data as { hits?: Array<Record<string, unknown>> })?.hits || [];
  const out: LicensedImageResult[] = [];
  for (const r of hits) {
    const imageUrl = String(r.largeImageURL || r.webformatURL || '');
    if (!imageUrl) continue;
    const tags = String(r.tags || '').split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8);
    const title = tags.slice(0, 3).join(', ') || query;
    const creator = stripHtml(r.user) || 'autor desconhecido';
    const sourceUrl = String(r.pageURL || imageUrl);
    out.push({
      id: `pixabay_${String(r.id || imageUrl)}`, source: 'Pixabay', title,
      thumbUrl: String(r.previewURL || r.webformatURL || imageUrl), imageUrl, sourceUrl, creator,
      license: 'Pixabay Content License', licenseUrl: 'https://pixabay.com/service/license-summary/',
      attribution: attributionLine(title, creator, 'Pixabay Content License', 'Pixabay', sourceUrl),
      tags, width: typeof r.imageWidth === 'number' ? r.imageWidth : undefined,
      height: typeof r.imageHeight === 'number' ? r.imageHeight : undefined, trainingExcluded: true,
    });
  }
  return out;
}

export function parseUnsplashResults(data: unknown, query: string): LicensedImageResult[] {
  const results = (data as { results?: Array<Record<string, unknown>> })?.results || [];
  const out: LicensedImageResult[] = [];
  for (const r of results) {
    const urls = (r.urls || {}) as Record<string, string>;
    const imageUrl = urls.regular || urls.full || urls.small || '';
    if (!imageUrl) continue;
    const title = stripHtml(r.alt_description || r.description) || query;
    const user = (r.user || {}) as { name?: string };
    const creator = stripHtml(user.name) || 'autor desconhecido';
    const links = (r.links || {}) as Record<string, string>;
    const sourceUrl = links.html || imageUrl;
    out.push({
      id: `unsplash_${String(r.id || imageUrl)}`, source: 'Unsplash', title,
      thumbUrl: urls.small || urls.thumb || imageUrl, imageUrl, sourceUrl, creator,
      license: 'Unsplash License', licenseUrl: 'https://unsplash.com/license',
      attribution: `Foto de ${creator} no Unsplash — ${sourceUrl}?utm_source=space_memory&utm_medium=referral`,
      tags: Array.isArray(r.tags) ? r.tags.map((t) => stripHtml((t as { title?: string })?.title ?? t)).filter(Boolean).slice(0, 8) : [],
      width: typeof r.width === 'number' ? r.width : undefined,
      height: typeof r.height === 'number' ? r.height : undefined,
      downloadTriggerUrl: links.download_location || undefined, trainingExcluded: true,
    });
  }
  return out;
}

/** Unsplash exige ping ao download_location quando a foto é usada. */
export async function triggerUnsplashDownload(url: string, accessKey: string, fetchFn?: FetchFn): Promise<void> {
  if (!url || !accessKey.trim()) return;
  const doFetch = fetchFn ?? ((u: string, init?: RequestInit) => fetch(u, init));
  try { await doFetch(url, { headers: { Authorization: `Client-ID ${accessKey.trim()}`, 'Accept-Version': 'v1' } }); } catch { /* não bloquear importação */ }
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

export async function searchLicensedImages(
  query: string,
  options: { sources?: LicensedImageSource[]; limit?: number; fetchFn?: FetchFn; keys?: StockImageKeys } = {},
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

  const keys = options.keys || {};
  const stockJobs: Array<[LicensedImageSource, string, () => Promise<LicensedImageResult[]>]> = [
    ['Pexels', keys.pexelsKey || '', async () => {
      const res = await doFetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=${limit}`, { headers: { Authorization: (keys.pexelsKey || '').trim(), Accept: 'application/json' } });
      if (!res.ok) throw new Error(`Pexels HTTP ${res.status}${res.status === 401 || res.status === 403 ? ' (chave inválida?)' : ''}`);
      return parsePexelsResults(await res.json(), q);
    }],
    ['Pixabay', keys.pixabayKey || '', async () => {
      const params = new URLSearchParams({ key: (keys.pixabayKey || '').trim(), q, image_type: 'photo', safesearch: 'true', per_page: String(Math.max(3, limit)) });
      const res = await doFetch(`https://pixabay.com/api/?${params.toString()}`, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`Pixabay HTTP ${res.status}${res.status === 400 || res.status === 401 ? ' (chave inválida?)' : ''}`);
      return parsePixabayResults(await res.json(), q);
    }],
    ['Unsplash', keys.unsplashKey || '', async () => {
      const res = await doFetch(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&per_page=${limit}&content_filter=high`, { headers: { Authorization: `Client-ID ${(keys.unsplashKey || '').trim()}`, 'Accept-Version': 'v1', Accept: 'application/json' } });
      if (!res.ok) throw new Error(`Unsplash HTTP ${res.status}${res.status === 401 ? ' (Access Key inválida?)' : res.status === 403 ? ' (limite demo 50/hora?)' : ''}`);
      return parseUnsplashResults(await res.json(), q);
    }],
  ];
  const missingKeyErrors: string[] = [];
  for (const [src, key, run] of stockJobs) {
    if (!sources.includes(src)) continue;
    if (!key.trim()) { missingKeyErrors.push(`${src}: falta a tua chave grátis (Definições ⚙️ → bancos de imagens)`); continue; }
    jobs.push(run());
  }

  const settled = await Promise.allSettled(jobs);
  const results: LicensedImageResult[] = [];
  const errors: string[] = [...missingKeyErrors];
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
  return { results: interleaved.slice(0, limit * Math.max(2, sources.length)), errors };
}
