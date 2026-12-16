// v303 velocidade viva + deslizar natural + vida nos mapas abertos +
// voxel por chunks (pedido do Joao 2026-12-16): «o boneco anda muito
// lento e a animação é muito lenta», «deslizo para a direita e vai para
// a esquerda», «mapas abertos muito mortos — pássaros, animais», e a
// melhor lógica leve para Minecraft-like/simulação/construção.
// Tudo local/determinístico; linguagem continua TypeScript/Three.js —
// o ganho voxel é arquitetura de chunks + meshing, não trocar linguagem.
export const movementLifeVersion = 'velocidade-viva-deslizar-natural-vida-aberta-voxel-chunks-v303';

// ---------- velocidade por género (m/s): andar vivo, sprint a sério ----------
export interface SpeedProfile { walk: number; sprintMul: number; crouchMul: number }
const SPEEDS: Record<string, SpeedProfile> = {
  fps: { walk: 5.0, sprintMul: 1.8, crouchMul: 0.45 },
  survival: { walk: 5.0, sprintMul: 1.8, crouchMul: 0.45 },
  sports: { walk: 5.4, sprintMul: 1.75, crouchMul: 0.5 },
  'sandbox-sports': { walk: 5.4, sprintMul: 1.75, crouchMul: 0.5 },
  'sandbox-sports-shooter': { walk: 5.2, sprintMul: 1.8, crouchMul: 0.45 },
  sandbox: { walk: 4.9, sprintMul: 1.8, crouchMul: 0.5 },
  adventure: { walk: 4.9, sprintMul: 1.8, crouchMul: 0.5 },
  city: { walk: 4.9, sprintMul: 1.8, crouchMul: 0.5 },
  fighting: { walk: 4.5, sprintMul: 1.6, crouchMul: 0.5 },
  platform: { walk: 5.2, sprintMul: 1.7, crouchMul: 0.5 },
  fishing: { walk: 4.6, sprintMul: 1.7, crouchMul: 0.5 },
  racing: { walk: 5.6, sprintMul: 1.8, crouchMul: 0.5 },
  endless: { walk: 5.8, sprintMul: 1.6, crouchMul: 0.5 },
  horror: { walk: 4.4, sprintMul: 1.7, crouchMul: 0.4 }, // v316 tensão: andar cauteloso, correr gasta fôlego
  tower: { walk: 5.2, sprintMul: 1.6, crouchMul: 0.5 }, // v316 cursor/comandante rápido no mapa
};
export const speedProfileFor = (genre?: string | null): SpeedProfile =>
  SPEEDS[(genre || '').toLowerCase()] || { walk: 4.8, sprintMul: 1.8, crouchMul: 0.48 };
export const SPRINT_MUL = 1.8; // era 1.65 sobre andar 3.2 = 5.3 m/s lento
/** Cadência da animação sincronizada com a velocidade real: pés não
 * deslizam nem ficam lentos — clip walk ~3.4 m/s, run ~7 m/s. */
export function animSpeedForVelocity(speedMs: number, running: boolean): number {
  const v = Math.max(0, Number.isFinite(speedMs) ? speedMs : 0);
  if (v < 0.35) return 1;
  return Math.max(0.75, Math.min(2.3, v / (running ? 5.2 : 3.4)));
}

// ---------- vida ambiente nos mapas abertos ----------
export interface AmbientLifePlan { birds: number; groundAnimals: number; kinds: string[] }
/** Pássaros/animais naturais por ambiente; zero onde não pertence
 * (arena fechada, ringue, pista, campo, metro, noite fechada). */
export function ambientLifeFor(environment?: string | null, genre?: string | null): AmbientLifePlan {
  const env = (environment || '').toLowerCase(); const g = (genre || '').toLowerCase();
  if (['arena'].includes(env) || ['fps', 'fighting', 'sports', 'racing', 'endless', 'puzzle', 'horror', 'tower'].includes(g))
    return { birds: 0, groundAnimals: 0, kinds: [] };
  if (env === 'city' || g === 'city') return { birds: 4, groundAnimals: 2, kinds: ['bird', 'cat'] };
  if (env === 'forest') return { birds: 6, groundAnimals: 4, kinds: ['bird', 'fox', 'rabbit'] };
  if (env === 'island' || env === 'lake' || g === 'fishing') return { birds: 5, groundAnimals: 2, kinds: ['bird', 'rabbit'] };
  if (env === 'snow') return { birds: 3, groundAnimals: 2, kinds: ['bird', 'rabbit'] };
  if (env === 'desert') return { birds: 2, groundAnimals: 1, kinds: ['bird'] };
  return { birds: 5, groundAnimals: 3, kinds: ['bird', 'rabbit', 'cat'] }; // plains/aventura/sandbox
}

// ---------- voxel por chunks: meshing sem faces escondidas ----------
export const VOXEL_CHUNK = 16;
export type VoxelKey = string;
export const voxelKey = (x: number, y: number, z: number): VoxelKey => `${x},${y},${z}`;
export const chunkKeyOf = (x: number, z: number): string =>
  `${Math.floor(x / VOXEL_CHUNK)},${Math.floor(z / VOXEL_CHUNK)}`;
export interface VoxelWorld { blocks: Map<VoxelKey, string>; chunks: Map<string, Set<VoxelKey>> }
export function createVoxelWorld(): VoxelWorld { return { blocks: new Map(), chunks: new Map() }; }
export function setVoxel(w: VoxelWorld, x: number, y: number, z: number, type: string | null): string {
  const k = voxelKey(x, y, z); const ck = chunkKeyOf(x, z);
  if (type) {
    w.blocks.set(k, type);
    if (!w.chunks.has(ck)) w.chunks.set(ck, new Set());
    w.chunks.get(ck)!.add(k);
  } else {
    w.blocks.delete(k); w.chunks.get(ck)?.delete(k);
  }
  return ck; // chunk a remeshar (só este, não o mundo todo)
}
const DIRS = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]] as const;
/** Faces visíveis de um chunk: face encostada a outro bloco não se desenha.
 * Cubo isolado=6 faces; cubo 2×2×2=24 (não 48) — metade do custo. */
export function chunkVisibleFaces(w: VoxelWorld, chunkKey: string): number {
  let faces = 0;
  for (const k of w.chunks.get(chunkKey) || []) {
    const [x, y, z] = k.split(',').map(Number);
    for (const [dx, dy, dz] of DIRS) if (!w.blocks.has(voxelKey(x + dx, y + dy, z + dz))) faces++;
  }
  return faces;
}
/** Gravidade simples de blocos soltos (areia/cascalho): cai até apoiar. */
export function settleVoxelGravity(w: VoxelWorld, x: number, y: number, z: number, fallingTypes = ['sand', 'gravel']): number {
  const type = w.blocks.get(voxelKey(x, y, z));
  if (!type || !fallingTypes.includes(type)) return y;
  let ny = y;
  while (ny > 0 && !w.blocks.has(voxelKey(x, ny - 1, z))) ny--;
  if (ny !== y) { setVoxel(w, x, y, z, null); setVoxel(w, x, ny, z, type); }
  return ny;
}

export function validateMovementLife(): boolean {
  const fps = speedProfileFor('fps');
  const sprint = fps.walk * fps.sprintMul;
  const w = createVoxelWorld();
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) setVoxel(w, x, y, z, 'stone');
  const faces = chunkVisibleFaces(w, chunkKeyOf(0, 0));
  setVoxel(w, 5, 6, 5, 'sand');
  const landed = settleVoxelGravity(w, 5, 6, 5);
  return fps.walk >= 4.8 && sprint >= 8.5
    && animSpeedForVelocity(4.9, false) > 1.3 && animSpeedForVelocity(8.8, true) > 1.5
    && ambientLifeFor('plains', 'adventure').birds >= 4
    && ambientLifeFor('arena', 'fps').birds === 0
    && ambientLifeFor('forest', 'sandbox').groundAnimals >= 3
    && faces === 24 && landed === 0 && w.blocks.get(voxelKey(5, 0, 5)) === 'sand';
}
export const MOVEMENT_LIFE_KNOWLEDGE = `VELOCIDADE/DESLIZAR/VIDA/VOXEL v303 (${movementLifeVersion}): andar vivo por género (4.5–5.8 m/s, sprint ×1.8 ≈ 9 m/s no FPS; era 3.2/5.3 lento) com cadência da animação sincronizada com a velocidade real (pés não deslizam). Deslizar segue o dedo: direita roda a vista para a direita, esquerda para a esquerda (sinal corrigido — yaw+ rodava ao contrário com a câmara atrás). Mapas abertos têm vida natural (pássaros a voar em círculos, coelhos/gatos/raposas a vaguear por bioma), zero na arena/ringue/campo/pista. Voxel Minecraft-like em TypeScript/Three.js com chunks 16×16, meshing sem faces escondidas (2×2×2=24 faces), colocar/remover remesha só o chunk tocado, areia/cascalho caem com gravidade simples; trocar de linguagem não era o ganho, arquitetura de chunks é.`;
