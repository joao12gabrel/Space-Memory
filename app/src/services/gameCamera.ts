// camara-sem-tunel-shooter-direito-arma-visivel-feedback-teste-v256
// Câmara nunca dentro de parede/túnel nem inclinada (roll=0); shooter em
// 1ª pessoa vê arma+mira; feedback de cada teste fica guardado como lição.
export const gameCameraVersion = 'fontes-assets-feedback-storage-camara-voxel-v258+camara-sem-tunel-v256';
export interface Vec3 { x: number; y: number; z: number }
export interface CameraObstacle { min: Vec3; max: Vec3; label?: string }
export interface CameraPose { position: Vec3; lookAt: Vec3; roll: 0; distance: number; blockedBy?: string; firstPerson: boolean }

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, Number.isFinite(v) ? v : a));
/** t∈[0,1] onde o segmento target→desired entra na AABB; null se não entra. */
export function segmentBoxHit(from: Vec3, to: Vec3, box: CameraObstacle): number | null {
  let t0 = 0, t1 = 1;
  for (const ax of ['x', 'y', 'z'] as const) {
    const d = to[ax] - from[ax];
    if (Math.abs(d) < 1e-9) { if (from[ax] < box.min[ax] || from[ax] > box.max[ax]) return null; continue; }
    let ta = (box.min[ax] - from[ax]) / d, tb = (box.max[ax] - from[ax]) / d;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    if (t0 > t1) return null;
  }
  return t0;
}
export function pointInBox(p: Vec3, box: CameraObstacle, pad = 0): boolean {
  return p.x >= box.min.x - pad && p.x <= box.max.x + pad && p.y >= box.min.y - pad && p.y <= box.max.y + pad && p.z >= box.min.z - pad && p.z <= box.max.z + pad;
}
/**
 * Pose segura: desejada atrás do jogador; se parede/túnel/comboio estiver no
 * caminho, a câmara pára ANTES da superfície (nunca dentro da geometria).
 * Roll sempre 0 (horizonte direito). 1ª pessoa: olhos à altura da cabeça,
 * ligeiramente à frente, pitch livre mas limitado — sem inclinação lateral.
 */
export function resolveCameraPose(opts: {
  target: Vec3; yawDeg: number; pitchDeg: number; distance: number;
  obstacles?: CameraObstacle[]; groundYAt?: (x: number, z: number) => number;
  firstPerson?: boolean; eyeHeight?: number;
}): CameraPose {
  const yaw = (Number.isFinite(opts.yawDeg) ? opts.yawDeg : 0) * Math.PI / 180;
  const target = { x: opts.target.x || 0, y: opts.target.y || 0, z: opts.target.z || 0 };
  if (opts.firstPerson) {
    const pitch = clamp(opts.pitchDeg, -55, 55) * Math.PI / 180;
    const eye: Vec3 = { x: target.x - Math.sin(yaw) * 0.12, y: target.y + (opts.eyeHeight ?? 0.62), z: target.z - Math.cos(yaw) * 0.12 };
    // v257 shooter nunca debaixo do chao, mesmo com target/cache antigos.
    if (opts.groundYAt) eye.y = Math.max(eye.y, opts.groundYAt(eye.x, eye.z) + 1.45);
    const lookAt: Vec3 = { x: eye.x - Math.sin(yaw) * Math.cos(pitch) * 6, y: eye.y - Math.sin(pitch) * 6, z: eye.z - Math.cos(yaw) * Math.cos(pitch) * 6 };
    return { position: eye, lookAt, roll: 0, distance: 0, firstPerson: true };
  }
  const pitch = clamp(opts.pitchDeg, 8, 70) * Math.PI / 180;
  const dist = clamp(opts.distance, 1.6, 18);
  const desired: Vec3 = {
    x: target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
    y: target.y + Math.sin(pitch) * dist,
    z: target.z + Math.cos(yaw) * Math.cos(pitch) * dist,
  };
  let t = 1; let blockedBy: string | undefined;
  for (const box of opts.obstacles || []) {
    if (pointInBox(target, box, 0.05)) continue; // jogador dentro de casa/túnel: não prender a câmara nele
    const hit = segmentBoxHit(target, desired, box);
    if (hit !== null && hit > 0.02 && hit < t) { t = hit; blockedBy = box.label; }
  }
  // Pára 0.38m antes da parede; mínimo 1.15m do jogador para não entrar no corpo.
  const used = Math.max(1.15, dist * t - (t < 1 ? 0.38 : 0));
  const k = used / dist;
  const position: Vec3 = {
    x: target.x + (desired.x - target.x) * k,
    y: target.y + (desired.y - target.y) * k,
    z: target.z + (desired.z - target.z) * k,
  };
  if (opts.groundYAt) position.y = Math.max(position.y, opts.groundYAt(position.x, position.z) + 0.7);
  return { position, lookAt: { ...target, y: target.y + 0.18 }, roll: 0, distance: used, blockedBy, firstPerson: false };
}
/** AABB de um objeto do Estúdio (escala = tamanho total aproximado). */
export function obstacleFromObject(o: { name?: string; x: number; y: number; z?: number; sx?: number; sy?: number; sz?: number }): CameraObstacle {
  const hx = Math.max(0.18, Math.abs(o.sx || 1) / 2), hy = Math.max(0.18, Math.abs(o.sy || 1) / 2), hz = Math.max(0.18, Math.abs(o.sz || 1) / 2);
  const y = o.y || 0, z = o.z || 0;
  return { label: o.name, min: { x: o.x - hx, y: y - hy, z: z - hz }, max: { x: o.x + hx, y: y + hy, z: z + hz } };
}
export interface TestFeedback { id: string; game: string; genre: string; vote: 'ok' | 'mid' | 'nok'; note: string; checks: string[]; at: number; saved?: boolean }
const FEEDBACK_KEY = 'sm_game_test_feedback_v256';
export function recordTestFeedback(game: string, genre: string, vote: 'ok' | 'mid' | 'nok', note: string, checks: string[] = []): TestFeedback {
  const entry: TestFeedback = { id: `fb_${Date.now().toString(36)}`, game: String(game || 'Jogo').slice(0, 80), genre: String(genre || '').slice(0, 32),
    vote, note: String(note || '').slice(0, 400), checks: checks.slice(0, 8).map((c) => String(c).slice(0, 120)), at: Date.now() };
  let saved = false;
  try {
    const all = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || '[]');
    const list = [...(Array.isArray(all) ? all : []), entry];
    for (const keep of [80, 30, 8]) { try { localStorage.setItem(FEEDBACK_KEY, JSON.stringify(list.slice(-keep))); saved = true; break; } catch { /* quota: encolhe */ } }
  } catch { /* privado */ }
  try {
    const lessons = JSON.parse(localStorage.getItem('sm_lessons_v2') || '[]');
    if (Array.isArray(lessons)) {
      const next = [...lessons, { id: entry.id, text: `Feedback teste ${entry.game} (${entry.genre}): ${vote === 'ok' ? 'funcionou' : vote === 'mid' ? 'mais ou menos — parte certa, parte a melhorar' : 'FALHOU — corrigir'}${entry.note ? ` · ${entry.note}` : ''}${entry.checks.length ? ` · verificações: ${entry.checks.join('; ')}` : ''}`,
        category: 'feedback', sentiment: vote === 'ok' ? 'positive' : vote === 'mid' ? 'neutral' : 'negative', createdAt: entry.at, updatedAt: entry.at }];
      for (const keep of [160, 80, 30]) { try { localStorage.setItem('sm_lessons_v2', JSON.stringify(next.slice(-keep))); saved = true; break; } catch { /* quota: nao apagar feedback ja guardado */ } }
    }
  } catch { /* licao opcional */ }
  entry.saved = saved;
  return entry;
}
export function readTestFeedback(): TestFeedback[] {
  try { const all = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || '[]'); return Array.isArray(all) ? all : []; } catch { return []; }
}
export function validateGameCamera(): boolean {
  const wall: CameraObstacle = { label: 'Parede do túnel', min: { x: -4, y: -1, z: 3 }, max: { x: 4, y: 4, z: 3.6 } };
  const pose = resolveCameraPose({ target: { x: 0, y: 0, z: 0 }, yawDeg: 0, pitchDeg: 24, distance: 8, obstacles: [wall] });
  const fp = resolveCameraPose({ target: { x: 0, y: -3, z: 0 }, yawDeg: 0, pitchDeg: 0, distance: 8, firstPerson: true, groundYAt: () => -1.05 }); // v257 target antigo debaixo do chao
  const free = resolveCameraPose({ target: { x: 0, y: 0, z: 0 }, yawDeg: 0, pitchDeg: 24, distance: 8, obstacles: [] });
  return !pointInBox(pose.position, wall) && pose.position.z < 3 && pose.roll === 0 && pose.blockedBy === 'Parede do túnel'
    && fp.firstPerson && fp.position.y > 0.39 && fp.lookAt.z < fp.position.z && fp.roll === 0
    && free.distance === 8 && !free.blockedBy;
}
export const GAME_CAMERA_KNOWLEDGE = `CÂMARA/SHOOTER/FEEDBACK v256 (${gameCameraVersion}): câmara com colisão — pára antes de parede/túnel/comboio, nunca dentro da geometria, horizonte sempre direito (roll 0), nunca debaixo do terreno. Shooter 1ª pessoa: olhos na cabeça, arma visível em baixo à direita (viewmodel) + mira central, inimigos visíveis à frente com nome/vida. Cada teste de jogo pede feedback 👍/👎+nota no preview; fica guardado como lição (negativo = corrigir, nunca exemplo positivo) para a ferramenta melhorar.`;
