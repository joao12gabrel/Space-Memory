// memoria-janela-v469: memória local por janela/projeto. Cada
// conversa/projeto guarda contexto, preferências e estado do trabalho
// neste telemóvel; ao voltar, a IA recebe o resumo e lembra sem
// perguntar outra vez. Resumo automático leve (sem modelo, sem custo):
// preferências/decisões detetadas nas frases da pessoa + últimos temas.
// Nunca guarda segredos; conversa simples não fica mais lenta.
import { semanticContainsSecret } from './semanticMemory';

export const WINDOW_MEMORY_V469 = 'memoria-janela-v469';
const KEY = 'sm_window_memory_v469';

export interface WindowMemory {
  id: string; // projectId:convId
  projectName: string;
  preferences: string[];
  decisions: string[];
  topics: string[];
  lastRequest: string;
  updatedAt: number;
  turns: number;
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const clean = (s: string, n = 180) => s.replace(/\s+/g, ' ').trim().slice(0, n);

export function loadWindowMemories(): WindowMemory[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((m) => m && m.id).slice(0, 80) : [];
  } catch { return []; }
}

function persist(list: WindowMemory[]): void {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 80))); } catch { /* cheio: memória é ajuda, nunca bloqueia */ }
}

const PREF = /\b(gosto|prefiro|adoro|odeio|nao gosto|sempre|nunca|quero que|lembra-te|lembra que)\b/;
const DECISION = /\b(decidimos|decidi|fica assim|vamos fazer|escolhi|aprovado|combinado)\b/;

export function updateWindowMemory(
  projectId: string, convId: string, projectName: string, userText: string,
): WindowMemory | null {
  const text = clean(userText || '');
  if (text.length < 4 || semanticContainsSecret(text)) return null;
  const id = `${projectId}:${convId}`;
  const list = loadWindowMemories();
  const cur: WindowMemory = list.find((m) => m.id === id) || {
    id, projectName: clean(projectName, 80), preferences: [], decisions: [],
    topics: [], lastRequest: '', updatedAt: 0, turns: 0,
  };
  const t = norm(text);
  const push = (arr: string[], v: string) => [...arr.filter((x) => x !== v), v].slice(-12);
  if (PREF.test(t)) cur.preferences = push(cur.preferences, text);
  if (DECISION.test(t)) cur.decisions = push(cur.decisions, text);
  if (text.length >= 12) cur.topics = push(cur.topics, clean(text, 90));
  cur.lastRequest = text;
  cur.projectName = clean(projectName, 80) || cur.projectName;
  cur.updatedAt = Date.now();
  cur.turns += 1;
  persist([cur, ...list.filter((m) => m.id !== id)]);
  return cur;
}

export function getWindowMemory(projectId: string, convId: string): WindowMemory | null {
  return loadWindowMemories().find((m) => m.id === `${projectId}:${convId}`) || null;
}

/** Resumo curto para injetar como contexto — só desta janela/projeto. */
export function windowMemoryContext(m: WindowMemory | null): string {
  if (!m || m.turns < 2) return '';
  const parts = [
    `MEMÓRIA DESTA JANELA/PROJETO «${m.projectName}» (local, ${m.turns} pedidos): usa isto para não perguntar outra vez o que já foi dito aqui; se a pessoa mudar de ideias, a frase nova manda.`,
    m.preferences.length ? `Preferências ditas aqui: ${m.preferences.slice(-6).join(' | ')}` : '',
    m.decisions.length ? `Decisões aqui: ${m.decisions.slice(-6).join(' | ')}` : '',
    m.topics.length ? `Temas recentes aqui: ${m.topics.slice(-5).join(' | ')}` : '',
  ].filter(Boolean);
  return parts.join('\n').slice(0, 1400);
}

export function parseWindowRecall(text: string): boolean {
  return /o que (lembras|recordas|sabes) (deste|desta|do|da) (projeto|janela|conversa)|memoria (deste|desta) (projeto|janela)|o que (decidimos|combinamos|escolhemos|falamos) (nesta|neste|na|no) (janela|conversa|projeto)|quais (foram )?as decisoes (desta|deste|da|do) (janela|conversa|projeto)|qual foi a decisao (desta|deste) (janela|conversa|projeto)|lembras-te do que (decidimos|combinamos|falamos)|resume (esta|a) (conversa|janela)|o que (e que )?(ja )?ficou (combinado|decidido|assente) (aqui|entre nos|(nesta|neste) (conversa|janela|projeto))|quais foram as decisoes daqui|o que (e que )?(ja )?(decidimos|combinamos) aqui( dentro)?|(lembra-me|recorda-me) (do que|os pontos que|o que) (assentamos|decidimos|combinamos|falamos) aqui|(faz um |faz-me um )?resumo do que ficou (combinado|decidido)|resume o que ficou (combinado|decidido)/i
    .test(norm(text || ''));
}

export function windowRecallReply(m: WindowMemory | null, projectName: string): string {
  if (!m || m.turns === 0) {
    return `🧠 Desta janela/projeto «${projectName}» ainda não guardei contexto. À medida que falarmos aqui, guardo preferências, decisões e temas neste telemóvel — e ao voltares lembro sem perguntar outra vez.`;
  }
  const lines = [
    `🧠 **Memória desta janela/projeto «${m.projectName}»** (${m.turns} pedidos, guardado neste telemóvel)`,
    m.preferences.length ? `\n**Preferências:**\n${m.preferences.map((p) => `• ${p}`).join('\n')}` : '',
    m.decisions.length ? `\n**Decisões:**\n${m.decisions.map((d) => `• ${d}`).join('\n')}` : '',
    m.topics.length ? `\n**Temas recentes:**\n${m.topics.slice(-6).map((t) => `• ${t}`).join('\n')}` : '',
    `\nÚltimo pedido: «${m.lastRequest}»`,
  ].filter(Boolean);
  return lines.join('\n');
}

export function validateWindowMemoryV469(): boolean {
  const m: WindowMemory = {
    id: 'p:c', projectName: 'Mia', preferences: ['prefiro realista, nunca anime'],
    decisions: ['decidimos publicar a parte 9 depois'], topics: ['parte 9 da Mia'],
    lastRequest: 'continua a parte 9', updatedAt: Date.now(), turns: 5,
  };
  const ctx = windowMemoryContext(m);
  return ctx.includes('MEMÓRIA DESTA JANELA') && ctx.includes('nunca anime')
    && windowMemoryContext(null) === ''
    && parseWindowRecall('o que lembras deste projeto?')
    && parseWindowRecall('o que decidimos nesta janela?')
    && parseWindowRecall('o que falámos nesta conversa?')
    && parseWindowRecall('lembras-te do que decidimos?')
    && parseWindowRecall('qual foi a decisão desta janela?')
    && parseWindowRecall('o que ficou combinado aqui?')
    && parseWindowRecall('quais foram as decisões daqui?')
    && parseWindowRecall('o que é que já decidimos aqui dentro?')
    && parseWindowRecall('o que ficou decidido nesta conversa?')
    && parseWindowRecall('lembra-me do que assentámos aqui')
    && parseWindowRecall('faz um resumo do que ficou combinado até agora')
    && parseWindowRecall('o que é que já ficou decidido nesta conversa?')
    && parseWindowRecall('recorda-me os pontos que combinámos aqui')
    && parseWindowRecall('o que já ficou assente entre nós nesta conversa?')
    && parseWindowRecall('faz-me um ponto de situação do que decidimos aqui')
    && !parseWindowRecall('o que decidimos ontem no café?')
    && !parseWindowRecall('o que combinámos para amanhã no trabalho?')
    && !parseWindowRecall('Oii, tudo bem?')
    && windowRecallReply(m, 'Mia').includes('Preferências')
    && PREF.test(norm('prefiro imagens reais'));
}
