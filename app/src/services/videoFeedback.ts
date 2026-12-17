// feedback-video-chat-v429: vídeo anexado -> frames no browser (já
// extraídos ao anexar) + visão configurada + transcrição Whisper quando
// existe. Feedback estruturado, sem fingir ouvir/ver o que não chegou.
export const VIDEO_FEEDBACK_V429 = 'feedback-video-chat-v429';
export function isVideoFeedbackRequest(text: string, hasVideo: boolean): boolean {
  if (!hasVideo) return false;
  const t = text.trim();
  if (!t || t.split(/\s+/).length <= 3) return true;
  return /(feedback|analisa|an[áa]lise|v[êe]\b|ouve|escuta|o que achas|bom ou mau|melhorar|dicas|prompt|avalia|cr[íi]tica|opini[ãa]o)/i.test(t);
}
export function buildVideoFeedbackPrompt(userText: string, meta: { name: string; durationSec?: number; frames: number; transcript?: string }): string {
  return [
    `Analisa o vídeo anexado «${meta.name}»${meta.durationSec ? ` (${Math.round(meta.durationSec)}s)` : ''} a partir dos ${meta.frames} fotograma(s) enviados${meta.transcript ? ' e da transcrição do áudio abaixo' : ' (sem transcrição de áudio disponível — não inventes fala nem som)'}.`,
    userText.trim() ? `Pedido da pessoa: ${userText.trim()}` : 'Pedido da pessoa: feedback ao vídeo.',
    'Responde em português europeu, honesto e concreto, só com base no que vês/ouves:',
    '## O que acontece no vídeo',
    '## ✅ O que está bom',
    '## ⚠️ O que está mau / a melhorar',
    '## 💡 Dicas práticas',
    'Depois EXATAMENTE:',
    'Prompt usado:',
    '<prompt melhorado, pronto a copiar, para gerar/refazer este vídeo>',
    meta.transcript ? `\nTranscrição do áudio (Whisper):\n${meta.transcript.slice(0, 4000)}` : '',
  ].filter(Boolean).join('\n');
}
export function validateVideoFeedbackV429(): boolean {
  const p = buildVideoFeedbackPrompt('dá feedback', { name: 'v.mp4', durationSec: 12, frames: 4, transcript: 'olá' });
  return VIDEO_FEEDBACK_V429.includes('v429')
    && isVideoFeedbackRequest('vê este vídeo e dá feedback', true)
    && isVideoFeedbackRequest('', true)
    && !isVideoFeedbackRequest('cria um vídeo de um gato', false)
    && p.includes('Prompt usado:') && p.includes('Transcrição')
    && buildVideoFeedbackPrompt('', { name: 'v.mp4', frames: 2 }).includes('não inventes fala');
}
