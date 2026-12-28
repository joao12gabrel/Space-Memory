// chat-edicao-v478: edicao de video pela IA no chat — «corta os
// primeiros 2 segundos», «poe legendas», «melhora a qualidade»,
// «junta musica» criam o pedido de acabamento correspondente
// (cinco-blocos-v478), resultado volta ao chat e a Biblioteca.
import { cincoTool, loadCincoRequests, saveCincoRequests, type CincoRequest, type CincoToolId } from './cincoBlocosV478';
import { loadVideoClips } from './videoStudio';

export interface ChatEditCommand {
  tool: CincoToolId;
  segundos?: number;
  onde?: 'inicio' | 'fim';
  audioNome?: string;
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function parseChatEditCommand(text: string): ChatEditCommand | null {
  const n = norm(text.trim());
  if (!n || /^(o que|como|porque|qual)\b/.test(n)) return null;
  const corta = n.match(/\bcorta(?:r)?\b[^.]{0,40}?(\d{1,3})\s*(?:s|segundos?)\b/);
  if (corta) return { tool: 'cortar', segundos: Number(corta[1]), onde: /ultim|fim|final/.test(n) ? 'fim' : 'inicio' };
  if (/\b(poe|coloca|adiciona|mete|gera)\b[^.]{0,30}\blegendas?\b/.test(n) || /^legendas?\b/.test(n)) return { tool: 'legendas' };
  if (/\b(melhora|melhorar|upscale|sobe a qualidade|aumenta a qualidade)\b/.test(n) && /\b(qualidade|video|clipe|imagem)\b/.test(n)) return { tool: 'melhorar-qualidade' };
  if (/\b(remove|remover|tira|tirar)\b[^.]{0,20}\bfundo\b/.test(n)) return { tool: 'remover-fundo' };
  const junta = n.match(/\bjunta(?:r)?\b[^.]{0,30}\b(musica|audio|narracao|voz)\b\s*([\w.-]+)?/);
  if (junta) return { tool: junta[1] === 'musica' ? 'musica' : 'voz', audioNome: junta[2] };
  return null;
}

/** Cria o pedido de edicao sobre o clipe mais recente da Biblioteca
 *  (ou o nomeado no texto). Devolve pedido+clipe ou erro honesto. */
export function createChatEditRequest(cmd: ChatEditCommand, text: string):
  { request?: CincoRequest; clipTitle?: string; error?: string } {
  const clips = loadVideoClips();
  if (!clips.length) return { error: 'Ainda não há clipes na Biblioteca para editar — gera ou importa um vídeo primeiro.' };
  const named = clips.find((c) => c.title && norm(text).includes(norm(c.title).slice(0, 24)));
  const clip = named || clips[0];
  const request: CincoRequest = {
    id: `cinco_${Date.now()}`, tool: cmd.tool, status: 'fila', createdAt: Date.now(),
    title: `${cincoTool(cmd.tool).nome}: ${clip.title}`,
    clipId: clip.id, clipTitle: clip.title,
    segundos: cmd.segundos, prompt: cmd.onde, audioNome: cmd.audioNome,
  };
  saveCincoRequests([request, ...loadCincoRequests()]);
  return { request, clipTitle: clip.title };
}

export function chatEditReply(cmd: ChatEditCommand, clipTitle: string): string {
  const t = cincoTool(cmd.tool);
  const detalhe = cmd.tool === 'cortar' ? `cortar ${cmd.segundos}s do ${cmd.onde === 'fim' ? 'fim' : 'início'}`
    : cmd.tool === 'legendas' ? 'legendas palavra a palavra (WhisperX)'
    : cmd.tool === 'melhorar-qualidade' ? 'upscale 2× + cara (Real-ESRGAN/GFPGAN)'
    : cmd.tool === 'remover-fundo' ? 'remover o fundo (U2Net)'
    : `juntar ${cmd.tool === 'musica' ? 'música' : 'áudio'} ao clipe`;
  return `✂️ Pedido de edição guardado: ${detalhe} em «${clipTitle}» (${t.motor}, ${t.licenca}). Ainda não editou — corre o notebook no cartão abaixo (Kaggle grátis, ${t.tempoEstimado}) e importa o resultado aqui: vês, descarregas e fica na Biblioteca ligado ao original.`;
}

export function validateChatEditV478(): boolean {
  const c = parseChatEditCommand('corta os primeiros 2 segundos do vídeo');
  const f = parseChatEditCommand('corta os últimos 3 segundos');
  const l = parseChatEditCommand('põe legendas neste vídeo');
  const q = parseChatEditCommand('melhora a qualidade do clipe');
  const m = parseChatEditCommand('junta música ao vídeo');
  const info = parseChatEditCommand('como corto um vídeo?');
  return c?.tool === 'cortar' && c.segundos === 2 && c.onde === 'inicio'
    && f?.onde === 'fim' && l?.tool === 'legendas'
    && q?.tool === 'melhorar-qualidade' && m?.tool === 'musica' && info === null;
}
