// v86: contadores locais de uso (só neste telemóvel/browser).
// Contam pedidos reais feitos pela app hoje. Não são a quota oficial:
// os limites reais vivem nos painéis de cada fornecedor e podem mudar.
export type UsageKind = 'gemma' | 'openrouter' | 'groq';

export interface UsageEntry {
  requests: number;
  successes: number;
  errors: number;
  lastUseAt: string;
  lastStatus: string;
  lastModel: string;
}

export type UsageToday = Record<UsageKind, UsageEntry>;

const STORAGE_KEY = 'sm_usage_v1';

export const USAGE_KINDS: UsageKind[] = ['gemma', 'openrouter', 'groq'];

export const USAGE_META: Record<UsageKind, { title: string; role: string; limitNote: string }> = {
  gemma: {
    title: 'Gemma 4 (AI Studio)',
    role: '1 · Principal',
    limitNote:
      'Limite estimado: sem número universal garantido. A quota real é por projeto no painel Rate Limits do AI Studio; relatos de 30/min e 14.400/dia não são promessa.',
  },
  openrouter: {
    title: 'OpenRouter',
    role: '2 · Verificador/analista',
    limitNote:
      'Limite estimado (:free): 20 pedidos/min e 50/dia, ou 1.000/dia após comprar pelo menos 10 créditos. Confirmar na conta OpenRouter.',
  },
  groq: {
    title: 'Groq',
    role: '3 · Terceira rota + voz',
    limitNote:
      'Limite estimado: varia por modelo e conta no plano grátis. Confirmar no painel Groq; aqui só contamos o uso real desta app.',
  },
};

function emptyEntry(): UsageEntry {
  return { requests: 0, successes: 0, errors: 0, lastUseAt: '', lastStatus: '', lastModel: '' };
}

export function usageTodayKey(now = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Lisbon',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

interface StoredUsage {
  date: string;
  entries: Partial<Record<UsageKind, Partial<UsageEntry>>>;
}

function readStored(): StoredUsage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredUsage;
    return parsed && typeof parsed.date === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export function getUsageToday(): UsageToday {
  const stored = readStored();
  const fresh: UsageToday = { gemma: emptyEntry(), openrouter: emptyEntry(), groq: emptyEntry() };
  if (!stored || stored.date !== usageTodayKey()) return fresh;
  for (const kind of USAGE_KINDS) {
    const e = stored.entries?.[kind];
    if (e) {
      fresh[kind] = {
        requests: Number(e.requests) || 0,
        successes: Number(e.successes) || 0,
        errors: Number(e.errors) || 0,
        lastUseAt: String(e.lastUseAt || ''),
        lastStatus: String(e.lastStatus || ''),
        lastModel: String(e.lastModel || ''),
      };
    }
  }
  return fresh;
}

export function recordUsage(kind: UsageKind, ok: boolean, detail = '', model = ''): UsageToday {
  const today = getUsageToday();
  const entry = today[kind];
  entry.requests += 1;
  if (ok) entry.successes += 1;
  else entry.errors += 1;
  entry.lastUseAt = new Date().toISOString();
  entry.lastStatus = ok ? 'Sucesso' : detail ? `Erro: ${detail}`.slice(0, 120) : 'Erro';
  if (model) entry.lastModel = model.slice(0, 80);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: usageTodayKey(), entries: today }));
    }
  } catch {
    // Armazenamento cheio/indisponível: o contador simplesmente não persiste.
  }
  return today;
}

export function resetUsageCounters(): UsageToday {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignorar
  }
  return getUsageToday();
}

export const GEMMA_TARGET_SHARE = 45; // passos-vivos-chat-v193: Gemini/Gemma 40-50%, outras complementam
export function gemmaShareToday(usage: UsageToday = getUsageToday()): { gemma: number; total: number; share: number; target: number } {
  const total = USAGE_KINDS.reduce((n, k) => n + usage[k].requests, 0);
  const gemma = usage.gemma.requests;
  return { gemma, total, share: total ? Math.round((gemma / total) * 100) : 0, target: GEMMA_TARGET_SHARE };
}
