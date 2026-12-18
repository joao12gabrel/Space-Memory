// contas-opcionais-feedback-coletivo-v432: conta opcional + modo convidado.
// Dormente: sem URL+anon key configurados nas Definições, zero pedidos de
// rede e a app comporta-se exatamente como a v431. Convidado nunca é
// degradado nem bloqueado — conta só acrescenta continuidade (sync privado
// de lições/preferências/gallery_meta, histórico, backup) e, com
// consentimento separado, feedback coletivo. Login NUNCA é consentimento.
// Chaves API da pessoa nunca saem do telemóvel; chave secreta/service role
// nunca entra na app (rejeitada na validação). Sem SDK: REST direto
// (Auth + PostgREST), zero bytes de dependência nova.
import { APP_VERSION } from './appVersion';

export const ACCOUNT_MARKER = 'contas-opcionais-feedback-coletivo-v432';

const CONFIG_KEY = 'sm_account_config_v432';
const SESSION_KEY = 'sm_account_session_v432';
const CONSENTS_KEY = 'sm_account_consents_v432';

export interface AccountConfig { url: string; anonKey: string }
export interface AccountSession { accessToken: string; refreshToken: string; expiresAt: number; userId: string; email: string }
export interface AccountConsents { syncPrivate: boolean; consentFeedback: boolean; consentExamples: boolean; isAdult: boolean }
export const DEFAULT_CONSENTS: AccountConsents = { syncPrivate: false, consentFeedback: false, consentExamples: false, isAdult: false };

export type FeedbackTask = 'image' | 'chat' | 'video';
export type FeedbackVerdict = 'fixe' | 'mais_ou_menos' | 'nao_fixe';

function lsGet(key: string): string | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage.getItem(key); } catch { return null; }
}
function lsSet(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* nao bloquear a app */ }
}
function lsDel(key: string): void {
  try { localStorage.removeItem(key); } catch { /* idem */ }
}
function parseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try { return JSON.parse(raw) as T; } catch { return null; }
}

/** URL do projeto Supabase: só https://<ref>.supabase.co, sem credenciais
 * nem caminhos — qualquer outra coisa é recusada antes de guardar. */
export function validateSupabaseUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:') return '';
    if (!/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname)) return '';
    if (url.username || url.password) return '';
    if (url.pathname !== '/' && url.pathname !== '') return '';
    return `https://${url.hostname}`;
  } catch { return ''; }
}

/** Anon key pública: JWT com role=anon ou chave publishable. Service role
 * (segredo total) é recusada sempre — nunca pode viver numa app pública. */
export function validateAnonKey(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const key = raw.trim();
  if (key.length < 20 || key.length > 600 || /\s/.test(key)) return '';
  if (/service[_-]?role/i.test(key)) return '';
  if (key.startsWith('sb_publishable_')) return key;
  const parts = key.split('.');
  if (parts.length !== 3) return '';
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))) as { role?: unknown };
    return payload.role === 'anon' ? key : '';
  } catch { return ''; }
}

export function loadAccountConfig(): AccountConfig | null {
  const cfg = parseJson<AccountConfig>(lsGet(CONFIG_KEY));
  if (!cfg) return null;
  const url = validateSupabaseUrl(cfg.url);
  const anonKey = validateAnonKey(cfg.anonKey);
  return url && anonKey ? { url, anonKey } : null;
}

/** Guarda config validada; valores inválidos apagam a config (dormente). */
export function saveAccountConfig(url: string, anonKey: string): AccountConfig | null {
  const cleanUrl = validateSupabaseUrl(url);
  const cleanKey = validateAnonKey(anonKey);
  if (!cleanUrl || !cleanKey) { lsDel(CONFIG_KEY); return null; }
  const cfg = { url: cleanUrl, anonKey: cleanKey };
  lsSet(CONFIG_KEY, JSON.stringify(cfg));
  return cfg;
}

export function loadConsents(): AccountConsents {
  const c = parseJson<Partial<AccountConsents>>(lsGet(CONSENTS_KEY));
  return {
    syncPrivate: c?.syncPrivate === true,
    consentFeedback: c?.consentFeedback === true,
    consentExamples: c?.consentExamples === true,
    isAdult: c?.isAdult === true,
  };
}
export function saveConsents(next: AccountConsents): AccountConsents {
  const clean: AccountConsents = {
    syncPrivate: next.syncPrivate === true,
    consentFeedback: next.consentFeedback === true,
    consentExamples: next.consentExamples === true,
    isAdult: next.isAdult === true,
  };
  lsSet(CONSENTS_KEY, JSON.stringify(clean));
  return clean;
}

export function loadSession(): AccountSession | null {
  const s = parseJson<AccountSession>(lsGet(SESSION_KEY));
  if (!s || !s.accessToken || !s.userId) return null;
  return s;
}
function storeSession(s: AccountSession): void { lsSet(SESSION_KEY, JSON.stringify(s)); }
export function clearSession(): void { lsDel(SESSION_KEY); }

/** Portas de envio: tudo desligado por defeito; sem config+sessão+
 * consentimento+maioridade, nada sai do telemóvel. */
export function canSendFeedback(cfg: AccountConfig | null, session: AccountSession | null, consents: AccountConsents): boolean {
  return Boolean(cfg && session && consents.consentFeedback && consents.isAdult);
}
export function canShareExample(cfg: AccountConfig | null, session: AccountSession | null, consents: AccountConsents): boolean {
  return Boolean(cfg && session && consents.consentExamples && consents.isAdult);
}
export function canSyncPrivate(cfg: AccountConfig | null, session: AccountSession | null, consents: AccountConsents): boolean {
  return Boolean(cfg && session && consents.syncPrivate);
}

async function authFetch(cfg: AccountConfig, path: string, init: RequestInit, accessToken?: string): Promise<Response> {
  return fetch(`${cfg.url}${path}`, {
    ...init,
    headers: {
      apikey: cfg.anonKey,
      Authorization: `Bearer ${accessToken || cfg.anonKey}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
}

/** Link mágico por email (sem password). Só com config válida. */
export async function requestMagicLink(email: string): Promise<{ ok: boolean; message: string }> {
  const cfg = loadAccountConfig();
  if (!cfg) return { ok: false, message: 'Conta ainda não configurada: falta URL do projeto e chave anon nas Definições.' };
  const clean = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return { ok: false, message: 'Email inválido.' };
  try {
    const redirect = `${window.location.origin}${window.location.pathname}`;
    const res = await authFetch(cfg, `/auth/v1/otp?redirect_to=${encodeURIComponent(redirect)}`, {
      method: 'POST',
      body: JSON.stringify({ email: clean, create_user: true }),
    });
    return res.ok
      ? { ok: true, message: 'Link enviado. Abre o email neste telemóvel e toca no link para entrar.' }
      : { ok: false, message: `O servidor recusou o pedido (${res.status}). Confirma URL/chave e o projeto Supabase.` };
  } catch {
    return { ok: false, message: 'Sem ligação ao servidor de contas. Tenta outra vez.' };
  }
}

/** Ao voltar do link mágico, os tokens vêm no hash do URL: guardar sessão,
 * confirmar utilizador e limpar o hash para tokens não ficarem no histórico. */
export async function captureSessionFromUrl(): Promise<AccountSession | null> {
  const cfg = loadAccountConfig();
  if (!cfg || typeof window === 'undefined') return loadSession();
  const hash = window.location.hash || '';
  if (!hash.includes('access_token=')) return loadSession();
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const accessToken = params.get('access_token') || '';
  const refreshToken = params.get('refresh_token') || '';
  const expiresIn = Number(params.get('expires_in') || '3600');
  try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch { /* idem */ }
  if (!accessToken) return loadSession();
  try {
    const res = await authFetch(cfg, '/auth/v1/user', { method: 'GET' }, accessToken);
    if (!res.ok) return loadSession();
    const user = await res.json() as { id?: string; email?: string };
    if (!user.id) return loadSession();
    const session: AccountSession = {
      accessToken,
      refreshToken,
      expiresAt: Date.now() + Math.max(60, expiresIn) * 1000,
      userId: user.id,
      email: user.email || '',
    };
    storeSession(session); saveAccountEntry();
    void syncProfileConsents();
    return session;
  } catch { return loadSession(); }
}

/** Sessão válida, com refresh quando expira. Sem config = convidado. */
export async function getValidSession(): Promise<AccountSession | null> {
  const cfg = loadAccountConfig();
  const session = loadSession();
  if (!cfg || !session) return null;
  if (session.expiresAt > Date.now() + 30_000) return session;
  if (!session.refreshToken) { clearSession(); return null; }
  try {
    const res = await authFetch(cfg, '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: session.refreshToken }),
    });
    if (!res.ok) { clearSession(); return null; }
    const data = await res.json() as { access_token?: string; refresh_token?: string; expires_in?: number; user?: { id?: string; email?: string } };
    if (!data.access_token) { clearSession(); return null; }
    const next: AccountSession = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || session.refreshToken,
      expiresAt: Date.now() + Math.max(60, Number(data.expires_in || 3600)) * 1000,
      userId: data.user?.id || session.userId,
      email: data.user?.email || session.email,
    };
    storeSession(next);
    return next;
  } catch { return null; }
}

export async function logoutAccount(): Promise<void> {
  const cfg = loadAccountConfig();
  const session = loadSession();
  clearSession(); clearEntryChoice(); // v433: logout volta à página de login
  if (cfg && session) {
    try { await authFetch(cfg, '/auth/v1/logout', { method: 'POST' }, session.accessToken); } catch { /* sessão local já apagada */ }
  }
}

async function restInsert(table: string, row: Record<string, unknown>, onConflict?: string): Promise<boolean> {
  const cfg = loadAccountConfig();
  const session = await getValidSession();
  if (!cfg || !session) return false;
  try {
    const query = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : '';
    const res = await authFetch(cfg, `/rest/v1/${table}${query}`, {
      method: 'POST',
      headers: { Prefer: onConflict ? 'resolution=merge-duplicates,return=minimal' : 'return=minimal' },
      body: JSON.stringify(row),
    }, session.accessToken);
    return res.ok;
  } catch { return false; }
}

/** Espelha os interruptores locais no perfil (a base de dados impõe-os
 * outra vez via RLS — a app sozinha não decide). */
export async function syncProfileConsents(): Promise<boolean> {
  const session = await getValidSession();
  if (!session) return false;
  const c = loadConsents();
  const now = new Date().toISOString();
  return restInsert('profiles', {
    user_id: session.userId,
    is_adult: c.isAdult,
    consent_feedback: c.consentFeedback,
    consent_feedback_at: c.consentFeedback ? now : null,
    consent_examples: c.consentExamples,
    consent_examples_at: c.consentExamples ? now : null,
    sync_private: c.syncPrivate,
  }, 'user_id');
}

/** Nível 1: feedback sem conteúdo. Allowlist estrita de campos; qualquer
 * porta fechada = zero pedidos de rede. Fire-and-forget, nunca bloqueia UI. */
export function sendCollectiveFeedback(input: { task: FeedbackTask; mode: string; verdict: FeedbackVerdict; latencyMs?: number; errorCode?: string }): void {
  const cfg = loadAccountConfig();
  const session = loadSession();
  if (!canSendFeedback(cfg, session, loadConsents()) || !session) return;
  void restInsert('feedback_events', {
    user_id: session.userId,
    app_version: APP_VERSION,
    task: input.task,
    mode: String(input.mode || 'app').slice(0, 40),
    verdict: input.verdict,
    latency_ms: typeof input.latencyMs === 'number' ? Math.max(0, Math.min(3_600_000, Math.round(input.latencyMs))) : null,
    error_code: input.errorCode ? String(input.errorCode).slice(0, 60) : null,
  });
}

/** Nível 2 (estrutura/cliente): exemplo partilhado entra em quarentena.
 * UI de partilha fica para fase seguinte — registado em docs/V432. */
export async function shareExample(input: { task: FeedbackTask; prompt: string; mode: string; verdict: FeedbackVerdict; storagePath?: string }): Promise<boolean> {
  const cfg = loadAccountConfig();
  const session = await getValidSession();
  if (!canShareExample(cfg, session, loadConsents()) || !session) return false;
  return restInsert('shared_examples', {
    user_id: session.userId,
    task: input.task,
    prompt: String(input.prompt || '').slice(0, 4000),
    mode: String(input.mode || 'app').slice(0, 40),
    verdict: input.verdict,
    storage_path: input.storagePath ? String(input.storagePath).slice(0, 300) : null,
    status: 'quarantine',
  });
}

export interface PrivateItem { kind: 'lesson' | 'preference' | 'conversation' | 'gallery_meta'; itemKey: string; payload: unknown }

/** Sync privado (só a pessoa vê, RLS): lições/preferências/gallery_meta.
 * Upload de originais de galeria NÃO entra nesta versão (quota). */
export async function pushPrivateItems(items: PrivateItem[]): Promise<boolean> {
  const cfg = loadAccountConfig();
  const session = await getValidSession();
  if (!canSyncPrivate(cfg, session, loadConsents()) || !session || !items.length) return false;
  let ok = true;
  for (const item of items.slice(0, 200)) {
    const done = await restInsert('private_items', {
      user_id: session.userId,
      kind: item.kind,
      item_key: String(item.itemKey).slice(0, 200),
      payload: item.payload,
      updated_at: new Date().toISOString(),
    }, 'user_id,kind,item_key');
    ok = ok && done;
  }
  return ok;
}

export async function pullPrivateItems(kind: PrivateItem['kind']): Promise<PrivateItem[]> {
  const cfg = loadAccountConfig();
  const session = await getValidSession();
  if (!canSyncPrivate(cfg, session, loadConsents()) || !cfg || !session) return [];
  try {
    const res = await authFetch(cfg, `/rest/v1/private_items?kind=eq.${kind}&select=kind,item_key,payload&limit=500`, { method: 'GET' }, session.accessToken);
    if (!res.ok) return [];
    const rows = await res.json() as Array<{ kind: PrivateItem['kind']; item_key: string; payload: unknown }>;
    return Array.isArray(rows) ? rows.map((r) => ({ kind: r.kind, itemKey: r.item_key, payload: r.payload })) : [];
  } catch { return []; }
}

/** Apaga sessão, config e consentimentos LOCAIS. Não apaga a conta no
 * servidor nem dados já sincronizados — isso é pedido ao admin/RGPD. */
export function clearAccountLocal(): void {
  lsDel(SESSION_KEY); lsDel(CONFIG_KEY); lsDel(CONSENTS_KEY); lsDel(ENTRY_KEY);
}

export function accountStatusLabel(): string {
  const cfg = loadAccountConfig();
  const session = loadSession();
  if (!cfg) return 'Convidado · conta não configurada (a app funciona toda local)';
  if (!session) return 'Convidado · servidor configurado, sem sessão';
  return `Conta ${session.email || session.userId.slice(0, 8)}`;
}

export function validateAccountV432(): { ok: boolean; detail: string } {
  const fakeAnon = `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ role: 'anon' }))}.assinatura-falsa`;
  const fakeService = `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ role: 'service_role' }))}.assinatura-falsa`;
  const cfg: AccountConfig = { url: 'https://exemplo.supabase.co', anonKey: fakeAnon };
  const session: AccountSession = { accessToken: 'x', refreshToken: 'y', expiresAt: Date.now() + 60000, userId: 'u1', email: 'a@b.pt' };
  const checks = [
    validateSupabaseUrl('https://abc123.supabase.co') === 'https://abc123.supabase.co',
    validateSupabaseUrl('http://abc123.supabase.co') === '',
    validateSupabaseUrl('https://evil.example.com') === '',
    validateSupabaseUrl('https://user:pass@abc123.supabase.co') === '',
    validateAnonKey(fakeAnon) === fakeAnon,
    validateAnonKey(fakeService) === '',
    validateAnonKey('sb_publishable_1234567890abcdef') !== '',
    !canSendFeedback(null, null, DEFAULT_CONSENTS),
    !canSendFeedback(cfg, session, DEFAULT_CONSENTS),
    canSendFeedback(cfg, session, { ...DEFAULT_CONSENTS, consentFeedback: true, isAdult: true }),
    !canShareExample(cfg, session, { ...DEFAULT_CONSENTS, consentExamples: true }),
    !canSyncPrivate(cfg, null, { ...DEFAULT_CONSENTS, syncPrivate: true }),
    ACCOUNT_MARKER.includes('v432'),
  ];
  return { ok: checks.every(Boolean), detail: `${checks.filter(Boolean).length}/${checks.length} contas dormentes/consentimentos v432` };
}

// pagina-login-entrada-v433: página principal de login à entrada.
// Escolha lembrada: convidado não vê a página a cada abertura; logout
// apaga a escolha e a página volta. Senha NUNCA é guardada localmente,
// em logs nem em export — vai só no pedido HTTPS ao Supabase Auth.
export const LOGIN_MARKER = 'pagina-login-entrada-v433';
const ENTRY_KEY = 'sm_entry_choice_v433';
export type EntryChoice = 'guest' | 'account';

export function loadEntryChoice(): EntryChoice | null {
  const v = lsGet(ENTRY_KEY);
  return v === 'guest' || v === 'account' ? v : null;
}
export function saveGuestEntry(): void { lsSet(ENTRY_KEY, 'guest'); }
export function saveAccountEntry(): void { lsSet(ENTRY_KEY, 'account'); }
export function clearEntryChoice(): void { lsDel(ENTRY_KEY); }

/** Gate: página de login só sem sessão e sem escolha lembrada. */
export function shouldShowLoginGate(session: AccountSession | null, choice: EntryChoice | null): boolean {
  return !session && !choice;
}

function cleanEmail(email: string): string {
  const clean = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) ? clean : '';
}
const NOT_CONFIGURED = 'Servidor de contas ainda não configurado. Entra como convidado — nada fica bloqueado.';

function authErrorMessage(status: number, body: string): string {
  const b = body.toLowerCase();
  if (b.includes('invalid login credentials')) return 'Email ou senha errados.';
  if (b.includes('email not confirmed')) return 'Email por confirmar: abre a caixa de entrada e toca no link de confirmação.';
  if (b.includes('user already registered')) return 'Esta conta já existe. Usa Entrar.';
  if (b.includes('password') && (b.includes('weak') || b.includes('short') || b.includes('at least'))) return 'Senha demasiado fraca: usa pelo menos 8 caracteres.';
  if (status === 429) return 'Demasiadas tentativas. Espera um pouco e tenta outra vez.';
  return `O servidor recusou o pedido (${status}).`;
}

async function sessionFromAuthResponse(res: Response): Promise<{ session: AccountSession | null; message: string }> {
  const text = await res.text().catch(() => '');
  if (!res.ok) return { session: null, message: authErrorMessage(res.status, text) };
  let data: { access_token?: string; refresh_token?: string; expires_in?: number; user?: { id?: string; email?: string } } = {};
  try { data = JSON.parse(text); } catch { /* resposta vazia */ }
  if (!data.access_token || !data.user?.id) {
    return { session: null, message: 'Conta criada. Confirma o email na caixa de entrada e depois entra.' };
  }
  const session: AccountSession = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || '',
    expiresAt: Date.now() + Math.max(60, Number(data.expires_in || 3600)) * 1000,
    userId: data.user.id,
    email: data.user.email || '',
  };
  storeSession(session);
  saveAccountEntry();
  void syncProfileConsents();
  return { session, message: 'Sessão iniciada.' };
}

export async function signInWithPassword(email: string, password: string): Promise<{ session: AccountSession | null; message: string }> {
  const cfg = loadAccountConfig();
  if (!cfg) return { session: null, message: NOT_CONFIGURED };
  const clean = cleanEmail(email);
  if (!clean) return { session: null, message: 'Email inválido.' };
  if (!password) return { session: null, message: 'Escreve a senha.' };
  try {
    const res = await authFetch(cfg, '/auth/v1/token?grant_type=password', {
      method: 'POST', body: JSON.stringify({ email: clean, password }),
    });
    return sessionFromAuthResponse(res);
  } catch { return { session: null, message: 'Sem ligação ao servidor de contas. Tenta outra vez.' }; }
}

export async function signUpWithPassword(email: string, password: string): Promise<{ session: AccountSession | null; message: string }> {
  const cfg = loadAccountConfig();
  if (!cfg) return { session: null, message: NOT_CONFIGURED };
  const clean = cleanEmail(email);
  if (!clean) return { session: null, message: 'Email inválido.' };
  if (password.length < 8) return { session: null, message: 'Senha demasiado fraca: usa pelo menos 8 caracteres.' };
  try {
    const redirect = `${window.location.origin}${window.location.pathname}`;
    const res = await authFetch(cfg, `/auth/v1/signup?redirect_to=${encodeURIComponent(redirect)}`, {
      method: 'POST', body: JSON.stringify({ email: clean, password }),
    });
    return sessionFromAuthResponse(res);
  } catch { return { session: null, message: 'Sem ligação ao servidor de contas. Tenta outra vez.' }; }
}

export async function requestPasswordReset(email: string): Promise<{ ok: boolean; message: string }> {
  const cfg = loadAccountConfig();
  if (!cfg) return { ok: false, message: NOT_CONFIGURED };
  const clean = cleanEmail(email);
  if (!clean) return { ok: false, message: 'Escreve o teu email primeiro.' };
  try {
    const redirect = `${window.location.origin}${window.location.pathname}`;
    const res = await authFetch(cfg, `/auth/v1/recover?redirect_to=${encodeURIComponent(redirect)}`, {
      method: 'POST', body: JSON.stringify({ email: clean }),
    });
    return res.ok
      ? { ok: true, message: 'Se a conta existir, enviámos um email para repor a senha.' }
      : { ok: false, message: authErrorMessage(res.status, await res.text().catch(() => '')) };
  } catch { return { ok: false, message: 'Sem ligação ao servidor de contas. Tenta outra vez.' }; }
}

export function validateLoginGateV433(): { ok: boolean; detail: string } {
  const session: AccountSession = { accessToken: 'x', refreshToken: 'y', expiresAt: Date.now() + 60000, userId: 'u1', email: 'a@b.pt' };
  const checks = [
    shouldShowLoginGate(null, null),
    !shouldShowLoginGate(null, 'guest'),
    !shouldShowLoginGate(null, 'account'),
    !shouldShowLoginGate(session, null),
    LOGIN_MARKER.includes('v433'),
    authErrorMessage(400, 'Invalid login credentials') === 'Email ou senha errados.',
    authErrorMessage(400, 'Email not confirmed').includes('confirmar'),
    cleanEmail(' A@B.pt ') === 'a@b.pt',
    cleanEmail('nao-e-email') === '',
  ];
  return { ok: checks.every(Boolean), detail: `${checks.filter(Boolean).length}/${checks.length} gate login/convidado v433` };
}
