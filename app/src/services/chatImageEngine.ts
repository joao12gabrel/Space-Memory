// chat-motor-imagem-v416: no chat, a pessoa escolhe quem faz a imagem —
// FLUX (professor, Cloudflare, rápido) ou a nossa (Kaggle SD/LoRA, aluno,
// pedido na fila que volta sozinho para a Galeria pelo recetor Render).
// A escolha fica guardada neste telemóvel; dizer no prompt «com a nossa»
// ou «com o FLUX» manda mais do que o seletor.
export type ChatImageEngine = 'flux' | 'kaggle';
const KEY = 'sm-chat-image-engine-v416';
export function getChatImageEngine(): ChatImageEngine {
  try { return localStorage.getItem(KEY) === 'kaggle' ? 'kaggle' : 'flux'; } catch { return 'flux'; }
}
export function setChatImageEngine(e: ChatImageEngine): void {
  try { localStorage.setItem(KEY, e); } catch { /* sem storage, vale a sessão */ }
}
export function engineFromPrompt(text: string): ChatImageEngine | null {
  const t = ` ${text.toLowerCase()} `;
  if (/\b(com a nossa|na nossa|nosso modelo|modelo nosso|kaggle|aluno)\b/.test(t)) return 'kaggle';
  if (/\b(com o flux|no flux|flux|professor|cloudflare)\b/.test(t)) return 'flux';
  return null;
}
export function resolveChatImageEngine(text: string): ChatImageEngine {
  return engineFromPrompt(text) ?? getChatImageEngine();
}
export function validateChatImageEngineV416(): boolean {
  return engineFromPrompt('cria um gato com a nossa') === 'kaggle'
    && engineFromPrompt('cria um gato no Kaggle') === 'kaggle'
    && engineFromPrompt('cria um gato com o FLUX') === 'flux'
    && engineFromPrompt('cria um gato') === null;
}
