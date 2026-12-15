// controles-generos-fontes-jogo-animacao-ia-v201: fontes DE JOGO pesquisáveis
// e importáveis DENTRO da app (sem sair para sites): Poly Haven CC0
// (texturas/modelos/HDRI, API pública sem chave), ambientCG CC0 (materiais
// PBR), Gobkit CC0 (personagens GLB rigados/animados diretos) e Sketchfab
// CC descarregável (pesquisa pública; download com o token do utilizador).
// Bancos stock de fotos (Pexels/Pixabay/Unsplash) NÃO são fontes de jogo:
// ficam só como fundo opcional. Sem Google/Bing, sem scraping.
import { normText } from './chatGalleryTasks';
import { translatePortugueseImageQuery } from './imageWebSearch';
import { parseOpenverseAudio, searchExternalSounds } from './gameAudio'; // audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204
import { glbPreflightSummary, parseGlb, parseGltfData, preflightGlb, preflightGltfData, type GlbPreflightReport, type ParsedGlb } from './gameStudioAi'; // scene-document-commandbus-glb-preflight-credits-v203

export const gameSourcesVersion = 'knight-ranking-fontes-v284 rapier-kaykit-kenney-v233 skins-acessorios-armas-veiculos-fontes-glb-v229 controles-generos-fontes-jogo-animacao-ia-v201 audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204';
export type GameSourceKind = 'texture' | 'background' | 'asset' | 'character' | 'animation' | 'sound' | 'music'; // v204 som/música na mesma pesquisa
export type GameSourceName = 'Poly Haven' | 'ambientCG' | 'Gobkit' | 'Sketchfab' | 'Openverse' | 'Khronos' | 'three.js' | 'KayKit' | 'Kenney'; // v233 KayKit/Kenney CC0 diretos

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
  importKind: 'image' | 'glb' | 'gltf' | 'sketchfab' | 'audio';
  audioUrl?: string; durationSec?: number;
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

export const GAME_SOURCE_LIMITS = {
  searchTimeoutMs: 12000, downloadTimeoutMs: 60000,
  jsonBytes: 4 * 1024 * 1024, glbBytes: 30 * 1024 * 1024, archiveBytes: 40 * 1024 * 1024,
  zipEntries: 256, zipEntryBytes: 40 * 1024 * 1024, zipTotalBytes: 64 * 1024 * 1024, zipRatio: 120,
} as const;

/** Fetch com timeout real (AbortController) — fonte pendurada não bloqueia. */
export async function fetchWithTimeout(doFetch: FetchFn, url: string, init: RequestInit = {}, timeoutMs: number = GAME_SOURCE_LIMITS.searchTimeoutMs): Promise<Response> {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    return await doFetch(url, { ...init, signal: ctrl?.signal });
  } catch (e) {
    if (ctrl?.signal.aborted) throw new Error(`Fonte demorou mais de ${Math.round(timeoutMs / 1000)}s (timeout) — tenta outra vez.`);
    throw e;
  } finally { if (timer) clearTimeout(timer); }
}

/** Lê body em streaming com teto: aborta ao passar, sem descarregar tudo. */
export async function readBodyCapped(res: Response, maxBytes: number, label: string): Promise<ArrayBuffer> {
  const declared = Number(res.headers?.get?.('content-length') || 0);
  if (declared > maxBytes) throw new Error(`${label} demasiado grande (${(declared / 1048576).toFixed(1)} MB; máx. ${(maxBytes / 1048576).toFixed(0)} MB).`);
  const reader = (res.body as ReadableStream<Uint8Array> | null)?.getReader?.();
  if (!reader) {
    const buf = await res.arrayBuffer();
    if (buf.byteLength > maxBytes) throw new Error(`${label} demasiado grande para o telemóvel (máx. ${(maxBytes / 1048576).toFixed(0)} MB).`);
    return buf;
  }
  const chunks: Uint8Array[] = []; let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) { try { await reader.cancel(); } catch { /* já fechado */ }
      throw new Error(`${label} demasiado grande para o telemóvel (máx. ${(maxBytes / 1048576).toFixed(0)} MB) — download interrompido.`); }
    chunks.push(value);
  }
  const out = new Uint8Array(total); let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.byteLength; }
  return out.buffer;
}
async function fetchJsonCapped(doFetch: FetchFn, url: string, init: RequestInit = {}, timeoutMs?: number): Promise<any> {
  const res = await fetchWithTimeout(doFetch, url, init, timeoutMs);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = await readBodyCapped(res, GAME_SOURCE_LIMITS.jsonBytes, 'Resposta da fonte');
  return JSON.parse(new TextDecoder().decode(buf));
}
// Cache de pesquisa/catálogo (5 min): repetir termo não volta à rede.
const searchCache = new Map<string, { at: number; value: { results: GameSourceResult[]; errors: string[] } }>();
export const clearGameSourceCache = () => searchCache.clear();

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
  const gltf = files.gltf?.['2k']?.gltf || files.gltf?.['1k']?.gltf // v208 texturas HD 2k quando existem
    || Object.values<any>(files.gltf || {})[0]?.gltf;
  return gltf?.url ? { url: gltf.url, include: gltf.include || {} } : null;
}

async function searchPolyHaven(query: string, kind: GameSourceKind, doFetch: FetchFn): Promise<GameSourceResult[]> {
  const type = kind === 'texture' ? 'textures' : kind === 'background' ? 'hdris' : 'models';
  const data = await fetchJsonCapped(doFetch, `https://api.polyhaven.com/search?q=${encodeURIComponent(query)}&t=${type}`, { headers: UA })
    .catch((e) => { throw new Error(`Poly Haven: ${e instanceof Error ? e.message : 'indisponível'}`); });
  return parsePolyHavenSearch(data, kind);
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
  const data = await fetchJsonCapped(doFetch,
    `https://ambientcg.com/api/v3/assets?type=${type}&q=${encodeURIComponent(english(query))}&limit=8&sort=popular&include=title,tags,previews`,
    { headers: UA }).catch((e) => { throw new Error(`ambientCG: ${e instanceof Error ? e.message : 'indisponível'}`); });
  return parseAmbientCgResults(data, kind);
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
  const data = await fetchJsonCapped(doFetch, 'https://gobkit.com/api/free', { headers: UA })
    .catch((e) => { throw new Error(`Gobkit: ${e instanceof Error ? e.message : 'indisponível'}`); });
  return parseGobkitCatalog(data, query, kind);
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
    const data = await fetchJsonCapped(doFetch,
      `https://api.sketchfab.com/v3/search?type=models&downloadable=true&license=${license}&q=${encodeURIComponent(english(query))}&count=6${animated}`,
      { headers: UA }).catch((e) => { throw new Error(`Sketchfab: ${e instanceof Error ? e.message : 'indisponível'}`); });
    return parseSketchfabResults(data, kind, 6);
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



// ---------- v233: KayKit + Kenney CC0 diretos (sem chave, GLB na app) ----------
// KayKit Adventurers: personagens rigados/animados CC0, GLB autocontidos
// (textura+esqueleto+clips) do repo oficial, commit fixado. GLB importado
// continua NPC/inimigo/prop (nunca jogador, v228).
export const KAYKIT_BASE = 'https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/672074b73ba276876a19e8816ecdc5241817ab47/addons/kaykit_character_pack_adventures/Characters/gltf';
export const KAYKIT_CATALOG = [
  { title: 'KayKit Knight', file: 'Knight.glb', tags: 'knight cavaleiro warrior guerreiro character personagem animated walk run attack' },
  { title: 'KayKit Barbarian', file: 'Barbarian.glb', tags: 'barbarian barbaro warrior guerreiro character personagem animated walk run attack' },
  { title: 'KayKit Mage', file: 'Mage.glb', tags: 'mage mago wizard feiticeiro character personagem animated spellcast' },
  { title: 'KayKit Rogue', file: 'Rogue.glb', tags: 'rogue ladrao thief character personagem animated walk run dagger' },
  { title: 'KayKit Rogue Hooded', file: 'Rogue_Hooded.glb', tags: 'rogue hooded capuz thief character personagem animated walk run' },
] as const;
export function searchKayKitCatalog(query: string, kind: GameSourceKind, limit = 8): GameSourceResult[] {
  if (kind === 'texture' || kind === 'background' || kind === 'sound' || kind === 'music') return [];
  const words = [...new Set(normText(`${english(query)} ${query}`).split(/\s+/).filter((w) => w.length > 2 && w !== 'kaykit'))];
  const scored = KAYKIT_CATALOG.map((item) => {
    const title = normText(item.title); const hay = normText(`${item.title} ${item.tags}`);
    const tokens = new Set(hay.split(/[^a-z0-9]+/).filter(Boolean));
    let score = words.reduce((sum, w) => sum + (title.split(/\s+/).includes(w) ? 60 : tokens.has(w) ? 18 : hay.includes(w) ? 4 : 0), 0);
    if (!words.length && (kind === 'character' || kind === 'animation')) score = 10;
    return { item, score };
  }).sort((a, b) => b.score - a.score);
  return scored.filter((x) => x.score > 0).slice(0, limit).map(({ item }) => ({
    id: `kaykit_${item.file}`, source: 'KayKit' as const, kind, title: item.title, thumbUrl: '',
    license: 'CC0', creator: 'Kay Lousberg (KayKit)',
    sourceUrl: 'https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0',
    attribution: `${item.title} — KayKit, CC0: https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0`,
    importKind: 'glb' as const, downloadUrl: `${KAYKIT_BASE}/${item.file}`, animated: true,
  }));
}
// Kenney: catalogo CC0 pesquisavel (1883 modelos, GLB autocontidos +
// thumbnails) servido em GitHub Pages; modelos originais Kenney CC0.
export const KENNEY_CATALOG_URL = 'https://hidencod.github.io/tge-assets/catalog.json';
export const KENNEY_ASSET_BASE = 'https://hidencod.github.io/tge-assets/';
export function parseKenneyCatalog(data: unknown, query: string, kind: GameSourceKind, limit = 8): GameSourceResult[] {
  if (kind === 'texture' || kind === 'background' || kind === 'sound' || kind === 'music') return [];
  const packs = (data as { packs?: Array<any> })?.packs || [];
  const words = normText(`${english(query)} ${query}`).split(/\s+/).filter((w) => w.length > 2 && w !== 'kenney');
  const out: Array<{ r: GameSourceResult; score: number }> = [];
  for (const pack of packs) {
    for (const model of pack.models || []) {
      if (!model?.file || !/\.glb$/i.test(String(model.file))) continue;
      const hay = normText(`${model.name || ''} ${pack.name || ''} ${model.id || ''}`);
      const tokens = new Set(hay.split(/[^a-z0-9]+/).filter(Boolean));
      let score = words.reduce((sum, w) => sum + (tokens.has(w) ? 20 : hay.includes(w) ? 4 : 0), 0); // v233 car != carrot
      if (!words.length) score = 1;
      if (score <= 0) continue;
      out.push({ score, r: {
        id: `kenney_${model.id || model.file}`, source: 'Kenney', kind,
        title: `Kenney ${model.name || prettify(String(model.file).split('/').pop() || 'modelo')}`,
        thumbUrl: model.thumb ? KENNEY_ASSET_BASE + String(model.thumb).replace(/^\//, '') : '',
        license: 'CC0', creator: 'Kenney',
        sourceUrl: String(pack.url || 'https://kenney.nl/assets'),
        attribution: `${model.name || model.file} — Kenney (${pack.name || 'pack'}), CC0: ${pack.url || 'https://kenney.nl/assets'}`,
        importKind: 'glb', downloadUrl: KENNEY_ASSET_BASE + String(model.file).replace(/^\//, ''),
      } });
    }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit).map((x) => x.r);
}
let kenneyCatalogCache: { at: number; data: unknown } | null = null;
async function searchKenney(query: string, kind: GameSourceKind, doFetch: FetchFn): Promise<GameSourceResult[]> {
  if (kind === 'texture' || kind === 'background' || kind === 'sound' || kind === 'music') return [];
  if (!kenneyCatalogCache || Date.now() - kenneyCatalogCache.at > 30 * 60_000) {
    const data = await fetchJsonCapped(doFetch, KENNEY_CATALOG_URL, { headers: UA })
      .catch((e) => { throw new Error(`Kenney: ${e instanceof Error ? e.message : 'indisponível'}`); });
    kenneyCatalogCache = { at: Date.now(), data };
  }
  return parseKenneyCatalog(kenneyCatalogCache.data, query, kind);
}

// ---------- v229: mais fontes GLB licenciadas (catalogo direto, sem chave) ----------
// Khronos glTF Sample Assets + three.js examples: GLB diretos do GitHub.
// Licenca POR MODELO (CC BY/CC0/MIT conforme o modelo) — a app mostra
// "confirmar licenca" e guarda atribuicao; nunca assume uso comercial.
export const EXTRA_GLB_CATALOG: Array<{ source: 'Khronos' | 'three.js'; title: string; url: string; tags: string; animated?: boolean }> = [
  { source: 'three.js', title: 'Robot Expressive', url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/RobotExpressive/RobotExpressive.glb', tags: 'robot robo character personagem animated dance wave jump', animated: true },
  { source: 'three.js', title: 'X Bot', url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Xbot.glb', tags: 'character personagem man homem animated walk run', animated: true },
  { source: 'three.js', title: 'Michelle', url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Michelle.glb', tags: 'character personagem woman mulher animated dance', animated: true },
  { source: 'three.js', title: 'Soldier', url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb', tags: 'soldier soldado character personagem animated walk run idle', animated: true },
  { source: 'three.js', title: 'Horse', url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Horse.glb', tags: 'horse cavalo animal animated gallop', animated: true },
  { source: 'three.js', title: 'Flamingo', url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Flamingo.glb', tags: 'flamingo bird passaro animal animated fly', animated: true },
  { source: 'three.js', title: 'Parrot', url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Parrot.glb', tags: 'parrot papagaio bird passaro animal animated fly', animated: true },
  { source: 'three.js', title: 'Littlest Tokyo', url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/LittlestTokyo.glb', tags: 'city cidade building predio street rua cena', animated: true },
  { source: 'Khronos', title: 'Cesium Man', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CesiumMan/glTF-Binary/CesiumMan.glb', tags: 'character personagem man homem animated walk', animated: true },
  { source: 'Khronos', title: 'Fox', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Fox/glTF-Binary/Fox.glb', tags: 'fox raposa animal animated walk run survey', animated: true },
  { source: 'Khronos', title: 'Brain Stem', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/BrainStem/glTF-Binary/BrainStem.glb', tags: 'character personagem robot robo animated', animated: true },
  { source: 'Khronos', title: 'Rigged Figure', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/RiggedFigure/glTF-Binary/RiggedFigure.glb', tags: 'character personagem rigged animated', animated: true },
  { source: 'Khronos', title: 'Toy Car', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/ToyCar/glTF-Binary/ToyCar.glb', tags: 'car carro vehicle veiculo toy brinquedo' },
  { source: 'Khronos', title: 'Damaged Helmet', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DamagedHelmet/glTF-Binary/DamagedHelmet.glb', tags: 'helmet capacete armor armadura sci-fi' },
  { source: 'Khronos', title: 'Lantern', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Lantern/glTF-Binary/Lantern.glb', tags: 'lantern lanterna lamp luz object objeto' },
  { source: 'Khronos', title: 'Water Bottle', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/WaterBottle/glTF-Binary/WaterBottle.glb', tags: 'bottle garrafa water agua object objeto' },
  { source: 'Khronos', title: 'Avocado', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Avocado/glTF-Binary/Avocado.glb', tags: 'avocado abacate food comida fruit fruta' },
  { source: 'Khronos', title: 'Duck', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Duck/glTF-Binary/Duck.glb', tags: 'duck pato animal bird passaro' },
  { source: 'Khronos', title: 'Boom Box', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/BoomBox/glTF-Binary/BoomBox.glb', tags: 'boombox radio music musica speaker coluna' },
  { source: 'Khronos', title: 'Antique Camera', url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/AntiqueCamera/glTF-Binary/AntiqueCamera.glb', tags: 'camera camara antique antiga object objeto' },
];
export function searchExtraGlbCatalog(query: string, kind: GameSourceKind, limit = 8): GameSourceResult[] {
  if (kind === 'texture' || kind === 'background' || kind === 'sound' || kind === 'music') return [];
  const words = [...new Set(normText(`${english(query)} ${query}`).split(/\s+/).filter((w) => w.length > 2))];
  const scored = EXTRA_GLB_CATALOG.map((item) => {
    const title = normText(item.title); const hay = normText(`${item.title} ${item.tags}`);
    const tokens = new Set(hay.split(/[^a-z0-9]+/).filter(Boolean));
    let score = words.reduce((sum, w) => sum + (title.split(/\s+/).includes(w) ? 60 : tokens.has(w) ? 18 : hay.includes(w) ? 4 : 0), 0);
    if (score > 0 && (kind === 'character' || kind === 'animation') && item.animated) score += 5;
    return { item, score };
  }).sort((a, b) => b.score - a.score);
  return scored.filter((x) => x.score > 0).slice(0, limit).map(({ item }) => ({
    id: `extra_${item.url}`, source: item.source, kind, title: item.title, thumbUrl: '',
    license: 'Licença por modelo — confirmar na fonte', creator: item.source === 'Khronos' ? 'Khronos glTF Sample Assets' : 'three.js examples',
    sourceUrl: item.source === 'Khronos' ? 'https://github.com/KhronosGroup/glTF-Sample-Assets' : 'https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf',
    attribution: `${item.title} — ${item.source}, licença por modelo (confirmar): ${item.url}`,
    importKind: 'glb' as const, downloadUrl: item.url, animated: !!item.animated,
  }));
}
export const EXTRA_GLB_SOURCE_CATALOG = [
  { name: 'Khronos glTF Sample Assets', covers: 'personagens/animais/objetos/carros GLB de referência', key: 'sem chave · licença por modelo' },
  { name: 'three.js examples models', covers: 'personagens animados (Robot/Xbot/Michelle/Soldier), animais, cidade', key: 'sem chave · créditos por modelo' },
  { name: 'KayKit CC0', covers: 'personagens rigados/animados GLB diretos (Knight/Mage/Rogue/Barbarian)', key: 'sem chave' },
  { name: 'Kenney CC0', covers: '1883 modelos GLB pesquisáveis: carros/cidade/natureza/props', key: 'sem chave' },
  { name: 'Quaternius CC0', covers: 'assets/personagens/veículos low-poly CC0 (catálogo /datasets jogos)', key: 'sem chave' },
  { name: 'OpenGameArt + Poly Pizza CC', covers: 'sprites/GLB/sons (licença por item, catálogo)', key: 'sem chave' },
] as const;

// v204: UMA pesquisa unificada, três portas de jogo (sem sair da app):
// Poly Haven (texturas/modelos/HDRI) + Sketchfab/Gobkit (personagens/GLB
// animados) + Openverse (sons/música CC0/CC BY). ambientCG reforça materiais.
export const UNIFIED_GAME_SOURCES = [
  { name: 'Poly Haven CC0', covers: 'texturas PBR · modelos 3D · fundos/HDRI', key: 'sem chave' },
  { name: 'Sketchfab CC + Gobkit CC0', covers: 'personagens · assets · GLB animados', key: 'Gobkit sem conta; Sketchfab com o teu token' },
  { name: 'Openverse CC0/CC BY', covers: 'sons · música · ambiente (Freesound/Jamendo/Wikimedia)', key: 'sem chave' },
  { name: 'ambientCG CC0', covers: 'materiais/texturas PBR extra', key: 'sem chave' },
  { name: 'Khronos + three.js GLB', covers: 'personagens/animais/carros/objetos GLB diretos', key: 'sem chave · licença por modelo' },
  { name: 'KayKit + Kenney CC0', covers: 'personagens animados + 1883 GLB carros/cidade/natureza/props', key: 'sem chave' },
  { name: 'Quaternius/OpenGameArt/Poly Pizza', covers: 'catálogo CC0/CC de assets e veículos', key: 'sem chave · licença por item' },
] as const;

async function searchOpenverseGameAudio(query: string, kind: GameSourceKind, doFetch: FetchFn): Promise<GameSourceResult[]> {
  const soundKind = kind === 'music' ? 'music' : 'sound';
  const sounds = await searchExternalSounds(query, soundKind, { fetchFn: doFetch as typeof fetch, limit: 12 });
  return sounds.map((snd) => ({
    id: snd.id, source: 'Openverse' as const, kind, title: snd.title, thumbUrl: '',
    license: snd.license, creator: snd.creator || 'autor', sourceUrl: snd.sourceUrl || '',
    attribution: snd.attribution || snd.title, importKind: 'audio' as const,
    downloadUrl: snd.url, audioUrl: snd.url, durationSec: snd.durationSec,
  }));
}
export { parseOpenverseAudio };

/** v284 ranking global: titulo exato (Knight) primeiro, personagem
 * animada/direta/CC0 acima de prop/token; irrelevante nao entra. */
export function rankGameSourceResults(results: GameSourceResult[], query: string, kind: GameSourceKind): GameSourceResult[] {
  const words = [...new Set(normText(`${english(query)} ${query}`).split(/\s+/).filter((w) => w.length > 2))];
  const propWords = /\b(shield|escudo|table|mesa|chair|cadeira|hammer|martelo|mace|sword|espada|weapon|arma|bottle|garrafa|lantern|lanterna|camera|avocado|abacate|boom)\b/;
  const seen = new Set<string>();
  return results.map((r, i) => {
    const title = normText(r.title); const titleTokens = new Set(title.split(/[^a-z0-9]+/).filter(Boolean));
    let score = words.reduce((sum, w) => sum + (titleTokens.has(w) ? 80 : title.includes(w) ? 25 : 0), 0);
    if (words.length && words.every((w) => titleTokens.has(w))) score += 60;
    if ((kind === 'character' || kind === 'animation') && r.animated) score += 35;
    if (!r.needsToken) score += 18;
    if (/^cc0/i.test(r.license)) score += 12;
    if (r.thumbUrl) score += 4;
    if ((kind === 'character' || kind === 'animation') && propWords.test(title) && !words.some((w) => titleTokens.has(w))) score -= 90;
    if (words.length && score <= 0) score = -1;
    return { r, score, i };
  }).filter(({ r, score }) => score > 0 && !seen.has(r.id) && (seen.add(r.id), true))
    .sort((a, b) => b.score - a.score || a.i - b.i).map(({ r }) => r);
}
export function validateKnightRanking(): boolean {
  const mk = (id: string, title: string, extra: Partial<GameSourceResult> = {}): GameSourceResult => ({
    id, source: 'KayKit', kind: 'character', title, thumbUrl: '', license: 'CC0', creator: 'x',
    sourceUrl: 'https://example.com', attribution: title, importKind: 'glb', animated: true, ...extra });
  const ranked = rankGameSourceResults([
    mk('a', 'Kite Shield', { source: 'Sketchfab', needsToken: true, animated: false }),
    mk('b', 'Robot Expressive', { source: 'three.js', license: 'Licença por modelo' }),
    mk('c', 'KayKit Knight'), mk('d', 'KnightCaptain', { source: 'Sketchfab', needsToken: true }),
    mk('e', 'Bedside Table', { source: 'Poly Haven', animated: false }),
  ], 'Knight', 'character');
  const kay = searchKayKitCatalog('Knight', 'character');
  const extra = searchExtraGlbCatalog('Knight', 'character');
  return ranked[0]?.title === 'KayKit Knight' && !ranked.some((r) => /Table|Shield/.test(r.title))
    && kay.length === 1 && kay[0].title === 'KayKit Knight' && extra.length === 0;
}
export async function searchGameSources(
  query: string, kind: GameSourceKind, options: { fetchFn?: FetchFn; limit?: number } = {},
): Promise<{ results: GameSourceResult[]; errors: string[] }> {
  const doFetch = options.fetchFn ?? ((url: string, init?: RequestInit) => fetch(url, init));
  const cacheKey = options.fetchFn ? '' : `${kind}:${normText(query)}:${options.limit ?? 16}`;
  if (cacheKey) {
    const hit = searchCache.get(cacheKey);
    if (hit && Date.now() - hit.at < 5 * 60_000) return hit.value;
  }
  const finish = (value: { results: GameSourceResult[]; errors: string[] }) => {
    if (cacheKey && value.results.length) {
      if (searchCache.size > 40) searchCache.clear();
      searchCache.set(cacheKey, { at: Date.now(), value });
    }
    return value;
  };
  if (kind === 'sound' || kind === 'music') {
    try { return finish({ results: (await searchOpenverseGameAudio(query, kind, doFetch)).slice(0, options.limit ?? 16), errors: [] }); }
    catch (e) { return { results: [], errors: [e instanceof Error ? e.message : 'Openverse áudio indisponível'] }; }
  }
  const jobs = [
    searchPolyHaven(query, kind, doFetch),
    searchAmbientCg(query, kind, doFetch),
    searchGobkit(query, kind, doFetch),
    searchSketchfab(query, kind, doFetch),
    Promise.resolve(searchKayKitCatalog(query, kind)), // v233 KayKit CC0 animado
    searchKenney(query, kind, doFetch), // v233 Kenney CC0 catalogo
    Promise.resolve(searchExtraGlbCatalog(query, kind)), // v229 Khronos/three.js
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
  void direct;
  return finish({ results: rankGameSourceResults(interleaved, query, kind).slice(0, options.limit ?? 16), errors }); // v284 Knight exato primeiro
}

// ---------- Importar dentro da app ----------
async function unzipEntries(buffer: ArrayBuffer): Promise<Map<string, ArrayBuffer>> {
  // v207 limites anti zip-bomb: nº entradas, tamanho por entrada/total e
  // rácio de compressão; só extrai .glb/.gltf/.bin (texturas não entram no
  // render e só gastavam memória); descompressão em streaming com teto.
  const view = new DataView(buffer);
  const entries = new Map<string, ArrayBuffer>();
  let offset = 0; let count = 0; let totalOut = 0;
  while (offset + 30 <= buffer.byteLength && view.getUint32(offset, true) === 0x04034b50) {
    if (++count > GAME_SOURCE_LIMITS.zipEntries) throw new Error('Arquivo com demasiadas entradas — recusado por segurança.');
    const flags = view.getUint16(offset + 6, true);
    const method = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const uncompressedSize = view.getUint32(offset + 22, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    if (flags & 0x08) throw new Error('Arquivo ZIP com data-descriptor não suportado; descarrega o GLB direto.');
    if (compressedSize === 0xffffffff || uncompressedSize === 0xffffffff) throw new Error('Arquivo ZIP64 demasiado grande para o telemóvel.');
    const name = new TextDecoder().decode(new Uint8Array(buffer, offset + 30, nameLength));
    const start = offset + 30 + nameLength + extraLength;
    if (start + compressedSize > buffer.byteLength) throw new Error('Arquivo ZIP truncado/corrompido.');
    const wanted = /\.(glb|gltf|bin)$/i.test(name) && !name.endsWith('/');
    if (wanted) {
      if (uncompressedSize > GAME_SOURCE_LIMITS.zipEntryBytes) throw new Error(`Entrada ${name} demasiado grande no arquivo.`);
      if (compressedSize > 0 && uncompressedSize / compressedSize > GAME_SOURCE_LIMITS.zipRatio) {
        throw new Error('Arquivo com compressão suspeita (possível zip-bomb) — recusado.');
      }
      totalOut += uncompressedSize;
      if (totalOut > GAME_SOURCE_LIMITS.zipTotalBytes) throw new Error('Arquivo descomprimido demasiado grande para o telemóvel.');
      const compressed = buffer.slice(start, start + compressedSize);
      if (method === 0) entries.set(name, compressed);
      else if (method === 8 && typeof DecompressionStream !== 'undefined') {
        const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        const capped = await readBodyCapped(new Response(stream), GAME_SOURCE_LIMITS.zipEntryBytes, `Entrada ${name}`);
        entries.set(name, capped);
      } else {
        throw new Error(`Arquivo ZIP com método de compressão ${method} não suportado.`);
      }
    }
    offset = start + compressedSize;
  }
  return entries;
}

/** v208: reescreve buffers/imagens relativos do glTF para URLs absolutas
 * (include do Poly Haven), para o Three.js carregar texturas HD reais. */
export function rewriteGltfUris(json: any, baseUrl: string, include?: Record<string, { url: string }>): any {
  const clone = JSON.parse(JSON.stringify(json || {}));
  const resolve = (uri: unknown): string | undefined => {
    if (typeof uri !== 'string' || !uri || /^(data:|https?:\/\/)/i.test(uri)) return uri as string | undefined;
    const inc = include?.[uri] || Object.entries(include || {}).find(([name]) => name.split('/').pop() === uri.split('/').pop())?.[1];
    if (inc?.url) return inc.url;
    try { return new URL(uri, baseUrl).toString(); } catch { return uri; }
  };
  for (const b of clone.buffers || []) if (b?.uri) b.uri = resolve(b.uri);
  for (const img of clone.images || []) if (img?.uri) img.uri = resolve(img.uri);
  return clone;
}
function bytesToDataUri(bytes: ArrayBuffer, mime: string): string {
  const view = new Uint8Array(bytes); let bin = '';
  for (let i = 0; i < view.length; i += 32768) bin += String.fromCharCode(...view.subarray(i, i + 32768));
  return `data:${mime};base64,${btoa(bin)}`;
}

export type GameSourceImport =
  | { type: 'image'; imageUrl: string }
  | { type: 'audio'; audioUrl: string }
  | { type: 'model'; parsed: ParsedGlb; preflight: GlbPreflightReport; preflightSummary: string };

export async function importGameSource(
  result: GameSourceResult,
  options: { fetchFn?: FetchFn; sketchfabToken?: string } = {},
): Promise<GameSourceImport> {
  const doFetch = options.fetchFn ?? ((url: string, init?: RequestInit) => fetch(url, init));
  if (result.source === 'Poly Haven' && result.slug) {
    const files = await fetchJsonCapped(doFetch, `https://api.polyhaven.com/files/${encodeURIComponent(result.slug)}`, { headers: UA })
      .catch((e) => { throw new Error(`Poly Haven files: ${e instanceof Error ? e.message : 'indisponível'}`); });
    const picked = pickPolyHavenFile(files, result.kind);
    if (!picked) throw new Error('Poly Haven não tem ficheiro leve para este asset.');
    if (result.importKind === 'image') return { type: 'image', imageUrl: picked.url };
    const json = await fetchJsonCapped(doFetch, picked.url, { headers: UA }, GAME_SOURCE_LIMITS.downloadTimeoutMs)
      .catch((e) => { throw new Error(`Poly Haven glTF: ${e instanceof Error ? e.message : 'indisponível'}`); });
    const buffers: ArrayBuffer[] = [];
    for (const bufferDef of json.buffers || []) {
      const uri = String(bufferDef.uri || '');
      const include = picked.include?.[uri] || Object.entries(picked.include || {})
        .find(([name]) => name.split('/').pop() === uri.split('/').pop())?.[1];
      const url = include?.url || new URL(uri, picked.url).toString();
      const binRes = await fetchWithTimeout(doFetch, url, {}, GAME_SOURCE_LIMITS.downloadTimeoutMs);
      if (!binRes.ok) throw new Error(`Buffer glTF HTTP ${binRes.status}`);
      buffers.push(await readBodyCapped(binRes, GAME_SOURCE_LIMITS.glbBytes, 'Buffer glTF'));
    }
    const preflight = preflightGltfData(json, buffers.reduce((sum, b) => sum + b.byteLength, 0), `${result.title}.gltf`);
    const parsed = parseGltfData(json, buffers, `${result.title}.gltf`);
    const hdJson = rewriteGltfUris(json, picked.url, picked.include);
    return { type: 'model', parsed: { ...parsed, sourceKind: 'gltf', sourceUrl: picked.url,
      sourceBlob: new Blob([JSON.stringify(hdJson)], { type: 'model/gltf+json' }) }, preflight, preflightSummary: glbPreflightSummary(preflight) };
  }
  if (result.importKind === 'audio' && (result.audioUrl || result.downloadUrl)) {
    return { type: 'audio', audioUrl: result.audioUrl || result.downloadUrl! };
  }
  if (result.importKind === 'image' && result.downloadUrl) {
    return { type: 'image', imageUrl: result.downloadUrl };
  }
  if (result.importKind === 'glb' && result.downloadUrl) {
    const res = await fetchWithTimeout(doFetch, result.downloadUrl, {}, GAME_SOURCE_LIMITS.downloadTimeoutMs);
    if (!res.ok) throw new Error(`GLB HTTP ${res.status}`);
    const buffer = await readBodyCapped(res, GAME_SOURCE_LIMITS.glbBytes, 'GLB');
    const preflight = preflightGlb(buffer, `${result.title}.glb`);
    return { type: 'model', parsed: { ...parseGlb(buffer, `${result.title}.glb`), sourceUrl: result.downloadUrl }, preflight, preflightSummary: glbPreflightSummary(preflight) };
  }
  if (result.importKind === 'sketchfab' && result.uid) {
    const token = options.sketchfabToken?.trim();
    if (!token) {
      throw new Error('Sketchfab exige login/token para descarregar: cola o teu token gratuito no painel Assets (fica só neste telemóvel) ou escolhe um resultado CC0 direto (Poly Haven/Gobkit).');
    }
    const res = await fetchWithTimeout(doFetch, `https://api.sketchfab.com/v3/models/${result.uid}/download`, {
      headers: { ...UA, Authorization: `Token ${token}` },
    });
    if (!res.ok) throw new Error(`Sketchfab download HTTP ${res.status}${res.status === 401 ? ' (token inválido?)' : ''}`);
    const data = JSON.parse(new TextDecoder().decode(await readBodyCapped(res, GAME_SOURCE_LIMITS.jsonBytes, 'Resposta Sketchfab')));
    const archiveUrl = data?.gltf?.url || data?.glb?.url;
    if (!archiveUrl) throw new Error('Sketchfab não devolveu arquivo glTF para este modelo.');
    const archiveRes = await fetchWithTimeout(doFetch, archiveUrl, {}, GAME_SOURCE_LIMITS.downloadTimeoutMs);
    if (!archiveRes.ok) throw new Error(`Arquivo Sketchfab HTTP ${archiveRes.status}`);
    const archive = await readBodyCapped(archiveRes, GAME_SOURCE_LIMITS.archiveBytes, 'Arquivo Sketchfab');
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
    const parsed = parseGltfData(json, buffers, `${result.title}.gltf`);
    // v208 glTF autossuficiente: buffers/texturas do ZIP viram data URIs
    // para o Three.js reproduzir o modelo completo depois de guardado.
    const hd = JSON.parse(JSON.stringify(json));
    let embeddedBytes = 0;
    (hd.buffers || []).forEach((b: any, i: number) => { if (buffers[i]) { embeddedBytes += buffers[i].byteLength; b.uri = bytesToDataUri(buffers[i], 'application/octet-stream'); } });
    for (const img of hd.images || []) {
      if (!img?.uri || /^(data:|https?:\/\/)/i.test(img.uri)) continue;
      const entry = entries.get(decodeURIComponent(img.uri)) || [...entries.entries()].find(([name]) => name.split('/').pop() === String(img.uri).split('/').pop())?.[1];
      if (entry && embeddedBytes + entry.byteLength < 14 * 1024 * 1024) {
        embeddedBytes += entry.byteLength;
        img.uri = bytesToDataUri(entry, /\.png$/i.test(img.uri) ? 'image/png' : /\.webp$/i.test(img.uri) ? 'image/webp' : 'image/jpeg');
      }
    }
    return { type: 'model', parsed: { ...parsed, sourceKind: 'gltf',
      sourceBlob: new Blob([JSON.stringify(hd)], { type: 'model/gltf+json' }) }, preflight, preflightSummary: glbPreflightSummary(preflight) };
  }
  throw new Error('Este resultado não tem importação direta disponível.');
}

export const GAME_SOURCES_HELP = [
  '🎮 **Fontes de jogo unificadas dentro da app** (audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204) — uma pesquisa para tudo:',
  '• **Poly Haven CC0** — texturas PBR, modelos 3D e fundos/HDRI, API pública sem chave.',
  '• **ambientCG CC0** — materiais/texturas PBR de jogo, API pública sem chave.',
  '• **Gobkit CC0** — personagens GLB rigados/animados diretos, sem conta.',
  '• **Sketchfab CC** — pesquisa de personagens/modelos animados dentro da app; download com o teu token gratuito colado no painel (só no telemóvel).',
  '• **KayKit CC0** — personagens rigados/animados GLB diretos (Knight/Barbarian/Mage/Rogue), sem chave.',
  '• **Kenney CC0** — catálogo pesquisável de 1883 GLB (carros/cidade/natureza/props) importáveis na app, sem chave.',
  '• Quaternius/OpenGameArt/Poly Pizza/itch.io continuam no catálogo `/datasets jogos` (packs para importar GLB).',
  '• Pexels/Pixabay/Unsplash são bancos de **fotos**, não de jogo: ficam só como fundo opcional.',
  '• **Openverse CC0/CC BY** — sons/música/ambiente sem chave (Freesound/Jamendo/Wikimedia).',
  'Diz: `/assets personagem robo animado` · `/assets madeira` · `/assets fundo floresta` · `/assets som moeda` · `/assets musica aventura` · “procura som de moeda para o jogo”.',
].join('\n');

/** v211: GLB antigo (pré-v208) sem original guardado — recupera o modelo
 * completo da Poly Haven pelo nome (ex.: Garden Gnome -> garden_gnome),
 * para texturas reais em vez da malha leve pixelada/esburacada. */
export async function recoverPolyHavenModel(name: string, fileName = ''): Promise<GameSourceImport | null> {
  const slug = (fileName || name).replace(/\.(glb|gltf)$/i, '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  if (!slug || slug.length < 3) return null;
  const found = await searchPolyHaven(slug.replace(/_/g, ' '), 'character', (url, init) => fetch(url, init)).catch(() => []);
  const exact = found.find((r) => r.slug === slug) || found[0];
  if (!exact) return null;
  return importGameSource({ ...exact, kind: 'character', importKind: 'gltf' }).catch(() => null);
}
