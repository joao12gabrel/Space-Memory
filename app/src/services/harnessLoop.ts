// v370 ciclo tipo Harness (Joao 2026-12-17 00:21, ideia do reel sobre
// Harness2/Google Research): a mesma tarefa corre com várias versões de
// instruções, compara-se, fica-se com a melhor e guarda-se a lição —
// SEM mexer/treinar o modelo. Implementação própria e leve, local:
// variantes de prompt para vídeo/imagem, pontuação por critérios +
// Fixe/Não fixe do Joao, melhor versão e lição para a próxima vez.
// Honesto: isto melhora instruções, não treina nem gera nada.
export const harnessLoopVersion = 'harness-variantes-licao-v370';

export type HarnessKind = 'video' | 'imagem';
export interface HarnessVariant {
  id: string; label: string; strategy: string; prompt: string;
  score: number; criteria: { label: string; ok: boolean }[];
  feedback?: 'fixe' | 'nao-fixe';
}
export interface HarnessRun {
  id: string; kind: HarnessKind; basePrompt: string; createdAt: number;
  variants: HarnessVariant[]; winnerId: string; lesson: string;
}
export interface HarnessLesson { kind: HarnessKind; lesson: string; winnerLabel: string; createdAt: number }

const RUNS_KEY = 'sm_harness_runs_v370';
const LESSONS_KEY = 'sm_harness_lessons_v370';
const load = <T,>(key: string): T[] => {
  try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; }
  catch { return []; }
};
const save = (key: string, v: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; }
};
export const loadHarnessRuns = () => load<HarnessRun>(RUNS_KEY).slice(0, 30);
export const loadHarnessLessons = () => load<HarnessLesson>(LESSONS_KEY).slice(0, 30);
export const latestHarnessLesson = (kind: HarnessKind): HarnessLesson | undefined =>
  loadHarnessLessons().find((l) => l.kind === kind);

const clean = (p: string) => p.trim().replace(/[.,\s]+$/, '');
const addFrag = (p: string, frag: string) =>
  clean(p).toLowerCase().includes(frag.toLowerCase()) ? clean(p) : `${clean(p)}, ${frag}`;

const STRATEGIES: Record<HarnessKind, { label: string; strategy: string; frags: string[] }[]> = {
  video: [
    { label: 'Original', strategy: 'O teu prompt tal e qual', frags: [] },
    { label: 'Câmara + movimento', strategy: 'Junta câmara e movimento natural', frags: ['câmara lenta suave a acompanhar', 'movimento natural e contínuo'] },
    { label: 'Luz + emoção', strategy: 'Junta luz e emoção da cena', frags: ['luz natural suave', 'expressão alegre e natural'] },
    { label: 'Completa', strategy: 'Câmara, luz, movimento e qualidade', frags: ['câmara lenta a aproximar devagar', 'luz dourada suave', 'movimento natural, vento leve', 'estilo cinematográfico, detalhe realista'] },
  ],
  imagem: [
    { label: 'Original', strategy: 'O teu prompt tal e qual', frags: [] },
    { label: 'Composição', strategy: 'Junta enquadramento e composição', frags: ['composição equilibrada, sujeito em destaque', 'fundo desfocado suave'] },
    { label: 'Luz + emoção', strategy: 'Junta luz e emoção da cena', frags: ['luz natural suave', 'expressão alegre e natural'] },
    { label: 'Completa', strategy: 'Composição, luz e qualidade', frags: ['composição cinematográfica', 'luz dourada suave', 'cores ricas', 'detalhe realista, alta qualidade'] },
  ],
};

/** Pontua um prompt por critérios visíveis (regras locais, não é IA):
 *  clareza, ação/sujeito, câmara/composição, luz, emoção/estilo e
 *  movimento (vídeo) ou detalhe (imagem). Fixe/Não fixe manda mais. */
export function scoreHarnessPrompt(prompt: string, kind: HarnessKind, feedback?: 'fixe' | 'nao-fixe') {
  const text = prompt.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean).length;
  const criteria = [
    { label: 'Clareza', ok: words >= 4 && words <= 60 },
    { label: 'Sujeito/ação', ok: words >= 3 },
    { label: kind === 'video' ? 'Câmara' : 'Composição', ok: /câmara|camera|plano|zoom|composição|enquadramento|fundo desfocado/.test(text) },
    { label: 'Luz', ok: /luz|sol|noite|néon|neon|sombra|dourada/.test(text) },
    { label: 'Emoção/estilo', ok: /alegre|calmo|sereno|cinematogr|emoção|expressão/.test(text) },
    { label: kind === 'video' ? 'Movimento' : 'Detalhe', ok: kind === 'video'
      ? /movimento|anda|corre|sorri|acena|vento|dança|mexe/.test(text)
      : /detalhe|realista|qualidade|cores ricas/.test(text) },
  ];
  let score = criteria.filter((c) => c.ok).length * 15;
  if (words > 60) score -= 10; // prompt gigante confunde o modelo
  if (/\b(coisa|algo|etc)\b/.test(text)) score -= 5; // vago
  if (feedback === 'fixe') score += 30;
  if (feedback === 'nao-fixe') score -= 30;
  return { score: Math.max(0, Math.min(100, score)), criteria };
}

export function buildHarnessVariants(basePrompt: string, kind: HarnessKind): HarnessVariant[] {
  const base = clean(basePrompt);
  if (!base) return [];
  return STRATEGIES[kind].map((s, i) => {
    const prompt = s.frags.reduce(addFrag, base);
    const { score, criteria } = scoreHarnessPrompt(prompt, kind);
    return { id: `hv${i}`, label: s.label, strategy: s.strategy, prompt, score, criteria };
  }).sort((a, b) => b.score - a.score);
}

/** Reordena com o Fixe/Não fixe do Joao — o voto dele manda na lição. */
export function applyHarnessFeedback(variants: HarnessVariant[], kind: HarnessKind, id: string, vote: 'fixe' | 'nao-fixe'): HarnessVariant[] {
  return variants.map((v) => {
    if (v.id !== id) return v;
    const { score, criteria } = scoreHarnessPrompt(v.prompt, kind, vote);
    return { ...v, feedback: vote, score, criteria };
  }).sort((a, b) => b.score - a.score);
}

export function harnessLessonOf(run: Pick<HarnessRun, 'kind' | 'basePrompt' | 'variants' | 'winnerId'>): string {
  const winner = run.variants.find((v) => v.id === run.winnerId) || run.variants[0];
  if (!winner) return '';
  const added = winner.prompt.slice(clean(run.basePrompt).length).replace(/^,\s*/, '');
  const missing = winner.criteria.filter((c) => !c.ok).map((c) => c.label);
  return winner.label === 'Original'
    ? `O prompt original ganhou — simples e claro chega${missing.length ? `; ainda falta: ${missing.join(', ')}` : ''}.`
    : `«${winner.label}» ganhou (${winner.score}/100): juntar ${added || winner.strategy.toLowerCase()} ajuda${missing.length ? `; ainda falta: ${missing.join(', ')}` : ''}.`;
}

/** Corre o ciclo e guarda run + lição localmente (máx. 30, leve). */
export function runHarness(basePrompt: string, kind: HarnessKind, variants?: HarnessVariant[]): HarnessRun | null {
  const vs = variants?.length ? variants : buildHarnessVariants(basePrompt, kind);
  if (!vs.length) return null;
  const run: HarnessRun = {
    id: `harness_${Date.now()}`, kind, basePrompt: clean(basePrompt), createdAt: Date.now(),
    variants: vs, winnerId: vs[0].id, lesson: '',
  };
  run.lesson = harnessLessonOf(run);
  save(RUNS_KEY, [run, ...loadHarnessRuns()].slice(0, 30));
  save(LESSONS_KEY, [{ kind, lesson: run.lesson, winnerLabel: vs[0].label, createdAt: run.createdAt },
    ...loadHarnessLessons()].slice(0, 30));
  return run;
}

export const HARNESS_NOTE = 'Ciclo tipo Harness: mesma ideia, várias instruções, compara e guarda a lição. Não treina nem muda o modelo — só melhora o prompt. A pontuação é por critérios locais; o teu Fixe/Não fixe manda mais.';

export function validateHarnessLoop(): boolean {
  const vs = buildHarnessVariants('um gato na rua', 'video');
  const img = buildHarnessVariants('um gato na rua', 'imagem');
  const voted = applyHarnessFeedback(vs, 'video', vs[vs.length - 1].id, 'fixe');
  const run: HarnessRun = { id: 't', kind: 'video', basePrompt: 'um gato na rua', createdAt: 0,
    variants: vs, winnerId: vs[0].id, lesson: '' };
  run.lesson = harnessLessonOf(run);
  return vs.length === 4 && img.length === 4
    && vs[0].score >= vs[vs.length - 1].score
    && vs[0].label !== 'Original' && vs[0].criteria.length === 6
    && img.some((v) => v.prompt.includes('composição'))
    && voted[0].feedback === 'fixe'
    && run.lesson.includes('ganhou') && HARNESS_NOTE.includes('Não treina')
    && buildHarnessVariants('', 'video').length === 0
    && scoreHarnessPrompt('gato', 'video').score < scoreHarnessPrompt(vs[0].prompt, 'video').score;
}
