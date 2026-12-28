// v363 pedido de vídeo no chat principal (Joao 2026-12-16 23:40 WET):
// o chat reconhece texto→vídeo e imagem→vídeo, cria o rascunho na aba
// Vídeos e responde honestamente: ainda não gerado, próximo passo
// Kaggle/Colab. Nunca finge geração instantânea no telemóvel.
import {
  clampSeconds, loadVideoRequests, saveVideoRequests, validateVideoMode,
  videoModel, type VideoMode, type VideoModelId, type VideoRequest,
} from './videoStudio';

export const chatVideoVersion = 'chat-video-rascunho-v363';

export interface ChatVideoDraft {
  mode: VideoMode; modelId: VideoModelId; prompt: string;
  seconds: number; resolution: string;
}

const VIDEO_WORD = /\bv[ií]deos?\b|\bclipes?\b/i;
const ASK = /\b(cria|criar|faz|fazer|gera|gerar|produz|produzir|quero|queria|preciso|monta|montar|anima|animar|transforma|transformar|converte|converter)\b/i;

/** Reconhece pedido de vídeo sem roubar perguntas informativas nem
 *  conversa sobre vídeos existentes ("viste o vídeo?", "o que é vídeo?"). */
export function parseChatVideoRequest(
  text: string,
  opts: { hasImageAttachment?: boolean } = {},
): ChatVideoDraft | null {
  const t = text.trim();
  if (!t || t.length < 8) return null;
  if (/^(o que|como|porqu[eê]|quando|onde|qual|quais)\b/i.test(t)) return null;
  if (/^(feedback|\/feedback)\b/i.test(t)) return null;
  const imageToVideo = /image[- ]to[- ]video|imagem\s*(para|->|→)\s*v[ií]deo|anima(r)?\s+(esta|essa|a|minha)\s+(imagem|foto)|transforma(r)?\s+(esta|essa|a|minha)\s+(imagem|foto).*v[ií]deo/i.test(t);
  const textToVideo = /text[- ]to[- ]video|texto\s*(para|->|→)\s*v[ií]deo/i.test(t);
  if (!imageToVideo && !textToVideo && !(VIDEO_WORD.test(t) && ASK.test(t))) return null;
  // "faz um jogo com vídeo" continua a ser jogo, não pedido de vídeo.
  if (/\bjogo\b/i.test(t) && !imageToVideo && !textToVideo) return null;

  const mode: VideoMode = imageToVideo || (opts.hasImageAttachment && /anima|mexe|movimento|v[ií]deo/i.test(t))
    ? 'imagem' : 'texto';
  let modelId: VideoModelId = /cog\s*video|cogvideox/i.test(t) ? 'cogvideox-2b'
    : /\bltx\b/i.test(t) ? 'ltx-video'
    : 'ecto-wan';
  // CogVideoX-2B é só texto→vídeo; imagem→vídeo cai para Ecto/Wan.
  if (mode === 'imagem' && modelId === 'cogvideox-2b') modelId = 'ecto-wan';
  const secsMatch = t.match(/(\d{1,2})\s*(?:s\b|segundos?\b)/i);
  const seconds = clampSeconds(modelId, secsMatch ? Number(secsMatch[1]) : videoModel(modelId).maxSeconds);
  const resolution = /\b720\s*p\b/i.test(t) ? '720p' : /\b480\s*p\b/i.test(t) ? '480p' : '720p';

  let prompt = t
    .replace(/^(por favor[, ]*)?(cria|criar|faz|fazer|gera|gerar|produz|produzir|monta|montar|quero|queria|preciso de)\s+/i, '')
    .replace(/^(um|uma|o|a)\s+(v[ií]deo|clipe)\s+(de|com|do|da|sobre|onde|em que)?\s*/i, '')
    .replace(/\b(image[- ]to[- ]video|text[- ]to[- ]video|imagem\s*(para|->|→)\s*v[ií]deo|texto\s*(para|->|→)\s*v[ií]deo)\b[:,-]?\s*/gi, '')
    .replace(/\b(com|usando|no modelo|modelo)\s+(ecto\s*\/?\s*wan|wan|cog\s*video\s*x?\s*-?\s*2b?|ltx(?:-video)?)\b/gi, '')
    .replace(/\b\d{1,2}\s*(?:s\b|segundos?\b)/gi, '')
    .replace(/\b(720|480)\s*p\b/gi, '')
    .replace(/\s{2,}/g, ' ').replace(/^[\s:,-]+|[\s,]+$/g, '').trim();
  if (mode === 'imagem' && (!prompt || /^(esta|essa|a|minha)\s+(imagem|foto)$/i.test(prompt))) {
    prompt = 'animar esta imagem com movimento natural e coerente';
  }
  if (!prompt) return null;
  return { mode, modelId, prompt: prompt.slice(0, 500), seconds, resolution };
}

/** Cria o rascunho na fila da aba Vídeos (Rascunhos). Devolve o pedido
 *  guardado ou a razão honesta de não guardar (ex.: imagem sem foto). */
export function createChatVideoDraft(
  draft: ChatVideoDraft,
  reference?: { name?: string; thumb?: string; characterRefs?: VideoRequest['characterRefs'] },
): { request?: VideoRequest; error?: string } {
  const modeError = validateVideoMode(draft.mode, draft.modelId, !!reference?.thumb || !!reference?.name);
  if (modeError) return { error: modeError };
  const request: VideoRequest = {
    id: `vid_chat_${Date.now()}`,
    modelId: draft.modelId, mode: draft.mode, prompt: draft.prompt,
    seconds: clampSeconds(draft.modelId, draft.seconds), resolution: draft.resolution,
    referenceName: reference?.name,
    referenceThumb: reference?.thumb,
    characterRefs: reference?.characterRefs, // biblioteca-personagens-fotos-v475
    status: 'fila', createdAt: Date.now(),
    note: 'Pedido criado no chat principal',
  };
  if (!saveVideoRequests([request, ...loadVideoRequests()])) {
    return { error: 'Sem espaço no telemóvel para guardar o rascunho — apaga clipes antigos na Biblioteca.' };
  }
  return { request };
}

/** Miniatura leve (máx. 160px) da foto anexada no chat, para a fila. */
export function makeChatReferenceThumb(url?: string): Promise<string | undefined> {
  if (!url) return Promise.resolve(undefined);
  if (!url.startsWith('data:')) return Promise.resolve(url);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, 160 / Math.max(img.naturalWidth, img.naturalHeight, 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const thumb = canvas.toDataURL('image/jpeg', 0.7);
        resolve(thumb.length < 90000 ? thumb : undefined);
      } catch { resolve(undefined); }
    };
    img.onerror = () => resolve(undefined);
    img.src = url;
  });
}

export function chatVideoReply(request: VideoRequest): string {
  const m = videoModel(request.modelId);
  const modeLabel = request.mode === 'imagem' ? '🖼️ Imagem → Vídeo' : '✍️ Texto → Vídeo';
  return [
    `🎬 **Rascunho de vídeo criado** na aba Vídeos → Rascunhos.`,
    `${modeLabel} · ${m.name} · ${request.seconds}s · ${request.resolution}${request.referenceName ? ` · ref: ${request.referenceName}` : ''}`,
    `Prompt: “${request.prompt}”`,
    `⏳ **Ainda não gerado** — não há geração instantânea no telemóvel. Próximo passo: abre **Vídeos → Rascunhos**, descarrega o notebook pronto e corre-o no Kaggle/Colab com a GPU grátis ligada; depois traz o \`clipe.mp4\` para a Biblioteca e valida Fixe/Não fixe.`,
  ].join('\n');
}

export function validateChatVideoRequest(): boolean {
  const txt = parseChatVideoRequest('faz um vídeo de um cão a andar na rua e um gato a dançar, 6 segundos no CogVideoX');
  const img = parseChatVideoRequest('anima esta imagem, ela a sorrir e a acenar', { hasImageAttachment: true });
  const imgNoPhoto = parseChatVideoRequest('image to video: o mar a mexer');
  const info = parseChatVideoRequest('o que é um vídeo?');
  const game = parseChatVideoRequest('faz um jogo de futebol com vídeo');
  const reply = chatVideoReply({
    id: 'x', modelId: 'ecto-wan', mode: 'texto', prompt: 'cão na neve',
    seconds: 5, resolution: '720p', status: 'fila', createdAt: 0,
  });
  return txt?.mode === 'texto' && txt.modelId === 'cogvideox-2b' && txt.seconds === 6
    && txt.prompt.includes('cão a andar na rua') && !/cogvideox/i.test(txt.prompt)
    && img?.mode === 'imagem' && img.modelId === 'ecto-wan'
    && imgNoPhoto?.mode === 'imagem'
    && createChatVideoDraft(imgNoPhoto!).error !== undefined
    && info === null && game === null
    && reply.includes('Ainda não gerado') && reply.includes('Kaggle/Colab')
    && reply.includes('Rascunhos') && !/já (está|foi) gerado/i.test(reply);
}
