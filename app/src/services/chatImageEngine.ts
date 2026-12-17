// quatro-modos-imagem-v426: quem faz a imagem — FLUX só (professor,
// Cloudflare, rápido), a nossa só (Kaggle SD/LoRA, aluno, sem gastar
// quota FLUX) ou Ambas (mesmo prompt dos dois lados, comparação).
// A escolha fica guardada neste telemóvel; dizer no prompt «só a nossa»,
// «só o FLUX» ou «as duas» manda mais do que o seletor.
export type ChatImageEngine = 'flux' | 'sdxl' | 'kaggle' | 'ambas';
const KEY = 'sm-chat-image-engine-v417';
const OLD_KEY = 'sm-chat-image-engine-v416';
export function getChatImageEngine(): ChatImageEngine {
  try {
    const v = localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY);
    return v === 'sdxl' || v === 'kaggle' || v === 'ambas' ? v : 'flux';
  } catch { return 'flux'; }
}
export function setChatImageEngine(e: ChatImageEngine): void {
  try { localStorage.setItem(KEY, e); } catch { /* sem storage, vale a sessão */ }
}
export function nextChatImageEngine(e: ChatImageEngine): ChatImageEngine {
  return e === 'flux' ? 'sdxl' : e === 'sdxl' ? 'kaggle' : e === 'kaggle' ? 'ambas' : 'flux';
}
export const CHAT_IMAGE_ENGINE_LABEL: Record<ChatImageEngine, string> = {
  flux: '🎨 FLUX',
  kaggle: '🎨 A nossa',
  sdxl: '🎨 SDXL', ambas: '🎨 Ambas',
};
export function engineFromPrompt(text: string): ChatImageEngine | null {
  const t = ` ${text.toLowerCase()} `;
  if (/\b(as duas|os dois|ambas|ambos|compar\w*|professor e (o )?aluno|flux e (a nossa|kaggle)|kaggle e (o )?flux)\b/.test(t)) return 'ambas';
  if (/\b(sdxl|stable diffusion xl|sd xl)\b/.test(t)) return 'sdxl'; if (/\b(só a nossa|so a nossa|com a nossa|na nossa|nosso modelo|modelo nosso|kaggle|aluno)\b/.test(t)) return 'kaggle';
  if (/\b(só o flux|so o flux|com o flux|no flux|flux|professor|cloudflare)\b/.test(t)) return 'flux';
  return null;
}
export function resolveChatImageEngine(text: string): ChatImageEngine {
  return engineFromPrompt(text) ?? getChatImageEngine();
}
export function validateChatImageEngineV417(): boolean {
  return engineFromPrompt('cria um gato só com a nossa') === 'kaggle'
    && engineFromPrompt('cria um gato no Kaggle') === 'kaggle'
    && engineFromPrompt('cria um gato só com o FLUX') === 'flux'
    && engineFromPrompt('cria um gato com as duas') === 'ambas'
    && engineFromPrompt('compara professor e aluno: um gato') === 'ambas'
    && engineFromPrompt('cria um gato') === null
    && engineFromPrompt('cria um gato com SDXL') === 'sdxl' && nextChatImageEngine('flux') === 'sdxl' && nextChatImageEngine('sdxl') === 'kaggle'
    && nextChatImageEngine('kaggle') === 'ambas'
    && nextChatImageEngine('ambas') === 'flux';
}
export function validateChatImageEngineSdxlV426(): boolean { return validateChatImageEngineV417() && CHAT_IMAGE_ENGINE_LABEL.sdxl.includes('SDXL'); } // chat-motor-imagem-v416 (compatibilidade com checks antigos)
export function validateChatImageEngineV416(): boolean {
  return validateChatImageEngineV417();
}
