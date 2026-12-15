// memoria-semantica-recast-mapa-projeto-partilha-v238: partilhar o jogo
// por LINK offline (sem servidor): o jogo viaja comprimido no #hash do
// URL — amigos abrem e jogam sozinhos. Segredos e imagens pesadas são
// removidos; se o link ficar demasiado longo, fallback honesto para o
// HTML/PWA descarregável. Jogar JUNTOS online precisa de servidor
// realtime (ex.: Colyseus no Render) — isto não finge multiplayer.
export const shareGameVersion = 'memoria-semantica-recast-mapa-projeto-partilha-v238';
import { semanticContainsSecret } from './semanticMemory';

export const SHARE_HASH_PREFIX = '#jogo=';
export const SHARE_MAX_URL = 12000;
export interface SharedGamePayload {
  v: 238; name: string; scene: unknown; world?: unknown; rules?: unknown;
  music?: unknown; missions?: unknown; sharedAt: number;
}
const SECRET_KEY_RE = /(key|token|secret|password|senha|credential|auth)/i;
export function sanitizeForShare(value: unknown, depth = 0): unknown {
  if (depth > 8) return undefined;
  if (typeof value === 'string') {
    if (semanticContainsSecret(value)) return undefined;
    if (value.startsWith('data:image') && value.length > 4000) return undefined; // imagem pesada fora do link
    if (value.startsWith('data:') && value.length > 4000) return undefined;
    return value.slice(0, 20000);
  }
  if (typeof value === 'number' || typeof value === 'boolean' || value === null) return value;
  if (Array.isArray(value)) return value.slice(0, 400).map((v) => sanitizeForShare(v, depth + 1)).filter((v) => v !== undefined);
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SECRET_KEY_RE.test(k)) continue;
      const clean = sanitizeForShare(v, depth + 1);
      if (clean !== undefined) out[k] = clean;
    }
    return out;
  }
  return undefined;
}
function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function base64UrlToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
async function gzip(bytes: Uint8Array): Promise<Uint8Array | null> {
  try {
    const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch { return null; }
}
async function gunzip(bytes: Uint8Array): Promise<Uint8Array | null> {
  try {
    // v239 anti zip-bomb: le por bocados e para acima de 2 MB descomprimidos.
    const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'));
    const reader = stream.getReader(); const chunks: Uint8Array[] = []; let total = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; total += value.length; if (total > 2_000_000) { await reader.cancel(); return null; } chunks.push(value); }
    const out = new Uint8Array(total); let offset = 0; for (const chunk of chunks) { out.set(chunk, offset); offset += chunk.length; }
    return out;
  } catch { return null; }
}
export interface ShareLinkResult { ok: boolean; url: string; length: number; reason?: string }
/** Cria o link offline. ok=false => usar HTML/PWA descarregável. */
export async function encodeSharedGameLink(payload: Omit<SharedGamePayload, 'v' | 'sharedAt'>, baseUrl: string): Promise<ShareLinkResult> {
  const clean: SharedGamePayload = {
    v: 238, name: String(payload.name || 'Jogo Space Memory').slice(0, 80),
    scene: sanitizeForShare(payload.scene), world: sanitizeForShare(payload.world),
    rules: sanitizeForShare(payload.rules), music: sanitizeForShare(payload.music),
    missions: sanitizeForShare(payload.missions), sharedAt: Date.now(),
  };
  const json = new TextEncoder().encode(JSON.stringify(clean));
  const compressed = await gzip(json);
  const encoded = (compressed ? 'g.' : 'j.') + bytesToBase64Url(compressed || json);
  const base = baseUrl.split('#')[0];
  const url = `${base}${SHARE_HASH_PREFIX}${encoded}`;
  if (url.length > SHARE_MAX_URL) {
    return { ok: false, url: '', length: url.length, reason: `Link demasiado longo (${url.length} caracteres, imagens/objetos pesados). Usa “Exportar HTML/PWA” e envia o ficheiro — também joga offline, sem servidor.` };
  }
  return { ok: true, url, length: url.length };
}
export async function decodeSharedGameHash(hash: string): Promise<SharedGamePayload | null> {
  try {
    if (!hash.startsWith(SHARE_HASH_PREFIX)) return null;
    const encoded = hash.slice(SHARE_HASH_PREFIX.length);
    if (encoded.length > 20000) return null; // v239 link abusivo fora
    const [kind, body] = [encoded.slice(0, 2), encoded.slice(2)];
    if (!body || (kind !== 'g.' && kind !== 'j.')) return null;
    const bytes = base64UrlToBytes(body);
    const jsonBytes = kind === 'g.' ? await gunzip(bytes) : bytes;
    if (!jsonBytes) return null;
    const parsed = JSON.parse(new TextDecoder().decode(jsonBytes));
    if (!parsed || parsed.v !== 238 || !parsed.scene || typeof parsed.scene !== 'object' || Array.isArray(parsed.scene)) return null;
    // v239: nunca confiar no payload recebido; volta a sanitizar tudo.
    return { v: 238, name: String(parsed.name || 'Jogo partilhado').slice(0, 80), scene: sanitizeForShare(parsed.scene), world: sanitizeForShare(parsed.world), rules: sanitizeForShare(parsed.rules), music: sanitizeForShare(parsed.music), missions: sanitizeForShare(parsed.missions), sharedAt: Number.isFinite(parsed.sharedAt) ? parsed.sharedAt : Date.now() };
  } catch { return null; }
}
export function isShareGameRequest(text: string): boolean {
  return /\b(partilha|partilhar|share|envia|enviar|manda|mandar)\b/i.test(text || '')
    && /\b(jogo|link|amigos?)\b/i.test(text || '');
}
export const SHARE_OFFLINE_EXPLANATION = '🔗 **Partilhar offline (sem servidor):** o link leva o jogo dentro dele — os teus amigos abrem e jogam sozinhos, mesmo sem conta. Segredos e imagens pesadas ficam fora; se o jogo for grande demais para um link, exporta HTML/PWA e envia o ficheiro.\n🌐 **Jogar juntos online** (mesmos jogadores/chat sincronizados) precisa de um servidor realtime, por exemplo Colyseus no Render — o GitHub Pages sozinho não chega e eu não finjo multiplayer.';
export async function validateShareGame(): Promise<{ ok: boolean; detail: string }> {
  const made = await encodeSharedGameLink({
    name: 'Teste', scene: { objects: [{ id: 'a', kind: 'house', apiKey: 'sk-1234567890abcdef' }] },
    world: { environment: 'forest' }, rules: { hud: true },
  }, 'https://exemplo.test/Space-Memory/?v=238');
  if (!made.ok) return { ok: false, detail: made.reason || 'sem link' };
  const back = await decodeSharedGameHash(new URL(made.url).hash);
  const leaked = JSON.stringify(back || {}).includes('sk-1234');
  return { ok: !!back && back.name === 'Teste' && !leaked, detail: `len=${made.length} roundtrip=${!!back} leak=${leaked}` };
}
export const SHARE_GAME_KNOWLEDGE = 'PARTILHA OFFLINE v238 (memoria-semantica-recast-mapa-projeto-partilha-v238): botao/chat «partilha o jogo» cria link #jogo= com o jogo comprimido e sanitizado (sem segredos/imagens pesadas); amigos abrem e jogam sozinhos sem servidor; link longo demais => HTML/PWA; juntos online precisa servidor realtime tipo Colyseus/Render.';
