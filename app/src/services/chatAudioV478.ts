// chat-audio-v478: musica e voz tambem dentro do chat normal.
// Pedido no chat -> pedido Cinco Blocos (ACE-Step/Kokoro, Kaggle
// gratis, honesto: nao gera no telemovel) -> cartao de audio na
// conversa -> importar/ouvir/descarregar -> «Usar no video» mete na
// Biblioteca de audio do Estudio, selecionavel como musica/narracao
// do clipe. Sem duplicar sistemas: mesma fila cinco-blocos-v478.

export interface ChatAudioRequest {
  kind: 'musica' | 'narracao';
  prompt: string;  // estilo da musica
  texto: string;   // texto da narracao
  segundos: number;
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function parseChatAudioRequest(text: string): ChatAudioRequest | null {
  const t = text.trim();
  const n = norm(t);
  if (!t || /^(o que|como|porque|por que|qual|quais)\b/.test(n)) return null;
  const quoted = t.match(/[«"“]([^»"”]{3,})[»"”]/)?.[1]?.trim();
  const secs = Number(n.match(/(\d{1,3})\s*(?:s|segundos?)\b/)?.[1]) || 30;
  const musica = /\b(cria|faz|gera|compoe|produz)\b[^.]{0,40}\b(musica|cancao|beat|melodia|instrumental)\b/.test(n)
    || /\bmusica\b[^.]{0,30}\b(para|de|sobre)\b/.test(n) && /\b(cria|faz|gera|quero|preciso)\b/.test(n);
  if (musica) {
    const estilo = t.replace(/^.*?\b(música|musica|canção|cancao|beat|melodia|instrumental)\b/i, '').replace(/^[\s:,-]+/, '').trim();
    return { kind: 'musica', prompt: estilo || t, texto: '', segundos: Math.min(120, Math.max(10, secs)) };
  }
  const voz = /\b(narra|narracao|diz em voz|le em voz|voz para|fala este texto|transforma em voz)\b/.test(n);
  if (voz) {
    const depois = t.split(/[:：]/).slice(1).join(':').trim();
    const texto = quoted || depois || t.replace(/^.*?\b(narra|narração|narracao|diz em voz|fala este texto)\b/i, '').trim();
    if (texto.length < 3) return null;
    return { kind: 'narracao', prompt: '', texto, segundos: 0 };
  }
  return null;
}

export interface AudioLibraryItem {
  id: string;
  name: string;
  kind: 'musica' | 'narracao';
  url: string; // data URL guardada neste telemovel
  createdAt: number;
  requestId?: string;
}

const KEY = 'sm_biblioteca_audio_v478';
export function loadAudioLibrary(): AudioLibraryItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => x && x.id && x.url) : [];
  } catch { return []; }
}
export function saveAudioLibrary(list: AudioLibraryItem[]): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 24))); return true; }
  catch { return false; }
}
export function addToAudioLibrary(item: Omit<AudioLibraryItem, 'id' | 'createdAt'>): AudioLibraryItem | null {
  if (!item.url.startsWith('data:audio') && !item.url.startsWith('data:application/octet-stream')) return null;
  if (item.url.length > 8_000_000) return null;
  const full: AudioLibraryItem = { ...item, id: `audio_${Date.now()}`, createdAt: Date.now() };
  const next = [full, ...loadAudioLibrary().filter((x) => x.url !== item.url)];
  if (!saveAudioLibrary(next)) return null;
  try { window.dispatchEvent(new Event('sm-biblioteca-audio-v478')); } catch { /* node */ }
  return full;
}

export function chatAudioReply(req: ChatAudioRequest): string {
  return req.kind === 'musica'
    ? `🎵 Pedido de música guardado: «${req.prompt}» (${req.segundos}s), motor ACE-Step 1.5 (MIT) no Kaggle grátis. Ainda não gerou — descarrega o notebook no cartão abaixo, corre lá, e depois importa o áudio aqui para ouvires e usares no vídeo. Sem direitos de autor de terceiros.`
    : `🎙️ Pedido de narração guardado, motor Kokoro-82M (Apache-2.0) grátis. Ainda não gerou — descarrega o notebook no cartão abaixo, corre lá, e depois importa o áudio aqui para ouvires e usares no vídeo.`;
}

export function validateChatAudioV478(): boolean {
  const m = parseChatAudioRequest('cria uma música pop portuguesa alegre de 30 segundos');
  const v = parseChatAudioRequest('narra este texto: "Olá, bem-vindo ao nosso vídeo"');
  const info = parseChatAudioRequest('o que é uma música?');
  const conversa = parseChatAudioRequest('ontem ouvi uma música fixe');
  return !!m && m.kind === 'musica' && m.segundos === 30
    && !!v && v.kind === 'narracao' && v.texto.includes('bem-vindo')
    && info === null && conversa === null
    && chatAudioReply(m!).includes('ACE-Step')
    && chatAudioReply(v!).includes('Kokoro');
}
