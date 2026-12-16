// mundo-grande-terreno-ambientes-v194: sandbox voxel maior, leve no telemóvel.
// Terreno procedural determinístico por seed (sem descarregar assets):
// chunks visuais, biomas, água, árvores e rochas. Não copia Minecraft/Godot;
// usa mecânicas genéricas de mundo aberto em escala jogável no browser.
import { normText } from './chatGalleryTasks';
import type { Polygon3D } from './studio3d';

export const terrain3dVersion = 'comandos-ecra-troca-arma-personagem-chuva-v223 agua-fisica-lava-vulcao-gelo-poeiras-v222 biomas-zonas-sem-chip-v221 botoes-novo-mapa-glb-visivel-v211 mundo-grande-terreno-ambientes-v194 mundo-infinito-loop-mapa-ia-viewport-v195 graficos-3d-limpos-fullscreen-bola-v196 fisicas-terreno-camara-sprites-3ias-v200';

export type WorldEnvironment = 'plains' | 'forest' | 'mountains' | 'desert' | 'snow' | 'island' | 'city' | 'canyon' | 'arena'; // v293 arena FPS fechada (chão plano, sem árvores/água)

export interface World3DConfig {
  enabled: boolean;
  environment: WorldEnvironment;
  size: number;       // lado do mundo em unidades/blocos (16..96)
  height: number;     // amplitude das colinas/montanhas (0..8)
  treeDensity: number;// 0..1
  waterLevel: number; // -1..1 (relativo)
  seed: number;
  // mundo-infinito-loop-mapa-ia-viewport-v195
  mode: 'finite' | 'endless'; // endless: loop que recicla segmentos (parece infinito)
  loopLength: number;   // comprimento do segmento que repete (16..96)
  lanes: number;        // faixas do runner (1..5)
  autoRunSpeed: number; // velocidade automática no endless
  obstacleDensity: number; // 0..1
  mapName: string;      // nome do mapa gerado por descrição
  mapDescription: string;
  biomes: WorldEnvironment[]; // v221 zonas de biomas no mesmo jogo (vazio = só environment)
  volcano: boolean; // v222 vulcão com lava/fogo (ilha/montanhas por omissão)
  ambientFx: 'auto' | 'heat' | 'cold' | 'embers' | 'pollen' | 'off'; // v222 poeiras
  weather: 'auto' | 'rain' | 'clear'; // v223 chuva
  timeOfDay: 'day' | 'night' | 'sunset'; // v251 noite pedida no prompt
}

export const DEFAULT_WORLD3D: World3DConfig = {
  enabled: true, environment: 'plains', size: 48, height: 2.2,
  treeDensity: 0.45, waterLevel: -0.55, seed: 19415, mode: 'finite', loopLength: 48, lanes: 3, autoRunSpeed: 6, obstacleDensity: 0.55, mapName: '', mapDescription: '', biomes: [], volcano: false, ambientFx: 'off', weather: 'auto', timeOfDay: 'day',
};

export const WORLD_ENVIRONMENTS: Array<{ id: WorldEnvironment; label: string; icon: string; hint: string }> = [
  { id: 'plains', label: 'Planície voxel', icon: '🌿', hint: 'relva, colinas suaves e lago' },
  { id: 'forest', label: 'Floresta', icon: '🌲', hint: 'muitas árvores e clareiras' },
  { id: 'mountains', label: 'Montanhas', icon: '⛰️', hint: 'picos, pedra e neve no topo' },
  { id: 'desert', label: 'Deserto', icon: '🏜️', hint: 'dunas, cactos e oásis' },
  { id: 'snow', label: 'Neve', icon: '❄️', hint: 'planície gelada e pinheiros' },
  { id: 'island', label: 'Ilha', icon: '🏝️', hint: 'praia, água à volta e palmeiras' },
  { id: 'city', label: 'Cidade voxel', icon: '🏙️', hint: 'ruas e prédios em blocos' },
  { id: 'canyon', label: 'Cânion', icon: '🧱', hint: 'falésias e rio no fundo' },
  { id: 'arena', label: 'Arena FPS', icon: '🎯', hint: 'chão plano de betão fechado, sem árvores nem água' }, // v293
];

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const finite = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

export function normalizeWorld3D(world?: Partial<World3DConfig> | null): World3DConfig {
  const env = WORLD_ENVIRONMENTS.some((e) => e.id === world?.environment)
    ? world!.environment as WorldEnvironment : DEFAULT_WORLD3D.environment;
  return {
    enabled: world?.enabled !== false,
    environment: env,
    size: Math.round(clamp(finite(world?.size, DEFAULT_WORLD3D.size), 16, 96)),
    height: clamp(finite(world?.height, DEFAULT_WORLD3D.height), 0, 8),
    treeDensity: clamp(finite(world?.treeDensity, DEFAULT_WORLD3D.treeDensity), 0, 1),
    waterLevel: clamp(finite(world?.waterLevel, DEFAULT_WORLD3D.waterLevel), -1, 1),
    seed: Math.round(Math.abs(finite(world?.seed, DEFAULT_WORLD3D.seed))) % 100000000,
    mode: world?.mode === 'endless' ? 'endless' : 'finite',
    loopLength: Math.round(clamp(finite(world?.loopLength, DEFAULT_WORLD3D.loopLength), 16, 96)),
    lanes: Math.round(clamp(finite(world?.lanes, DEFAULT_WORLD3D.lanes), 1, 5)),
    autoRunSpeed: clamp(finite(world?.autoRunSpeed, DEFAULT_WORLD3D.autoRunSpeed), 2, 16),
    obstacleDensity: clamp(finite(world?.obstacleDensity, DEFAULT_WORLD3D.obstacleDensity), 0, 1),
    mapName: typeof world?.mapName === 'string' ? world.mapName.slice(0, 60) : '',
    mapDescription: typeof world?.mapDescription === 'string' ? world.mapDescription.slice(0, 240) : '',
    biomes: Array.isArray(world?.biomes)
      ? [...new Set(world!.biomes.filter((b) => WORLD_ENVIRONMENTS.some((e) => e.id === b)))].slice(0, 4) as WorldEnvironment[]
      : [],
    volcano: typeof world?.volcano === 'boolean' ? world.volcano : (env === 'island' || env === 'mountains'),
    ambientFx: ['auto', 'heat', 'cold', 'embers', 'pollen', 'off'].includes(world?.ambientFx as string)
      ? world!.ambientFx as World3DConfig['ambientFx'] : 'off', // v299 defeito sem poeiras
    weather: ['auto', 'rain', 'clear'].includes(world?.weather as string)
      ? world!.weather as World3DConfig['weather'] : 'auto', // v223
    timeOfDay: ['day', 'night', 'sunset'].includes(world?.timeOfDay as string)
      ? world!.timeOfDay as World3DConfig['timeOfDay'] : 'day', // v251
  };
}

export const worldHalf = (world?: Partial<World3DConfig> | null) => normalizeWorld3D(world).size / 2;
export const worldLabel = (world?: Partial<World3DConfig> | null) => {
  const w = normalizeWorld3D(world);
  const env = WORLD_ENVIRONMENTS.find((e) => e.id === w.environment)!;
  if (w.biomes.length > 1) {
    const names = w.biomes.map((b) => { const e = WORLD_ENVIRONMENTS.find((x) => x.id === b)!; return `${e.icon} ${e.label}`; }).join(' + ');
    return `🗺️ Biomas: ${names} · ${w.size}×${w.size} blocos${w.mapName ? ` · mapa “${w.mapName}”` : ''}`;
  }
  const tod = w.timeOfDay === 'night' ? ' · 🌙 noite' : w.timeOfDay === 'sunset' ? ' · 🌇 pôr do sol' : '';
  return w.mode === 'endless'
    ? `♾️ Mundo infinito em loop · ${env.icon} ${env.label}${tod} · segmento ${w.loopLength} · ${w.lanes} faixas${w.mapName ? ` · mapa “${w.mapName}”` : ''}`
    : `${env.icon} ${env.label}${tod} · ${w.size}×${w.size} blocos${w.mapName ? ` · mapa “${w.mapName}”` : ''}`;
};

/** v221 biomas-zonas: qual bioma manda neste ponto do mapa. Zonas lado a
 * lado (2 = metades, 3-4 = quadrantes/faixas) com fronteira ondulada por
 * ruído da seed — floresta/deserto/neve/cidade no MESMO jogo, como pediu o
 * Joao (nunca sempre o mesmo ambiente verde). Spawn fica no 1.º bioma. */
export function biomeAt(worldInput: Partial<World3DConfig> | null | undefined, x: number, z: number): WorldEnvironment {
  const w = normalizeWorld3D(worldInput);
  if (w.biomes.length < 2) return w.environment;
  const half = w.size / 2;
  const wobble = (fbm(w.seed + 777, x * 0.045 + 9, z * 0.045 + 9) - 0.5) * half * 0.55;
  if (w.biomes.length === 2) return (x + wobble) < 0 ? w.biomes[0] : w.biomes[1];
  if (w.biomes.length === 3) {
    const t = (x + wobble) / half; // -1..1 em três faixas
    return t < -0.33 ? w.biomes[0] : t < 0.33 ? w.biomes[1] : w.biomes[2];
  }
  const east = (x + wobble) >= 0, south = (z - wobble * 0.6) >= 0;
  return w.biomes[(south ? 2 : 0) + (east ? 1 : 0)];
}
export const biomeLabelAt = (world: Partial<World3DConfig> | null | undefined, x: number, z: number) => {
  const id = biomeAt(world, x, z);
  const e = WORLD_ENVIRONMENTS.find((v) => v.id === id)!;
  return `${e.icon} ${e.label}`;
};

/** Coordenada dentro do loop: ao passar do fim volta ao início (mundo infinito). */
export function wrapLoop(value: number, length: number): number {
  const len = Math.max(1, length);
  return ((value % len) + len) % len;
}
export interface EndlessObstacle { id: string; distance: number; lane: number; kind: 'barrier' | 'jump' | 'duck' | 'coin' | 'train' | 'powerup' | 'ramp'; y?: number } // v250 comboio; v300 power-ups; v318 rampa para o teto + arco de moedas (y)
/** Obstáculos/moedas determinísticos por segmento — reciclados, nunca acabam.
 * v318 padrões justos por banda de dificuldade: abertura espaçada, depois
 * duas faixas bloqueadas no máximo (sempre uma livre), comboio com rampa
 * antes em algumas linhas, moedas em linha/arco a indicar o caminho. */
export function endlessObstacles(worldInput: Partial<World3DConfig> | null | undefined, fromDistance: number, ahead = 72): EndlessObstacle[] {
  const w = normalizeWorld3D(worldInput);
  const out: EndlessObstacle[] = [];
  const rowGap = 7;
  const from = Number.isFinite(fromDistance) ? Math.max(0, fromDistance) : 0;
  const firstRow = Math.max(1, Math.floor(from / rowGap));
  const halfLane = Math.floor(w.lanes / 2);
  for (let row = firstRow; row * rowGap < from + Math.min(200, Math.max(0, ahead)); row++) {
    const dist = row * rowGap;
    const band = dist < 250 ? 0 : dist < 800 ? 1 : 2; // v318 dificuldade sobe com a distância
    const roll = hash2(w.seed + 4242, row, 7);
    if (roll > 0.25 + w.obstacleDensity * 0.7 + band * 0.08) continue;
    const lane = Math.floor(hash2(w.seed + 99, row, 3) * w.lanes) - halfLane;
    const kindRoll = hash2(w.seed + 7, row, 11);
    const kind: EndlessObstacle['kind'] = row % 5 === 3 ? 'train' : kindRoll < 0.3 ? 'coin' : kindRoll < 0.58 ? 'jump' : kindRoll < 0.82 ? 'barrier' : 'duck'; // v250 comboio regular, sempre com faixas livres
    out.push({ id: `endless-${row}`, distance: dist, lane, kind });
    // v318 rampa antes de alguns comboios: sobe para o teto em vez de bater
    if (kind === 'train' && hash2(w.seed + 77, row, 17) < 0.55)
      out.push({ id: `endless-ramp-${row}`, distance: dist - 4.2, lane, kind: 'ramp' });
    // v318 banda média/densa: segundo obstáculo noutra faixa, nunca as 3
    if (band >= 1 && kind !== 'coin' && w.lanes >= 3 && hash2(w.seed + 88, row, 19) < 0.3 + band * 0.15) {
      const lane2 = lane >= halfLane ? lane - 1 : lane + 1;
      const k2: EndlessObstacle['kind'] = hash2(w.seed + 89, row, 23) < 0.5 ? 'jump' : 'duck';
      out.push({ id: `endless-${row}-x`, distance: dist, lane: lane2, kind: k2 });
    }
    // v300 power-up do género a cada ~6 linhas, numa faixa livre
    if (row % 6 === 4) out.push({ id: `endless-power-${row}`, distance: dist + 3.5, lane: Math.floor(hash2(w.seed + 31, row, 13) * w.lanes) - halfLane, kind: 'powerup' });
    if (w.lanes >= 3 && hash2(w.seed + 55, row, 5) < w.obstacleDensity * 0.45) {
      const lane2 = lane >= halfLane ? lane - 1 : lane + 1;
      // v318 arco de moedas sobre a barreira baixa / linha na faixa livre
      const arc = kind === 'jump';
      for (let i = 0; i < 3; i++)
        out.push({ id: `endless-${row}-c${i}`, distance: dist + (arc ? -2.2 + i * 2.2 : i * 2.2), lane: arc ? lane : lane2, kind: 'coin', y: arc ? [0.4, 1.1, 0.4][i] : 0 });
    }
  }
  return out;
}
function hash2(seed: number, x: number, z: number): number {
  let h = seed ^ Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function valueNoise(seed: number, x: number, z: number): number {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const a = hash2(seed, xi, zi), b = hash2(seed, xi + 1, zi);
  const c = hash2(seed, xi, zi + 1), d = hash2(seed, xi + 1, zi + 1);
  return a + (b - a) * smooth(xf) + (c - a) * smooth(zf) + (a - b - c + d) * smooth(xf) * smooth(zf);
}
function fbm(seed: number, x: number, z: number): number {
  return valueNoise(seed, x, z) * 0.58 + valueNoise(seed + 101, x * 2.1, z * 2.1) * 0.28
    + valueNoise(seed + 202, x * 4.3, z * 4.3) * 0.14;
}

/** Altura Y do terreno num ponto. Spawn central plano para o jogador nascer bem. */
const heightCache = new Map<string, number>();
export function terrainHeightAt(worldInput: Partial<World3DConfig> | null | undefined, x: number, z: number): number {
  const w = normalizeWorld3D(worldInput);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return -1.05;
  // v207 cache: terreno/preview pedem a mesma célula muitas vezes por frame.
  const cacheKey = `${w.seed}|${w.environment}|${w.biomes.join(',')}|${w.size}|${w.height}|${w.mode}|${w.loopLength}|${w.lanes}|${w.enabled}|${Math.round(x * 20)},${Math.round(z * 20)}`;
  const hit = heightCache.get(cacheKey);
  if (hit !== undefined) return hit;
  const result = terrainHeightRaw(w, x, z);
  if (heightCache.size > 20000) heightCache.clear();
  heightCache.set(cacheKey, result);
  return result;
}
function terrainHeightRaw(w: World3DConfig, x: number, z: number): number {
  if (!w.enabled) return -1.05;
  const half = w.size / 2;
  // Endless: a altura repete a cada loopLength — a costura do loop é invisível.
  if (w.mode === 'endless') z = wrapLoop(z + w.loopLength / 2, w.loopLength) - w.loopLength / 2;
  const nx = clamp(x / half, -1, 1), nz = clamp(z / half, -1, 1);
  const edge = Math.max(Math.abs(nx), Math.abs(nz));
  let n = fbm(w.seed, x * 0.09 + 20, z * 0.09 + 20) - 0.5; // -0.5..0.5
  let amp = w.height;
  const envHere = biomeAt(w, x, z); // v221 altura segue o bioma da zona
  if (envHere === 'mountains') { n = Math.pow(Math.max(0, n + 0.28), 1.7) * 2.4 - 0.25; amp *= 1.65; }
  if (envHere === 'desert') n = Math.sin(x * 0.22 + fbm(w.seed, x * 0.05, z * 0.05) * 5) * 0.28 + n * 0.55;
  if (envHere === 'city') n *= 0.12;
  if (envHere === 'arena') return -1.05; // v293 arena: chão plano de betão, sem colinas/água (o mapa é a arena, não o terreno genérico)
  if (envHere === 'snow') n *= 0.65;
  if (envHere === 'canyon') n = Math.abs(n) * 2.2 - Math.max(0, 0.55 - Math.abs(nx)) * 1.1;
  let y = -1.05 + n * amp;
  if (w.environment === 'island') y -= Math.pow(edge, 3.2) * (2.2 + w.height * 0.45);
  if (envHere === 'mountains' || envHere === 'canyon') y += Math.pow(edge, 3) * 0.8;
  // v211: spawn SEMPRE acima da água. Com waterLevel alto a plataforma
  // antiga (-1.05) ficava debaixo da folha de água e o jogador/GLB
  // desaparecia no ambiente (prints v209: só água azul).
  const spawnY = Math.max(-1.05, -1.02 + w.waterLevel * 0.55 + 0.24);
  if (w.mode === 'endless') {
    const track = clamp((Math.abs(x) - w.lanes * 0.85) / 3.5, 0, 1);
    return spawnY + (y - spawnY) * (track * track * (3 - 2 * track));
  }
  const spawn = clamp((Math.hypot(x, z) - 3.2) / 4.5, 0, 1);
  return spawnY + (y - spawnY) * (spawn * spawn * (3 - 2 * spawn));
}

/** fisicas-terreno-camara-sprites-3ias-v200: altura física = topo visual
 * quantizado da célula, para os pés assentarem exatamente no bloco desenhado. */
export const terrainStep = (w: World3DConfig) => clamp(w.size / 32, 1.1, 1.6);

export function terrainGroundHeightAt(worldInput: Partial<World3DConfig> | null | undefined, x: number, z: number): number {
  const w = normalizeWorld3D(worldInput);
  if (!w.enabled) return -1.05;
  const step = terrainStep(w), half = w.size / 2;
  const cx = (Math.floor(x / step) + 0.5) * step;
  const cz = (Math.floor(z / step) + 0.5) * step;
  return Math.round(terrainHeightAt(w, cx, cz) / 0.42) * 0.42;
}

export const waterY = (world?: Partial<World3DConfig> | null) => -1.02 + normalizeWorld3D(world).waterLevel * 0.55;

/** v227 soco-fisica-sem-atravessar-vida-hud-opcional-v227: posicoes da
 * decoracao (arvores/cactos/palmeiras/predios) como FONTE UNICA — o
 * ThreeViewport desenha exatamente estes pontos e a fisica cria colisores
 * nos mesmos sitios, por isso ninguem atravessa uma arvore/predio que ve.
 * Deterministico por seed; count = qualidade (70/150/260). */
export interface DecorSpot { x: number; y: number; z: number; s: number; r: number; h: number; env: WorldEnvironment; kind: 'city' | 'cactus' | 'palm' | 'tree' }
export function decorSpots(worldInput: Partial<World3DConfig> | null | undefined, count = 150): DecorSpot[] {
  const w = normalizeWorld3D(worldInput);
  if (!w.enabled || w.environment === 'arena') return []; // v293 arena fechada: zero árvores/prédios/rochas de decoração
  const view = Math.min(w.size, 52);
  const spots: DecorSpot[] = [];
  for (let i = 0; i < count * 3 && spots.length < count; i++) {
    const x = (hash2(w.seed + 31, i, 3) - 0.5) * (view - 3), z = (hash2(w.seed + 37, i, 5) - 0.5) * (view - 3);
    if (Math.hypot(x, z) < (w.environment === 'city' ? 6.4 : 4.6)) continue;
    // blueprint-manda-cena-v253: no metro endless as 3 vias ficam livres;
    // predios/decoracao so fora do corredor (|x|>5.2), nunca sobre carris.
    if (w.mode === 'endless' && Math.abs(x) < 5.2) continue;
    if (w.environment === 'city' && Math.abs(x) < 4.4 && z < 6 && z > -30) continue;
    const y = terrainHeightAt(w, x, z);
    if (y < waterY(w) + 0.06 || hash2(w.seed + 91, i, 9) > 0.25 + w.treeDensity * 0.75) continue;
    const env = biomeAt(w, x, z);
    const kind = env === 'city' ? 'city' : (env === 'desert' || env === 'canyon') ? 'cactus' : env === 'island' ? 'palm' : 'tree';
    spots.push({ x, y, z, s: 0.8 + hash2(w.seed, i, 6) * 0.85, r: hash2(w.seed, i, 8) * Math.PI * 2, h: 1.8 + hash2(w.seed, Math.round(x * 10), Math.round(z * 10)) * 4.6, env, kind });
  }
  return spots;
}

const PALETTES: Record<WorldEnvironment, { low: string; mid: string; high: string; side: string; tree: string; trunk: string }> = {
  plains: { low: '#65a30d', mid: '#22c55e', high: '#84cc16', side: '#8b5a2b', tree: '#15803d', trunk: '#7c4a21' },
  forest: { low: '#166534', mid: '#16a34a', high: '#4ade80', side: '#6b4423', tree: '#14532d', trunk: '#5b3a1e' },
  mountains: { low: '#4d7c0f', mid: '#78716c', high: '#f8fafc', side: '#57534e', tree: '#166534', trunk: '#5b3a1e' },
  desert: { low: '#f59e0b', mid: '#fbbf24', high: '#fde68a', side: '#d97706', tree: '#16a34a', trunk: '#65a30d' },
  snow: { low: '#dbeafe', mid: '#f8fafc', high: '#ffffff', side: '#93c5fd', tree: '#166534', trunk: '#5b3a1e' },
  island: { low: '#fde68a', mid: '#22c55e', high: '#16a34a', side: '#d6a84b', tree: '#059669', trunk: '#92400e' },
  city: { low: '#475569', mid: '#64748b', high: '#94a3b8', side: '#334155', tree: '#22c55e', trunk: '#7c4a21' },
  canyon: { low: '#b45309', mid: '#d97706', high: '#f59e0b', side: '#92400e', tree: '#65a30d', trunk: '#7c4a21' },
  arena: { low: '#475569', mid: '#64748b', high: '#94a3b8', side: '#334155', tree: '#64748b', trunk: '#475569' }, // v293 betão
};

type ProjectFn = (v: [number, number, number]) => [number, number, number];

/**
 * Polígonos do terreno. Resolução adaptativa (máx. 28×28 células) para o
 * Android aguentar; o mundo lógico pode ter 96×96 e o jogador anda nele todo.
 */
export function terrainPolygons(worldInput: Partial<World3DConfig> | null | undefined, project: ProjectFn, focus: { x?: number; z?: number } = {}): Polygon3D[] {
  const w = normalizeWorld3D(worldInput);
  if (!w.enabled) return [];
  const palette = PALETTES[w.environment];
  const half = w.size / 2, step = terrainStep(w), cells = 22;
  // v200: janela viva à volta do jogador (câmara perto, sem corte lateral
  // flutuante); o mundo lógico continua até 96x96/infinito. Origem presa à
  // grelha para o terreno não "nadar" quando a câmara segue.
  const snap = (v: number) => Math.floor((v - step * cells / 2) / step) * step;
  const originX = clamp(snap(focus.x || 0), -half, Math.max(-half, half - step * cells));
  const originZ = w.mode === 'endless' ? snap(focus.z || 0) : clamp(snap(focus.z || 0), -half, Math.max(-half, half - step * cells));
  const polys: Polygon3D[] = [];
  const push = (pts3: Array<[number, number, number]>, fill: string, opacity = 1, material: Polygon3D['material'] = 'grass', depthBias = 0, seedHint = 0) => {
    const projected = pts3.map(project);
    polys.push({
      points: projected.map((q) => [q[0], q[1]] as [number, number]), fill,
      depth: projected.reduce((s, q) => s + q[2], 0) / projected.length + depthBias,
      objectId: '__terrain__', cx: projected.reduce((s, q) => s + q[0], 0) / projected.length,
      cy: projected.reduce((s, q) => s + q[1], 0) / projected.length, size: 0,
      material, textureScale: 1.6, textureStrength: 0.3, opacity, seed: seedHint || w.seed,
    });
  };

  for (let iz = 0; iz < cells; iz++) {
    for (let ix = 0; ix < cells; ix++) {
      const x0 = originX + ix * step, z0 = originZ + iz * step, x1 = x0 + step, z1 = z0 + step;
      const cx = x0 + step / 2, cz = z0 + step / 2;
      // Altura voxel: quantizada em degraus de bloco (aspeto Minecraft).
      const cellEnv = biomeAt(w, cx, cz); // v221 cor/decoração da zona
      const palette = PALETTES[cellEnv];
      const raw = terrainHeightAt(w, cx, cz);
      const y = Math.round(raw / 0.5) * 0.5; // v333 degrau de bloco
      const hNorm = clamp((y + 1.6) / 3.4, 0, 1);
      let fill = hNorm < 0.38 ? palette.low : hNorm < 0.72 ? palette.mid : palette.high;
      if (cellEnv === 'city' && (ix % 6 === 0 || iz % 6 === 0)) fill = '#1f2937'; // ruas
      if (hash2(w.seed + 77, ix, iz) > 0.93) fill = palette.high;
      // graficos-3d-limpos-fullscreen-bola-v196: topo ligeiramente maior
      // (fecha costuras entre células) + os 4 lados onde há desnível, para
      // nunca se ver buracos/falhas no terreno seja qual for o ângulo.
      const ov = step * 0.035, cellSeed = w.seed + ix * 131 + iz * 197;
      push([[x0 - ov, y, z0 - ov], [x1 + ov, y, z0 - ov], [x1 + ov, y, z1 + ov], [x0 - ov, y, z1 + ov]], fill, 1,
        cellEnv === 'desert' || cellEnv === 'island' || cellEnv === 'snow' || cellEnv === 'arena' ? 'smooth' : 'grass', 0, cellSeed); // v293 arena betão
      const qy = (x: number, z: number) => Math.round(terrainHeightAt(w, x, z) / 0.5) * 0.5; // v333
      const yFront = qy(cx, z1 + step / 2), yBack = qy(cx, z0 - step / 2);
      const yRight = qy(x1 + step / 2, cz), yLeft = qy(x0 - step / 2, cz);
      if (y - yFront > 0.2) push([[x0, y, z1], [x1, y, z1], [x1, yFront, z1], [x0, yFront, z1]], palette.side, 1, cellEnv === 'arena' || cellEnv === 'city' ? 'stone' : 'dirt', -0.02, cellSeed + 1);
      if (y - yBack > 0.2) push([[x1, y, z0], [x0, y, z0], [x0, yBack, z0], [x1, yBack, z0]], palette.side, 1, cellEnv === 'arena' || cellEnv === 'city' ? 'stone' : 'dirt', 0.02, cellSeed + 2);
      if (y - yRight > 0.2) push([[x1, y, z0], [x1, y, z1], [x1, yRight, z1], [x1, yRight, z0]], palette.side, 1, cellEnv === 'arena' || cellEnv === 'city' ? 'stone' : 'dirt', -0.01, cellSeed + 3);
      if (y - yLeft > 0.2) push([[x0, y, z1], [x0, y, z0], [x0, yLeft, z0], [x0, yLeft, z1]], palette.side, 1, cellEnv === 'arena' || cellEnv === 'city' ? 'stone' : 'dirt', 0.01, cellSeed + 4);

      // Água onde o terreno desce abaixo do nível (nunca na arena FPS).
      if (cellEnv !== 'arena' && y < waterY(w) - 0.05) { // v293
        push([[x0, waterY(w), z0], [x1, waterY(w), z0], [x1, waterY(w), z1], [x0, waterY(w), z1]], 'rgba(14,165,233,0.72)', 0.72, 'smooth');
        continue;
      }
      // Decorações determinísticas: árvores/cactos/prédios/rochas.
      const roll = hash2(w.seed + 991, ix * 3, iz * 3);
      const farFromSpawn = w.mode === 'endless' ? Math.abs(cx) > w.lanes * 0.95 + 0.7 : Math.hypot(cx, cz) > 4.2;
      if (!farFromSpawn || cellEnv === 'arena') continue; // v293 arena sem flores/árvores/rochas
      // v200 vida no terreno: flores, tufos e arbustos determinísticos.
      const life = hash2(w.seed + 31337, ix * 7, iz * 11);
      if ((cellEnv === 'plains' || cellEnv === 'forest' || cellEnv === 'island') && life > 0.72) {
        const fx = cx + (hash2(w.seed + 41, ix, iz) - 0.5) * step * 0.7;
        const fz = cz + (hash2(w.seed + 43, ix, iz) - 0.5) * step * 0.7;
        const flower = ['#f472b6', '#facc15', '#ffffff', '#a78bfa'][Math.floor(life * 40) % 4];
        push([[fx - 0.05, y, fz], [fx + 0.05, y, fz], [fx, y + 0.34, fz]], '#15803d', 1, 'grass');
        push([[fx - 0.13, y + 0.34, fz], [fx + 0.13, y + 0.34, fz], [fx, y + 0.52, fz]], flower, 1, 'smooth');
      } else if (life > 0.58 && cellEnv !== 'city') {
        const gx = cx + (hash2(w.seed + 47, ix, iz) - 0.5) * step * 0.6;
        push([[gx - 0.16, y, cz], [gx - 0.02, y, cz], [gx - 0.1, y + 0.42, cz]], palette.tree, 1, 'grass');
        push([[gx + 0.02, y, cz], [gx + 0.18, y, cz], [gx + 0.12, y + 0.36, cz]], palette.tree, 1, 'grass');
      }
      if (cellEnv === 'city') {
        if (roll < 0.34 && ix % 6 !== 0 && iz % 6 !== 0) {
          const bh = 1.2 + hash2(w.seed, ix, iz) * 3.4, bw = step * 0.72;
          const colors = ['#38bdf8', '#f59e0b', '#a78bfa', '#34d399', '#f472b6'];
          const c = colors[Math.floor(hash2(w.seed + 5, ix, iz) * colors.length)];
          push([[cx - bw / 2, y, cz + bw / 2], [cx + bw / 2, y, cz + bw / 2], [cx + bw / 2, y + bh, cz + bw / 2], [cx - bw / 2, y + bh, cz + bw / 2]], c, 1, 'smooth');
          push([[cx + bw / 2, y, cz - bw / 2], [cx + bw / 2, y, cz + bw / 2], [cx + bw / 2, y + bh, cz + bw / 2], [cx + bw / 2, y + bh, cz - bw / 2]], '#334155', 1, 'smooth');
          push([[cx - bw / 2, y + bh, cz - bw / 2], [cx + bw / 2, y + bh, cz - bw / 2], [cx + bw / 2, y + bh, cz + bw / 2], [cx - bw / 2, y + bh, cz + bw / 2]], '#e2e8f0', 1, 'smooth');
        }
      } else if (roll < w.treeDensity * 0.34) {
        // v333 arvore voxel: tronco cubico + copa em blocos empilhados.
        const th = (cellEnv === 'desert' ? 0.9 : 1.5) + hash2(w.seed + 31, ix, iz) * 0.7;
        const box = (bx: number, by: number, bz: number, s: number, fill: string, mat: Polygon3D['material']) => {
          const h2 = s / 2;
          push([[bx - h2, by + s, bz - h2], [bx + h2, by + s, bz - h2], [bx + h2, by + s, bz + h2], [bx - h2, by + s, bz + h2]], fill, 1, mat, 0, cellSeed + 11);
          push([[bx - h2, by + s, bz + h2], [bx + h2, by + s, bz + h2], [bx + h2, by, bz + h2], [bx - h2, by, bz + h2]], fill, 1, mat, -0.03, cellSeed + 12);
          push([[bx + h2, by + s, bz - h2], [bx + h2, by + s, bz + h2], [bx + h2, by, bz + h2], [bx + h2, by, bz - h2]], fill, 1, mat, -0.02, cellSeed + 13);
        };
        box(cx, y, cz, 0.42, palette.trunk, 'log');
        box(cx, y + 0.42, cz, 0.42, palette.trunk, 'log');
        if (cellEnv === 'desert') {
          box(cx, y + th * 0.45, cz, 0.5, palette.tree, 'leaves');
          box(cx, y + th * 0.45 + 0.5, cz, 0.5, palette.tree, 'leaves');
        } else {
          box(cx, y + 0.84, cz, 1.5, palette.tree, 'leaves');
          box(cx, y + 1.59, cz, 1.1, palette.tree, 'leaves');
          box(cx, y + 2.19, cz, 0.7, palette.tree, 'leaves');
        }
      } else if (roll > 0.965) {
        const rw = step * 0.42, rh = 0.35 + hash2(w.seed + 55, ix, iz) * 0.5;
        push([[cx - rw, y, cz], [cx + rw, y, cz], [cx + rw * 0.6, y + rh, cz], [cx - rw * 0.6, y + rh, cz]], '#78716c', 1, 'stone');
      }
    }
  }
  // Saia de terra nas bordas da janela: nunca um corte flutuante no ar.
  const skirtY = -3.4, xA = originX, xB = originX + step * cells, zA = originZ, zB = originZ + step * cells;
  const edgeY = (x: number, z: number) => Math.round(terrainHeightAt(w, x, z) / 0.5) * 0.5; // v333
  push([[xA, edgeY(xA, zB), zB], [xB, edgeY(xB, zB), zB], [xB, skirtY, zB], [xA, skirtY, zB]], palette.side, 1, 'dirt', -0.05, w.seed + 9001);
  push([[xB, edgeY(xB, zA), zA], [xA, edgeY(xA, zA), zA], [xA, skirtY, zA], [xB, skirtY, zA]], palette.side, 1, 'dirt', 0.05, w.seed + 9002);
  push([[xB, edgeY(xB, zB), zB], [xB, edgeY(xB, zA), zA], [xB, skirtY, zA], [xB, skirtY, zB]], palette.side, 1, 'dirt', -0.04, w.seed + 9003);
  push([[xA, edgeY(xA, zA), zA], [xA, edgeY(xA, zB), zB], [xA, skirtY, zB], [xA, skirtY, zA]], palette.side, 1, 'dirt', 0.04, w.seed + 9004);
  return polys;
}

export function worldFromText(text: string): Partial<World3DConfig> | null {
  const t = normText(text);
  const env: WorldEnvironment | undefined =
    /\b(minecraft|voxel|blocos)\b/.test(t) ? 'plains'
    : /\b(floresta|bosque|selva)\b/.test(t) ? 'forest'
    : /\b(montanha|montanhas|picos|alpes)\b/.test(t) ? 'mountains'
    : /\b(deserto|dunas|oasis)\b/.test(t) ? 'desert'
    : /\b(neve|gelo|inverno|gelado)\b/.test(t) ? 'snow'
    : /\b(ilha|praia|oceano)\b/.test(t) ? 'island'
    : /\b(cidade|urbano|predios|ruas)\b/.test(t) ? 'city'
    : /\b(canion|canyon|falesia|desfiladeiro)\b/.test(t) ? 'canyon'
    : /\b(planicie|campo|relva|prado)\b/.test(t) ? 'plains' : undefined;
  const sizeMatch = t.match(/\b(16|24|32|40|48|56|64|72|80|96)\s*(?:x\s*\1|blocos|tamanho|mundo)?\b/);
  const endless = /\b(infinito|infinita|endless|runner|subway|loop|sem fim|nunca acaba)\b/.test(t);
  const wantsWorld = endless || /\b(mundo|terreno|ambiente|ambientes|mapa|sandbox|bioma|biomas|zonas|vulcao|lava|gelo|poeira|brasas)\b/.test(t)
    || (env && /\b(cria|faz|gera|muda|troca|poe|coloca|quero|jogo)\b/.test(t));
  if (!wantsWorld && !env) return null;
  const out: Partial<World3DConfig> = { enabled: true };
  if (env) out.environment = env;
  // v221 biomas-zonas: vários ambientes no mesmo jogo pelo chat.
  const ENV_WORDS: Array<[RegExp, WorldEnvironment]> = [
    [/\b(planicie|campo|relva|prado|minecraft|voxel)\b/, 'plains'],
    [/\b(floresta|bosque|selva)\b/, 'forest'],
    [/\b(montanha|montanhas|picos|alpes)\b/, 'mountains'],
    [/\b(deserto|dunas|oasis)\b/, 'desert'],
    [/\b(neve|gelo|inverno|gelado)\b/, 'snow'],
    [/\b(ilha|praia|oceano)\b/, 'island'],
    [/\b(cidade|urbano|predios|ruas|tunel|tuneis)\b/, 'city'],
    [/\b(canion|canyon|falesia|desfiladeiro)\b/, 'canyon'],
  ];
  const foundBiomes = ENV_WORDS.filter(([re]) => re.test(t)).map(([, id]) => id);
  if (/\b(sem biomas|um so ambiente|ambiente unico|tira os biomas)\b/.test(t)) out.biomes = [];
  else if (foundBiomes.length >= 2 && /\b(bioma|biomas|ambiente|ambientes|zona|zonas|mapa|mundo|jogo|mistura|junto|juntos|lado)\b/.test(t)) {
    out.biomes = [...new Set(foundBiomes)].slice(0, 4);
    out.environment = out.biomes[0];
    out.size = Math.max(out.size || 0, 64); // espaço para as zonas respirarem
  } else if (/\b(biomas|varios ambientes|ambientes diferentes|zonas diferentes)\b/.test(t)) {
    out.biomes = ['forest', 'desert', 'snow'];
    out.environment = 'forest';
    out.size = Math.max(out.size || 0, 64);
  }
  if (/\b(minecraft|voxel)\b/.test(t)) { out.size = 64; out.height = 2.6; out.treeDensity = 0.5; }
  if (/\b(enorme|gigante|maximo|maior possivel)\b/.test(t)) out.size = 96;
  else if (/\b(grande|maior|amplo)\b/.test(t)) out.size = 64;
  else if (/\b(pequeno|menor)\b/.test(t)) out.size = 24;
  if (sizeMatch && /\b(mundo|terreno|mapa|blocos|tamanho)\b/.test(t)) out.size = Number(sizeMatch[1]);
  // v222 água/lava/gelo/poeiras pelo chat
  if (/\b(sem vulcao|tira o vulcao|sem lava)\b/.test(t)) out.volcano = false;
  else if (/\b(vulcao|lava|erupcao|fogo no topo)\b/.test(t)) { out.volcano = true; if (!env) out.environment = 'island'; out.waterLevel = Math.max(out.waterLevel ?? 0, 0.15); }
  if (/\b(poeira de calor|calor|brasas)\b/.test(t)) out.ambientFx = /\bbrasas\b/.test(t) ? 'embers' : 'heat';
  if (/\b(poeira de frio|neve a cair|gelo)\b/.test(t)) { out.ambientFx = 'cold'; if (!env && /\bgelo\b/.test(t)) out.environment = 'snow'; }
  if (/\b(sem poeiras|sem particulas)\b/.test(t)) out.ambientFx = 'off';
  if (/\b(chuva|a chover|temporal|chuva forte)\b/.test(t)) out.weather = 'rain'; // v223
  if (/\b(sem chuva|para a chuva|ceu limpo|sol)\b/.test(t)) out.weather = 'clear';
  if (/\b(agua realista|ondas|fisica da agua|salpicos|ripples)\b/.test(t)) out.waterLevel = Math.max(out.waterLevel ?? 0, 0.3);
  if (/\b(sem agua|seco)\b/.test(t)) out.waterLevel = -1;
  if (/\b(muita agua|lago|rio|mar)\b/.test(t)) out.waterLevel = 0.25;
  if (/\b(muitas arvores|floresta densa)\b/.test(t)) out.treeDensity = 0.9;
  if (/\b(sem arvores)\b/.test(t)) out.treeDensity = 0;
  if (/\b(novo terreno|outra seed|regenera|regenerar)\b/.test(t)) out.seed = Math.floor(Math.random() * 90000000) + 1000;
  if (endless) {
    out.mode = 'endless'; out.enabled = true;
    if (!env) out.environment = /\b(cidade|metro|comboio|trem|subway)\b/.test(t) ? 'city' : 'plains';
    out.size = Math.max(out.size || 0, 64); out.loopLength = 48; out.lanes = 3;
    if (/\b(rapido|veloz)\b/.test(t)) out.autoRunSpeed = 9;
    if (/\b(lento|calmo)\b/.test(t)) out.autoRunSpeed = 4;
    if (/\b(muitos obstaculos|dificil)\b/.test(t)) out.obstacleDensity = 0.85;
    if (/\b(poucos obstaculos|facil)\b/.test(t)) out.obstacleDensity = 0.3;
  }
  if (/\b(mundo finito|sem loop|para o infinito|desliga o infinito)\b/.test(t)) out.mode = 'finite';
  // Mapa por descrição (IA local por palavras): “cria um mapa de floresta com rio…”
  const mapMatch = text.match(/mapa\s+(?:de|do|da|com|chamado|chamada)?\s*([^.!?]{3,80})/i);
  if (mapMatch && /\b(cria|faz|gera|desenha|constroi|mapa)\b/.test(t)) {
    out.mapDescription = text.slice(0, 240);
    out.mapName = mapMatch[1].trim().replace(/\s+/g, ' ').slice(0, 48);
    out.seed = Math.floor(Math.random() * 90000000) + 1000;
    if (/\b(rio|lago|agua|cascata)\b/.test(t)) out.waterLevel = 0.3;
    if (/\b(arvores|floresta|bosque)\b/.test(t)) out.treeDensity = 0.85;
    if (/\b(montanha|pico|colina)\b/.test(t)) out.height = 4.5;
    if (/\b(casas|cidade|ruas|predios)\b/.test(t)) out.environment = 'city';
  }
  return out;
}

export function applyWorldFromText(current: World3DConfig | undefined, text: string): { world: World3DConfig; steps: string[] } | null {
  const patch = worldFromText(text);
  if (!patch) return null;
  const world = normalizeWorld3D({ ...normalizeWorld3D(current), ...patch });
  return { world, steps: [`mundo ${worldLabel(world)}`, world.mode === 'endless'
    ? `loop de ${world.loopLength} blocos reciclado sem fim · ${world.lanes} faixas · obstáculos/moedas gerados por segmento`
    : `terreno procedural seed ${world.seed} com spawn plano`,
    ...(world.volcano ? ['🌋 vulcão com lava a escorrer, fogo e brasas no topo; água com ondas/ripples/salpicos e física ao entrar'] : []),
    ...(world.biomes.length > 1 ? [`zonas de biomas no mesmo mapa: ${world.biomes.join(' + ')} — anda pelo mapa e o ambiente muda (cores, árvores/cactos/prédios e altura por zona)`] : []),
    ...(world.mapName ? [`mapa gerado da descrição: “${world.mapName}”`] : [])] };
}

/** Código JS do mundo para testar/programar na sandbox do Estúdio. */
export function buildWorldCode(worldInput?: Partial<World3DConfig> | null): string {
  const w = normalizeWorld3D(worldInput);
  return [
    `// Mundo Space Memory — ${worldLabel(w)} (seed ${w.seed})`,
    `const world = ${JSON.stringify(w)};`,
    'const half = world.size / 2;',
    'function dentroDoMundo(x, z) { return Math.abs(x) <= half && Math.abs(z) <= half; }',
    'function spawn() { return { x: 0, y: 0, z: 0 }; } // centro plano, seguro',
    'assert(world.size >= 16 && world.size <= 96, "tamanho do mundo válido");',
    'assert(dentroDoMundo(0, 0), "spawn dentro do mundo");',
    'assert(!dentroDoMundo(half + 10, 0), "fora do mundo é detetado");',
    ...(w.mode === 'endless' ? [
      'function wrapLoop(v, len) { return ((v % len) + len) % len; }',
      'assert(wrapLoop(world.loopLength + 5, world.loopLength) === 5, "loop infinito volta ao início");',
      'console.log("Endless:", world.lanes, "faixas · velocidade", world.autoRunSpeed);',
    ] : []),
    'console.log("Mundo pronto:", world.environment, world.size + "x" + world.size);',
  ].join('\n');
}

export function wrapWorldCodeTest(code: string, worldInput?: Partial<World3DConfig> | null): string {
  const w = normalizeWorld3D(worldInput);
  return [
    `const world = ${JSON.stringify(w)};`,
    'const player = { x: 0, y: 0, z: 0, lives: 3, score: 0 };',
    'function assert(cond, msg) { if (!cond) throw new Error("assert falhou: " + (msg || "sem mensagem")); }',
    code.replace(/<\/script>/gi, '<\\/script>'),
    'console.log("Teste do mundo OK", world.environment, world.size);',
  ].join('\n');
}

/** v211: novo mapa garantidamente diferente (seed+ambiente+água segura). */
export function randomNewMap(current?: Partial<World3DConfig> | null, rand: () => number = Math.random): World3DConfig {
  const w = normalizeWorld3D(current);
  const envs = WORLD_ENVIRONMENTS.map((e) => e.id).filter((id) => id !== w.environment && id !== 'arena'); // v293 arena não é mapa aleatório
  let seed = Math.floor(rand() * 90000000) + 1000;
  if (seed === w.seed) seed += 7919;
  return normalizeWorld3D({ ...w, enabled: true, mode: 'finite', seed,
    environment: envs[Math.floor(rand() * envs.length)] || 'plains',
    height: 1.6 + rand() * 2.2, treeDensity: 0.35 + rand() * 0.5,
    waterLevel: -0.75 + rand() * 0.45, mapName: '', mapDescription: '', biomes: [], volcano: rand() > 0.55, ambientFx: 'off', weather: rand() > 0.62 ? 'rain' : 'auto' });
}

/** v333 assercoes voxel: terreno em blocos relva/terra, arvores cubicas. */
export function validateVoxelTerrain(): boolean {
  const proj = (v: [number, number, number]): [number, number, number] => [v[0] * 10 + 400, 300 - v[1] * 10 + v[2] * 4, v[2] + 20];
  const polys = terrainPolygons({ enabled: true, environment: 'plains', size: 48, height: 2.2, treeDensity: 0.6, seed: 19415, timeOfDay: 'day' }, proj, { x: 0, z: 0 });
  const mats = new Set(polys.map((q) => q.material));
  return polys.length > 200 && mats.has('grass') && mats.has('dirt') && mats.has('leaves') && mats.has('log')
    && normalizeWorld3D({ timeOfDay: undefined }).timeOfDay === 'day';
}
