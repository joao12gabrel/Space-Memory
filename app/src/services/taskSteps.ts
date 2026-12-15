// passos-vivos-chat-v193: loading por passos com a IA/ferramenta de cada etapa.
export interface LiveTaskStep { label: string; tool: string; }
export const taskStepsVersion = 'passos-vivos-chat-v193';
export function toolForStatus(status: string): string {
  const s = status.toLowerCase();
  if (/gemini|gemma/.test(s)) return 'Gemini/Gemma';
  if (/openrouter|nemotron/.test(s)) return 'OpenRouter/Nemotron';
  if (/groq/.test(s)) return 'Groq';
  if (/nvidia/.test(s)) return 'NVIDIA';
  if (/slm/.test(s)) return 'SLM local';
  if (/pesquis|fontes|bibliotecas|openverse|wikimedia|pexels|pixabay|unsplash/.test(s)) return 'Pesquisa/fontes';
  if (/sandbox|verificar|crítico|fundir|dual/.test(s)) return 'Dual/sandbox';
  if (/galeria|foto|imagem|ambiente|fundo|editar|favorito/.test(s)) return 'Galeria/editor';
  if (/jogo|3d|sprite|textura|asset|cena|câmara|camera/.test(s)) return 'Estúdio 3D';
  if (/memória|memoria|regra|liç/.test(s)) return 'Memória';
  return 'Space Memory';
}
export function cleanStepLabel(status: string): string {
  return status.replace(/^[^\p{L}\p{N}]+/u, '').replace(/^Passo\s+\d+(?:\s*\/\s*\d+)?\s*[·:-]\s*/i, '').replace(/…$/, '').trim() || 'A trabalhar';
}
export function appendLiveStep(steps: LiveTaskStep[], status: string): LiveTaskStep[] {
  const label = cleanStepLabel(status || '');
  if (!label || label === 'A pensar') return steps.length ? steps : [{ label: 'A perceber o pedido', tool: 'Space Memory' }];
  const tool = toolForStatus(status);
  const last = steps[steps.length - 1];
  if (last && last.label === label && last.tool === tool) return steps;
  return [...steps, { label, tool }].slice(-8);
}
export function initialTaskSteps(kind: 'chat' | 'gallery' | 'game' = 'chat'): LiveTaskStep[] {
  if (kind === 'gallery') return [{ label: 'A perceber a tarefa da galeria', tool: 'Galeria/editor' }];
  if (kind === 'game') return [{ label: 'A perceber o jogo/cena 3D', tool: 'Estúdio 3D' }];
  return [{ label: 'A perceber o pedido e o contexto', tool: 'Memória' }];
}

// v246: tempo por passo + registo de eficiencia (sem segredos) para a
// pessoa ver quanto cada tarefa demorou e a ferramenta aprender rapidez.
export const taskTimingVersion = 'cheats-sequencia-memoria-aba-tempo-v246';
export interface TimedStep extends LiveTaskStep { startedAt: number; endedAt?: number }
export function appendTimedStep(steps: TimedStep[], status: string, now = Date.now()): TimedStep[] {
  const next = appendLiveStep(steps, status);
  if (next.length === steps.length && next[next.length - 1]?.label === steps[steps.length - 1]?.label) return steps;
  const last = next[next.length - 1];
  const closed = steps.map((s, i) => i === steps.length - 1 && !s.endedAt ? { ...s, endedAt: now } : s);
  return [...closed.slice(-7), { ...last, startedAt: now }];
}
export const stepSeconds = (s: TimedStep, now = Date.now()) => Math.max(0, ((s.endedAt || now) - s.startedAt) / 1000);
export const formatTaskSeconds = (sec: number) => sec < 60 ? `${sec.toFixed(sec < 10 ? 1 : 0)}s` : `${Math.floor(sec / 60)}m ${Math.round(sec % 60)}s`;
export interface TaskEfficiency { at: number; totalSeconds: number; steps: Array<{ label: string; tool: string; seconds: number }> }
const EFF_KEY = 'sm_task_efficiency_v246';
export function recordTaskEfficiency(steps: TimedStep[], now = Date.now()): TaskEfficiency | null {
  if (!steps.length) return null;
  const closed = steps.map((s) => ({ label: s.label.slice(0, 120), tool: s.tool, seconds: Math.round(stepSeconds(s, now) * 10) / 10 }));
  const entry: TaskEfficiency = { at: now, totalSeconds: Math.round(closed.reduce((a, s) => a + s.seconds, 0) * 10) / 10, steps: closed };
  try {
    const raw = JSON.parse(localStorage.getItem(EFF_KEY) || '[]');
    const list = [...(Array.isArray(raw) ? raw : []), entry].slice(-60);
    localStorage.setItem(EFF_KEY, JSON.stringify(list));
  } catch { /* quota */ }
  return entry;
}
export function taskEfficiencySummary(): string {
  try {
    const raw = JSON.parse(localStorage.getItem(EFF_KEY) || '[]');
    const list: TaskEfficiency[] = Array.isArray(raw) ? raw : [];
    if (!list.length) return '⏱️ Ainda sem tempos de tarefa registados.';
    const avg = list.reduce((a, e) => a + (e.totalSeconds || 0), 0) / list.length;
    const last = list[list.length - 1];
    return `⏱️ Eficiência: última tarefa ${formatTaskSeconds(last.totalSeconds)} (${last.steps.length} passos) · média ${formatTaskSeconds(avg)} em ${list.length} tarefas. Tempo maior só vale se o resultado for melhor — feedback 👍/👎 cruza com estes tempos.`;
  } catch { return '⏱️ Tempos indisponíveis.'; }
}
// v246: jogo de referencia (Wikipedia/loja/nome): pesquisar regras e
// perguntar enquanto constroi, sem copiar assets/nome comercial.
export function parseReferenceGame(text: string): string | null {
  const t = (text || '').trim();
  const m = t.match(/(?:jogo|game)\s+(?:tipo|como|parecido com|igual a|baseado em|da wikipedia|do google play|da play store|da loja)?\s*[«"']?([A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9 :\-]{2,48})[»"']?(?:\s+(?:na|no|da|do|de)\s+(?:wikipedia|google|loja|play store).*)?$/i)
    || t.match(/(?:vi|conheces|pesquisa|procura)\s+(?:o\s+)?jogo\s+[«"']?(.+?)[»"']?(?:\s+na\s+wikipedia|\s+no\s+google|\s+na\s+loja)?$/i);
  if (!m?.[1]) return null;
  const name = m[1].replace(/\b(na wikipedia|no google play|na play store|na loja)\b/gi, '').trim();
  return name.length >= 3 && !/^(do zero|de futebol|de tiro|novo)$/i.test(name) ? name.slice(0, 60) : null;
}
export function referenceGameQuestions(name: string): string[] {
  return [
    `Pesquisei «${name}» para perceber género/regras (sem copiar assets nem nome comercial).`,
    'Queres a mesma câmara e controlos, ou adaptamos ao telemóvel?',
    'Mantenho objetivo/dificuldade parecidos ou faço versão mais fácil?',
    'Cheats, música e física gero já para este jogo ou preferes definir tu?',
  ];
}
export const TASK_TIMING_KNOWLEDGE = 'TEMPO/EFICIENCIA v246 (cheats-sequencia-memoria-aba-tempo-v246): cada tarefa mostra temporizador total e tempo por passo acima do chat; fim regista eficiencia local para cruzar com feedback. Jogo de referencia citado (Wikipedia/loja): pesquisar regras/genero com fontes, fazer perguntas de refinamento ENQUANTO constroi a primeira versao jogavel, nunca copiar assets/nome comercial; pessoa pode esperar ou acrescentar pedidos.';
export function validateTaskTiming(): boolean {
  let steps: TimedStep[] = [];
  steps = appendTimedStep(steps, 'Passo 1 · A pesquisar o jogo de referência', 1000);
  steps = appendTimedStep(steps, 'Passo 2 · Sandbox a verificar', 4500);
  return steps.length === 2 && stepSeconds(steps[0], 4500) === 3.5
    && formatTaskSeconds(65) === '1m 5s'
    && parseReferenceGame('vi um jogo na Wikipedia chamado Corrida Maluca') !== null
    && referenceGameQuestions('X').length >= 3;
}
