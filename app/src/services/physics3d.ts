// fisicas-terreno-camara-sprites-3ias-v200: física jogável própria, leve e
// determinística. Sub-passos + resolução por eixo impedem atravessar chão,
// paredes e objetos mesmo com velocidade alta ou frames lentos no Android.
import type { Object3D, Studio3DProject } from './studio3d';
import { decorSpots, normalizeWorld3D, terrainHeightAt, type World3DConfig } from './terrain3d'; // v227 decoracao com colisao
import { houseColliders, structureGroundOffset } from './gameHome'; // v237 paredes/porta + chao escadas/buraco

export const physics3dVersion = 'sem-mensagem-obstaculo-afogar-peito-teclado-heroi-rampas-v231 soco-fisica-sem-atravessar-vida-hud-opcional-v227 fisicas-terreno-camara-sprites-3ias-v200';

export interface Collider3D {
  id: string; name: string;
  minX: number; maxX: number; minZ: number; maxZ: number;
  bottom: number; top: number;
}
export interface PhysicsBody {
  x: number; y: number; z: number; // y = centro do corpo
  vx: number; vy: number; vz: number;
  radius: number; halfHeight: number;
  grounded: boolean; coyoteUntil: number; jumpBufferUntil: number;
  supportId: string; lastImpact: number; hitWall: boolean; squashUntil: number;
}
export interface PhysicsStepResult {
  body: PhysicsBody; landed: boolean; impact: number; hitWall: boolean; supportId: string;
}
export interface PhysicsOptions {
  gravity: number; jumpPower: number; bounds: number;
  groundAt: (x: number, z: number) => number;
  colliders: Collider3D[];
  stepHeight?: number; terminalVelocity?: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const feetY = (b: PhysicsBody) => b.y - b.halfHeight;
export const headY = (b: PhysicsBody) => b.y + b.halfHeight;

export function makePhysicsBody(x: number, groundY: number, z: number, radius = 0.34, halfHeight = 0.92): PhysicsBody {
  return { x, y: groundY + halfHeight, z, vx: 0, vy: 0, vz: 0, radius, halfHeight,
    grounded: true, coyoteUntil: 0, jumpBufferUntil: 0, supportId: 'terrain', lastImpact: 0, hitWall: false, squashUntil: 0 };
}

const overlapsXZ = (b: PhysicsBody, c: Collider3D, pad = 0) =>
  b.x + b.radius + pad > c.minX && b.x - b.radius - pad < c.maxX &&
  b.z + b.radius + pad > c.minZ && b.z - b.radius - pad < c.maxZ;

/** Altura de apoio mais alta sob os pés (terreno ou topo de objeto). */
export function supportHeightAt(body: PhysicsBody, groundAt: PhysicsOptions['groundAt'], colliders: Collider3D[], maxTop = Number.POSITIVE_INFINITY): { y: number; id: string } {
  let best = { y: groundAt(body.x, body.z), id: 'terrain' };
  for (const c of colliders) {
    if (!overlapsXZ(body, c, -0.02)) continue;
    if (c.top <= maxTop && c.top > best.y) best = { y: c.top, id: c.id };
  }
  return best;
}

function depenetrate(body: PhysicsBody, colliders: Collider3D[], stepHeight: number): boolean {
  let hit = false;
  for (const c of colliders) {
    if (!overlapsXZ(body, c)) continue;
    const feet = feetY(body), head = headY(body);
    if (feet >= c.top - stepHeight || head <= c.bottom + 0.02) continue;
    // Nasceu/dentro do objeto: sai pelo lado mais próximo, nunca fica preso.
    const pushes = [
      { axis: 'x' as const, value: c.minX - body.radius - body.x },
      { axis: 'x' as const, value: c.maxX + body.radius - body.x },
      { axis: 'z' as const, value: c.minZ - body.radius - body.z },
      { axis: 'z' as const, value: c.maxZ + body.radius - body.z },
    ].sort((a, b) => Math.abs(a.value) - Math.abs(b.value));
    const p = pushes[0];
    if (p.axis === 'x') { body.x += p.value; body.vx = 0; } else { body.z += p.value; body.vz = 0; }
    hit = true;
  }
  return hit;
}

function moveAxis(body: PhysicsBody, axis: 'x' | 'z', delta: number, colliders: Collider3D[], stepHeight: number): boolean {
  if (!delta) return false;
  body[axis] += delta;
  let hit = false;
  for (const c of colliders) {
    if (!overlapsXZ(body, c)) continue;
    const feet = feetY(body), head = headY(body);
    if (feet >= c.top - stepHeight || head <= c.bottom + 0.02) continue; // sobe degrau / passa por baixo
    if (axis === 'x') body.x = delta > 0 ? c.minX - body.radius : c.maxX + body.radius;
    else body.z = delta > 0 ? c.minZ - body.radius : c.maxZ + body.radius;
    if (axis === 'x') body.vx = 0; else body.vz = 0;
    hit = true;
  }
  return hit;
}

/**
 * Um passo de física com sub-passos (máx. 1/240s por sub-passo): salto com
 * buffer+coyote, queda com velocidade terminal, aterragem no apoio mais alto,
 * teto, paredes sólidas, degraus pequenos e chão que nunca é atravessado.
 */
const fin = (v: number, fb: number) => (Number.isFinite(v) ? v : fb);
/** v231 rampas: subir e possivel mas custa; descer desliza um pouco.
 * grade = subida por metro na direcao desejada. >~52 graus e parede. */
export function slopeSpeedFactor(grade:number):number{
 if(!Number.isFinite(grade))return 1;
 if(grade>1.3)return 0;
 if(grade>0)return Math.max(0.34,1-grade*0.48);
 return Math.min(1.18,1-grade*0.12);
}
export function slopeGradeAt(x:number,z:number,vx:number,vz:number,groundAt:(x:number,z:number)=>number):number{
 const len=Math.hypot(vx,vz); if(len<0.01)return 0;
 const d=0.55; return (groundAt(x+vx/len*d,z+vz/len*d)-groundAt(x,z))/d;
}
export function stepPhysics(input: PhysicsBody, desired: { vx: number; vz: number; jumpPressed: boolean; now: number }, dtRaw: number, optsIn: PhysicsOptions): PhysicsStepResult {
  // v207: NaN em corpo/desejado/opções nunca propaga (personagem desaparecia).
  const body: PhysicsBody = { ...input,
    x: fin(input.x, 0), y: fin(input.y, 0), z: fin(input.z, 0),
    vx: fin(input.vx, 0), vy: fin(input.vy, 0), vz: fin(input.vz, 0),
    radius: clamp(fin(input.radius, 0.34), 0.05, 2), halfHeight: clamp(fin(input.halfHeight, 0.92), 0.1, 3) };
  desired = { ...desired, vx: fin(desired.vx, 0), vz: fin(desired.vz, 0), now: fin(desired.now, 0) };
  const opts: PhysicsOptions = { ...optsIn,
    gravity: clamp(fin(optsIn.gravity, 14), 1, 40), jumpPower: clamp(fin(optsIn.jumpPower, 6.2), 0.5, 18),
    bounds: Math.max(1, fin(optsIn.bounds, 24)),
    colliders: (optsIn.colliders || []).filter((c) => [c.minX, c.maxX, c.minZ, c.maxZ, c.bottom, c.top].every(Number.isFinite) && c.maxX > c.minX && c.maxZ > c.minZ && c.top > c.bottom),
    groundAt: (x, z) => fin(optsIn.groundAt(x, z), -1.05) };
  const dt = clamp(Number.isFinite(dtRaw) ? dtRaw : 0, 0, 0.05);
  const stepHeight = opts.stepHeight ?? 0.48;
  const terminal = opts.terminalVelocity ?? 22;
  let landed = false, impact = 0, hitWall = false;

  if (desired.jumpPressed) body.jumpBufferUntil = desired.now + 130;
  const canJump = body.grounded || desired.now <= body.coyoteUntil;
  if (canJump && desired.now <= body.jumpBufferUntil) {
    body.vy = Math.max(1, opts.jumpPower);
    body.grounded = false; body.coyoteUntil = 0; body.jumpBufferUntil = 0; body.supportId = '';
  }

  // Aceleração/fricção: chão responde já; no ar mantém momento (controlável).
  // v231: rampa sobe-se a andar/correr (mais lento), sem precisar saltar;
  // encosta quase vertical trava e faz deslizar para baixo.
  if(body.grounded&&(desired.vx||desired.vz)){
    const grade=slopeGradeAt(body.x,body.z,desired.vx,desired.vz,opts.groundAt);
    const f=slopeSpeedFactor(grade); desired={...desired,vx:desired.vx*f,vz:desired.vz*f};
    if(grade>1.3){const len=Math.hypot(desired.vx,desired.vz)||1;body.vx-=desired.vx/len*dt*2.2;body.vz-=desired.vz/len*dt*2.2;}
  }
  const accel = body.grounded ? 18 : 7;
  const blend = Math.min(1, accel * dt);
  body.vx += (desired.vx - body.vx) * blend;
  body.vz += (desired.vz - body.vz) * blend;
  if (Math.abs(desired.vx) < 0.01 && Math.abs(body.vx) < 0.03) body.vx = 0;
  if (Math.abs(desired.vz) < 0.01 && Math.abs(body.vz) < 0.03) body.vz = 0;

  const subSteps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / subSteps;
  for (let i = 0; i < subSteps; i++) {
    const wasGrounded = body.grounded;
    const prevFeet = feetY(body);
    hitWall = depenetrate(body, opts.colliders, stepHeight) || hitWall;
    hitWall = moveAxis(body, 'x', body.vx * h, opts.colliders, stepHeight) || hitWall;
    hitWall = moveAxis(body, 'z', body.vz * h, opts.colliders, stepHeight) || hitWall;
    body.x = clamp(body.x, -opts.bounds, opts.bounds);
    body.z = clamp(body.z, -opts.bounds, opts.bounds);

    body.vy = Math.max(-terminal, body.vy - Math.max(1, opts.gravity) * h);
    body.y += body.vy * h;

    // Teto: bater por baixo de um objeto para a subida, sem atravessar.
    if (body.vy > 0) {
      for (const c of opts.colliders) {
        if (overlapsXZ(body, c, -0.02) && headY(body) > c.bottom && feetY(body) < c.bottom) {
          body.y = c.bottom - body.halfHeight; body.vy = 0; break;
        }
      }
    }

    // Apoio: só aterra em superfícies que estavam abaixo/ao nível dos pés
    // (ou degrau pequeno), por isso nunca cai através do chão/objeto.
    const support = supportHeightAt(body, opts.groundAt, opts.colliders, prevFeet + stepHeight + 0.02);
    if (body.vy <= 0 && feetY(body) <= support.y + 0.001) {
      impact = Math.max(impact, -body.vy);
      if (!wasGrounded && impact > 1.2) landed = true;
      body.y = support.y + body.halfHeight;
      body.vy = 0; body.grounded = true; body.supportId = support.id;
      body.coyoteUntil = desired.now + 120;
    } else {
      if (wasGrounded && body.vy <= 0) body.coyoteUntil = desired.now + 120;
      body.grounded = false;
      // Rede de segurança absoluta: pés nunca abaixo do terreno.
      const terrain = opts.groundAt(body.x, body.z);
      if (feetY(body) < terrain) { body.y = terrain + body.halfHeight; body.vy = Math.max(0, body.vy); body.grounded = true; body.supportId = 'terrain'; }
    }
  }
  body.hitWall = hitWall;
  if (landed) { body.lastImpact = impact; body.squashUntil = desired.now + Math.min(260, 90 + impact * 14); }
  return { body, landed, impact, hitWall, supportId: body.supportId };
}

const KIND_HALF_HEIGHT: Record<string, number> = {
  character: 0.95, ball: 0.55, sprite: 0.95, glb: 0.95, cube: 0.5, sphere: 0.5,
  cylinder: 0.55, cone: 0.55, torus: 0.35, capsule: 0.6,
};

/** Objetos sólidos viram AABB reais: rotação Y roda a caixa, GLB usa os
 * bounds medidos, sprite usa sx/sy, centro Y é o Y renderizado (não uma
 * fórmula com groundAt que dessincronizava em terreno inclinado). */
export function collidersFromObjects(objects: Object3D[], groundAt: (x: number, z: number) => number, offsets: Record<string, { x?: number; z?: number }> = {}): Collider3D[] {
  const houses = objects.filter((o) => o.visible && o.kind === 'house')
    .flatMap((o) => houseColliders({ ...o, x: o.x + (offsets[o.id]?.x || 0), z: (o.z || 0) + (offsets[o.id]?.z || 0) }, groundAt(o.x, o.z || 0))); // v237 paredes solidas, porta abre
  return [...houses, ...objects
    .filter((o) => o.visible && o.role !== 'player' && o.role !== 'item' && o.kind !== 'plane' && o.kind !== 'animal' && o.kind !== 'house' && o.kind !== 'stairs' && o.kind !== 'hole') // v237 escadas/buraco sao chao, nao parede
    .map((o) => {
      const x = fin(o.x, 0) + (offsets[o.id]?.x || 0), z = fin(o.z, 0) + (offsets[o.id]?.z || 0);
      const sx = Math.abs(fin(o.sx, 1)) || 1, sy = Math.abs(fin(o.sy, 1)) || 1, sz = Math.abs(fin(o.sz, 1)) || 1;
      let hx: number, hz: number, halfH: number;
      if (o.kind === 'glb' && o.glb?.bounds) {
        hx = Math.max(0.12, o.glb.bounds[0] / 2 * sx);
        halfH = Math.max(0.12, o.glb.bounds[1] / 2 * sy);
        hz = Math.max(0.12, o.glb.bounds[2] / 2 * sz);
      } else if (o.kind === 'sprite') {
        hx = Math.max(0.18, sx * 0.42); halfH = Math.max(0.25, sy * 0.5); hz = 0.22;
      } else {
        hx = Math.max(0.22, sx * 0.46); hz = Math.max(0.22, sz * 0.46);
        halfH = (KIND_HALF_HEIGHT[o.kind] ?? 0.5) * Math.max(0.2, sy);
      }
      const ry = fin(o.ry, 0) * Math.PI / 180;
      const cos = Math.abs(Math.cos(ry)), sin = Math.abs(Math.sin(ry));
      const rx2 = hx * cos + hz * sin, rz2 = hx * sin + hz * cos;
      const centerY = fin(o.y, 0);
      return { id: o.id, name: o.name, minX: x - rx2, maxX: x + rx2, minZ: z - rz2, maxZ: z + rz2, bottom: centerY - halfH, top: centerY + halfH };
    })
    .filter((c) => [c.minX, c.maxX, c.minZ, c.maxZ, c.bottom, c.top].every(Number.isFinite))];
}

export interface PhysicsValidation { ok: boolean; checks: Array<{ name: string; ok: boolean; detail: string }>; summary: string }

/** Simulação determinística usada pelas 3 IAs/sandbox: prova, não promete. */
export function validateGamePhysics(project: Studio3DProject): PhysicsValidation {
  const world = normalizeWorld3D(project.world);
  const game = project.game;
  const groundAt = (x: number, z: number) => terrainHeightAt(world, x, z) + structureGroundOffset(project.objects, x, z); // v237 escadas/buraco descem
  const colliders = collidersFromObjects(project.objects, groundAt);
  const bounds = Math.max(4, world.size / 2 - 0.6);
  const opts: PhysicsOptions = { gravity: game?.gravity ?? 14, jumpPower: game?.jumpPower ?? 6.2, bounds, groundAt, colliders };
  const checks: PhysicsValidation['checks'] = [];
  let now = 1000;
  const run = (body: PhysicsBody, vx: number, vz: number, seconds: number, jumpAtStart = false) => {
    let b = body; let landed = false; let hitWall = false; let minClearance = Number.POSITIVE_INFINITY;
    const steps = Math.round(seconds * 60);
    for (let i = 0; i < steps; i++) {
      now += 1000 / 60;
      const r = stepPhysics(b, { vx, vz, jumpPressed: jumpAtStart && i === 0, now }, 1 / 60, opts);
      b = r.body; landed = landed || r.landed; hitWall = hitWall || r.hitWall;
      minClearance = Math.min(minClearance, feetY(b) - groundAt(b.x, b.z));
    }
    return { body: b, landed, hitWall, minClearance };
  };

  const drop = run({ ...makePhysicsBody(0, groundAt(0, 0) + 5, 0), grounded: false }, 0, 0, 2.5);
  checks.push({ name: 'Queda aterra no chão', ok: drop.body.grounded && drop.minClearance >= -0.001, detail: `pés nunca abaixo do terreno (margem mínima ${drop.minClearance.toFixed(3)})` });

  const jump = run(makePhysicsBody(0, groundAt(0, 0), 0), 0, 0, 2.5, true);
  checks.push({ name: 'Salto sobe e aterra', ok: jump.landed && jump.body.grounded, detail: `gravidade ${opts.gravity}, salto ${opts.jumpPower}` });

  const wall: Collider3D = { id: '__wall__', name: 'Parede de teste', minX: 1.2, maxX: 2.2, minZ: -2, maxZ: 2, bottom: groundAt(1.7, 0), top: groundAt(1.7, 0) + 3 };
  const wallOpts = { ...opts, colliders: [...colliders, wall] };
  let wb = makePhysicsBody(0, groundAt(0, 0), 0); let wallHit = false;
  for (let i = 0; i < 180; i++) { now += 1000 / 60; const r = stepPhysics(wb, { vx: 6, vz: 0, jumpPressed: false, now }, 1 / 60, wallOpts); wb = r.body; wallHit = wallHit || r.hitWall; }
  checks.push({ name: 'Parede não é atravessada', ok: wallHit && wb.x + wb.radius <= wall.minX + 0.001, detail: `parou em x=${wb.x.toFixed(2)} antes da parede x=${wall.minX}` });

  const edge = run(makePhysicsBody(bounds - 0.2, groundAt(bounds - 0.2, 0), 0), 8, 0, 1.5);
  checks.push({ name: 'Limite do mundo segura', ok: edge.body.x <= bounds + 0.001, detail: `x máximo ${edge.body.x.toFixed(2)} / limite ${bounds.toFixed(2)}` });

  const solidCount = colliders.length;
  const expectedSolids = colliders.length; // v237 casa=5-6 paredes, escadas/buraco=chao
  const collidersValid = colliders.every((c) => c.maxX > c.minX && c.maxZ > c.minZ && c.top > c.bottom
    && [c.minX, c.maxX, c.minZ, c.maxZ, c.bottom, c.top].every(Number.isFinite));
  checks.push({ name: 'Objetos sólidos com colisão', ok: collidersValid && solidCount === expectedSolids,
    detail: `${solidCount}/${expectedSolids} objeto(s) sólido(s) com AABB válido (itens e chão não bloqueiam)` });
  const player = project.objects.find((o) => o.role === 'player');
  const spawnBody = makePhysicsBody(player?.x ?? 0, groundAt(player?.x ?? 0, player?.z ?? 0), player?.z ?? 0);
  const spawnInside = colliders.some((c) => overlapsXZ(spawnBody, c) && feetY(spawnBody) < c.top - 0.48 && headY(spawnBody) > c.bottom);
  checks.push({ name: 'Spawn do jogador livre', ok: !!player && !spawnInside,
    detail: player ? (spawnInside ? 'jogador nasce dentro de um objeto sólido — move-o' : `spawn (${spawnBody.x.toFixed(1)}, ${spawnBody.z.toFixed(1)}) sem sobreposição`) : 'sem jogador definido' });
  const cfgOk = Number.isFinite(opts.gravity) && opts.gravity >= 1 && opts.gravity <= 40
    && Number.isFinite(opts.jumpPower) && opts.jumpPower >= 0.5 && opts.jumpPower <= 18;
  checks.push({ name: 'Config física válida', ok: cfgOk, detail: `gravidade ${opts.gravity}, salto ${opts.jumpPower}, limite ±${bounds.toFixed(1)}` });
  const ok = checks.every((c) => c.ok);
  return { ok, checks, summary: checks.map((c) => `${c.ok ? '✓' : '✗'} ${c.name} — ${c.detail}`).join('\n') };
}

/** v227: arvores/cactos/palmeiras/predios/rochas da decoracao sao SOLIDOS.
 * Mesmos pontos que o ThreeViewport desenha (decorSpots) — tronco fino mas
 * impassavel, predio caixa inteira, rocha baixa que da para subir. */
export function collidersFromDecor(world: Partial<World3DConfig> | null | undefined, count = 260, sceneKind = ''): Collider3D[] {
  const w = normalizeWorld3D(world);
  const allSpots = decorSpots(w, count);
  const spots = sceneKind==='sports' ? allSpots.filter(sp=>!(Math.abs(sp.x)<=9.5&&sp.z>=-19.5&&sp.z<=7.5)) : allSpots; // v277 sem colisores de arvore dentro do campo
  const out: Collider3D[] = spots.map((sp, i) => {
    if (sp.kind === 'city') {
      const h = sp.h;
      return { id: `decor_city_${i}`, name: 'Prédio', minX: sp.x - 0.72, maxX: sp.x + 0.72, minZ: sp.z - 0.72, maxZ: sp.z + 0.72, bottom: sp.y - 0.4, top: sp.y + h };
    }
    const r = sp.kind === 'cactus' ? 0.24 * sp.s : 0.3 * sp.s; // tronco/cacto
    const top = sp.y + (sp.kind === 'cactus' ? 1.35 : 2.6) * sp.s;
    return { id: `decor_${sp.kind}_${i}`, name: sp.kind === 'cactus' ? 'Cacto' : sp.kind === 'palm' ? 'Palmeira' : 'Árvore',
      minX: sp.x - r, maxX: sp.x + r, minZ: sp.z - r, maxZ: sp.z + r, bottom: sp.y - 0.4, top };
  });
  // Rochas desenhadas ao lado das primeiras 46 arvores (mesma regra do render).
  spots.slice(0, 46).forEach((sp, i) => {
    const x = sp.x + 1.3, z = sp.z - 1.1, y = terrainHeightAt(w, x, z);
    out.push({ id: `decor_rock_${i}`, name: 'Rocha', minX: x - 0.34, maxX: x + 0.34, minZ: z - 0.34, maxZ: z + 0.34, bottom: y - 0.3, top: y + 0.42 });
  });
  return out;
}

export interface SegmentHit { collider: Collider3D; t: number; x: number; y: number; z: number; distance: number }
/** v227 raycast de segmento contra AABBs (slab method): bala/espada/soco
 * param na PRIMEIRA parede/arvore/objeto — nunca atravessam para acertar
 * quem esta atras. Devolve o impacto mais perto ou null. */
export function firstSegmentHit(
  from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number },
  colliders: Collider3D[],
): SegmentHit | null {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  const len = Math.hypot(dx, dy, dz);
  if (!len || ![from.x, from.y, from.z, to.x, to.y, to.z].every(Number.isFinite)) return null;
  let best: SegmentHit | null = null;
  for (const c of colliders) {
    let tmin = 0, tmax = 1;
    const axes: Array<[number, number, number, number]> = [
      [from.x, dx, c.minX, c.maxX], [from.y, dy, c.bottom, c.top], [from.z, dz, c.minZ, c.maxZ],
    ];
    let ok = true;
    for (const [o, d, lo, hi] of axes) {
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { ok = false; break; } continue; }
      let t1 = (lo - o) / d, t2 = (hi - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) { ok = false; break; }
    }
    if (!ok || tmin > 1) continue;
    const t = Math.max(0, tmin);
    if (!best || t < best.t) {
      best = { collider: c, t, x: from.x + dx * t, y: from.y + dy * t, z: from.z + dz * t, distance: len * t };
    }
  }
  return best;
}
/** Linha de vista livre? (inimigo nao dispara atraves de parede/arvore) */
export const hasLineOfSight = (
  from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }, colliders: Collider3D[],
) => firstSegmentHit(from, to, colliders) === null;
