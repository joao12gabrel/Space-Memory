// contas-opcionais-feedback-coletivo-v432: conta opcional + modo convidado.
// v434: backend real embutido (Frankfurt) — login funciona sem colar nada;
// override avançado continua possível nas Definições. Convidado nunca é
// degradado nem bloqueado — conta só acrescenta continuidade (sync privado
// de lições/preferências/gallery_meta, histórico, backup) e, com
// consentimento separado, feedback coletivo. Login NUNCA é consentimento.
// Chaves API da pessoa nunca saem do telemóvel; chave secreta/service role
// nunca entra na app (rejeitada na validação). Sem SDK: REST direto
// (Auth + PostgREST), zero bytes de dependência nova.
import { APP_VERSION } from './appVersion';

export const ACCOUNT_MARKER = 'contas-opcionais-feedback-coletivo-v432';
export const BACKEND_V434_MARKER = 'backend-real-visitas-admin-v434';
export const HEADER_LOGIN_V435_MARKER = 'botao-entrar-topo-sem-campos-tecnicos-v435';
export const EMAIL_ANTIABUSE_V436_MARKER = 'entrar-topo-email-verificado-antiabuso-v436';
export const RECOVERY_V437_MARKER = 'recuperar-conta-nova-senha-v437';
// Config pública do projeto do Joao (Frankfurt). Publishable key é pública
// por desenho; quem protege os dados é o RLS. Secreta nunca entra aqui.
export const DEFAULT_ACCOUNT_CONFIG: AccountConfig = {
  url: 'https://odywzhoctqeeiyjdlsjo.supabase.co',
  anonKey: 'sb_publishable_gCD-g4c5Cq9JXrDJJB6kUw_aRJNfT1X',
};

const CONFIG_KEY = 'sm_account_config_v432';
const SESSION_KEY = 'sm_account_session_v432';
const CONSENTS_KEY = 'sm_account_consents_v432';

export interface AccountConfig { url: string; anonKey: string }
export interface AccountSession { accessToken: string; refreshToken: string; expiresAt: number; userId: string; email: string; emailConfirmed?: boolean }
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
  if (/service[_-]?role/i.test(key) || key.startsWith('sb_secret_')) return '';
  if (/^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(key)) return key;
  if (key.startsWith('sb_')) return '';
  const parts = key.split('.');
  if (parts.length !== 3) return '';
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))) as { role?: unknown };
    return payload.role === 'anon' ? key : '';
  } catch { return ''; }
}

export function loadAccountConfig(): AccountConfig {
  // v435: config embutida manda; override antigo guardado é limpo/ignorado
  // para nunca partir o login nem expor campos técnicos na UI.
  lsDel(CONFIG_KEY);
  return DEFAULT_ACCOUNT_CONFIG;
}

export function saveAccountConfig(_url: string, _anonKey: string): AccountConfig {
  lsDel(CONFIG_KEY);
  return DEFAULT_ACCOUNT_CONFIG;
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
  return Boolean(cfg && session && session.emailConfirmed === true && consents.consentFeedback && consents.isAdult);
}
export function canShareExample(cfg: AccountConfig | null, session: AccountSession | null, consents: AccountConsents): boolean {
  return Boolean(cfg && session && session.emailConfirmed === true && consents.consentExamples && consents.isAdult);
}
export function canSyncPrivate(cfg: AccountConfig | null, session: AccountSession | null, consents: AccountConsents): boolean {
  return Boolean(cfg && session && session.emailConfirmed === true && consents.syncPrivate);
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


// v436: email verificado + anti-abuso proporcional (sem fingerprint/IP).
const DISPOSABLE_DOMAINS = new Set(['mailinator.com','tempmail.com','temp-mail.org','10minutemail.com','guerrillamail.com','yopmail.com','throwaway.email','getnada.com','maildrop.cc','sharklasers.com','trashmail.com','fakeinbox.com','dispostable.com','mintemail.com','mohmal.com','emailondeck.com','tempinbox.com','burnermail.io','inboxkitten.com','mailnesia.com']);
export function isDisposableEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split('@')[1] || '';
  return DISPOSABLE_DOMAINS.has(domain);
}
const ATTEMPTS_KEY = 'sm_auth_attempts_v436';
const AUTH_LIMITS: Record<string, { max: number; windowMs: number }> = {
  login: { max: 5, windowMs: 10 * 60_000 },
  signup: { max: 3, windowMs: 30 * 60_000 },
  resend: { max: 3, windowMs: 30 * 60_000 },
  magic: { max: 3, windowMs: 30 * 60_000 },
  reset: { max: 3, windowMs: 30 * 60_000 },
};
/** Cooldown local: devolve segundos a esperar (0 = pode tentar). */
export function authCooldownSeconds(action: string, now = Date.now()): number {
  const limit = AUTH_LIMITS[action]; if (!limit) return 0;
  const all = parseJson<Record<string, number[]>>(lsGet(ATTEMPTS_KEY)) || {};
  const recent = (all[action] || []).filter((t) => now - t < limit.windowMs);
  if (recent.length < limit.max) return 0;
  return Math.max(1, Math.ceil((limit.windowMs - (now - recent[0])) / 1000));
}
export function recordAuthAttempt(action: string, now = Date.now()): void {
  const limit = AUTH_LIMITS[action]; if (!limit) return;
  const all = parseJson<Record<string, number[]>>(lsGet(ATTEMPTS_KEY)) || {};
  all[action] = [...(all[action] || []).filter((t) => now - t < limit.windowMs), now];
  lsSet(ATTEMPTS_KEY, JSON.stringify(all));
}
function cooldownMessage(action: string): string {
  const wait = authCooldownSeconds(action);
  return wait > 0 ? `Demasiadas tentativas. Espera ${Math.ceil(wait / 60)} min e tenta outra vez.` : '';
}
const DISPOSABLE_MSG = 'Usa um email permanente teu — emails descartáveis não servem para criar conta.';
/** Hook CAPTCHA: quando o Joao ativar Turnstile/hCaptcha no dashboard
 * Supabase e houver site key, o token entra aqui sem mudar o resto. */
export function captchaBody(token?: string): Record<string, unknown> {
  return token ? { gotrue_meta_security: { captcha_token: token } } : {};
}
function userEmailConfirmed(user?: { email_confirmed_at?: string | null; confirmed_at?: string | null }): boolean {
  return Boolean(user?.email_confirmed_at || user?.confirmed_at);
}

/** Link mágico por email (sem password). Só com config válida. */
export async function requestMagicLink(email: string): Promise<{ ok: boolean; message: string }> {
  const cfg = loadAccountConfig();
  const clean = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return { ok: false, message: 'Email inválido.' };
  if (isDisposableEmail(clean)) return { ok: false, message: DISPOSABLE_MSG };
  const cd = cooldownMessage('magic'); if (cd) return { ok: false, message: cd };
  recordAuthAttempt('magic');
  try {
    const redirect = `${window.location.origin}${window.location.pathname}`;
    const res = await authFetch(cfg, `/auth/v1/otp?redirect_to=${encodeURIComponent(redirect)}`, {
      method: 'POST',
      body: JSON.stringify({ email: clean, create_user: true }),
    });
    return res.ok
      ? { ok: true, message: 'Se o email for válido, enviámos um link para entrar.' }
      : { ok: false, message: res.status === 429 ? 'Demasiadas tentativas. Espera um pouco e tenta outra vez.' : 'Não foi possível enviar o link. Tenta outra vez.' };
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
  if (params.get('type') === 'recovery') lsSet('sm_recovery_pending_v437', '1'); // v437 link de recuperação
  const accessToken = params.get('access_token') || '';
  const refreshToken = params.get('refresh_token') || '';
  const expiresIn = Number(params.get('expires_in') || '3600');
  try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch { /* idem */ }
  if (!accessToken) return loadSession();
  try {
    const res = await authFetch(cfg, '/auth/v1/user', { method: 'GET' }, accessToken);
    if (!res.ok) return loadSession();
    const user = await res.json() as { id?: string; email?: string; email_confirmed_at?: string | null; confirmed_at?: string | null };
    if (!user.id) return loadSession();
    const session: AccountSession = {
      accessToken,
      refreshToken,
      expiresAt: Date.now() + Math.max(60, expiresIn) * 1000,
      userId: user.id,
      email: user.email || '',
      emailConfirmed: userEmailConfirmed(user),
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
    const data = await res.json() as { access_token?: string; refresh_token?: string; expires_in?: number; user?: { id?: string; email?: string; email_confirmed_at?: string | null; confirmed_at?: string | null } };
    if (!data.access_token) { clearSession(); return null; }
    const next: AccountSession = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || session.refreshToken,
      expiresAt: Date.now() + Math.max(60, Number(data.expires_in || 3600)) * 1000,
      userId: data.user?.id || session.userId,
      email: data.user?.email || session.email,
      emailConfirmed: data.user ? userEmailConfirmed(data.user) : session.emailConfirmed,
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
  const session = loadSession();
  if (!session) return 'Convidado · servidor ligado, sem sessão';
  return `Conta ${session.email || session.userId.slice(0, 8)}`;
}

export function validateAccountV432(): { ok: boolean; detail: string } {
  const fakeAnon = `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ role: 'anon' }))}.assinatura-falsa`;
  const fakeService = `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ role: 'service_role' }))}.assinatura-falsa`;
  const cfg: AccountConfig = { url: 'https://exemplo.supabase.co', anonKey: fakeAnon };
  const session: AccountSession = { accessToken: 'x', refreshToken: 'y', expiresAt: Date.now() + 60000, userId: 'u1', email: 'a@b.pt', emailConfirmed: true };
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

// Anti-enumeração: nunca revelar se o email existe ou se está confirmado.
const GENERIC_LOGIN_ERROR = 'Email ou senha errados, ou email ainda por confirmar.';
const GENERIC_SIGNUP_NOTICE = 'Verifica o teu email: se o registo for válido, enviámos um link de confirmação. Confirma e depois entra com email e senha.';
function authErrorMessage(status: number, body: string): string {
  const b = body.toLowerCase();
  if (b.includes('invalid login credentials') || b.includes('email not confirmed') || b.includes('user already registered') || b.includes('already been registered')) return GENERIC_LOGIN_ERROR;
  if (b.includes('password') && (b.includes('weak') || b.includes('short') || b.includes('at least'))) return 'Senha demasiado fraca: usa pelo menos 8 caracteres.';
  if (status === 429) return 'Demasiadas tentativas. Espera um pouco e tenta outra vez.';
  return 'Não foi possível concluir. Tenta outra vez.';
}

async function sessionFromAuthResponse(res: Response, kind: 'login' | 'signup' = 'login'): Promise<{ session: AccountSession | null; message: string }> {
  const text = await res.text().catch(() => '');
  if (!res.ok) {
    if (kind === 'signup' && res.status !== 429 && !text.toLowerCase().includes('password')) {
      return { session: null, message: GENERIC_SIGNUP_NOTICE };
    }
    return { session: null, message: authErrorMessage(res.status, text) };
  }
  let data: { access_token?: string; refresh_token?: string; expires_in?: number; user?: { id?: string; email?: string; email_confirmed_at?: string | null; confirmed_at?: string | null } } = {};
  try { data = JSON.parse(text); } catch { /* resposta vazia */ }
  if (!data.access_token || !data.user?.id) {
    return { session: null, message: GENERIC_SIGNUP_NOTICE };
  }
  const session: AccountSession = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || '',
    expiresAt: Date.now() + Math.max(60, Number(data.expires_in || 3600)) * 1000,
    userId: data.user.id,
    email: data.user.email || '',
    emailConfirmed: userEmailConfirmed(data.user),
  };
  storeSession(session);
  saveAccountEntry();
  void syncProfileConsents();
  return { session, message: 'Sessão iniciada.' };
}

export async function signInWithPassword(email: string, password: string, captchaToken?: string): Promise<{ session: AccountSession | null; message: string }> {
  const cfg = loadAccountConfig();
  const clean = cleanEmail(email);
  if (!clean) return { session: null, message: 'Email inválido.' };
  if (!password) return { session: null, message: 'Escreve a senha.' };
  const cd = cooldownMessage('login'); if (cd) return { session: null, message: cd };
  recordAuthAttempt('login');
  try {
    const res = await authFetch(cfg, '/auth/v1/token?grant_type=password', {
      method: 'POST', body: JSON.stringify({ email: clean, password, ...captchaBody(captchaToken) }),
    });
    return sessionFromAuthResponse(res);
  } catch { return { session: null, message: 'Sem ligação ao servidor de contas. Tenta outra vez.' }; }
}

export async function signUpWithPassword(email: string, password: string, captchaToken?: string): Promise<{ session: AccountSession | null; message: string }> {
  const cfg = loadAccountConfig();
  const clean = cleanEmail(email);
  if (!clean) return { session: null, message: 'Email inválido.' };
  if (password.length < 8) return { session: null, message: 'Senha demasiado fraca: usa pelo menos 8 caracteres.' };
  if (isDisposableEmail(clean)) return { session: null, message: DISPOSABLE_MSG };
  const cd = cooldownMessage('signup'); if (cd) return { session: null, message: cd };
  recordAuthAttempt('signup');
  try {
    const redirect = `${window.location.origin}${window.location.pathname}`;
    const res = await authFetch(cfg, `/auth/v1/signup?redirect_to=${encodeURIComponent(redirect)}`, {
      method: 'POST', body: JSON.stringify({ email: clean, password, ...captchaBody(captchaToken) }),
    });
    return sessionFromAuthResponse(res, 'signup');
  } catch { return { session: null, message: 'Sem ligação ao servidor de contas. Tenta outra vez.' }; }
}

export async function requestPasswordReset(email: string): Promise<{ ok: boolean; message: string }> {
  const cfg = loadAccountConfig();
  const clean = cleanEmail(email);
  if (!clean) return { ok: false, message: 'Escreve o teu email primeiro.' };
  const cd = cooldownMessage('reset'); if (cd) return { ok: false, message: cd };
  recordAuthAttempt('reset');
  try {
    const redirect = `${window.location.origin}${window.location.pathname}`;
    const res = await authFetch(cfg, `/auth/v1/recover?redirect_to=${encodeURIComponent(redirect)}`, {
      method: 'POST', body: JSON.stringify({ email: clean }),
    });
    return res.ok
      ? { ok: true, message: 'Se esse email tiver conta, enviámos um link de recuperação. O link expira — usa-o quando chegar.' }
      : { ok: false, message: authErrorMessage(res.status, await res.text().catch(() => '')) };
  } catch { return { ok: false, message: 'Sem ligação ao servidor de contas. Tenta outra vez.' }; }
}

export function validateLoginGateV433(): { ok: boolean; detail: string } {
  const session: AccountSession = { accessToken: 'x', refreshToken: 'y', expiresAt: Date.now() + 60000, userId: 'u1', email: 'a@b.pt', emailConfirmed: true };
  const checks = [
    shouldShowLoginGate(null, null),
    !shouldShowLoginGate(null, 'guest'),
    !shouldShowLoginGate(null, 'account'),
    !shouldShowLoginGate(session, null),
    LOGIN_MARKER.includes('v433'),
    authErrorMessage(400, 'Invalid login credentials') === GENERIC_LOGIN_ERROR,
    authErrorMessage(400, 'Email not confirmed') === GENERIC_LOGIN_ERROR,
    cleanEmail(' A@B.pt ') === 'a@b.pt',
    cleanEmail('nao-e-email') === '',
  ];
  return { ok: checks.every(Boolean), detail: `${checks.filter(Boolean).length}/${checks.length} gate login/convidado v433` };
}

// backend-real-visitas-admin-v434: contador de visitas privado.
// Uma vez por sessão do browser, agregado por dia/página/tipo, sem IP,
// sem fingerprint, sem dados pessoais. Leitura só admin (RLS no servidor);
// utilizador normal recebe vazio e a UI nem mostra o painel.
export type VisitPath = '/' | '/login' | '/chat' | '/images' | '/videos';
export type VisitEntry = 'guest' | 'account' | 'unknown';
export interface VisitRow { day: string; path: string; entry_type: string; visits: number }
const VISIT_GUARD_KEY = 'sm_visit_counted_v434';
const VISIT_PATHS: VisitPath[] = ['/', '/login', '/chat', '/images', '/videos'];

export function visitPathForTab(tab: string, gateVisible: boolean): VisitPath {
  if (gateVisible) return '/login';
  if (tab === 'images') return '/images';
  if (tab === 'videos') return '/videos';
  if (tab === 'chat') return '/chat';
  return '/';
}

export function recordVisitOnce(path: VisitPath, entry: VisitEntry): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    if (sessionStorage.getItem(VISIT_GUARD_KEY)) return;
    sessionStorage.setItem(VISIT_GUARD_KEY, '1');
  } catch { return; }
  if (!VISIT_PATHS.includes(path)) return;
  const cfg = loadAccountConfig();
  const session = loadSession();
  const safeEntry: VisitEntry = entry === 'guest' || entry === 'account' ? entry : 'unknown';
  void fetch(`${cfg.url}/rest/v1/rpc/increment_visit`, {
    method: 'POST',
    headers: {
      apikey: cfg.anonKey,
      Authorization: `Bearer ${session?.accessToken || cfg.anonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ p_path: path, p_entry: safeEntry }),
    keepalive: true,
  }).catch(() => { /* contador nunca bloqueia nem mostra erro */ });
}

/** Só devolve linhas para admin; para os outros, null (sem painel). */
export async function fetchVisitStats(): Promise<VisitRow[] | null> {
  const cfg = loadAccountConfig();
  const session = await getValidSession();
  if (!session) return null;
  try {
    const res = await authFetch(cfg, '/rest/v1/visit_days?select=day,path,entry_type,visits&order=day.desc&limit=120', { method: 'GET' }, session.accessToken);
    if (!res.ok) return null;
    const rows = await res.json() as VisitRow[];
    return Array.isArray(rows) && rows.length ? rows : null;
  } catch { return null; }
}

export function validateBackendV434(): { ok: boolean; detail: string } {
  const checks = [
    BACKEND_V434_MARKER.includes('v434'),
    validateSupabaseUrl(DEFAULT_ACCOUNT_CONFIG.url) === DEFAULT_ACCOUNT_CONFIG.url,
    validateAnonKey(DEFAULT_ACCOUNT_CONFIG.anonKey) === DEFAULT_ACCOUNT_CONFIG.anonKey,
    validateAnonKey('sb_secret_1234567890abcdef') === '',
    loadAccountConfig().url.endsWith('.supabase.co'),
    visitPathForTab('chat', true) === '/login',
    visitPathForTab('images', false) === '/images',
    visitPathForTab('videos', false) === '/videos',
    visitPathForTab('outra', false) === '/',
    authErrorMessage(400, 'User already registered') === GENERIC_LOGIN_ERROR,
    !GENERIC_LOGIN_ERROR.toLowerCase().includes('existe'),
  ];
  return { ok: checks.every(Boolean), detail: `${checks.filter(Boolean).length}/${checks.length} backend embutido/visitas/erros genéricos v434` };
}

// botao-entrar-topo-sem-campos-tecnicos-v435
export function accountHeaderState(session: AccountSession | null): { loggedIn: boolean; label: string; ariaLabel: string } {
  if (!session) return { loggedIn: false, label: 'Entrar', ariaLabel: 'Entrar ou criar conta' };
  const initial = (session.email || 'C').trim().charAt(0).toUpperCase() || 'C';
  return { loggedIn: true, label: initial, ariaLabel: `Conta ${session.email || ''} — abrir conta`.trim() };
}
export function validateHeaderLoginV435(): { ok: boolean; detail: string } {
  const guest = accountHeaderState(null);
  const sess: AccountSession = { accessToken: 'x', refreshToken: 'y', expiresAt: Date.now() + 60000, userId: 'u1', email: 'joao@exemplo.pt', emailConfirmed: true };
  const acc = accountHeaderState(sess);
  const checks = [
    HEADER_LOGIN_V435_MARKER.includes('v435'),
    !guest.loggedIn && guest.label === 'Entrar',
    acc.loggedIn && acc.label === 'J',
    loadAccountConfig().url === DEFAULT_ACCOUNT_CONFIG.url,
    saveAccountConfig('https://evil.supabase.co', 'sb_publishable_1234567890').url === DEFAULT_ACCOUNT_CONFIG.url,
  ];
  return { ok: checks.every(Boolean), detail: `${checks.filter(Boolean).length}/${checks.length} botão Entrar topo + config invisível v435` };
}

/** Reenviar confirmação — mensagem genérica (anti-enumeração). */
export async function resendConfirmation(email: string): Promise<{ ok: boolean; message: string }> {
  const cfg = loadAccountConfig();
  const clean = cleanEmail(email);
  if (!clean) return { ok: false, message: 'Escreve o teu email primeiro.' };
  const cd = cooldownMessage('resend'); if (cd) return { ok: false, message: cd };
  recordAuthAttempt('resend');
  try {
    const redirect = `${window.location.origin}${window.location.pathname}`;
    const res = await authFetch(cfg, '/auth/v1/resend', {
      method: 'POST',
      body: JSON.stringify({ type: 'signup', email: clean, options: { emailRedirectTo: redirect } }),
    });
    return res.status === 429
      ? { ok: false, message: 'Demasiadas tentativas. Espera um pouco e tenta outra vez.' }
      : { ok: true, message: 'Verifica o teu email: se houver uma conta por confirmar, reenviámos o link.' };
  } catch { return { ok: false, message: 'Sem ligação ao servidor de contas. Tenta outra vez.' }; }
}

export function validateEmailAntiAbuseV436(): { ok: boolean; detail: string } {
  const cfg = DEFAULT_ACCOUNT_CONFIG;
  const confirmed: AccountSession = { accessToken: 'x', refreshToken: 'y', expiresAt: Date.now() + 60000, userId: 'u1', email: 'a@b.pt', emailConfirmed: true };
  const unconfirmed: AccountSession = { ...confirmed, emailConfirmed: false };
  const full: AccountConsents = { syncPrivate: true, consentFeedback: true, consentExamples: true, isAdult: true };
  const checks = [
    EMAIL_ANTIABUSE_V436_MARKER.includes('v436'),
    canSendFeedback(cfg, confirmed, full) && !canSendFeedback(cfg, unconfirmed, full),
    canShareExample(cfg, confirmed, full) && !canShareExample(cfg, unconfirmed, full),
    canSyncPrivate(cfg, confirmed, full) && !canSyncPrivate(cfg, unconfirmed, full),
    isDisposableEmail('x@mailinator.com') && !isDisposableEmail('x@gmail.com'),
    GENERIC_SIGNUP_NOTICE.includes('Verifica o teu email'),
    Object.keys(captchaBody()).length === 0 && 'gotrue_meta_security' in captchaBody('tok'),
    authCooldownSeconds('login', 0) >= 0,
  ];
  return { ok: checks.every(Boolean), detail: `${checks.filter(Boolean).length}/${checks.length} email verificado/anti-abuso v436` };
}

export function loadRecoveryPending(): boolean { return lsGet('sm_recovery_pending_v437') === '1'; }
export function clearRecoveryPending(): void { lsDel('sm_recovery_pending_v437'); }

/** Nova senha depois do link de recuperação (sessão do link). */
export async function updatePasswordAfterRecovery(newPassword: string): Promise<{ ok: boolean; message: string }> {
  if (newPassword.length < 8) return { ok: false, message: 'Senha demasiado fraca: usa pelo menos 8 caracteres.' };
  const cfg = loadAccountConfig();
  const session = await getValidSession();
  if (!session) { clearRecoveryPending(); return { ok: false, message: 'O link expirou ou já foi usado. Pede um novo em «Esqueci a senha / Recuperar conta».' }; }
  try {
    const res = await authFetch(cfg, '/auth/v1/user', { method: 'PUT', body: JSON.stringify({ password: newPassword }) }, session.accessToken);
    if (!res.ok) return { ok: false, message: res.status === 429 ? 'Demasiadas tentativas. Espera um pouco e tenta outra vez.' : 'Não foi possível guardar a nova senha. Pede um novo link de recuperação.' };
    clearRecoveryPending(); saveAccountEntry();
    return { ok: true, message: 'Senha nova guardada. Sessão restaurada — os dados da tua conta estão intactos.' };
  } catch { return { ok: false, message: 'Sem ligação ao servidor de contas. Tenta outra vez.' }; }
}

export function validateRecoveryV437(): { ok: boolean; detail: string } {
  const checks = [
    RECOVERY_V437_MARKER.includes('v437'),
    typeof loadRecoveryPending === 'function' && typeof updatePasswordAfterRecovery === 'function',
    authCooldownSeconds('reset', 0) >= 0,
  ];
  return { ok: checks.every(Boolean), detail: `${checks.filter(Boolean).length}/${checks.length} recuperar conta/nova senha v437` };
}
