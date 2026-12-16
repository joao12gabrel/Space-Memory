// v322 usar mais a SerpApi sem desperdiçar quota (captura do Joao
// 2026-12-16: só 2 pesquisas usadas de 250/mês). Contador local das
// pesquisas feitas NESTA app (Google + YouTube via SerpApi), teto diário
// configurável nas Definições e teto mensal duro do plano grátis atual
// (250/mês, aviso a partir de 230). A chave continua só no cofre do
// telemóvel — aqui nunca entra chave, só contagens e datas.
export const serpApiBudgetVersion = 'serpapi-usar-mais-orcamento-estudo-v322';
export const SERPAPI_MONTHLY_CAP = 250; // plano grátis atual (confirmado na captura dele)
export const SERPAPI_MONTHLY_WARN = 230;
export const SERPAPI_DEFAULT_DAILY_CAP = 20;

export interface SerpApiBudgetState {
  month: string; // AAAA-MM
  monthCount: number;
  day: string; // AAAA-MM-DD
  dayCount: number;
  dailyCap: number;
  lastStudyDay: string;
  lastStudyNote: string;
}
const KEY = 'space-memory-serpapi-budget-v322';
const dayKey = (now: number) => new Date(now).toISOString().slice(0, 10);
const monthKey = (now: number) => dayKey(now).slice(0, 7);
const clampCap = (v: unknown) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(100, Math.max(1, n)) : SERPAPI_DEFAULT_DAILY_CAP;
};
export function freshBudget(now = Date.now(), dailyCap = SERPAPI_DEFAULT_DAILY_CAP): SerpApiBudgetState {
  return { month: monthKey(now), monthCount: 0, day: dayKey(now), dayCount: 0, dailyCap: clampCap(dailyCap), lastStudyDay: '', lastStudyNote: '' };
}
/** Rola dia/mês: contador novo sem perder teto nem nota de estudo. */
export function rollBudget(state: SerpApiBudgetState, now = Date.now()): SerpApiBudgetState {
  const out = { ...state, dailyCap: clampCap(state.dailyCap) };
  if (out.month !== monthKey(now)) { out.month = monthKey(now); out.monthCount = 0; }
  if (out.day !== dayKey(now)) { out.day = dayKey(now); out.dayCount = 0; }
  return out;
}
export function loadSerpApiBudget(now = Date.now()): SerpApiBudgetState {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object') return rollBudget({ ...freshBudget(now), ...parsed }, now);
  } catch { /* sem storage: contador em memória honesto a zero */ }
  return freshBudget(now);
}
function save(state: SerpApiBudgetState) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota: não fingir que guardou */ }
}
export interface BudgetDecision { ok: boolean; reason: string; warn: boolean }
export function budgetDecision(state: SerpApiBudgetState, n = 1, now = Date.now()): BudgetDecision {
  const s = rollBudget(state, now);
  if (s.monthCount + n > SERPAPI_MONTHLY_CAP) return { ok: false, warn: true, reason: `teto mensal SerpApi atingido (${s.monthCount}/${SERPAPI_MONTHLY_CAP} nesta app) — não gasto mais este mês` };
  if (s.dayCount + n > s.dailyCap) return { ok: false, warn: s.monthCount >= SERPAPI_MONTHLY_WARN, reason: `teto diário SerpApi atingido (${s.dayCount}/${s.dailyCap} hoje) — reutilizo pesquisa aprendida/fontes grátis` };
  return { ok: true, warn: s.monthCount + n >= SERPAPI_MONTHLY_WARN, reason: '' };
}
export function canSpendSerpApi(n = 1, now = Date.now()): BudgetDecision {
  return budgetDecision(loadSerpApiBudget(now), n, now);
}
/** Regista gasto só quando a chamada vai mesmo sair; devolve decisão. */
export function recordSerpApiSpend(n = 1, now = Date.now()): BudgetDecision {
  const s = loadSerpApiBudget(now);
  const decision = budgetDecision(s, n, now);
  if (!decision.ok) return decision;
  s.monthCount += n; s.dayCount += n; save(s);
  return { ...decision, warn: s.monthCount >= SERPAPI_MONTHLY_WARN };
}
export function setSerpApiDailyCap(cap: number, now = Date.now()): SerpApiBudgetState {
  const s = loadSerpApiBudget(now); s.dailyCap = clampCap(cap); save(s); return s;
}
export function markSerpApiStudy(note: string, now = Date.now()): void {
  const s = loadSerpApiBudget(now); s.lastStudyDay = dayKey(now); s.lastStudyNote = note.slice(0, 300); save(s);
}
export function serpApiBudgetNote(now = Date.now()): string {
  const s = loadSerpApiBudget(now);
  const warn = s.monthCount >= SERPAPI_MONTHLY_WARN ? ` ⚠ perto do teto mensal (${SERPAPI_MONTHLY_CAP}) — a app abranda e reutiliza aprendido.` : '';
  return `Pesquisas SerpApi feitas nesta app: hoje ${s.dayCount}/${s.dailyCap} (teto diário) · este mês ${s.monthCount}/${SERPAPI_MONTHLY_CAP}.${warn}`;
}

// v329 ledger simples de quota (cascata): cada gasto/poupança fica
// registado localmente (sem chaves) para a pessoa ver onde a quota foi.
export interface QuotaEvent { at: number; kind: string; detail: string }
const LEDGER_KEY = 'space-memory-quota-ledger-v329';
export function recordQuotaEvent(kind: string, detail: string, now = Date.now()): void {
  try {
    const raw = localStorage.getItem(LEDGER_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = [{ at: now, kind: kind.slice(0, 40), detail: detail.slice(0, 200) },
      ...(Array.isArray(list) ? list : [])].slice(0, 60);
    localStorage.setItem(LEDGER_KEY, JSON.stringify(next));
  } catch { /* sem storage: ledger não fingido */ }
}
export function loadQuotaLedger(): QuotaEvent[] {
  try { const l = JSON.parse(localStorage.getItem(LEDGER_KEY) || '[]'); return Array.isArray(l) ? l.filter((x) => x && x.kind) : []; }
  catch { return []; }
}
export function quotaLedgerNote(): string {
  const list = loadQuotaLedger();
  if (!list.length) return 'Ledger de quota: ainda sem eventos registados nesta app.';
  const last = list.slice(0, 3).map((e) => `${e.kind}: ${e.detail}`).join(' · ');
  return `Ledger de quota (${list.length} eventos): ${last}`;
}

export function validateSerpApiBudget(): boolean {
  const now = Date.UTC(2026, 11, 16, 12);
  const base = freshBudget(now, 20);
  const dayFull = budgetDecision({ ...base, dayCount: 20 }, 1, now);
  const monthFull = budgetDecision({ ...base, monthCount: 250, dailyCap: 100 }, 1, now);
  const warn = budgetDecision({ ...base, monthCount: 229, dailyCap: 100 }, 1, now);
  const rolled = rollBudget({ ...base, month: '2026-11', monthCount: 240, day: '2026-11-30', dayCount: 19 }, now);
  return budgetDecision(base, 2, now).ok
    && !dayFull.ok && dayFull.reason.includes('teto diário')
    && !monthFull.ok && monthFull.reason.includes('teto mensal')
    && warn.ok && warn.warn
    && rolled.monthCount === 0 && rolled.dayCount === 0 && rolled.dailyCap === 20
    && clampCap(999) === 100 && clampCap(0) === 1;
}
