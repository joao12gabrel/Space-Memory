// cheats-sequencia-memoria-aba-tempo-v246: cada aba (Conversa/Imagens/
// Jogo 3D) tem memoria propria de contexto/decisoes, ligada ao projeto
// ativo, sem segredos. A IA le a aba certa antes de agir e regista o que
// fez, para entender cada detalhe ao longo da conversa.
import { semanticContainsSecret } from './semanticMemory';
export const tabMemoryVersion = 'cheats-sequencia-memoria-aba-tempo-v246';
export type AppTabId = 'chat' | 'images' | 'videos' | 'studio3d';
export interface TabMemoryEntry { at: number; tab: AppTabId; projectId: string; text: string }
const KEY = 'sm_tab_memory_v246';
const LABEL: Record<AppTabId, string> = { chat: 'Conversa', images: 'Imagens', videos: 'Vídeos', studio3d: 'Jogo 3D' };
export function loadTabMemory(): TabMemoryEntry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((e) => e && e.text && LABEL[e.tab as AppTabId] && !semanticContainsSecret(e.text))
      .slice(-240).map((e) => ({ at: Number(e.at) || 0, tab: e.tab, projectId: String(e.projectId || ''), text: String(e.text).slice(0, 400) })) : [];
  } catch { return []; }
}
export function recordTabMemory(tab: AppTabId, projectId: string, text: string): TabMemoryEntry[] {
  const clean = (text || '').replace(/\s+/g, ' ').trim().slice(0, 400);
  if (clean.length < 4 || semanticContainsSecret(clean)) return loadTabMemory();
  const list = loadTabMemory().filter((e) => !(e.tab === tab && e.projectId === projectId && e.text === clean));
  const next = [...list, { at: Date.now(), tab, projectId, text: clean }].slice(-240);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* quota: memoria principal continua */ }
  return next;
}
export function tabMemoryContext(tab: AppTabId, projectId: string, limit = 8): string {
  const entries = loadTabMemory().filter((e) => e.tab === tab && (!projectId || e.projectId === projectId)).slice(-limit);
  if (!entries.length) return '';
  return `Memória da aba ${LABEL[tab]} (projeto ativo): ${entries.map((e) => e.text).join(' · ')}`;
}
export function tabMemorySummary(): string {
  const list = loadTabMemory();
  const counts = (Object.keys(LABEL) as AppTabId[]).map((t) => `${LABEL[t]} ${list.filter((e) => e.tab === t).length}`).join(' · ');
  return `🧠 Memória por aba: ${counts} registos (sem segredos, ligada ao projeto).`;
}
export const TAB_MEMORY_KNOWLEDGE = 'MEMORIA POR ABA v246 (cheats-sequencia-memoria-aba-tempo-v246): Conversa, Imagens e Jogo 3D guardam contexto/decisoes proprios ligados ao projeto ativo (cheats, musica, fisica, ajustes); antes de agir numa aba, le a memoria dessa aba e do projeto; regista o que fizeste. Jogo novo substitui a cena antiga como novo projeto (backup/aviso), guardar fica nos Projetos de jogos.';
export function validateTabMemory(): boolean {
  const before = loadTabMemory().length;
  recordTabMemory('studio3d', '__teste_v246__', 'Cheats PlayStation gerados e fisica afinada');
  const ok = tabMemoryContext('studio3d', '__teste_v246__').includes('Cheats PlayStation')
    && !tabMemoryContext('images', '__teste_v246__').includes('Cheats PlayStation');
  try { localStorage.setItem(KEY, JSON.stringify(loadTabMemory().filter((e) => e.projectId !== '__teste_v246__'))); } catch { /* ok */ }
  return ok && loadTabMemory().length >= Math.min(before, 240);
}
