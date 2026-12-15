// memoria-semantica-recast-mapa-projeto-partilha-v238: mapa por prompt,
// foto ou planta/blueprint. Prompt = interpretação de características;
// foto/planta = amostragem de grelha de cores/luminância no browser e
// tradução para layout jogável editável. Honesto: é uma interpretação
// jogável, não reconstrução arquitetónica exata. Reutiliza objetos e
// ambientes existentes; preserva jogador/NPC/missões do projeto.
export const mapBlueprintVersion = 'mapa-subway-fechado-combinado-negacoes-v266 memoria-semantica-recast-mapa-projeto-partilha-v238';
import { stripNegatedTerms } from './chatGalleryTasks'; // v266
import { makeObject3D, type Object3D } from './studio3d';
import type { World3DConfig, WorldEnvironment } from './terrain3d';

export interface MapBlueprintPlan {
  title: string;
  environment: WorldEnvironment;
  worldPatch: Partial<World3DConfig>;
  objects: Object3D[];
  summary: string[];
  source: 'prompt' | 'photo' | 'blueprint';
}
const norm = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let seq = 0;
const oid = (p: string) => `map238_${p}_${Date.now().toString(36)}_${seq++}`;
function obj(kind: Object3D['kind'], name: string, x: number, z: number,
  patch: Partial<Object3D> = {}): Object3D {
  const base = makeObject3D(kind, name, patch.color || '#38bdf8');
  return { ...base, id: oid(kind), name, kind, x, y: patch.y ?? 0, z,
    rx: patch.rx ?? base.rx, ry: patch.ry ?? 0, rz: patch.rz ?? 0,
    sx: patch.sx ?? base.sx, sy: patch.sy ?? base.sy, sz: patch.sz ?? base.sz,
    color: patch.color || base.color, material: patch.material || base.material,
    role: patch.role || (name.toLowerCase().includes('moeda') ? 'item' : base.role),
    visible: true, locked: false };
}
const has = (t: string, words: string[]) => words.some((w) => t.includes(w));
export function isMapBlueprintRequest(text: string): boolean {
  const t = norm(text);
  // v266: mapa fechado Subway/túnel/3 faixas é o JOGO (blueprint endless),
  // não mapa genérico — só foto/planta/blueprint explícita fica aqui.
  if (/\b(subway|endless|metro|comboios?|tunel fechado|mapa fechado|3 faixas|tres faixas)\b/.test(stripNegatedTerms(t))
      && !/\b(planta|blueprint|desta foto|dessa foto|desta imagem|dessa imagem)\b/.test(t)) return false;
  return /\b(mapa|mundo|cenario|planta|blueprint)\b/.test(t)
    && /\b(cria|criar|faz|fazer|gera|gerar|desenha|constroi|construir|transforma|converte|usa|segue|novo|nova|com|de|desta|dessa|foto|imagem)\b/.test(t);
}
export function planMapFromPrompt(text: string): MapBlueprintPlan {
  const t = stripNegatedTerms(text); // v266 «sem casas/moedas/aberto» não cria isso
  const summary: string[] = [];
  let environment: WorldEnvironment = 'plains';
  if (has(t, ['deserto', 'dunas', 'oasis'])) environment = 'desert';
  else if (has(t, ['neve', 'gelo', 'inverno', 'artico'])) environment = 'snow';
  else if (has(t, ['cidade', 'urbano', 'ruas', 'predios'])) environment = 'city';
  else if (has(t, ['vulcao', 'lava'])) environment = 'mountains';
  else if (has(t, ['ilha', 'praia', 'mar', 'oceano'])) environment = 'island';
  else if (has(t, ['floresta', 'bosque', 'selva', 'arvores'])) environment = 'forest';
  else if (has(t, ['montanha', 'serra', 'canyon', 'desfiladeiro'])) environment = 'mountains';
  else if (has(t, ['canyon', 'desfiladeiro'])) environment = 'canyon';
  summary.push(`ambiente ${environment}`);
  const objects: Object3D[] = [];
  const houses = has(t, ['casa', 'casas', 'aldeia', 'vila']) ? (has(t, ['aldeia', 'vila', 'varias', 'muitas']) ? 5 : 2) : 0;
  const houseSpots = [[-8,-6],[8,-5],[-9,6],[9,7],[0,-11]];
  for (let i = 0; i < houses; i++) objects.push(obj('house', `Casa do mapa ${i + 1}`, houseSpots[i][0], houseSpots[i][1], { ry: i * 0.4, color: ['#f59e0b','#38bdf8','#f472b6','#a3e635','#facc15'][i] }));
  if (houses) summary.push(`${houses} casa(s) entrável(eis)`);
  if (has(t, ['escada', 'subterraneo', 'caverna', 'tunel', 'buraco'])) {
    objects.push(obj('stairs', 'Escadas do mapa', 5, 9, { color: '#94a3b8' }));
    objects.push(obj('hole', 'Entrada subterrânea', 8.5, 9, { color: '#1f2937' }));
    summary.push('escadas + entrada subterrânea');
  }
  if (has(t, ['semaforo', 'cruzamento', 'transito'])) {
    objects.push(obj('traffic-light', 'Semáforo norte', -3, -3));
    objects.push(obj('traffic-light', 'Semáforo este', 3, 3, { ry: Math.PI / 2 }));
    summary.push('cruzamento com semáforos');
  }
  if (has(t, ['moeda', 'moedas', 'tesouro', 'colecion'])) {
    for (let i = 0; i < 8; i++) objects.push(obj('sphere', `Moeda do mapa ${i + 1}`, -10 + i * 2.8, i % 2 ? 4 : -4, { sx: 0.45, sy: 0.45, sz: 0.45, color: '#facc15', material: 'metal' }));
    summary.push('8 moedas colecionáveis');
  }
  if (has(t, ['muro', 'parede', 'labirinto', 'fortaleza', 'castelo'])) {
    for (let i = 0; i < 6; i++) objects.push(obj('cube', `Muro do mapa ${i + 1}`, -10 + i * 4, -12, { sx: 3.6, sy: 2.4, sz: 0.7, color: '#78716c' }));
    for (let i = 0; i < 3; i++) objects.push(obj('cube', `Torre do mapa ${i + 1}`, -10 + i * 10, -12, { sx: 2, sy: 5, sz: 2, color: '#57534e' }));
    summary.push('muros/torres sólidos (NPC contorna por navmesh)');
  }
  if (has(t, ['ponte'])) {
    objects.push(obj('plane', 'Ponte do mapa', 0, 0, { sx: 14, sy: 0.35, sz: 3, color: '#92400e', material: 'wood' }));
    summary.push('ponte central');
  }
  const open = has(t, ['mundo aberto', 'open world', 'aberto', 'infinito', 'sem fim']);
  const closed = has(t, ['mundo fechado', 'fechado', 'arena', 'limitado']);
  const worldPatch: Partial<World3DConfig> = {
    environment,
    mode: open && !closed ? 'endless' : 'finite', // v266 fechado/negado vence volcano: has(t, ['vulcao', 'lava']), mapName: 'Mapa por prompt', mapDescription: text.slice(0, 180),
    waterLevel: has(t, ['rio', 'lago', 'mar', 'oceano', 'praia', 'ilha']) ? 0.1 : environment === 'desert' ? -0.8 : -0.45,
    height: has(t, ['montanha', 'serra', 'colina', 'vulcao']) ? 5.5 : has(t, ['plano', 'planicie']) ? 0.8 : 2.4, treeDensity: environment === 'forest' ? 0.85 : 0.4,
    size: closed ? 48 : open ? 96 : 72, // v266
  };
  summary.push(closed ? 'mundo fechado/arena' : open ? 'mundo aberto/endless' : 'mundo explorável'); // v266
  return {
    title: `Mapa: ${text.replace(/\s+/g, ' ').trim().slice(0, 64)}`,
    environment, worldPatch, objects, summary, source: 'prompt',
  };
}

export type BlueprintCell = 'wall' | 'water' | 'tree' | 'road' | 'house' | 'open' | 'coin';
/** Classifica uma célula RGB da foto/planta (puro e testável). */
export function classifyBlueprintCell(r: number, g: number, b: number): BlueprintCell {
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (b > 130 && b > r + 35 && b > g + 15) return 'water';
  if (g > 105 && g > r + 25 && g > b + 15) return 'tree';
  if (r > 190 && g > 140 && b < 110) return 'coin';
  if (r > 150 && g < 105 && b < 105) return 'house';
  if (lum < 0.22) return 'wall';
  if (lum > 0.72 && Math.abs(r - g) < 28 && Math.abs(g - b) < 28) return 'road';
  if (lum < 0.45 && Math.abs(r - g) < 35) return 'wall';
  return 'open';
}
/** Converte grelha classificada (linhas) em objetos jogáveis espaçados. */
export function planMapFromCells(cells: BlueprintCell[][], source: 'photo' | 'blueprint' = 'blueprint'): MapBlueprintPlan {
  const rows = cells.length, cols = Math.max(1, ...cells.map((r) => r.length));
  const span = 34;
  const stepX = span / Math.max(1, cols - 1), stepZ = span / Math.max(1, rows - 1);
  const objects: Object3D[] = [];
  const counts: Record<string, number> = {};
  // Agrupa células vizinhas do mesmo tipo em blocos maiores (menos objetos,
  // paredes contínuas) com varrimento guloso por linha.
  const used = cells.map((r) => r.map(() => false));
  for (let z = 0; z < rows; z++) for (let x = 0; x < cols; x++) {
    if (used[z][x]) continue;
    const type = cells[z][x];
    if (type === 'open') { used[z][x] = true; continue; }
    let run = 1;
    while (x + run < cols && !used[z][x + run] && cells[z][x + run] === type && run < 6) run++;
    for (let i = 0; i < run; i++) used[z][x + i] = true;
    const wx = -span / 2 + (x + (run - 1) / 2) * stepX;
    const wz = -span / 2 + z * stepZ;
    counts[type] = (counts[type] || 0) + run;
    if (type === 'wall') objects.push(obj('cube', 'Parede da planta', wx, wz, { sx: Math.max(1.4, run * stepX * 0.92), sy: 2.6, sz: Math.max(1.2, stepZ * 0.9), color: '#78716c' }));
    else if (type === 'house') objects.push(obj('house', 'Casa da planta', wx, wz, { color: '#f59e0b' }));
    else if (type === 'tree') objects.push(obj('cone', 'Árvore da planta', wx, wz, { sx: 1.5, sy: 3.4, sz: 1.5, color: '#16a34a' }));
    else if (type === 'road') objects.push(obj('plane', 'Estrada da planta', wx, wz, { sx: Math.max(1.6, run * stepX), sy: 0.08, sz: Math.max(1.4, stepZ), color: '#334155' }));
    else if (type === 'water') objects.push(obj('plane', 'Água da planta', wx, wz, { sx: Math.max(1.8, run * stepX), sy: 0.12, sz: Math.max(1.6, stepZ), color: '#0284c7', material: 'ice' }));
    else if (type === 'coin') objects.push(obj('sphere', 'Moeda da planta', wx, wz, { sx: 0.45, sy: 0.45, sz: 0.45, color: '#facc15', material: 'metal' }));
    if (objects.length >= 180) break;
  }
  const summary = Object.entries(counts).map(([k, v]) => `${k}: ${v} célula(s)`);
  return {
    title: source === 'photo' ? 'Mapa interpretado da foto' : 'Mapa interpretado da planta',
    environment: (counts.water || 0) > 12 ? 'island' : (counts.tree || 0) > 12 ? 'forest' : (counts.road || 0) > 12 ? 'city'  : 'plains',
    worldPatch: { environment: (counts.water || 0) > 12 ? 'island' : (counts.tree || 0) > 12 ? 'forest' : (counts.road || 0) > 12 ? 'city'  : 'plains', size: 72, waterLevel: (counts.water || 0) > 4 ? 0.05 : -0.45, mode: 'finite' },
    objects, summary, source,
  };
}
/** Amostra a imagem anexada (data URL) numa grelha 24×18 no browser. */
export async function planMapFromImageDataUrl(dataUrl: string, blueprint = false): Promise<MapBlueprintPlan> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = dataUrl;
  });
  const cols = 24, rows = 18;
  const canvas = document.createElement('canvas'); canvas.width = cols; canvas.height = rows;
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('canvas indisponível');
  ctx.drawImage(img, 0, 0, cols, rows);
  const data = ctx.getImageData(0, 0, cols, rows).data;
  const cells: BlueprintCell[][] = [];
  for (let z = 0; z < rows; z++) {
    const row: BlueprintCell[] = [];
    for (let x = 0; x < cols; x++) {
      const i = (z * cols + x) * 4;
      row.push(classifyBlueprintCell(data[i], data[i + 1], data[i + 2]));
    }
    cells.push(row);
  }
  return planMapFromCells(cells, blueprint ? 'blueprint' : 'photo');
}
export function validateMapBlueprint(): { ok: boolean; detail: string } {
  const prompt = planMapFromPrompt('cria um mapa de aldeia na floresta com rio, casas, escadas, moedas e mundo aberto');
  const cells: BlueprintCell[][] = [
    ['wall','wall','wall','open','tree'],
    ['wall','open','coin','open','tree'],
    ['road','road','water','water','house'],
  ];
  const fromCells = planMapFromCells(cells);
  const ok = prompt.environment === 'forest' && prompt.worldPatch.mode === 'endless'
    && prompt.objects.some((o) => o.kind === 'house') && prompt.objects.some((o) => o.kind === 'stairs')
    && fromCells.objects.some((o) => o.kind === 'cube') && fromCells.objects.some((o) => o.kind === 'house')
    && classifyBlueprintCell(20, 90, 220) === 'water' && classifyBlueprintCell(20, 160, 40) === 'tree'
    && isMapBlueprintRequest('faz um mapa desta planta')
    && !isMapBlueprintRequest('cria um mapa fechado tipo Subway com túneis')
    && planMapFromPrompt('cria um mapa sem casas nem moedas, mundo fechado, não aberto').objects.length === 0
    && planMapFromPrompt('cria um mapa sem casas nem moedas, mundo fechado, não aberto').worldPatch.size === 48; // v266
  return { ok, detail: `prompt=${prompt.objects.length} objetos/${prompt.summary.join(',')} planta=${fromCells.objects.length} objetos` };
}
export const MAP_BLUEPRINT_KNOWLEDGE = 'MAPA PROMPT/FOTO/PLANTA v238 (memoria-semantica-recast-mapa-projeto-partilha-v238): «cria mapa de aldeia na floresta com rio/casas/escadas/moedas, mundo aberto» ou foto/planta anexada + «faz mapa desta planta» gera layout jogavel editavel (paredes/agua/arvores/estradas/casas/moedas) preservando jogador/NPC/missoes; interpretacao jogavel, nao reconstrucao arquitetonica exata.';
