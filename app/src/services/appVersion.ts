// v263: versão central — cabeçalho, banner de atualização e testes leem daqui.
// Antes o número vivia solto no JSX e o telemóvel ficava em cache antiga
// sem aviso (v255/v259/v261 vistos com ?v= novo).
export const APP_VERSION = 288;
export const APP_VERSION_LABEL = `v${APP_VERSION}`;
export async function fetchLatestVersion(): Promise<number | null> {
  try {
    const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json() as { version?: unknown };
    const v = Number(data?.version);
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch { return null; }
}
export function validateAppVersion(): boolean {
  return APP_VERSION >= 263 && APP_VERSION_LABEL === `v${APP_VERSION}`;
}
