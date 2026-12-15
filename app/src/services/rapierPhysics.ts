// rapier-kaykit-kenney-v233: fisica profissional Rapier (Rust/WASM,
// Apache-2.0) carregada SO no preview do jogo (chunk lazy, chat nao paga).
// Corpos dinamicos reais para props (caixas/bolas/cilindros/cones/capsulas/
// torus): gravidade, friccao, restituicao, empurrar/tombar/rolar, colisao
// com terreno (grelha de lajes), arvores/paredes/objetos (colliders AABB
// existentes) e entre props. Jogador/NPC mantem o controlador proprio
// testado (andar/saltar/rampas/agua) — Rapier nao parte o que ja anda bem.
// Se o WASM falhar no Android, preview continua sem props dinamicos.
import type { Object3D } from './studio3d';
import type { Collider3D } from './physics3d';

export const rapierPhysicsVersion = 'rapier-kaykit-kenney-v233';
export const RAPIER_MAX_DYNAMIC = 40;
export const RAPIER_MAX_FIXED = 260;

export interface RapierPose { x: number; y: number; z: number; rx: number; ry: number; rz: number }
export interface RapierPropWorld {
  step: (dt: number) => void;
  poses: () => Map<string, RapierPose>;
  impulseAt: (x: number, y: number, z: number, radius: number, power: number, dirX?: number, dirZ?: number) => number;
  resetBody: (id: string, x: number, y: number, z: number) => boolean; // v283 reposicao bola apos golo
  count: number;
  free: () => void;
}

const DYNAMIC_KINDS = new Set(['cube', 'sphere', 'ball', 'cylinder', 'cone', 'capsule', 'torus']);
export const isRapierDynamicProp = (o: Object3D): boolean =>
  o.visible && !o.locked && DYNAMIC_KINDS.has(o.kind)
  && (o.role === 'prop' || o.role === undefined || o.kind === 'ball'); // v278 bola futebol Rapier

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, Number.isFinite(v) ? v : a));
const half = (v: number) => clamp(Math.abs(v) / 2, 0.08, 2.2);

function quatToEulerDeg(q: { x: number; y: number; z: number; w: number }): { rx: number; ry: number; rz: number } {
  const { x, y, z, w } = q;
  const sinr = 2 * (w * x + y * z); const cosr = 1 - 2 * (x * x + y * y);
  const sinp = clamp(2 * (w * y - z * x), -1, 1);
  const siny = 2 * (w * z + x * y); const cosy = 1 - 2 * (y * y + z * z);
  const d = 180 / Math.PI;
  return { rx: Math.atan2(sinr, cosr) * d, ry: Math.asin(sinp) * d, rz: Math.atan2(siny, cosy) * d };
}

let rapierPromise: Promise<any> | null = null;
export function loadRapier(): Promise<any> {
  if (!rapierPromise) {
    rapierPromise = import('@dimforge/rapier3d-compat').then(async (mod: any) => {
      const RAPIER = mod.default || mod;
      await RAPIER.init();
      return RAPIER;
    }).catch((e) => { rapierPromise = null; throw e; });
  }
  return rapierPromise;
}

export async function createRapierPropWorld(
  objects: Object3D[],
  colliders: Collider3D[],
  groundAt: (x: number, z: number) => number,
  bounds: number,
  gravity = 18,
): Promise<RapierPropWorld> {
  const RAPIER = await loadRapier();
  const world = new RAPIER.World({ x: 0, y: -Math.max(4, gravity), z: 0 });
  world.timestep = 1 / 60;
  // Terreno: grelha de lajes fixas com o topo na altura visual do terreno.
  const cells = 13; const span = Math.max(8, bounds * 2); const cell = span / cells;
  for (let ix = 0; ix < cells; ix++) for (let iz = 0; iz < cells; iz++) {
    const x = -bounds + cell * (ix + 0.5); const z = -bounds + cell * (iz + 0.5);
    const top = groundAt(x, z);
    world.createCollider(RAPIER.ColliderDesc.cuboid(cell / 2 + 0.02, 0.5, cell / 2 + 0.02)
      .setTranslation(x, top - 0.5, z).setFriction(0.9));
  }
  // Paredes/arvores/objetos solidos existentes viram colliders fixos Rapier.
  for (const c of colliders.slice(0, RAPIER_MAX_FIXED)) {
    const hx = Math.max(0.05, (c.maxX - c.minX) / 2); const hz = Math.max(0.05, (c.maxZ - c.minZ) / 2);
    const hy = Math.max(0.05, (c.top - c.bottom) / 2);
    if (![hx, hy, hz].every(Number.isFinite)) continue;
    world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz)
      .setTranslation((c.minX + c.maxX) / 2, (c.top + c.bottom) / 2, (c.minZ + c.maxZ) / 2).setFriction(0.8));
  }
  const bodies = new Map<string, any>();
  for (const o of objects.filter(isRapierDynamicProp).slice(0, RAPIER_MAX_DYNAMIC)) {
    const hx = half(o.sx); const hy = half(o.sy); const hz = half(o.sz);
    const startY = Math.max(groundAt(o.x, o.z || 0) + hy + 0.03, o.y + 0.6);
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(o.x, startY, o.z || 0)
      .setLinearDamping(0.08).setAngularDamping(0.25).setCcdEnabled(true));
    const desc = o.kind === 'sphere' || o.kind === 'ball'
      ? RAPIER.ColliderDesc.ball(Math.max(hx, hy, hz))
      : o.kind === 'cylinder' || o.kind === 'cone'
        ? RAPIER.ColliderDesc.cylinder(hy, Math.max(hx, hz))
        : o.kind === 'capsule'
          ? RAPIER.ColliderDesc.capsule(Math.max(0.05, hy - hx), hx)
          : RAPIER.ColliderDesc.cuboid(hx, hy, hz);
    world.createCollider(desc.setFriction(0.75).setRestitution(o.kind === 'sphere' || o.kind === 'ball' ? 0.55 : 0.12).setDensity(1), body);
    bodies.set(o.id, body);
  }
  let acc = 0;
  return {
    count: bodies.size,
    step: (dt: number) => {
      acc += clamp(dt, 0, 0.05);
      let guard = 0;
      while (acc >= 1 / 60 && guard++ < 4) { world.step(); acc -= 1 / 60; }
      if (guard >= 4) acc = 0;
    },
    poses: () => {
      const out = new Map<string, RapierPose>();
      for (const [id, body] of bodies) {
        const t = body.translation(); const e = quatToEulerDeg(body.rotation());
        out.set(id, { x: t.x, y: t.y, z: t.z, ...e });
      }
      return out;
    },
    impulseAt: (x, y, z, radius, power, dirX = 0, dirZ = 0) => {
      let hit = 0;
      for (const body of bodies.values()) {
        const t = body.translation();
        const dx = t.x - x; const dz = t.z - z; const dist = Math.hypot(dx, dz, t.y - y);
        if (dist > radius) continue;
        const fall = 1 - dist / Math.max(0.1, radius);
        const nx = dist > 0.05 ? dx / dist : dirX; const nz = dist > 0.05 ? dz / dist : dirZ;
        body.applyImpulse({ x: (nx + dirX * 0.6) * power * fall, y: power * 0.55 * fall, z: (nz + dirZ * 0.6) * power * fall }, true);
        body.applyTorqueImpulse({ x: nz * power * 0.12 * fall, y: 0, z: -nx * power * 0.12 * fall }, true);
        hit++;
      }
      return hit;
    },
    resetBody: (id, x, y, z) => {
      const body = bodies.get(id); if (!body) return false;
      body.setTranslation({ x, y, z }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      return true;
    },
    free: () => { try { world.free(); } catch { /* ja libertado */ } },
  };
}

/** Teste real Rapier (Node/Android): bola cai e assenta, caixa empurrada
 * move-se e parede fixa bloqueia. Usado no teste dirigido v233. */
export async function validateRapierPhysics(): Promise<{ ok: boolean; detail: string }> {
  const groundAt = () => 0;
  const mk = (id: string, kind: Object3D['kind'], x: number, y: number): Object3D => ({
    id, name: id, kind, collection: 'Props', role: 'prop', color: '#fff', roughness: 0.6, metallic: 0,
    x, y, z: 0, rx: 0, ry: 0, rz: 0, sx: 0.8, sy: 0.8, sz: 0.8, visible: true, locked: false,
    animation: 'none', animSpeed: 1, animAmp: 1, keyframes: [],
  } as Object3D);
  const wall: Collider3D = { id: 'wall', name: 'Parede', minX: 2.4, maxX: 2.8, minZ: -2, maxZ: 2, bottom: 0, top: 3 };
  const sim = await createRapierPropWorld([mk('bola', 'sphere', -2, 2.5), mk('caixa', 'cube', 0, 0.2)], [wall], groundAt, 8, 18);
  try {
    for (let i = 0; i < 180; i++) sim.step(1 / 60);
    const rest = sim.poses();
    const ballY = rest.get('bola')?.y ?? 99;
    const pushed = sim.impulseAt(0, 0.4, 0, 1.6, 7, 1, 0);
    for (let i = 0; i < 240; i++) sim.step(1 / 60);
    const after = sim.poses();
    const boxX = after.get('caixa')?.x ?? 0;
    const ok = ballY > 0.2 && ballY < 0.75 && pushed >= 1 && boxX > 0.35 && boxX < 2.45;
    return { ok, detail: `bola assenta y=${ballY.toFixed(2)} · caixa empurrada x=${boxX.toFixed(2)} · parede bloqueia x<2.45 · corpos=${sim.count}` };
  } finally { sim.free(); }
}
