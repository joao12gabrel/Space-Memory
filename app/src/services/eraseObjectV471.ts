// apagar-objeto-v471: protótipo «Apagar objeto» no editor — pincel local
// marca o objeto e o preenchimento corre no aparelho (inpaint clássico
// exemplar/difusão de cleanInpaint, código nosso, sem modelo pesado, sem
// servidor pago, sem chaves). Limite honesto: em fundos com textura
// funciona bem; objetos grandes sobre cenas complexas podem deixar
// textura repetida — não é uma IA grande generativa.
export const ERASE_V471 = 'apagar-objeto-v471';
export const ERASE_BRUSH_MIN = 12;
export const ERASE_BRUSH_MAX = 140;
export const ERASE_BRUSH_DEFAULT = 52;
/** Acima disto a marcação é grande demais para preencher com honestidade. */
export const ERASE_MAX_COVERAGE = 0.45;

export function clampEraseBrush(size: number): number {
  if (!Number.isFinite(size)) return ERASE_BRUSH_DEFAULT;
  return Math.max(ERASE_BRUSH_MIN, Math.min(ERASE_BRUSH_MAX, Math.round(size)));
}

export type EraseVerdict = 'vazio' | 'ok' | 'grande' | 'enorme';
export function eraseCoverageVerdict(coverage: number): EraseVerdict {
  if (!Number.isFinite(coverage) || coverage <= 0.0005) return 'vazio';
  if (coverage > ERASE_MAX_COVERAGE) return 'enorme';
  if (coverage > 0.18) return 'grande';
  return 'ok';
}

export function eraseStatusFor(verdict: EraseVerdict, coverage: number): string {
  const pct = Math.round(coverage * 1000) / 10;
  if (verdict === 'vazio') return 'Passa o dedo por cima do objeto todo para o marcar a rosa.';
  if (verdict === 'enorme') return `Marcaste ${pct}% da imagem — grande demais para preencher bem. Limpa a marcação e apaga por partes, ou marca só o objeto.`;
  if (verdict === 'grande') return `Objeto marcado (${pct}% da imagem). Zona grande: pode ver-se textura repetida. Toca «Apagar objeto marcado» ou limpa e marca mais justo.`;
  return `Objeto marcado (${pct}% da imagem). Podes marcar mais ou tocar «Apagar objeto marcado».`;
}

export const ERASE_DONE_NOTE = '✓ Objeto apagado no aparelho, preenchido com a textura envolvente. Compara antes/depois, Desfazer volta atrás e Guardar (topo) fica na Galeria.';
export const ERASE_LIMIT_NOTE = 'Corre no telemóvel, sem chaves: fundos com textura ficam bem; objetos grandes em cenas complexas podem deixar textura repetida.';

export function validateEraseObjectV471(): boolean {
  return ERASE_V471 === 'apagar-objeto-v471'
    && clampEraseBrush(4) === ERASE_BRUSH_MIN
    && clampEraseBrush(999) === ERASE_BRUSH_MAX
    && clampEraseBrush(Number.NaN) === ERASE_BRUSH_DEFAULT
    && eraseCoverageVerdict(0) === 'vazio'
    && eraseCoverageVerdict(0.05) === 'ok'
    && eraseCoverageVerdict(0.25) === 'grande'
    && eraseCoverageVerdict(0.6) === 'enorme'
    && eraseStatusFor('enorme', 0.6).includes('por partes')
    && ERASE_DONE_NOTE.includes('Galeria');
}
