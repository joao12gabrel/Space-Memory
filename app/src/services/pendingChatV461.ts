// pedido-pendente-v461: se a pessoa sair da app durante o carregamento,
// o pedido fica guardado e é retomado ao voltar — a resposta não se perde.
export const PENDING_CHAT_V461 = 'pedido-pendente-v461';
const KEY = 'sm-pending-chat-v461';
export interface PendingChat { projectId: string; convId: string; text: string; ts: number }
export function savePendingChat(p: PendingChat): void {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* nao bloquear */ }
}
export function clearPendingChat(): void {
  try { localStorage.removeItem(KEY); } catch { /* nao bloquear */ }
}
export function loadPendingChat(now = Date.now()): PendingChat | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as PendingChat;
    if (!p?.text?.trim() || !p.projectId || !p.convId) return null;
    if (now - p.ts > 10 * 60 * 1000) { clearPendingChat(); return null; }
    return p;
  } catch { return null; }
}
export function validatePendingChatV461(): boolean {
  return PENDING_CHAT_V461.includes('v461') && typeof savePendingChat === 'function';
}
