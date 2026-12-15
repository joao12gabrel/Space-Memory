// controles-generos-fontes-jogo-animacao-ia-v201: fontes DE JOGO pesquisáveis
// e importáveis DENTRO da app (sem sair para sites): Poly Haven CC0
// (texturas/modelos/HDRI, API pública sem chave), ambientCG CC0 (materiais
// PBR), Gobkit CC0 (personagens GLB rigados/animados diretos) e Sketchfab
// CC descarregável (pesquisa pública; download com o token do utilizador).
// Bancos stock de fotos (Pexels/Pixabay/Unsplash) NÃO são fontes de jogo:
// ficam só como fundo opcional. Sem Google/Bing, sem scraping.
import { normText } from './chatGalleryTasks';
import { translatePortugueseImageQuery } from './imageWebSearch';
import { glbPreflightSummary, parseGlb, parseGltfData, preflightGlb, preflightGltfData, type GlbPreflightReport, type ParsedGlb } from './gameStudioAi'; // scene-document-commandbus-glb-preflight-credits-v203

export const gameSourcesVersion = 'controles-generos-fontes-jogo-animacao-ia-v201';
export type GameSourceKind = 'texture' | 'background' | 'asset' | 'character' | 'animation';
export type GameSourceName = 'Poly Haven' | 'ambientCG' | 'Gobkit' | 'Sketchfab';

export interface GameSourceResult {
  id: string;
  source: GameSourceName;
  kind: GameSourceKind;
  title: string;
  thumbUrl: string;
  license: string;
  creator: string;
  sourceUrl: string;
  attribution: string;
  /** image = textura/fundo direto; glb/gltf = modelo; sketchfab = precisa token. */
  importKind: 'image' | 'glb' | 'gltf' | 'sketchfab';
  downloadUrl?: string;
  slug?: string;
  uid?: string;
  animated?: boolean;
  animationCount?: number;
  needsToken?: boolean;
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;
const UA = { Accept: 'application/json' };
const prettify = (slug: string) => slug.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).trim();
const english = (q: string) => translatePortugueseImageQuery(q) || q;

// ---------- Poly Haven (CC0, sem chave) ----------
export function parsePolyHavenSearch(data: unknown, kind: GameSourceKind, limit = 8): GameSourceResult[] {
  const results = (data as { results?: Array<{ slug?: string }> })?.results || [];
  return results.filter((r) => r.slug).slice(0, limit).map((r) => ({
    id: `polyhaven_${r.slug}`, source: 'Poly Haven' as const, kind,
    title: prettify(String(r.slug)),
    thumbUrl: `https://cdn.polyhaven.com/asset_img/thumbs/${r.slug}.png?width=256&height=256`,
    license: 'CC0', creator: 'Poly Haven',
    sourceUrl: `https://polyhaven.com/a/${r.slug}`,
    attribution: `${prettify(String(r.slug))} — Poly Haven, CC0: https://polyhaven.com/a/${r.slug}`,
    importKind: kind === 'texture' || kind === 'background' ? 'image' as const : 'gltf' as const,
    slug: String(r.slug),
  }));
}

/** Escolhe o ficheiro leve certo da árvore /files (1k jpg / gltf 1k / tonemapped). */
export function pickPolyHavenFile(files: any, kind: GameSourceKind): { url: string; include?: Record<string, { url: string }> } | null {
  if (!files || typeof files !== 'object') return null;
  if (kind === 'background') {
    const url = files.tonemapped?.url || files.hdri?.['1k']?.jpg?.url;
    return url ? { url } : null;
  }
  if (kind === 'texture') {
    const diffuse = files.Diffuse || files.diffuse || files.Color;
    const url = diffuse?.['1k']?.jpg?.url || diffuse?.['2k']?.jpg?.url;
    return url ? { url } : null;
  }
  const gltf = files.gltf?.['1k']?.gltf || files.gltf?.['2k']?.gltf
    || Object.values<any>(files.gltf || {})[0]?.gltf;
  return gltf?.url ? { url: gltf.url, include: gltf.include || {} } : null;
}

async function searchPolyHaven(query: string, kind: GameSourceKind, doFetch: FetchFn): Promise<GameSourceResult[]> {
  const type = kind === 'texture' ? 'textures' : kind === 'background' ? 'hdris' : 'models';
  const res = await doFetch(`https://api.polyhaven.com/search?q=${encodeURIComponent(query)}&t=${type}`, { headers: UA });
  if (!res.ok) throw new Error(`Poly Haven HTTP ${res.status}`);
  return parsePolyHavenSearch(await res.json(), kind);
}

// ---------- ambientCG (CC0, sem chave) ----------
export function extractAmbientColorUrl(asset: any): string {
  for (const preview of asset?.previews || []) {
    const match = String(preview?.url || '').match(/color_url=([^&]+)/);
    if (match) return decodeURIComponent(match[1]);
  }
  return '';
}
export function parseAmbientCgResults(data: unknown, kind: GameSourceKind, limit = 8): GameSourceResult[] {
  const assets = (data as { assets?: any[] })?.assets || [];
  return assets.slice(0, limit).map((a) => {
    const colorUrl = extractAmbientColorUrl(a);
    return {
      id: `ambientcg_${a.id}`, source: 'ambientCG' as const, kind,
      title: String(a.title || a.id), thumbUrl: colorUrl,
      license: 'CC0', creator: 'ambientCG',
      sourceUrl: `https://ambientcg.com/a/${a.id}`,
      attribution: `${a.title || a.id} — ambientCG, CC0: https://ambientcg.com/a/${a.id}`,
      importKind: 'image' as const, downloadUrl: colorUrl || undefined, slug: String(a.id),
    };
  }).filter((r) => r.downloadUrl);
}
async function searchAmbientCg(query: string, kind: GameSourceKind, doFetch: FetchFn): Promise<GameSourceResult[]> {
  if (kind !== 'texture' && kind !== 'background') return [];
  const type = kind === 'background' ? 'hdri' : 'material';
  const res = await doFetch(
    `https://ambientcg.com/api/v3/assets?type=${type}&q=${encodeURIComponent(english(query))}&limit=8&sort=popular&include=title,tags,previews`,
    { headers: UA },
  );
  if (!res.ok) throw new Error(`ambientCG HTTP ${res.status}`);
  return parseAmbientCgResults(await res.json(), kind);
}

// ---------- Gobkit (CC0 GLB animados diretos, sem conta) ----------
export function parseGobkitCatalog(data: unknown, query: string, kind: GameSourceKind, limit = 8): GameSourceResult[] {
  const found = new Map<string, { url: string; name: string; animated: boolean }>();
  const walk = (node: unknown, animatedHint: boolean) => {
    if (!node || found.size > 600) return;
    if (typeof node === 'string') {
      if (/\.glb(\?|$)/i.test(node)) {
        const file = decodeURIComponent(node.split('/').pop() || 'modelo.glb');
        if (!found.has(node)) found.set(node, { url: node, name: prettify(file.replace(/\.glb$/i, '')), animated: animatedHint });
      }
      return;
    }
    if (Array.isArray(node)) { node.forEach((item) => walk(item, animatedHint)); return; }
    if (typeof node === 'object') {
      const obj = node as Record<string, unknown>;
      const url = typeof obj.url === 'string' ? obj.url : '';
      const animated = animatedHint || obj.rigged === true || obj.animated === true
        || (Array.isArray(obj.animations) && obj.animations.length > 0);
      if (/\.glb(\?|$)/i.test(url)) {
        const name = String(obj.name || obj.title || decodeURIComponent(url.split('/').pop() || 'modelo').replace(/\.glb$/i, ''));
        if (!found.has(url)) found.set(url, { url, name: prettify(name), animated });
      }
      for (const [key, value] of Object.entries(obj)) {
        walk(value, animated || /character|animat|rigged/i.test(key));
      }
    }
  };
  walk(data, false);
  const words = normText(english(query)).split(/\s+/).filter((w) => w.length > 2);
  const scored = [...found.values()].map((item) => {
    const hay = normText(`${item.name} ${item.url}`);
    let score = words.reduce((sum, w) => sum + (hay.includes(w) ? 10 : 0), 0);
    if ((kind === 'character' || kind === 'animation') && item.animated) score += 6;
    if (kind === 'asset' && !item.animated) score += 3;
    return { item, score };
  }).sort((a, b) => b.score - a.score);
  const relevant = scored.filter((s) => s.score > 0);
  return (relevant.length ? relevant : scored).slice(0, limit).map(({ item }) => ({
    id: `gobkit_${item.url}`, source: 'Gobkit' as const, kind,
    title: item.name, thumbUrl: '', license: 'CC0', creator: 'Gobkit',
    sourceUrl: 'https://gobkit.com/freebies',
    attribution: `${item.name} — Gobkit, CC0: https://gobkit.com/freebies`,
    importKind: 'glb' as const, downloadUrl: item.url, animated: item.animated,
  }));
}
async function searchGobkit(query: string, kind: GameSourceKind, doFetch: FetchFn): Promise<GameSourceResult[]> {
  if (kind === 'texture' || kind === 'background') return [];
  const res = await doFetch('https://gobkit.com/api/free', { headers: UA });
  if (!res.ok) throw new Error(`Gobkit HTTP ${res.status}`);
  return parseGobkitCatalog(await res.json(), query, kind);
}

// ---------- Sketchfab CC descarregável (pesquisa pública) ----------
export function parseSketchfabResults(data: unknown, kind: GameSourceKind, limit = 8): GameSourceResult[] {
  const results = (data as { results?: any[] })?.results || [];
  return results.filter((r) => r?.isDownloadable && r?.uid).slice(0, limit).map((r) => {
    const thumbs = [...(r.thumbnails?.images || [])].sort((a, b) => (a.width || 0) - (b.width || 0));
    const thumb = thumbs.find((t) => (t.width || 0) >= 256) || thumbs[thumbs.length - 1];
    const license = String(r.license?.label || 'CC — ver modelo');
    const creator = String(r.user?.displayName || r.user?.username || 'autor Sketchfab');
    return {
      id: `sketchfab_${r.uid}`, source: 'Sketchfab' as const, kind,
      title: String(r.name || 'Modelo Sketchfab'), thumbUrl: String(thumb?.url || ''),
      license, creator,
      sourceUrl: String(r.viewerUrl || `https://sketchfab.com/3d-models/${r.uid}`),
      attribution: `${r.name} — ${creator}, ${license}, via Sketchfab: ${r.viewerUrl || ''}`,
      importKind: 'sketchfab' as const, uid: String(r.uid),
      animated: Number(r.animationCount || 0) > 0, animationCount: Number(r.animationCount || 0),
      needsToken: true,
    };
  });
}
async function searchSketchfab(query: string, kind: GameSourceKind, doFetch: FetchFn): Promise<GameSourceResult[]> {
  if (kind === 'texture' || kind === 'background') return [];
  const animated = kind === 'character' || kind === 'animation' ? '&animated=true' : '';
  const jobs = ['cc0', 'by', 'by-sa'].map(async (license) => {
    const res = await doFetch(
      `https://api.sketchfab.com/v3/search?type=models&downloadable=true&license=${license}&q=${encodeURIComponent(english(query))}&count=6${animated}`,
      { headers: UA },
    );
    if (!res.ok) throw new Error(`Sketchfab HTTP ${res.status}`);
    return parseSketchfabResults(await res.json(), kind, 6);
  });
  const settled = await Promise.allSettled(jobs);
  const out: GameSourceResult[] = [];
  const seen = new Set<string>();
  for (const job of settled) {
    if (job.status !== 'fulfilled') continue;
    for (const item of job.value) if (!seen.has(item.id)) { seen.add(item.id); out.push(item); }
  }
  if (!out.length && settled.every((j) => j.status === 'rejected')) {
    throw new Error('Sketchfab indisponível agora');
  }
  return out.slice(0, 8);
}

export async function searchGameSources(
  query: string, kind: GameSourceKind, options: { fetchFn?: FetchFn; limit?: number } = {},
): Promise<{ results: GameSourceResult[]; errors: string[] }> {
  const doFetch = options.fetchFn ?? ((url: string, init?: RequestInit) => fetch(url, init));
  const jobs = [
    searchPolyHaven(query, kind, doFetch),
    searchAmbientCg(query, kind, doFetch),
    searchGobkit(query, kind, doFetch),
    searchSketchfab(query, kind, doFetch),
  ];
  const settled = await Promise.allSettled(jobs);
  const errors: string[] = [];
  const buckets: GameSourceResult[][] = [];
  for (const job of settled) {
    if (job.status === 'fulfilled') buckets.push(job.value);
    else errors.push(job.reason instanceof Error ? job.reason.message : 'fonte indisponível');
  }
  // Intercala fontes: nenhuma esconde as outras; direto-importável primeiro.
  const direct = (r: GameSourceResult) => (r.needsToken ? 1 : 0);
  const interleaved: GameSourceResult[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const bucket of buckets) {
      const next = bucket.shift();
      if (next) { interleaved.push(next); added = true; }
    }
  }
  interleaved.sort((a, b) => direct(a) - direct(b));
  return { results: interleaved.slice(0, options.limit ?? 16), errors };
}

// ---------- Importar dentro da app ----------
async function unzipEntries(buffer: ArrayBuffer): Promise<Map<string, ArrayBuffer>> {
  const view = new DataView(buffer);
  const entries = new Map<string, ArrayBuffer>();
  let offset = 0;
  while (offset + 30 <= buffer.byteLength && view.getUint32(offset, true) === 0x04034b50) {
    const method = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const name = new TextDecoder().decode(new Uint8Array(buffer, offset + 30, nameLength));
    const start = offset + 30 + nameLength + extraLength;
    const compressed = buffer.slice(start, start + compressedSize);
    if (name && !name.endsWith('/')) {
      if (method === 0) entries.set(name, compressed);
      else if (method === 8 && typeof DecompressionStream !== 'undefined') {
        const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        entries.set(name, await new Response(stream).arrayBuffer());
      }
    }
    offset = start + compressedSize;
  }
  return entries;
}

export type GameSourceImport =
  | { type: 'image'; imageUrl: string }
  | { type: 'model'; parsed: ParsedGlb; preflight: GlbPreflightReport; preflightSummary: string };

export async function importGameSource(
  result: GameSourceResult,
  options: { fetchFn?: FetchFn; sketchfabToken?: string } = {},
): Promise<GameSourceImport> {
  const doFetch = options.fetchFn ?? ((url: string, init?: RequestInit) => fetch(url, init));
  if (result.source === 'Poly Haven' && result.slug) {
    const filesRes = await doFetch(`https://api.polyhaven.com/files/${encodeURIComponent(result.slug)}`, { headers: UA });
    if (!filesRes.ok) throw new Error(`Poly Haven files HTTP ${filesRes.status}`);
    const picked = pickPolyHavenFile(await filesRes.json(), result.kind);
    if (!picked) throw new Error('Poly Haven não tem ficheiro leve para este asset.');
    if (result.importKind === 'image') return { type: 'image', imageUrl: picked.url };
    const gltfRes = await doFetch(picked.url, { headers: UA });
    if (!gltfRes.ok) throw new Error(`Poly Haven glTF HTTP ${gltfRes.status}`);
    const json = await gltfRes.json();
    const buffers: ArrayBuffer[] = [];
    for (const bufferDef of json.buffers || []) {
      const uri = String(bufferDef.uri || '');
      const include = picked.include?.[uri] || Object.entries(picked.include || {})
        .find(([name]) => name.split('/').pop() === uri.split('/').pop())?.[1];
      const url = include?.url || new URL(uri, picked.url).toString();
      const binRes = await doFetch(url);
      if (!binRes.ok) throw new Error(`Buffer glTF HTTP ${binRes.status}`);
      buffers.push(await binRes.arrayBuffer());
    }
    const preflight = preflightGltfData(json, buffers.reduce((sum, b) => sum + b.byteLength, 0), `${result.title}.gltf`);
    return { type: 'model', parsed: parseGltfData(json, buffers, `${result.title}.gltf`), preflight, preflightSummary: glbPreflightSummary(preflight) };
  }
  if (result.importKind === 'image' && result.downloadUrl) {
    return { type: 'image', imageUrl: result.downloadUrl };
  }
  if (result.importKind === 'glb' && result.downloadUrl) {
    const res = await doFetch(result.downloadUrl);
    if (!res.ok) throw new Error(`GLB HTTP ${res.status}`);
    const buffer = await res.arrayBuffer();
    if (buffer.byteLength > 30 * 1024 * 1024) throw new Error('GLB demasiado grande para o telemóvel (máx. 30 MB).');
    const preflight = preflightGlb(buffer, `${result.title}.glb`);
    return { type: 'model', parsed: parseGlb(buffer, `${result.title}.glb`), preflight, preflightSummary: glbPreflightSummary(preflight) };
  }
  if (result.importKind === 'sketchfab' && result.uid) {
    const token = options.sketchfabToken?.trim();
    if (!token) {
      throw new Error('Sketchfab exige login/token para descarregar: cola o teu token gratuito no painel Assets (fica só neste telemóvel) ou escolhe um resultado CC0 direto (Poly Haven/Gobkit).');
    }
    const res = await doFetch(`https://api.sketchfab.com/v3/models/${result.uid}/download`, {
      headers: { ...UA, Authorization: `Token ${token}` },
    });
    if (!res.ok) throw new Error(`Sketchfab download HTTP ${res.status}${res.status === 401 ? ' (token inválido?)' : ''}`);
    const data = await res.json();
    const archiveUrl = data?.gltf?.url || data?.glb?.url;
    if (!archiveUrl) throw new Error('Sketchfab não devolveu arquivo glTF para este modelo.');
    const archiveRes = await doFetch(archiveUrl);
    if (!archiveRes.ok) throw new Error(`Arquivo Sketchfab HTTP ${archiveRes.status}`);
    const archive = await archiveRes.arrayBuffer();
    if (archive.byteLength > 40 * 1024 * 1024) throw new Error('Arquivo demasiado grande para o telemóvel (máx. 40 MB).');
    const entries = await unzipEntries(archive);
    const glbEntry = [...entries.entries()].find(([name]) => /\.glb$/i.test(name));
    if (glbEntry) { const preflight = preflightGlb(glbEntry[1], `${result.title}.glb`); return { type: 'model', parsed: parseGlb(glbEntry[1], `${result.title}.glb`), preflight, preflightSummary: glbPreflightSummary(preflight) }; }
    const gltfEntry = [...entries.entries()].find(([name]) => /\.gltf$/i.test(name));
    if (!gltfEntry) throw new Error('Arquivo Sketchfab sem .glb/.gltf legível.');
    const json = JSON.parse(new TextDecoder().decode(gltfEntry[1]));
    const buffers: ArrayBuffer[] = [];
    for (const bufferDef of json.buffers || []) {
      const uri = decodeURIComponent(String(bufferDef.uri || ''));
      const entry = entries.get(uri) || [...entries.entries()]
        .find(([name]) => name.split('/').pop() === uri.split('/').pop())?.[1];
      if (!entry) throw new Error(`Buffer ${uri} em falta no arquivo Sketchfab.`);
      buffers.push(entry);
    }
    const preflight = preflightGltfData(json, buffers.reduce((sum, b) => sum + b.byteLength, 0), `${result.title}.gltf`);
    return { type: 'model', parsed: parseGltfData(json, buffers, `${result.title}.gltf`), preflight, preflightSummary: glbPreflightSummary(preflight) };
  }
  throw new Error('Este resultado não tem importação direta disponível.');
}

export const GAME_SOURCES_HELP = [
  '🎮 **Fontes de jogo dentro da app** (controles-generos-fontes-jogo-animacao-ia-v201)',
  '• **Poly Haven CC0** — texturas PBR, modelos 3D e fundos/HDRI, API pública sem chave.',
  '• **ambientCG CC0** — materiais/texturas PBR de jogo, API pública sem chave.',
  '• **Gobkit CC0** — personagens GLB rigados/animados diretos, sem conta.',
  '• **Sketchfab CC** — pesquisa de personagens/modelos animados dentro da app; download com o teu token gratuito colado no painel (só no telemóvel).',
  '• Kenney/Quaternius/OpenGameArt/Poly Pizza/itch.io continuam no catálogo `/datasets jogos` (packs para importar GLB).',
  '• Pexels/Pixabay/Unsplash são bancos de **fotos**, não de jogo: ficam só como fundo opcional.',
  'Diz: `/assets personagem robo animado` · `/assets madeira` · `/assets fundo floresta` · “cria uma animação de correr realista com IA”.',
].join('\n');
