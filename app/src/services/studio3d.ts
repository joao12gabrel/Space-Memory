// studio-3d-blender-v184 + yaw-null-personagem-real-menus-v186 + jogo-3d-chat-preview-v187: estúdio 3D leve estilo Blender no browser.
// Outliner/camadas, viewport orbitável (render próprio em canvas, sem
// descarregar bibliotecas pesadas), propriedades, timeline com keyframes
// e animações prontas. Personagens: primitivas articuladas ou imagem da
// galeria/chat como sprite 3D. Exporta JSON, OBJ e HTML animado autónomo.
// Honesto: não é o Blender — é um estúdio 3D simples e rápido no telemóvel.
import type { GalleryItem } from '../types/spaceMemory';
import { galleryItemLabel, normText } from './chatGalleryTasks';
import { materialFromText, materialPreset, type Material3DKind } from './materials3d'; // texturas-materiais-animacao-realista-v191
import { DEFAULT_WORLD3D, normalizeWorld3D, terrainPolygons, type World3DConfig } from './terrain3d'; // mundo-grande-terreno-ambientes-v194
export type { World3DConfig, WorldEnvironment } from './terrain3d';
export type { Material3DKind } from './materials3d';

export const studio3dVersion = 'studio-3d-blender-v184';
export const STUDIO3D_KEY = 'sm_studio3d_v184';

export type Object3DKind = 'character' | 'ball' | 'sprite' | 'glb' | 'cube' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'capsule' | 'plane'; // graficos-3d-limpos-fullscreen-bola-v196: personagem bola
export type Game3DRole = 'player' | 'enemy' | 'npc' | 'item' | 'background' | 'prop'; // jogo-3d-chat-preview-v187
export type Animation3DKind = 'none' | 'idle' | 'bounce' | 'spin' | 'wave' | 'walk' | 'run' | 'jump' | 'dance' | 'attack' | 'crouch' | 'swim';

export interface Keyframe3D {
  frame: number;
  x: number; y: number; z: number;
  rx: number; ry: number; rz: number;
  sx: number; sy: number; sz: number;
}

export interface GlbMeshData { // glb-datasets-gamestudio-ai-v197
  fileName: string; animations: string[]; meshCount: number; triangleCount: number;
  positions: number[]; indices: number[]; faceColors: string[];
  upright?: boolean; bounds?: [number, number, number]; // glb-endireitar-camara-closeup-audio-v205
}
// glb-endireitar-camara-closeup-audio-v205: personagem importada deitada/
// descentrada/escala errada é endireitada, centrada nos pés e escalada pela
// altura (teto horizontal p/ braços em T não explodirem). Rotação manual
// opcional para assets fora do padrão Y-up do glTF.
export type GlbRepairRotation = 'none' | 'x' | 'y' | 'z';
export function repairGlbMesh(mesh: GlbMeshData, rotation: GlbRepairRotation = 'none'): GlbMeshData {
  let pts: Array<[number, number, number]> = [];
  for (let i = 0; i + 2 < mesh.positions.length; i += 3) pts.push([mesh.positions[i], mesh.positions[i + 1], mesh.positions[i + 2]]);
  if (!pts.length) return mesh;
  const spans = () => { const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity]; for(const q of pts)for(let a=0;a<3;a++){mn[a]=Math.min(mn[a],q[a]);mx[a]=Math.max(mx[a],q[a]);} return {mn,mx,span:mx.map((v,a)=>Math.max(0.001,v-mn[a]))}; };
  if (rotation === 'x') pts = pts.map(([x,y,z]) => [x, z, -y]);
  else if (rotation === 'y') pts = pts.map(([x,y,z]) => [-x, y, -z]);
  else if (rotation === 'z') pts = pts.map(([x,y,z]) => [-y, x, z]);
  else if (!mesh.upright) {
    const { span } = spans();
    // Deitado de costas/frente (Z é a "altura") ou de lado (X é a altura).
    if (span[2] > span[1] * 1.35 && span[2] >= span[0]) pts = pts.map(([x,y,z]) => [x, z, -y]);
    else if (span[0] > span[1] * 1.6 && span[0] > span[2] * 1.35) pts = pts.map(([x,y,z]) => [-y, x, z]);
  }
  const { mn, mx, span } = spans();
  const scale = Math.min(1.9 / span[1], 2.7 / Math.max(span[0], span[2]));
  const cx=(mn[0]+mx[0])/2, cz=(mn[2]+mx[2])/2, h=span[1]*scale;
  const positions = pts.flatMap(([x,y,z]) => [
    Math.round((x-cx)*scale*1000)/1000,
    Math.round(((y-mn[1])*scale-h/2)*1000)/1000,
    Math.round((z-cz)*scale*1000)/1000,
  ]);
  return { ...mesh, positions, upright: true, bounds: [span[0]*scale, h, span[2]*scale] };
}

export interface Object3D {
  id: string;
  name: string;
  kind: Object3DKind;
  galleryId?: string;
  imageUrl?: string; // yaw-null-personagem-real-menus-v186: URL remota da imagem real (data URLs ficam na galeria)
  collection: string;
  role?: Game3DRole; // jogo-3d-chat-preview-v187: papel jogável do objeto
  color: string;
  roughness: number; // 0..1 (visual)
  metallic: number; // 0..1 (visual)
  material?: Material3DKind; // texturas-materiais-animacao-realista-v191
  textureScale?: number; textureStrength?: number; emissive?: number; opacity?: number;
  // assets-texturas-licenciados-v192: textura real licenciada/importada/galeria
  textureGalleryId?: string; textureImageUrl?: string; textureName?: string;
  textureAttribution?: string; textureLicense?: string; textureSourceUrl?: string;
  glb?: GlbMeshData; // glb-datasets-gamestudio-ai-v197: geometria GLB importada
  x: number; y: number; z: number;
  rx: number; ry: number; rz: number; // graus
  sx: number; sy: number; sz: number;
  visible: boolean;
  locked: boolean;
  animation: Animation3DKind;
  animSpeed: number;
  animAmp: number;
  keyframes: Keyframe3D[];
}

export interface Game3DConfig {
  enabled: boolean;
  gravity: number;
  moveSpeed: number;
  jumpPower: number;
  enemySpeed: number;
  lives: number;
  scoreTarget: number;
  cameraFollow: boolean;
  objective: string;
  referenceId?: string; // skill-3d-inteligente-v188
  referenceName?: string;
  customRules?: string[];
  cameraYaw?: number; cameraPitch?: number; cameraZoom?: number; cameraMode?: string;
  controlProfile?: string; // preview-fullscreen-controlos-v190
  gamepadLayout?: string; // glb-datasets-gamestudio-ai-v197: xbox/playstation/switch-pro
}

export const DEFAULT_GAME3D: Game3DConfig = {
  enabled: true, gravity: 14, moveSpeed: 3.2, jumpPower: 6.2, enemySpeed: 1.1,
  lives: 3, scoreTarget: 30, cameraFollow: true, cameraYaw: -18, cameraPitch: 27, cameraZoom: 1.38, cameraMode: 'perto do jogador · segue suave/natural', controlProfile: 'platform', customRules: [], objective: 'Apanha as estrelas e evita o inimigo',
};

export interface Studio3DProject {
  name: string;
  objects: Object3D[];
  game?: Game3DConfig; // jogo-3d-chat-preview-v187
  world?: World3DConfig; // mundo-grande-terreno-ambientes-v194
  durationFrames: number;
  fps: number;
  shading: 'solid' | 'wireframe';
  updatedAt: number;
}

export const KIND_LABEL: Record<Object3DKind, string> = {
  character: 'Personagem', ball: 'Personagem bola', sprite: 'Personagem real 3D', glb: 'Personagem GLB', cube: 'Cubo', sphere: 'Esfera',
  cylinder: 'Cilindro', cone: 'Cone', torus: 'Anel/Torus', capsule: 'Cápsula', plane: 'Plano/Chão',
};
export const KIND_ICON: Record<Object3DKind, string> = {
  character: '🧍', ball: '⚽', sprite: '🖼️', glb: '🧍‍♂️', cube: '🧊', sphere: '🔮', cylinder: '🛢️',
  cone: '🔺', torus: '🍩', capsule: '💊', plane: '⬜',
};
export const ANIMATION_LABEL: Record<Animation3DKind, string> = {
  none: 'Sem animação', idle: 'Respirar (idle)', bounce: 'Saltitar', spin: 'Girar',
  wave: 'Acenar', walk: 'Andar no lugar', run: 'Correr', jump: 'Saltar alto', dance: 'Dançar', attack: 'Atacar', crouch: 'Agachar', swim: 'Nadar',
};

let seq = 0;
const oid = () => `obj3d_${Date.now()}_${seq++}`;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function makeObject3D(kind: Object3DKind, name?: string, color = '#10b981'): Object3D {
  const base: Object3D = {
    id: oid(), name: name || KIND_LABEL[kind], kind, collection: kind === 'character' || kind === 'ball' || kind === 'sprite' || kind === 'glb' ? 'Personagens' : 'Objetos',
    color, role: kind === 'plane' ? 'background' : 'prop', roughness: 0.55, metallic: 0.1,
    material: kind === 'plane' ? 'grass' : kind === 'character' ? 'fabric' : kind === 'ball' ? 'checker' : 'smooth', textureScale: 1, textureStrength: kind === 'ball' ? 0.45 : 0.75, emissive: 0, opacity: 1,
    x: 0, y: kind === 'plane' ? -1.05 : 0, z: 0, rx: kind === 'plane' ? -90 : 0, ry: 0, rz: 0,
    sx: kind === 'plane' ? 7 : 1, sy: kind === 'plane' ? 7 : 1, sz: 1,
    visible: true, locked: false, animation: kind === 'character' || kind === 'glb' ? 'idle' : kind === 'ball' ? 'bounce' : 'none',
    animSpeed: 1, animAmp: 1, keyframes: [],
  };
  if (kind === 'character') { base.sx = 1; base.sy = 1; base.sz = 1; }
  if (kind === 'sprite') { base.sx = 1.5; base.sy = 1.9; }
  if (kind === 'ball') { base.sx = base.sy = base.sz = 1.05; base.y = -0.25; }
  return base;
}

export function defaultStudio3DProject(): Studio3DProject {
  const hero = makeObject3D('character', 'Personagem', '#10b981');
  hero.animation = 'walk'; hero.role = 'player'; hero.collection = 'Jogo · Jogador';
  const ball = makeObject3D('sphere', 'Bola', '#f59e0b');
  ball.material = 'lava'; ball.emissive = 0.45; ball.role = 'item'; ball.collection = 'Jogo · Itens'; ball.x = 1.8; ball.y = -0.35; ball.sx = ball.sy = ball.sz = 0.65; ball.animation = 'bounce';
  const box = makeObject3D('cube', 'Caixa', '#38bdf8');
  box.material = 'wood'; box.x = -1.9; box.y = -0.45; box.ry = 28; box.animation = 'spin';
  const floor = makeObject3D('plane', 'Chão', '#14532d');
  floor.locked = true; floor.collection = 'Cena';
  return { name: 'O meu jogo 3D', objects: [floor, hero, ball, box], game: { ...DEFAULT_GAME3D }, world: { ...DEFAULT_WORLD3D }, durationFrames: 96, fps: 24, shading: 'solid', updatedAt: Date.now() };
}

export function normalizeCamera(camera: Partial<Camera3D> | null | undefined): Camera3D {
  // yaw-null-personagem-real-menus-v186: nunca deixar yaw/pitch/zoom null/NaN
  // chegarem à projeção (crash ao orbitar/soltar o dedo).
  const finite = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
  return {
    yaw: finite(camera?.yaw, -18),
    pitch: clamp(finite(camera?.pitch, 27), -75, 75),
    zoom: clamp(finite(camera?.zoom, 1.38), 0.16, 2.6), // v200: perto do jogador; afastar continua possível
  };
}

export function loadStudio3DProject(): Studio3DProject {
  try {
    const raw = localStorage.getItem(STUDIO3D_KEY);
    if (!raw) return defaultStudio3DProject();
    const p = JSON.parse(raw) as Studio3DProject;
    if (!p || !Array.isArray(p.objects)) return defaultStudio3DProject();
    const base = defaultStudio3DProject();
    const objects = p.objects.slice(0, 40).map((o) => ({
      ...o,
      material: o.material || (o.kind === 'plane' ? 'grass' as const : 'smooth' as const), textureScale: o.textureScale ?? 1, textureStrength: o.textureStrength ?? 0.75, emissive: o.emissive ?? 0, opacity: o.opacity ?? 1,
      glb: o.glb && !o.glb.upright ? repairGlbMesh(o.glb) : o.glb, // v205 endireita GLB antigo guardado
      role: o.role || (o.kind === 'plane' ? 'background' as const : o.kind === 'character' || o.kind === 'ball' || o.kind === 'sprite' || o.kind === 'glb' ? 'player' as const : 'prop' as const),
    }));
    // Só um jogador principal: os restantes personagens passam a NPC.
    let playerSeen = false;
    for (const o of objects) {
      if (o.role === 'player') { if (playerSeen) o.role = 'npc'; else playerSeen = true; }
    }
    const savedGame = { ...DEFAULT_GAME3D, ...(p.game || {}) };
    // v200: câmara antiga afastada/lateral passa para perto do jogador.
    if ((p.game?.cameraYaw ?? -24) === -24 && (p.game?.cameraPitch ?? 18) === 18 && (p.game?.cameraZoom ?? 1.05) === 1.05) {
      savedGame.cameraYaw = -18; savedGame.cameraPitch = 27; savedGame.cameraZoom = 1.38; savedGame.cameraMode = 'perto do jogador · segue suave/natural';
    }
    return { ...base, ...p, objects, game: savedGame, world: normalizeWorld3D(p.world) };
  } catch { return defaultStudio3DProject(); }
}

export function saveStudio3DProject(p: Studio3DProject): void {
  try { localStorage.setItem(STUDIO3D_KEY, JSON.stringify({ ...p, updatedAt: Date.now() })); } catch { /* quota: fica em memória */ }
}

export function addGalleryCharacter3D(p: Studio3DProject, item: GalleryItem, animation: Animation3DKind = 'bounce', role: Game3DRole = 'player'): { project: Studio3DProject; object: Object3D } {
  const label = galleryItemLabel(item).replace(/[^\p{L}\p{N} ]/gu, '').trim().slice(0, 24) || 'Personagem';
  const object = makeObject3D('sprite', label, '#ffffff');
  object.galleryId = item.id;
  if (/^https?:\/\//i.test(item.imageUrl)) object.imageUrl = item.imageUrl;
  object.role = role; object.collection = role === 'player' ? 'Jogo · Jogador' : role === 'enemy' ? 'Jogo · Inimigos' : role === 'item' ? 'Jogo · Itens' : 'Personagens reais';
  object.animation = animation;
  object.x = (p.objects.filter((o) => o.kind === 'sprite').length % 3 - 1) * 1.5;
  const objects = role === 'player'
    ? [...p.objects.map((o) => o.role === 'player' ? { ...o, role: 'npc' as const } : o), object]
    : [...p.objects, object];
  return { project: { ...p, objects: objects.slice(0, 40), game: { ...DEFAULT_GAME3D, ...(p.game || {}), enabled: true }, updatedAt: Date.now() }, object };
}

// ---- Geometria (malhas próprias, leves) ----
type V3 = [number, number, number];
interface Mesh { vertices: V3[]; faces: number[][]; color?: string }

function boxMesh(cx = 0, cy = 0, cz = 0, sx = 1, sy = 1, sz = 1, ryDeg = 0, rzDeg = 0, rxDeg = 0): Mesh {
  const x = sx / 2, y = sy / 2, z = sz / 2;
  let v: V3[] = [[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]];
  const ry = ryDeg * Math.PI / 180, rz = rzDeg * Math.PI / 180, rx = rxDeg * Math.PI / 180;
  v = v.map(([a,b,c]) => {
    const y0 = b * Math.cos(rx) - c * Math.sin(rx), z0 = b * Math.sin(rx) + c * Math.cos(rx);
    const x1 = a * Math.cos(ry) + z0 * Math.sin(ry), z1 = -a * Math.sin(ry) + z0 * Math.cos(ry);
    const x2 = x1 * Math.cos(rz) - y0 * Math.sin(rz), y2 = x1 * Math.sin(rz) + y0 * Math.cos(rz);
    return [x2 + cx, y2 + cy, z1 + cz] as V3;
  });
  return { vertices: v, faces: [[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]] };
}

function latheMesh(profile: Array<[number, number]>, segments = 14, cx = 0, cy = 0, cz = 0): Mesh {
  const vertices: V3[] = [];
  for (const [r, y] of profile) {
    for (let i = 0; i < segments; i++) {
      const a = i / segments * Math.PI * 2;
      vertices.push([cx + Math.cos(a) * r, cy + y, cz + Math.sin(a) * r]);
    }
  }
  const faces: number[][] = [];
  for (let ring = 0; ring < profile.length - 1; ring++) {
    for (let i = 0; i < segments; i++) {
      const a = ring * segments + i, b = ring * segments + (i + 1) % segments;
      faces.push([a, b, b + segments, a + segments]);
    }
  }
  return { vertices, faces };
}

function sphereMesh(r = 0.62, cx = 0, cy = 0, cz = 0): Mesh {
  const profile: Array<[number, number]> = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8 * Math.PI;
    profile.push([Math.max(0.001, Math.sin(t) * r), Math.cos(t) * r]);
  }
  return latheMesh(profile, 14, cx, cy, cz);
}

function torusMesh(): Mesh {
  const vertices: V3[] = [], faces: number[][] = [], seg = 16, tube = 8, R = 0.48, r = 0.2;
  for (let i = 0; i < seg; i++) for (let j = 0; j < tube; j++) {
    const a = i / seg * Math.PI * 2, b = j / tube * Math.PI * 2;
    vertices.push([(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(a)]);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < tube; j++) {
    const a = i * tube + j, b = ((i + 1) % seg) * tube + j;
    faces.push([a, b, b + (j + 1) % tube - j, a + (j + 1) % tube - j]);
  }
  return { vertices, faces };
}

export function characterMeshes(color: string, phase: number, animation: Animation3DKind): Mesh[] {
  // texturas-materiais-animacao-realista-v191: personagem articulada com
  // cabeça/cabelo/olhos, tronco inclinado, braços e pernas em 2 segmentos,
  // mãos, sapatos e mochila — poses diferentes por animação.
  const moving = animation === 'walk' || animation === 'run' || animation === 'swim';
  const speed = animation === 'run' ? 3.2 : animation === 'swim' ? 1.6 : 2;
  const swing = moving || animation === 'dance' ? Math.sin(phase * speed) : 0;
  const swing2 = Math.sin(phase * speed + Math.PI);
  const crouch = animation === 'crouch' ? 0.34 : 0;
  const lean = animation === 'run' ? 18 : animation === 'walk' ? 7 : animation === 'swim' ? 62 : animation === 'attack' ? Math.sin(phase * 2) * 16 : 0;
  const bob = moving ? Math.abs(Math.cos(phase * speed)) * (animation === 'run' ? 0.16 : 0.07) : animation === 'idle' ? Math.sin(phase) * 0.025 : 0;
  const headY = 0.82 - crouch + bob, torsoY = 0.2 - crouch * 0.7 + bob;
  const armL = animation === 'wave' || animation === 'dance' ? 18 : animation === 'attack' ? -95 + Math.sin(phase * 2) * 55 : swing * (animation === 'run' ? 62 : 42);
  const armR = animation === 'wave' || animation === 'dance' ? -142 + Math.sin(phase * 3) * 30 : animation === 'attack' ? 35 : swing2 * (animation === 'run' ? 62 : 42);
  const legL = animation === 'crouch' ? 58 : swing2 * (animation === 'run' ? 58 : 38);
  const legR = animation === 'crouch' ? 58 : swing * (animation === 'run' ? 58 : 38);
  const skin = '#f2c49b', dark = '#1f2937', hair = '#3f2d20';
  const limb = (x:number,y:number,upper:number,lower:number,upperColor:string): Mesh[] => {
    const a=upper*Math.PI/180, kneeX=x, kneeY=y-0.34*Math.cos(a), kneeZ=0.34*Math.sin(a);
    return [
      { ...boxMesh(x,y-0.16,0.17*Math.sin(a),0.19,0.38,0.19,0,0,upper), color: upperColor },
      { ...boxMesh(kneeX,kneeY-0.15,kneeZ+0.15*Math.sin(lower*Math.PI/180),0.17,0.36,0.17,0,0,lower), color: upperColor },
    ];
  };
  return [
    { ...boxMesh(0, torsoY, -0.27, 0.46, 0.58, 0.18, 0, 0, lean), color: '#f59e0b' }, // mochila
    { ...sphereMesh(0.34, 0, headY, lean * 0.006), color: skin },
    { ...boxMesh(0, headY + 0.25, -0.03, 0.66, 0.2, 0.62, 0, Math.sin(phase) * 2, lean * 0.4), color: hair },
    { ...boxMesh(-0.13, headY + 0.03, 0.32, 0.07, 0.07, 0.03), color: dark },
    { ...boxMesh(0.13, headY + 0.03, 0.32, 0.07, 0.07, 0.03), color: dark },
    { ...boxMesh(0, torsoY, 0, 0.64, 0.78, 0.4, 0, animation === 'dance' ? Math.sin(phase * 2) * 7 : 0, lean), color },
    { ...boxMesh(0, torsoY - 0.34, 0.02, 0.66, 0.13, 0.42), color: dark }, // cinto
    ...limb(-0.45, torsoY + 0.3, armL, armL * 0.55 - 18, color),
    ...limb(0.45, torsoY + 0.3, armR, armR * 0.55 - 18, color),
    { ...sphereMesh(0.11, -0.45, torsoY - 0.42, Math.sin(armL*Math.PI/180)*0.55), color: skin },
    { ...sphereMesh(0.11, 0.45, torsoY - 0.42, Math.sin(armR*Math.PI/180)*0.55), color: skin },
    ...limb(-0.2, -0.18 - crouch * 0.35, legL, legL - (moving ? Math.max(0, swing2) * 42 : animation === 'crouch' ? -72 : 4), dark),
    ...limb(0.2, -0.18 - crouch * 0.35, legR, legR - (moving ? Math.max(0, swing) * 42 : animation === 'crouch' ? -72 : 4), dark),
    { ...boxMesh(-0.2, -0.98 + bob * 0.4, Math.sin(legL*Math.PI/180)*0.55 + 0.08, 0.24, 0.13, 0.38), color: '#f8fafc' },
    { ...boxMesh(0.2, -0.98 + bob * 0.4, Math.sin(legR*Math.PI/180)*0.55 + 0.08, 0.24, 0.13, 0.38), color: '#f8fafc' },
  ];
}

export function ballCharacterMeshes(color: string, phase: number, animation: Animation3DKind): Mesh[] {
  // graficos-3d-limpos-fullscreen-bola-v196: personagem bola com cara,
  // bochechas, bracinhos e pezinhos; rola/saltita conforme a animacao.
  const roll = animation === 'walk' || animation === 'run' ? Math.sin(phase * (animation === 'run' ? 3.2 : 2)) * 14 : 0;
  const squash = animation === 'bounce' || animation === 'jump' ? Math.abs(Math.sin(phase)) * 0.12 : 0;
  const dark = '#1f2937';
  return [
    { ...sphereMesh(0.68, 0, 0, 0), color },
    { ...sphereMesh(0.1, -0.24, 0.16, 0.6), color: '#ffffff' },
    { ...sphereMesh(0.1, 0.24, 0.16, 0.6), color: '#ffffff' },
    { ...sphereMesh(0.05, -0.24, 0.16, 0.69), color: dark },
    { ...sphereMesh(0.05, 0.24, 0.16, 0.69), color: dark },
    { ...boxMesh(0, -0.16, 0.64, 0.3, 0.06, 0.04, 0, 0, roll * 0.2), color: dark },
    { ...sphereMesh(0.11, -0.42, -0.05, 0.5), color: '#fda4af' },
    { ...sphereMesh(0.11, 0.42, -0.05, 0.5), color: '#fda4af' },
    { ...boxMesh(-0.72, -0.05 + Math.sin(phase * 2) * 0.08, 0, 0.34, 0.16, 0.16, 0, 24, 0), color },
    { ...boxMesh(0.72, -0.05 - Math.sin(phase * 2) * 0.08, 0, 0.34, 0.16, 0.16, 0, -24, 0), color },
    { ...boxMesh(-0.28, -0.72 + squash, 0.1, 0.3, 0.14, 0.42), color: '#f8fafc' },
    { ...boxMesh(0.28, -0.72 + squash, 0.1, 0.3, 0.14, 0.42), color: '#f8fafc' },
  ];
}

export function objectMeshes(o: Object3D, phase: number): Mesh[] {
  switch (o.kind) {
    case 'character': return characterMeshes(o.color, phase, o.animation);
    case 'ball': return ballCharacterMeshes(o.color, phase, o.animation);
    case 'cube': return [boxMesh(0, 0, 0, 1.15, 1.15, 1.15)];
    case 'sphere': return [sphereMesh(0.68)];
    case 'cylinder': return [latheMesh([[0.001,-0.65],[0.5,-0.65],[0.5,0.65],[0.001,0.65]], 16)];
    case 'cone': return [latheMesh([[0.001,-0.7],[0.62,-0.7],[0.001,0.75]], 16)];
    case 'capsule': return [latheMesh([[0.001,-0.72],[0.34,-0.62],[0.46,-0.3],[0.46,0.3],[0.34,0.62],[0.001,0.72]], 14)];
    case 'torus': return [torusMesh()];
    case 'plane': return [{ vertices: [[-0.5,0,-0.5],[0.5,0,-0.5],[0.5,0,0.5],[-0.5,0,0.5]], faces: [[0,1,2,3]] }];
    case 'glb': {
      // glb-datasets-gamestudio-ai-v197: geometria real do ficheiro GLB
      if (!o.glb?.positions?.length) return characterMeshes(o.color, phase, o.animation);
      const vertices: V3[] = [];
      for (let i = 0; i + 2 < o.glb.positions.length; i += 3) vertices.push([o.glb.positions[i], o.glb.positions[i + 1], o.glb.positions[i + 2]]);
      const faces: number[][] = [];
      for (let i = 0; i + 2 < o.glb.indices.length; i += 3) faces.push([o.glb.indices[i], o.glb.indices[i + 1], o.glb.indices[i + 2]]);
      // Agrupa por cor de material para sombrear com as cores do GLB.
      const byColor = new Map<string, number[][]>();
      faces.forEach((f, i) => { const c = o.glb?.faceColors[i] || o.color; const list = byColor.get(c) || []; list.push(f); byColor.set(c, list); });
      return [...byColor.entries()].map(([color, fs]) => ({ vertices, faces: fs, color }));
    }
    case 'sprite': return [{ vertices: [[-0.5,-0.5,0],[0.5,-0.5,0],[0.5,0.5,0],[-0.5,0.5,0]], faces: [[0,1,2,3]] }];
  }
}

// ---- Animação + keyframes ----
export interface Transform3D { x: number; y: number; z: number; rx: number; ry: number; rz: number; sx: number; sy: number; sz: number; phase: number }

export function transformAtFrame(o: Object3D, frame: number, fps: number): Transform3D {
  let t: Transform3D = { x: o.x, y: o.y, z: o.z, rx: o.rx, ry: o.ry, rz: o.rz, sx: o.sx, sy: o.sy, sz: o.sz, phase: 0 };
  const keys = [...o.keyframes].sort((a, b) => a.frame - b.frame);
  if (keys.length) {
    const before = [...keys].reverse().find((k) => k.frame <= frame) || keys[0];
    const after = keys.find((k) => k.frame >= frame) || keys[keys.length - 1];
    const span = Math.max(1, after.frame - before.frame);
    const mix = clamp((frame - before.frame) / span, 0, 1);
    const lerp = (a: number, b: number) => a + (b - a) * mix;
    t = { ...t, x: lerp(before.x, after.x), y: lerp(before.y, after.y), z: lerp(before.z, after.z),
      rx: lerp(before.rx, after.rx), ry: lerp(before.ry, after.ry), rz: lerp(before.rz, after.rz),
      sx: lerp(before.sx, after.sx), sy: lerp(before.sy, after.sy), sz: lerp(before.sz, after.sz) };
  }
  const phase = frame / Math.max(1, fps) * Math.PI * 2 * Math.max(0.05, o.animSpeed);
  t.phase = phase;
  const amp = clamp(o.animAmp, 0, 3);
  if (o.animation === 'idle') t.y += Math.sin(phase) * 0.05 * amp;
  if (o.animation === 'bounce') t.y += Math.abs(Math.sin(phase)) * 0.55 * amp;
  if (o.animation === 'jump') t.y += Math.pow(Math.abs(Math.sin(phase / 2)), 1.4) * 1.15 * amp;
  if (o.animation === 'spin') t.ry += frame / Math.max(1, fps) * 120 * o.animSpeed;
  if (o.animation === 'walk') { t.y += Math.abs(Math.sin(phase * 2)) * 0.1 * amp; t.rz += Math.sin(phase * 2) * 3 * amp; }
  if (o.animation === 'dance') { t.y += Math.abs(Math.sin(phase * 2)) * 0.28 * amp; t.ry += Math.sin(phase) * 28 * amp; t.rz += Math.sin(phase * 2) * 8 * amp; }
  if (o.animation === 'wave') t.rz += Math.sin(phase * 3) * 2 * amp;
  if (o.animation === 'run') { t.y += Math.abs(Math.cos(phase * 3.2)) * 0.16 * amp; t.rx += 4 * amp; }
  if (o.animation === 'attack') { t.z += Math.max(0, Math.sin(phase * 2)) * 0.22 * amp; t.ry += Math.sin(phase * 2) * 10 * amp; }
  if (o.animation === 'crouch') t.sy *= 0.78;
  if (o.animation === 'swim') { t.y += Math.sin(phase * 1.6) * 0.12 * amp; t.rx += 10 * amp; }
  return t;
}

export function addKeyframe(o: Object3D, frame: number): Object3D {
  const key: Keyframe3D = { frame: Math.round(frame), x: o.x, y: o.y, z: o.z, rx: o.rx, ry: o.ry, rz: o.rz, sx: o.sx, sy: o.sy, sz: o.sz };
  return { ...o, keyframes: [...o.keyframes.filter((k) => k.frame !== key.frame), key].sort((a, b) => a.frame - b.frame).slice(0, 60) };
}

// ---- Projeção para o viewport ----
export interface Camera3D { yaw: number; pitch: number; zoom: number }
export interface Polygon3D { points: Array<[number, number]>; fill: string; depth: number; objectId: string; spriteGalleryId?: string; spriteImageUrl?: string; spriteName?: string; cx: number; cy: number; size: number; material?: Material3DKind; textureScale?: number; textureStrength?: number; emissive?: number; opacity?: number; seed?: number; textureGalleryId?: string; textureImageUrl?: string; textureName?: string } // assets-texturas-licenciados-v192

function hexRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [16, 185, 129];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function shadeColor(hex: string, light: number, metallic = 0): string {
  const [r, g, b] = hexRgb(hex);
  const f = clamp(0.35 + light * (0.75 + metallic * 0.45), 0.18, 1.35);
  return `rgb(${Math.round(clamp(r * f, 0, 255))},${Math.round(clamp(g * f, 0, 255))},${Math.round(clamp(b * f, 0, 255))})`;
}

function rotate(v: V3, rx: number, ry: number, rz: number): V3 {
  let [x, y, z] = v;
  const ax = rx * Math.PI / 180, ay = ry * Math.PI / 180, az = rz * Math.PI / 180;
  [y, z] = [y * Math.cos(ax) - z * Math.sin(ax), y * Math.sin(ax) + z * Math.cos(ax)];
  [x, z] = [x * Math.cos(ay) + z * Math.sin(ay), -x * Math.sin(ay) + z * Math.cos(ay)];
  [x, y] = [x * Math.cos(az) - y * Math.sin(az), x * Math.sin(az) + y * Math.cos(az)];
  return [x, y, z];
}

export function projectScene(p: Studio3DProject, frame: number, cameraInput: Camera3D, width: number, height: number, offset: { x?: number; z?: number; focusX?: number; focusY?: number; focusZ?: number } = {}): Polygon3D[] { // mundo-grande-terreno-ambientes-v194 fisicas-terreno-camara-sprites-3ias-v200
  const camera = normalizeCamera(cameraInput);
  const polys: Polygon3D[] = [];
  const focal = Math.min(width, height) * 1.15 * camera.zoom;
  const focus: V3 = [offset.focusX || 0, offset.focusY || 0, offset.focusZ || 0];
  const project = (v: V3): [number, number, number] => {
    const cam = rotate([v[0] - focus[0], v[1] - focus[1], v[2] - focus[2]], camera.pitch, camera.yaw, 0);
    const depth = cam[2] + 8;
    const s = focal / Math.max(2.2, depth);
    return [width / 2 + cam[0] * s, height * 0.56 - cam[1] * s, depth];
  };
  const world = normalizeWorld3D(p.world);
  if (world.enabled) polys.push(...terrainPolygons(world, (v) => project([v[0] + (offset.x || 0), v[1], v[2] + (offset.z || 0)]), { x: focus[0] - (offset.x || 0), z: focus[2] - (offset.z || 0) }));
  for (const o of p.objects.filter((x) => x.visible && !(world.enabled && x.kind === 'plane'))) {
    const t = transformAtFrame(o, frame, p.fps);
    if (o.kind === 'sprite' && (o.galleryId || o.imageUrl)) {
      const [cx, cy, depth] = project([t.x, t.y, t.z]);
      polys.push({ points: [], fill: o.color, depth, objectId: o.id, spriteGalleryId: o.galleryId, spriteImageUrl: o.imageUrl, spriteName: o.name, cx, cy, size: focal / Math.max(2.2, depth) * Math.max(t.sx, t.sy) });
      continue;
    }
    for (const mesh of objectMeshes(o, t.phase)) {
      const world = mesh.vertices.map((v) => {
        const scaled: V3 = [v[0] * t.sx, v[1] * t.sy, v[2] * t.sz];
        const r = rotate(scaled, t.rx, t.ry, t.rz);
        return [r[0] + t.x, r[1] + t.y, r[2] + t.z] as V3;
      });
      for (const face of mesh.faces) {
        const pts3 = face.map((i) => world[i]);
        const [a, b, c] = pts3;
        const u: V3 = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], w: V3 = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
        const normal: V3 = [u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]];
        const len = Math.hypot(...normal) || 1;
        const light = Math.abs((normal[0] * -0.45 + normal[1] * 0.8 + normal[2] * 0.55) / len);
        const projected = pts3.map(project);
        const depth = projected.reduce((s, q) => s + q[2], 0) / projected.length;
        polys.push({
          points: projected.map((q) => [q[0], q[1]] as [number, number]),
          fill: shadeColor(mesh.color || o.color, light * (1 - o.roughness * 0.25) + (o.emissive || 0) * 0.35, o.metallic),
          material: mesh.color && o.kind === 'character' ? 'fabric' : mesh.color && (o.kind === 'ball' || o.kind === 'glb') ? 'smooth' : o.material, textureScale: o.textureScale, textureStrength: o.textureStrength, emissive: o.emissive, opacity: o.opacity, textureGalleryId: o.textureGalleryId, textureImageUrl: o.textureImageUrl, textureName: o.textureName, seed: o.id.split('').reduce((a,c)=>a+c.charCodeAt(0),0) + polys.length,
          depth, objectId: o.id,
          cx: projected.reduce((s, q) => s + q[0], 0) / projected.length,
          cy: projected.reduce((s, q) => s + q[1], 0) / projected.length,
          size: 0,
        });
      }
    }
  }
  return polys.sort((a, b) => b.depth - a.depth);
}

export function projectGrid(cameraInput: Camera3D, width: number, height: number, worldInput?: Partial<World3DConfig> | null, offset: { x?: number; z?: number } = {}): Array<Array<[number, number]>> {
  const camera = normalizeCamera(cameraInput);
  const focal = Math.min(width, height) * 1.15 * camera.zoom;
  const project = (v: V3): [number, number] => {
    const cam = rotate(v, camera.pitch, camera.yaw, 0);
    const s = focal / Math.max(2.2, cam[2] + 8);
    return [width / 2 + cam[0] * s, height / 2 - cam[1] * s];
  };
  const half = worldInput?.enabled === false ? 4 : normalizeWorld3D(worldInput).size / 2;
  const step = half > 20 ? 4 : 1;
  const lines: Array<Array<[number, number]>> = [];
  for (let i = -half; i <= half; i += step) {
    lines.push([project([i + (offset.x || 0), -1.04, -half + (offset.z || 0)]), project([i + (offset.x || 0), -1.04, half + (offset.z || 0)])]);
    lines.push([project([-half + (offset.x || 0), -1.04, i + (offset.z || 0)]), project([half + (offset.x || 0), -1.04, i + (offset.z || 0)])]);
  }
  return lines;
}

// ---- Chat: criar personagens/objetos e animações por linguagem natural ----
export interface Studio3DChatCommand {
  kind: 'open' | 'help' | 'create-character' | 'create-object' | 'add-gallery' | 'animate' | 'material';
  objectKind: Object3DKind;
  animation: Animation3DKind;
  name?: string;
  color?: string;
  mention?: string;
  material?: Material3DKind;
  instruction: string;
}

const COLOR_WORDS: Record<string, string> = {
  vermelho: '#ef4444', vermelha: '#ef4444', azul: '#3b82f6', verde: '#10b981', amarelo: '#facc15',
  amarela: '#facc15', rosa: '#ec4899', roxo: '#8b5cf6', roxa: '#8b5cf6', laranja: '#f97316',
  branco: '#f8fafc', branca: '#f8fafc', preto: '#111827', preta: '#111827', dourado: '#f59e0b', cinzento: '#94a3b8',
};
const KIND_WORDS: Array<[RegExp, Object3DKind]> = [
  [/\b(personagem bola|bola personagem|boneco bola|bola com cara)\b/, 'ball'],
  [/\b(cubo|caixa)\b/, 'cube'], [/\b(esfera|bola)\b/, 'sphere'], [/\bcilindro\b/, 'cylinder'],
  [/\bcone\b/, 'cone'], [/\b(anel|torus|donut)\b/, 'torus'], [/\bcapsula\b/, 'capsule'], [/\b(plano|chao)\b/, 'plane'],
];

export function animationFromText(t: string): Animation3DKind {
  if (/\b(ataca|atacar|atacando|murro|espada)\b/.test(t)) return 'attack';
  if (/\b(agacha|agachar|agachado)\b/.test(t)) return 'crouch';
  if (/\b(nada|nadar|nadando)\b/.test(t)) return 'swim';
  if (/\b(corre|correr|correndo)\b/.test(t)) return 'run';
  if (/\b(danca|dancar|dancando)\b/.test(t)) return 'dance';
  if (/\b(acena|acenar|acenando|ola)\b/.test(t)) return 'wave';
  if (/\b(anda|andar|andando|caminha)\b/.test(t)) return 'walk';
  if (/\b(salta|saltar|saltando|pula|pular)\b/.test(t)) return 'jump';
  if (/\b(saltita|saltitar|quica|quicar)\b/.test(t)) return 'bounce';
  if (/\b(gira|girar|girando|roda|rodar|spin)\b/.test(t)) return 'spin';
  if (/\b(respira|idle|parado)\b/.test(t)) return 'idle';
  return 'none';
}

export function parseStudio3DChatCommand(text: string): Studio3DChatCommand | null {
  const raw = text.trim();
  const t = normText(raw);
  if (/^\/(3d|studio3d|blender|estudio3d)\b/.test(t) || /^(abre|mostra) (o )?(estudio|studio) 3d\b/.test(t)) {
    return { kind: 'open', objectKind: 'character', animation: 'none', instruction: raw };
  }
  if (/como (crio|faco|uso).{0,36}(3d|blender|animacao|personagem)/.test(t) || /^\/(3d|blender) ajuda\b/.test(t)) {
    return { kind: 'help', objectKind: 'character', animation: 'none', instruction: raw };
  }
  const mention = raw.match(/@"([^"]+)"|@([\p{L}\p{N}_-]+)/u)?.slice(1).find(Boolean);
  const color = Object.entries(COLOR_WORDS).find(([word]) => new RegExp(`\\b${word}\\b`).test(t))?.[1];
  const animation = animationFromText(t);
  const nameMatch = raw.match(/chamad[oa]\s+["“]?([\p{L}\p{N} _-]{1,28}?)["”]?(?=\s+(?:azul|vermelh[oa]|verde|amarel[oa]|rosa|rox[oa]|laranja|branc[oa]|pret[oa]|a\s|e\s)|$)/iu);
  const name = nameMatch?.[1]?.trim().replace(/\s+/g, ' ');
  const material = materialFromText(t) || undefined;
  if (material && /\b(textura|material|aplica|aplicar|mete|por|coloca|muda|troca)\b/.test(t) && !/\b(cria|criar|faz|fazer|gera|gerar)\b/.test(t)) {
    const target = raw.match(/\b(?:ao|à|a|no|na|para o|para a)\s+["“]?([\p{L}\p{N} _-]{1,28})["”]?$/iu)?.[1]?.trim();
    return { kind: 'material', objectKind: 'character', animation, name: name || target, color, mention, material, instruction: raw };
  }
  const wantsCreate = /\b(cria|criar|faz|fazer|adiciona|adicionar|mete|meter|coloca|por|gera|gerar|desenha|desenhar)\b/.test(t);
  const mentions3d = /\b(3d|blender|estudio|studio|cena)\b/.test(t);

  if (mention && wantsCreate && (mentions3d || /\bpersonagem\b/.test(t))) {
    return { kind: 'add-gallery', objectKind: 'sprite', animation: animation === 'none' ? 'bounce' : animation, mention, name, color, instruction: raw };
  }
  if (wantsCreate && /\b(personagem bola|bola personagem|boneco bola|bola com cara)\b/.test(t)) {
    return { kind: 'create-character', objectKind: 'ball', animation: animation === 'none' ? 'bounce' : animation, name: name || 'Personagem bola', color: color || '#f97316', material, instruction: raw };
  }
  if (wantsCreate && /\bpersonagem\b/.test(t) && (mentions3d || animation !== 'none' || name)) {
    return { kind: 'create-character', objectKind: 'character', animation: animation === 'none' ? 'wave' : animation, name, color, material, instruction: raw };
  }
  const kindHit = KIND_WORDS.find(([re]) => re.test(t));
  if (wantsCreate && kindHit && (mentions3d || animation !== 'none')) {
    return { kind: 'create-object', objectKind: kindHit[1], animation, name, color, material, instruction: raw };
  }
  if (/\b(anima|animacao)\b/.test(t) && animation !== 'none') {
    const target = raw.match(/(?:anima(?:r)?|animacao(?:\s+de\s+\w+)?\s+para|faz)\s+(?:o|a)?\s*["“]?([\p{L}\p{N} _-]{1,28})["”]?\s+(?:a|para|com)\b/iu)?.[1]?.trim();
    return { kind: 'animate', objectKind: 'character', animation, name: name || target, color, mention, instruction: raw };
  }
  return null;
}

export function applyStudio3DChatCommand(p: Studio3DProject, cmd: Studio3DChatCommand, galleryItem?: GalleryItem | null): { project: Studio3DProject; message: string; selectedId?: string } {
  if (cmd.kind === 'add-gallery') {
    if (!galleryItem) return { project: p, message: `Não encontrei ${cmd.mention ? `@${cmd.mention}` : 'a imagem'} na galeria. Escreve \`/myphotos\` e escolhe com @nome.` };
    const added = addGalleryCharacter3D(p, galleryItem, cmd.animation);
    return { project: added.project, selectedId: added.object.id, message: `🧍 “${added.object.name}” entrou no Estúdio 3D como personagem animada (${ANIMATION_LABEL[cmd.animation]}). Arrasta no viewport para orbitar e usa a timeline para reproduzir.` };
  }
  if (cmd.kind === 'create-character' || cmd.kind === 'create-object') {
    const object = makeObject3D(cmd.objectKind, cmd.name || (cmd.objectKind === 'character' ? 'Personagem' : undefined), cmd.color || '#10b981');
    object.animation = cmd.animation;
    if (cmd.material) { const preset = materialPreset(cmd.material); object.material = cmd.material; object.roughness = preset.roughness; object.metallic = preset.metallic; object.emissive = preset.emissive; }
    object.x = (p.objects.filter((o) => o.kind !== 'plane').length % 3 - 1) * 1.4;
    if ((object.kind === 'character' || object.kind === 'ball') && !p.objects.some((o) => o.role === 'player')) {
      object.role = 'player'; object.collection = 'Jogo · Jogador';
    }
    const project = { ...p, objects: [...p.objects, object].slice(0, 40), updatedAt: Date.now() };
    return { project, selectedId: object.id, message: `${KIND_ICON[object.kind]} Criei **${object.name}** no Estúdio 3D${cmd.animation !== 'none' ? ` com animação **${ANIMATION_LABEL[cmd.animation]}**` : ''}. Podes mover/rodar/escalar nas Propriedades e adicionar keyframes na timeline.` };
  }
  if (cmd.kind === 'material' && cmd.material) {
    const wanted = normText(cmd.name || cmd.mention || '');
    const target = (wanted && p.objects.find((o) => normText(o.name).includes(wanted) || wanted.includes(normText(o.name))))
      || p.objects.find((o) => o.role === 'player') || p.objects.find((o) => o.kind === 'character') || p.objects.find((o) => o.kind !== 'plane');
    if (!target) return { project: p, message: 'Ainda não há objeto para aplicar a textura. Cria primeiro uma personagem/objeto 3D.' };
    const preset = materialPreset(cmd.material);
    const project = { ...p, objects: p.objects.map((o) => o.id === target.id ? { ...o, material: cmd.material, roughness: preset.roughness, metallic: preset.metallic, emissive: preset.emissive, textureStrength: Math.max(o.textureStrength ?? 0, 0.75) } : o), updatedAt: Date.now() };
    return { project, selectedId: target.id, message: `${preset.icon} Apliquei textura **${preset.label}** a **${target.name}** (rugosidade ${preset.roughness}, metálico ${preset.metallic}). Ajusta escala/intensidade em Propriedades → Textura/material.` };
  }
  if (cmd.kind === 'animate') {
    const wanted = normText(cmd.name || '');
    const target = (wanted && p.objects.find((o) => normText(o.name).includes(wanted) || wanted.includes(normText(o.name))))
      || p.objects.find((o) => o.kind === 'character' || o.kind === 'ball' || o.kind === 'sprite')
      || p.objects.find((o) => o.kind !== 'plane');
    if (!target) return { project: p, message: 'Ainda não há personagem/objeto para animar. Diz: “cria uma personagem 3D chamada Robo azul a dançar”.' };
    const project = { ...p, objects: p.objects.map((o) => o.id === target.id ? { ...o, animation: cmd.animation } : o), updatedAt: Date.now() };
    return { project, selectedId: target.id, message: `🎬 **${target.name}** agora tem a animação **${ANIMATION_LABEL[cmd.animation]}**. Abri o Estúdio 3D — toca ▶ na timeline.` };
  }
  return { project: p, message: STUDIO3D_HELP };
}

export const STUDIO3D_HELP = [
  '🎮 **Estúdio Jogo 3D (Blender leve + jogo jogável; sem aba 2D)**',
  '• `/3d` — abre o estúdio (outliner, viewport, propriedades, timeline)',
  '• “cria uma personagem 3D chamada Robo azul a dançar” · “cria uma personagem bola laranja a saltitar” (graficos-3d-limpos-fullscreen-bola-v196)',
  '• Personagem personalizada: “adiciona @foto ao 3D” (galeria), /sprites gato (licenciado), /assets personagem gato, ou importa no painel Assets — entra como jogador/personagem',
  '• Cada parte, breve: Cena=viewport grande (⛶ tela cheia) · Mundo=terreno/ambientes/infinito · Outliner=camadas/objetos · Propriedades=posição/cor/textura/animação · Timeline=frames/keyframes · Jogo=regras/controlos · Assets=texturas/personagens licenciados · Sprites=pintar/importar · Biblioteca=jogos guardados · Exportar=JSON/OBJ/HTML',
  '• “cria um cubo 3D vermelho a girar” / “cria uma esfera 3D a saltitar”',
  '• “adiciona @gato ao 3D” — a foto da galeria vira personagem animada',
  '• “anima o Robo a acenar/correr/atacar/agachar/nadar”',
  '• “aplica textura madeira ao Robo” · “material armadura no cubo” · “cria um cubo 3D de lava a girar”',
  '• `/assets madeira` · “procura textura de pedra e aplica ao chão” · “usa @foto como textura do cubo” (assets-texturas-licenciados-v192)',
  '• No estúdio: arrasta para orbitar, seleciona no Outliner, muda posição/rotação/escala/cor/material, adiciona keyframes e exporta JSON/OBJ/HTML animado',
  '• “cria um jogo 3D com @personagem” · “programa o jogo: salto alto, 5 vidas” · “corrige o jogo” · “pré-visualizar jogo” (página à parte)',
  '• Mundo grande/infinito: “mundo Minecraft 64” · “mundo infinito” · “endless runner tipo Subway” · “cria um mapa de floresta com rio” (mundo-infinito-loop-mapa-ia-viewport-v195)',
  '• Game Studio AI (glb-datasets-gamestudio-ai-v197): /gamestudio · /datasets jogos · Importar GLB no painel · “quero ver a animação a correr” · feedback “está artificial/mais realista” · “gamepad Xbox/PlayStation” · “evolui o jogo com as 3 IAs”',
  '• 🌄 Motor realista WebGL (motor-realista-webgl-godot-v202): “modo realista” / “modo voxel” / “qualidade ultra 3D” / “exporta para Godot” — terreno suave, sol/céu/fog, sem quadrados; qualidade Leve/Realista/Ultra telemóvel',
  '• 🧭 SceneDocument/CommandBus (scene-document-commandbus-glb-preflight-credits-v203): `/snapshot nome` · `/snapshots` · “restaura o último snapshot” · “desfaz o último comando” · `/scene` · `/commandbus` · `/creditos`; GLB passa preflight antes de importar',
  '• SLM opcional: Definições → Chaves API → SLM local/API (URL + chave + modelo teus); sem isso, a triagem local continua sem descarregar modelo',
].join('\n');

// ---- Exportações ----
export function buildObj(p: Studio3DProject): string {
  const lines = [`# ${p.name} — Space Memory Estúdio 3D v184`, '# OBJ simples: primitivas/personagens (sem sprites de galeria)'];
  let offset = 1;
  for (const o of p.objects.filter((x) => x.visible && x.kind !== 'sprite')) {
    const t = transformAtFrame(o, 0, p.fps);
    lines.push(`o ${o.name.replace(/\s+/g, '_')}`, `usemtl ${o.color.replace('#', 'cor_')}`);
    for (const mesh of objectMeshes(o, 0)) {
      for (const v of mesh.vertices) {
        const r = rotate([v[0] * t.sx, v[1] * t.sy, v[2] * t.sz], t.rx, t.ry, t.rz);
        lines.push(`v ${(r[0] + t.x).toFixed(4)} ${(r[1] + t.y).toFixed(4)} ${(r[2] + t.z).toFixed(4)}`);
      }
      for (const face of mesh.faces) lines.push(`f ${face.map((i) => i + offset).join(' ')}`);
      offset += mesh.vertices.length;
    }
  }
  return lines.join('\n');
}

export function buildStudio3DHtml(p: Studio3DProject, imageByGalleryId: Map<string, string>): string {
  const data = JSON.stringify({
    name: p.name, durationFrames: p.durationFrames, fps: p.fps, world: normalizeWorld3D(p.world),
    objects: p.objects.filter((o) => o.visible).map((o) => ({ ...o, img: (o.galleryId ? imageByGalleryId.get(o.galleryId) || '' : '') || o.imageUrl || '' })),
  }).replace(/</g, '\\u003c');
  return `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${p.name.replace(/[<>&"]/g, '')} · 3D</title>
<style>body{margin:0;background:#111827;color:#fff;font-family:system-ui;text-align:center}canvas{display:block;margin:8px auto;max-width:96vw;background:linear-gradient(#1e293b,#0f172a);border-radius:16px;touch-action:none}button{padding:12px 18px;border:0;border-radius:12px;background:#f59e0b;font-weight:800}</style></head>
<body><h2>🧊 ${p.name.replace(/[<>&"]/g, '')}</h2><canvas id="c" width="900" height="620"></canvas>
<button id="play">⏸ Pausar</button><p>Arrasta para orbitar · animação da timeline Space Memory</p>
<script>
const DATA=${data},cv=document.getElementById('c'),x=cv.getContext('2d');let frame=0,playing=true,yaw=-24,pitch=18,drag=null;
const imgs={};DATA.objects.forEach(o=>{if(o.img){const i=new Image();i.src=o.img;imgs[o.id]=i}});
document.getElementById('play').onclick=e=>{playing=!playing;e.target.textContent=playing?'⏸ Pausar':'▶ Reproduzir'};
cv.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,pitch];cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(drag){yaw=drag[2]+(e.clientX-drag[0])*.35;pitch=Math.max(-70,Math.min(70,drag[3]+(e.clientY-drag[1])*.3))}};
cv.onpointerup=()=>drag=null;
const rot=(v,rx,ry,rz)=>{let[a,b,c]=v;const A=rx*Math.PI/180,B=ry*Math.PI/180,C=rz*Math.PI/180;
[b,c]=[b*Math.cos(A)-c*Math.sin(A),b*Math.sin(A)+c*Math.cos(A)];
[a,c]=[a*Math.cos(B)+c*Math.sin(B),-a*Math.sin(B)+c*Math.cos(B)];
[a,b]=[a*Math.cos(C)-b*Math.sin(C),a*Math.sin(C)+b*Math.cos(C)];return[a,b,c]};
const box=(cx,cy,cz,sx,sy,sz)=>{const a=sx/2,b=sy/2,c=sz/2;return{v:[[-a,-b,-c],[a,-b,-c],[a,b,-c],[-a,b,-c],[-a,-b,c],[a,-b,c],[a,b,c],[-a,b,c]].map(v=>[v[0]+cx,v[1]+cy,v[2]+cz]),f:[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]]}};
const sph=(r,cx,cy,cz)=>{const v=[],f=[],S=12;for(let i=0;i<=7;i++){const t=i/7*Math.PI;for(let j=0;j<S;j++){const a=j/S*6.283;v.push([cx+Math.cos(a)*Math.sin(t)*r,cy+Math.cos(t)*r,cz+Math.sin(a)*Math.sin(t)*r])}}
for(let i=0;i<7;i++)for(let j=0;j<S;j++){const a=i*S+j,b=i*S+(j+1)%S;f.push([a,b,b+S,a+S])}return{v,f}};
function meshes(o,ph){const sw=o.animation==='walk'||o.animation==='dance'?Math.sin(ph*2)*.18:0;
 if(o.kind==='character')return[{...sph(.34,0,.78,0),c:'#f2c49b'},{...box(0,.18,0,.62,.78,.38),c:o.color},
 {...box(-.46,.28,0,.18,.68,.18),c:o.color},{...box(.46,.42,0,.18,.68,.18),c:o.color},
 {...box(-.2+sw,-.62,0,.22,.78,.22),c:'#1f2937'},{...box(.2-sw,-.62,0,.22,.78,.22),c:'#1f2937'}];
 if(o.kind==='ball')return[{...sph(.68,0,0,0),c:o.color},{...sph(.1,-.24,.16,.6),c:'#ffffff'},{...sph(.1,.24,.16,.6),c:'#ffffff'},{...box(-.28,-.72,.1,.3,.14,.42),c:'#f8fafc'},{...box(.28,-.72,.1,.3,.14,.42),c:'#f8fafc'}];
 if(o.kind==='glb'&&o.glb){const v=[];for(let i=0;i+2<o.glb.positions.length;i+=3)v.push([o.glb.positions[i],o.glb.positions[i+1],o.glb.positions[i+2]]);const f=[];for(let i=0;i+2<o.glb.indices.length;i+=3)f.push([o.glb.indices[i],o.glb.indices[i+1],o.glb.indices[i+2]]);return[{v,f,c:o.color}]}
 if(o.kind==='sphere')return[sph(.68,0,0,0)];if(o.kind==='plane')return[{v:[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]],f:[[0,1,2,3]]}];
 return[box(0,0,0,1.1,1.1,1.1)]}
function shade(hex,l){const n=parseInt(hex.slice(1),16),f=.45+l*.75;return'rgb('+[16,8,0].map(s=>Math.min(255,((n>>s)&255)*f|0)).join(',')+')'}
function draw(){x.clearRect(0,0,900,620);const polys=[];
 const proj=v=>{const c=rot(v,pitch,yaw,0),d=c[2]+8,s=690/Math.max(2.2,d);return[450+c[0]*s,310-c[1]*s,d]};
 for(const o of DATA.objects){let t={...o};const ph=frame/DATA.fps*6.283*o.animSpeed,amp=o.animAmp;
  if(o.animation==='bounce')t.y+=Math.abs(Math.sin(ph))*.55*amp;if(o.animation==='jump')t.y+=Math.abs(Math.sin(ph/2))*1.1*amp;
  if(o.animation==='spin')t.ry+=frame/DATA.fps*120*o.animSpeed;if(o.animation==='dance'){t.y+=Math.abs(Math.sin(ph*2))*.28*amp;t.ry+=Math.sin(ph)*28*amp}
  if(o.animation==='idle')t.y+=Math.sin(ph)*.05*amp;if(o.animation==='walk')t.y+=Math.abs(Math.sin(ph*2))*.1*amp;
  if(o.kind==='sprite'&&imgs[o.id]){const q=proj([t.x,t.y,t.z]);polys.push({d:q[2],img:imgs[o.id],cx:q[0],cy:q[1],s:690/Math.max(2.2,q[2])*Math.max(t.sx,t.sy)});continue}
  for(const m of meshes(o,ph)){const w=m.v.map(v=>{const r=rot([v[0]*t.sx,v[1]*t.sy,v[2]*t.sz],t.rx,t.ry,t.rz);return[r[0]+t.x,r[1]+t.y,r[2]+t.z]});
   for(const f of m.f){const q=f.map(i=>proj(w[i]));polys.push({d:q.reduce((s,z)=>s+z[2],0)/q.length,q,c:shade(m.c||o.color,.65),mat:o.material,cx:q.reduce((s,z)=>s+z[0],0)/q.length,cy:q.reduce((s,z)=>s+z[1],0)/q.length})}}}
 polys.sort((a,b)=>b.d-a.d).forEach(p=>{if(p.img){if(p.img.complete)x.drawImage(p.img,p.cx-p.s/2,p.cy-p.s,p.s,p.s);return}
  x.beginPath();p.q.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.fillStyle=p.c;x.fill();if(p.mat&&p.mat!=='smooth'){x.save();x.clip();x.strokeStyle='rgba(0,0,0,.35)';for(let i=-4;i<10;i++){x.beginPath();x.moveTo(p.cx+i*14,p.cy-90);x.lineTo(p.cx+i*14+50,p.cy+90);x.stroke()}x.restore()}x.strokeStyle='rgba(0,0,0,.35)';x.stroke()});
 if(playing)frame=(frame+1)%DATA.durationFrames;requestAnimationFrame(draw)}
draw();
</script></body></html>`;
}

export function downloadStudio3D(name: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
