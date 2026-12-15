// scene-document-commandbus-glb-preflight-credits-v203
// Guarda local de créditos/orçamento: reserva ANTES de chamar IA/imagem,
// confirma quando o pedido sai e liberta se nem chegou a sair. Evita loops
// de fallback/retry a comer quota grátis e complementa o teto duro Meta
// 200 imagens/€2. Não é a quota oficial de nenhum fornecedor e não guarda
// chaves, prompts nem respostas — só contadores locais neste telemóvel.
import { usageTodayKey } from './usageCounters';
import { getMetaImageBudget, metaImageBudgetLabel } from './metaImageBudget';

export const creditsBudgetVersion = 'scene-document-commandbus-glb-preflight-credits-v203';
export const CREDITS_BUDGET_KEY = 'sm_credits_budget_v203';

export type CreditKind = 'chat' | 'vision' | 'image-free' | 'image-paid' | 'voice' | 'test' | 'other';

export interface CreditsBudgetSettings {
  enabled: boolean;
  /** Aviso suave diário (créditos internos estimados). */
  softDaily: number;
  /** Paragem dura diária local; 0 = sem paragem diária (burst continua). */
  hardDaily: number;
  /** Anti-loop: máximo de reservas por minuto. */
  burstPerMinute: number;
}

export const DEFAULT_CREDITS_SETTINGS: CreditsBudgetSettings = {
  enabled: true,
  softDaily: 220,
  hardDaily: 420,
  burstPerMinute: 36,
};

interface CreditReservation {
  id: string;
  at: number;
  kind: CreditKind;
  provider: string;
  units: number;
  state: 'reserved' | 'committed' | 'released';
  label: string;
}

interface StoredCredits {
  date: string;
  settings: CreditsBudgetSettings;
  reservations: CreditReservation[];
}

export interface CreditsBudgetStatus {
  date: string;
  settings: CreditsBudgetSettings;
  committed: number;
  reserved: number;
  used: number;
  remainingHard: number | null;
  burstLastMinute: number;
  level: 'ok' | 'soft' | 'hard' | 'burst' | 'disabled';
  warning: string;
  byKind: Record<CreditKind, number>;
  byProvider: Record<string, number>;
}

export interface CreditReservationResult {
  ok: boolean;
  id?: string;
  units: number;
  status: CreditsBudgetStatus;
  message: string;
}

const KINDS: CreditKind[] = ['chat', 'vision', 'image-free', 'image-paid', 'voice', 'test', 'other'];
const clampInt = (v: unknown, fallback: number, min: number, max: number) => {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : fallback;
  return Math.max(min, Math.min(max, n));
};
let seq = 0;
const uid = () => `credit_${Date.now().toString(36)}_${(seq++).toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

function normalizeSettings(input?: Partial<CreditsBudgetSettings> | null): CreditsBudgetSettings {
  const softDaily = clampInt(input?.softDaily, DEFAULT_CREDITS_SETTINGS.softDaily, 10, 100000);
  let hardDaily = clampInt(input?.hardDaily, DEFAULT_CREDITS_SETTINGS.hardDaily, 0, 100000);
  if (hardDaily > 0 && hardDaily < softDaily) hardDaily = softDaily;
  return {
    enabled: input?.enabled !== false,
    softDaily,
    hardDaily,
    burstPerMinute: clampInt(input?.burstPerMinute, DEFAULT_CREDITS_SETTINGS.burstPerMinute, 3, 300),
  };
}

function emptyStored(): StoredCredits {
  return { date: usageTodayKey(), settings: { ...DEFAULT_CREDITS_SETTINGS }, reservations: [] };
}

function readStored(): StoredCredits {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(CREDITS_BUDGET_KEY);
    if (!raw) return emptyStored();
    const parsed = JSON.parse(raw) as Partial<StoredCredits>;
    const settings = normalizeSettings(parsed.settings);
    if (parsed.date !== usageTodayKey()) {
      // Novo dia em Lisboa: contadores reiniciam, definições ficam.
      return { date: usageTodayKey(), settings, reservations: [] };
    }
    const reservations = Array.isArray(parsed.reservations)
      ? parsed.reservations.filter((r): r is CreditReservation => Boolean(r && typeof r.id === 'string' && KINDS.includes(r.kind)))
        .map((r) => ({
          id: r.id,
          at: Number(r.at) || Date.now(),
          kind: r.kind,
          provider: String(r.provider || 'IA').slice(0, 60),
          units: clampInt(r.units, 1, 0, 1000),
          state: (r.state === 'committed' || r.state === 'released' ? r.state : 'reserved') as CreditReservation['state'],
          label: String(r.label || '').slice(0, 80),
        }))
        .slice(-600)
      : [];
    return { date: parsed.date, settings, reservations };
  } catch {
    return emptyStored();
  }
}

function writeStored(stored: StoredCredits): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CREDITS_BUDGET_KEY, JSON.stringify({ ...stored, reservations: stored.reservations.slice(-600) }));
    }
  } catch {
    try { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('sm-storage-warning', { detail: 'Não consegui guardar o contador de créditos (armazenamento cheio).' })); } catch { /* best-effort */ }
  }
}

function expireReservations(stored: StoredCredits, now = Date.now()): StoredCredits {
  let changed = false;
  const reservations = stored.reservations.map((r) => {
    // Reserva esquecida >15 min: liberta para não bloquear o dia inteiro.
    if (r.state === 'reserved' && now - r.at > 15 * 60 * 1000) {
      changed = true;
      return { ...r, state: 'released' as const };
    }
    return r;
  });
  return changed ? { ...stored, reservations } : stored;
}

function statusFrom(storedInput: StoredCredits, now = Date.now()): CreditsBudgetStatus {
  const stored = expireReservations(storedInput, now);
  const byKind = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<CreditKind, number>;
  const byProvider: Record<string, number> = {};
  let committed = 0;
  let reserved = 0;
  let burstLastMinute = 0;
  for (const r of stored.reservations) {
    if (now - r.at <= 60_000 && r.state !== 'released') burstLastMinute += 1;
    if (r.state === 'released') continue;
    if (r.state === 'committed') committed += r.units;
    else reserved += r.units;
    byKind[r.kind] += r.units;
    byProvider[r.provider] = (byProvider[r.provider] || 0) + r.units;
  }
  const used = committed + reserved;
  const { settings } = stored;
  const remainingHard = settings.hardDaily > 0 ? Math.max(0, settings.hardDaily - used) : null;
  let level: CreditsBudgetStatus['level'] = 'ok';
  let warning = '';
  if (!settings.enabled) {
    level = 'disabled';
    warning = 'Guarda de créditos desligada nas Definições (o teto Meta 200/€2 continua ativo).';
  } else if (settings.hardDaily > 0 && used >= settings.hardDaily) {
    level = 'hard';
    warning = `⛔ Guarda de créditos: limite diário local atingido (${used}/${settings.hardDaily}). Não chamo mais IA hoje até aumentares o limite ou reiniciar amanhã.`;
  } else if (burstLastMinute >= settings.burstPerMinute) {
    level = 'burst';
    warning = `⛔ Guarda anti-loop: ${burstLastMinute} pedidos IA no último minuto (máx. ${settings.burstPerMinute}). Espera um pouco; isto evita fallback/retry a comer quota.`;
  } else if (used >= settings.softDaily) {
    level = 'soft';
    warning = `⚠️ Créditos hoje: ${used} (aviso aos ${settings.softDaily}${settings.hardDaily ? `, paragem aos ${settings.hardDaily}` : ''}). Continuo, mas com atenção à quota grátis.`;
  }
  return {
    date: stored.date, settings, committed, reserved, used, remainingHard,
    burstLastMinute, level, warning, byKind, byProvider,
  };
}

export function getCreditsBudgetStatus(): CreditsBudgetStatus {
  const stored = expireReservations(readStored());
  writeStored(stored);
  return statusFrom(stored);
}

export function saveCreditsBudgetSettings(patch: Partial<CreditsBudgetSettings>): CreditsBudgetStatus {
  const stored = readStored();
  stored.settings = normalizeSettings({ ...stored.settings, ...patch });
  writeStored(stored);
  return statusFrom(stored);
}

export function resetCreditsBudgetToday(): CreditsBudgetStatus {
  const stored = readStored();
  stored.reservations = [];
  stored.date = usageTodayKey();
  writeStored(stored);
  return statusFrom(stored);
}

/** Estimativa interna simples e transparente; não é preço nem quota oficial. */
export function estimateCreditUnits(kind: CreditKind, options: { maxTokens?: number; provider?: string } = {}): number {
  const provider = String(options.provider || '');
  if (/slm local|endpoint próprio|ollama|local\/api/i.test(provider)) return 0;
  if (kind === 'image-paid') return 10;
  if (kind === 'image-free') return 3;
  if (kind === 'vision') return 2;
  if (kind === 'voice') return 2;
  if (kind === 'test') return 1;
  const tokens = Number(options.maxTokens) || 0;
  return tokens > 4000 ? 3 : tokens > 1800 ? 2 : 1;
}

export function reserveCredits(input: {
  kind: CreditKind;
  provider: string;
  units?: number;
  maxTokens?: number;
  label?: string;
}): CreditReservationResult {
  const units = clampInt(input.units ?? estimateCreditUnits(input.kind, input), 1, 0, 1000);
  const stored = expireReservations(readStored());
  const before = statusFrom(stored);
  if (units === 0 || !before.settings.enabled) {
    return { ok: true, units, status: before, message: units === 0 ? 'Rota local/própria: 0 créditos.' : before.warning };
  }
  if (before.level === 'burst') {
    return { ok: false, units, status: before, message: before.warning };
  }
  if (before.settings.hardDaily > 0 && before.used + units > before.settings.hardDaily) {
    const status = { ...before, level: 'hard' as const, warning: `⛔ Guarda de créditos: este pedido (${units}) passaria o limite diário local ${before.used}/${before.settings.hardDaily}. Não chamei a IA; aumenta o limite nas Definições ou espera amanhã.` };
    return { ok: false, units, status, message: status.warning };
  }
  const reservation: CreditReservation = {
    id: uid(), at: Date.now(), kind: input.kind,
    provider: String(input.provider || 'IA').slice(0, 60),
    units, state: 'reserved', label: String(input.label || '').slice(0, 80),
  };
  stored.reservations.push(reservation);
  writeStored(stored);
  const status = statusFrom(stored);
  return {
    ok: true, id: reservation.id, units, status,
    message: status.level === 'soft' ? status.warning : `Créditos reservados: ${units} · hoje ${status.used}${status.settings.hardDaily ? `/${status.settings.hardDaily}` : ''}.`,
  };
}

export function commitCredits(id?: string): CreditsBudgetStatus {
  if (!id) return getCreditsBudgetStatus();
  const stored = readStored();
  stored.reservations = stored.reservations.map((r) => r.id === id && r.state === 'reserved' ? { ...r, state: 'committed' as const } : r);
  writeStored(stored);
  return statusFrom(stored);
}

export function releaseCredits(id?: string): CreditsBudgetStatus {
  if (!id) return getCreditsBudgetStatus();
  const stored = readStored();
  // Falha confirmada liberta mesmo se já estava committed (o commit era
  // feito ao enviar; sem isto a falha comia créditos para sempre).
  stored.reservations = stored.reservations.map((r) => r.id === id && r.state !== 'released' ? { ...r, state: 'released' as const } : r);
  writeStored(stored);
  return statusFrom(stored);
}

export function creditsBudgetLabel(status: CreditsBudgetStatus = getCreditsBudgetStatus()): string {
  const hard = status.settings.hardDaily ? `/${status.settings.hardDaily}` : '';
  return `${status.used}${hard} créditos hoje · aviso ${status.settings.softDaily} · anti-loop ${status.burstLastMinute}/${status.settings.burstPerMinute} por minuto`;
}

export function creditsBudgetSummary(): string {
  const status = getCreditsBudgetStatus();
  const meta = getMetaImageBudget();
  const kinds = KINDS.filter((k) => status.byKind[k] > 0)
    .map((k) => `${k}: ${status.byKind[k]}`).join(' · ') || 'ainda sem uso hoje';
  return [
    '🛡️ **Guarda de créditos/orçamento** (scene-document-commandbus-glb-preflight-credits-v203)',
    `${creditsBudgetLabel(status)} · ${status.committed} confirmados + ${status.reserved} reservados.`,
    `Por tipo: ${kinds}.`,
    status.warning || 'Dentro do orçamento local. Reserva antes de chamar IA/imagem; pedido que nem sai é libertado.',
    `Meta paga continua com teto duro separado: ${metaImageBudgetLabel(meta)}.`,
    'Ajusta em Definições → Uso hoje → Guarda de créditos. Não é quota oficial dos fornecedores.',
  ].join('\n');
}

export function parseCreditsChatCommand(text: string): boolean {
  const t = text.trim().toLowerCase();
  return /^\/(creditos|créditos|orcamento|orçamento|budget)\b/.test(t)
    || /^(mostra|qual e|qual é|ve|vê)\b.*\b(creditos|créditos|orcamento|orçamento|guarda de creditos)\b/.test(t);
}
