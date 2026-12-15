// efeitos-galeria-meta-v173: galeria de efeitos estilo Meta (Para ti /
// Spotlight / Film Effects / Ilustração) para editor e trace.
// - Efeitos "código": píxeis reais no telemóvel, sem quota nem chave
//   (Super HD = nitidez+contraste, Flash, Foco suave, Esboço por arestas,
//   Animé/cartoon por posterização+arestas, filme, grão, duotone…).
// - Efeitos "IA": a visão que já temos (OpenRouter -> NVIDIA -> Gemini/
//   Gemma) recria em SVG com o estilo pedido; honesto: ilustração, não
//   fotografia, e precisa de chave guardada no telemóvel.
// Nada de imagem programada a fingir ser foto: código transforma a foto
// real; IA diz que é ilustração vetorial.

export type EffectCategory = 'para-ti' | 'spotlight' | 'film' | 'ilustracao';
export interface GalleryEffect {
  id: string;
  label: string;
  category: EffectCategory;
  kind: 'code' | 'ai';
  /** CSS filter só para a prévia na grelha (aproximação visual). */
  previewFilter: string;
  hint: string;
  /** Prompt de estilo quando kind==='ai' (SVG via visão). */
  aiStyle?: string;
}

export const EFFECT_CATEGORIES: { id: EffectCategory; label: string }[] = [
  { id: 'para-ti', label: 'Para ti' },
  { id: 'spotlight', label: 'Spotlight' },
  { id: 'film', label: 'Film Effects' },
  { id: 'ilustracao', label: 'Ilustração' },
];

export const GALLERY_EFFECTS: GalleryEffect[] = [
  { id: 'original', label: 'Original', category: 'para-ti', kind: 'code', previewFilter: 'none', hint: 'Sem efeito.' },
  { id: 'super-hd', label: 'Super HD', category: 'para-ti', kind: 'code', previewFilter: 'contrast(1.18) saturate(1.25) brightness(1.04)', hint: 'Nitidez real (unsharp) + contraste e cor. Código, sem quota.' },
  { id: 'flash', label: 'Flash', category: 'para-ti', kind: 'code', previewFilter: 'brightness(1.22) contrast(1.12) saturate(1.1)', hint: 'Luz de flash ao centro, fundo mais escuro. Código.' },
  { id: 'foco-suave', label: 'Foco suave', category: 'para-ti', kind: 'code', previewFilter: 'brightness(1.08) contrast(.94) saturate(1.05) blur(.6px)', hint: 'Brilho suave tipo retrato. Código.' },
  { id: 'realcar', label: 'Realçar', category: 'para-ti', kind: 'code', previewFilter: 'contrast(1.25) saturate(1.15) brightness(.96)', hint: 'Spotlight: centro em destaque, bordas escuras. Código.' },
  { id: 'esboco', label: 'Esboço a lápis', category: 'ilustracao', kind: 'code', previewFilter: 'grayscale(1) contrast(1.3) brightness(1.15)', hint: 'Linhas reais extraídas das arestas da foto. Código.' },
  { id: 'esboco-marcador', label: 'Esboço com marcador', category: 'ilustracao', kind: 'code', previewFilter: 'saturate(.75) contrast(1.2)', hint: 'Cor chapada + contornos fortes, tipo marcador. Código.' },
  { id: 'anime', label: 'Animé', category: 'ilustracao', kind: 'code', previewFilter: 'saturate(1.6) contrast(1.2)', hint: 'Posterização + arestas + cor viva. Código; IA faz melhor.' },
  { id: 'cartoon', label: 'Desenho animado', category: 'ilustracao', kind: 'code', previewFilter: 'saturate(1.45) contrast(1.12) brightness(1.06)', hint: 'Formas suaves e cor de filme de desenho. Código.' },
  { id: 'anime-ia', label: 'Animé IA', category: 'ilustracao', kind: 'ai', previewFilter: 'saturate(1.7) contrast(1.25) hue-rotate(-6deg)', hint: 'Visão recria em SVG animé. Precisa de chave.', aiStyle: 'ilustração animé detalhada: contornos limpos, cel shading com sombras duras, cores vivas, olhos expressivos sem deformar a pessoa/sujeito, fundo animé coerente' },
  { id: 'cartoon3d-ia', label: 'Filme 3D IA', category: 'ilustracao', kind: 'ai', previewFilter: 'saturate(1.35) contrast(1.1) brightness(1.08)', hint: 'Visão recria em SVG 3D fofo. Precisa de chave.', aiStyle: 'personagem 3D de filme de animação: formas arredondadas e fofas, luz suave de estúdio, gradientes volumétricos, cores quentes, sem deformar pose nem roupa' },
  { id: 'marcador-ia', label: 'Marcador IA', category: 'ilustracao', kind: 'ai', previewFilter: 'saturate(.85) contrast(1.25) brightness(1.1)', hint: 'Visão recria como esboço a marcador. Precisa de chave.', aiStyle: 'esboço com marcadores sobre papel branco: traços de contorno visíveis, aguadas de cor com opacidade, sombras riscadas, aspeto de caderno de desenho' },
  { id: 'filme-pb', label: 'Película a preto e branco', category: 'film', kind: 'code', previewFilter: 'grayscale(1) contrast(1.35) brightness(.97)', hint: 'Preto e branco de filme com grão. Código.' },
  { id: 'filme-cor', label: 'Película a cores', category: 'film', kind: 'code', previewFilter: 'sepia(.28) saturate(1.15) contrast(1.08)', hint: 'Cor quente de película + grão fino. Código.' },
  { id: 'noite', label: 'Transforma em noite', category: 'spotlight', kind: 'code', previewFilter: 'brightness(.72) contrast(1.15) hue-rotate(18deg) saturate(1.1)', hint: 'Escurece e arrefece para noite. Código.' },
  { id: 'noite-ia', label: 'Noite IA', category: 'spotlight', kind: 'ai', previewFilter: 'brightness(.75) contrast(1.2) saturate(1.25) hue-rotate(14deg)', hint: 'Visão pinta a cena à noite em SVG. Precisa de chave.', aiStyle: 'a mesma cena à noite: céu escuro azulado, luzes quentes de rua/janelas acesas, reflexos noturnos, sujeito iluminado por luz artificial, ambiente cinematográfico' },
  { id: 'estudio', label: 'Fundo de estúdio', category: 'spotlight', kind: 'code', previewFilter: 'brightness(1.12) contrast(1.05) saturate(.92)', hint: 'Clareia e limpa tipo foto de estúdio. Código.' },
  { id: 'cromo', label: 'Cromo líquido', category: 'spotlight', kind: 'code', previewFilter: 'contrast(1.45) saturate(.55) brightness(1.1)', hint: 'Metal/cromo com contraste duro. Código.' },
  { id: 'duotone', label: 'Duotone', category: 'film', kind: 'code', previewFilter: 'grayscale(1) sepia(.6) hue-rotate(90deg) saturate(2)', hint: 'Duas cores (sombra verde, luz quente). Código.' },
  { id: 'vintage', label: 'Vintage', category: 'film', kind: 'code', previewFilter: 'sepia(.5) contrast(.92) brightness(1.06) saturate(.8)', hint: 'Foto antiga desbotada com vinheta. Código.' },
];

export const galleryEffectById = (id: string) => GALLERY_EFFECTS.find((e) => e.id === id);

const clamp = (v: number) => Math.max(0, Math.min(255, v));
const lum = (d: Uint8ClampedArray, i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];

/** Aplica o efeito (código) aos píxeis; intensity 0..1 mistura c/ original. */
export function applyEffectPixels(src: Uint8ClampedArray, w: number, h: number, effectId: string, intensity = 1): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src);
  if (effectId === 'original' || w < 2 || h < 2) return out;
  const gray = new Float32Array(w * h);
  for (let p = 0, i = 0; p < w * h; p++, i += 4) gray[p] = lum(src, i);
  // Arestas (Sobel simplificado) para esboço/animé/marcador.
  const edge = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = y * w + x;
    const gx = gray[p + 1] - gray[p - 1];
    const gy = gray[p + w] - gray[p - w];
    edge[p] = Math.min(255, Math.hypot(gx, gy) * 1.6);
  }
  const poster = (v: number, levels: number) => Math.round((v / 255) * (levels - 1)) * (255 / (levels - 1));
  const cx = w / 2, cy = h / 2, maxDist = Math.hypot(cx, cy) || 1;
  // Grão determinístico (sem Math.random: mesmo resultado sempre).
  const grain = (x: number, y: number) => (((x * 374761393 + y * 668265263) ^ ((x * 374761393 + y * 668265263) >> 13)) % 23) - 11;

  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x, i = p * 4;
    let r = src[i], g = src[i + 1], b = src[i + 2];
    const L = gray[p];
    const dist = Math.hypot(x - cx, y - cy) / maxDist; // 0 centro .. 1 canto
    switch (effectId) {
      case 'super-hd': { // unsharp: original + (original - vizinhos) * k
        const blurL = (gray[Math.max(0, p - 1)] + gray[Math.min(w * h - 1, p + 1)] + gray[Math.max(0, p - w)] + gray[Math.min(w * h - 1, p + w)]) / 4;
        const sharp = (L - blurL) * 1.15;
        const sat = 1.28, con = 1.16;
        r = clamp(((r + sharp - 128) * con + 128 - L) * sat + L + 6);
        g = clamp(((g + sharp - 128) * con + 128 - L) * sat + L + 6);
        b = clamp(((b + sharp - 128) * con + 128 - L) * sat + L + 6);
        break;
      }
      case 'flash': {
        const light = 1.34 - dist * 0.55;
        r = clamp((r * light - 128) * 1.1 + 128); g = clamp((g * light - 128) * 1.1 + 128); b = clamp((b * light * 0.97 - 128) * 1.1 + 128);
        break;
      }
      case 'foco-suave': {
        const glow = Math.max(0, L - 120) * 0.22;
        r = clamp(r * 1.06 + glow); g = clamp(g * 1.05 + glow); b = clamp(b * 1.04 + glow * 0.9);
        break;
      }
      case 'realcar': {
        const spot = 1.18 - dist * dist * 0.85;
        r = clamp(((r * spot - 128) * 1.22 + 128 - L) * 1.15 + L);
        g = clamp(((g * spot - 128) * 1.22 + 128 - L) * 1.15 + L);
        b = clamp(((b * spot - 128) * 1.22 + 128 - L) * 1.15 + L);
        break;
      }
      case 'esboco': {
        const v = clamp(252 - edge[p] * 1.5 - (255 - L) * 0.12);
        r = v; g = v * 0.99; b = v * 0.96;
        break;
      }
      case 'esboco-marcador': {
        const ink = Math.max(0, edge[p] - 42) / 213;
        r = clamp(poster(r, 6) * (1 - ink * 0.85) + 28 * ink);
        g = clamp(poster(g, 6) * (1 - ink * 0.85) + 26 * ink);
        b = clamp(poster(b, 6) * (1 - ink * 0.85) + 34 * ink);
        break;
      }
      case 'anime': {
        const ink = Math.max(0, edge[p] - 55) / 200;
        const sat = 1.55;
        r = clamp(((poster(r, 5) - L) * sat + L) * (1 - ink * 0.8));
        g = clamp(((poster(g, 5) - L) * sat + L) * (1 - ink * 0.8));
        b = clamp(((poster(b, 5) - L) * sat + L) * (1 - ink * 0.8));
        break;
      }
      case 'cartoon': {
        const sat = 1.42;
        r = clamp((poster(r, 7) - L) * sat + L + 8);
        g = clamp((poster(g, 7) - L) * sat + L + 8);
        b = clamp((poster(b, 7) - L) * sat + L + 8);
        break;
      }
      case 'filme-pb': {
        const v = clamp((L - 128) * 1.34 + 124 + grain(x, y));
        r = v; g = v; b = v;
        break;
      }
      case 'filme-cor': {
        const gr = grain(x, y) * 0.7;
        r = clamp(((r * 1.07 + 10) - 128) * 1.08 + 128 + gr);
        g = clamp(((g * 1.0 + 4) - 128) * 1.08 + 128 + gr);
        b = clamp(((b * 0.88) - 128) * 1.08 + 128 + gr);
        break;
      }
      case 'noite': {
        r = clamp(r * 0.52); g = clamp(g * 0.62 + 6); b = clamp(b * 0.92 + 22);
        break;
      }
      case 'estudio': {
        const lift = 1.1 + (1 - dist) * 0.12;
        r = clamp((r * lift - L) * 0.92 + L); g = clamp((g * lift - L) * 0.92 + L); b = clamp((b * lift - L) * 0.92 + L);
        break;
      }
      case 'cromo': {
        const v = clamp((L - 128) * 1.7 + 138);
        r = clamp(v * 0.94 + r * 0.14); g = clamp(v * 0.98 + g * 0.12); b = clamp(v * 1.08 + b * 0.16);
        break;
      }
      case 'duotone': {
        const t = L / 255;
        r = clamp(16 + t * 235); g = clamp(52 + t * 190); b = clamp(44 + t * 120);
        break;
      }
      case 'vintage': {
        const vig = 1 - dist * dist * 0.42;
        r = clamp((r * 0.92 + g * 0.14 + 18) * vig);
        g = clamp((g * 0.86 + b * 0.08 + 10) * vig);
        b = clamp((b * 0.68 + 4) * vig);
        break;
      }
      default: break;
    }
    const k = Math.max(0, Math.min(1, intensity));
    out[i] = clamp(src[i] + (r - src[i]) * k);
    out[i + 1] = clamp(src[i + 1] + (g - src[i + 1]) * k);
    out[i + 2] = clamp(src[i + 2] + (b - src[i + 2]) * k);
    out[i + 3] = src[i + 3];
  }
  return out;
}

/** Aplica efeito código a um dataUrl (browser). Devolve PNG dataUrl. */
export async function applyEffectToDataUrl(dataUrl: string, effectId: string, intensity = 1, maxSide = 1536): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Não consegui ler a imagem para aplicar o efeito.'));
    el.src = dataUrl;
  });
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível para o efeito.');
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  data.data.set(applyEffectPixels(data.data, w, h, effectId, intensity));
  ctx.putImageData(data, 0, 0);
  return canvas.toDataURL('image/png');
}

export const effectsGalleryVersion = 'efeitos-galeria-meta-v173';
