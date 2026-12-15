// estilos-texto-v169: estilos de texto prontos (clássico, neon, ouro, 3D…),
// como Canva/Photoshop — um toque aplica fonte/peso/cor/efeito à camada.
import type { EditorLayer } from '../types/spaceMemory';

export type TextStyleId = 'normal' | 'classico' | 'impacto' | 'neon' | 'ouro' | 'sombra3d' | 'contorno' | 'caixa' | 'manuscrito' | 'cinema' | 'retro' | 'minimal';

export interface TextStylePreset {
  id: TextStyleId; label: string; fontFamily: string; fontWeight: number; italic?: boolean;
  color?: string; letterSpacing: number; outline: boolean; uppercase?: boolean;
}

export const TEXT_STYLES: TextStylePreset[] = [
  { id: 'normal', label: 'Normal', fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: 700, letterSpacing: 0, outline: true },
  { id: 'classico', label: 'Clássico', fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 700, letterSpacing: 0.5, outline: false },
  { id: 'impacto', label: 'Impacto', fontFamily: 'Impact, "Arial Black", sans-serif', fontWeight: 900, letterSpacing: 1, outline: true, uppercase: true },
  { id: 'neon', label: '✨ Neon', fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: 800, color: '#a5f3fc', letterSpacing: 1, outline: false },
  { id: 'ouro', label: '👑 Ouro', fontFamily: 'Georgia, serif', fontWeight: 800, color: '#fbbf24', letterSpacing: 1, outline: false },
  { id: 'sombra3d', label: 'Sombra 3D', fontFamily: '"Arial Black", sans-serif', fontWeight: 900, letterSpacing: 0.5, outline: false, uppercase: true },
  { id: 'contorno', label: 'Contorno', fontFamily: '"Arial Black", sans-serif', fontWeight: 900, color: '#ffffff', letterSpacing: 0.5, outline: true },
  { id: 'caixa', label: 'Caixa', fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: 800, color: '#ffffff', letterSpacing: 0.5, outline: false },
  { id: 'manuscrito', label: 'Manuscrito', fontFamily: '"Comic Sans MS", "Segoe Script", cursive', fontWeight: 700, italic: true, letterSpacing: 0, outline: false },
  { id: 'cinema', label: '🎬 Cinema', fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: 600, letterSpacing: 6, outline: false, uppercase: true },
  { id: 'retro', label: 'Retro', fontFamily: 'Georgia, serif', fontWeight: 900, color: '#fde68a', letterSpacing: 1, outline: false, uppercase: true },
  { id: 'minimal', label: 'Minimal', fontFamily: '"DM Sans", sans-serif', fontWeight: 500, letterSpacing: 2, outline: false },
];

export const textStylePreset = (id?: string): TextStylePreset => TEXT_STYLES.find((s) => s.id === id) || TEXT_STYLES[0];

/** Aplica o estilo a uma camada de texto (cor do utilizador manda, exceto neon/ouro/retro/caixa). */
export function applyTextStyle(layer: EditorLayer, id: TextStyleId): EditorLayer {
  const p = textStylePreset(id);
  return {
    ...layer, textStyle: id, fontFamily: p.fontFamily, fontWeight: p.fontWeight,
    fontStyle: p.italic ? 'italic' : 'normal', letterSpacing: p.letterSpacing,
    textOutline: p.outline, color: p.color || layer.color || '#ffffff',
  };
}
