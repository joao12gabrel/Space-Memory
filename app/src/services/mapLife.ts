// v301 gerar mapa à vontade + vida nos mapas fechados + texturas/materiais
// do género + fim das formas placeholder (pedido do Joao 2026-12-16):
// «a pessoa clica gerar mapa e gera um mapa todo diferente», «tirar os
// círculos, bolas e quadrados sem textura nem função», «parede parece
// parede, chão parece chão». Tudo local e determinístico por seed; o
// híbrido/visão deteta placeholder e material errado e corrige num clique.
import { makeObject3D, sanitizeGameLogic, sanitizeStudio3DProject, type Object3D, type Studio3DProject } from './studio3d';
import type { Material3DKind } from './materials3d';

export const mapLifeVersion = 'gerar-mapa-vida-texturas-sem-placeholder-v301';

const norm = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export const genreOfProject = (p: Studio3DProject) => {
  const bp = sanitizeGameLogic(p.game?.logic).blueprint;
  return { genre: norm(bp?.genre || ''), sceneKind: norm(bp?.sceneKind || ''), variant: norm(bp?.variant || '') };
};

/** RNG determinístico: mesma seed = mesmo mapa; seed nova = mapa novo. */
export function seededRng(seed: number) {
  let a = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => { a = (a * 48271) % 2147483647; return (a - 1) / 2147483646; };
}

// ---------- formas placeholder: sem nome real, sem função, sem textura ----------
const GENERIC_NAME = /^(cubo|quadrado|esfera|bola|circulo|cilindro|cone|forma|objeto|objecto|placeholder|primitiva|caixa|torus|anel|capsula|plano)(\s*\d+)?$/;
const PRIMITIVE_KINDS = new Set(['cube', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'plane']);
/** Placeholder = primitiva com nome genérico, sem papel jogável, sem
 * objetivo/função e sem material/textura própria. Bola de futebol, spawn
 * marcado, moedas e alvos têm nome/função — nunca são placeholder. */
export function isPlaceholderObject(o: Object3D): boolean {
  if (!o.visible || !PRIMITIVE_KINDS.has(o.kind)) return false;
  if (o.role === 'player' || o.role === 'enemy' || o.role === 'npc' || o.role === 'item') return false;
  if ((o.objective || '').trim().length >= 4) return false;
  if (o.textureImageUrl || o.textureGalleryId) return false;
  if (o.material && o.material !== 'smooth') return false;
  return GENERIC_NAME.test(norm(o.name).trim());
}
export const placeholderObjects = (p: Studio3DProject) => p.objects.filter(isPlaceholderObject);
export function cleanPlaceholders(projectIn: Studio3DProject): { project: Studio3DProject; removed: string[] } {
  const p = sanitizeStudio3DProject(projectIn);
  const bad = placeholderObjects(p);
  if (!bad.length) return { project: p, removed: [] };
  const ids = new Set(bad.map((o) => o.id));
  return { project: { ...p, objects: p.objects.filter((o) => !ids.has(o.id)) }, removed: bad.map((o) => o.name) };
}

// ---------- inteligência de materiais: parede é parede, chão é chão ----------
const MATERIAL_RULES: Array<[RegExp, Material3DKind]> = [
  // v320 textura da própria coisa primeiro: comboio não é «metal genérico»,
  // barreira é listrada, caixa tem cruz de madeira, pneu é borracha.
  [/comboio|locomotiva|vagao|carruagem/, 'train'],
  [/barreira|cone de|barra de salto|obstaculo/, 'hazard'],
  [/caixa de madeira|caixote|caixa da|caixa do/, 'crate'],
  [/telhado|telha/, 'roof'],
  [/carril|travessa|linha ferrea|via ferrea/, 'rail'],
  [/janela|vidro|para-brisas|montra/, 'glass'],
  [/pneu|borracha/, 'rubber'],
  [/chao da arena|chao.*bet[aã]o|bet[aã]o/, 'concrete'],
  [/parede.*arena|cobertura.*arena|canto reforçado/, 'concrete'],
  [/parede|muro|tijolo/, 'brick'],
  [/relva|campo|gramado/, 'grass'],
  [/ringue|lona/, 'canvas'],
  [/rua|asfalto|estrada|pista/, 'asphalt'],
  [/passeio|praca|calcada/, 'stone'],
  [/madeira|cais|tabua|tronco|travessa|banco/, 'wood'],
  [/metal|portao|poste|candeeiro|grade|barril/, 'metal'],
  [/areia|praia/, 'sand'],
  [/neve|gelo/, 'ice'],
  [/pedra|rocha|predio|loja|plataforma|tunel/, 'stone'],
  [/tecido|bandeira|cartaz|letreiro|tenda/, 'fabric'],
];
export function materialForObjectName(name: string): Material3DKind | null {
  const n = norm(name);
  return MATERIAL_RULES.find(([re]) => re.test(n))?.[1] || null;
}
/** Aplica o material certo a objetos estruturais sem material (ou 'smooth'
 * liso) — só onde o nome diz o que a coisa é. Nunca toca personagens,
 * bola, GLB nem objetos com textura real importada. */
export function applyGenreMaterials(projectIn: Studio3DProject): { project: Studio3DProject; changed: string[] } {
  const p = sanitizeStudio3DProject(projectIn);
  const changed: string[] = [];
  const objects = p.objects.map((o) => {
    if (['character', 'ball', 'glb', 'sprite', 'animal', 'vehicle'].includes(o.kind)) return o;
    if (o.textureImageUrl || o.textureGalleryId) return o;
    const mat = materialForObjectName(o.name);
    if (!mat) return o;
    // v320: material genérico (metal/madeira/liso) numa coisa com textura
    // própria sobe para a textura dela; escolha específica do utilizador fica.
    const SPECIFIC: Material3DKind[] = ['train', 'hazard', 'crate', 'roof', 'rail', 'glass', 'rubber'];
    if (o.material && o.material !== 'smooth' && !(SPECIFIC.includes(mat) && ['metal', 'wood', 'stone'].includes(o.material))) return o;
    if (o.material === mat) return o;
    changed.push(`${o.name} → ${mat}`);
    return { ...o, material: mat, textureScale: o.textureScale || 1, textureStrength: Math.max(o.textureStrength ?? 0.75, 0.7) };
  });
  return { project: { ...p, objects }, changed };
}

// ---------- gerar mapa: layout novo dentro do mesmo género ----------
const STRUCTURAL = /parede|chao|linha|baliza|rede|ringue|pista|meta|checkpoint|spawn|rua|loja|predio|semaforo|comboio|cais|plataforma|travessa|carril|via |tribuna|cerca|letreiro|passadeira|passeio|praca|tunel|bloco de|crafting|bau|porta|escada|arvore|goal|tabela|placar/;
const MOVABLE_NAME = /cobertura|caixa|barril|cone|bandeira|cartaz|pneu|fardo|alvo|kit|municoes|reabastecimento|power|moeda|estrela|cristal|tocha|candeeiro|banco|mesa|cadeira|rocha|pedra decorativa|flor|arbusto/;
interface LifeProp { name: string; kind: Object3D['kind']; color: string; sx: number; sy: number; sz: number; y: number; material: Material3DKind; objective: string }
const LIFE_PROPS: Record<string, LifeProp[]> = {
  fps: [
    { name: 'Barril da arena', kind: 'cylinder', color: '#b45309', sx: 0.8, sy: 1.1, sz: 0.8, y: -0.4, material: 'metal', objective: 'Barril de cobertura na arena' },
    { name: 'Caixa de madeira da arena', kind: 'cube', color: '#b45309', sx: 1.1, sy: 1.1, sz: 1.1, y: -0.4, material: 'crate', objective: 'Caixa empilhável: cobertura baixa' },
    { name: 'Cartaz da arena', kind: 'cube', color: '#0ea5e9', sx: 2.2, sy: 1.2, sz: 0.12, y: 0.9, material: 'fabric', objective: 'Cartaz da arena nas paredes' },
    { name: 'Fardo de areia da arena', kind: 'cube', color: '#a16207', sx: 1.8, sy: 0.7, sz: 0.7, y: -0.6, material: 'sand', objective: 'Fardos de areia: cobertura ao agachar' },
  ],
  sports: [
    { name: 'Cone de treino do campo', kind: 'cone', color: '#f97316', sx: 0.5, sy: 0.7, sz: 0.5, y: -0.6, material: 'hazard', objective: 'Cone de treino junto ao campo' },
    { name: 'Bandeira de canto do campo', kind: 'cylinder', color: '#facc15', sx: 0.12, sy: 1.8, sz: 0.12, y: 0, material: 'fabric', objective: 'Bandeira de canto do campo' },
    { name: 'Cartaz da bancada', kind: 'cube', color: '#22c55e', sx: 3, sy: 1, sz: 0.12, y: 1, material: 'fabric', objective: 'Cartaz da bancada do estádio' },
    { name: 'Banco de suplentes', kind: 'cube', color: '#1d4ed8', sx: 3.2, sy: 0.8, sz: 0.8, y: -0.5, material: 'wood', objective: 'Banco de suplentes junto à linha' },
  ],
  fighting: [
    { name: 'Cartaz do torneio', kind: 'cube', color: '#ef4444', sx: 2.6, sy: 1.4, sz: 0.12, y: 1.4, material: 'fabric', objective: 'Cartaz do torneio atrás do ringue' },
    { name: 'Saco de treino do ginásio', kind: 'capsule', color: '#7c2d12', sx: 0.7, sy: 1.6, sz: 0.7, y: 0.2, material: 'fabric', objective: 'Saco de treino ao lado do ringue' },
    { name: 'Banco do treinador', kind: 'cube', color: '#78350f', sx: 1.8, sy: 0.6, sz: 0.6, y: -0.6, material: 'wood', objective: 'Banco do treinador no canto' },
  ],
  racing: [
    { name: 'Pneu da pista', kind: 'torus', color: '#27272a', sx: 0.9, sy: 0.9, sz: 0.9, y: -0.5, material: 'rubber', objective: 'Pneus de proteção na curva' },
    { name: 'Cone da pista', kind: 'cone', color: '#f97316', sx: 0.5, sy: 0.7, sz: 0.5, y: -0.6, material: 'hazard', objective: 'Cone a marcar a trajetória' },
    { name: 'Cartaz da corrida', kind: 'cube', color: '#eab308', sx: 3, sy: 1.2, sz: 0.12, y: 1.1, material: 'fabric', objective: 'Cartaz publicitário da pista' },
  ],
  puzzle: [
    { name: 'Tocha do labirinto', kind: 'cylinder', color: '#f59e0b', sx: 0.22, sy: 1.2, sz: 0.22, y: 0.2, material: 'wood', objective: 'Tocha a iluminar o corredor' },
    { name: 'Caixa do labirinto', kind: 'cube', color: '#92400e', sx: 1, sy: 1, sz: 1, y: -0.45, material: 'wood', objective: 'Caixa que bloqueia/abre caminho' },
    { name: 'Cristal do labirinto', kind: 'cone', color: '#22d3ee', sx: 0.6, sy: 1.2, sz: 0.6, y: -0.3, material: 'ice', objective: 'Cristal decorativo do labirinto' },
  ],
  city: [
    { name: 'Banca do mercado', kind: 'cube', color: '#16a34a', sx: 2.4, sy: 1.4, sz: 1.4, y: -0.25, material: 'wood', objective: 'Banca do mercado na praça' },
    { name: 'Banco da praça', kind: 'cube', color: '#78350f', sx: 1.9, sy: 0.55, sz: 0.6, y: -0.65, material: 'wood', objective: 'Banco da praça para os peões' },
    { name: 'Cartaz da cidade', kind: 'cube', color: '#ec4899', sx: 2.6, sy: 1.4, sz: 0.12, y: 1.3, material: 'fabric', objective: 'Cartaz da cidade no passeio' },
  ],
  endless: [
    { name: 'Cartaz da estação', kind: 'cube', color: '#38bdf8', sx: 0.1, sy: 1.2, sz: 2.4, y: 0.8, material: 'fabric', objective: 'Cartaz da estação na parede do túnel' },
    { name: 'Caixa da plataforma', kind: 'cube', color: '#92400e', sx: 0.9, sy: 0.9, sz: 0.9, y: -0.5, material: 'wood', objective: 'Caixa esquecida na plataforma' },
  ],
};
const ACCENTS = ['#0ea5e9', '#f97316', '#22c55e', '#eab308', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6'];

export interface GenerateMapResult {
  project: Studio3DProject; seed: number; genre: string;
  moved: number; added: string[]; removedPlaceholders: string[]; materials: string[];
  layoutSignature: string; summary: string;
}
/** «Gerar mapa»: layout novo e diferente dentro do género atual — mesma
 * estrutura jogável (paredes/campo/ringue/pista ficam), coberturas/props/
 * itens/inimigos mudam de sítio com spawns seguros, vida do género entra
 * com textura, placeholders saem. Snapshot é responsabilidade de quem
 * chama (botão/chat fazem snapshotBeforeEdit antes). */
export function generateClosedMap(projectIn: Studio3DProject, seedIn?: number): GenerateMapResult {
  const seed = Math.abs(Math.floor(seedIn ?? (Date.now() % 100000) + Math.floor(Math.random() * 997))) || 7;
  const rng = seededRng(seed);
  const cleaned = cleanPlaceholders(projectIn);
  const { genre, sceneKind } = genreOfProject(cleaned.project);
  const key = genre === 'survival' ? 'fps' : genre || (sceneKind.startsWith('endless') ? 'endless' : 'fps');
  let p = cleaned.project;
  // Vida gerada anterior sai para não acumular a cada clique.
  p = { ...p, objects: p.objects.filter((o) => o.collection !== 'Mapa gerado · vida') };
  const player = p.objects.find((o) => o.role === 'player');
  const px = player?.x ?? 0, pz = player?.z ?? 0;
  // Limites do mapa fechado a partir do chão/campo/pista real da cena.
  const floor = p.objects.find((o) => /chao|campo|pista|ringue|passeio|praca/.test(norm(o.name)) && o.sx >= 6);
  const halfX = Math.max(4, Math.min(16, (floor ? floor.sx / 2 : 9) - 1.2));
  const halfZ = Math.max(4, Math.min(20, (floor ? floor.sz / 2 : 11) - 1.2));
  const cx = floor?.x ?? 0, cz = floor?.z ?? -4;
  const movable = (o: Object3D) => {
    if (!o.visible || o.role === 'player' || o.locked) return false;
    const n = norm(o.name);
    if (STRUCTURAL.test(n) && !MOVABLE_NAME.test(n)) return false;
    if (o.role === 'enemy') return true;
    if (o.role === 'npc') return false; // formações/rotas/passeios ficam (futebol, luta, peões)
    if (o.kind === 'ball' || /\bbola\b/.test(n)) return false; // a bola fica onde o género a põe
    if (o.role === 'item') return true;
    return MOVABLE_NAME.test(n);
  };
  const placed: Array<[number, number]> = [[px, pz]];
  let moved = 0;
  const objects = p.objects.map((o) => {
    if (!movable(o)) return o;
    const minPlayer = o.role === 'enemy' ? 9.5 : 2.2; // inimigo nunca colado ao spawn, em género nenhum
    for (let tries = 0; tries < 40; tries++) {
      const x = cx + (rng() * 2 - 1) * halfX;
      const z = cz + (rng() * 2 - 1) * halfZ;
      if (Math.hypot(x - px, z - pz) < minPlayer) continue;
      if (placed.some(([qx, qz]) => Math.hypot(x - qx, z - qz) < 1.7)) continue;
      placed.push([x, z]); moved++;
      const accent = /cartaz|bandeira/.test(norm(o.name)) ? ACCENTS[Math.floor(rng() * ACCENTS.length)] : o.color;
      return { ...o, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, ry: o.role === 'enemy' ? Math.round(Math.atan2(px - x, pz - z) * 180 / Math.PI) : Math.round(rng() * 4) * 90, color: accent };
    }
    return o;
  });
  // Vida do género: props reais com nome/material/função, sítios da seed.
  const templates = LIFE_PROPS[key] || LIFE_PROPS.fps;
  const added: string[] = [];
  const room = Math.max(0, 118 - objects.length);
  const count = Math.min(room, 3 + Math.floor(rng() * 3));
  for (let i = 0; i < count; i++) {
    const t = templates[Math.floor(rng() * templates.length)];
    for (let tries = 0; tries < 30; tries++) {
      const x = cx + (rng() * 2 - 1) * halfX;
      const z = cz + (rng() * 2 - 1) * halfZ;
      if (Math.hypot(x - px, z - pz) < 2.6) continue;
      if (placed.some(([qx, qz]) => Math.hypot(x - qx, z - qz) < 1.8)) continue;
      placed.push([x, z]);
      const obj = makeObject3D(t.kind, `${t.name} ${i + 1}`, t.color);
      objects.push({ ...obj, collection: 'Mapa gerado · vida', role: 'prop', x: Math.round(x * 10) / 10, y: t.y, z: Math.round(z * 10) / 10, sx: t.sx, sy: t.sy, sz: t.sz, material: t.material, textureStrength: 0.8, objective: t.objective, animation: 'none' });
      added.push(`${t.name} ${i + 1}`);
      break;
    }
  }
  const withMaterials = applyGenreMaterials({ ...p, objects });
  const layoutSignature = withMaterials.project.objects
    .filter((o) => movable(o) || o.collection === 'Mapa gerado · vida')
    .map((o) => `${norm(o.name)}@${o.x},${o.z}`).sort().join('|');
  const summary = `Mapa novo gerado (seed ${seed}, género ${key}): ${moved} objeto(s) mudaram de sítio${added.length ? `, vida nova: ${added.join(', ')}` : ''}${cleaned.removed.length ? `, placeholders removidos: ${cleaned.removed.join(', ')}` : ''}. Estrutura do género intacta, spawns seguros. Escreve «voltar atrás» para o mapa anterior.`;
  return { project: withMaterials.project, seed, genre: key, moved, added, removedPlaceholders: cleaned.removed, materials: withMaterials.changed, layoutSignature, summary };
}

export function validateMapLife(): boolean {
  try {
    const base = sanitizeStudio3DProject({
      name: 'Arena teste',
      objects: [
        { ...makeObject3D('character', 'Jogador'), role: 'player', x: 0, z: 0 },
        { ...makeObject3D('cube', 'Chão da arena FPS', '#475569'), x: 0, y: -1, z: -7, sx: 18, sy: 0.1, sz: 24, material: 'smooth', objective: 'Chão de betão da arena' },
        { ...makeObject3D('cube', 'Parede fundo da arena', '#334155'), x: 0, z: -19, sx: 18.6, sy: 3.4, sz: 0.6, material: 'smooth', objective: 'Parede da arena' },
        { ...makeObject3D('cube', 'Cobertura central da arena', '#64748b'), x: 0, z: -8, sx: 3, sy: 1.4, sz: 0.7, material: 'stone', objective: 'Cobertura' },
        { ...makeObject3D('cube', 'Caixa de munições da arena', '#166534'), role: 'item', x: 2, z: -2, objective: 'Munições' },
        { ...makeObject3D('character', 'Guarda inimigo', '#ef4444'), role: 'enemy', x: 0, z: -12, objective: 'Patrulha' },
        { ...makeObject3D('sphere', 'Esfera', '#ff00ff'), x: 1, z: -4 },
        { ...makeObject3D('cube', 'Cubo 2', '#00ffff'), x: -1, z: -5 },
        { ...makeObject3D('ball', 'Bola', '#ffffff'), role: 'item', x: 0, z: -3, objective: 'Bola do jogo' },
      ],
      game: { logic: { blueprint: { genre: 'fps', sceneKind: 'fps-arena', title: 'FPS', environment: 'arena', objective: '', entities: [], systems: [], variables: {}, missingSystems: [], sources: [], attempt: 1, learnedFromPrevious: [] } } },
    } as never);
    const runs = [11, 222, 3333].map((s) => generateClosedMap(base, s));
    const sigs = new Set(runs.map((r) => r.layoutSignature));
    const enemySafe = runs.every((r) => r.project.objects.filter((o) => o.role === 'enemy').every((o) => Math.hypot(o.x, o.z) >= 9));
    const noPlaceholders = runs.every((r) => placeholderObjects(r.project).length === 0 && r.removedPlaceholders.length === 2);
    const ballKept = runs.every((r) => r.project.objects.some((o) => o.name === 'Bola'));
    const wallKept = runs.every((r) => r.project.objects.some((o) => o.name === 'Parede fundo da arena' && o.z === -19));
    const concrete = runs.every((r) => r.project.objects.find((o) => o.name === 'Chão da arena FPS')?.material === 'concrete'
      && r.project.objects.find((o) => o.name === 'Parede fundo da arena')?.material === 'concrete');
    const life = runs.every((r) => r.added.length >= 3 && r.project.objects.filter((o) => o.collection === 'Mapa gerado · vida').every((o) => o.material && o.material !== 'smooth' || /cone|pneu/.test(norm(o.name))));
    const again = generateClosedMap(runs[0].project, 999);
    const noAccumulate = again.project.objects.filter((o) => o.collection === 'Mapa gerado · vida').length <= 5;
    return sigs.size === 3 && enemySafe && noPlaceholders && ballKept && wallKept && concrete && life && noAccumulate
      && materialForObjectName('Relva do campo') === 'grass' && materialForObjectName('Rua principal') === 'asphalt'
      && materialForObjectName('Lona do ringue') === 'canvas'
      && materialForObjectName('Comboio da faixa 2') === 'train'
      && materialForObjectName('Barreira baixa') === 'hazard'
      && materialForObjectName('Caixa de madeira da arena') === 'crate'
      && materialForObjectName('Pneu da pista') === 'rubber'
      && materialForObjectName('Carril esquerdo') === 'rail'
      && applyGenreMaterials({ ...base, objects: [{ ...makeObject3D('cube', 'Comboio parado', '#64748b'), material: 'metal', objective: 'Comboio' }] } as never).project.objects[0].material === 'train';
  } catch { return false; }
}
