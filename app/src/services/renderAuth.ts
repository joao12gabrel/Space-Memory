// xss-csp-cofre-chaves-token-pessoa-v242
import type { AppSettings } from '../types/spaceMemory';
import { maskSecret } from './keyVault';

export function renderHeaders(settings: Pick<AppSettings, 'renderToken'>, extra: Record<string, string> = {}): Record<string, string> {
  const token = settings.renderToken?.trim();
  return { ...extra, ...(token ? { 'X-Space-Token': token } : {}) };
}
export function renderAdminHeaders(settings: Pick<AppSettings, 'renderAdminToken'>): Record<string, string> {
  const token = settings.renderAdminToken?.trim();
  return { 'Content-Type': 'application/json', ...(token ? { 'X-Space-Admin-Token': token } : {}) };
}
export interface RenderPersonToken { id: string; label: string; masked: string; scopes: string[]; expiresAt: string; revoked: boolean; requests: number; }
async function adminCall(settings: AppSettings, path: string, body?: unknown): Promise<any> {
  const base = settings.renderApiUrl.trim().replace(/\/$/, '');
  if (!base) throw new Error('Define primeiro a URL Render.');
  if (!settings.renderAdminToken.trim()) throw new Error('Cola o token admin Render (so neste aparelho).');
  const res = await fetch(`${base}${path}`, {
    method: body === undefined ? 'GET' : 'POST', headers: renderAdminHeaders(settings),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Render HTTP ${res.status}`);
  return data;
}
export async function mintRenderPersonToken(settings: AppSettings, label: string): Promise<{ token: string; masked: string; id: string }> {
  const data = await adminCall(settings, '/tokens', { label: label.trim() || 'Pessoa', scopes: ['chat', 'image', 'search', 'learn', 'video'], days: 90 });
  return { token: String(data.token || ''), masked: String(data.masked || maskSecret(String(data.token || ''))), id: String(data.id || '') };
}
export async function listRenderPersonTokens(settings: AppSettings): Promise<RenderPersonToken[]> {
  const data = await adminCall(settings, '/tokens');
  return Array.isArray(data.tokens) ? data.tokens : [];
}
export async function revokeRenderPersonToken(settings: AppSettings, id: string): Promise<void> {
  await adminCall(settings, '/tokens/revoke', { id });
}
export function validateRenderAuth(): boolean {
  return renderHeaders({ renderToken: 'smp_x' })['X-Space-Token'] === 'smp_x'
    && !('X-Space-Token' in renderHeaders({ renderToken: '' }));
}
