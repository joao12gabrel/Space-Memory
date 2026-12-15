// trace-ferramentas-v157 formas-fundos-v174: balde de tinta (flood fill), formas por arrastar,
// spray determinístico e feedback bom/mau do trace que vira lição.
import type { SketchPoint } from './sketchAssist';

export type ShapeKind = 'line' | 'rect' | 'circle' | 'triangle' | 'arrow' | 'star' | 'heart' | 'diamond' | 'pentagon' | 'hexagon' | 'bolt' | 'moon' | 'cloud' | 'speech' | 'plus'; // formas-fundos-v174
export const SHAPE_KINDS: { id: ShapeKind; label: string }[] = [
  { id: 'line', label: '╱ Linha' },
  { id: 'rect', label: '▭ Retângulo' },
  { id: 'circle', label: '◯ Círculo' },
  { id: 'triangle', label: '△ Triângulo' },
  { id: 'arrow', label: '➜ Seta' },
  { id: 'star', label: '★ Estrela' },
  { id: 'heart', label: '❤️ Coração' },
  { id: 'diamond', label: '◆ Losango' },
  { id: 'pentagon', label: '⬠ Pentágono' },
  { id: 'hexagon', label: '⬡ Hexágono' },
  { id: 'bolt', label: '⚡ Raio' },
  { id: 'moon', label: '🌙 Lua' },
  { id: 'cloud', label: '☁️ Nuvem' },
  { id: 'speech', label: '💬 Balão' },
  { id: 'plus', label: '✚ Cruz' },
];

/** Pontos da forma entre o ponto inicial e o atual (arrastar com o dedo). */
export function shapeDragPoints(kind: ShapeKind, a: SketchPoint, b: SketchPoint): SketchPoint[] {
  const x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x);
  const y1 = Math.min(a.y, b.y), y2 = Math.max(a.y, b.y);
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
  if (kind === 'line') return [a, b];
  if (kind === 'rect') return [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }, { x: x1, y: y1 }];
  if (kind === 'triangle') return [{ x: cx, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }, { x: cx, y: y1 }];
  if (kind === 'circle') {
    const pts: SketchPoint[] = [];
    for (let i = 0; i <= 48; i++) { const t = (i / 48) * Math.PI * 2; pts.push({ x: cx + Math.cos(t) * ((x2 - x1) / 2), y: cy + Math.sin(t) * ((y2 - y1) / 2) }); }
    return pts;
  }
  if (kind === 'star') {
    const pts: SketchPoint[] = [];
    const rx = (x2 - x1) / 2, ry = (y2 - y1) / 2;
    for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 + (i / 10) * Math.PI * 2; const r = i % 2 === 0 ? 1 : 0.45; pts.push({ x: cx + Math.cos(t) * rx * r, y: cy + Math.sin(t) * ry * r }); }
    return pts;
  }
  const poly = (n: number, rot = -Math.PI / 2) => { const pts: SketchPoint[] = []; for (let i = 0; i <= n; i++) { const t = rot + (i / n) * Math.PI * 2; pts.push({ x: cx + Math.cos(t) * ((x2 - x1) / 2), y: cy + Math.sin(t) * ((y2 - y1) / 2) }); } return pts; };
  if (kind === 'diamond') return [{ x: cx, y: y1 }, { x: x2, y: cy }, { x: cx, y: y2 }, { x: x1, y: cy }, { x: cx, y: y1 }];
  if (kind === 'pentagon') return poly(5);
  if (kind === 'hexagon') return poly(6, 0);
  if (kind === 'heart') { const pts: SketchPoint[] = []; for (let i = 0; i <= 48; i++) { const t = (i / 48) * Math.PI * 2; const hx = 16 * Math.pow(Math.sin(t), 3); const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); pts.push({ x: cx + (hx / 17) * ((x2 - x1) / 2), y: cy - (hy / 17) * ((y2 - y1) / 2) }); } return pts; }
  if (kind === 'bolt') { const u = (fx: number, fy: number) => ({ x: x1 + fx * (x2 - x1), y: y1 + fy * (y2 - y1) }); return [u(0.58, 0), u(0.24, 0.56), u(0.46, 0.56), u(0.36, 1), u(0.78, 0.4), u(0.54, 0.4), u(0.58, 0)]; }
  if (kind === 'moon') { const pts: SketchPoint[] = []; for (let i = 0; i <= 40; i++) { const t = -Math.PI / 2 + (i / 40) * Math.PI * 2; const pinch = 1 - 0.55 * Math.max(0, Math.cos(t)); pts.push({ x: cx + Math.cos(t) * ((x2 - x1) / 2) * pinch + (x2 - x1) * 0.14 * Math.max(0, Math.cos(t)), y: cy + Math.sin(t) * ((y2 - y1) / 2) }); } return pts; }
  if (kind === 'cloud') { const pts: SketchPoint[] = []; const bumps: [number, number, number][] = [[0.28, 0.62, 0.24], [0.48, 0.42, 0.3], [0.7, 0.58, 0.26]]; for (const [fx, fy, fr] of bumps) for (let i = 0; i <= 18; i++) { const t = Math.PI + (i / 18) * Math.PI; pts.push({ x: x1 + (fx + Math.cos(t) * fr) * (x2 - x1), y: y1 + (fy + Math.sin(t) * fr * 0.8) * (y2 - y1) }); } pts.push({ x: x2 - (x2 - x1) * 0.06, y: y1 + (y2 - y1) * 0.78 }, { x: x1 + (x2 - x1) * 0.08, y: y1 + (y2 - y1) * 0.78 }, pts[0]); return pts; }
  if (kind === 'speech') { const u = (fx: number, fy: number) => ({ x: x1 + fx * (x2 - x1), y: y1 + fy * (y2 - y1) }); return [u(0.08, 0.08), u(0.92, 0.08), u(0.92, 0.68), u(0.42, 0.68), u(0.24, 0.98), u(0.26, 0.68), u(0.08, 0.68), u(0.08, 0.08)]; }
  if (kind === 'plus') { const u = (fx: number, fy: number) => ({ x: x1 + fx * (x2 - x1), y: y1 + fy * (y2 - y1) }); return [u(0.38, 0.04), u(0.62, 0.04), u(0.62, 0.38), u(0.96, 0.38), u(0.96, 0.62), u(0.62, 0.62), u(0.62, 0.96), u(0.38, 0.96), u(0.38, 0.62), u(0.04, 0.62), u(0.04, 0.38), u(0.38, 0.38), u(0.38, 0.04)]; }
  // seta: haste + cabeça na direção do arrasto
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const head = Math.max(24, Math.hypot(b.x - a.x, b.y - a.y) * 0.28);
  const p1 = { x: b.x - Math.cos(ang - 0.45) * head, y: b.y - Math.sin(ang - 0.45) * head };
  const p2 = { x: b.x - Math.cos(ang + 0.45) * head, y: b.y - Math.sin(ang + 0.45) * head };
  return [a, b, p1, b, p2];
}

/** Pontinhos de spray à volta de um ponto; seed torna o resultado estável. */
export function sprayDots(center: SketchPoint, radius: number, seed: number, count = 26): SketchPoint[] {
  let s = (seed * 2654435761) >>> 0 || 1;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const dots: SketchPoint[] = [];
  for (let i = 0; i < count; i++) {
    const ang = rnd() * Math.PI * 2;
    const dist = Math.sqrt(rnd()) * radius;
    dots.push({ x: center.x + Math.cos(ang) * dist, y: center.y + Math.sin(ang) * dist });
  }
  return dots;
}

export interface FloodResult { mask: Uint8Array; filled: number; ratio: number }

/**
 * Flood fill ligado ao ponto tocado: só píxeis com cor parecida à do ponto
 * e ligados a ele (o contorno desenhado fecha a região). Tolerância 0-255.
 */
export function floodFillMask(data: Uint8ClampedArray, w: number, h: number, sx: number, sy: number, tolerance = 42): FloodResult {
  const mask = new Uint8Array(w * h);
  const startX = Math.min(w - 1, Math.max(0, Math.floor(sx)));
  const startY = Math.min(h - 1, Math.max(0, Math.floor(sy)));
  const si = (startY * w + startX) * 4;
  const tr = data[si], tg = data[si + 1], tb = data[si + 2], ta = data[si + 3];
  const matches = (i: number) => {
    const p = i * 4;
    return Math.abs(data[p] - tr) + Math.abs(data[p + 1] - tg) + Math.abs(data[p + 2] - tb) + Math.abs(data[p + 3] - ta) <= tolerance * 3;
  };
  const stack = [startY * w + startX];
  let filled = 0;
  while (stack.length) {
    const idx = stack.pop() as number;
    if (mask[idx] || !matches(idx)) continue;
    // varre a linha para a esquerda/direita (scanline, rápido no telemóvel)
    const y = Math.floor(idx / w);
    let x = idx % w;
    while (x > 0 && !mask[y * w + x - 1] && matches(y * w + x - 1)) x--;
    let spanUp = false, spanDown = false;
    for (; x < w; x++) {
      const i = y * w + x;
      if (mask[i] || !matches(i)) break;
      mask[i] = 1; filled++;
      if (y > 0) { const up = i - w; if (!mask[up] && matches(up)) { if (!spanUp) { stack.push(up); spanUp = true; } } else spanUp = false; }
      if (y < h - 1) { const down = i + w; if (!mask[down] && matches(down)) { if (!spanDown) { stack.push(down); spanDown = true; } } else spanDown = false; }
    }
  }
  return { mask, filled, ratio: w * h ? filled / (w * h) : 0 };
}

export type TraceVote = 'ok' | 'nok';
export interface TraceFeedback { vote: TraceVote; reason?: string; tools: string[]; traced: boolean; guess: string; at: number }
export const TRACE_BAD_REASONS = ['linhas fracas', 'desalinhado', 'foto fraca', 'cores más', 'formas tortas', 'pintura irrealista'] as const; // trace-pintura-clone-v161

/** Lição guardada para a IA aprender com o trace (bom repete, mau corrige). */
export function traceFeedbackLesson(f: TraceFeedback): { summary: string; context: string; sentiment: 'positive' | 'negative' } {
  const tools = f.tools.length ? f.tools.join(', ') : 'ferramentas básicas';
  if (f.vote === 'ok') {
    return {
      sentiment: 'positive',
      summary: `Trace BOM aprovado pelo João (${f.traced ? 'sobre foto' : 'desenho livre'}; assistente percebeu: ${f.guess}; ferramentas: ${tools}) — repetir este fluxo/ajustes em desenhos parecidos.`,
      context: 'trace-ferramentas-v157: feedback do estúdio de desenho/trace; bom = exemplo positivo para aprendizagem/Kaggle, manter opacidade/linhas/ferramentas que resultaram.',
    };
  }
  const fix = f.reason === 'linhas fracas' ? 'subir opacidade das linhas extraídas e sugerir extrair linhas antes de desenhar'
    : f.reason === 'desalinhado' ? 'ligar grelha guia e sugerir zoom/mover e auto-corrigir forma'
    : f.reason === 'foto fraca' ? 'subir opacidade da foto de referência'
    : f.reason === 'cores más' ? 'sugerir paletas por tema e conta-gotas da foto'
    : f.reason === 'formas tortas' ? 'sugerir formas por arrastar e auto-corrigir o traço'
    : f.reason === 'pintura irrealista' ? 'baixar a intensidade da pintura, amostrar a cor da foto com conta-gotas e usar clone stamp para textura real'
    : 'melhorar o fluxo do trace na próxima vez';
  return {
    sentiment: 'negative',
    summary: `Trace MAU rejeitado pelo João (${f.traced ? 'sobre foto' : 'desenho livre'}; motivo: ${f.reason || 'sem motivo'}; assistente percebeu: ${f.guess}; ferramentas: ${tools}) — da próxima: ${fix}.`,
    context: 'trace-ferramentas-v157: feedback do estúdio de desenho/trace; mau nunca treina como positivo, serve para corrigir ajustes/sugestões.',
  };
}

/** Ajuste imediato depois de um voto mau, para o próximo trace sair melhor. */
export function traceFeedbackAdjustments(f: TraceFeedback): { linesOpacity?: number; showLines?: boolean; traceOpacity?: number; grid?: boolean; hint: string } {
  if (f.vote === 'ok') return { hint: '👍 Guardado como lição: repetir este fluxo e estes ajustes.' };
  switch (f.reason) {
    case 'linhas fracas': return { linesOpacity: 0.95, showLines: true, hint: '👎 Guardado como lição. Já subi as linhas extraídas para 95% — extrai as linhas da foto e desenha por cima.' };
    case 'desalinhado': return { grid: true, hint: '👎 Guardado como lição. Liguei a grelha guia; usa zoom com 2 dedos e ✨ Auto-corrigir forma.' };
    case 'foto fraca': return { traceOpacity: 0.75, hint: '👎 Guardado como lição. Subi a foto de referência para 75% para veres melhor o que copiar.' };
    case 'cores más': return { hint: '👎 Guardado como lição. Usa as paletas por tema e o conta-gotas para apanhar a cor certa da foto.' };
    case 'formas tortas': return { hint: '👎 Guardado como lição. Experimenta as formas por arrastar (retângulo/círculo/seta) e o ✨ Auto-corrigir.' };
    case 'pintura irrealista': return { hint: '👎 Guardado como lição. Baixa a intensidade da 🎨 Pintura, apanha a cor da foto com o conta-gotas e usa o Clone para textura real.' };
    default: return { hint: '👎 Guardado como lição para melhorar o trace da próxima vez.' };
  }
}

// formas-fundos-v174: fundos da folha (sólidos e gradientes) — entram no
// Guardar/PNG/JPG porque o render pinta o fundo antes da foto/traços.
export interface TraceBackground { id: string; label: string; from: string; to: string; base: [number, number, number] }
export const TRACE_BACKGROUNDS: TraceBackground[] = [
  { id: 'paper', label: 'Papel', from: '#f7f3e8', to: '#efe6d2', base: [247, 243, 232] },
  { id: 'white', label: 'Branco', from: '#ffffff', to: '#ffffff', base: [255, 255, 255] },
  { id: 'dark', label: 'Escuro', from: '#101613', to: '#0a0f0d', base: [16, 22, 19] },
  { id: 'ceu', label: '🌤️ Céu', from: '#bae6fd', to: '#e0f2fe', base: [186, 230, 253] },
  { id: 'por-do-sol', label: '🌇 Pôr do sol', from: '#fda4af', to: '#fde68a', base: [253, 164, 175] },
  { id: 'oceano', label: '🌊 Oceano', from: '#0ea5e9', to: '#164e63', base: [14, 165, 233] },
  { id: 'floresta', label: '🌲 Floresta', from: '#14532d', to: '#052e16', base: [20, 83, 45] },
  { id: 'rosa', label: '🌸 Rosa', from: '#fbcfe8', to: '#fdf2f8', base: [251, 207, 232] },
  { id: 'neon', label: '🌃 Neon', from: '#312e81', to: '#701a75', base: [49, 46, 129] },
  { id: 'areia', label: '🏖️ Areia', from: '#fde68a', to: '#fef3c7', base: [253, 230, 138] },
  { id: 'quadricula', label: '📐 Caderno', from: '#eff6ff', to: '#dbeafe', base: [239, 246, 255] },
  { id: 'preto-quadro', label: '🖤 Quadro', from: '#27272a', to: '#09090b', base: [39, 39, 42] },
];
export const traceBackgroundById = (id: string) => TRACE_BACKGROUNDS.find((b) => b.id === id) || TRACE_BACKGROUNDS[0];
export const traceToolsVersion = 'formas-fundos-v174';
