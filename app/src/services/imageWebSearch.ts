// Pesquisa de imagens na web — SÓ fontes licenciadas com API pública:
// Openverse/Wikimedia (CC0/CC BY/CC BY-SA/domínio público, sem chave) +
// Pexels/Pixabay/Unsplash (bancos grandes, chave grátis opcional do utilizador).
// Sem raspar Google Imagens/Bing. Atribuição guardada em cada importação.
// Bancos stock: termos restringem treino IA/ML — importadas ficam fora do dataset.
// image-web-search-v135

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
  originalQuery: string;
  translatedQuery: string;
}

// v135: as APIs licenciadas indexam sobretudo em inglês. Traduzir os termos
// portugueses mais comuns evita que "carro" devolva carrinhos de supermercado
// e faz "gato/cão/casa..." encontrar resultados úteis sem o João ter de
// pensar em inglês. Frases primeiro; depois palavra a palavra (sem acentos,
// singular/plural simples). Termos desconhecidos ficam como escritos.
const PT_IMAGE_PHRASES: Record<string, string> = {
  'carro desportivo': 'sports car', 'carro esportivo': 'sports car',
  'carro antigo': 'classic car', 'carro eletrico': 'electric car',
  'por do sol': 'sunset', 'nascer do sol': 'sunrise',
  'ceu estrelado': 'starry sky', 'via lactea': 'milky way',
  'cidade de lisboa': 'Lisbon city', 'ponte 25 de abril': '25 de Abril Bridge Lisbon',
  'torre de belem': 'Belem Tower Lisbon', 'praia paradisiaca': 'tropical beach',
  'floresta tropical': 'rainforest', 'casa de campo': 'country house',
  'retrato de mulher': 'woman portrait', 'retrato de homem': 'man portrait',
  'cao bebe': 'puppy', 'gato bebe': 'kitten', 'cavalo branco': 'white horse',
};
const PT_IMAGE_WORDS: Record<string, string> = {
  carro: 'automobile', carros: 'automobiles', automovel: 'automobile', veiculo: 'vehicle',
  mota: 'motorcycle', moto: 'motorcycle', bicicleta: 'bicycle', aviao: 'airplane',
  barco: 'boat', navio: 'ship', comboio: 'train', trem: 'train', autocarro: 'bus', onibus: 'bus',
  gato: 'cat', gatos: 'cats', cao: 'dog', caes: 'dogs', cachorro: 'dog', cavalo: 'horse',
  passaro: 'bird', peixe: 'fish', leao: 'lion', tigre: 'tiger', elefante: 'elephant',
  urso: 'bear', lobo: 'wolf', raposa: 'fox', coelho: 'rabbit', borboleta: 'butterfly',
  casa: 'house', casas: 'houses', cidade: 'city', rua: 'street', ponte: 'bridge',
  castelo: 'castle', igreja: 'church', escola: 'school', predio: 'building', edificio: 'building',
  praia: 'beach', mar: 'sea', oceano: 'ocean', rio: 'river', lago: 'lake', montanha: 'mountain',
  floresta: 'forest', arvore: 'tree', flor: 'flower', flores: 'flowers', jardim: 'garden',
  ceu: 'sky', nuvem: 'cloud', nuvens: 'clouds', sol: 'sun', lua: 'moon', estrela: 'star',
  chuva: 'rain', neve: 'snow', fogo: 'fire', terra: 'earth', natureza: 'nature',
  mulher: 'woman', homem: 'man', menina: 'girl', menino: 'boy', crianca: 'child',
  bebe: 'baby', familia: 'family', pessoa: 'person', pessoas: 'people', rosto: 'face',
  olho: 'eye', olhos: 'eyes', cabelo: 'hair', mao: 'hand', maos: 'hands',
  comida: 'food', fruta: 'fruit', maca: 'apple', banana: 'banana', cafe: 'coffee',
  bolo: 'cake', pizza: 'pizza', pao: 'bread', vinho: 'wine',
  livro: 'book', musica: 'music', guitarra: 'guitar', piano: 'piano', arte: 'art',
  desenho: 'drawing', pintura: 'painting', foto: 'photo', fotografia: 'photography',
  computador: 'computer', telemovel: 'smartphone', celular: 'smartphone', relogio: 'clock',
  vermelho: 'red', vermelha: 'red', azul: 'blue', verde: 'green', amarelo: 'yellow',
  amarela: 'yellow', preto: 'black', preta: 'black', branco: 'white', branca: 'white',
  rosa: 'pink', roxo: 'purple', roxa: 'purple', laranja: 'orange', dourado: 'golden',
  bonito: 'beautiful', bonita: 'beautiful', grande: 'big', pequeno: 'small', pequena: 'small',
  antigo: 'old', antiga: 'old', novo: 'new', nova: 'new', feliz: 'happy', triste: 'sad',
  noite: 'night', dia: 'day', manha: 'morning', tarde: 'afternoon', verao: 'summer',
  inverno: 'winter', outono: 'autumn', primavera: 'spring', natal: 'christmas',
  lisboa: 'Lisbon', porto: 'Porto Portugal', portugal: 'Portugal', brasil: 'Brazil',
  astronauta: 'astronaut', robo: 'robot', dragao: 'dragon', castelo2: 'castle',
  espaco: 'space', planeta: 'planet', galaxia: 'galaxy', universo: 'universe',
  futebol: 'football soccer', estadio: 'stadium', jogo: 'game', praia2: 'beach',
};
const normalizePt = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function translatePortugueseImageQuery(query: string): string {
  const original = query.trim();
  if (!original) return '';
  let text = ` ${normalizePt(original)} `;
  for (const [pt, en] of Object.entries(PT_IMAGE_PHRASES)) {
    text = text.replace(new RegExp(`\\b${pt}\\b`, 'g'), ` ${en} `);
  }
  const words = text.trim().split(/\s+/).map((w) => {
    const clean = w.replace(/[^a-z0-9-]/g, '');
    return PT_IMAGE_WORDS[clean] || w;
  });
  // Adjetivo depois do nome em PT ("carro vermelho") -> antes em inglês.
  const colors = new Set(['red','blue','green','yellow','black','white','pink','purple','orange','golden']);
  for (let i = 1; i < words.length; i += 1) {
    if (colors.has(words[i]) && !colors.has(words[i - 1])) {
      [words[i - 1], words[i]] = [words[i], words[i - 1]];
    }
  }
  return words.join(' ').replace(/\s+/g, ' ').trim() || original;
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

const normRank=(v:string)=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
/** v260: relevância das imagens licenciadas. Título/tags e cobertura dos
 * termos (original + traduzido) mandam; fonte/licença/resolução só desempatam.
 * Dedupe por imagem, página de origem e título+autor normalizados. */
export function rankLicensedImageResults(results:LicensedImageResult[],originalQuery:string,translatedQuery:string):LicensedImageResult[]{
  const stop=new Set(['para','com','uma','imagem','imagens','foto','fotos','the','and','for','with']);
  const terms=[...new Set(normRank(`${originalQuery} ${translatedQuery}`).match(/[a-z0-9]{3,}/g)||[])].filter(t=>!stop.has(t));
  const seen=new Set<string>();
  return results.map((r,i)=>{
    const title=normRank(r.title); const tags=normRank(r.tags.join(' ')); const creator=normRank(r.creator);
    let score=0; let hits=0;
    for(const t of terms){const ht=new RegExp(`\\b${t}`).test(title);const hg=tags.includes(t);if(ht||hg)hits++;score+=(ht?9:0)+(hg?7:0);}
    if(terms.length)score+=Math.round(14*hits/terms.length);
    if(/cc0|public domain/i.test(r.license))score+=3; else if(/cc by/i.test(r.license))score+=2;
    if(r.source==='Openverse'||r.source==='Wikimedia Commons')score+=2;
    const px=(r.width||0)*(r.height||0); if(px>=1200*800)score+=2; else if(px>=640*480)score+=1;
    if(r.width&&r.height&&Math.min(r.width,r.height)<240)score-=3;
    const keys=[r.imageUrl.toLowerCase().replace(/[?#].*$/,''),r.sourceUrl.toLowerCase().replace(/[?#].*$/,''),`${title}|${creator}`];
    return {r,i,score,hits,keys};
  }).sort((a,b)=>b.score-a.score||b.hits-a.hits||a.i-b.i)
   .filter(x=>{if(x.keys.some(k=>k&&seen.has(k)))return false;x.keys.forEach(k=>k&&seen.add(k));return true;})
   .map(x=>x.r);
}
export function validateLicensedImageRanking():boolean{
  const base={thumbUrl:'x',creator:'Ana',license:'CC BY 4.0',attribution:'Ana',tags:[] as string[],width:1200,height:900} as const;
  const rows: LicensedImageResult[]=[
    {...base,id:'1',source:'Wikimedia Commons',title:'Mountain lake',imageUrl:'https://e/1.jpg',sourceUrl:'https://e/1'},
    {...base,id:'2',source:'Openverse',title:'Red automobile city',imageUrl:'https://e/2.jpg',sourceUrl:'https://e/2',tags:['automobile','red','city']},
    {...base,id:'3',source:'Openverse',title:'Red automobile city',imageUrl:'https://e/2.jpg?x=1',sourceUrl:'https://e/2b',tags:['automobile']}];
  const ranked=rankLicensedImageResults(rows,'carro vermelho cidade','red automobile city');
  return ranked.length===2&&ranked[0].id==='2';
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

export async function searchLicensedImages(
  query: string,
  options: { sources?: LicensedImageSource[]; limit?: number; fetchFn?: FetchFn; keys?: StockImageKeys } = {},
): Promise<LicensedImageSearchOutcome> {
  const originalQuery = query.trim();
  const q = translatePortugueseImageQuery(originalQuery);
  if (!q) return { results: [], errors: [], originalQuery, translatedQuery: q };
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
  // v260: relevância primeiro (não intercalar por ordem alfabética da fonte).
  const ranked = rankLicensedImageResults(results, originalQuery, q);
  return { results: ranked.slice(0, limit * Math.max(2, sources.length)), errors, originalQuery, translatedQuery: q };
}
