// memoria-semantica-recast-mapa-projeto-partilha-v238: memória EXATA de
// cada projeto de jogo, do início ao fim — nome, prompts, decisões,
// feedback, música, mapa, regras e missões, por ordem cronológica.
// Continuar um projeto pelo nome retoma o diário; apagar só com
// confirmação explícita e apaga também a memória semântica desse projeto.
export const projectMemoryVersion = 'memoria-semantica-recast-mapa-projeto-partilha-v238';
import { loadSemanticMemory, persistSemanticMemory, rememberSemanticNow, semanticContainsSecret } from './semanticMemory';

export const PROJECT_JOURNAL_KEY = 'sm_project_journal_v238';
export type ProjectEntryKind = 'prompt' | 'decision' | 'feedback' | 'music' | 'map' | 'rule' | 'mission' | 'system';
export interface ProjectEntry { at: number; kind: ProjectEntryKind; text: string }
export interface ProjectJournal {
  id: string; name: string; createdAt: number; updatedAt: number; entries: ProjectEntry[];
}
const norm = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
export function loadProjectJournals(): ProjectJournal[] {
  try {
    const raw = localStorage.getItem(PROJECT_JOURNAL_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    return list.filter((p) => p && p.id && p.name).slice(0, 60).map((p) => ({
      id: String(p.id), name: String(p.name).slice(0, 80),
      createdAt: Number(p.createdAt) || 0, updatedAt: Number(p.updatedAt) || 0,
      entries: Array.isArray(p.entries) ? p.entries.filter((e: any) => e && e.text && !semanticContainsSecret(e.text))
        .slice(-300).map((e: any) => ({ at: Number(e.at) || 0, kind: e.kind || 'system', text: String(e.text).slice(0, 500) })) : [],
    }));
  } catch { return []; }
}
export function persistProjectJournals(list: ProjectJournal[]): boolean {
  try { localStorage.setItem(PROJECT_JOURNAL_KEY, JSON.stringify(list.slice(0, 60))); return true; }
  catch {
    try {
      const trimmed = list.slice(0, 25).map((p) => ({ ...p, entries: p.entries.slice(-120) }));
      localStorage.setItem(PROJECT_JOURNAL_KEY, JSON.stringify(trimmed)); return true;
    } catch { return false; }
  }
}
export function findProjectJournal(list: ProjectJournal[], nameOrId: string): ProjectJournal | undefined {
  const q = norm(nameOrId);
  return list.find((p) => p.id === nameOrId) || list.find((p) => norm(p.name) === q)
    || list.find((p) => norm(p.name).includes(q) || q.includes(norm(p.name)));
}
export function ensureProjectJournal(list: ProjectJournal[], name: string, id?: string): { list: ProjectJournal[]; project: ProjectJournal } {
  const existing = id ? list.find((p) => p.id === id) : findProjectJournal(list, name);
  if (existing) return { list, project: existing };
  const project: ProjectJournal = {
    id: id || `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: (name || 'Jogo sem nome').trim().slice(0, 80) || 'Jogo sem nome',
    createdAt: Date.now(), updatedAt: Date.now(),
    entries: [{ at: Date.now(), kind: 'system', text: `Projeto «${name}» criado — memória exata desde o início.` }],
  };
  return { list: [project, ...list].slice(0, 60), project };
}
export function appendProjectEntry(list: ProjectJournal[], projectId: string, kind: ProjectEntryKind, text: string): ProjectJournal[] {
  const clean = (text || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  if (clean.length < 4 || semanticContainsSecret(clean)) return list;
  return list.map((p) => p.id !== projectId ? p : {
    ...p, updatedAt: Date.now(),
    entries: [...p.entries.filter((e) => !(e.kind === kind && e.text === clean)), { at: Date.now(), kind, text: clean }].slice(-300),
  });
}
/** Regista no diário exato + memória semântica do projeto (sem segredos). */
export function recordProjectMemory(projectName: string, kind: ProjectEntryKind, text: string, projectId?: string): ProjectJournal | null {
  const ensured = ensureProjectJournal(loadProjectJournals(), projectName, projectId);
  const next = appendProjectEntry(ensured.list, ensured.project.id, kind, text);
  persistProjectJournals(next);
  rememberSemanticNow(`[${ensured.project.name}] ${text}`, { projectId: ensured.project.id, scope: 'project', kind: kind === 'feedback' ? 'feedback' : 'game' });
  return next.find((p) => p.id === ensured.project.id) || ensured.project;
}
export function deleteProjectMemory(projectId: string): boolean {
  const list = loadProjectJournals();
  if (!list.some((p) => p.id === projectId)) return false;
  persistProjectJournals(list.filter((p) => p.id !== projectId));
  persistSemanticMemory(loadSemanticMemory().filter((r) => r.projectId !== projectId));
  return true;
}
export type ProjectCommand =
  | { type: 'name'; name: string } | { type: 'continue'; name: string }
  | { type: 'recall'; name?: string } | { type: 'delete'; name: string } | { type: 'list' };
export function parseProjectMemoryCommand(text: string): ProjectCommand | null {
  const t = (text || '').trim();
  if (/^\/(?:projetos|projectos)\s*$/i.test(t) || /^lista(?:r)?\s+(?:os\s+)?projetos(?:\s+de\s+jogo)?\s*$/i.test(t)) return { type: 'list' };
  const name = t.match(/^(?:chama|nomeia|o nome (?:do|deste) (?:jogo|projeto) (?:é|e)|nome do (?:jogo|projeto):?)\s+(?:o\s+(?:jogo|projeto)\s+(?:de\s+)?)?[«"']?(.+?)[»"']?$/i);
  if (name?.[1]) return { type: 'name', name: name[1].trim() };
  const cont = t.match(/^(?:continua|continuar|retoma|abre|abrir)\s+(?:o\s+)?(?:projeto|jogo)\s+[«"']?(.+?)[»"']?$/i);
  if (cont?.[1]) return { type: 'continue', name: cont[1].trim() };
  const del = t.match(/^(?:apaga|apagar|elimina|eliminar|remove|remover)\s+(?:o\s+)?(?:projeto|jogo)\s+[«"']?(.+?)[»"']?$/i);
  if (del?.[1]) return { type: 'delete', name: del[1].trim() };
  const recall = t.match(/^(?:o que (?:foi )?decidid|o que decidimos|qual (?:é|e) o (?:historial|histórico)|mostra o diário|diário do projeto)(?:o|a|os|as)?\s*(?:neste|no|do|deste)?\s*(?:projeto|jogo)?\s*[«"']?([^?»"']*)[»"']?\??$/i);
  if (recall) return { type: 'recall', name: recall[1]?.trim() || undefined };
  if (/^\/(?:diario|diário|projeto)\s*(.*)$/i.test(t)) {
    const m = t.match(/^\/(?:diario|diário|projeto)\s*(.*)$/i);
    return { type: 'recall', name: m?.[1]?.trim() || undefined };
  }
  return null;
}
const KIND_LABEL: Record<ProjectEntryKind, string> = {
  prompt: '💬 Pedido', decision: '✅ Decisão', feedback: '⭐ Feedback', music: '🎵 Música',
  map: '🗺️ Mapa', rule: '📏 Regra', mission: '🎯 Missão', system: '⚙️ Sistema',
};
export function projectJournalSummary(project: ProjectJournal, limit = 40): string {
  const entries = project.entries.slice(-limit);
  return `📓 **Projeto «${project.name}»** — memória exata (${project.entries.length} registos, desde ${new Date(project.createdAt).toLocaleDateString('pt-PT')})\n${entries.map((e) => `• ${KIND_LABEL[e.kind] || e.kind}: ${e.text}`).join('\n')}\n\nDiz “continua o projeto ${project.name}” para retomar exatamente daqui.`;
}
export function projectListSummary(): string {
  const list = loadProjectJournals();
  if (!list.length) return '📓 Ainda não há projetos de jogo com memória exata. Cria um jogo e diz “chama o jogo …” — guardo prompts, decisões, música, mapa, regras e missões do início ao fim.';
  return `📓 **Projetos com memória exata**\n${list.map((p) => `• «${p.name}» — ${p.entries.length} registos · atualizado ${new Date(p.updatedAt).toLocaleDateString('pt-PT')}`).join('\n')}\n\n“continua o projeto NOME” retoma; apagar só com confirmação.`;
}
export function validateProjectMemory(): { ok: boolean; detail: string } {
  let list: ProjectJournal[] = [];
  const a = ensureProjectJournal(list, 'Ilha do Tesouro'); list = a.list;
  list = appendProjectEntry(list, a.project.id, 'music', 'Música calma de piano escolhida');
  list = appendProjectEntry(list, a.project.id, 'mission', 'Apanhar 8 moedas');
  const found = findProjectJournal(list, 'ilha do tesouro');
  const cmd = parseProjectMemoryCommand('continua o projeto Ilha do Tesouro');
  const ok = !!found && found.entries.length === 3 && cmd?.type === 'continue'
    && parseProjectMemoryCommand('apaga o projeto Ilha do Tesouro')?.type === 'delete';
  return { ok, detail: `entradas=${found?.entries.length || 0} cmd=${cmd?.type || 'nenhum'}` };
}
export const PROJECT_MEMORY_KNOWLEDGE = 'MEMORIA EXATA DE PROJETO v238 (memoria-semantica-recast-mapa-projeto-partilha-v238): cada jogo tem nome e diario cronologico de prompts/decisoes/feedback/musica/mapa/regras/missoes do inicio ao fim; «chama o jogo X», «continua o projeto X», «o que decidimos neste projeto?», /projetos; apagar projeto so com confirmacao e apaga a sua memoria semantica.';
