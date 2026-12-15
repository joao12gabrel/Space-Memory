// trace-ferramentas-v157: balde de tinta (flood fill), formas por arrastar,
// spray determinístico e feedback bom/mau do trace que vira lição.
import type { SketchPoint } from './sketchAssist';

export type ShapeKind = 'line' | 'rect' | 'circle' | 'triangle' | 'arrow' | 'star';
export const SHAPE_KINDS: { id: ShapeKind; label: string }[] = [
  { id: 'line', label: '╱ Linha' },
  { id: 'rect', label: '▭ Retângulo' },
  { id: 'circle', label: '◯ Círculo' },
  { id: 'triangle', label: '△ Triângulo' },
  { id: 'arrow', label: '➜ Seta' },
  { id: 'star', label: '★ Estrela' },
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
