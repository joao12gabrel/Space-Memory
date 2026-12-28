// v263: versão central — cabeçalho, banner de atualização e testes leem daqui.
// Antes o número vivia solto no JSX e o telemóvel ficava em cache antiga
// sem aviso (v255/v259/v261 vistos com ?v= novo).
export const APP_VERSION = 479; // desenho-paisagem-v479
// v329 hash de build (segundas opiniões): version.json traz o mesmo hash;
// mesma versão com hash diferente = redeploy novo e o banner avisa na
// mesma — ataca o anunciado≠servido do Pages/cache.
export const APP_BUILD_HASH = 'g479f479c479';
export const APP_VERSION_LABEL = `v${APP_VERSION}`;
export interface LatestVersion { version: number; hash: string }
export async function fetchLatestVersion(): Promise<LatestVersion | null> {
  try {
    const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json() as { version?: unknown; hash?: unknown };
    const v = Number(data?.version);
    return Number.isFinite(v) && v > 0 ? { version: v, hash: String(data?.hash || '') } : null;
  } catch { return null; }
}
/** Há atualização: versão maior OU mesma versão com hash de build novo. */
export function hasUpdate(latest: LatestVersion | null): boolean {
  if (!latest) return false;
  return latest.version > APP_VERSION
    || (latest.version === APP_VERSION && !!latest.hash && latest.hash !== APP_BUILD_HASH);
}
export function validateAppVersion(): boolean {
  return APP_VERSION >= 330 && APP_VERSION_LABEL === `v${APP_VERSION}` && APP_BUILD_HASH.length >= 8 && hasUpdate({ version: APP_VERSION, hash: 'outro-hash' }) && !hasUpdate({ version: APP_VERSION, hash: APP_BUILD_HASH });
}
