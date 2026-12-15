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
export const sketchAssistVersion = 'drawing-studio-v128';

// v128: guia passo a passo contextual + linhas fantasma aceitáveis.
// Heurística local honesta: lê traços/referência/template e sugere o próximo
// passo pequeno; quem desenha e decide continua a ser a pessoa.
export interface DrawingGuideStep {
  id: string;
  title: string;
  instruction: string;
  why: string;
  toolTip: string;
  ghostId?: string;
  ghostLabel?: string;
  done: boolean;
}
export interface DrawingGuideContext {
  guess: SketchGuess;
  strokeCount: number;
  hasTrace: boolean;
  hasTraceLines: boolean;
  traceOpacity: number;
  compareOn: boolean;
  templateName?: string;
  prompt?: string;
}

export function buildDrawingGuide(ctx: DrawingGuideContext): DrawingGuideStep[] {
  const { guess, strokeCount, hasTrace, hasTraceLines, traceOpacity, compareOn, templateName, prompt } = ctx;
  const firstGhost = guess.suggestions[0];
  const subject = prompt?.trim() ? `“${prompt.trim()}”` : guess.guess;
  if (hasTrace) {
    return [
      { id: 'trace-observe', title: '1 · Observar a referência', instruction: hasTraceLines ? 'Olha só para as linhas principais: onde começa e acaba cada contorno?' : 'Extrai as linhas da foto para veres os contornos sem o ruído das cores.', why: 'Quem sabe o que vai seguir não se perde a meio.', toolTip: hasTraceLines ? 'Linhas extraídas ligadas' : 'Botão “Extrair linhas da foto”', done: hasTraceLines },
      { id: 'trace-opacity', title: '2 · Baixar a opacidade', instruction: traceOpacity > 0.55 ? `A foto está a ${Math.round(traceOpacity * 100)}%: baixa para 25–35% para veres o teu traço por cima.` : 'Opacidade boa: a referência guia, mas o teu desenho manda.', why: 'Com a foto forte demais copias sem perceber as formas.', toolTip: 'Slider “Imagem de referência” 25–35%', done: traceOpacity <= 0.55 },
      { id: 'trace-contours', title: '3 · Contornos grandes primeiro', instruction: strokeCount < 3 ? 'Segue só os contornos maiores, devagar, em traços longos. Detalhes vêm depois.' : 'Contornos a nascer. Completa as formas grandes antes dos detalhes pequenos.', why: 'A estrutura certa torna os detalhes fáceis.', toolTip: 'Caneta fina · suavizar traço ON', ghostId: firstGhost?.id, ghostLabel: firstGhost?.label, done: strokeCount >= 3 },
      { id: 'trace-details', title: '4 · Detalhes por zonas', instruction: 'Trabalha uma zona de cada vez (ex.: cabeça, depois corpo/fundo). Usa a linha-guia fantasma só se ajudar.', why: 'Zonas pequenas evitam erros que obrigam a recomeçar.', toolTip: 'Nova camada para detalhes', ghostId: guess.suggestions[1]?.id, ghostLabel: guess.suggestions[1]?.label, done: strokeCount >= 8 },
      { id: 'trace-check', title: '5 · Esconder e comparar', instruction: compareOn ? 'Arrasta o Antes/Depois: o que falta ou está torto aparece logo.' : 'Põe a referência a 0% ou abre Antes/Depois para veres o desenho sozinho.', why: 'O desenho tem de funcionar sem a foto por baixo.', toolTip: 'Opacidade 0% · ◐ Antes/Depois', done: compareOn },
    ];
  }
  return [
    { id: 'free-big', title: '1 · Forma grande', instruction: strokeCount === 0 ? `Começa ${templateName ? `pelo template ${templateName}: ` : ''}com a forma maior de ${subject}, leve e sem apagar.` : `Forma principal de ${subject} a nascer (${guess.confidence}% de certeza local).`, why: 'Proporção primeiro, detalhe depois — como ilustradores.', toolTip: 'Lápis · traço leve', ghostId: strokeCount === 0 ? 'circle' : undefined, ghostLabel: strokeCount === 0 ? '⭕ Círculo-guia' : undefined, done: strokeCount >= 1 },
    { id: 'free-structure', title: '2 · Estrutura', instruction: 'Marca eixos e partes: onde fica cada elemento em relação aos outros?', why: 'Evita desenho torto ou apertado num canto.', toolTip: 'Grelha guia · simetria se for rosto/objeto', ghostId: firstGhost?.id, ghostLabel: firstGhost?.label, done: strokeCount >= 3 },
    { id: 'free-contour', title: '3 · Contorno limpo', instruction: 'Passa a caneta por cima das linhas certas, em traços confiantes. A linha fantasma mostra uma opção antes de aceitares.', why: 'Contorno limpo separa esboço de desenho final.', toolTip: 'Caneta · aperfeiçoar forma', ghostId: guess.suggestions[1]?.id, ghostLabel: guess.suggestions[1]?.label, done: strokeCount >= 6 },
    { id: 'free-colour', title: '4 · Cor e sombra', instruction: 'Pinta as áreas grandes primeiro e só depois sombras/brilhos. Escolhe uma paleta do tema.', why: 'Cor por camadas dá volume sem sujar.', toolTip: 'Pincel grosso · paletas · nova camada', done: strokeCount >= 10 },
    { id: 'free-review', title: '5 · Rever afastado', instruction: 'Centra/ajusta, limpa pontinhos e olha de longe: lê-se bem em pequeno?', why: 'Se funciona em miniatura, funciona em grande.', toolTip: '⊙ Centrar e ajustar · 🧹 Limpar pontinhos', done: false },
  ];
}
export const drawingGuideVersion = 'drawing-guide-v128';

// Cantos robustos: reamostra por comprimento de arco, suaviza e procura
// picos de mudança de direção (ruído do dedo não conta como canto).
function countShapeCorners(raw: SketchPoint[]): number {
  const N = 72; const seg: number[] = []; let total = 0;
  for (let i = 1; i < raw.length; i++) { const d = dist(raw[i - 1], raw[i]); seg.push(d); total += d; }
  if (total <= 0) return 0;
  const pts: SketchPoint[] = []; let acc = 0, j = 0;
  for (let i = 0; i < N; i++) {
    const target = (i / N) * total;
    while (j < seg.length - 1 && acc + seg[j] < target) { acc += seg[j]; j++; }
    const t = seg[j] > 0 ? (target - acc) / seg[j] : 0;
    pts.push({ x: raw[j].x + (raw[j + 1].x - raw[j].x) * t, y: raw[j].y + (raw[j + 1].y - raw[j].y) * t });
  }
  const sm = pts.map((_, i) => { let x = 0, y = 0; for (let k = -2; k <= 2; k++) { const q = pts[(i + k + N) % N]; x += q.x; y += q.y; } return { x: x / 5, y: y / 5 }; });
  const turn = sm.map((_, i) => {
    const a = sm[(i - 5 + N) % N], b = sm[i], c = sm[(i + 5) % N];
    const v1 = { x: b.x - a.x, y: b.y - a.y }, v2 = { x: c.x - b.x, y: c.y - b.y };
    const m = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y);
    return m > 0 ? Math.acos(Math.min(1, Math.max(-1, (v1.x * v2.x + v1.y * v2.y) / m))) : 0;
  });
  let corners = 0, last = -99;
  const order = turn.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]);
  const taken: number[] = [];
  for (const [v, i] of order) {
    if (v < 0.72) break;
    if (taken.some((t) => Math.min(Math.abs(t - i), N - Math.abs(t - i)) < 9)) continue;
    taken.push(i); corners++; last = i;
  }
  void last;
  return corners;
}

// v150: auto-correção do último traço (linha/círculo/elipse/retângulo/
// triângulo) no mesmo lugar e tamanho. Geometria local, sem quota.
export interface AutoCorrectedShape { kind: 'line' | 'circle' | 'rectangle' | 'triangle'; label: string; points: SketchPoint[] }
export function autoCorrectStroke(raw: SketchPoint[]): AutoCorrectedShape | null {
  const pts = (raw || []).filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y));
  if (pts.length < 2) return null;
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const w = maxX - minX, h = maxY - minY, diag = Math.hypot(w, h);
  if (diag < 18) return null;
  let path = 0; for (let i = 1; i < pts.length; i++) path += dist(pts[i - 1], pts[i]);
  const first = pts[0], last = pts[pts.length - 1];
  const chord = dist(first, last);
  const closed = pts.length > 5 && chord < diag * 0.28;
  if (!closed) {
    // Linha: traço aberto quase reto (desvio pequeno face ao comprimento).
    if (path > 0 && chord / path > 0.8) {
      let a = { ...first }, b = { ...last };
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const snap = Math.round(ang / (Math.PI / 12)) * (Math.PI / 12); // múltiplos de 15°
      if (Math.abs(ang - snap) < 0.11) {
        const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, half = chord / 2;
        a = { x: cx - Math.cos(snap) * half, y: cy - Math.sin(snap) * half };
        b = { x: cx + Math.cos(snap) * half, y: cy + Math.sin(snap) * half };
      }
      return { kind: 'line', label: 'linha reta', points: [a, b] };
    }
    return null;
  }
  const corners = countShapeCorners(pts);
  let area = 0, per = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a.x * b.y - b.x * a.y; if (i > 0) per += dist(pts[i - 1], a); }
  const circularity = per > 0 ? Math.abs(area / 2) / (per * per) : 0;
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  if (corners <= 3 && circularity > 0.058) {
    const ellipse: SketchPoint[] = [];
    for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2; ellipse.push({ x: cx + Math.cos(a) * (w / 2), y: cy + Math.sin(a) * (h / 2) }); }
    return { kind: 'circle', label: Math.abs(w - h) / Math.max(w, h) < 0.18 ? 'círculo' : 'elipse', points: ellipse };
  }
  if (corners === 3 || (corners <= 4 && circularity < 0.052 && h > w * 0.75)) {
    const top = pts.reduce((a, b) => (b.y < a.y ? b : a), pts[0]);
    const apexX = Math.min(maxX - w * 0.12, Math.max(minX + w * 0.12, top.x));
    return { kind: 'triangle', label: 'triângulo', points: [{ x: apexX, y: minY }, { x: maxX, y: maxY }, { x: minX, y: maxY }, { x: apexX, y: minY }] };
  }
  return { kind: 'rectangle', label: Math.abs(w - h) / Math.max(w, h) < 0.14 ? 'quadrado' : 'retângulo', points: [{ x: minX, y: minY }, { x: maxX, y: minY }, { x: maxX, y: maxY }, { x: minX, y: maxY }, { x: minX, y: minY }] };
}
export const autoCorrectVersion = 'desenho-zoom-autocorrigir-v150';

// autocorrecao-linhas-v174: agarrar o traço às arestas reais da foto.
// Cada ponto procura a aresta mais forte num raio pequeno e desliza para
// ela (suavizado), corrigindo linhas que saíram fora do contorno. Local,
// sem quota; sem aresta perto, o ponto fica onde o João desenhou.
export function buildEdgeMapFromPixels(data: Uint8ClampedArray, w: number, h: number): Float32Array {
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  const edge = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = y * w + x;
    const gx = -gray[p - w - 1] - 2 * gray[p - 1] - gray[p + w - 1] + gray[p - w + 1] + 2 * gray[p + 1] + gray[p + w + 1];
    const gy = -gray[p - w - 1] - 2 * gray[p - w] - gray[p - w + 1] + gray[p + w - 1] + 2 * gray[p + w] + gray[p + w + 1];
    edge[p] = Math.hypot(gx, gy);
  }
  return edge;
}
export interface SnapResult { points: SketchPoint[]; moved: number; avgMove: number }
export function snapStrokeToEdges(points: SketchPoint[], edge: Float32Array, w: number, h: number, radius = 26, minEdge = 90): SnapResult {
  if (!points.length || edge.length !== w * h) return { points, moved: 0, avgMove: 0 };
  let moved = 0, totalMove = 0;
  const snapped = points.map((pt) => {
    const cx = Math.round(pt.x), cy = Math.round(pt.y);
    let best = minEdge, bx = cx, by = cy;
    for (let dy = -radius; dy <= radius; dy += 2) for (let dx = -radius; dx <= radius; dx += 2) {
      const x = cx + dx, y = cy + dy;
      if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
      const dist = Math.hypot(dx, dy); if (dist > radius) continue;
      const score = edge[y * w + x] - dist * 3.2; // aresta forte e perto ganha
      if (score > best) { best = score; bx = x; by = y; }
    }
    if (bx === cx && by === cy) return pt;
    const d = Math.hypot(bx - pt.x, by - pt.y);
    if (d < 1.5) return pt;
    moved++; totalMove += d;
    return { x: pt.x + (bx - pt.x) * 0.85, y: pt.y + (by - pt.y) * 0.85 };
  });
  // suaviza o deslize para a linha não ficar aos saltos
  const smooth = snapped.map((pt, i) => {
    const a = snapped[Math.max(0, i - 1)], b = snapped[Math.min(snapped.length - 1, i + 1)];
    return { x: (a.x + pt.x * 2 + b.x) / 4, y: (a.y + pt.y * 2 + b.y) / 4 };
  });
  return { points: smooth, moved, avgMove: moved ? totalMove / moved : 0 };
}
export const snapVersion = 'autocorrecao-linhas-v174';
