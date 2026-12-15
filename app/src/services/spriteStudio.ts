// sprites-licenciados-pintar-js3d-v185: biblioteca de sprites/projetos,
// pesquisa só em fontes licenciadas, pintura pixel-a-pixel, importação de
// fora e código JavaScript 3D gerado da cena (canvas próprio, sem CDN).
import type { GalleryItem } from '../types/spaceMemory';
import { normText } from './chatGalleryTasks';
import type { LicensedImageResult } from './imageWebSearch';
import type { Studio3DProject } from './studio3d';

export const spriteStudioVersion = 'sprites-licenciados-pintar-js3d-v185';
export const SPRITE_PROJECTS_KEY = 'sm_sprite_projects_v185';
export const SPRITE_ASSETS_KEY = 'sm_sprite_assets_v185';

export interface SpriteProject {
  id: string;
  name: string;
  folder: string;
  code: string;
  createdAt: number;
  updatedAt: number;
}

export interface SpriteAsset {
  id: string;
  name: string;
  folder: string;
  source: 'licensed' | 'painted' | 'imported' | 'gallery';
  galleryId?: string;
  imageUrl?: string;
  attribution?: string;
  license?: string;
  sourceUrl?: string;
  createdAt: number;
}

const uid = (p: string) => `${p}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
const cleanName = (v: string, fallback: string) => v.trim().replace(/\s+/g, ' ').slice(0, 48) || fallback;

function loadList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}
let spriteSaveError = '';
export const spriteStudioSaveError = () => spriteSaveError;
function saveList<T>(key: string, list: T[]): boolean {
  try { localStorage.setItem(key, JSON.stringify(list)); spriteSaveError = ''; return true; }
  catch { spriteSaveError = 'Armazenamento cheio: sprites/projetos não guardados no telemóvel.'; return false; }
}

export function loadSpriteProjects(): SpriteProject[] { return loadList<SpriteProject>(SPRITE_PROJECTS_KEY).slice(0, 40); }
export function saveSpriteProjects(list: SpriteProject[]): boolean { return saveList(SPRITE_PROJECTS_KEY, list.slice(0, 40)); }
export function loadSpriteAssets(): SpriteAsset[] { return loadList<SpriteAsset>(SPRITE_ASSETS_KEY).slice(0, 80); }
export function saveSpriteAssets(list: SpriteAsset[]): boolean { return saveList(SPRITE_ASSETS_KEY, list.slice(0, 80)); }

export function upsertSpriteProject(list: SpriteProject[], input: { name: string; folder?: string; code?: string }): { list: SpriteProject[]; project: SpriteProject; created: boolean } {
  const name = cleanName(input.name, 'Projeto sprite');
  const folder = cleanName(input.folder || 'Sprites', 'Sprites');
  const existing = list.find((p) => normText(p.name) === normText(name) && normText(p.folder) === normText(folder));
  if (existing) {
    const project = { ...existing, code: input.code ?? existing.code, updatedAt: Date.now() };
    return { list: list.map((p) => (p.id === existing.id ? project : p)), project, created: false };
  }
  const project: SpriteProject = { id: uid('spriteproj'), name, folder, code: input.code || '', createdAt: Date.now(), updatedAt: Date.now() };
  return { list: [project, ...list].slice(0, 40), project, created: true };
}

export function addSpriteAsset(list: SpriteAsset[], input: Omit<SpriteAsset, 'id' | 'createdAt'>): { list: SpriteAsset[]; asset: SpriteAsset } {
  const asset: SpriteAsset = {
    ...input,
    id: uid('sprite'),
    name: cleanName(input.name, 'Sprite'),
    folder: cleanName(input.folder || 'Sprites', 'Sprites'),
    // Nunca guardar data URLs gigantes na biblioteca; a imagem vive na galeria.
    imageUrl: input.imageUrl && !input.imageUrl.startsWith('data:') ? input.imageUrl : undefined,
    createdAt: Date.now(),
  };
  const deduped = list.filter((a) => !(asset.sourceUrl && a.sourceUrl === asset.sourceUrl) && !(asset.galleryId && a.galleryId === asset.galleryId && a.folder === asset.folder));
  return { list: [asset, ...deduped].slice(0, 80), asset };
}

export function spriteFolders(projects: SpriteProject[], assets: SpriteAsset[]): string[] {
  return Array.from(new Set(['Sprites', 'Personagens', 'Inimigos', 'Fundos', ...projects.map((p) => p.folder), ...assets.map((a) => a.folder)]));
}

// ---- Pesquisa licenciada orientada a sprites ----
export function spriteSearchQuery(term: string): string {
  const clean = term.trim().replace(/\s+/g, ' ');
  return `${clean} sprite game character pixel art transparent png`;
}

export function rankSpriteResults(results: LicensedImageResult[], term: string): LicensedImageResult[] {
  const words = normText(term).split(/\s+/).filter((w) => w.length > 2);
  const score = (r: LicensedImageResult) => {
    const hay = normText(`${r.title} ${r.tags.join(' ')} ${r.imageUrl}`);
    let s = 0;
    if (/sprite|pixel art|game character|character sheet/.test(hay)) s += 40;
    if (/transparent|alpha|cutout|isolated/.test(hay)) s += 25;
    if (/\.png(\?|$)/i.test(r.imageUrl)) s += 15;
    if (/illustration|drawing|cartoon|vector/.test(hay)) s += 10;
    for (const w of words) if (hay.includes(w)) s += 8;
    if (r.width && r.height && Math.abs(r.width - r.height) / Math.max(r.width, r.height) < 0.35) s += 5;
    return s;
  };
  return [...results].sort((a, b) => score(b) - score(a));
}

export function licensedSpriteToGalleryItem(r: LicensedImageResult, projectId: string, folder: string): GalleryItem {
  return {
    id: uid('img_sprite'), projectId, prompt: r.title, name: r.title,
    mode: 'real', provider: `${r.source} · ${r.license} · sprite`,
    imageUrl: r.imageUrl, createdAt: Date.now(), width: r.width || 512, height: r.height || 512,
    sourceKind: 'imported', tags: [...r.tags, 'sprite', folder], description: r.attribution,
    sourceUrl: r.sourceUrl, creator: r.creator, license: r.license, attribution: r.attribution,
    learningStatus: r.trainingExcluded ? undefined : 'pending', trainingExcluded: r.trainingExcluded || undefined,
  };
}

// ---- Pintar sprite pixel-a-pixel ----
export type PixelGrid = Record<number, string>;

export function paintPixel(grid: PixelGrid, size: number, x: number, y: number, color: string | null): PixelGrid {
  if (x < 0 || y < 0 || x >= size || y >= size) return grid;
  const next = { ...grid };
  const idx = y * size + x;
  if (color) next[idx] = color; else delete next[idx];
  return next;
}

export function floodFillPixels(grid: PixelGrid, size: number, x: number, y: number, color: string | null): PixelGrid {
  if (x < 0 || y < 0 || x >= size || y >= size) return grid;
  const target = grid[y * size + x] || null;
  if (target === color) return grid;
  const next = { ...grid };
  const seen = new Set<number>();
  const stack: Array<[number, number]> = [[x, y]];
  while (stack.length) {
    const [cx, cy] = stack.pop()!;
    const idx = cy * size + cx;
    if (seen.has(idx) || (grid[idx] || null) !== target) continue;
    seen.add(idx);
    if (color) next[idx] = color; else delete next[idx];
    if (cx > 0) stack.push([cx - 1, cy]);
    if (cx < size - 1) stack.push([cx + 1, cy]);
    if (cy > 0) stack.push([cx, cy - 1]);
    if (cy < size - 1) stack.push([cx, cy + 1]);
  }
  return next;
}

export function mirrorPixels(grid: PixelGrid, size: number): PixelGrid {
  const next: PixelGrid = { ...grid };
  for (const [raw, color] of Object.entries(grid)) {
    const idx = Number(raw);
    const x = idx % size, y = Math.floor(idx / size);
    next[y * size + (size - 1 - x)] = color;
  }
  return next;
}

export function buildPixelSpriteSvg(grid: PixelGrid, size: number): string {
  const rects = Object.entries(grid).map(([raw, color]) => {
    const idx = Number(raw);
    const fill = /^#[0-9a-f]{3,8}$/i.test(color) ? color : '#10b981';
    return `<rect x="${idx % size}" y="${Math.floor(idx / size)}" width="1" height="1" fill="${fill}"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${rects}</svg>`;
}

export function pixelSpriteDataUrl(grid: PixelGrid, size: number, scale = 32): string {
  const svg = buildPixelSpriteSvg(grid, size).replace('<svg ', `<svg width="${size * scale}" height="${size * scale}" `);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// ---- Importar de fora ----
export function validateSpriteImport(file: { name: string; type: string; size: number }): string | null {
  if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(file.type) && !/\.(png|jpe?g|webp|gif|svg)$/i.test(file.name)) {
    return 'Só imagens PNG/JPG/WebP/GIF/SVG podem entrar como sprite.';
  }
  if (file.size > 12 * 1024 * 1024) return 'Imagem demasiado grande (máx. 12 MB) para o telemóvel.';
  if (file.size <= 0) return 'Ficheiro vazio.';
  return null;
}

// ---- Código JavaScript 3D gerado da cena ----
export function buildJs3DCode(project: Studio3DProject, imageByGalleryId: Map<string, string> = new Map()): string {
  const objects = project.objects.filter((o) => o.visible).map((o) => ({
    name: o.name, kind: o.kind, color: o.color, x: o.x, y: o.y, z: o.z,
    rx: o.rx, ry: o.ry, rz: o.rz, sx: o.sx, sy: o.sy, sz: o.sz,
    animation: o.animation, animSpeed: o.animSpeed, animAmp: o.animAmp,
    img: (o.galleryId ? (imageByGalleryId.get(o.galleryId) || '') : '') || o.imageUrl || '',
    glb: o.kind === 'glb' && o.glb ? { positions: o.glb.positions, indices: o.glb.indices, faceColors: o.glb.faceColors } : undefined,
  }));
  const data = JSON.stringify({ name: project.name, fps: project.fps, durationFrames: project.durationFrames, objects }, null, 2)
    .replace(/</g, '\\u003c');
  return `// ${project.name} — JavaScript 3D gerado pelo Space Memory (sprites-licenciados-pintar-js3d-v185)
// Canvas 3D próprio, sem bibliotecas/CDN. Arrasta para orbitar.
const SCENE = ${data};
const canvas = document.querySelector('#cena3d') || document.body.appendChild(document.createElement('canvas'));
canvas.width = 900; canvas.height = 620; canvas.style.width = 'min(96vw, 900px)'; canvas.style.height = 'auto'; canvas.style.aspectRatio = '900/620'; canvas.style.touchAction = 'none';
const ctx = canvas.getContext('2d');
let frame = 0, yaw = -24, pitch = 18, drag = null;
const images = {};
for (const o of SCENE.objects) if (o.img) { const i = new Image(); i.src = o.img; images[o.name] = i; }
canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, yaw, pitch]; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (drag) { yaw = drag[2] + (e.clientX - drag[0]) * .35; pitch = Math.max(-70, Math.min(70, drag[3] + (e.clientY - drag[1]) * .3)); } });
canvas.addEventListener('pointerup', () => drag = null);
const rot = (v, rx, ry, rz) => { let [a,b,c] = v; const A=rx*Math.PI/180,B=ry*Math.PI/180,C=rz*Math.PI/180;
  [b,c]=[b*Math.cos(A)-c*Math.sin(A), b*Math.sin(A)+c*Math.cos(A)];
  [a,c]=[a*Math.cos(B)+c*Math.sin(B), -a*Math.sin(B)+c*Math.cos(B)];
  [a,b]=[a*Math.cos(C)-b*Math.sin(C), a*Math.sin(C)+b*Math.cos(C)]; return [a,b,c]; };
const box = (cx,cy,cz,sx,sy,sz) => { const a=sx/2,b=sy/2,c=sz/2; return {
  v:[[-a,-b,-c],[a,-b,-c],[a,b,-c],[-a,b,-c],[-a,-b,c],[a,-b,c],[a,b,c],[-a,b,c]].map(v=>[v[0]+cx,v[1]+cy,v[2]+cz]),
  f:[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]] }; };
const sphere = (r,cx,cy,cz) => { const v=[],f=[],S=12;
  for(let i=0;i<=7;i++){const t=i/7*Math.PI;for(let j=0;j<S;j++){const a=j/S*6.283;v.push([cx+Math.cos(a)*Math.sin(t)*r,cy+Math.cos(t)*r,cz+Math.sin(a)*Math.sin(t)*r]);}}
  for(let i=0;i<7;i++)for(let j=0;j<S;j++){const a=i*S+j,b=i*S+(j+1)%S;f.push([a,b,b+S,a+S]);} return {v,f}; };
function meshes(o, ph) {
  const swing = o.animation === 'walk' || o.animation === 'dance' ? Math.sin(ph*2)*.18 : 0;
  if (o.kind === 'character') return [
    {...sphere(.34,0,.78,0), c:'#f2c49b'}, {...box(0,.18,0,.62,.78,.38), c:o.color},
    {...box(-.46,.28,0,.18,.68,.18), c:o.color}, {...box(.46,.42,0,.18,.68,.18), c:o.color},
    {...box(-.2+swing,-.62,0,.22,.78,.22), c:'#1f2937'}, {...box(.2-sw,-.62,0,.22,.78,.22), c:'#1f2937'}];
  if (o.kind === 'sphere') return [sphere(.68,0,0,0)];
  if (o.kind === 'plane') return [{v:[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]], f:[[0,1,2,3]]}];
  return [box(0,0,0,1.1,1.1,1.1)];
}
const shade = (hex,l) => { const n=parseInt(hex.slice(1),16), f=.45+l*.75;
  return 'rgb(' + [16,8,0].map(s=>Math.min(255,((n>>s)&255)*f|0)).join(',') + ')'; };
function draw() {
  ctx.fillStyle = '#111827'; ctx.fillRect(0,0,900,620);
  const polys = [];
  const proj = v => { const c=rot(v,pitch,yaw,0), d=c[2]+8, s=690/Math.max(2.2,d); return [450+c[0]*s, 310-c[1]*s, d]; };
  for (const o of SCENE.objects) {
    const t = {...o}, ph = frame / SCENE.fps * 6.283 * o.animSpeed, amp = o.animAmp;
    if (o.animation==='bounce') t.y += Math.abs(Math.sin(ph))*.55*amp;
    if (o.animation==='jump') t.y += Math.abs(Math.sin(ph/2))*1.1*amp;
    if (o.animation==='spin') t.ry += frame/SCENE.fps*120*o.animSpeed;
    if (o.animation==='dance') { t.y += Math.abs(Math.sin(ph*2))*.28*amp; t.ry += Math.sin(ph)*28*amp; }
    if (o.animation==='idle') t.y += Math.sin(ph)*.05*amp;
    if (o.animation==='walk') t.y += Math.abs(Math.sin(ph*2))*.1*amp;
    const img = images[o.name];
    if (o.kind==='sprite' && img) { const q=proj([t.x,t.y,t.z]); polys.push({d:q[2], img, cx:q[0], cy:q[1], s:690/Math.max(2.2,q[2])*Math.max(t.sx,t.sy)}); continue; }
    for (const m of meshes(o, ph)) {
      const w = m.v.map(v => { const r=rot([v[0]*t.sx,v[1]*t.sy,v[2]*t.sz],t.rx,t.ry,t.rz); return [r[0]+t.x,r[1]+t.y,r[2]+t.z]; });
      for (const f of m.f) { const q=f.map(i=>proj(w[i])); polys.push({d:q.reduce((s,z)=>s+z[2],0)/q.length, q, c:shade(m.c||o.color,.65)}); }
    }
  }
  polys.sort((a,b)=>b.d-a.d).forEach(p => {
    if (p.img) { if (p.img.complete && p.img.naturalWidth) { const ratio=p.img.naturalWidth/p.img.naturalHeight;
      let h=p.s, w=p.s; if (w/h>ratio) w=h*ratio; else h=w/ratio;
      ctx.drawImage(p.img, p.cx-w/2, p.cy-h, w, h); } return; }
    ctx.beginPath(); p.q.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));
    ctx.closePath(); ctx.fillStyle=p.c; ctx.fill(); ctx.strokeStyle='rgba(0,0,0,.35)'; ctx.stroke();
  });
  frame = (frame + 1) % SCENE.durationFrames;
  requestAnimationFrame(draw);
}
draw();
`;
}

export function buildJs3DHtml(code: string, title = 'Cena 3D'): string {
  const safeCode = code.replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${title.replace(/[<>&"]/g, '')} · JS 3D</title>
<style>body{margin:0;background:#111827;color:#fff;font-family:system-ui;text-align:center}canvas{display:block;margin:8px auto;border-radius:16px}</style></head>
<body><h2>🧊 ${title.replace(/[<>&"]/g, '')}</h2><canvas id="cena3d"></canvas><p>Arrasta para orbitar</p>
<script>\n${safeCode}\n</script></body></html>`;
}

// ---- Chat: sprites, projetos, pastas e código JS 3D ----
export interface SpriteChatCommand {
  kind: 'open' | 'help' | 'search' | 'draw' | 'create-project' | 'create-folder' | 'paint' | 'import' | 'code' | 'add-gallery'; // fisicas-terreno-camara-sprites-3ias-v200
  query?: string;
  projectName?: string;
  folder?: string;
  mention?: string;
  instruction: string;
}

function folderFromText(raw: string): string | undefined {
  const m = raw.match(/(?:na|para a|para|em)\s+pasta\s+["“]?([\p{L}\p{N} _-]{1,32})["”]?(?=$|[,.])/iu);
  return m?.[1]?.trim().replace(/\s+/g, ' ');
}

export function parseSpriteChatCommand(text: string): SpriteChatCommand | null {
  const raw = text.trim();
  const t = normText(raw);
  if (/^\/(sprites?|sprite-studio)\b/.test(t)) {
    const rest = raw.replace(/^\/sprites?\s*/i, '').trim();
    if (!rest) return { kind: 'open', instruction: raw };
    return { kind: 'search', query: rest, folder: folderFromText(rest), instruction: raw };
  }
  // v200: "desenha/cria/gera um sprite de X" = a IA desenha imagem real
  // (geração real, não desenho programado) e mete no jogo. "game sprites X"
  // e pedidos com licenciado/grátis continuam pesquisa licenciada v199.
  const drawSprite = raw.match(/^(?:desenha|desenhar|cria|criar|faz|fazer|gera|gerar)\s+(?:um\s+|uma\s+)?sprites?\s+(?:de\s+|do\s+|da\s+)?(.+)$/i);
  if (drawSprite && !/\b(licenciados?|gratis|grátis|web|internet)\b/i.test(raw)) {
    const query = drawSprite[1].replace(/\s+(?:na|para|em)\s+pasta\s+.*$/i, '').trim();
    if (query && !/^(novo|nova)$/i.test(query)) return { kind: 'draw', query, folder: folderFromText(raw), instruction: raw };
  }
  const gameSprites = raw.match(/^(?:\/?game[-\s]sprites?|(?:cria|criar|faz|fazer|gera|gerar)\s+(?:um\s+|uma\s+)?sprites?\s+(?:de\s+|do\s+|da\s+)?)(.+)$/i);
  if (gameSprites) {
    const query = gameSprites[1].replace(/\s+(?:na|para|em)\s+pasta\s+.*$/i, '').replace(/\b(licenciados?|gratis|grátis)\b/giu, '').trim();
    if (query && !/^(novo|nova)$/i.test(query)) return { kind: 'search', query, folder: folderFromText(raw), instruction: raw };
  }
  if (/como (crio|faco|uso|procuro).{0,40}(sprite|sprites)/.test(t)) return { kind: 'help', instruction: raw };

  const mention = raw.match(/@"([^"]+)"|@([\p{L}\p{N}_-]+)/u)?.slice(1).find(Boolean);
  const folder = folderFromText(raw);

  const codeHit = /\b(codigo|code|javascript|js)\b/.test(t) && /\b(3d|sprite|sprites|cena|jogo)\b/.test(t)
    && /\b(gera|gerar|cria|criar|faz|fazer|escreve|escrever|quero)\b/.test(t);
  if (codeHit) return { kind: 'code', folder, instruction: raw };

  const projectMatch = raw.match(/(?:novo projeto|cria(?:r)? (?:um )?(?:novo )?projeto|projeto novo)\s+(?:de\s+)?(?:sprites?\s+)?(?:chamad[oa]\s+)?["“]?([\p{L}\p{N} _-]{1,40}?)["”]?(?=\s+(?:na|para|em)\s+pasta|$|[,.])/iu);
  if (projectMatch && /\b(sprite|sprites|jogo|3d|projeto)\b/.test(t)) {
    return { kind: 'create-project', projectName: projectMatch[1].trim(), folder, instruction: raw };
  }
  const folderMatch = raw.match(/cria(?:r)? (?:uma )?pasta\s+["“]?([\p{L}\p{N} _-]{1,32})["”]?(?=$|[,.])/iu);
  if (folderMatch && /\b(sprite|sprites|jogo|3d|personagens?)\b/.test(t)) {
    return { kind: 'create-folder', folder: folderMatch[1].trim(), instruction: raw };
  }

  if (/\b(pinta|pintar|desenha|desenhar|cria|criar)\b/.test(t) && /\bsprites?\b/.test(t)) {
    return { kind: 'paint', folder, instruction: raw };
  }
  if (/\b(importa|importar|carrega|carregar|upload)\b/.test(t) && /\bsprites?\b/.test(t)) {
    return { kind: 'import', folder, instruction: raw };
  }
  if (mention && /\bsprites?\b/.test(t) && /\b(adiciona|adicionar|mete|meter|usa|usar|cria|criar)\b/.test(t)) {
    return { kind: 'add-gallery', mention, folder, instruction: raw };
  }
  const searchMatch = raw.match(/(?:procura|procurar|pesquisa|pesquisar|busca|buscar|encontra|encontrar)\s+(?:sprites?\s+(?:de\s+)?|imagens?\s+de\s+)?(.+?)(?=\s+(?:na|para|em)\s+pasta|$|[,.])/iu);
  if (searchMatch && /\bsprites?\b/.test(t)) {
    const query = searchMatch[1].replace(/\b(licenciados?|gratis|grátis|da web|na web|na internet)\b/giu, '').trim();
    if (query) return { kind: 'search', query, folder, instruction: raw };
  }
  return null;
}

export const SPRITE_HELP = [
  '🎨 **Sprites + JS 3D**',
  '• `/sprites` — abre a biblioteca no Estúdio 3D',
  '• “desenha um sprite de gato ninja” — a IA gera imagem real do sprite, guarda na galeria/pasta e mete no jogo (fisicas-terreno-camara-sprites-3ias-v200)',
  '• `/sprites gato` ou “game sprites inimigo” — busca licenciada Openverse/Wikimedia (+ bancos com a tua chave), com licença/atribuição guardadas',
  '• “cria um novo projeto de sprites chamado Aventura na pasta Personagens”',
  '• “cria uma pasta Inimigos para sprites”',
  '• “pinta um sprite” — abre o pintor pixel-a-pixel (guardar entra na galeria e na cena)',
  '• “importa um sprite” — escolhe uma imagem de fora no painel',
  '• “adiciona @gato como sprite” — foto da galeria vira personagem/sprite',
  '• “gera código JavaScript 3D da cena” — código editável, prévia e download JS/HTML, sem CDN',
  '• Fontes: só licenciadas/reutilizáveis; nada de raspar Google Imagens/Bing',
].join('\n');
