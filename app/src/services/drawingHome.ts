// v331 desenho manual no sítio certo: vive em Imagens (galeria),
// alcançável da galeria e do chat; nunca geração por código.
export const drawingHomeVersion = 'desenho-manual-casa-v331';
export const DRAWING_HOME = 'images' as const;
export const DRAWING_LABEL = '🎨 Desenhar';
export const DRAWING_TRACE_LABEL = '🎨 Desenhar por cima';
/** Intenção clara de abrir o desenho manual (não gerar imagem). */
export function wantsManualDrawing(text: string): boolean {
  const t = text.trim().toLowerCase();
  return /^(quero|vou|deixa-me|abre|abrir|mostra)\b.*\bdesenhar\b/.test(t)
    || /^desenhar$/.test(t)
    || /\b(estúdio|studio) de desenho\b/.test(t)
    || /\bdesenhar por cima\b/.test(t);
}
export function validateDrawingHome(): boolean {
  return DRAWING_HOME === 'images'
    && wantsManualDrawing('quero desenhar')
    && wantsManualDrawing('abre o estúdio de desenho')
    && wantsManualDrawing('desenhar por cima desta imagem')
    && !wantsManualDrawing('gera uma imagem de um cão')
    && !wantsManualDrawing('faz um jogo de futebol');
}
