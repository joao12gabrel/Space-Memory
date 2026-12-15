// sem-mascara-v166: a funcionalidade de máscara de objeto foi removida a
// pedido do João (selecionava ~98% da imagem e não identificava o objeto).
// Fica só a guarda do Ocultar fundo (ocultar-fundo-seguro-v163), usada pela
// separação fundo/frente em svgStudio. Objetos identificados pela visão e
// nomes das camadas continuam no editor (Objetos / Camadas).

/**
 * Guarda anti-ecrã-transparente: uma separação fundo/frente só é segura se
 * o sujeito ocupar uma parte real mas não quase tudo. Fora disto o editor
 * mantém a imagem original e sugere Remover fundo IA leve, em vez de
 * esconder tudo.
 */
export function isSafeSubjectCoverage(foregroundCoverage: number): boolean {
  return foregroundCoverage >= 0.03 && foregroundCoverage <= 0.97;
}

export const maskObjectVersion = 'sem-mascara-v166';
