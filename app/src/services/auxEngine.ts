// v297 motor auxiliar (pedido do Joao): Yuka (IA/movimento NPC) +
// three-mesh-bvh (colisão/raycast preciso em malhas), ambos MIT.
// Carregamento preguiçoso: só entram quando um jogo os usa, nunca no
// arranque — Android não paga o peso na abertura da app. Se falharem,
// o motor local atual (cérebros + AABB) continua sem partir nada.
export const auxEngineVersion = 'motor-auxiliar-yuka-bvh-v297';
export const AUX_ENGINE_LIBS = [
  { name: 'Yuka', version: '0.7.8', license: 'MIT', use: 'steering/separação/perceção de NPCs e inimigos', lazy: true },
  { name: 'three-mesh-bvh', version: '0.9.15', license: 'MIT', use: 'raycast/colisão precisa e rápida em malhas Three.js (GLB/props)', lazy: true },
] as const;

type AnyObj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
let yukaPromise: Promise<AnyObj | null> | null = null;
let bvhPromise: Promise<AnyObj | null> | null = null;
export function loadYuka(): Promise<AnyObj | null> {
  if (!yukaPromise) yukaPromise = import('yuka').then((m) => m as AnyObj).catch(() => null);
  return yukaPromise;
}
export function loadMeshBvh(): Promise<AnyObj | null> {
  if (!bvhPromise) bvhPromise = import('three-mesh-bvh').then((m) => m as AnyObj).catch(() => null);
  return bvhPromise;
}

/** Steering Yuka: chegada suave ao destino + separação dos vizinhos.
 * Devolve velocidade; sem Yuka carregado devolve null (fallback local). */
export function yukaSteeringVelocity(
  yuka: AnyObj | null,
  self: { x: number; z: number; vx: number; vz: number },
  target: { x: number; z: number },
  neighbors: Array<{ x: number; z: number }>,
  maxSpeed: number,
): { vx: number; vz: number } | null {
  if (!yuka?.Vehicle || !yuka?.ArriveBehavior) return null;
  try {
    const vehicle = new yuka.Vehicle();
    vehicle.position.set(self.x, 0, self.z);
    vehicle.velocity.set(self.vx, 0, self.vz);
    vehicle.maxSpeed = Math.max(0.4, maxSpeed);
    vehicle.maxForce = 60;
    vehicle.steering.add(new yuka.ArriveBehavior(new yuka.Vector3(target.x, 0, target.z), 1.6, 0.45));
    if (yuka.SeparationBehavior && neighbors.length) {
      const others = neighbors.slice(0, 12).map((n) => {
        const e = new yuka.Vehicle(); e.position.set(n.x, 0, n.z); return e;
      });
      const sep = new yuka.SeparationBehavior(others);
      sep.weight = 1.4;
      vehicle.steering.add(sep);
    }
    vehicle.update(1 / 30); vehicle.update(1 / 30); vehicle.update(1 / 30); // arranque com força, sem lag
    const v = vehicle.velocity;
    const sp = Math.hypot(v.x, v.z);
    if (!Number.isFinite(sp)) return null;
    const cap = Math.max(0.4, maxSpeed) * 1.15;
    const k = sp > cap ? cap / sp : 1;
    return { vx: v.x * k, vz: v.z * k };
  } catch { return null; }
}

/** Liga o BVH ao Three.js já carregado: raycast acelerado em malhas
 * (GLB/props grandes) em vez de testar todos os triângulos. */
export function enableBvhRaycast(THREE: AnyObj, bvh: AnyObj | null): boolean {
  if (!THREE?.BufferGeometry || !bvh?.computeBoundsTree || !bvh?.acceleratedRaycast) return false;
  try {
    if (!THREE.BufferGeometry.prototype.computeBoundsTree) {
      THREE.BufferGeometry.prototype.computeBoundsTree = bvh.computeBoundsTree;
      THREE.BufferGeometry.prototype.disposeBoundsTree = bvh.disposeBoundsTree;
      THREE.Mesh.prototype.raycast = bvh.acceleratedRaycast;
    }
    return true;
  } catch { return false; }
}
/** Constrói a árvore BVH de uma geometria estática (uma vez). */
export function ensureBoundsTree(geometry: AnyObj): boolean {
  try {
    if (geometry?.computeBoundsTree && !geometry.boundsTree) geometry.computeBoundsTree();
    return !!geometry?.boundsTree;
  } catch { return false; }
}
export const AUX_ENGINE_KNOWLEDGE = 'MOTOR AUXILIAR YUKA BVH v297 (motor-auxiliar-yuka-bvh-v297): Yuka MIT 0.7.8 (steering arrive/separation/percepcao NPC) e three-mesh-bvh MIT 0.9.15 (raycast/colisao precisa em malhas Three.js) integrados com carregamento preguicoso so quando o jogo usa; fallback local (cerebros + AABB + Recast) se falharem; nao substituem Three.js/Rapier/Recast, auxiliam-nos.';
export async function validateAuxEngine(): Promise<boolean> {
  const [yuka, bvh] = await Promise.all([loadYuka(), loadMeshBvh()]);
  if (!yuka || !bvh) return false;
  const v = yukaSteeringVelocity(yuka, { x: 0, z: 0, vx: 0, vz: 0 }, { x: 6, z: 0 }, [{ x: 0.4, z: 0.2 }], 2);
  return !!v && v.vx > 0.1 && typeof bvh.computeBoundsTree === 'function' && typeof bvh.acceleratedRaycast === 'function';
}
