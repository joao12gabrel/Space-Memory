// memoria-semantica-recast-mapa-projeto-partilha-v238: Recast Navigation
// REAL (@recast-navigation/core + generators, MIT) carregado lazy só na
// pré-visualização. Constrói navmesh do terreno + sólidos e calcula
// caminhos para NPC/inimigos/animais contornarem casas/árvores/paredes.
// Se o WASM falhar, fallback A* em grelha determinístico — o jogo nunca
// parte por causa da navegação. Cleanup explícito ao fechar o preview.
export const recastNavmeshVersion = 'memoria-semantica-recast-mapa-projeto-partilha-v238';

export interface NavBox { x: number; z: number; halfX: number; halfZ: number; y?: number; height?: number }
export interface NavPoint { x: number; z: number }
export interface NavWorldInput {
  halfExtent: number;
  heightAt: (x: number, z: number) => number;
  obstacles: NavBox[];
  resolution?: number;
}
export interface NavPathService {
  engine: 'recast' | 'grid-astar';
  findPath: (from: NavPoint, to: NavPoint) => NavPoint[];
  dispose: () => void;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export function pointBlocked(p: NavPoint, obstacles: NavBox[], pad = 0.55): boolean {
  return obstacles.some((o) => Math.abs(p.x - o.x) <= o.halfX + pad && Math.abs(p.z - o.z) <= o.halfZ + pad);
}
/** A* em grelha (fallback + teste determinístico). 8 direções, sem cortar cantos. */
export function gridAStarPath(world: NavWorldInput, from: NavPoint, to: NavPoint): NavPoint[] {
  const cell = world.resolution && world.resolution > 0 ? world.resolution : 1;
  const half = Math.max(4, world.halfExtent);
  const size = Math.min(161, Math.max(17, Math.round((half * 2) / cell) + 1));
  const step = (half * 2) / (size - 1);
  const toCell = (p: NavPoint) => ({
    cx: clamp(Math.round((clamp(p.x, -half, half) + half) / step), 0, size - 1),
    cz: clamp(Math.round((clamp(p.z, -half, half) + half) / step), 0, size - 1),
  });
  const toWorld = (cx: number, cz: number): NavPoint => ({ x: -half + cx * step, z: -half + cz * step });
  const blocked = (cx: number, cz: number) => {
    const p = toWorld(cx, cz);
    // água funda/lava já tratadas pelos cérebros; aqui só sólidos.
    return pointBlocked(p, world.obstacles, 0.45);
  };
  const start = toCell(from); let goal = toCell(to);
  if (blocked(goal.cx, goal.cz)) {
    outer: for (let r = 1; r <= 6; r++) {
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        const cx = goal.cx + dx, cz = goal.cz + dz;
        if (cx >= 0 && cz >= 0 && cx < size && cz < size && !blocked(cx, cz)) { goal = { cx, cz }; break outer; }
      }
    }
  }
  const key = (cx: number, cz: number) => cz * size + cx;
  const open = new Map<number, number>([[key(start.cx, start.cz), 0]]);
  const came = new Map<number, number>();
  const gScore = new Map<number, number>([[key(start.cx, start.cz), 0]]);
  const h = (cx: number, cz: number) => Math.hypot(cx - goal.cx, cz - goal.cz);
  const dirs = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]] as const;
  let guard = size * size * 2;
  while (open.size && guard-- > 0) {
    let bestK = -1, bestF = Infinity;
    for (const [k, f] of open) if (f < bestF) { bestF = f; bestK = k; }
    const cx = bestK % size, cz = Math.floor(bestK / size);
    if (cx === goal.cx && cz === goal.cz) {
      const cells: NavPoint[] = [];
      let k = bestK;
      while (k !== undefined) { cells.push(toWorld(k % size, Math.floor(k / size))); k = came.get(k) as number; if (k === undefined) break; }
      cells.reverse();
      // simplifica colineares e termina no destino exato se estiver livre
      const simple: NavPoint[] = [];
      for (const p of cells) {
        if (simple.length < 2) { simple.push(p); continue; }
        const a = simple[simple.length - 2], b = simple[simple.length - 1];
        const cross = (b.x - a.x) * (p.z - b.z) - (b.z - a.z) * (p.x - b.x);
        if (Math.abs(cross) < 0.01) simple[simple.length - 1] = p; else simple.push(p);
      }
      if (!pointBlocked(to, world.obstacles, 0.3)) simple.push({ ...to });
      return simple.slice(1);
    }
    open.delete(bestK);
    const g = gScore.get(bestK) ?? Infinity;
    for (const [dx, dz, cost] of dirs) {
      const nx = cx + dx, nz = cz + dz;
      if (nx < 0 || nz < 0 || nx >= size || nz >= size || blocked(nx, nz)) continue;
      if (dx && dz && (blocked(cx + dx, cz) || blocked(cx, cz + dz))) continue;
      const nk = key(nx, nz), ng = g + cost;
      if (ng < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, ng); came.set(nk, bestK); open.set(nk, ng + h(nx, nz));
      }
    }
  }
  return [];
}

async function createRecast(world: NavWorldInput): Promise<NavPathService> {
  const core: any = await import('@recast-navigation/core');
  const generators: any = await import('@recast-navigation/generators');
  await core.init();
  const half = Math.max(6, world.halfExtent);
  const segments = 48;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let iz = 0; iz <= segments; iz++) {
    for (let ix = 0; ix <= segments; ix++) {
      const x = -half + (ix / segments) * half * 2;
      const z = -half + (iz / segments) * half * 2;
      positions.push(x, world.heightAt(x, z), z);
    }
  }
  for (let iz = 0; iz < segments; iz++) for (let ix = 0; ix < segments; ix++) {
    const a = iz * (segments + 1) + ix, b = a + 1, c = a + segments + 1, d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  // Sólidos como caixas elevadas: o Recast marca o topo como não transitável
  // para agentes com altura/climb normais e o caminho contorna.
  for (const o of world.obstacles.slice(0, 220)) {
    const base = positions.length / 3;
    const y0 = (o.y ?? world.heightAt(o.x, o.z)) - 0.2;
    const y1 = y0 + Math.max(1.2, o.height ?? 3);
    const x0 = o.x - o.halfX, x1 = o.x + o.halfX, z0 = o.z - o.halfZ, z1 = o.z + o.halfZ;
    positions.push(
      x0,y0,z0, x1,y0,z0, x1,y0,z1, x0,y0,z1,
      x0,y1,z0, x1,y1,z0, x1,y1,z1, x0,y1,z1,
    );
    const quads = [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]];
    for (const [a,b,c,d] of quads) indices.push(base+a, base+b, base+c, base+a, base+c, base+d);
  }
  const generated = generators.generateSoloNavMesh(
    new Float32Array(positions), new Uint32Array(indices),
    {
      cs: 0.35, ch: 0.2, walkableSlopeAngle: 50, walkableHeight: 10,
      walkableClimb: 2, walkableRadius: 2, maxEdgeLen: 12, maxSimplificationError: 1.3,
      minRegionArea: 8, mergeRegionArea: 20, maxVertsPerPoly: 6,
      detailSampleDist: 6, detailSampleMaxError: 1,
    },
  );
  if (!generated?.success || !generated.navMesh) throw new Error('Recast sem navmesh');
  const query = new core.NavMeshQuery(generated.navMesh, { maxNodes: 4096 });
  let disposed = false;
  return {
    engine: 'recast',
    findPath(from, to) {
      if (disposed) return [];
      try {
        const extents = { x: 3, y: 4, z: 3 };
        const startRef = query.findNearestPoly(
          { x: from.x, y: world.heightAt(from.x, from.z) + 0.5, z: from.z }, { halfExtents: extents });
        const endRef = query.findNearestPoly(
          { x: to.x, y: world.heightAt(to.x, to.z) + 0.5, z: to.z }, { halfExtents: extents });
        if (!startRef?.success || !endRef?.success) return gridAStarPath(world, from, to);
        const result = query.computePath(startRef.nearestPoint, endRef.nearestPoint, {
          maxPathPolys: 512, maxStraightPathPoints: 256,
        });
        const points = (result?.path || [])
          .map((p: any) => ({ x: Number(p.x), z: Number(p.z) }))
          .filter((p: NavPoint) => Number.isFinite(p.x) && Number.isFinite(p.z));
        // Se o Recast devolver direto através de um sólido (navmesh coarse),
        // o A* de segurança corrige — nunca atravessar paredes.
        const crosses = points.some((p: NavPoint, i: number) => i > 0 && segmentCrossesObstacle(points[i - 1], p, world.obstacles));
        if (points.length < 2 || crosses) return gridAStarPath(world, from, to);
        return points.slice(1);
      } catch { return gridAStarPath(world, from, to); }
    },
    dispose() {
      disposed = true;
      try { query.destroy?.(); } catch { /* noop */ }
      try { generated.navMesh.destroy?.(); } catch { /* noop */ }
    },
  };
}
export function segmentCrossesObstacle(a: NavPoint, b: NavPoint, obstacles: NavBox[]): boolean {
  const steps = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.35));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (pointBlocked({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, obstacles, 0.25)) return true;
  }
  return false;
}
/** Recast real com fallback A*; nunca rejeita. */
export async function createNavPathService(world: NavWorldInput): Promise<NavPathService> {
  try { return await createRecast(world); }
  catch {
    return { engine: 'grid-astar', findPath: (from, to) => gridAStarPath(world, from, to), dispose: () => undefined };
  }
}
export function validateRecastFallback(): { ok: boolean; detail: string } {
  const world: NavWorldInput = {
    halfExtent: 12, heightAt: () => 0,
    obstacles: [{ x: 0, z: 0, halfX: 1.2, halfZ: 5 }],
  };
  const path = gridAStarPath(world, { x: -8, z: 0 }, { x: 8, z: 0 });
  const crosses = path.some((p, i) => i > 0 && segmentCrossesObstacle(path[i - 1], p, world.obstacles))
    || segmentCrossesObstacle({ x: -8, z: 0 }, path[0] || { x: 8, z: 0 }, world.obstacles);
  return { ok: path.length >= 2 && !crosses, detail: `pontos=${path.length} atravessa=${crosses}` };
}
export const RECAST_KNOWLEDGE = 'RECAST NAVMESH v238 (memoria-semantica-recast-mapa-projeto-partilha-v238): Recast Navigation real lazy no preview constroi navmesh de terreno+solidos; NPC/inimigos/animais calculam caminho e contornam casas/arvores/paredes, mantendo objetivos/ataques/semaforos dos cerebros locais; fallback A* em grelha se WASM falhar; cleanup ao fechar.';
