// scene-document-commandbus-glb-preflight-credits-v203
// Ideia validada no Google AI Studio e adaptada à nossa estrutura:
// uma única SceneDocument versionada (snapshot/export/import/restore) e um
// CommandBus auditável por onde chat, estúdio e IA executam alterações à
// cena. Cada comando devolve recibo com checksum antes/depois e pode guardar
// snapshot prévio para undo seguro. Sem chaves nem dados pessoais no documento.
import { normText } from './chatGalleryTasks';
import {
  DEFAULT_GAME3D, makeObject3D, sanitizeGame3DConfig, sanitizeGlbMesh, sanitizeStudio3DProject,
  type Animation3DKind, type Game3DConfig, type Game3DRole, type Object3D,
  type Object3DKind, type Studio3DProject,
} from './studio3d';
import { normalizeWorld3D, type World3DConfig } from './terrain3d';
import { glbCanBePlayer } from './glbPlayer'; // v279

export const sceneDocumentVersion = 'scene-document-commandbus-glb-preflight-credits-v203';
export const SCENE_SNAPSHOTS_KEY = 'sm_scene_snapshots_v203';
export const COMMAND_RECEIPTS_KEY = 'sm_command_receipts_v203';
export const SCENE_DOCUMENT_KIND = 'space-memory-scene-document';
export const MAX_SCENE_OBJECTS = 40;
export const MAX_SCENE_SNAPSHOTS = 10;
const MAX_SNAPSHOT_BYTES = 3_500_000;

export type SceneSource = 'chat' | 'studio' | 'ai' | 'import' | 'system';

export interface SceneDocumentStats {
  objects: number;
  visible: number;
  players: number;
  enemies: number;
  items: number;
  glbObjects: number;
  glbTriangles: number;
  animations: number;
  keyframes: number;
  bytes: number;
}

export interface SceneDocument {
  kind: typeof SCENE_DOCUMENT_KIND;
  schemaVersion: 1;
  id: string;
  name: string;
  label: string;
  source: SceneSource;
  revision: number;
  createdAt: number;
  updatedAt: number;
  checksum: string;
  stats: SceneDocumentStats;
  project: Studio3DProject;
}

export interface SceneValidation {
  ok: boolean;
  errors: string[];
  warnings: string[];
  document?: SceneDocument;
}

export type SceneCommand =
  | { type: 'rename-scene'; name: string }
  | { type: 'add-object'; kind: Object3DKind; name?: string; color?: string; role?: Game3DRole }
  | { type: 'remove-object'; objectId: string }
  | { type: 'rename-object'; objectId: string; name: string }
  | { type: 'set-role'; objectId: string; role: Game3DRole }
  | { type: 'set-animation'; objectId: string; animation: Animation3DKind; speed?: number; amp?: number }
  | { type: 'transform-object'; objectId: string; patch: Partial<Pick<Object3D, 'x' | 'y' | 'z' | 'rx' | 'ry' | 'rz' | 'sx' | 'sy' | 'sz' | 'visible' | 'locked'>> }
  | { type: 'set-game-config'; patch: Partial<Game3DConfig> }
  | { type: 'set-world-config'; patch: Partial<World3DConfig> }
  | { type: 'replace-project'; project: Studio3DProject; label?: string }
  | { type: 'snapshot'; label?: string };

export interface CommandReceipt {
  id: string;
  at: number;
  source: SceneSource;
  type: SceneCommand['type'] | 'undo' | 'restore-snapshot';
  label: string;
  ok: boolean;
  changed: boolean;
  beforeChecksum: string;
  afterChecksum: string;
  snapshotId?: string;
  undoneAt?: number;
  warnings: string[];
}

export interface CommandResult {
  project: Studio3DProject;
  receipt: CommandReceipt;
  before: SceneDocument;
  after: SceneDocument;
  snapshot?: SceneDocument;
  message: string;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const finite = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const cleanName = (value: unknown, fallback: string, max = 60) => {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  return text || fallback;
};
let seq = 0;
const uid = (prefix: string) => `${prefix}_${Date.now().toString(36)}_${(seq++).toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(obj[key])}`).join(',')}}`;
}

/** Checksum rápido e determinístico (cyrb53) — deteta alterações, não é assinatura criptográfica. */
export function sceneChecksum(project: Studio3DProject): string {
  const text = stableStringify({ ...project, updatedAt: 0 });
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

function cloneProject(project: Studio3DProject): Studio3DProject {
  return JSON.parse(JSON.stringify(project)) as Studio3DProject;
}

export function sceneDocumentStats(project: Studio3DProject): SceneDocumentStats {
  const objects = Array.isArray(project.objects) ? project.objects : [];
  return {
    objects: objects.length,
    visible: objects.filter((o) => o.visible !== false).length,
    players: objects.filter((o) => o.role === 'player').length,
    enemies: objects.filter((o) => o.role === 'enemy').length,
    items: objects.filter((o) => o.role === 'item').length,
    glbObjects: objects.filter((o) => o.kind === 'glb' || o.glb).length,
    glbTriangles: objects.reduce((sum, o) => sum + Math.max(0, Number(o.glb?.triangleCount) || 0), 0),
    animations: objects.filter((o) => o.animation && o.animation !== 'none').length,
    keyframes: objects.reduce((sum, o) => sum + (Array.isArray(o.keyframes) ? o.keyframes.length : 0), 0),
    bytes: new Blob([stableStringify(project)]).size,
  };
}

export function createSceneDocument(
  project: Studio3DProject,
  options: { label?: string; source?: SceneSource; revision?: number; id?: string; createdAt?: number } = {},
): SceneDocument {
  // v207: snapshot/documento nasce sempre saneado (índices GLB, game, NaN).
  const clean = sanitizeStudio3DProject(cloneProject(project));
  clean.name = cleanName(clean.name, 'O meu jogo 3D', 44);
  const now = Date.now();
  return {
    kind: SCENE_DOCUMENT_KIND,
    schemaVersion: 1,
    id: options.id || uid('scene'),
    name: clean.name,
    label: cleanName(options.label, 'Snapshot da cena', 80),
    source: options.source || 'system',
    revision: Math.max(1, Math.round(options.revision || 1)),
    createdAt: options.createdAt || now,
    updatedAt: now,
    checksum: sceneChecksum(clean),
    stats: sceneDocumentStats(clean),
    project: clean,
  };
}

const OBJECT_KINDS = new Set<Object3DKind>(['character', 'ball', 'sprite', 'glb', 'vehicle', 'animal', 'traffic-light', 'house', 'stairs', 'hole', 'cube', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'plane']);
const ROLES = new Set<Game3DRole>(['player', 'enemy', 'npc', 'item', 'background', 'prop']);
const ANIMATIONS = new Set<Animation3DKind>(['none', 'idle', 'bounce', 'spin', 'wave', 'walk', 'run', 'jump', 'dance', 'attack', 'crouch', 'swim']);

export function validateSceneDocument(input: unknown): SceneValidation {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!input || typeof input !== 'object') return { ok: false, errors: ['Documento vazio ou não é JSON de cena.'], warnings };
  const raw = input as Partial<SceneDocument> & { project?: unknown };
  // Aceita também um Studio3DProject antigo exportado como cena-3d.json.
  const projectInput = raw.kind === SCENE_DOCUMENT_KIND ? raw.project : input;
  if (raw.kind === SCENE_DOCUMENT_KIND && raw.schemaVersion !== 1) {
    errors.push(`Schema SceneDocument ${String(raw.schemaVersion)} não suportado (esperado 1).`);
  }
  if (!projectInput || typeof projectInput !== 'object') errors.push('Falta o projeto/cena dentro do documento.');
  const project = projectInput as Partial<Studio3DProject>;
  if (!Array.isArray(project.objects)) errors.push('A cena não tem lista de objetos.');
  if (errors.length) return { ok: false, errors, warnings };

  const objects = (project.objects as Object3D[]).slice(0, MAX_SCENE_OBJECTS);
  if ((project.objects as Object3D[]).length > MAX_SCENE_OBJECTS) warnings.push(`Cena truncada para ${MAX_SCENE_OBJECTS} objetos (limite do telemóvel).`);
  const ids = new Set<string>();
  let players = 0;
  const cleanObjects = objects.map((rawObject, index) => {
    const o = (rawObject || {}) as Partial<Object3D>;
    let id = cleanName(o.id, `obj_importado_${index + 1}`, 80);
    if (ids.has(id)) { warnings.push(`ID duplicado corrigido: ${id}.`); id = `${id}_${index + 1}`; }
    ids.add(id);
    const kind = OBJECT_KINDS.has(o.kind as Object3DKind) ? o.kind as Object3DKind : 'cube';
    if (kind !== o.kind) warnings.push(`Tipo desconhecido convertido para cubo: ${String(o.kind || 'sem tipo')}.`);
    let role = ROLES.has(o.role as Game3DRole) ? o.role as Game3DRole : kind === 'plane' ? 'background' : 'prop';
    if (kind === 'glb' && role === 'player' && !glbCanBePlayer((o as Object3D).glb?.animations)) { role = 'npc'; warnings.push(`GLB “${cleanName(o.name, id)}” sem clips de andar/correr entrou como NPC; GLB animado pode ser jogador (v279).`); }
    if (role === 'player') {
      players += 1;
      if (players > 1) { role = 'npc'; warnings.push(`Só um jogador principal: “${cleanName(o.name, id)}” passou a NPC.`); }
    }
    const base = makeObject3D(kind, cleanName(o.name, `Objeto ${index + 1}`), typeof o.color === 'string' ? o.color : '#10b981');
    const merged: Object3D = {
      ...base,
      ...o,
      id,
      name: cleanName(o.name, base.name),
      kind,
      role,
      collection: cleanName(o.collection, base.collection, 60),
      color: typeof o.color === 'string' && /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : base.color,
      roughness: clamp(finite(o.roughness, base.roughness), 0, 1),
      metallic: clamp(finite(o.metallic, base.metallic), 0, 1),
      x: clamp(finite(o.x, base.x), -96, 96), y: clamp(finite(o.y, base.y), -24, 48), z: clamp(finite(o.z, base.z), -96, 96),
      rx: clamp(finite(o.rx, base.rx), -360, 360), ry: clamp(finite(o.ry, base.ry), -360, 360), rz: clamp(finite(o.rz, base.rz), -360, 360),
      sx: clamp(Math.abs(finite(o.sx, base.sx)) || 1, 0.05, 24),
      sy: clamp(Math.abs(finite(o.sy, base.sy)) || 1, 0.05, 24),
      sz: clamp(Math.abs(finite(o.sz, base.sz)) || 1, 0.05, 24),
      visible: o.visible !== false,
      locked: o.locked === true,
      animation: ANIMATIONS.has(o.animation as Animation3DKind) ? o.animation as Animation3DKind : base.animation,
      animSpeed: clamp(finite(o.animSpeed, 1), 0.1, 3),
      animAmp: clamp(finite(o.animAmp, 1), 0.1, 3),
      keyframes: Array.isArray(o.keyframes) ? o.keyframes.slice(0, 120).map((k: any) => ({
        frame: Math.round(clamp(finite(k?.frame, 0), 0, 100000)),
        x: finite(k?.x, 0), y: finite(k?.y, 0), z: finite(k?.z, 0),
        rx: finite(k?.rx, 0), ry: finite(k?.ry, 0), rz: finite(k?.rz, 0),
        sx: clamp(Math.abs(finite(k?.sx, 1)) || 1, 0.05, 24),
        sy: clamp(Math.abs(finite(k?.sy, 1)) || 1, 0.05, 24),
        sz: clamp(Math.abs(finite(k?.sz, 1)) || 1, 0.05, 24),
      })) : [],
    };
    if (merged.glb) {
      // v207: índices validados contra vértices, cores alinhadas, bounds/
      // upright/repairVersion preservados (antes perdiam-se na importação e
      // posições NaN filtradas deslocavam todos os tripletos seguintes).
      const rawGlb = merged.glb;
      const capped = {
        ...rawGlb,
        positions: Array.isArray(rawGlb.positions) ? rawGlb.positions.slice(0, 90000) : [],
        indices: Array.isArray(rawGlb.indices) ? rawGlb.indices.slice(0, 90000) : [],
        faceColors: Array.isArray(rawGlb.faceColors) ? rawGlb.faceColors.slice(0, 30000) : [],
      };
      const cleanGlb = sanitizeGlbMesh(capped);
      if (!cleanGlb) {
        warnings.push(`GLB de “${merged.name}” sem geometria válida foi removido do objeto.`);
        delete merged.glb;
        if (merged.kind === 'glb') merged.kind = 'character';
      } else {
        if (cleanGlb.indices.length !== capped.indices.length) {
          warnings.push(`GLB de “${merged.name}”: triângulos com índices inválidos/degenerados removidos.`);
        }
        merged.glb = cleanGlb;
      }
    }
    for (const key of Object.keys(merged)) {
      if (/token|secret|password|api[_-]?key|authorization/i.test(key)) delete (merged as any)[key];
    }
    // Nunca importar segredos disfarçados de URL de imagem/textura.
    for (const field of ['imageUrl', 'textureImageUrl'] as const) {
      const value = merged[field];
      if (typeof value === 'string' && !/^(https?:\/\/|data:image\/)/i.test(value)) delete merged[field];
    }
    return merged;
  });
  if (!players) warnings.push('A cena não tem jogador principal; podes definir um no Outliner ou pelo chat.');

  const cleanProject: Studio3DProject = {
    name: cleanName(project.name, 'Cena importada', 44),
    objects: cleanObjects,
    game: sanitizeGame3DConfig(project.game),
    world: normalizeWorld3D(project.world),
    durationFrames: Math.round(clamp(finite(project.durationFrames, 96), 12, 960)),
    fps: Math.round(clamp(finite(project.fps, 24), 8, 60)),
    shading: project.shading === 'wireframe' ? 'wireframe' : 'solid',
    updatedAt: Date.now(),
  };
  const document = createSceneDocument(cleanProject, {
    label: raw.kind === SCENE_DOCUMENT_KIND ? cleanName(raw.label, 'SceneDocument importada', 80) : 'Cena antiga importada',
    source: 'import',
    revision: raw.kind === SCENE_DOCUMENT_KIND ? Math.max(1, Math.round(finite(raw.revision, 1))) : 1,
  });
  if (raw.kind === SCENE_DOCUMENT_KIND && raw.checksum && raw.checksum !== document.checksum) {
    warnings.push('Checksum do ficheiro não bate certo com o conteúdo saneado; importei a versão validada, não dados crus.');
  }
  return { ok: true, errors, warnings, document };
}

export function parseSceneDocument(text: string): SceneValidation {
  try {
    if (text.length > 8_000_000) return { ok: false, errors: ['SceneDocument demasiado grande (máx. 8 MB).'], warnings: [] };
    return validateSceneDocument(JSON.parse(text));
  } catch {
    return { ok: false, errors: ['JSON inválido — escolhe um SceneDocument exportado pela Space Memory.'], warnings: [] };
  }
}

export function serializeSceneDocument(document: SceneDocument): string {
  return JSON.stringify(document, null, 2);
}

export function diffSceneDocuments(before: SceneDocument, after: SceneDocument): string[] {
  const lines: string[] = [];
  const a = new Map(before.project.objects.map((o) => [o.id, o]));
  const b = new Map(after.project.objects.map((o) => [o.id, o]));
  for (const o of after.project.objects) if (!a.has(o.id)) lines.push(`+ objeto “${o.name}”`);
  for (const o of before.project.objects) if (!b.has(o.id)) lines.push(`− objeto “${o.name}”`);
  for (const o of after.project.objects) {
    const old = a.get(o.id);
    if (old && stableStringify(old) !== stableStringify(o)) lines.push(`~ objeto “${o.name}” alterado`);
  }
  if (before.project.name !== after.project.name) lines.push(`nome: “${before.project.name}” → “${after.project.name}”`);
  if (stableStringify(before.project.game) !== stableStringify(after.project.game)) lines.push('regras/câmara do jogo alteradas');
  if (stableStringify(before.project.world) !== stableStringify(after.project.world)) lines.push('mundo/terreno alterado');
  return lines.slice(0, 12);
}

function readJsonArray<T>(key: string): T[] {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed as T[] : [];
  } catch { return []; }
}

export function loadSceneSnapshots(): SceneDocument[] {
  return readJsonArray<SceneDocument>(SCENE_SNAPSHOTS_KEY)
    .filter((d) => d?.kind === SCENE_DOCUMENT_KIND && d.project)
    .slice(0, MAX_SCENE_SNAPSHOTS);
}

export function storeSceneSnapshot(document: SceneDocument): { snapshots: SceneDocument[]; stored: boolean; warning?: string } {
  const withoutSame = loadSceneSnapshots().filter((d) => d.id !== document.id);
  let snapshots = [document, ...withoutSame].slice(0, MAX_SCENE_SNAPSHOTS);
  let warning: string | undefined;
  while (snapshots.length > 1 && new Blob([JSON.stringify(snapshots)]).size > MAX_SNAPSHOT_BYTES) {
    snapshots = snapshots.slice(0, -1);
    warning = 'Snapshots antigos removidos para não encher o armazenamento do telemóvel.';
  }
  if (new Blob([JSON.stringify(snapshots)]).size > MAX_SNAPSHOT_BYTES) {
    return { snapshots: withoutSame, stored: false, warning: 'Snapshot demasiado grande para guardar no telemóvel; exporta o SceneDocument JSON.' };
  }
  try {
    localStorage.setItem(SCENE_SNAPSHOTS_KEY, JSON.stringify(snapshots));
    return { snapshots, stored: true, warning };
  } catch {
    return { snapshots: withoutSame, stored: false, warning: 'Armazenamento cheio: snapshot não guardado. Exporta o JSON ou apaga snapshots antigos.' };
  }
}

export function createAndStoreSceneSnapshot(
  project: Studio3DProject,
  label = 'Snapshot manual',
  source: SceneSource = 'studio',
): { document: SceneDocument; snapshots: SceneDocument[]; stored: boolean; warning?: string } {
  const document = createSceneDocument(project, { label, source, revision: loadSceneSnapshots().length + 1 });
  const stored = storeSceneSnapshot(document);
  return { document, ...stored };
}

export function deleteSceneSnapshot(id: string): SceneDocument[] {
  const snapshots = loadSceneSnapshots().filter((d) => d.id !== id);
  try { localStorage.setItem(SCENE_SNAPSHOTS_KEY, JSON.stringify(snapshots)); } catch { /* quota: lista em memória devolvida */ }
  return snapshots;
}

export function loadCommandReceipts(): CommandReceipt[] {
  return readJsonArray<CommandReceipt>(COMMAND_RECEIPTS_KEY).slice(0, 80);
}

function recordReceipt(receipt: CommandReceipt): CommandReceipt[] {
  const receipts = [receipt, ...loadCommandReceipts().filter((r) => r.id !== receipt.id)].slice(0, 80);
  try { localStorage.setItem(COMMAND_RECEIPTS_KEY, JSON.stringify(receipts)); } catch { /* quota */ }
  return receipts;
}

function commandLabel(command: SceneCommand): string {
  switch (command.type) {
    case 'rename-scene': return `Renomear cena para “${cleanName(command.name, 'cena', 44)}”`;
    case 'add-object': return `Adicionar ${command.name || command.kind}`;
    case 'remove-object': return 'Remover objeto';
    case 'rename-object': return `Renomear objeto para “${cleanName(command.name, 'objeto')}”`;
    case 'set-role': return `Definir papel ${command.role}`;
    case 'set-animation': return `Animação ${command.animation}`;
    case 'transform-object': return 'Transformar objeto';
    case 'set-game-config': return 'Alterar regras/câmara do jogo';
    case 'set-world-config': return 'Alterar mundo/terreno';
    case 'replace-project': return command.label || 'Substituir cena';
    case 'snapshot': return command.label || 'Guardar snapshot';
  }
}

function sanitizeGamePatch(patch: Partial<Game3DConfig>): Partial<Game3DConfig> {
  const out: Partial<Game3DConfig> = {};
  if (typeof patch.enabled === 'boolean') out.enabled = patch.enabled;
  if (patch.gravity !== undefined) out.gravity = clamp(finite(patch.gravity, DEFAULT_GAME3D.gravity), 1, 40);
  if (patch.moveSpeed !== undefined) out.moveSpeed = clamp(finite(patch.moveSpeed, DEFAULT_GAME3D.moveSpeed), 0.5, 14);
  if (patch.jumpPower !== undefined) out.jumpPower = clamp(finite(patch.jumpPower, DEFAULT_GAME3D.jumpPower), 1, 18);
  if (patch.enemySpeed !== undefined) out.enemySpeed = clamp(finite(patch.enemySpeed, DEFAULT_GAME3D.enemySpeed), 0, 10);
  if (patch.lives !== undefined) out.lives = Math.round(clamp(finite(patch.lives, DEFAULT_GAME3D.lives), 1, 99));
  if (patch.scoreTarget !== undefined) out.scoreTarget = Math.round(clamp(finite(patch.scoreTarget, DEFAULT_GAME3D.scoreTarget), 1, 100000));
  if (typeof patch.cameraFollow === 'boolean') out.cameraFollow = patch.cameraFollow;
  if (patch.objective !== undefined) out.objective = cleanName(patch.objective, DEFAULT_GAME3D.objective, 160);
  if (patch.cameraYaw !== undefined) out.cameraYaw = clamp(finite(patch.cameraYaw, -18), -180, 180);
  if (patch.cameraPitch !== undefined) out.cameraPitch = clamp(finite(patch.cameraPitch, 27), -75, 75);
  if (patch.cameraZoom !== undefined) out.cameraZoom = clamp(finite(patch.cameraZoom, 1.38), 0.16, 2.6);
  if (patch.cameraMode !== undefined) out.cameraMode = cleanName(patch.cameraMode, '', 80);
  if (patch.controlProfile !== undefined) out.controlProfile = cleanName(patch.controlProfile, 'platform', 40);
  if (patch.gamepadLayout !== undefined) out.gamepadLayout = cleanName(patch.gamepadLayout, 'xbox', 40);
  if (patch.referenceId !== undefined) out.referenceId = cleanName(patch.referenceId, '', 80);
  if (patch.referenceName !== undefined) out.referenceName = cleanName(patch.referenceName, '', 80);
  if (Array.isArray(patch.customRules)) out.customRules = patch.customRules.map((r) => cleanName(r, '', 160)).filter(Boolean).slice(0, 24);
  return out;
}

/**
 * CommandBus: única porta auditável para alterações estruturais à cena.
 * Não executa código arbitrário; só comandos tipados e validados.
 */
export function executeSceneCommand(
  project: Studio3DProject,
  command: SceneCommand,
  options: { source?: SceneSource; snapshotBefore?: boolean; record?: boolean } = {},
): CommandResult {
  const source = options.source || 'system';
  const before = createSceneDocument(project, { label: 'Antes do comando', source });
  const warnings: string[] = [];
  let next = cloneProject(project);
  let ok = true;
  let snapshot: SceneDocument | undefined;

  const findObject = (id: string) => next.objects.find((o) => o.id === id);
  const fail = (message: string) => { ok = false; warnings.push(message); };

  switch (command.type) {
    case 'snapshot': {
      const stored = createAndStoreSceneSnapshot(next, command.label || 'Snapshot pelo CommandBus', source);
      snapshot = stored.document;
      if (!stored.stored) fail(stored.warning || 'Snapshot não guardado.');
      else if (stored.warning) warnings.push(stored.warning);
      break;
    }
    case 'rename-scene':
      next = { ...next, name: cleanName(command.name, next.name, 44) };
      break;
    case 'add-object': {
      if (next.objects.length >= MAX_SCENE_OBJECTS) { fail(`Limite de ${MAX_SCENE_OBJECTS} objetos atingido.`); break; }
      const object = makeObject3D(command.kind, cleanName(command.name, command.kind), command.color || '#10b981');
      if (command.role) object.role = command.kind === 'glb' && command.role === 'player' ? 'npc' : command.role; // v228 GLB nunca jogador
      const objects = object.role === 'player'
        ? [...next.objects.map((o) => o.role === 'player' ? { ...o, role: 'npc' as const } : o), object]
        : [...next.objects, object];
      next = { ...next, objects };
      break;
    }
    case 'remove-object': {
      const object = findObject(command.objectId);
      if (!object) fail('Objeto não encontrado; nada removido.');
      else if (object.locked) fail(`“${object.name}” está bloqueado; desbloqueia antes de remover.`);
      else next = { ...next, objects: next.objects.filter((o) => o.id !== object.id) };
      break;
    }
    case 'rename-object': {
      const object = findObject(command.objectId);
      if (!object) fail('Objeto não encontrado; nada renomeado.');
      else next = { ...next, objects: next.objects.map((o) => o.id === object.id ? { ...o, name: cleanName(command.name, o.name) } : o) };
      break;
    }
    case 'set-role': {
      const object = findObject(command.objectId);
      if (!object) fail('Objeto não encontrado; papel não alterado.');
      else next = {
        ...next,
        objects: next.objects.map((o) => o.id === object.id
          ? { ...o, role: o.kind === 'glb' && command.role === 'player' ? 'npc' as const : command.role } // v228
          : command.role === 'player' && o.role === 'player' ? { ...o, role: 'npc' as const } : o),
      };
      break;
    }
    case 'set-animation': {
      const object = findObject(command.objectId);
      if (!object) fail('Objeto não encontrado; animação não alterada.');
      else next = {
        ...next,
        objects: next.objects.map((o) => o.id === object.id ? {
          ...o,
          animation: command.animation,
          animSpeed: clamp(finite(command.speed, o.animSpeed), 0.1, 3),
          animAmp: clamp(finite(command.amp, o.animAmp), 0.1, 3),
        } : o),
      };
      break;
    }
    case 'transform-object': {
      const object = findObject(command.objectId);
      if (!object) fail('Objeto não encontrado; transformação não aplicada.');
      else if (object.locked && command.patch.locked !== false) fail(`“${object.name}” está bloqueado; transformação recusada.`);
      else {
        const p = command.patch;
        next = {
          ...next,
          objects: next.objects.map((o) => o.id === object.id ? {
            ...o,
            x: p.x === undefined ? o.x : clamp(finite(p.x, o.x), -96, 96),
            y: p.y === undefined ? o.y : clamp(finite(p.y, o.y), -24, 48),
            z: p.z === undefined ? o.z : clamp(finite(p.z, o.z), -96, 96),
            rx: p.rx === undefined ? o.rx : clamp(finite(p.rx, o.rx), -360, 360),
            ry: p.ry === undefined ? o.ry : clamp(finite(p.ry, o.ry), -360, 360),
            rz: p.rz === undefined ? o.rz : clamp(finite(p.rz, o.rz), -360, 360),
            sx: p.sx === undefined ? o.sx : clamp(Math.abs(finite(p.sx, o.sx)) || 1, 0.05, 24),
            sy: p.sy === undefined ? o.sy : clamp(Math.abs(finite(p.sy, o.sy)) || 1, 0.05, 24),
            sz: p.sz === undefined ? o.sz : clamp(Math.abs(finite(p.sz, o.sz)) || 1, 0.05, 24),
            visible: p.visible === undefined ? o.visible : p.visible,
            locked: p.locked === undefined ? o.locked : p.locked,
          } : o),
        };
      }
      break;
    }
    case 'set-game-config':
      next = { ...next, game: { ...DEFAULT_GAME3D, ...(next.game || {}), ...sanitizeGamePatch(command.patch) } };
      break;
    case 'set-world-config':
      next = { ...next, world: normalizeWorld3D({ ...normalizeWorld3D(next.world), ...command.patch }) };
      break;
    case 'replace-project': {
      const validated = validateSceneDocument(command.project);
      if (!validated.ok || !validated.document) fail(validated.errors.join(' ') || 'Cena inválida; substituição recusada.');
      else {
        warnings.push(...validated.warnings);
        next = cloneProject(validated.document.project);
      }
      break;
    }
  }

  if (!ok) next = cloneProject(project);
  next.updatedAt = Date.now();
  const after = createSceneDocument(next, { label: commandLabel(command), source });
  const changed = before.checksum !== after.checksum;

  if (ok && changed && options.snapshotBefore && command.type !== 'snapshot') {
    const stored = createAndStoreSceneSnapshot(project, `Antes: ${commandLabel(command)}`, source);
    snapshot = stored.document;
    if (!stored.stored && stored.warning) warnings.push(stored.warning);
    else if (stored.warning) warnings.push(stored.warning);
  }

  const receipt: CommandReceipt = {
    id: uid('cmd'),
    at: Date.now(),
    source,
    type: command.type,
    label: commandLabel(command),
    ok,
    changed,
    beforeChecksum: before.checksum,
    afterChecksum: after.checksum,
    snapshotId: snapshot?.id,
    warnings,
  };
  if (options.record !== false) recordReceipt(receipt);
  const diff = diffSceneDocuments(before, after);
  return {
    project: next,
    receipt,
    before,
    after,
    snapshot,
    message: ok
      ? `🧭 CommandBus: ${receipt.label}${changed ? ` aplicado (${diff.join('; ') || 'cena atualizada'})` : ' sem alteração'} · checksum ${after.checksum.slice(0, 8)}${snapshot ? ' · snapshot prévio guardado para undo' : ''}.`
      : `⚠️ CommandBus recusou: ${warnings.join(' ') || 'comando inválido'} Cena intacta.`,
  };
}

export function restoreSceneSnapshot(
  current: Studio3DProject,
  snapshotId: string,
  source: SceneSource = 'studio',
): CommandResult {
  const snapshot = loadSceneSnapshots().find((d) => d.id === snapshotId);
  if (!snapshot) {
    const doc = createSceneDocument(current, { source });
    const receipt: CommandReceipt = {
      id: uid('cmd'), at: Date.now(), source, type: 'restore-snapshot', label: 'Restaurar snapshot',
      ok: false, changed: false, beforeChecksum: doc.checksum, afterChecksum: doc.checksum,
      warnings: ['Snapshot não encontrado.'],
    };
    recordReceipt(receipt);
    return { project: current, receipt, before: doc, after: doc, message: '⚠️ Snapshot não encontrado; cena intacta.' };
  }
  const result = executeSceneCommand(current, { type: 'replace-project', project: snapshot.project, label: `Restaurar snapshot “${snapshot.label}”` }, { source, snapshotBefore: true });
  result.receipt.type = 'restore-snapshot';
  result.receipt.snapshotId = result.snapshot?.id;
  recordReceipt(result.receipt);
  return result;
}

/** Undo seguro: só desfaz se a cena atual ainda for exatamente o resultado do último comando. */
export function undoLastSceneCommand(current: Studio3DProject, source: SceneSource = 'chat'): CommandResult {
  const currentDoc = createSceneDocument(current, { source });
  const receipt = loadCommandReceipts().find((r) => r.ok && r.changed && r.snapshotId && !r.undoneAt && r.type !== 'undo');
  if (!receipt?.snapshotId) {
    const failed: CommandReceipt = {
      id: uid('cmd'), at: Date.now(), source, type: 'undo', label: 'Desfazer último comando',
      ok: false, changed: false, beforeChecksum: currentDoc.checksum, afterChecksum: currentDoc.checksum,
      warnings: ['Não há comando com snapshot prévio para desfazer.'],
    };
    recordReceipt(failed);
    return { project: current, receipt: failed, before: currentDoc, after: currentDoc, message: '↩️ Nada para desfazer pelo CommandBus (sem snapshot prévio).' };
  }
  if (receipt.afterChecksum !== currentDoc.checksum) {
    const failed: CommandReceipt = {
      id: uid('cmd'), at: Date.now(), source, type: 'undo', label: 'Desfazer último comando',
      ok: false, changed: false, beforeChecksum: currentDoc.checksum, afterChecksum: currentDoc.checksum,
      snapshotId: receipt.snapshotId,
      warnings: ['A cena mudou depois desse comando; undo recusado para não apagar trabalho novo. Restaura um snapshot manualmente se quiseres.'],
    };
    recordReceipt(failed);
    return { project: current, receipt: failed, before: currentDoc, after: currentDoc, message: `⚠️ ${failed.warnings[0]}` };
  }
  const snapshot = loadSceneSnapshots().find((d) => d.id === receipt.snapshotId);
  if (!snapshot) {
    const failed: CommandReceipt = {
      id: uid('cmd'), at: Date.now(), source, type: 'undo', label: 'Desfazer último comando',
      ok: false, changed: false, beforeChecksum: currentDoc.checksum, afterChecksum: currentDoc.checksum,
      warnings: ['Snapshot prévio já não existe.'],
    };
    recordReceipt(failed);
    return { project: current, receipt: failed, before: currentDoc, after: currentDoc, message: '⚠️ Snapshot prévio já não existe; cena intacta.' };
  }
  const restored = cloneProject(snapshot.project);
  restored.updatedAt = Date.now();
  const after = createSceneDocument(restored, { label: `Undo: ${receipt.label}`, source });
  const undoReceipt: CommandReceipt = {
    id: uid('cmd'), at: Date.now(), source, type: 'undo', label: `Desfazer: ${receipt.label}`,
    ok: true, changed: currentDoc.checksum !== after.checksum,
    beforeChecksum: currentDoc.checksum, afterChecksum: after.checksum,
    snapshotId: snapshot.id, warnings: [],
  };
  const receipts = loadCommandReceipts().map((r) => r.id === receipt.id ? { ...r, undoneAt: Date.now() } : r);
  try { localStorage.setItem(COMMAND_RECEIPTS_KEY, JSON.stringify([undoReceipt, ...receipts].slice(0, 80))); } catch { /* quota */ }
  return {
    project: restored, receipt: undoReceipt, before: currentDoc, after, snapshot,
    message: `↩️ Desfeito pelo CommandBus: ${receipt.label}. Cena voltou ao snapshot prévio (checksum ${after.checksum.slice(0, 8)}).`,
  };
}

export type SceneChatCommand =
  | { kind: 'snapshot'; label?: string }
  | { kind: 'list-snapshots' }
  | { kind: 'restore-latest' }
  | { kind: 'undo' }
  | { kind: 'scene-info' }
  | { kind: 'command-history' }
  | { kind: 'help' };

export function parseSceneChatCommand(text: string): SceneChatCommand | null {
  const raw = text.trim();
  const t = normText(raw);
  if (/^\/(scene|scenedocument|snapshot|snapshots|commandbus)\b/.test(t)) {
    if (/historico|history|recibos/.test(t)) return { kind: 'command-history' };
    if (/lista|listar/.test(t)) return { kind: 'list-snapshots' };
    if (/restaura|restore|volta/.test(t)) return { kind: 'restore-latest' };
    if (/undo|desfaz/.test(t)) return { kind: 'undo' };
    if (/ajuda|help/.test(t)) return { kind: 'help' };
    const label = raw.replace(/^\/(scene|scenedocument|snapshot|snapshots|commandbus)\s*/i, '').trim();
    return label ? { kind: 'snapshot', label: label.slice(0, 80) } : { kind: 'scene-info' };
  }
  if (/^(guarda|cria|faz|salva)\s+(um\s+)?snapshot\b/.test(t)) {
    const label = raw.replace(/^(guarda|cria|faz|salva)\s+(um\s+)?snapshot\s*(da cena|do jogo)?\s*[:\-]?\s*/i, '').trim();
    return { kind: 'snapshot', label: label ? label.slice(0, 80) : undefined };
  }
  if (/^(lista|mostra)\s+(os\s+)?snapshots\b/.test(t)) return { kind: 'list-snapshots' };
  if (/^(restaura|volta ao|recupera)\s+(o\s+)?(ultimo\s+)?snapshot\b/.test(t)) return { kind: 'restore-latest' };
  if (/^(desfaz|undo)\s+(o\s+)?(ultimo\s+)?(comando|alteracao|mudanca)\b/.test(t) || t === 'desfaz o ultimo comando') return { kind: 'undo' };
  if (/^(mostra|qual e|info)\s+.*\b(scenedocument|checksum da cena|estado da cena)\b/.test(t)) return { kind: 'scene-info' };
  if (/^(mostra|lista)\s+.*\b(historico de comandos|commandbus|recibos de comandos)\b/.test(t)) return { kind: 'command-history' };
  return null;
}

export const SCENE_DOCUMENT_HELP = [
  '🧭 **SceneDocument + CommandBus** (scene-document-commandbus-glb-preflight-credits-v203)',
  '• `/snapshot nome` ou “guarda snapshot da cena” — guarda uma cópia versionada restaurável.',
  '• `/snapshots` — lista snapshots · “restaura o último snapshot” — volta atrás (guarda antes a cena atual).',
  '• “desfaz o último comando” — undo seguro só se a cena não mudou depois desse comando.',
  '• `/scene` — checksum, objetos, jogador, GLB/triângulos e tamanho do documento.',
  '• `/commandbus` — últimos recibos auditáveis (chat/estúdio/IA), sem executar código arbitrário.',
  '• No Estúdio 3D → Game Studio AI: exportar/importar SceneDocument JSON validado.',
].join('\n');

export function sceneDocumentSummary(project: Studio3DProject): string {
  const doc = createSceneDocument(project, { source: 'chat' });
  const snapshots = loadSceneSnapshots();
  return [
    `🧭 **SceneDocument · ${doc.name}**`,
    `Checksum \`${doc.checksum}\` · schema v${doc.schemaVersion} · ${(doc.stats.bytes / 1024).toFixed(1)} KB`,
    `${doc.stats.objects} objetos (${doc.stats.visible} visíveis) · ${doc.stats.players} jogador · ${doc.stats.enemies} inimigos · ${doc.stats.items} itens`,
    `${doc.stats.glbObjects} GLB (${doc.stats.glbTriangles.toLocaleString('pt-PT')} triângulos originais) · ${doc.stats.animations} animações · ${doc.stats.keyframes} keyframes`,
    `${snapshots.length} snapshot(s) guardado(s) neste telemóvel. Diz \`/snapshot nome\`, \`/snapshots\` ou “desfaz o último comando”.`,
  ].join('\n');
}

export function sceneSnapshotsSummary(): string {
  const snapshots = loadSceneSnapshots();
  if (!snapshots.length) return '📸 Ainda não há snapshots. Diz `/snapshot antes do boss` ou guarda no painel SceneDocument do Estúdio 3D.';
  return [
    `📸 **Snapshots da cena (${snapshots.length})**`,
    ...snapshots.map((s, i) => `${i + 1}. **${s.label}** — ${new Date(s.createdAt).toLocaleString('pt-PT')} · ${s.stats.objects} objetos · checksum \`${s.checksum.slice(0, 8)}\``),
    'Diz “restaura o último snapshot” ou restaura um específico no painel do Estúdio 3D.',
  ].join('\n');
}

export function commandReceiptsSummary(limit = 8): string {
  const receipts = loadCommandReceipts().slice(0, limit);
  if (!receipts.length) return '🧭 CommandBus ainda sem recibos. Comandos estruturais do chat/estúdio/IA ficam auditáveis aqui.';
  return [
    '🧭 **CommandBus — últimos comandos**',
    ...receipts.map((r) => `${r.ok ? '✓' : '⚠️'} ${new Date(r.at).toLocaleTimeString('pt-PT')} · ${r.source} · ${r.label} · ${r.beforeChecksum.slice(0, 8)} → ${r.afterChecksum.slice(0, 8)}${r.undoneAt ? ' · desfeito' : ''}`),
  ].join('\n');
}
