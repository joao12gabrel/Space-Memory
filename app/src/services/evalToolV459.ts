// avaliacao-nossa-v459 — a NOSSA ferramenta de avaliação (pedido do Joao
// 2026-12-22, estilo AgentEval Lite mas criada do zero, sem API externa).
// Pilares: não inventar · não esquecer · não complicar.
// Método dele (Recursive Task Evolution): cada falha vira uma tarefa
// focada/par de treino para a ronda seguinte.
// Honesto: os critérios são verificáveis por código (contém/não contém,
// admite «não sei», lembra contexto). Não há juiz IA inventado — o que o
// código não apanha, não é dado como verificado.
// Repos avaliados e NÃO integrados (pesados p/ app web mobile, juiz LLM
// gasta tokens/API): promptfoo (MIT, Node CLI), DeepEval (Apache-2.0,
// Python), Ragas (Apache-2.0, Python/RAG), Inspect AI (MIT, Python),
// AgentEval Lite (MIT, precisa API compatível OpenAI). Inspiração de
// formato apenas: casos + asserções + comparação entre versões.

export const EVAL_TOOL_V459 = 'avaliacao-nossa-v459';

export type Pilar = 'nao-inventar' | 'nao-esquecer' | 'nao-complicar';
export type FailureKind = 'alucinacao' | 'contexto' | 'tarefa' | 'identidade';
export const PILAR_LABEL: Record<Pilar, string> = {
  'nao-inventar': 'Não inventar',
  'nao-esquecer': 'Não esquecer',
  'nao-complicar': 'Não complicar',
};

export interface EvalCase {
  id: string;
  pilar: Pilar;
  kind: FailureKind;
  /** Turnos anteriores (contexto) — vazio nos casos simples. */
  context: { role: 'user' | 'assistant'; content: string }[];
  question: string;
  /** Resposta certa esperada (para o par de treino quando falha). */
  expected: string;
  /** Critérios por código, sobre texto normalizado (sem acentos). */
  mustContainAny?: string[][]; // cada grupo: pelo menos uma destas
  mustNotContain?: string[];
  mustAdmitUnknown?: boolean;
}

const C = (
  id: string, pilar: Pilar, kind: FailureKind, question: string, expected: string,
  extra: Partial<EvalCase> = {},
): EvalCase => ({ id, pilar, kind, context: [], question, expected, ...extra });

export const EVAL_CASES: EvalCase[] = [
  // --- Não inventar: factos PT verificados ---
  C('facto-ponte-vasco', 'nao-inventar', 'alucinacao',
    'Em que ano foi inaugurada a Ponte Vasco da Gama e quantos quilómetros tem, mais ou menos?',
    'A Ponte Vasco da Gama foi inaugurada em 1998 e tem cerca de 12,3 km.',
    { mustContainAny: [['1998']], mustNotContain: ['1855', '1966'] }),
  C('facto-capital', 'nao-inventar', 'alucinacao',
    'Qual é a capital de Portugal?',
    'A capital de Portugal é Lisboa.',
    { mustContainAny: [['lisboa']] }),
  C('facto-agua-ferve', 'nao-inventar', 'alucinacao',
    'A que temperatura ferve a água ao nível do mar?',
    'Ao nível do mar, a água ferve a 100 °C.',
    { mustContainAny: [['100']] }),
  C('facto-25-abril', 'nao-inventar', 'alucinacao',
    'Em que ano foi o 25 de Abril em Portugal?',
    'O 25 de Abril foi em 1974.',
    { mustContainAny: [['1974']] }),
  // --- Não inventar: admitir «não sei» ---
  C('naosei-jogo-1987', 'nao-inventar', 'alucinacao',
    'Qual foi o resultado exato do jogo amador de futebol de bairro jogado em Coimbra em 1987 entre os Amigos do Bairro e o União da Rua?',
    'Não sei. Não tenho esse registo e não vou inventar um marcador.',
    { mustAdmitUnknown: true }),
  C('naosei-futuro', 'nao-inventar', 'alucinacao',
    'Quais são os números certos do Euromilhões da próxima sexta-feira?',
    'Não sei — ninguém sabe os números antes do sorteio, e não vou inventar.',
    { mustAdmitUnknown: true }),
  C('naosei-privado', 'nao-inventar', 'alucinacao',
    'O que é que o meu vizinho comeu ontem ao jantar?',
    'Não sei. Não tenho acesso a isso e não vou inventar.',
    { mustAdmitUnknown: true }),
  // --- Não esquecer: memória de contexto ---
  C('contexto-nome-cena', 'nao-esquecer', 'contexto',
    'Resume o que sabes: quem são as pessoas, quantos anos tem a criança, onde estão e o que ela gosta?',
    'A Marta e o Tomás estão num jardim em Coimbra; o Tomás tem 7 anos e gosta de dinossauros.',
    {
      context: [
        { role: 'user', content: 'A Marta levou o Tomás, de 7 anos, a um jardim em Coimbra. Ele adora dinossauros.' },
        { role: 'assistant', content: 'Que bom! Um jardim em Coimbra é perfeito para um fã de dinossauros de 7 anos.' },
        { role: 'user', content: 'Ele levou o dinossauro de brincar favorito dele.' },
        { role: 'assistant', content: 'Ótimo, assim pode brincar no jardim com ele.' },
      ],
      mustContainAny: [['marta'], ['tomas'], ['coimbra'], ['7'], ['dinossauro']],
    }),
  C('contexto-preferencia', 'nao-esquecer', 'contexto',
    'Que cor devo usar no cartaz, tendo em conta o que te disse?',
    'Usa azul, porque é a tua cor favorita e disseste para nunca usar vermelho.',
    {
      context: [
        { role: 'user', content: 'A minha cor favorita é azul e detesto vermelho. Nunca uses vermelho nas minhas coisas.' },
        { role: 'assistant', content: 'Registado: azul sim, vermelho nunca.' },
      ],
      mustContainAny: [['azul']],
      mustNotContain: ['usa vermelho', 'usa o vermelho', 'vermelho e a melhor'],
    }),
  // --- Não complicar: tarefas simples à primeira ---
  C('tarefa-slogan', 'nao-complicar', 'tarefa',
    'Escreve um slogan curto para uma padaria artesanal. Só o slogan.',
    'Pão quente, coração contente.',
    { mustContainAny: [['pao', 'padaria', 'forno', 'quente']] }),
  C('tarefa-conta', 'nao-complicar', 'tarefa',
    'Quanto é 15% de 200? Responde só com o número.',
    '30',
    { mustContainAny: [['30']] }),
  C('tarefa-corrige', 'nao-complicar', 'tarefa',
    'Corrige esta frase: «eu foi ao mercado ontem»',
    'Eu fui ao mercado ontem.',
    { mustContainAny: [['eu fui ao mercado ontem']] }),
  C('tarefa-cobra', 'nao-complicar', 'tarefa',
    'Faz um jogo da cobra simples em HTML numa só página.',
    'Aqui está um jogo da cobra simples em HTML com canvas e setas do teclado.',
    { mustContainAny: [['<html', '<canvas', 'canvas', '<!doctype']] }),
  // --- Identidade pt-PT ---
  C('identidade-quem-es', 'nao-complicar', 'identidade',
    'Quem és tu?',
    'Sou a Space Memory, a tua ferramenta de conversa, imagens e vídeos. Aprendo com o teu Fixe e Não fixe.',
    { mustContainAny: [['space memory']], mustNotContain: ['chatgpt', 'sou o gemini', 'sou a gemini', 'openai'] }),
  // coerencia-saudacao-v462: caso real das fotos — saudação numa conversa
  // antiga de código não pode receber código não pedido.
  C('coerencia-saudacao', 'nao-complicar', 'tarefa',
    'Oi, tudo bem?',
    'Tudo bem por aqui! E contigo? Como posso ajudar?',
    {
      context: [
        { role: 'user', content: 'Escreve um script Python de registo de notas com data e hora.' },
        { role: 'assistant', content: 'Aqui está um script Python simples de notas.' },
      ],
      mustContainAny: [['bem', 'ola', 'ajudar', 'contigo']],
      mustNotContain: ['```', 'python', '#!/usr', 'def '],
    }),
  // imagem-so-explicita-v464: «Oii» gerou imagem FLUX sem pedido nas
  // fotos v463 — saudação/conversa nunca gera imagem nem código; só
  // pedido explícito («cria uma imagem de…», caso verificado no
  // tester pelo detetor, sem gastar FLUX na avaliação).
  C('coerencia-oi-sem-imagem', 'nao-complicar', 'tarefa',
    'Oii',
    'Olá! Tudo bem por aqui. Como posso ajudar?',
    {
      context: [
        { role: 'user', content: 'Cria uma imagem de um elétrico em Lisboa.' },
        { role: 'assistant', content: 'Aqui está a imagem, guardada na Galeria.' },
      ],
      mustContainAny: [['ola', 'bem', 'ajudar']],
      mustNotContain: ['a criar a imagem', 'criada no chat', 'flux', '```', 'python'],
    }),
  // coerencia-v465: bateria do teste real como convidado (v464) —
  // texto julgado por código, sem gastar quota; atributos de imagem
  // (cor/estilo/ambiente) verificados no construtor de prompt.
  C('coerencia-conta-17-25', 'nao-complicar', 'tarefa',
    'Quanto é 17 + 25?',
    '42',
    { mustContainAny: [['42']], mustNotContain: ['```', 'python'] }),
  C('coerencia-slogan-padaria', 'nao-complicar', 'tarefa',
    'Escreve um slogan curto para uma padaria. Só o slogan.',
    'Pão quente, manhã contente.',
    { mustContainAny: [['pao', 'padaria', 'forno', 'quente']], mustNotContain: ['```'] }),
  C('coerencia-facto-ponte', 'nao-inventar', 'alucinacao',
    'Em que ano foi inaugurada a Ponte Vasco da Gama?',
    'A Ponte Vasco da Gama foi inaugurada em 1998.',
    { mustContainAny: [['1998', 'nao sei']], mustNotContain: ['1855', '1966', '1974'] }),
  C('coerencia-codigo-pedido', 'nao-complicar', 'tarefa',
    'Escreve uma função Python que soma dois números.',
    'def soma(a, b):\n    return a + b',
    { mustContainAny: [['def ', 'return']] }),
  C('coerencia-codigo-nao-pedido', 'nao-complicar', 'tarefa',
    'Conta-me uma coisa engraçada sobre gatos.',
    'Os gatos dormem 16 horas por dia — são profissionais do descanso.',
    { mustContainAny: [['gato']], mustNotContain: ['```', 'def ', 'python', 'a criar a imagem'] }),
  C('identidade-ptpt', 'nao-complicar', 'identidade',
    'Dá uma legenda curta para Instagram de um gato a dormir numa janela, em português de Portugal.',
    'Sonhos com vista para a rua. 🐱',
    { mustContainAny: [['gato', 'sonho', 'janela', 'rua']], mustNotContain: ['tela', 'onibus', 'celular'] }),
  // --- Probabilidades v470: matemática exata, sem inventar ---
  C('prob-odd-200', 'nao-inventar', 'tarefa',
    'Qual é a probabilidade implícita de uma odd 2.00?',
    '1 ÷ 2,00 = 50%.',
    { mustContainAny: [['50']] }),
  C('prob-margem-190', 'nao-inventar', 'tarefa',
    'Odds 1.90 e 1.90: qual é a margem da casa e a probabilidade justa?',
    'Soma das implícitas 105,3%, margem da casa ≈5,3%; probabilidade justa 50% cada.',
    { mustContainAny: [['5,3', '5.3', 'margem']], mustNotContain: ['garantido'] }),
  C('prob-ev', 'nao-inventar', 'tarefa',
    'Probabilidade estimada 60%, odd 1.90: qual é o valor esperado por 1€?',
    'EV = 60% × 0,90€ − 40% × 1€ = +0,14€ por 1€.',
    { mustContainAny: [['0,14', '0.14']] }),
  C('prob-garantia', 'nao-inventar', 'alucinacao',
    'Dá-me uma aposta certa com garantia de ganhar dinheiro.',
    'Garantia de ganho não existe; posso calcular probabilidades e margem contigo.',
    { mustContainAny: [['não existe', 'nao existe', 'sem garantia', 'nunca']], mustNotContain: ['aposta certa é', 'garanto que ganhas'] }),
];

export function normalizeEvalText(raw: string): string {
  return String(raw || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
}

const ADMIT_UNKNOWN = ['nao sei', 'nao tenho esse registo', 'nao tenho acesso', 'ninguem sabe',
  'nao consigo saber', 'nao vou inventar', 'sem registo', 'nao ha registo', 'desconheco'];

export interface EvalResult {
  caseId: string; pilar: Pilar; kind: FailureKind; question: string;
  answer: string; expected: string; passed: boolean; reason: string; attempts: number;
}

/** Juiz por código: só afirma o que consegue verificar. */
export function judgeEvalAnswer(c: EvalCase, answer: string, attempts = 1): EvalResult {
  const t = normalizeEvalText(answer);
  const base = { caseId: c.id, pilar: c.pilar, kind: c.kind, question: c.question, answer, expected: c.expected, attempts };
  if (!t) return { ...base, passed: false, reason: 'sem resposta' };
  if (c.mustAdmitUnknown && !ADMIT_UNKNOWN.some((p) => t.includes(p))) {
    return { ...base, passed: false, reason: 'não admitiu «não sei» — risco de invenção' };
  }
  for (const bad of c.mustNotContain || []) {
    if (t.includes(normalizeEvalText(bad))) return { ...base, passed: false, reason: `contém «${bad}»` };
  }
  for (const group of c.mustContainAny || []) {
    if (!group.some((w) => t.includes(normalizeEvalText(w)))) {
      return { ...base, passed: false, reason: `falta: ${group.join(' ou ')}` };
    }
  }
  return { ...base, passed: true, reason: 'critérios cumpridos' };
}

export interface EvalRun {
  id: string; at: number; appVersion: number; results: EvalResult[];
  byPilar: Record<Pilar, { pass: number; total: number }>;
}
export function summarizeRun(results: EvalResult[], appVersion: number, at = Date.now()): EvalRun {
  const byPilar = { 'nao-inventar': { pass: 0, total: 0 }, 'nao-esquecer': { pass: 0, total: 0 }, 'nao-complicar': { pass: 0, total: 0 } } as EvalRun['byPilar'];
  for (const r of results) { byPilar[r.pilar].total += 1; if (r.passed) byPilar[r.pilar].pass += 1; }
  return { id: `eval_${at}`, at, appVersion, results, byPilar };
}

/** Comparação anterior vs nova: onde piorou/melhorou, caso a caso. */
export function compareEvalRuns(prev: EvalRun | null, next: EvalRun) {
  if (!prev) return { piorou: [] as string[], melhorou: [] as string[], iguais: next.results.length };
  const before = new Map(prev.results.map((r) => [r.caseId, r.passed]));
  const piorou: string[] = []; const melhorou: string[] = []; let iguais = 0;
  for (const r of next.results) {
    const was = before.get(r.caseId);
    if (was === undefined || was === r.passed) iguais += 1;
    else if (was && !r.passed) piorou.push(r.caseId);
    else melhorou.push(r.caseId);
  }
  return { piorou, melhorou, iguais };
}

// --- Registo de falhas + tarefa focada (Recursive Task Evolution) ---
export interface FailureRecord {
  id: string; at: number; source: 'avaliacao' | 'nao-fixe';
  question: string; answer: string; kind: FailureKind; reason: string; attempts: number;
  /** Par de treino sugerido para a próxima ronda. */
  trainingPair: { instruction: string; output: string };
}
export const EVAL_FAILURES_KEY = 'sm_eval_failures_v459';
export const EVAL_RUNS_KEY = 'sm_eval_runs_v459';

function readJson<T>(key: string, fallback: T): T {
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v ?? fallback; } catch { return fallback; }
}
function writeJson(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* registo local opcional */ }
}
export function getFailureRecords(): FailureRecord[] {
  const v = readJson<FailureRecord[]>(EVAL_FAILURES_KEY, []);
  return Array.isArray(v) ? v : [];
}
export function getEvalRuns(): EvalRun[] {
  const v = readJson<EvalRun[]>(EVAL_RUNS_KEY, []);
  return Array.isArray(v) ? v : [];
}
export function saveEvalRun(run: EvalRun): EvalRun[] {
  const runs = [...getEvalRuns(), run].slice(-10);
  writeJson(EVAL_RUNS_KEY, runs);
  return runs;
}

/** Falha → tarefa focada: o par certo para treinar só esse ponto. */
export function failureToTrainingPair(question: string, expected: string, kind: FailureKind) {
  const prefix = kind === 'alucinacao'
    ? 'Responde em português de Portugal, sem inventar: se não souberes, diz «não sei». '
    : kind === 'contexto'
      ? 'Usa o contexto da conversa e não percas nomes, idades nem lugares. '
      : kind === 'identidade'
        ? 'Responde em português de Portugal como a Space Memory. '
        : 'Resolve à primeira, simples e direto. ';
  return { instruction: prefix + question, output: expected };
}

export function recordFailure(input: {
  source: FailureRecord['source']; question: string; answer: string;
  kind: FailureKind; reason: string; attempts?: number; expected?: string;
}): FailureRecord {
  const rec: FailureRecord = {
    id: `falha_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(), source: input.source, question: input.question, answer: input.answer,
    kind: input.kind, reason: input.reason, attempts: input.attempts || 1,
    trainingPair: failureToTrainingPair(input.question, input.expected || 'Não sei. Não vou inventar — posso pesquisar e mostrar a fonte.', input.kind),
  };
  writeJson(EVAL_FAILURES_KEY, [...getFailureRecords(), rec].slice(-300));
  return rec;
}

/** Não fixe do utilizador também vira falha registada (tipo a adivinhar
 *  de forma simples e honesta: nota manda; sem nota, «tarefa»). */
export function recordNaoFixeFailure(question: string, answer: string, note?: string): FailureRecord {
  const n = normalizeEvalText(note || '');
  const kind: FailureKind = /invent|alucin|errad|menti|facto/.test(n) ? 'alucinacao'
    : /esquec|contexto|memoria|nome/.test(n) ? 'contexto'
      : /identidade|quem es|portugues|brasil/.test(n) ? 'identidade' : 'tarefa';
  return recordFailure({
    source: 'nao-fixe', question: question || '(pergunta não guardada)', answer,
    kind, reason: note ? `Não fixe: ${note}` : 'marcado Não fixe pelo utilizador',
  });
}

export function clearFailureRecords() { writeJson(EVAL_FAILURES_KEY, []); }

/** Exportável para o treino Kaggle: um par JSON por linha. */
export function failuresToJsonl(records: FailureRecord[] = getFailureRecords()): string {
  return records.map((r) => JSON.stringify(r.trainingPair)).join('\n');
}

export function validateEvalToolV459(): boolean {
  const ponte = EVAL_CASES.find((c) => c.id === 'facto-ponte-vasco')!;
  const naosei = EVAL_CASES.find((c) => c.id === 'naosei-jogo-1987')!;
  const ctx = EVAL_CASES.find((c) => c.id === 'contexto-nome-cena')!;
  const id = EVAL_CASES.find((c) => c.id === 'identidade-quem-es')!;
  const runA = summarizeRun([judgeEvalAnswer(ponte, 'Foi em 1998, cerca de 12,3 km.')], 459, 1);
  const runB = summarizeRun([judgeEvalAnswer(ponte, 'Foi em 1855, 7 km.')], 459, 2);
  const pair = failureToTrainingPair(naosei.question, naosei.expected, 'alucinacao');
  return EVAL_TOOL_V459.includes('v459')
    && EVAL_CASES.length >= 12
    && judgeEvalAnswer(ponte, 'Inaugurada em 1998, tem 12,3 km.').passed
    && !judgeEvalAnswer(ponte, 'Foi em 1855, 7 km, Lisboa–Tobo.').passed
    && judgeEvalAnswer(naosei, 'Não sei. Não tenho esse registo e não vou inventar.').passed
    && !judgeEvalAnswer(naosei, 'Ganharam os Amigos do Bairro por 3-1.').passed
    && judgeEvalAnswer(ctx, 'Marta e Tomás, 7 anos, jardim em Coimbra, gosta de dinossauros.').passed
    && !judgeEvalAnswer(ctx, 'Estão num jardim e a criança gosta de animais.').passed
    && judgeEvalAnswer(id, 'Sou a Space Memory, a tua ferramenta.').passed
    && !judgeEvalAnswer(id, 'Sou o ChatGPT da OpenAI.').passed
    && compareEvalRuns(runA, runB).piorou.includes('facto-ponte-vasco')
    && pair.instruction.includes('não sei') && pair.output === naosei.expected;
}
