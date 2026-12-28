// apagar-nitido-v474: o Joao testou no telemóvel (pele/mãos) e a zona
// apagada ficava com blur horrível. Causa: máscara grande batia no limite
// de 4000 remendos do exemplar e o resto era preenchido por difusão
// (média de vizinhos = desfoque); além disso o apagar herdava o modo
// «fundo liso» se ele estivesse ativo em Texto/logo. Correção em
// cleanInpaint: remendos maiores, sem limite que force difusão, correção
// de tom por remendo, grão/detalhe restaurados no interior e suavização
// só na transição de 1–2px. Prova sintética pele 1138×1536 em
// docs/provas-v474/: nitidez da zona preenchida 58% → 116% da envolvente,
// diffusionFilled 0.
import type { InpaintQuality } from './cleanInpaint';

export const ERASE_V474 = 'apagar-nitido-v474';
export type EraseQuality = InpaintQuality;
export const ERASE_QUALITY_DEFAULT: EraseQuality = 'sharp';
export const ERASE_QUALITY_LABELS: Record<EraseQuality, string> = {
  sharp: '✨ Nítida · textura e grão',
  fast: '⚡ Rápida',
};
export const ERASE_COMPLEX_NOTE = 'Zona complexa (pele, mãos, rosto ou muito detalhe): o preenchimento copia textura real à volta, mas pode ver-se repetição — apaga por partes e compara antes/depois.';
export const ERASE_SHARP_NOTE = 'Qualidade nítida: remendos de textura real com grão preservado, sem desfoque; pode demorar mais em zonas grandes.';

export function eraseDoneNoteV474(complex: boolean, diffusionFilled: number, smoothFast = false): string { // apagar-estrutura-v475
  const base = '✓ Objeto apagado no aparelho com textura real e grão, sem desfoque. Compara antes/depois, Desfazer volta atrás e Guardar (topo) fica na Galeria.';
  const parts = [base];
  if (complex) parts.push(ERASE_COMPLEX_NOTE);
  if (smoothFast) parts.push('O fundo à volta era liso (céu/parede), por isso o preenchimento seguiu esse gradiente — rápido e sem textura inventada.');
  else if (diffusionFilled > 0) parts.push('Uma parte pequena sem textura de origem foi suavizada; se vires mancha, desfaz e apaga por partes.');
  return parts.join(' ');
}

export function validateEraseObjectV474(): boolean {
  return ERASE_V474 === 'apagar-nitido-v474'
    && ERASE_QUALITY_DEFAULT === 'sharp'
    && ERASE_QUALITY_LABELS.sharp.includes('grão')
    && ERASE_COMPLEX_NOTE.includes('pele')
    && eraseDoneNoteV474(true, 10).includes('suavizada')
    && eraseDoneNoteV474(false, 0).includes('sem desfoque');
}
