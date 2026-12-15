// biblioteca-jogos-guardados-v189: guardar jogos 3D em pastas, com
// referências (jogo/vídeo/câmara/regras que o Joao gostou) para reutilizar
// depois pelo chat ou no Estúdio. Tudo local no telemóvel.
import { sanitizeGameLogic, sanitizeStudio3DProject, type Studio3DProject } from './studio3d';
import { projectFingerprint, SAVE_WARNING } from './gameHome'; // v237 consistencia/backup

export const savedGamesVersion = 'horizontal-cheats-projetos-remix-v245+biblioteca-jogos-guardados-v189';
export const SAVED_GAMES_EVENT='sm-saved-games-changed-v245';
export const notifySavedGamesChanged=()=>{try{window.dispatchEvent(new Event(SAVED_GAMES_EVENT));}catch{}};
export const SAVED_GAMES_KEY = 'sm_saved_games_v189';
export const MAX_SAVED_GAMES = 30;

export interface GameReferenceNote {
  label: string;
  url?: string;
  note?: string;
  at: number;
}

export interface SavedGame {
  id: string;
  name: string;
  folder: string;
  savedAt: number;
  updatedAt: number;
  objects: number;
  reference?: string;
  references: GameReferenceNote[];
  version?: number; parentId?: string; remixOf?: string; // v245 remix/versoes
  project: Studio3DProject;
}

const clean = (s: string, max = 48) => s.trim().replace(/\s+/g, ' ').slice(0, max);
export const normGameName = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/** Remove data URLs grandes: a galeria guarda a imagem, o jogo guarda o id. */
export function stripHeavyImages(p: Studio3DProject): Studio3DProject {
  return {
    ...p,
    objects: p.objects.map((o) => ({
      ...o,
      imageUrl: o.imageUrl && o.imageUrl.startsWith('data:') ? undefined : o.imageUrl,
    })),
  };
}

export function loadSavedGames(): SavedGame[] {
  try {
    const raw = localStorage.getItem(SAVED_GAMES_KEY);
    const list = raw ? (JSON.parse(raw) as SavedGame[]) : [];
    if (!Array.isArray(list)) return [];
    return list.filter((g) => g && g.project && Array.isArray(g.project.objects))
      .slice(0, MAX_SAVED_GAMES)
      .map((g) => ({ ...g, version: Math.max(1,Math.round(Number(g.version)||1)), parentId:g.parentId?String(g.parentId).slice(0,80):undefined, remixOf:g.remixOf?String(g.remixOf).slice(0,64):undefined, name: clean(String(g.name || 'Jogo')), folder: clean(String(g.folder || 'Os meus jogos'), 36),
        references: Array.isArray(g.references) ? g.references.slice(0, 12) : [],
        project: sanitizeStudio3DProject(g.project) }));
  } catch { return []; }
}

let savedGamesError = '';
export const savedGamesSaveError = () => savedGamesError;
/** Devolve false + erro legível em quota (antes falhava em silêncio). */
export function persistSavedGames(list: SavedGame[]): boolean {
  try {
    localStorage.setItem(SAVED_GAMES_KEY, JSON.stringify(list.slice(0, MAX_SAVED_GAMES)));
    savedGamesError = ''; notifySavedGamesChanged(); return true;
  } catch {
    // Tenta guardar menos jogos antes de desistir.
    try {
      localStorage.setItem(SAVED_GAMES_KEY, JSON.stringify(list.slice(0, 10))); notifySavedGamesChanged();
      savedGamesError = 'Armazenamento quase cheio: só os 10 jogos mais recentes ficaram guardados.';
      return true;
    } catch {
      savedGamesError = 'Não consegui guardar a biblioteca de jogos: armazenamento cheio.';
      return false;
    }
  }
}

export function saveGameToLibrary(
  list: SavedGame[],
  project: Studio3DProject,
  opts: { name?: string; folder?: string; reference?: string; version?: number; parentId?: string; remixOf?: string; forceNew?: boolean } = {},
): { list: SavedGame[]; game: SavedGame; created: boolean } {
  const name = clean(opts.name || project.name || 'O meu jogo') || 'O meu jogo';
  const folder = clean(opts.folder || 'Os meus jogos', 36) || 'Os meus jogos';
  const existing = opts.forceNew ? undefined : list.find((g) => normGameName(g.name) === normGameName(name) && normGameName(g.folder) === normGameName(folder));
  const now = Date.now();
  const refs: GameReferenceNote[] = existing ? [...existing.references] : [];
  if (opts.reference?.trim()) {
    refs.unshift({ label: clean(opts.reference, 90), at: now });
  }
  const game: SavedGame = {
    id: existing?.id || `game_${now}_${Math.random().toString(36).slice(2, 6)}`,
    name, folder,
    savedAt: existing?.savedAt || now,
    updatedAt: now,
    objects: project.objects.length,
    reference: opts.reference?.trim() ? clean(opts.reference, 90) : existing?.reference,
    references: refs.slice(0, 12), version: opts.version||existing?.version||1, parentId: opts.parentId||existing?.parentId, remixOf: opts.remixOf||existing?.remixOf,
    project: stripHeavyImages(sanitizeStudio3DProject({ ...project, name })),
  };
  const next = [game, ...list.filter((g) => g.id !== game.id)].slice(0, MAX_SAVED_GAMES);
  return { list: next, game, created: !existing };
}

export function findSavedGame(list: SavedGame[], query: string): SavedGame | null {
  const q = normGameName(query);
  if (!q) return list[0] || null;
  return list.find((g) => normGameName(g.name) === q)
    || list.find((g) => normGameName(g.name).includes(q) || q.includes(normGameName(g.name)))
    || null;
}

export function addGameReference(list: SavedGame[], id: string, label: string, url?: string): SavedGame[] {
  return list.map((g) => g.id === id
    ? { ...g, reference: clean(label, 90), updatedAt: Date.now(), references: [{ label: clean(label, 90), url, at: Date.now() }, ...g.references].slice(0, 12) }
    : g);
}

export function savedGamesSummary(list: SavedGame[]): string {
  if (!list.length) return 'Ainda não tens jogos guardados. Diz “guarda o jogo chamado Aventura na pasta Favoritos” ou usa 📚 Biblioteca no Estúdio 3D.';
  const byFolder = new Map<string, SavedGame[]>();
  for (const g of list) byFolder.set(g.folder, [...(byFolder.get(g.folder) || []), g]);
  const lines = ['📚 **Os teus jogos guardados**'];
  for (const [folder, games] of byFolder) {
    lines.push(`📁 **${folder}**`);
    for (const g of games) {
      lines.push(`• **${g.name}**${(g.version||1)>1?` (v${g.version}${g.remixOf?`, remix de ${g.remixOf}`:''})`:''} — ${g.objects} objetos${g.reference ? ` · referência: ${g.reference}` : ''} · ${new Date(g.updatedAt).toLocaleDateString('pt-PT')}`);
    }
  }
  lines.push('Diz “abre o jogo Aventura”, “remix do jogo Aventura” (cria v2 reutilizando tudo), “apaga o jogo Aventura” (apaga no Estúdio e no menu/chat), “pré-visualizar jogo” ou “guarda referência: gostei da câmara 45 graus”.');
  return lines.join('\n');
}

/** Passos numerados de loading para tarefas 3D no chat (v189). */
export function gameTaskSteps(kind: string): string[] {
  const base: Record<string, string[]> = {
    create: ['A criar a tarefa do jogo 3D', 'A montar cena, chão e cenário', 'A programar jogador, inimigo e animações', 'A verificar controlos, gravidade e câmara', 'A guardar no Estúdio 3D'],
    program: ['A ler as regras que pediste', 'A programar física, pontos e vidas', 'A ajustar câmara e controlos', 'A verificar se o jogador mexe e salta'],
    repair: ['A diagnosticar o que não mexe', 'A corrigir jogador, chão e inimigo', 'A testar controlos e câmara', 'A guardar a correção no Estúdio'],
    reference: ['A ler a referência do jogo', 'A aplicar regras e mecânicas genéricas (sem copiar assets)', 'A montar elementos na cena', 'A verificar e guardar'],
    camera: ['A ler o ângulo da câmara', 'A mover a câmara com suavidade', 'A guardar a vista no projeto'],
    save: ['A preparar o jogo atual', 'A guardar na pasta da biblioteca', 'A registar referências e regras'],
    open: ['A procurar o jogo na biblioteca', 'A carregar cena, objetos e regras', 'A abrir no Estúdio 3D'],
    sprite: ['A criar/procurar o sprite', 'A guardar na galeria e na pasta', 'A meter o sprite na cena 3D'],
    studio: ['A criar a personagem/objeto 3D', 'A aplicar animação', 'A guardar no Estúdio 3D'],
  };
  return base[kind] || base.create;
}

export function stepsChecklist(steps: string[]): string {
  return steps.map((s, i) => `✓ Passo ${i + 1}: ${s}`).join('\n');
}

/** v237: o projeto atual esta guardado (mesmo conteudo) na Biblioteca? */
export function isProjectSaved(project: Studio3DProject): boolean {
  const fp = projectFingerprint(project);
  return loadSavedGames().some((g) => projectFingerprint(g.project) === fp);
}
export const projectNeedsSaveWarning = (project: Studio3DProject) =>
  project.objects.length > 2 && !isProjectSaved(project);
/** v237: backup automatico antes de substituir/abrir outro — nunca perder
 * o trabalho por engano. Devolve aviso (ou null se ja estava guardado). */
export function backupProjectIfUnsaved(project: Studio3DProject): string | null {
  try {
    if (!projectNeedsSaveWarning(project)) return null;
    const stamp = new Date().toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const r = saveGameToLibrary(loadSavedGames(), project, { name: `${project.name || 'Jogo'} (backup ${stamp})`, folder: 'Backups', reference: 'Backup automático v237 antes de substituir — projeto anterior preservado.' });
    return persistSavedGames(r.list)
      ? `${SAVE_WARNING} Backup: «${r.game.name}» em Biblioteca › Backups.`
      : `${SAVE_WARNING} (backup falhou: ${savedGamesSaveError()})`;
  } catch { return SAVE_WARNING; }
}

/** v245: apagar uma vez apaga em todo o lado (mesma fonte: Estudio, menu/chat). */
export function deleteSavedGame(list: SavedGame[], id: string): SavedGame[] {
  const next = list.filter((g) => g.id !== id);
  persistSavedGames(next);
  return next;
}
/** v245: remix = copia como versao seguinte, original intacto, reutiliza tudo
 * (mapa, tiro/armas, regras, cheats, musica) e a pessoa edita a nova versao. */
export function remixSavedGame(list: SavedGame[], id: string): { list: SavedGame[]; game: SavedGame } | null {
  const src = list.find((g) => g.id === id);
  if (!src) return null;
  const base = src.name.replace(/\s+v\d+$/i, '').trim() || src.name;
  const version = Math.max(1, src.version || 1) + 1;
  const project = sanitizeStudio3DProject({ ...src.project, name: `${base} v${version}`, updatedAt: Date.now() });
  const r = saveGameToLibrary(list, project, {
    name: `${base} v${version}`, folder: src.folder, forceNew: true, version,
    parentId: src.id, remixOf: src.name,
    reference: `Remix de «${src.name}» v${src.version || 1} — reutiliza mapa/regras/armas/cheats; original intacto.`,
  });
  persistSavedGames(r.list);
  return r;
}
export function reuseFromGame(current: Studio3DProject, source: SavedGame, what: string): Studio3DProject {
  const t = what.toLowerCase();
  const cur = sanitizeStudio3DProject(current); const src = sanitizeStudio3DProject(source.project);
  const next = { ...cur, updatedAt: Date.now() };
  if (/tiro|arma|munico|combate/.test(t)) next.game = { ...cur.game!, logic: sanitizeGameLogic({ ...cur.game!.logic, systems: src.game!.logic!.systems, rules: [...cur.game!.logic!.rules, ...src.game!.logic!.rules].slice(-96), cheats: src.game!.logic!.cheats }) };
  else if (/mapa|mundo|terreno|ambiente/.test(t)) { next.world = src.world; next.objects = [...cur.objects.filter(o=>o.role==='player'), ...src.objects.filter(o=>o.role!=='player')].slice(0,120); }
  else if (/musica|som|audio/.test(t)) next.game = { ...cur.game!, logic: sanitizeGameLogic({ ...cur.game!.logic, variables: { ...cur.game!.logic!.variables, ...src.game!.logic!.variables } }) };
  else if (/cheat|batota/.test(t)) next.game = { ...cur.game!, logic: sanitizeGameLogic({ ...cur.game!.logic, cheats: src.game!.logic!.cheats }) };
  else next.game = { ...cur.game!, logic: sanitizeGameLogic({ ...src.game!.logic, menuTitle: cur.game!.logic!.menuTitle }) };
  return sanitizeStudio3DProject(next);
}
