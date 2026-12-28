// auditoria-seguranca-boas-vindas-chaves-v239: entrada -> saida.
// Regras de produto: cada pessoa usa as SUAS chaves/quotas; chaves vivem
// so neste aparelho; backups nao levam chaves/endpoints; nenhum servidor
// pessoal e usado por omissao por outra pessoa.
import type { AppSettings } from '../types/spaceMemory';

export const securityAuditVersion = 'auditoria-seguranca-boas-vindas-chaves-v239';
export const WELCOME_KEYS_DONE_KEY = 'sm_welcome_own_keys_v239';

const MAIN_KEY_FIELDS: Array<keyof AppSettings> = [
  'groqKey', 'openRouterKey', 'geminiKey', 'nvidiaKey', 'sambaNovaKey',
  'cohereKey', 'zroKey', 'customEndpointKey', 'slmApiKey',
];

export function hasOwnMainKeys(settings: Partial<AppSettings>): boolean {
  return MAIN_KEY_FIELDS.some((field) => typeof settings[field] === 'string' && String(settings[field]).trim().length > 0)
    || Boolean(settings.customEndpointUrl?.trim())
    || Boolean(settings.slmEnabled && settings.slmEndpointUrl?.trim());
}

/** Boas-vindas so para instalacao nova sem chaves. Quem ja usa a app
 * (chaves guardadas ou conversa existente) nunca e interrompido. */
export function shouldShowWelcomeOwnKeys(
  settings: Partial<AppSettings>,
  done: string | null,
  hasExistingWork: boolean,
): boolean {
  if (done === '1' || hasExistingWork) return false;
  return !hasOwnMainKeys(settings);
}

export function markWelcomeOwnKeysDone(): void {
  try { localStorage.setItem(WELCOME_KEYS_DONE_KEY, '1'); } catch { /* nao bloquear */ }
}

export function welcomeOwnKeysDone(): string | null {
  try { return localStorage.getItem(WELCOME_KEYS_DONE_KEY); } catch { return '1'; }
}

/** URL externa segura para abrir/incorporar: so http(s), sem credenciais
 * embutidas. javascript:, data:, file: e afins ficam fora. */
export function safeExternalUrl(raw: unknown): string {
  if (typeof raw !== 'string' || raw.length > 4000) return '';
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    if (url.username || url.password) return '';
    return url.toString();
  } catch { return ''; }
}

const SECRET_PATTERNS: RegExp[] = [
  /\b(?:gsk_|sk-or-v1-|sk-|AIza|hf_|nvapi-|ghp_|github_pat_|xai-)[A-Za-z0-9_-]{12,}\b/g,
  /\bBearer\s+[A-Za-z0-9._~+/-]{8,}=*/gi,
  /([?&](?:key|api_key|apikey|token|access_token|auth)=)[^&\s"']+/gi,
  /\b(api[_-]?key|apikey|access[_-]?token|token|secret|password|palavra-passe|authorization)(\s*[:=]\s*)[^\s&,;"']+/gi,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
];

/** Ultima linha de defesa para logs/erros/exportacoes de texto. */
export function redactSecrets(text: string): string {
  let out = String(text || '');
  for (const pattern of SECRET_PATTERNS) out = out.replace(pattern, (_m, a, b) => (typeof b === 'string' && b.includes('=') || typeof b === 'string' && b.includes(':')) ? `${a}${b}[chave removida]` : (typeof a === 'string' && a.endsWith('=')) ? `${a}[chave removida]` : '[chave removida]');
  return out;
}

export const SECURITY_KNOWLEDGE = 'SEGURANCA v242 xss-csp-cofre-chaves-token-pessoa-v242: CSP sem eval e scripts externos fechados; chaves cifradas AES-GCM com chave nao extraivel em IndexedDB, localStorage sem segredos; Render com token mascarado por pessoa, hash no servidor, expiracao, escopos, limite proprio e revogacao; atacar um token nao afeta outros. Extensao maliciosa/XSS mesma origem continua risco residual. Nao e lancamento publico. SEGURANCA v239 (auditoria-seguranca-boas-vindas-chaves-v239): cada pessoa traz as suas proprias chaves grátis e usa as suas quotas; chaves ficam so no aparelho dela, fora de backups/GitHub/frontend; nenhum servidor pessoal (Render) vem ligado por omissao para outra pessoa; link de jogo partilhado pede confirmacao e e sanitizado/limitado antes de substituir; iframes/codigo correm em sandbox; API Render com CORS restrito, limites e cabecalhos de seguranca. Nao e lancamento publico nem partilha automatica.';

export function validateSecurityAudit(): { ok: boolean; detail: string } {
  const empty: Partial<AppSettings> = { groqKey: '', openRouterKey: '', geminiKey: '' };
  const own: Partial<AppSettings> = { groqKey: 'chave-da-pessoa' };
  const checks = [
    shouldShowWelcomeOwnKeys(empty, null, false),
    !shouldShowWelcomeOwnKeys(own, null, false),
    !shouldShowWelcomeOwnKeys(empty, '1', false),
    !shouldShowWelcomeOwnKeys(empty, null, true),
    safeExternalUrl('https://example.com/a') === 'https://example.com/a',
    safeExternalUrl('javascript:alert(1)') === '',
    safeExternalUrl('https://user:pass@example.com/') === '',
    !redactSecrets('Bearer abcdefghijklmnop').includes('abcdefghijklmnop'),
  ];
  return { ok: checks.every(Boolean), detail: `${checks.filter(Boolean).length}/${checks.length} verificacoes de seguranca` };
}

// seguranca-csp-cache-export-v431: prova de que um export/backup nao leva
// segredos — nem valores conhecidos nem nomes de campos de chave/token.
export function validateExportNoSecrets(payload: unknown, secretValues: string[] = []): boolean {
  const json = JSON.stringify(payload ?? {});
  if (secretValues.some((v) => v && v.length >= 6 && json.includes(v))) return false;
  return !/"(groqKey|openRouterKey|geminiKey|sambaNovaKey|cohereKey|zroKey|nvidiaKey|metaImageKey|renderToken|renderAdminToken|customEndpointKey|slmApiKey|githubToken|kaggleKey|hfToken|aiHordeKey|pexelsKey|pixabayKey|unsplashKey|poofKey|rawgKey|serpApiKey|agnesKey|giantBombKey|polyPizzaKey|supabaseAnonKey|accountAnonKey|accessToken|refreshToken|accountConfig|accountSession)"\s*:/.test(json);
}
export function validateSecurityV431(): { ok: boolean; detail: string } {
  const fake = { settings: { userName: 'Teste', reasoningMode: 'medium' }, projects: [] };
  const checks = [
    validateExportNoSecrets(fake, ['segredo-falso-123456']),
    !validateExportNoSecrets({ settings: { groqKey: 'x' } }),
    !validateExportNoSecrets({ nota: 'segredo-falso-123456' }, ['segredo-falso-123456']),
  ];
  return { ok: checks.every(Boolean), detail: `${checks.filter(Boolean).length}/${checks.length} export sem segredos v431` };
}
