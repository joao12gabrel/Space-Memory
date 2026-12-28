// xss-csp-cofre-chaves-token-pessoa-v242
// Cofre local: segredos cifrados AES-GCM com chave WebCrypto NAO extraivel
// guardada em IndexedDB. localStorage fica sem chaves em texto simples.
// Honesto: protege copia/roubo do armazenamento; XSS na mesma origem ou
// extensao maliciosa com acesso a pagina continua a ser risco (CSP reduz).
import type { AppSettings } from '../types/spaceMemory';

export const SECRET_SETTING_FIELDS = [
  'groqKey','openRouterKey','geminiKey','sambaNovaKey','cohereKey','zroKey',
  'nvidiaKey','metaImageKey','renderToken','renderAdminToken','customEndpointKey',
  'slmApiKey','githubToken','kaggleKey','hfToken','aiHordeKey','pexelsKey',
  'pixabayKey','unsplashKey','poofKey','rawgKey','serpApiKey','giantBombKey','polyPizzaKey','agnesKey',
] as const;
export type SecretSettingField = typeof SECRET_SETTING_FIELDS[number];
export type SecretSettings = Partial<Record<SecretSettingField, string>>;

let cache: SecretSettings = {};
let ready = false;
let unlockPromise: Promise<SecretSettings> | null = null;
let saveQueue: Promise<boolean> = Promise.resolve(true);

export function vaultReady(): boolean { return ready; }
export function cachedSecrets(): SecretSettings { return { ...cache }; }
export function rememberSecrets(settings: Partial<AppSettings>): void {
  for (const field of SECRET_SETTING_FIELDS) {
    const value = settings[field];
    if (typeof value === 'string' && value) cache[field] = value.slice(0, 500);
  }
}
export function mergeSecrets<T extends AppSettings>(settings: T): T {
  const out = { ...settings };
  for (const field of SECRET_SETTING_FIELDS) {
    if (!out[field] && cache[field]) out[field] = cache[field] as T[typeof field];
  }
  return out;
}
export function stripSecrets<T extends AppSettings>(settings: T): T {
  const out = { ...settings };
  for (const field of SECRET_SETTING_FIELDS) out[field] = '' as T[typeof field];
  return out;
}
export function maskSecret(value: string): string {
  const clean = String(value || '').trim();
  if (!clean) return 'sem token';
  return clean.length <= 8 ? '••••' : `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}

const DB_NAME = 'space-memory-key-vault-v242';
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore('vault'); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB indisponivel'));
  });
}
function idbGet<T>(db: IDBDatabase, key: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const req = db.transaction('vault', 'readonly').objectStore('vault').get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}
function idbPut(db: IDBDatabase, key: string, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('vault', 'readwrite');
    tx.objectStore('vault').put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
async function vaultKey(db: IDBDatabase): Promise<CryptoKey> {
  const existing = await idbGet<CryptoKey>(db, 'aes-gcm-key');
  if (existing) return existing;
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  await idbPut(db, 'aes-gcm-key', key);
  return key;
}
const enc = new TextEncoder();
const dec = new TextDecoder();
function b64(bytes: Uint8Array): string {
  let s = ''; bytes.forEach((b) => { s += String.fromCharCode(b); }); return btoa(s);
}
function unb64(value: string): Uint8Array {
  const s = atob(value); return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

export async function unlockKeyVault(): Promise<SecretSettings> {
  if (ready) return cachedSecrets();
  if (unlockPromise) return unlockPromise;
  unlockPromise = (async () => {
    try {
      if (typeof indexedDB === 'undefined' || !crypto?.subtle) { ready = true; return cachedSecrets(); }
      const db = await openDb();
      const key = await vaultKey(db);
      const record = await idbGet<{ iv: string; data: string }>(db, 'secrets');
      if (record?.iv && record?.data) {
        const plain = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: unb64(record.iv) as BufferSource }, key, unb64(record.data) as BufferSource,
        );
        const parsed = JSON.parse(dec.decode(plain)) as SecretSettings;
        for (const field of SECRET_SETTING_FIELDS) {
          if (typeof parsed[field] === 'string' && parsed[field]) cache[field] = parsed[field]!.slice(0, 500);
        }
      }
      db.close();
    } catch { /* cofre indisponivel: app continua, sem inventar chaves */ }
    ready = true;
    return cachedSecrets();
  })();
  return unlockPromise;
}

export function saveSecretsToVault(settings: Partial<AppSettings>): Promise<boolean> {
  const next: SecretSettings = {};
  for (const field of SECRET_SETTING_FIELDS) {
    const value = settings[field];
    if (typeof value === 'string' && value.trim()) next[field] = value.trim().slice(0, 500);
  }
  // Antes de desbloquear, um save com campos vazios nunca apaga o cofre.
  if (!ready && !Object.keys(next).length) return Promise.resolve(true);
  cache = next;
  saveQueue = saveQueue.then(async () => {
    try {
      if (typeof indexedDB === 'undefined' || !crypto?.subtle) return false;
      const db = await openDb();
      const key = await vaultKey(db);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, enc.encode(JSON.stringify(next)));
      await idbPut(db, 'secrets', { iv: b64(iv), data: b64(new Uint8Array(cipher)) });
      db.close();
      ready = true;
      return true;
    } catch { return false; }
  });
  return saveQueue;
}

export function validateKeyVault(): { ok: boolean; detail: string } {
  const sample = { groqKey: 'segredo-teste', renderToken: 'smp_teste', userName: 'Pessoa' } as unknown as AppSettings;
  const stripped = stripSecrets(sample);
  const checks = [
    SECRET_SETTING_FIELDS.includes('renderToken'),
    stripped.groqKey === '' && stripped.renderToken === '',
    maskSecret('smp_abcdefgh1234') === 'smp_••••1234',
    !maskSecret('smp_abcdefgh1234').includes('abcdefgh'),
  ];
  return { ok: checks.every(Boolean), detail: `${checks.filter(Boolean).length}/${checks.length} cofre/mascara` };
}
