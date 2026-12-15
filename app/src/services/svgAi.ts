import type { AppSettings } from '../types/spaceMemory';
import { sendChatMessage } from './aiRouter';

// svg-ia-vetorizar-v159: a IA de visão (OpenRouter -> NVIDIA -> Gemini/Gemma)
// recria a folha do trace como SVG vetorial limpo. Nunca aceitamos raster
// disfarçado (<image>), scripts nem links externos: se a IA falhar, o SVG
// local suavizado continua disponível e dizemos isso honestamente.

export interface SvgPoint { x: number; y: number }

const fmt = (n: number) => Math.round(n * 10) / 10;

/** Simplificação Ramer-Douglas-Peucker: menos pontos, mesma forma. */
export function simplifySvgPoints(points: SvgPoint[], epsilon = 2.2): SvgPoint[] {
  if (points.length <= 2) return points;
  const distToLine = (p: SvgPoint, a: SvgPoint, b: SvgPoint) => {
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    return Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / len;
  };
  const keep = new Array(points.length).fill(false);
  keep[0] = keep[points.length - 1] = true;
  const stack: Array<[number, number]> = [[0, points.length - 1]];
  while (stack.length) {
    const [start, end] = stack.pop() as [number, number];
    let maxDist = 0, index = -1;
    for (let i = start + 1; i < end; i++) {
      const d = distToLine(points[i], points[start], points[end]);
      if (d > maxDist) { maxDist = d; index = i; }
    }
    if (index > 0 && maxDist > epsilon) {
      keep[index] = true;
      stack.push([start, index], [index, end]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/** Caminho SVG suave (Catmull-Rom -> Bézier) a partir dos pontos do traço. */
export function smoothSvgPathD(points: SvgPoint[], close = false): string {
  const pts = simplifySvgPoints(points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
  if (!pts.length) return '';
  if (pts.length === 1) return `M${fmt(pts[0].x)} ${fmt(pts[0].y)} l0.1 0.1`;
  if (pts.length === 2) return `M${fmt(pts[0].x)} ${fmt(pts[0].y)} L${fmt(pts[1].x)} ${fmt(pts[1].y)}${close ? ' Z' : ''}`;
  let d = `M${fmt(pts[0].x)} ${fmt(pts[0].y)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${fmt(c1x)} ${fmt(c1y)}, ${fmt(c2x)} ${fmt(c2y)}, ${fmt(p2.x)} ${fmt(p2.y)}`;
  }
  return close ? `${d} Z` : d;
}

/**
 * Extrai e limpa o SVG devolvido pela IA. Rejeita raster embutido, scripts,
 * eventos, links externos e SVG gigante/sem formas — nunca finge sucesso.
 */
export function sanitizeAiSvg(raw: string, width: number, height: number): string {
  const match = String(raw || '').match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) throw new Error('A IA de visão não devolveu um SVG válido.');
  let svg = match[0].trim();
  if (svg.length > 360_000) throw new Error('O SVG da IA veio demasiado grande para o telemóvel.');
  if (/<image\b/i.test(svg)) throw new Error('A IA tentou embutir a foto raster no SVG; rejeitei para ser vetor a sério.');
  svg = svg
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<(script|foreignObject|iframe|object|embed|link|meta|audio|video|animate|set)\b[\s\S]*?(?:<\/\1>|\/>)/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(?:href|xlink:href)\s*=\s*("[^"]*"|'[^']*')/gi, (whole, quoted: string) => {
      const value = quoted.slice(1, -1).trim();
      return value.startsWith('#') ? whole : '';
    })
    .replace(/url\(\s*(?!#)[^)]*\)/gi, 'none')
    .replace(/javascript:/gi, '');
  const shapes = (svg.match(/<(path|circle|ellipse|rect|polygon|polyline|line|text)\b/gi) || []).length;
  if (shapes < 3) throw new Error('O SVG da IA veio quase vazio (sem formas suficientes).');
  if (shapes > 280) throw new Error('O SVG da IA veio com formas a mais para abrir bem no telemóvel.');
  // Normaliza a raiz: xmlns + viewBox da folha + tamanho, sem atributos perigosos.
  svg = svg.replace(/<svg\b[^>]*>/i, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img">`);
  return svg;
}

export const svgAiVersion = 'svg-ia-vetorizar-v159 pintura-ia-realista-v161 efeitos-ia-v173';

export async function improveSvgWithAi(params: {
  settings: AppSettings;
  imageDataUrl: string;
  width: number;
  height: number;
  guess?: string;
  prompt?: string;
  style?: 'vector' | 'paint' | 'effect'; // v161 pintura; v173 efeito IA da galeria
  effectStyle?: string; // efeitos-galeria-meta-v173: estilo pedido (animé/3D/noite…)
  onStatus?: (status: string) => void;
}): Promise<{ svg: string; providerLabel: string }> {
  const { settings, imageDataUrl, width, height, guess, prompt, style = 'vector', effectStyle, onStatus } = params;
  if (!settings.openRouterKey?.trim() && !settings.nvidiaKey?.trim() && !settings.geminiKey?.trim()) {
    throw new Error('Sem chave de visão guardada. Cola OpenRouter ou NVIDIA nas Definições (só no telemóvel) e tenta outra vez; o SVG local continua a funcionar.');
  }
  onStatus?.(style === 'paint' ? '🎨 Pintura IA: a enviar a folha à visão para pintar com luz/sombra realistas…' : style === 'effect' ? '✨ Efeito IA: a enviar a imagem à visão (OpenRouter → NVIDIA → Gemini/Gemma)…' : '✨ SVG IA: a enviar a folha à visão (OpenRouter → NVIDIA → Gemini/Gemma)…');
  const ask = (extra: string) => sendChatMessage({
    prompt: [
      style === 'paint'
        ? `Pinta a imagem anexada como uma pintura digital realista em SVG, viewBox="0 0 ${width} ${height}": mantém exatamente o sujeito, pose e composição do trace/foto, mas preenche cada região com cor, gradientes, luz, sombra, reflexos e textura pintada (pinceladas suaves com paths e opacidades), como uma pintura acabada sobre o traceamento.`
        : style === 'effect'
          ? `Recria a imagem anexada em SVG, viewBox="0 0 ${width} ${height}", aplicando este efeito/estilo: ${effectStyle || 'ilustração vetorial detalhada'}. Mantém sujeito, pose, roupa e composição reconhecíveis.`
          : `Recria a imagem anexada como um SVG vetorial limpo e melhorado, viewBox="0 0 ${width} ${height}".`,
      'Responde APENAS com o código <svg>...</svg>, sem markdown e sem explicação.',
      'Regras: sem <image>, sem foto raster, sem script, sem links externos, sem fontes externas.',
      'Usa no máximo 90 elementos: paths suaves com curvas Bézier, formas, gradientes internos (defs/linearGradient/radialGradient) e opacidades para luz/sombra.',
      'Preserva sujeito, pose/composição, cores principais e enquadramento da imagem. Melhora contornos, limpa tremidos do trace e completa detalhes visíveis sem inventar objetos novos.',
      style === 'paint'
        ? 'Estilo: pintura realista detalhada — volumes com gradiente, brilhos especulares, sombras suaves e cores fiéis à foto; contornos do trace fundidos na pintura, sem linhas pretas duras. Fundo pintado coerente (céu/chão/ambiente), não chapado.'
        : style === 'effect'
          ? `Estilo do efeito: ${effectStyle || 'ilustração vetorial detalhada'}. É ilustração vetorial (não promete fotografia). Fundo coerente com o efeito, não chapado.`
          : 'Estilo: ilustração vetorial detalhada e limpa (não promete fotografia). Fundo com gradiente/forma simples coerente com a imagem.',
      guess ? `O assistente local percebeu: ${guess}.` : '',
      prompt ? `Tema/pedido original: ${prompt}.` : '',
      extra,
    ].filter(Boolean).join('\n'),
    history: [],
    attachments: [{
      id: `svg_ai_${Date.now()}`,
      name: 'folha-trace.jpg',
      kind: 'image',
      mimeType: 'image/jpeg',
      size: Math.round(imageDataUrl.length * 0.75),
      dataUrl: imageDataUrl,
    }],
    rules: [],
    lessons: [],
    settings: { ...settings, providerPreference: 'auto', reasoningMode: 'medium', webSearchEnabled: false },
    onStatus,
    visionRawOnly: true,
  });
  const first = await ask('');
  try {
    return { svg: sanitizeAiSvg(first.content, width, height), providerLabel: first.providerLabel };
  } catch (firstErr) {
    onStatus?.('O primeiro SVG não passou na limpeza: a pedir outra vez, mais simples…');
    const second = await ask('Tentativa anterior inválida. Devolve um SVG mais simples, completo e fechado, só com path/circle/rect/polygon/defs/gradient, sem <image>.');
    try {
      return { svg: sanitizeAiSvg(second.content, width, height), providerLabel: second.providerLabel };
    } catch {
      throw firstErr instanceof Error ? firstErr : new Error('A IA de visão não devolveu um SVG vetorial válido.');
    }
  }
}
