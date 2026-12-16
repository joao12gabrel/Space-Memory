// v305 blueprint editável + versões + defaults aprendidos + validação de
// esquema leve própria. Auditoria de repositórios (2026-12-16, doc V305):
// zod/ajv/rete/litegraph/xstate/immer/fast-json-patch avaliados e
// recusados — peso/licença/duplicação sem ganho provado no telemóvel.
// O blueprint continua interno: edita-se por painel/chat, nunca código
// para a pessoa copiar.
import { sanitizeGameLogic, sanitizeStudio3DProject, type Studio3DProject, type StoredGameBlueprint } from './studio3d';
import { normText } from './chatGalleryTasks';

export const blueprintEditorVersion = 'blueprint-editavel-versoes-defaults-v305';
export const BLUEPRINT_EDITOR_KNOWLEDGE = 'BLUEPRINT EDITAVEL v305 (blueprint-editavel-versoes-defaults-v305): painel Jogo jogavel mostra o blueprint do jogo aberto e deixa ligar/desligar sistemas/HUD/acessorios e mudar camara — a cena/HUD reagem ja, com snapshot antes e voltar atras; historico curto de versoes do blueprint com voltar atras/refazer; chat aceita «blueprint: liga minimapa / desliga moedas / camara primeira pessoa»; feedback Fixe guarda defaults preferidos do genero (sistemas/camara/tempo) aplicados nas proximas criacoes e ditos na mensagem; nenhum blueprint invalido chega a cena (validacao de esquema leve propria antes de aplicar — zod/ajv/rete/xstate avaliados e recusados por peso sem ganho no telemovel).';

// ---------- validação de esquema (leve, própria) ----------
const GENRES = new Set(['endless','fishing','sandbox','sports','racing','platform','fps','survival','fighting','puzzle','adventure','city','horror','tower','hide']);
const ENVS = new Set(['plains','forest','mountains','desert','snow','island','city','canyon','arena']);
const CAMERA_MODES = new Set(['behind','front','side','top','first']);
export function validateBlueprintSchema(bp: unknown): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!bp || typeof bp !== 'object') return { ok: false, errors: ['blueprint não é objeto'] };
  const b = bp as Record<string, unknown>;
  if (typeof b.title !== 'string' || !b.title.trim()) errors.push('título em falta');
  if (typeof b.genre !== 'string' || !GENRES.has(b.genre)) errors.push(`género inválido: ${String(b.genre)}`);
  if (typeof b.environment !== 'string' || !ENVS.has(b.environment)) errors.push(`ambiente inválido: ${String(b.environment)}`);
  if (!Array.isArray(b.entities) || b.entities.length < 1) errors.push('sem entidades');
  if (!Array.isArray(b.systems)) errors.push('sistemas não é lista');
  if (!b.variables || typeof b.variables !== 'object' || !Object.values(b.variables as object).every((v) => Number.isFinite(v))) errors.push('variáveis inválidas');
  const cam = b.camera as Record<string, unknown> | undefined;
  if (!cam || !CAMERA_MODES.has(String(cam.mode)) || !Number.isFinite(cam.yaw) || !Number.isFinite(cam.pitch) || !Number.isFinite(cam.zoom)) errors.push('câmara inválida');
  const pal = b.palette as Record<string, unknown> | undefined;
  if (!pal || !['sky','ground','accent','menu'].every((k) => /^#[0-9a-f]{6}$/i.test(String(pal[k])))) errors.push('paleta inválida');
  if (!b.relevant || typeof b.relevant !== 'object' || !Object.values(b.relevant as object).every((v) => typeof v === 'boolean')) errors.push('sistemas relevantes inválidos');
  return { ok: errors.length === 0, errors };
}

// ---------- sistemas editáveis (relevant -> lógica/HUD reais) ----------
export const EDITABLE_SYSTEMS: Array<{ key: string; label: string }> = [
  { key: 'coins', label: '🪙 Moedas' }, { key: 'health', label: '❤️ Vida no HUD' },
  { key: 'ammo', label: '🔫 Munições' }, { key: 'weapons', label: '🎯 Armas' },
  { key: 'inventory', label: '🎒 Inventário' }, { key: 'minimap', label: '🗺️ Minimapa' },
  { key: 'gps', label: '📍 GPS' }, { key: 'teams', label: '👥 Equipas/placar' },
  { key: 'killFeed', label: '💥 Feed de abates' }, { key: 'powerups', label: '⭐ Power-ups' },
  { key: 'missions', label: '📋 Missões' }, { key: 'stamina', label: '🏃 Fôlego' },
  { key: 'cover', label: '🧱 Cobertura' }, { key: 'nameplates', label: '🏷️ Nomes' },
  { key: 'score', label: '🏆 Pontos/contador' }, { key: 'checkpoint', label: '🚩 Checkpoint' },
  { key: 'spectator', label: '👁️ Espectador' }, { key: 'shop', label: '🛒 Loja' },
];
const LABEL_PT: Record<string, string> = Object.fromEntries(EDITABLE_SYSTEMS.map((s) => [s.key, s.label.replace(/^\S+\s/, '')]));

/** Aplica o `relevant` do blueprint à lógica/HUD reais — a cena reage já
 * (HUD, sistemas, perspetiva) sem reconstruir o mapa nem perder edições. */
export function applyRelevantToProject(project: Studio3DProject, relevant: Record<string, boolean>): Studio3DProject {
  const logic = sanitizeGameLogic(project.game?.logic);
  const rel = relevant || {};
  const next = sanitizeGameLogic({ ...logic,
    coinsEnabled: !!rel.coins, minimapEnabled: !!rel.minimap, gpsEnabled: !!rel.gps,
    shopEnabled: !!rel.shop, nameplates: rel.nameplates !== false,
    coverEnabled: !!rel.cover, staminaEnabled: !!rel.stamina,
    systems: { ...logic.systems,
      ammoEnabled: !!rel.ammo, inventoryEnabled: !!rel.inventory,
      killFeedEnabled: !!rel.killFeed, teamsEnabled: !!rel.teams,
      scoreboardEnabled: !!rel.teams, powerupsEnabled: !!rel.powerups,
      checkpointEnabled: !!rel.checkpoint || !!rel.gps,
      spectatorEnabled: !!rel.spectator, spectatorOnDeath: !!rel.spectator,
      magazineSize: rel.ammo ? (logic.systems.magazineSize || 12) : 0,
      reserveAmmo: rel.ammo ? (logic.systems.reserveAmmo || 48) : 0 },
    hud: { ...logic.hud, coinsEnabled: !!rel.coins, healthEnabled: !!rel.health,
      ammoEnabled: !!rel.ammo, scoreEnabled: rel.score !== false },
  });
  return sanitizeStudio3DProject({ ...project, game: { ...(project.game as object), logic: next } as Studio3DProject['game'], updatedAt: Date.now() });
}

function withBlueprint(project: Studio3DProject, bp: StoredGameBlueprint): Studio3DProject {
  const logic = sanitizeGameLogic(project.game?.logic);
  return sanitizeStudio3DProject({ ...project,
    game: { ...(project.game as object), logic: sanitizeGameLogic({ ...logic, blueprint: bp }) } as Studio3DProject['game'],
    updatedAt: Date.now() });
}

// ---------- versões do blueprint (histórico curto) ----------
const HISTORY_KEY = 'sm_blueprint_history_v305';
interface BpHistory { title: string; past: StoredGameBlueprint[]; future: StoredGameBlueprint[] }
function readHistory(): BpHistory | null {
  try { const h = JSON.parse(localStorage.getItem(HISTORY_KEY) || 'null'); return h && Array.isArray(h.past) ? h : null; } catch { return null; }
}
function saveHistory(h: BpHistory | null) {
  try { if (h) localStorage.setItem(HISTORY_KEY, JSON.stringify({ ...h, past: h.past.slice(-8), future: h.future.slice(-8) })); } catch { /* quota: histórico é bónus */ }
}
export function blueprintHistoryState(title: string): { canUndo: boolean; canRedo: boolean; versions: number } {
  const h = readHistory();
  if (!h || h.title !== title) return { canUndo: false, canRedo: false, versions: 0 };
  return { canUndo: h.past.length > 0, canRedo: h.future.length > 0, versions: h.past.length + 1 + h.future.length };
}
function pushHistory(before: StoredGameBlueprint) {
  const h = readHistory();
  const base: BpHistory = h && h.title === before.title ? h : { title: before.title, past: [], future: [] };
  saveHistory({ title: before.title, past: [...base.past, before], future: [] });
}

/** Edita um sistema do blueprint do jogo aberto; cena/HUD reagem já. */
export function editBlueprintSystem(project: Studio3DProject, key: string, on?: boolean): { project: Studio3DProject; note: string } | null {
  const bp = sanitizeGameLogic(project.game?.logic).blueprint;
  if (!bp || !EDITABLE_SYSTEMS.some((s) => s.key === key)) return null;
  const relevant = { ...(bp.relevant || {}) };
  const nextOn = on ?? !relevant[key];
  if (relevant[key] === nextOn) return { project, note: `🧩 Blueprint: ${LABEL_PT[key]} já estava ${nextOn ? 'ligado' : 'desligado'}.` };
  pushHistory(bp);
  const nextBp = { ...bp, relevant: { ...relevant, [key]: nextOn } };
  const check = validateBlueprintSchema(nextBp);
  if (!check.ok) return { project, note: `🧩 Blueprint inválido (${check.errors.join('; ')}) — não apliquei.` };
  return { project: applyRelevantToProject(withBlueprint(project, nextBp), nextBp.relevant),
    note: `🧩 Blueprint editado: ${LABEL_PT[key]} ${nextOn ? 'ligado' : 'desligado'} — HUD/sistemas reagiram já. Versão anterior guardada (voltar atrás no painel).` };
}

export function editBlueprintCamera(project: Studio3DProject, mode: string): { project: Studio3DProject; note: string } | null {
  const bp = sanitizeGameLogic(project.game?.logic).blueprint;
  if (!bp || !CAMERA_MODES.has(mode) || !bp.camera) return null;
  pushHistory(bp);
  const nextBp = { ...bp, camera: { ...bp.camera, mode } };
  const logic = sanitizeGameLogic(project.game?.logic);
  const withCam = sanitizeStudio3DProject({ ...withBlueprint(project, nextBp),
    game: { ...(project.game as object),
      cameraFollowMode: mode === 'first' ? 'behind' : mode,
      cameraMode: mode === 'first' ? '1ª pessoa' : mode === 'side' ? 'lateral' : mode === 'top' ? 'de topo' : mode === 'front' ? 'frente' : 'atrás do jogador',
      logic: sanitizeGameLogic({ ...logic, blueprint: nextBp, perspective: mode === 'first' ? 'first' : 'third' }),
    } as Studio3DProject['game'], updatedAt: Date.now() });
  const label = mode === 'first' ? '1ª pessoa' : mode === 'side' ? 'lateral' : mode === 'top' ? 'de topo' : mode === 'front' ? 'frente' : 'atrás do jogador';
  return { project: withCam, note: `🧩 Blueprint editado: câmara ${label}. Versão anterior guardada.` };
}

export function undoBlueprint(project: Studio3DProject): { project: Studio3DProject; note: string } | null {
  const bp = sanitizeGameLogic(project.game?.logic).blueprint;
  const h = readHistory();
  if (!bp || !h || h.title !== bp.title || !h.past.length) return null;
  const prev = h.past[h.past.length - 1];
  saveHistory({ title: h.title, past: h.past.slice(0, -1), future: [bp, ...h.future] });
  return { project: applyRelevantToProject(withBlueprint(project, prev), prev.relevant || {}),
    note: '↩ Blueprint: versão anterior reposta (sistemas/HUD como estavam).' };
}
export function redoBlueprint(project: Studio3DProject): { project: Studio3DProject; note: string } | null {
  const bp = sanitizeGameLogic(project.game?.logic).blueprint;
  const h = readHistory();
  if (!bp || !h || h.title !== bp.title || !h.future.length) return null;
  const next = h.future[0];
  saveHistory({ title: h.title, past: [...h.past, bp], future: h.future.slice(1) });
  return { project: applyRelevantToProject(withBlueprint(project, next), next.relevant || {}),
    note: '↪ Blueprint: edição refeita.' };
}

// ---------- defaults aprendidos por género («Fixe» guarda) ----------
const DEFAULTS_KEY = 'sm_blueprint_defaults_v305';
export interface BlueprintDefaults { relevant: Record<string, boolean>; cameraMode?: string; roundTimerSeconds?: number; at: number }
function readDefaults(): Record<string, BlueprintDefaults> {
  try { const d = JSON.parse(localStorage.getItem(DEFAULTS_KEY) || '{}'); return d && typeof d === 'object' ? d : {}; } catch { return {}; }
}
export function learnBlueprintDefaults(project: Studio3DProject): string | null {
  const logic = sanitizeGameLogic(project.game?.logic);
  const bp = logic.blueprint;
  if (!bp?.genre || !bp.relevant) return null;
  const all = readDefaults();
  all[bp.genre] = { relevant: { ...bp.relevant }, cameraMode: bp.camera?.mode,
    roundTimerSeconds: logic.systems.roundTimerSeconds || undefined, at: Date.now() };
  try { localStorage.setItem(DEFAULTS_KEY, JSON.stringify(all)); } catch { return null; }
  const on = Object.entries(bp.relevant).filter(([, v]) => v).map(([k]) => LABEL_PT[k] || k).join(', ');
  return `🧩 Defaults do género guardados do teu «Fixe» (${bp.genre}): ${on || 'sem extras'}${bp.camera?.mode ? ` · câmara ${bp.camera.mode}` : ''} — aplico nas próximas criações deste género.`;
}
export function learnedBlueprintDefaults(genre: string): BlueprintDefaults | null {
  return readDefaults()[genre] || null;
}
/** Aplica defaults aprendidos a um blueprint novo (só sistemas/câmara;
 * género/mapa/objetivo nunca mudam). Devolve nota honesta ou ''. */
export function applyLearnedDefaults<T extends { genre: string; relevant: Record<string, boolean>; camera: { mode: string } }>(bp: T): { bp: T; note: string } {
  const d = learnedBlueprintDefaults(bp.genre);
  if (!d) return { bp, note: '' };
  const relevant = { ...bp.relevant };
  const changed: string[] = [];
  for (const { key } of EDITABLE_SYSTEMS) {
    if (typeof d.relevant[key] === 'boolean' && relevant[key] !== d.relevant[key]) {
      relevant[key] = d.relevant[key];
      changed.push(`${LABEL_PT[key]} ${d.relevant[key] ? 'ligado' : 'desligado'}`);
    }
  }
  const camera = d.cameraMode && CAMERA_MODES.has(d.cameraMode) && bp.camera.mode !== d.cameraMode
    ? { ...bp.camera, mode: d.cameraMode } : bp.camera;
  if (camera !== bp.camera) changed.push(`câmara ${d.cameraMode}`);
  if (!changed.length) return { bp, note: '' };
  return { bp: { ...bp, relevant, camera },
    note: `🧩 Apliquei os defaults que aprendeste com «Fixe» neste género: ${changed.join(' · ')}.` };
}

// ---------- edição por chat ----------
const SYSTEM_ALIASES: Array<[RegExp, string]> = [
  [/minimapa/, 'minimap'], [/\bgps\b/, 'gps'], [/moedas?/, 'coins'], [/municoes|munições/, 'ammo'],
  [/armas?/, 'weapons'], [/inventario|inventário/, 'inventory'], [/equipas?|placar/, 'teams'],
  [/feed de abates|kill ?feed/, 'killFeed'], [/power-?ups?|poderes/, 'powerups'],
  [/missoes|missões/, 'missions'], [/folego|fôlego|stamina/, 'stamina'], [/cobertura|cover/, 'cover'],
  [/nomes/, 'nameplates'], [/pontos|contador|trofeu|troféu|taca|taça/, 'score'],
  [/checkpoint/, 'checkpoint'], [/espectador/, 'spectator'], [/loja/, 'shop'], [/\bvida\b/, 'health'],
];
export function parseBlueprintChatEdit(text: string): { key?: string; on?: boolean; camera?: string } | null {
  const t = normText(text);
  if (!/blueprint|plano do jogo/.test(t)) return null;
  const cam = /primeira pessoa|1a pessoa/.test(t) ? 'first' : /camara lateral|de lado/.test(t) ? 'side'
    : /de topo|vista de cima/.test(t) ? 'top' : /atras do jogador|terceira pessoa|3a pessoa/.test(t) ? 'behind' : undefined;
  if (cam) return { camera: cam };
  const on = /\b(liga|ligar|ativa|ativar|poe|põe|mete|adiciona|mostra)\b/.test(t) ? true
    : /\b(desliga|desligar|desativa|tira|remove|esconde|sem)\b/.test(t) ? false : undefined;
  if (on === undefined) return null;
  for (const [re, key] of SYSTEM_ALIASES) if (re.test(t)) return { key, on };
  return null;
}

export function validateBlueprintEditor(): boolean {
  const bp = { version: 'x', title: 'Shooter FPS', genre: 'fps', environment: 'arena', objective: 'x',
    entities: [{ id: 'jogador', name: 'Jogador', components: ['position'] }], systems: [],
    variables: { municoes: 12 }, missingSystems: [], sources: [], attempt: 1, learnedFromPrevious: [],
    sceneKind: 'fps', layout: 'arena', camera: { mode: 'first', yaw: 0, pitch: 0, zoom: 1 },
    palette: { sky: '#79b8ec', ground: '#475569', accent: '#ef4444', menu: '#dc2626' },
    relevant: { ammo: true, minimap: false, coins: false } as Record<string, boolean> } as unknown as StoredGameBlueprint;
  const project = sanitizeStudio3DProject({ name: 'Shooter FPS', objects: [], durationFrames: 96, fps: 24, shading: 'solid', updatedAt: 0,
    game: { logic: sanitizeGameLogic({ blueprint: bp }) } } as unknown as Studio3DProject);
  const edited = editBlueprintSystem(project, 'minimap', true);
  const undone = edited ? undoBlueprint(edited.project) : null;
  const redone = undone ? redoBlueprint(undone.project) : null;
  const invalid = validateBlueprintSchema({ ...bp, genre: 'inventado' });
  const chat = parseBlueprintChatEdit('blueprint: desliga as moedas');
  const learned = learnBlueprintDefaults(project);
  const applied = applyLearnedDefaults({ genre: 'fps', relevant: { ammo: false, minimap: true, coins: true } as Record<string, boolean>, camera: { mode: 'behind' } });
  return validateBlueprintSchema(bp).ok && !invalid.ok
    && !!edited && edited.project.game?.logic?.minimapEnabled === true
    && edited.project.game?.logic?.blueprint?.relevant?.minimap === true
    && !!undone && undone.project.game?.logic?.minimapEnabled === false
    && !!redone && redone.project.game?.logic?.minimapEnabled === true
    && chat?.key === 'coins' && chat?.on === false
    && !!learned && applied.bp.relevant.ammo === true && applied.bp.relevant.coins === false
    && applied.bp.camera.mode === 'first' && applied.note.includes('defaults');
}
