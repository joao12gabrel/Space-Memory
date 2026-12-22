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
/** coerencia-saudacao-v462: só retomar se o pedido pendente for MESMO a
 * última mensagem da conversa (sem resposta). Se a pessoa já escreveu
 * outra coisa (ex.: «Esta tudo bem??»), o pedido antigo NÃO é retomado
 * por cima da conversa nova — era assim que código antigo aparecia
 * como resposta a uma saudação. */
export function shouldResumePending(
  messages: { role: string; content: string }[],
  pendingText: string,
): boolean {
  const last = messages[messages.length - 1];
  return !!last && last.role === 'user' && last.content === pendingText;
}

export function validatePendingChatV461(): boolean {
  return PENDING_CHAT_V461.includes('v461') && typeof savePendingChat === 'function';
}
