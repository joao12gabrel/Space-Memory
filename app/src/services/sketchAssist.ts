// v119: reconhecimento local de esboço (geometria dos traços, sem gastar quota)
// + geradores de formas para o assistente de desenho. Honesto: é heurística
// local, não visão de um modelo grande; o utilizador confirma/corrige.
export interface SketchPoint { x: number; y: number }
export interface SketchStroke { points: SketchPoint[] }
export interface SketchSuggestion { id: string; label: string }
export interface SketchGuess {
  guess: string;
  confidence: number; // 0..100
  detail: string;
  suggestions: SketchSuggestion[];
  bbox: { x: number; y: number; w: number; h: number } | null;
}

export function shapePoints(kind: string, cx: number, cy: number, r: number): SketchPoint[] {
  const pts: SketchPoint[] = [];
  if (kind === 'circle') {
    for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2; pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }); }
  } else if (kind === 'square') {
    pts.push({ x: cx - r, y: cy - r }, { x: cx + r, y: cy - r }, { x: cx + r, y: cy + r }, { x: cx - r, y: cy + r }, { x: cx - r, y: cy - r });
  } else if (kind === 'triangle') {
    pts.push({ x: cx, y: cy - r }, { x: cx + r, y: cy + r * 0.8 }, { x: cx - r, y: cy + r * 0.8 }, { x: cx, y: cy - r });
  } else if (kind === 'star') {
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const rad = i % 2 === 0 ? r : r * 0.45;
      pts.push({ x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad });
    }
  } else if (kind === 'heart') {
    for (let i = 0; i <= 60; i++) {
      const t = (i / 60) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push({ x: cx + (x / 17) * r, y: cy - (y / 17) * r });
    }
  } else if (kind === 'line') {
    pts.push({ x: cx - r, y: cy }, { x: cx + r, y: cy });
  }
  return pts;
}

function dist(a: SketchPoint, b: SketchPoint) { return Math.hypot(a.x - b.x, a.y - b.y); }

function countCorners(raw: SketchPoint[]): number {
  if (raw.length < 4) return 0;
  // Densifica segmentos longos (formas perfeitas têm poucos pontos) e
  // reamostra para ~40 pontos antes de contar mudanças de direção.
  const dense: SketchPoint[] = [];
  for (let i = 0; i < raw.length - 1; i++) {
    const a = raw[i], b = raw[i + 1];
    const n = Math.max(1, Math.ceil(dist(a, b) / 0.02));
    for (let j = 0; j < n; j++) dense.push({ x: a.x + ((b.x - a.x) * j) / n, y: a.y + ((b.y - a.y) * j) / n });
  }
  dense.push(raw[raw.length - 1]);
  const step = Math.max(1, Math.floor(dense.length / 40));
  const s = dense.filter((_, i) => i % step === 0);
  let corners = 0; let lastCorner = -10;
  for (let i = 1; i < s.length - 1; i++) {
    const a1 = Math.atan2(s[i].y - s[i - 1].y, s[i].x - s[i - 1].x);
    const a2 = Math.atan2(s[i + 1].y - s[i].y, s[i + 1].x - s[i].x);
    let d = Math.abs(a2 - a1);
    if (d > Math.PI) d = Math.PI * 2 - d;
    if (d > 0.45 && i - lastCorner > 2) { corners++; lastCorner = i; }
  }
  return corners;
}

export function recognizeSketch(strokes: SketchStroke[]): SketchGuess {
  const all = strokes.flatMap((s) => s.points);
  if (all.length < 2) {
    return { guess: 'folha em branco', confidence: 0, detail: 'Desenha uma forma e eu tento adivinhar o que é.', suggestions: [{ id: 'star', label: '⭐ Começar com estrela' }, { id: 'circle', label: '⭕ Começar com círculo' }, { id: 'square', label: '⬜ Começar com quadrado' }], bbox: null };
  }
  const xs = all.map((p) => p.x), ys = all.map((p) => p.y);
  const bbox = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  const diag = Math.max(0.001, Math.hypot(bbox.w, bbox.h));
  const main = strokes.reduce((a, b) => (b.points.length > a.points.length ? b : a), strokes[0]);
  const closed = main.points.length > 3 && dist(main.points[0], main.points[main.points.length - 1]) < diag * 0.22;
  const corners = countCorners(main.points);
  const aspect = bbox.w / Math.max(0.001, bbox.h);
  // Circularidade: área do polígono vs perímetro² (círculo ≈ 0.0796).
  let area = 0, per = 0;
  for (let i = 0; i < main.points.length; i++) {
    const a = main.points[i], b = main.points[(i + 1) % main.points.length];
    area += a.x * b.y - b.x * a.y;
    if (i > 0) per += dist(main.points[i - 1], a);
  }
  const circularity = per > 0 ? Math.abs(area / 2) / (per * per) : 0;

  // v125: composições com vários traços (casa, rosto, árvore) antes da
  // forma isolada — o assistente percebe o conjunto, não só o traço maior.
  if (strokes.length >= 2) {
    const boxes = strokes.map((st) => {
      const px = st.points.map((q) => q.x), py = st.points.map((q) => q.y);
      return { x: Math.min(...px), y: Math.min(...py), w: Math.max(...px) - Math.min(...px), h: Math.max(...py) - Math.min(...py) };
    });
    const inside = boxes.filter((bx, i) => i !== strokes.indexOf(main)
      && bx.x > bbox.x + bbox.w * 0.08 && bx.y > bbox.y + bbox.h * 0.08
      && bx.x + bx.w < bbox.x + bbox.w * 0.92 && bx.y + bx.h < bbox.y + bbox.h * 0.92).length;
    const above = boxes.some((bx) => bx.y + bx.h < bbox.y + bbox.h * 0.45 && bx.w > bbox.w * 0.4);
    if (closed && circularity > 0.055 && inside >= 2) {
      return { guess: 'rosto/personagem — forma redonda com detalhes dentro', confidence: 78, detail: 'Detetei detalhes dentro da forma principal.', bbox, suggestions: [{ id: 'sparkles', label: '✨ Adicionar brilhos' }, { id: 'ground', label: '➖ Adicionar chão' }, { id: 'sun', label: '☀️ Adicionar sol' }] };
    }
    if (closed && corners >= 2 && corners <= 6 && above) {
      return { guess: 'casa — base com telhado por cima', confidence: 76, detail: 'Há uma forma por cima da base, como um telhado.', bbox, suggestions: [{ id: 'window', label: '🪟 Adicionar janela' }, { id: 'ground', label: '➖ Adicionar chão' }, { id: 'sun', label: '☀️ Adicionar sol' }] };
    }
    if (strokes.length >= 4 && bbox.w > 0.35 && bbox.h > 0.35) {
      return { guess: 'cena em construção', confidence: 58, detail: `${strokes.length} traços a formar uma cena. Posso completar o cenário.`, bbox, suggestions: [{ id: 'ground', label: '➖ Adicionar chão' }, { id: 'sun', label: '☀️ Adicionar sol' }, { id: 'sparkles', label: '✨ Adicionar brilhos' }] };
    }
  }

  if (closed && circularity > 0.065 && corners <= 3 && aspect > 0.6 && aspect < 1.6) {
    return { guess: 'círculo — pode ser sol, rosto, bola ou roda', confidence: 82, detail: 'Forma fechada e redonda detetada.', bbox, suggestions: [{ id: 'rays', label: '☀️ Adicionar raios de sol' }, { id: 'eyes', label: '😊 Adicionar olhos e sorriso' }, { id: 'petals', label: '🌸 Adicionar pétalas' }] };
  }
  if (closed && corners >= 2 && corners <= 5 && aspect > 0.55 && aspect < 1.8 && circularity <= 0.07) {
    const tri = circularity < 0.055 || bbox.h > bbox.w * 1.15;
    return tri
      ? { guess: 'triângulo — pode ser telhado, montanha ou árvore', confidence: 74, detail: 'Forma fechada com poucos cantos e altura.', bbox, suggestions: [{ id: 'house', label: '🏠 Fazer casa (base + porta)' }, { id: 'trunk', label: '🌲 Adicionar tronco' }, { id: 'ground', label: '➖ Adicionar chão' }] }
      : { guess: 'quadrado/retângulo — pode ser casa, janela ou ecrã', confidence: 76, detail: 'Forma fechada com cantos retos.', bbox, suggestions: [{ id: 'roof', label: '🏠 Adicionar telhado' }, { id: 'window', label: '🪟 Adicionar janela' }, { id: 'wheels', label: '🚗 Adicionar rodas' }] };
  }
  if (closed && corners >= 6) {
    return { guess: 'estrela ou forma com muitas pontas', confidence: 68, detail: 'Muitas mudanças de direção num traço fechado.', bbox, suggestions: [{ id: 'star', label: '⭐ Estrela perfeita por cima' }, { id: 'sparkles', label: '✨ Adicionar brilhos' }] };
  }
  if (!closed && aspect > 2.2) {
    return { guess: 'linha/horizonte — pode ser chão, mar ou estrada', confidence: 70, detail: 'Traço aberto e muito horizontal.', bbox, suggestions: [{ id: 'sun', label: '☀️ Adicionar sol' }, { id: 'house', label: '🏠 Adicionar casa' }, { id: 'ground', label: '➖ Outra linha de chão' }] };
  }
  if (!closed && aspect < 0.45) {
    return { guess: 'linha vertical — pode ser tronco, poste ou pessoa', confidence: 66, detail: 'Traço aberto e muito vertical.', bbox, suggestions: [{ id: 'canopy', label: '🌳 Adicionar copa de árvore' }, { id: 'person', label: '🧍 Completar pessoa' }] };
  }
  return { guess: 'esboço livre', confidence: 45, detail: `${strokes.length} traço(s); continua a desenhar ou usa uma forma perfeita.`, bbox, suggestions: [{ id: 'star', label: '⭐ Estrela' }, { id: 'heart', label: '❤️ Coração' }, { id: 'circle', label: '⭕ Círculo' }, { id: 'square', label: '⬜ Quadrado' }] };
}

// Extrai linhas (contornos) de uma foto para trace: Sobel simples em cinzento.
export function extractTraceLines(img: HTMLImageElement, size = 512, threshold = 42): string {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
  const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
  ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
  const src = ctx.getImageData(0, 0, size, size);
  const gray = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) gray[i] = 0.299 * src.data[i * 4] + 0.587 * src.data[i * 4 + 1] + 0.114 * src.data[i * 4 + 2];
  const out = ctx.createImageData(size, size);
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const i = y * size + x;
      const gx = -gray[i - size - 1] - 2 * gray[i - 1] - gray[i + size - 1] + gray[i - size + 1] + 2 * gray[i + 1] + gray[i + size + 1];
      const gy = -gray[i - size - 1] - 2 * gray[i - size] - gray[i - size + 1] + gray[i + size - 1] + 2 * gray[i + size] + gray[i + size + 1];
      const mag = Math.hypot(gx, gy);
      const o = i * 4;
      if (mag > threshold) { out.data[o] = 20; out.data[o + 1] = 24; out.data[o + 2] = 22; out.data[o + 3] = Math.min(255, (mag - threshold) * 2.2); }
    }
  }
  ctx.putImageData(out, 0, 0);
  return c.toDataURL('image/png');
}
export const sketchAssistVersion = 'drawing-studio-v119';
