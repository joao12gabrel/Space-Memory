// fundo-ambiente-v177: trocar o ambiente/fundo de uma foto pelo chat.
// O sujeito já vem recortado (U²-Netp ou cor, no App); aqui o fundo novo
// (foto licenciada das bibliotecas ou gradiente próprio) entra atrás e a
// imagem é harmonizada para parecer que o sujeito esteve mesmo lá:
// luz do fundo manda no brilho/contraste/cor do sujeito, sombra suave de
// contacto, fundo ligeiramente desfocado (profundidade) e vinheta leve.
// Nada programado a fingir objeto: fundo é foto real licenciada ou cor.
import { coverSize } from './backgrounds';

export const environmentSwapVersion = 'fundo-ambiente-v177';

export type EnvironmentMood = 'night' | 'warm' | 'bright' | 'cool' | 'neutral';
export interface EnvironmentPreset {
  id: string;
  label: string;
  colors: string[];
  mood: EnvironmentMood;
  /** Pesquisa nas bibliotecas licenciadas (inglês rende mais resultados). */
  searchQuery: string;
}

const PRESETS: Array<{ re: RegExp; preset: EnvironmentPreset }> = [
  { re: /\b(noite|noturno|night|lua|estrelas)\b/, preset: { id: 'noite', label: 'Noite', colors: ['#020617', '#1e3a5f', '#0f172a'], mood: 'night', searchQuery: 'night city street lights' } },
  { re: /\b(praia|beach|mar|oceano|areia)\b/, preset: { id: 'praia', label: 'Praia', colors: ['#7dd3fc', '#e0f2fe', '#fde68a'], mood: 'bright', searchQuery: 'beach sea sand sky' } },
  { re: /\b(por do sol|sunset|entardecer|dourad)/, preset: { id: 'por-do-sol', label: 'Pôr do sol', colors: ['#7c2d12', '#f97316', '#facc15'], mood: 'warm', searchQuery: 'sunset sky orange' } },
  { re: /\b(cidade|city|urbano|rua|lisboa|porto)\b/, preset: { id: 'cidade', label: 'Cidade', colors: ['#334155', '#94a3b8', '#e2e8f0'], mood: 'neutral', searchQuery: 'city street buildings' } },
  { re: /\b(floresta|forest|natureza|verde|campo|jardim)\b/, preset: { id: 'floresta', label: 'Floresta', colors: ['#052e16', '#166534', '#84cc16'], mood: 'cool', searchQuery: 'forest trees nature' } },
  { re: /\b(montanha|mountain|serra)\b/, preset: { id: 'montanha', label: 'Montanha', colors: ['#475569', '#cbd5e1', '#f8fafc'], mood: 'cool', searchQuery: 'mountain landscape sky' } },
  { re: /\b(neve|snow|inverno|gelo)\b/, preset: { id: 'neve', label: 'Neve', colors: ['#e0f2fe', '#f8fafc', '#bae6fd'], mood: 'bright', searchQuery: 'snow winter landscape' } },
  { re: /\b(deserto|desert)\b/, preset: { id: 'deserto', label: 'Deserto', colors: ['#fef3c7', '#d6a35c', '#b45309'], mood: 'warm', searchQuery: 'desert dunes sand' } },
  { re: /\b(estudio|studio|branco|limpo)\b/, preset: { id: 'estudio', label: 'Estúdio', colors: ['#f8fafc', '#cbd5e1'], mood: 'bright', searchQuery: 'white studio background' } },
  { re: /\b(ceu|sky|nuvens)\b/, preset: { id: 'ceu', label: 'Céu', colors: ['#38bdf8', '#e0f2fe'], mood: 'bright', searchQuery: 'blue sky clouds' } },
];

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Ambiente pedido → preset (cor de reserva + pesquisa licenciada + humor de luz). */
export function environmentPresetFor(query: string): EnvironmentPreset {
  const q = norm(query || '');
  for (const { re, preset } of PRESETS) if (re.test(q)) return preset;
  const label = (query || 'Ambiente novo').trim().replace(/\s+/g, ' ').slice(0, 40) || 'Ambiente novo';
  return {
    id: 'personalizado', label, colors: ['#1e293b', '#64748b', '#cbd5e1'], mood: 'neutral',
    searchQuery: `${label} background landscape`,
  };
}

export interface HarmonizeParams { brightness: number; contrast: number; saturate: number; tint: string; tintAlpha: number; shadowAlpha: number }

/**
 * Luz do ambiente manda: sujeito aproxima-se do brilho do fundo (sem
 * exagero), noite escurece e arrefece, pôr do sol aquece, praia/estúdio
 * clareia. Luminâncias 0..1.
 */
export function harmonizeParams(bgLum: number, subjectLum: number, mood: EnvironmentMood): HarmonizeParams {
  const bg = Math.max(0.03, Math.min(0.97, bgLum || 0.5));
  const subj = Math.max(0.03, Math.min(0.97, subjectLum || 0.5));
  let brightness = Math.max(0.68, Math.min(1.28, Math.pow(bg / subj, 0.35)));
  let contrast = 1.02;
  let saturate = 1.0;
  let tint = '#ffffff';
  let tintAlpha = 0;
  if (mood === 'night') { brightness = Math.min(brightness, 0.82); contrast = 1.08; saturate = 0.88; tint = '#3b82f6'; tintAlpha = 0.16; }
  else if (mood === 'warm') { saturate = 1.12; tint = '#f97316'; tintAlpha = 0.14; }
  else if (mood === 'bright') { brightness = Math.max(brightness, 1.02); saturate = 1.06; tint = '#fef9c3'; tintAlpha = 0.07; }
  else if (mood === 'cool') { saturate = 0.96; tint = '#22c55e'; tintAlpha = 0.08; }
  return {
    brightness: Math.round(brightness * 100) / 100,
    contrast, saturate, tint, tintAlpha,
    shadowAlpha: mood === 'night' ? 0.5 : 0.34,
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não consegui ler uma das imagens do ambiente.'));
    img.src = src;
  });
}

function averageLuminance(data: Uint8ClampedArray, onlyOpaque: boolean): number {
  let sum = 0; let n = 0;
  const step = 4 * 37; // amostragem leve, telemóvel-friendly
  for (let i = 0; i < data.length; i += step) {
    if (onlyOpaque && data[i + 3] < 200) continue;
    sum += (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
    n++;
  }
  return n ? sum / n : 0.5;
}

export interface EnvironmentComposite {
  url: string;
  backgroundLayerUrl: string;
  subjectLayerUrl: string;
  width: number;
  height: number;
  params: HarmonizeParams;
}

/**
 * Compõe sujeito recortado sobre o ambiente novo, exatamente no
 * enquadramento original (o sujeito não muda de sítio/tamanho).
 */
export async function compositeEnvironment(
  subjectCutoutDataUrl: string,
  backgroundDataUrl: string | null,
  preset: EnvironmentPreset,
  maxSide = 1536,
): Promise<EnvironmentComposite> {
  const subject = await loadImage(subjectCutoutDataUrl);
  const scale = Math.min(1, maxSide / Math.max(1, subject.naturalWidth, subject.naturalHeight));
  const w = Math.max(8, Math.round(subject.naturalWidth * scale));
  const h = Math.max(8, Math.round(subject.naturalHeight * scale));

  // Camada de fundo sozinha (para o editor poder mexer depois).
  const bgCanvas = document.createElement('canvas'); bgCanvas.width = w; bgCanvas.height = h;
  const bctx = bgCanvas.getContext('2d');
  if (!bctx) throw new Error('Canvas indisponível.');
  if (backgroundDataUrl) {
    const bg = await loadImage(backgroundDataUrl);
    const size = coverSize(bg.naturalWidth, bg.naturalHeight, w, h);
    bctx.imageSmoothingEnabled = true; bctx.imageSmoothingQuality = 'high';
    bctx.drawImage(bg, Math.round((w - size.width) / 2), Math.round((h - size.height) / 2), size.width, size.height);
  } else {
    const g = bctx.createLinearGradient(0, 0, w * 0.3, h);
    preset.colors.forEach((c, i) => g.addColorStop(preset.colors.length === 1 ? 0 : i / (preset.colors.length - 1), c));
    bctx.fillStyle = g; bctx.fillRect(0, 0, w, h);
  }

  // Sujeito à escala final + luminâncias para harmonizar.
  const subjCanvas = document.createElement('canvas'); subjCanvas.width = w; subjCanvas.height = h;
  const sctx = subjCanvas.getContext('2d');
  if (!sctx) throw new Error('Canvas indisponível.');
  sctx.imageSmoothingEnabled = true; sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(subject, 0, 0, w, h);
  const bgLum = averageLuminance(bctx.getImageData(0, 0, w, h).data, false);
  const subjLum = averageLuminance(sctx.getImageData(0, 0, w, h).data, true);
  const params = harmonizeParams(bgLum, subjLum, preset.mood);

  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível.');
  // Fundo com profundidade: ligeiramente desfocado e assentado na luz do humor.
  ctx.filter = `blur(${Math.max(1, Math.round(w / 700))}px) brightness(${preset.mood === 'night' ? 0.92 : 1})`;
  ctx.drawImage(bgCanvas, -4, -4, w + 8, h + 8);
  ctx.filter = 'none';
  // Sombra de contacto: silhueta do sujeito desfocada, deslocada para baixo.
  const shadow = document.createElement('canvas'); shadow.width = w; shadow.height = h;
  const shctx = shadow.getContext('2d');
  if (shctx) {
    shctx.drawImage(subjCanvas, 0, 0);
    shctx.globalCompositeOperation = 'source-in';
    shctx.fillStyle = '#000000'; shctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.globalAlpha = params.shadowAlpha;
    ctx.filter = `blur(${Math.max(4, Math.round(w / 90))}px)`;
    ctx.drawImage(shadow, 0, Math.round(h * 0.012));
    ctx.restore();
  }
  // Sujeito harmonizado com a luz do ambiente.
  ctx.filter = `brightness(${params.brightness}) contrast(${params.contrast}) saturate(${params.saturate})`;
  ctx.drawImage(subjCanvas, 0, 0);
  ctx.filter = 'none';
  // Banho de cor do ambiente sobre tudo (une sujeito e fundo).
  if (params.tintAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = params.tintAlpha;
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = params.tint;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  // Vinheta leve: assenta a cena sem escurecer o sujeito ao centro.
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, preset.mood === 'night' ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.16)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);

  return {
    url: out.toDataURL('image/jpeg', 0.92),
    backgroundLayerUrl: bgCanvas.toDataURL('image/jpeg', 0.9),
    subjectLayerUrl: subjCanvas.toDataURL('image/png'),
    width: w, height: h, params,
  };
}
