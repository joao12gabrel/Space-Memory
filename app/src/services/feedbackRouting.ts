// feedback-routing-v284: "feedback: ..." e /feedback ... sao SEMPRE
// feedback local (licao), nunca codigo/sandbox/Build Game Chat/criacao.
import { normText } from './chatGalleryTasks';
export const feedbackRoutingVersion = 'feedback-routing-v284';
export interface FeedbackCommand { vote: 'up'|'mid'|'down'; label: 'Fixe'|'Mais ou menos'|'Não fixe'; note: string }
export function isFeedbackText(raw: string): boolean {
  return /^\s*\/?feedback\b/i.test(String(raw || ''));
}
export function parseFeedbackCommand(raw: string): FeedbackCommand | null {
  const text = String(raw || '').trim();
  const m = /^\/?feedback\b\s*[:\-]?\s*(.*)$/is.exec(text);
  if (!m) return null;
  let rest = (m[1] || '').trim();
  const t = normText(rest);
  let vote: FeedbackCommand['vote'] = 'mid';
  // Voto explicito no inicio manda; sem voto, nota de problemas = meio
  // (nunca positivo), nota claramente boa = fixe.
  const explicit = /^(mais ou menos|nao fixe|falhou|fixe|bom|boa|mau|ma)\b\s*[:\-]?\s*/.exec(t);
  if (explicit) {
    vote = explicit[1] === 'mais ou menos' ? 'mid' : /fixe|bom|boa/.test(explicit[1]) && !/nao/.test(explicit[1]) ? 'up' : 'down';
    rest = rest.slice(explicit[0].length).trim() || rest;
  } else if (/\b(falhou|nao funciona|bug|erro|morreu|morreste|tapa|tapado|invisivel|preso|errado|mau)\b/.test(t)) vote = 'mid';
  else if (/\b(funcionou|esta bom|esta boa|fixe|gostei|perfeito)\b/.test(t) && !/\b(nao|mas|porem)\b/.test(t)) vote = 'up';
  return { vote, label: vote === 'up' ? 'Fixe' : vote === 'mid' ? 'Mais ou menos' : 'Não fixe', note: rest.slice(0, 600) };
}
export function validateFeedbackRouting(): boolean {
  const a = parseFeedbackCommand('feedback: v283 sem chaves — futebol morreste, Knight enorme, analógico tapado');
  const b = parseFeedbackCommand('/feedback fixe câmara boa');
  const c = parseFeedbackCommand('feedback mais ou menos pesca sem cana');
  const d = parseFeedbackCommand('/feedback não fixe shooter mata no spawn');
  return !!a && a.vote === 'mid' && /futebol/.test(a.note)
    && b?.vote === 'up' && c?.vote === 'mid' && d?.vote === 'down'
    && parseFeedbackCommand('cria um jogo de futebol') === null
    && isFeedbackText('Feedback: teste') && !isFeedbackText('faz feedback no jogo');
}
