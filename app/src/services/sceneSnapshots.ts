// v294 snapshot + rollback por edição (ideia adaptada do vídeo Baku que o
// Joao mandou 2026-12-16: snapshots contínuos da cena com rollback exato
// ao momento antes do erro — sem copiar nada; o Baku é desktop e não corre
// no browser do telemóvel, o padrão é que entra no híbrido do Joao).
// Antes de cada edição do híbrido (um clique ou chat) e de cada
// criação/substituição de jogo, guarda-se o estado completo restaurável.
// «↩ Voltar atrás» restaura exatamente esse estado; «Refazer» volta à
// edição desfeita. Leve: sem data-URLs de imagem (ficam na galeria),
// máximo 8 snapshots e teto de bytes — os antigos saem primeiro.
import { sanitizeStudio3DProject, type Studio3DProject } from './studio3d';

export const sceneSnapshotsVersion = 'snapshot-rollback-hibrido-v294';
export const SNAPSHOT_KNOWLEDGE = 'SNAPSHOT ROLLBACK v294: antes de cada edição do híbrido visual+código (um clique/painel ou chat) e de cada criação/substituição de jogo, a app guarda um snapshot leve do estado anterior (máx. 8, sem imagens embebidas). «Voltar atrás» no painel Jogo jogável ou no chat restaura exatamente esse estado; «Refazer» repõe a edição desfeita. Nunca código para a pessoa copiar.';

export interface SceneSnapshot { id: string; label: string; at: number; project: Studio3DProject }
const UNDO_KEY = 'sm_scene_snapshots_v294';
const REDO_KEY = 'sm_scene_redo_v294';
export const MAX_SNAPSHOTS = 8;
const MAX_TOTAL_BYTES = 1_200_000; // ~1,2 MB no telemóvel, chega e sobra

/** Cópia leve restaurável: sem data-URLs (a galeria guarda as imagens). */
export function leanProjectCopy(project: Studio3DProject): Studio3DProject {
  const clean = sanitizeStudio3DProject(project);
  return { ...clean, objects: clean.objects.map((o) => ({
    ...o,
    imageUrl: o.imageUrl?.startsWith('data:') ? undefined : o.imageUrl,
    textureImageUrl: o.textureImageUrl?.startsWith('data:') ? undefined : o.textureImageUrl,
  })) };
}

/** Pura: junta um snapshot à pilha com limites (contagem + bytes). */
export function pushSnapshot(stack: SceneSnapshot[], snap: SceneSnapshot): SceneSnapshot[] {
  const fingerprint = (p: Studio3DProject) => JSON.stringify({ ...p, updatedAt: 0 });
  // Sem duplicar: editar duas vezes sem mudar nada não enche a pilha.
  if (stack.length && fingerprint(stack[stack.length - 1].project) === fingerprint(snap.project)) return stack;
  let next = [...stack, snap].slice(-MAX_SNAPSHOTS);
  while (next.length > 1 && JSON.stringify(next).length > MAX_TOTAL_BYTES) next = next.slice(1);
  return next;
}

function readStack(key: string): SceneSnapshot[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const list = JSON.parse(raw) as SceneSnapshot[];
    if (!Array.isArray(list)) return [];
    return list.filter((s) => s && s.project && Array.isArray(s.project.objects)).slice(-MAX_SNAPSHOTS);
  } catch { return []; }
}
function writeStack(key: string, stack: SceneSnapshot[]): boolean {
  try { localStorage.setItem(key, JSON.stringify(stack)); return true; }
  catch {
    // Quota: tenta só com o snapshot mais recente antes de desistir.
    try { localStorage.setItem(key, JSON.stringify(stack.slice(-1))); return stack.length > 0; }
    catch { return false; }
  }
}

export const listSceneSnapshots = (): SceneSnapshot[] => readStack(UNDO_KEY);
export const latestSceneSnapshot = (): SceneSnapshot | null => readStack(UNDO_KEY).slice(-1)[0] || null;
export const canRedoSceneEdit = (): boolean => readStack(REDO_KEY).length > 0;

/** Chamar ANTES de aplicar a edição/criação. Devolve o rótulo guardado. */
export function snapshotBeforeEdit(project: Studio3DProject, label: string): string | null {
  if (!project || !Array.isArray(project.objects) || !project.objects.length) return null;
  const snap: SceneSnapshot = {
    id: `snap_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    label: String(label || 'Antes desta edição').slice(0, 90),
    at: Date.now(),
    project: leanProjectCopy(project),
  };
  const stack = readStack(UNDO_KEY);
  const next = pushSnapshot(stack, snap);
  if (next === stack) return stack[stack.length - 1]?.label || null; // igual ao anterior
  if (!writeStack(UNDO_KEY, next)) return null;
  writeStack(REDO_KEY, []); // edição nova invalida o refazer antigo
  return snap.label;
}

/** Restaura o estado anterior exato; o estado atual fica para «Refazer». */
export function rollbackSceneEdit(current: Studio3DProject): { project: Studio3DProject; label: string } | null {
  const stack = readStack(UNDO_KEY);
  const snap = stack[stack.length - 1];
  if (!snap) return null;
  writeStack(UNDO_KEY, stack.slice(0, -1));
  writeStack(REDO_KEY, pushSnapshot(readStack(REDO_KEY), {
    id: `redo_${Date.now()}`, label: snap.label, at: Date.now(), project: leanProjectCopy(current),
  }));
  return { project: sanitizeStudio3DProject(snap.project), label: snap.label };
}

/** Repõe a edição desfeita pelo «Voltar atrás». */
export function redoSceneEdit(current: Studio3DProject): { project: Studio3DProject; label: string } | null {
  const stack = readStack(REDO_KEY);
  const snap = stack[stack.length - 1];
  if (!snap) return null;
  writeStack(REDO_KEY, stack.slice(0, -1));
  writeStack(UNDO_KEY, pushSnapshot(readStack(UNDO_KEY), {
    id: `snap_${Date.now()}`, label: snap.label, at: Date.now(), project: leanProjectCopy(current),
  }));
  return { project: sanitizeStudio3DProject(snap.project), label: snap.label };
}

export const ROLLBACK_CHAT_NOTE = '↩ Guardei o estado anterior: escreve «voltar atrás» (ou Jogo 3D → Jogo jogável → Voltar atrás) para desfazer exatamente esta edição.';

export function validateSceneSnapshots(): boolean {
  const mk = (name: string, n: number): Studio3DProject => sanitizeStudio3DProject({
    name, durationFrames: 96, fps: 24, shading: 'solid', updatedAt: 0,
    objects: [{ id: 'p', name: 'Jogador', kind: 'character', role: 'player', animation: 'idle', x: n, y: 0, z: 0, imageUrl: 'data:image/png;base64,AAAA' }],
  } as never);
  let stack: SceneSnapshot[] = [];
  for (let i = 0; i < 12; i++) stack = pushSnapshot(stack, { id: `s${i}`, label: `edição ${i}`, at: i, project: leanProjectCopy(mk(`Jogo ${i}`, i)) });
  const deduped = pushSnapshot(stack, { id: 'dup', label: 'igual', at: 99, project: stack[stack.length - 1].project });
  const lean = leanProjectCopy(mk('Leve', 1));
  return stack.length === MAX_SNAPSHOTS
    && stack[0].label === 'edição 4' && stack[stack.length - 1].label === 'edição 11'
    && deduped === stack
    && !lean.objects[0].imageUrl
    && JSON.stringify(stack).length <= MAX_TOTAL_BYTES;
}
