// glb-endireitar-camara-closeup-audio-v205 + audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204 + motor-realista-webgl-godot-v202: viewport WebGL realista (sem bibliotecas
// pesadas): terreno suave com normais, árvores/rochas fundidas num só draw
// call, luz direcional+ambiente, especular, fog, céu com sol e tonemapping
// ACES. DPR limitado por qualidade para o telemóvel aguentar.
import React, { useEffect, useRef, useState } from 'react';
import { normalizeWorld3D, terrainHeightAt, waterY } from '../services/terrain3d';
import { transformAtFrame, type Camera3D, type Object3D, type Studio3DProject } from '../services/studio3d';
import { qualityProfile, realisticCameraFraming, type Quality3D } from '../services/realistic3d';

type V3 = [number, number, number];
interface Buf { pos: number[]; nor: number[]; col: number[]; par: number[]; idx: number[]; aidx: number[] }
const newBuf = (): Buf => ({ pos: [], nor: [], col: [], par: [], idx: [], aidx: [] });
const hexRgb = (hex: string): V3 => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); const n = m ? parseInt(m[1], 16) : 0x10b981; return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const mixc = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hash = (s: number, x: number, z: number) => { let h = s ^ Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function rot(v: V3, rx: number, ry: number, rz: number): V3 {
  let [x, y, z] = v; const ax = rx * Math.PI / 180, ay = ry * Math.PI / 180, az = rz * Math.PI / 180;
  [y, z] = [y * Math.cos(ax) - z * Math.sin(ax), y * Math.sin(ax) + z * Math.cos(ax)];
  [x, z] = [x * Math.cos(ay) + z * Math.sin(ay), -x * Math.sin(ay) + z * Math.cos(ay)];
  [x, y] = [x * Math.cos(az) - y * Math.sin(az), x * Math.sin(az) + y * Math.cos(az)];
  return [x, y, z];
}
interface Xf { x: number; y: number; z: number; rx: number; ry: number; rz: number; sx: number; sy: number; sz: number }
const ID: Xf = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1 };
function pushTri(b: Buf, pts: V3[], nors: V3[], color: V3, par: [number, number, number, number]) {
  const base = b.pos.length / 3;
  pts.forEach((p, i) => { b.pos.push(p[0], p[1], p[2]); const n = nors[i]; const l = Math.hypot(n[0], n[1], n[2]) || 1; b.nor.push(n[0] / l, n[1] / l, n[2] / l); b.col.push(color[0], color[1], color[2]); b.par.push(par[0], par[1], par[2], par[3]); });
  (par[3] < 0.99 ? b.aidx : b.idx).push(base, base + 1, base + 2);
}
function pushMesh(b: Buf, verts: V3[], faces: number[][], xf: Xf, color: V3, par: [number, number, number, number], smooth = true) {
  const world = verts.map((v) => { const r = rot([v[0] * xf.sx, v[1] * xf.sy, v[2] * xf.sz], xf.rx, xf.ry, xf.rz); return [r[0] + xf.x, r[1] + xf.y, r[2] + xf.z] as V3; });
  const vnor: V3[] = verts.map(() => [0, 0, 0]);
  const tris: number[][] = [];
  for (const f of faces) for (let i = 1; i + 1 < f.length; i++) tris.push([f[0], f[i], f[i + 1]]);
  for (const t of tris) {
    const [a, c, d] = [world[t[0]], world[t[1]], world[t[2]]];
    const u: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w: V3 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n: V3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    t.forEach((vi) => { vnor[vi] = [vnor[vi][0] + n[0], vnor[vi][1] + n[1], vnor[vi][2] + n[2]]; });
    if (!smooth) pushTri(b, [a, c, d], [n, n, n], color, par);
  }
  if (smooth) for (const t of tris) pushTri(b, [world[t[0]], world[t[1]], world[t[2]]], [vnor[t[0]], vnor[t[1]], vnor[t[2]]], color, par);
}
function sphere(r: number, seg = 18, rings = 12): { v: V3[]; f: number[][] } {
  const v: V3[] = [], f: number[][] = [];
  for (let i = 0; i <= rings; i++) { const ph = i / rings * Math.PI; for (let j = 0; j < seg; j++) { const th = j / seg * Math.PI * 2; v.push([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)]); } }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, c = i * seg + (j + 1) % seg; f.push([a, c, c + seg, a + seg]); }
  return { v, f };
}
function box(sx: number, sy: number, sz: number): { v: V3[]; f: number[][] } {
  const x = sx / 2, y = sy / 2, z = sz / 2;
  return { v: [[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]], f: [[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]] };
}
function cyl(r1: number, r2: number, h: number, seg = 16): { v: V3[]; f: number[][] } {
  const v: V3[] = [], f: number[][] = [];
  for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2; v.push([Math.cos(a) * r1, -h / 2, Math.sin(a) * r1]); }
  for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2; v.push([Math.cos(a) * r2, h / 2, Math.sin(a) * r2]); }
  v.push([0, -h / 2, 0], [0, h / 2, 0]);
  for (let j = 0; j < seg; j++) { const n = (j + 1) % seg; f.push([j, n, n + seg, j + seg], [2 * seg, n, j], [2 * seg + 1, j + seg, n + seg]); }
  return { v, f };
}
function torus(R: number, r: number, seg = 22, ring = 12): { v: V3[]; f: number[][] } {
  const v: V3[] = [], f: number[][] = [];
  for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const a = i / seg * Math.PI * 2, c = j / ring * Math.PI * 2; v.push([(R + r * Math.cos(c)) * Math.cos(a), r * Math.sin(c), (R + r * Math.cos(c)) * Math.sin(a)]); }
  for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const a = i * ring + j, c = ((i + 1) % seg) * ring + j; f.push([a, c, c + (j + 1) % ring - j, a + (j + 1) % ring - j]); }
  return { v, f };
}
const capsule = (r: number, h: number) => sphere(r, 14, 10); // escala Y dá cápsula suave
function blobShadow(b: Buf, x: number, y: number, z: number, r: number) {
  const seg = 18; const c: V3 = [x, y, z];
  for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2, d = (j + 1) / seg * Math.PI * 2; pushTri(b, [c, [x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(d) * r, y, z + Math.sin(d) * r]], [[0,1,0],[0,1,0],[0,1,0]], [0.02, 0.05, 0.03], [1, 0, 0, 0.32]); }
}
const PAL: Record<string, { low: string; mid: string; high: string; rock: string; tree: string; trunk: string }> = {
  plains: { low: '#4d7c0f', mid: '#3f9e2c', high: '#7cb342', rock: '#8a8378', tree: '#1e6b2e', trunk: '#6b4423' },
  forest: { low: '#1b5e20', mid: '#2e7d32', high: '#558b2f', rock: '#757575', tree: '#14532d', trunk: '#5b3a1e' },
  mountains: { low: '#5b7a3a', mid: '#8d8577', high: '#f5f7fa', rock: '#6e675c', tree: '#1e6b2e', trunk: '#5b3a1e' },
  desert: { low: '#d9a441', mid: '#e8bc62', high: '#f2d492', rock: '#b07a3f', tree: '#3e8e4f', trunk: '#7a9a3a' },
  snow: { low: '#cfe3f5', mid: '#eef6fd', high: '#ffffff', rock: '#9db8cc', tree: '#1e5b34', trunk: '#5b3a1e' },
  island: { low: '#ecd28a', mid: '#43a047', high: '#2e7d32', rock: '#a1887f', tree: '#00897b', trunk: '#8d5a2b' },
  city: { low: '#4b5563', mid: '#6b7280', high: '#9ca3af', rock: '#374151', tree: '#2e7d32', trunk: '#6b4423' },
  canyon: { low: '#a85b24', mid: '#c47a35', high: '#e0a458', rock: '#8d4e22', tree: '#6b8e3a', trunk: '#7a4a21' },
  arena: { low: '#475569', mid: '#64748b', high: '#94a3b8', rock: '#334155', tree: '#64748b', trunk: '#475569' }, // v293
};

export interface RealisticStats { triangles: number; vertices: number; trees: number }
const staticCache = new Map<string, { buf: Buf; trees: number }>();
function buildStatic(p: Studio3DProject, quality: Quality3D): { buf: Buf; trees: number } {
  const w0 = normalizeWorld3D(p.world);
  const sceneKind277 = String((p as any).game?.logic?.blueprint?.sceneKind || '');
  const cacheKey = quality + sceneKind277 + JSON.stringify(w0);
  const hit = staticCache.get(cacheKey); if (hit) return hit;
  const b = newBuf(); const prof = qualityProfile(quality); const w = w0;
  const pal = PAL[w.environment] || PAL.plains; let trees = 0;
  if (w.enabled) {
    const view = Math.min(w.size, 44), half = view / 2, grid = prof.grid, step = view / grid;
    const heights: number[][] = [];
    for (let iz = 0; iz <= grid; iz++) { heights.push([]); for (let ix = 0; ix <= grid; ix++) heights[iz].push(terrainHeightAt(w, -half + ix * step, -half + iz * step)); }
    const low = hexRgb(pal.low), mid = hexRgb(pal.mid), high = hexRgb(pal.high), rock = hexRgb(pal.rock);
    for (let iz = 0; iz < grid; iz++) for (let ix = 0; ix < grid; ix++) {
      const x0 = -half + ix * step, z0 = -half + iz * step;
      const pts: V3[] = [[x0, heights[iz][ix], z0], [x0 + step, heights[iz][ix + 1], z0], [x0 + step, heights[iz + 1][ix + 1], z0 + step], [x0, heights[iz + 1][ix], z0 + step]];
      const nor = (gx: number, gz: number): V3 => { const e = step; const dx = terrainHeightAt(w, gx + e, gz) - terrainHeightAt(w, gx - e, gz); const dz = terrainHeightAt(w, gx, gz + e) - terrainHeightAt(w, gx, gz - e); return [-dx / (2 * e), 1, -dz / (2 * e)]; };
      const nors = pts.map((q) => nor(q[0], q[2]));
      const yAvg = pts.reduce((s, q) => s + q[1], 0) / 4;
      const slope = 1 - Math.abs(nors[0][1]) / (Math.hypot(nors[0][0], nors[0][1], nors[0][2]) || 1);
      let col = yAvg < -0.5 ? mixc(low, mid, Math.max(0, (yAvg + 1.6) / 1.1)) : mixc(mid, high, Math.min(1, (yAvg + 0.5) / 2.2));
      if (w.environment === 'city' && (Math.abs(x0 % 6) < step || Math.abs(z0 % 6) < step)) col = hexRgb('#2b3440');
      col = mixc(col, rock, Math.min(0.85, slope * 2.4));
      const vary = 0.94 + hash(w.seed + 7, ix, iz) * 0.12;
      col = [col[0] * vary, col[1] * vary, col[2] * vary];
      pushTri(b, [pts[0], pts[2], pts[1]], [nors[0], nors[2], nors[1]], col, [0.95, 0, 0, 1]);
      pushTri(b, [pts[0], pts[3], pts[2]], [nors[0], nors[3], nors[2]], col, [0.95, 0, 0, 1]);
    }
    // Água suave com especular (nunca na arena FPS fechada).
    const wy = waterY(w);
    if (w.environment !== 'arena') { // v293
      pushTri(b, [[-half, wy, -half], [half, wy, half], [half, wy, -half]], [[0,1,0],[0,1,0],[0,1,0]], hexRgb('#1d7fb8'), [0.12, 0.1, 0.05, 0.72]);
      pushTri(b, [[-half, wy, -half], [-half, wy, half], [half, wy, half]], [[0,1,0],[0,1,0],[0,1,0]], hexRgb('#1d7fb8'), [0.12, 0.1, 0.05, 0.72]);
    }
    // Árvores/rochas/prédios determinísticos fundidos.
    const treeC = hexRgb(pal.tree), trunkC = hexRgb(pal.trunk);
    for (let i = 0; i < prof.trees * 3 && trees < prof.trees && w.environment !== 'arena'; i++) { // v293 arena sem árvores
      const gx = Math.floor(hash(w.seed + 31, i, 3) * 60) - 30, gz = Math.floor(hash(w.seed + 37, i, 5) * 60) - 30;
      const x = gx * 0.72 + hash(w.seed, i, 1) * 0.4, z = gz * 0.72 + hash(w.seed, i, 2) * 0.4;
      if (Math.hypot(x, z) < 4.4 || Math.abs(x) > half - 1 || Math.abs(z) > half - 1) continue;
      if (sceneKind277==='sports' && Math.abs(x)<=9.5 && z>=-19.5 && z<=7.5) continue; // v277 campo sem arvores
      const y = terrainHeightAt(w, x, z); if (y < wy + 0.05) continue;
      if (hash(w.seed + 91, i, 9) > 0.25 + w.treeDensity * 0.75) continue;
      trees++;
      if (w.environment === 'city') {
        const bh = 1.6 + hash(w.seed, i, 7) * 4.2; const cols = ['#7dd3fc', '#fbbf24', '#c4b5fd', '#6ee7b7', '#f9a8d4'];
        const m = box(1.15, bh, 1.15); pushMesh(b, m.v, m.f, { ...ID, x, y: y + bh / 2, z, ry: hash(w.seed, i, 8) * 20 }, hexRgb(cols[i % cols.length]), [0.35, 0.25, 0.02, 1], false);
      } else if (w.environment === 'desert' || w.environment === 'canyon') {
        const m = cyl(0.14, 0.17, 1.15, 10); pushMesh(b, m.v, m.f, { ...ID, x, y: y + 0.55, z }, treeC, [0.8, 0, 0, 1]);
        const arm = cyl(0.09, 0.09, 0.55, 8); pushMesh(b, arm.v, arm.f, { ...ID, x: x + 0.24, y: y + 0.72, z, rz: -38 }, treeC, [0.8, 0, 0, 1]);
      } else {
        const s = 0.8 + hash(w.seed, i, 6) * 0.7;
        const tr = cyl(0.09 * s, 0.13 * s, 0.85 * s, 8); pushMesh(b, tr.v, tr.f, { ...ID, x, y: y + 0.42 * s, z }, trunkC, [0.9, 0, 0, 1]);
        if (w.environment === 'island') { const cr = sphere(0.62 * s, 12, 8); pushMesh(b, cr.v, cr.f, { ...ID, x, y: y + 1.35 * s, z, sy: 0.55 }, treeC, [0.85, 0, 0, 1]); }
        else { for (let k = 0; k < 3; k++) { const cone = cyl(0.02, (0.62 - k * 0.16) * s, 0.95 * s, 12); pushMesh(b, cone.v, cone.f, { ...ID, x, y: y + (0.95 + k * 0.52) * s, z }, mixc(treeC, hexRgb('#4caf50'), k * 0.16), [0.85, 0, 0, 1]); } }
      }
      blobShadow(b, x, y + 0.03, z, w.environment === 'city' ? 0.95 : 0.62);
    }
    for (let i = 0; i < 42 && w.environment !== 'arena'; i++) { // v293 arena sem rochas genéricas
      const x = (hash(w.seed + 51, i, 1) - 0.5) * view * 0.92, z = (hash(w.seed + 53, i, 2) - 0.5) * view * 0.92;
      if (Math.hypot(x, z) < 3.6) continue; const y = terrainHeightAt(w, x, z); if (y < wy) continue;
      const m = sphere(0.22 + hash(w.seed, i, 3) * 0.34, 10, 7);
      pushMesh(b, m.v, m.f, { ...ID, x, y: y + 0.1, z, ry: i * 37, sy: 0.68 }, rock, [0.92, 0.02, 0, 1]);
    }
  }
  const out = { buf: b, trees }; staticCache.clear(); staticCache.set(cacheKey, out); return out;
}
export interface RealisticSceneParts {
  staticBuf: Buf; staticKey: string; dynamicBuf: Buf;
  stats: RealisticStats; sprites: Array<{ o: Object3D; x: number; y: number; z: number }>;
}
/** v207 cena em partes: estático (terreno/árvores) reutilizável em buffers
 * persistentes; dinâmico (objetos) pequeno e reenviado por frame. Antes
 * copiava-se o buffer estático inteiro + recriavam-se programas/buffers GL
 * a cada frame. */
export function buildRealisticSceneParts(p: Studio3DProject, frame: number, quality: Quality3D): RealisticSceneParts {
  const w = normalizeWorld3D(p.world);
  const stat = buildStatic(p, quality);
  const b: Buf = newBuf();
  const trees = stat.trees; const sprites: Array<{ o: Object3D; x: number; y: number; z: number }> = [];
  for (const o of p.objects.filter((x) => x.visible && !(w.enabled && x.kind === 'plane'))) {
    const t = transformAtFrame(o, frame, p.fps);
    const xf: Xf = { x: t.x, y: t.y, z: t.z, rx: t.rx, ry: t.ry, rz: t.rz, sx: t.sx, sy: t.sy, sz: t.sz };
    const col = hexRgb(o.color); const par: [number, number, number, number] = [o.roughness ?? 0.55, o.metallic ?? 0.1, o.emissive ?? 0, o.opacity ?? 1];
    const groundY = w.enabled ? terrainHeightAt(w, t.x, t.z) : -1.05;
    blobShadow(b, t.x, groundY + 0.04, t.z, 0.72 * Math.max(t.sx, t.sz));
    if (o.kind === 'sprite') { sprites.push({ o, x: t.x, y: t.y, z: t.z }); const m = box(Math.max(0.4, t.sx), Math.max(0.6, t.sy), 0.07); pushMesh(b, m.v, m.f, { ...xf, rx: 0, rz: 0 }, col, [0.8, 0, 0, 0.25], false); continue; }
    if (o.kind === 'glb' && o.glb?.positions?.length) {
      // v207 passagem única com cor por vértice (aCol): antes agrupava por
      // cor e pushMesh transformava TODOS os vértices por cada cor.
      const prepared = preparedGlb(o.glb, o.color);
      const world = prepared.verts.map((v) => { const r = rot([v[0] * xf.sx, v[1] * xf.sy, v[2] * xf.sz], xf.rx, xf.ry, xf.rz); return [r[0] + xf.x, r[1] + xf.y, r[2] + xf.z] as V3; });
      const worldNor = prepared.normals.map((n) => rot(n, xf.rx, xf.ry, xf.rz));
      for (let t = 0; t < prepared.tris.length; t++) {
        const [ia, ib, ic] = prepared.tris[t];
        pushTri(b, [world[ia], world[ib], world[ic]], [worldNor[ia], worldNor[ib], worldNor[ic]], prepared.colors[t], par);
      }
      continue;
    }
    if (o.kind === 'character') {
      const swing = (o.animation === 'walk' || o.animation === 'run') ? Math.sin(t.phase * (o.animation === 'run' ? 3.2 : 2)) * (o.animation === 'run' ? 0.55 : 0.38) : o.animation === 'dance' ? Math.sin(t.phase * 2) * 0.4 : 0;
      const skin = hexRgb('#e8b58c'), pants = hexRgb('#26324a'), hair = hexRgb('#3b2a20'), shoe = hexRgb('#f3f4f6');
      const part = (m: { v: V3[]; f: number[][] }, px: number, py: number, pz: number, c: V3, rx = 0, rz = 0, sy = 1) => {
        const local = rot([px, py, pz], t.rx, t.ry, t.rz);
        pushMesh(b, m.v, m.f, { x: t.x + local[0] * t.sx, y: t.y + local[1] * t.sy, z: t.z + local[2] * t.sz, rx: t.rx + rx, ry: t.ry, rz: t.rz + rz, sx: t.sx, sy: t.sy * sy, sz: t.sz }, c, [0.72, 0.02, 0, par[3]]);
      };
      part(capsule(0.21, 0.6), 0, 0.08, 0, col, 0, 0, 1.65); // torso suave
      part(sphere(0.235, 18, 13), 0, 0.72, 0, skin);
      part(sphere(0.245, 18, 10), 0, 0.79, -0.035, hair, 0, 0, 0.72);
      part(capsule(0.085, 0.4), -0.31, 0.12, 0, col, swing * 52, 14, 2.1);
      part(capsule(0.085, 0.4), 0.31, 0.12, 0, col, o.animation === 'wave' ? -165 : -swing * 52, o.animation === 'wave' ? -18 : -14, 2.1);
      part(capsule(0.105, 0.45), -0.14, -0.52, 0, pants, -swing * 48, 0, 2.2);
      part(capsule(0.105, 0.45), 0.14, -0.52, 0, pants, swing * 48, 0, 2.2);
      part(box(0.17, 0.09, 0.3), -0.14, -0.98, 0.05, shoe); part(box(0.17, 0.09, 0.3), 0.14, -0.98, 0.05, shoe);
      continue;
    }
    if (o.kind === 'ball') {
      const m = sphere(0.52, 24, 17); pushMesh(b, m.v, m.f, xf, col, [0.42, 0.05, par[2], par[3]]);
      const eye = sphere(0.055, 10, 8);
      [-0.16, 0.16].forEach((ex) => { const l = rot([ex, 0.13, 0.49], t.rx, t.ry, t.rz); pushMesh(b, eye.v, eye.f, { ...ID, x: t.x + l[0], y: t.y + l[1], z: t.z + l[2] }, hexRgb('#111827'), [0.3, 0, 0, 1]); });
      continue;
    }
    const geo = o.kind === 'sphere' ? sphere(0.52, 24, 17) : o.kind === 'cylinder' ? cyl(0.42, 0.42, 1.05, 22) : o.kind === 'cone' ? cyl(0.55, 0.02, 1.15, 22) : o.kind === 'torus' ? torus(0.42, 0.17) : o.kind === 'capsule' ? capsule(0.34, 0.7) : o.kind === 'plane' ? box(1, 0.06, 1) : box(0.95, 0.95, 0.95);
    pushMesh(b, geo.v, geo.f, o.kind === 'capsule' ? { ...xf, sy: xf.sy * 1.9 } : xf, col, par, o.kind !== 'cube' && o.kind !== 'plane');
  }
  const stats = {
    triangles: (stat.buf.idx.length + stat.buf.aidx.length + b.idx.length + b.aidx.length) / 3,
    vertices: (stat.buf.pos.length + b.pos.length) / 3, trees,
  };
  return { staticBuf: stat.buf, staticKey: quality + JSON.stringify(w), dynamicBuf: b, stats, sprites };
}
export function buildRealisticScene(p: Studio3DProject, frame: number, quality: Quality3D): { buf: Buf; stats: RealisticStats; sprites: Array<{ o: Object3D; x: number; y: number; z: number }> } {
  const parts = buildRealisticSceneParts(p, frame, quality);
  const st = parts.staticBuf, dy = parts.dynamicBuf, vOff = st.pos.length / 3;
  const buf: Buf = {
    pos: [...st.pos, ...dy.pos], nor: [...st.nor, ...dy.nor], col: [...st.col, ...dy.col], par: [...st.par, ...dy.par],
    idx: [...st.idx, ...dy.idx.map((i) => i + vOff)], aidx: [...st.aidx, ...dy.aidx.map((i) => i + vOff)],
  };
  return { buf, stats: parts.stats, sprites: parts.sprites };
}
// Cache local do GLB: vértices/normais suaves/cores por face calculados 1×.
interface PreparedGlb { verts: V3[]; normals: V3[]; tris: Array<[number, number, number]>; colors: V3[] }
const preparedGlbCache = new WeakMap<object, Map<string, PreparedGlb>>();
function preparedGlb(glb: NonNullable<Object3D['glb']>, fallback: string): PreparedGlb {
  let byFb = preparedGlbCache.get(glb);
  if (!byFb) { byFb = new Map(); preparedGlbCache.set(glb, byFb); }
  const hit = byFb.get(fallback); if (hit) return hit;
  const verts: V3[] = [];
  for (let i = 0; i + 2 < glb.positions.length; i += 3) verts.push([glb.positions[i], glb.positions[i + 1], glb.positions[i + 2]]);
  const normals: V3[] = verts.map(() => [0, 0, 0]);
  const tris: Array<[number, number, number]> = []; const colors: V3[] = [];
  for (let t = 0, fi = 0; t + 2 < glb.indices.length; t += 3, fi++) {
    const [a, c, d] = [glb.indices[t], glb.indices[t + 1], glb.indices[t + 2]];
    if (!verts[a] || !verts[c] || !verts[d] || a === c || c === d || a === d) continue;
    const u: V3 = [verts[c][0] - verts[a][0], verts[c][1] - verts[a][1], verts[c][2] - verts[a][2]];
    const wv: V3 = [verts[d][0] - verts[a][0], verts[d][1] - verts[a][1], verts[d][2] - verts[a][2]];
    const n: V3 = [u[1] * wv[2] - u[2] * wv[1], u[2] * wv[0] - u[0] * wv[2], u[0] * wv[1] - u[1] * wv[0]];
    for (const vi of [a, c, d]) normals[vi] = [normals[vi][0] + n[0], normals[vi][1] + n[1], normals[vi][2] + n[2]];
    tris.push([a, c, d]); colors.push(hexRgb(glb.faceColors[fi] || fallback));
  }
  const out = { verts, normals, tris, colors };
  byFb.set(fallback, out);
  return out;
}

const VS = `attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCol; attribute vec4 aPar;
uniform mat4 uMVP; varying vec3 vPos; varying vec3 vNor; varying vec3 vCol; varying vec4 vPar;
void main(){ vPos=aPos; vNor=aNor; vCol=aCol; vPar=aPar; gl_Position=uMVP*vec4(aPos,1.0); }`;
const FS = `precision mediump float; varying vec3 vPos; varying vec3 vNor; varying vec3 vCol; varying vec4 vPar;
uniform vec3 uCam; uniform float uFog; uniform float uTime;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
void main(){
 vec3 N=normalize(vNor); vec3 L=normalize(vec3(-0.45,0.82,0.35)); vec3 V=normalize(uCam-vPos);
 float diff=max(dot(N,L),0.0);
 vec3 hemi=mix(vec3(0.32,0.30,0.26),vec3(0.62,0.74,0.92),N.y*0.5+0.5);
 vec3 H=normalize(L+V); float spec=pow(max(dot(N,H),0.0),mix(90.0,8.0,vPar.x))*(1.0-vPar.x)*(0.25+vPar.y*0.9);
 float fres=pow(1.0-max(dot(N,V),0.0),3.0)*0.18;
 vec3 base=pow(vCol,vec3(2.2));
 vec3 col=base*(hemi*0.75+diff*vec3(1.25,1.12,0.92))*(1.0-vPar.y*0.35)+spec*vec3(1.0,0.96,0.88)+fres*vec3(0.55,0.7,0.95)+base*vPar.z*1.6;
 float d=length(uCam-vPos); float f=1.0-exp(-d*d/(uFog*uFog));
 col=mix(col,vec3(0.62,0.76,0.90),clamp(f,0.0,0.92));
 col=aces(col*1.15); col=pow(col,vec3(0.4545));
 gl_FragColor=vec4(col,vPar.w);
}`;
const SKY_VS = `attribute vec2 aP; varying vec2 vP; void main(){ vP=aP; gl_Position=vec4(aP,0.999,1.0); }`;
const SKY_FS = `precision mediump float; varying vec2 vP; uniform float uTime;
// v204: ceu a serio (azul, horizonte, sol, nuvens). smoothstep com
// edge0>edge1 e comportamento indefinido no GLSL e dava ceu preto no Android.
void main(){ float h=clamp(vP.y*0.5+0.5,0.0,1.0);
 vec3 col=mix(vec3(0.90,0.96,1.0),vec3(0.36,0.64,0.92),smoothstep(0.35,0.75,h));
 col=mix(col,vec3(0.10,0.38,0.82),smoothstep(0.72,1.0,h));
 vec2 sun=vec2(0.58,0.66); float d=length(vec2((vP.x-sun.x)*1.25,vP.y-sun.y));
 col+=vec3(1.0,0.86,0.55)*pow(max(0.0,1.0-d),10.0)*0.75;
 col=mix(col,vec3(1.0,0.97,0.86),1.0-smoothstep(0.055,0.085,d));
 float cloud=sin(vP.x*6.0+uTime*0.015+sin(vP.y*9.0)*1.4)*sin(vP.y*13.0-0.8);
 float cloud2=sin(vP.x*11.0-uTime*0.01)*sin(vP.y*22.0+2.0);
 col=mix(col,vec3(1.0),smoothstep(0.62,0.97,cloud)*0.28*smoothstep(0.42,0.72,h));
 col=mix(col,vec3(1.0),smoothstep(0.78,0.99,cloud2)*0.16*smoothstep(0.5,0.85,h));
 gl_FragColor=vec4(col,1.0); }`;

const TEX_VS = `attribute vec3 aPos; attribute vec2 aUv; uniform mat4 uMVP; varying vec2 vUv; void main(){ vUv=aUv; gl_Position=uMVP*vec4(aPos,1.0); }`;
const TEX_FS = `precision mediump float; varying vec2 vUv; uniform sampler2D uTex; void main(){ vec4 c=texture2D(uTex,vUv); if(c.a<0.04) discard; gl_FragColor=c; }`;
const imgCache = new Map<string, HTMLImageElement>();
function mat4Mul(a: number[], b: number[]): number[] { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; }
function perspective(fov: number, asp: number, near: number, far: number): number[] { const f = 1 / Math.tan(fov / 2); return [f / asp,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0]; }
function lookAt(eye: V3, center: V3): number[] {
  const z: V3 = [eye[0]-center[0], eye[1]-center[1], eye[2]-center[2]]; const zl = Math.hypot(...z) || 1; const zz: V3 = [z[0]/zl, z[1]/zl, z[2]/zl];
  const x: V3 = [zz[2], 0, -zz[0]]; const xl = Math.hypot(...x) || 1; const xx: V3 = [x[0]/xl, 0, x[2]/xl];
  const yy: V3 = [zz[1]*xx[2]-zz[2]*xx[1], zz[2]*xx[0]-zz[0]*xx[2], zz[0]*xx[1]-zz[1]*xx[0]];
  return [xx[0],yy[0],zz[0],0, xx[1],yy[1],zz[1],0, xx[2],yy[2],zz[2],0, -(xx[0]*eye[0]+xx[1]*eye[1]+xx[2]*eye[2]), -(yy[0]*eye[0]+yy[1]*eye[1]+yy[2]*eye[2]), -(zz[0]*eye[0]+zz[1]*eye[1]+zz[2]*eye[2]), 1];
}

interface GlState {
  gl: WebGLRenderingContext; sky: WebGLProgram; main: WebGLProgram; tex: WebGLProgram; skyB: WebGLBuffer;
  staticKey: string; staticB: WebGLBuffer[]; staticIdx: number; staticAidx: number;
  dynB: WebGLBuffer[]; spriteB: WebGLBuffer; textures: Map<string, WebGLTexture>;
}
export function RealisticViewport({ project, frame, camera, quality, imageById, onStats, focusId }: {
  project: Studio3DProject; frame: number; camera: Camera3D; quality: Quality3D; focusId?: string | null;
  imageById: Map<string, string>; onStats?: (s: RealisticStats) => void;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const glRef = useRef<GlState | null>(null);
  const [failed, setFailed] = useState(false);
  const [, setImgTick] = useState(0);
  const [, setResizeTick] = useState(0);
  const statsRef = useRef('');
  // v207 ResizeObserver: rodar/redimensionar redesenha com aspeto certo mesmo
  // com a animação pausada (antes só quando frame/projeto mudava).
  useEffect(() => {
    const canvas = ref.current; if (!canvas || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setResizeTick((v) => v + 1));
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);
  useEffect(() => () => {
    const st = glRef.current; if (!st) return;
    [...st.staticB, ...st.dynB, st.skyB, st.spriteB].forEach((b) => st.gl.deleteBuffer(b));
    st.textures.forEach((t) => st.gl.deleteTexture(t));
    [st.sky, st.main, st.tex].forEach((pr) => st.gl.deleteProgram(pr));
    glRef.current = null;
  }, []);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const prof = qualityProfile(quality);
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    // Aspeto preservado: escala única com tetos, sem mínimos que esticavam.
    const scale = Math.min(prof.dpr, window.devicePixelRatio || 1, 1600 / rect.width, 1400 / rect.height);
    const cw = Math.max(2, Math.round(rect.width * scale)), ch = Math.max(2, Math.round(rect.height * scale));
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;
    let st = glRef.current;
    if (!st) {
      const gl = (canvas.getContext('webgl', { antialias: true, alpha: false }) || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
      if (!gl) { setFailed(true); return; }
      gl.getExtension('OES_element_index_uint');
      const compile = (type: number, src: string) => { const sh = gl.createShader(type)!; gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
      const prog = (vs: string, fs: string) => { const pr = gl.createProgram()!; gl.attachShader(pr, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); return pr; };
      const skyB = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, skyB);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      st = {
        gl, sky: prog(SKY_VS, SKY_FS), main: prog(VS, FS), tex: prog(TEX_VS, TEX_FS), skyB,
        staticKey: '', staticB: [], staticIdx: 0, staticAidx: 0,
        dynB: Array.from({ length: 6 }, () => gl.createBuffer()!), spriteB: gl.createBuffer()!,
        textures: new Map(),
      };
      glRef.current = st;
    }
    const { gl, sky, main } = st;
    const parts = buildRealisticSceneParts(project, frame, quality);
    const { stats, sprites } = parts;
    const key = `${stats.triangles}-${stats.trees}-${quality}`;
    if (statsRef.current !== key) { statsRef.current = key; onStats?.(stats); }
    const upload = (bo: WebGLBuffer, data: number[], target: number, usage: number) => {
      gl.bindBuffer(target, bo);
      gl.bufferData(target, target === gl.ARRAY_BUFFER ? new Float32Array(data) : new Uint32Array(data), usage);
    };
    if (st.staticKey !== parts.staticKey) {
      st.staticB.forEach((b) => gl.deleteBuffer(b));
      st.staticB = Array.from({ length: 6 }, () => gl.createBuffer()!);
      const b = parts.staticBuf;
      upload(st.staticB[0], b.pos, gl.ARRAY_BUFFER, gl.STATIC_DRAW);
      upload(st.staticB[1], b.nor, gl.ARRAY_BUFFER, gl.STATIC_DRAW);
      upload(st.staticB[2], b.col, gl.ARRAY_BUFFER, gl.STATIC_DRAW);
      upload(st.staticB[3], b.par, gl.ARRAY_BUFFER, gl.STATIC_DRAW);
      upload(st.staticB[4], b.idx, gl.ELEMENT_ARRAY_BUFFER, gl.STATIC_DRAW);
      upload(st.staticB[5], b.aidx, gl.ELEMENT_ARRAY_BUFFER, gl.STATIC_DRAW);
      st.staticIdx = b.idx.length; st.staticAidx = b.aidx.length;
      st.staticKey = parts.staticKey;
    }
    const dyn = parts.dynamicBuf;
    upload(st.dynB[0], dyn.pos, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    upload(st.dynB[1], dyn.nor, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    upload(st.dynB[2], dyn.col, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    upload(st.dynB[3], dyn.par, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    upload(st.dynB[4], dyn.idx, gl.ELEMENT_ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    upload(st.dynB[5], dyn.aidx, gl.ELEMENT_ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.55, 0.76, 0.95, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.useProgram(sky);
    const sp = gl.getAttribLocation(sky, 'aP'); gl.bindBuffer(gl.ARRAY_BUFFER, st.skyB); gl.enableVertexAttribArray(sp); gl.vertexAttribPointer(sp, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(gl.getUniformLocation(sky, 'uTime'), frame / Math.max(1, project.fps));
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(sp);
    const player = project.objects.find((o) => o.id === focusId) || project.objects.find((o) => o.role === 'player');
    const target: V3 = player ? [player.x, player.y + 0.25, player.z] : [0, 0.2, 0];
    const focusH = player?.glb?.bounds?.[1] || 1.9;
    const focusW = player?.glb?.bounds?.[0] || 1.4;
    const aspect = canvas.width / Math.max(1, canvas.height);
    const { vfov, dist } = realisticCameraFraming(aspect, camera.zoom, focusH, focusW);
    const yaw = camera.yaw * Math.PI / 180, pitch = Math.max(-0.2, camera.pitch * Math.PI / 180);
    const eye: V3 = [target[0] + Math.sin(yaw) * Math.cos(pitch) * dist, target[1] + Math.sin(pitch) * dist, target[2] + Math.cos(yaw) * Math.cos(pitch) * dist];
    const mvp = mat4Mul(perspective(vfov, aspect, 0.1, 140), lookAt(eye, target));
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.useProgram(main);
    const attr = (name: string, bo: WebGLBuffer, size: number) => { const loc = gl.getAttribLocation(main, name); gl.bindBuffer(gl.ARRAY_BUFFER, bo); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); };
    gl.uniformMatrix4fv(gl.getUniformLocation(main, 'uMVP'), false, mvp);
    gl.uniform3f(gl.getUniformLocation(main, 'uCam'), eye[0], eye[1], eye[2]);
    gl.uniform1f(gl.getUniformLocation(main, 'uFog'), prof.fog);
    gl.uniform1f(gl.getUniformLocation(main, 'uTime'), frame / Math.max(1, project.fps));
    const drawBuf = (buffers: WebGLBuffer[], idxLen: number, aidxLen: number) => {
      attr('aPos', buffers[0], 3); attr('aNor', buffers[1], 3); attr('aCol', buffers[2], 3); attr('aPar', buffers[3], 4);
      gl.disable(gl.BLEND); gl.depthMask(true);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[4]); gl.drawElements(gl.TRIANGLES, idxLen, gl.UNSIGNED_INT, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[5]); gl.drawElements(gl.TRIANGLES, aidxLen, gl.UNSIGNED_INT, 0);
      gl.depthMask(true);
    };
    drawBuf(st.staticB, st.staticIdx, st.staticAidx);
    drawBuf(st.dynB, dyn.idx.length, dyn.aidx.length);
    if (sprites.length) {
      const texProg = st.tex; gl.useProgram(texProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(texProg, 'uMVP'), false, mvp);
      const fwd: V3 = [target[0] - eye[0], 0, target[2] - eye[2]]; const fl = Math.hypot(fwd[0], fwd[2]) || 1;
      const right: V3 = [-fwd[2] / fl, 0, fwd[0] / fl];
      for (const spr of sprites) {
        const url = (spr.o.galleryId ? imageById.get(spr.o.galleryId) : '') || spr.o.imageUrl || '';
        if (!url) continue;
        let img = imgCache.get(url);
        if (!img) {
          if (imgCache.size > 40) imgCache.delete(imgCache.keys().next().value as string);
          img = new Image(); if (/^https?:\/\//i.test(url)) img.crossOrigin = 'anonymous';
          img.onload = () => setImgTick((v) => v + 1); img.src = url; imgCache.set(url, img);
        }
        if (!img.complete || !img.naturalWidth) continue;
        // Aspeto real da imagem dentro da caixa sx×sy (sem esticar).
        const ratio = img.naturalWidth / img.naturalHeight;
        let w2 = Math.max(0.4, spr.o.sx) / 2, h2 = Math.max(0.6, spr.o.sy) / 2;
        if (w2 / h2 > ratio) w2 = h2 * ratio; else h2 = w2 / ratio;
        const corner = (a: number, c: number): number[] => [spr.x + right[0] * a * w2, spr.y + c * h2, spr.z + right[2] * a * w2];
        const verts = new Float32Array([...corner(-1, -1), 0, 1, ...corner(1, -1), 1, 1, ...corner(1, 1), 1, 0, ...corner(-1, -1), 0, 1, ...corner(1, 1), 1, 0, ...corner(-1, 1), 0, 0]);
        gl.bindBuffer(gl.ARRAY_BUFFER, st.spriteB); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW);
        const lp = gl.getAttribLocation(texProg, 'aPos'), lu = gl.getAttribLocation(texProg, 'aUv');
        gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, 20, 0);
        gl.enableVertexAttribArray(lu); gl.vertexAttribPointer(lu, 2, gl.FLOAT, false, 20, 12);
        let tex = st.textures.get(url);
        if (!tex) {
          tex = gl.createTexture()!;
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); st.textures.set(url, tex); }
          catch { gl.deleteTexture(tex); tex = undefined; /* CORS: fica placeholder */ }
        } else gl.bindTexture(gl.TEXTURE_2D, tex);
        if (tex) gl.drawArrays(gl.TRIANGLES, 0, 6);
        gl.disableVertexAttribArray(lp); gl.disableVertexAttribArray(lu);
      }
    }
  });
  if (failed) return <div className="w-full h-[min(62dvh,128vw)] lg:h-[78dvh] rounded-xl bg-zinc-900 grid place-items-center p-4 text-center text-sm text-zinc-300">WebGL indisponível neste browser — usa o modo Voxel.</div>;
  return <canvas ref={ref} aria-label="Viewport realista WebGL: arrasta para orbitar, pinça para zoom" className="w-full h-[min(62dvh,128vw)] lg:h-[78dvh] rounded-xl touch-none cursor-grab active:cursor-grabbing" />;
}
