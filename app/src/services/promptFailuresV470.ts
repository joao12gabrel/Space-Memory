// falhas-prompt-v470: biblioteca de falhas comuns de prompt — a app
// antecipa e corrige ANTES de gerar (rosto trocado, mãos/dedos, texto
// repetido, sujeito perdido, cor no objeto errado, estilo errado) e
// aprende com o «Não fixe» da pessoa: regista o tipo de falha por
// projeto/janela (local, neste telemóvel) e reforça automaticamente
// essa correção nos próximos prompts, sem prompts gigantes escritos
// pela pessoa.
export const FAILURES_V470 = 'falhas-prompt-v470';

export type FailureKind =
  | 'rosto-trocado' | 'maos-dedos' | 'texto-repetido'
  | 'sujeito-perdido' | 'cor-errada' | 'estilo-errado' | 'artificial';

export interface PromptFailure {
  kind: FailureKind;
  label: string;
  detect: RegExp;      // sinais no feedback «Não fixe: ...»
  correction: string;  // reforço EN acrescentado ao prompt
  negative: string;
}

export const PROMPT_FAILURES: PromptFailure[] = [
  { kind: 'rosto-trocado', label: 'rosto trocado',
    detect: /rosto|face|cara (trocada|diferente|mudada)|outra pessoa|nao sou eu|não sou eu|identidade/,
    correction: 'preserve the exact same face and identity from the reference photo, same facial features, same age, recognizable as the same person, do not swap the person',
    negative: 'different person, changed face, identity swap' },
  { kind: 'maos-dedos', label: 'mãos/dedos deformados',
    detect: /maos|mãos|dedos|deformad|anatomia|seis dedos|6 dedos/,
    correction: 'correct anatomy, natural hands with exactly five fingers each, well-formed hands',
    negative: 'deformed hands, extra fingers, missing fingers, fused fingers' },
  { kind: 'texto-repetido', label: 'texto repetido/errado',
    detect: /texto|letras|repetid|escrito|ortografia|palavra/,
    correction: 'clean scene with no text, no letters, no words, no signage (typography is composed separately by code)',
    negative: 'text, letters, words, repeated text, gibberish text, watermark' },
  { kind: 'sujeito-perdido', label: 'sujeito perdido/trocado',
    detect: /sujeito|desapareceu|nao aparece|não aparece|trocou|virou|faltou|sem o|sem a/,
    correction: 'the main subject clearly visible in the center, large and unobstructed, subject first',
    negative: 'missing subject, wrong subject, obscured subject' },
  { kind: 'cor-errada', label: 'cor no objeto errado',
    detect: /cor|colorido|vermelho|azul|verde|amarelo|laranja|preto|branco/,
    correction: 'each colour applied only to the object it belongs to, colours exactly as requested',
    negative: 'wrong colours, colour bleeding onto other objects' },
  { kind: 'estilo-errado', label: 'estilo errado',
    detect: /estilo|anime|desenho|cartoon|ilustracao|ilustração|queria real|realista/,
    correction: 'photorealistic style, real photography look, natural skin and materials',
    negative: 'cartoon, anime, illustration, CGI look' },
  { kind: 'artificial', label: 'artificial/plástico',
    detect: /artificial|plastico|plástico|falso|irreal|video ?jogo|cgi/,
    correction: 'truly photorealistic, natural light and shadows, realistic water and skin texture, shot on a real camera',
    negative: 'artificial, plastic skin, CGI, video game render' },
];

const norm = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function classifyFailure(note: string): FailureKind | null {
  const t = norm(note);
  return PROMPT_FAILURES.find((f) => f.detect.test(t))?.kind ?? null;
}

// --- Memória de falhas por projeto/janela (local) ---
const KEY = 'sm-prompt-failures-v470';
type Store = Record<string, Partial<Record<FailureKind, number>>>;

function load(): Store {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') as Store; } catch { return {}; }
}
function save(s: Store) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* sem espaço */ } }

export function recordPromptFailure(scope: string, kind: FailureKind): number {
  const s = load();
  s[scope] = s[scope] || {};
  s[scope][kind] = (s[scope][kind] || 0) + 1;
  save(s);
  return s[scope][kind]!;
}

export function learnedFailures(scope: string): FailureKind[] {
  const counts = load()[scope] || {};
  return (Object.entries(counts) as Array<[FailureKind, number]>)
    .sort((a, b) => b[1] - a[1]).map(([k]) => k);
}

/** Antecipa falhas prováveis pelo pedido + reforça as aprendidas neste
 *  projeto/janela. Devolve prompt corrigido e o que foi aplicado. */
export function reinforcePrompt(
  prompt: string, request: string, scope: string, opts?: { hasPhoto?: boolean },
): { prompt: string; negative: string; applied: string[] } {
  const t = norm(request);
  const kinds = new Set<FailureKind>(learnedFailures(scope));
  // Antecipação: foto de pessoa -> rosto; mãos/pessoa -> anatomia;
  // cartaz/texto -> sem texto na cena; realista -> anti-artificial.
  if (opts?.hasPhoto) kinds.add('rosto-trocado');
  if (/\b(pessoa|homem|mulher|rapariga|rapaz|maos|mãos|retrato)\b/.test(t) || opts?.hasPhoto) kinds.add('maos-dedos');
  if (/\b(cartaz|poster|texto|frase|titulo|título)\b/.test(t)) kinds.add('texto-repetido');
  if (/\b(realista|fotorrealista|fotografia|foto real)\b/.test(t)) { kinds.add('estilo-errado'); kinds.add('artificial'); }
  kinds.add('sujeito-perdido');
  const applied: string[] = [];
  let out = prompt;
  const negatives: string[] = [];
  for (const f of PROMPT_FAILURES) {
    if (!kinds.has(f.kind)) continue;
    if (!out.toLowerCase().includes(f.correction.slice(0, 32).toLowerCase())) {
      out += `, ${f.correction}`;
      applied.push(f.label);
    }
    negatives.push(f.negative);
  }
  return { prompt: out, negative: negatives.join(', '), applied };
}

export function validatePromptFailuresV470(): boolean {
  const scope = '__teste-v470__';
  try { localStorage.removeItem(KEY); } catch { /* node */ }
  const r1 = reinforcePrompt('a lighthouse at night', 'farol à noite realista', scope);
  const learned = (() => {
    try {
      recordPromptFailure(scope, 'cor-errada');
      return learnedFailures(scope).includes('cor-errada');
    } catch { return true; }
  })();
  const r2 = reinforcePrompt('a cat', 'gato', scope, { hasPhoto: true });
  return classifyFailure('o rosto ficou trocado, não sou eu') === 'rosto-trocado'
    && classifyFailure('mãos com seis dedos') === 'maos-dedos'
    && classifyFailure('o texto repetido três vezes') === 'texto-repetido'
    && r1.prompt.includes('photorealistic') && r1.negative.includes('missing subject')
    && learned
    && r2.prompt.includes('same face') && r2.applied.includes('rosto trocado');
}
