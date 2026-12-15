// detetar-texto-logo-v170: detetar texto/logo PEQUENO (ex.: "VIP", marca de
// IA num canto) e apagá-lo preenchendo com a textura envolvente — sem blur.
// Duas fontes, sempre com prévia e confirmação do João (nunca apaga sozinho):
//  1) visão IA (OpenRouter/NVIDIA/Gemini/Gemma, chaves só no telemóvel):
//     devolve caixas do texto/logo pequeno que vê;
//  2) deteção local instantânea (sem chave/quota): componentes de alto
//     contraste nas faixas de borda/cantos agrupados em linhas tipo texto.
// A máscara de apagar é precisa (só os traços dentro da caixa, não o
// retângulo todo) e o preenchimento é o inpainting de textura real v169.
import { sendChatMessage } from './aiRouter';
import { prepareVisionDataUrl } from './imageLearning';
import type { AppSettings } from '../types/spaceMemory';

export interface DetectedMark {
  id: string;
  label: string;
  kind: 'texto' | 'logo' | 'marca';
  confidence: number;
  source: 'visao' | 'local';
  box: { x: number; y: number; w: number; h: number }; // normalizado 0..1
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Só marcas pequenas: título grande da foto não é para apagar. */
export function isSmallMarkBox(box: { w: number; h: number }): boolean {
  return box.w >= 0.015 && box.h >= 0.008 && box.w <= 0.6 && box.h <= 0.24 && box.w * box.h <= 0.11;
}

function iou(a: DetectedMark['box'], b: DetectedMark['box']): number {
  const x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h);
  if (x2 <= x1 || y2 <= y1) return 0;
  const inter = (x2 - x1) * (y2 - y1);
  return inter / (a.w * a.h + b.w * b.h - inter);
}

export function dedupeMarks(marks: DetectedMark[]): DetectedMark[] {
  const out: DetectedMark[] = [];
  for (const m of [...marks].sort((a, b) => b.confidence - a.confidence)) {
    if (!isSmallMarkBox(m.box)) continue;
    if (out.some((o) => iou(o.box, m.box) > 0.45)) continue;
    out.push(m);
    if (out.length >= 8) break;
  }
  return out;
}

/** Parse tolerante do JSON da visão (0..1 ou 0..1000, vários nomes de campo). */
export function parseVisionMarks(text: string): DetectedMark[] {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return [];
  let parsed: Record<string, unknown>;
  try { parsed = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>; } catch { return []; }
  const raw = (parsed.marks || parsed.marcas || parsed.items || parsed.textos || []) as unknown;
  if (!Array.isArray(raw)) return [];
  const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? n : NaN; };
  const marks = raw.slice(0, 16).flatMap((entry, i): DetectedMark[] => {
    if (!entry || typeof entry !== 'object') return [];
    const e = entry as Record<string, unknown>;
    const b = (e.box || e.bbox || e) as Record<string, unknown>;
    let x = num(b.x ?? b.xmin), y = num(b.y ?? b.ymin), w = num(b.w ?? b.width), h = num(b.h ?? b.height);
    const x2 = num(b.xmax ?? b.x2), y2 = num(b.ymax ?? b.y2);
    if (Number.isNaN(w) && !Number.isNaN(x2)) w = x2 - x;
    if (Number.isNaN(h) && !Number.isNaN(y2)) h = y2 - y;
    if ([x, y, w, h].some(Number.isNaN)) return [];
    if (Math.max(x, y, w, h) > 1.5) { x /= 1000; y /= 1000; w /= 1000; h /= 1000; }
    const box = { x: clamp01(x), y: clamp01(y), w: clamp01(w), h: clamp01(h) };
    if (!isSmallMarkBox(box)) return [];
    const confidence = Math.max(0, Math.min(1, num(e.confidence ?? e.confianca) || 0.7));
    if (confidence < 0.35) return [];
    const kindRaw = String(e.kind || e.tipo || 'texto').toLowerCase();
    const kind: DetectedMark['kind'] = kindRaw.includes('logo') ? 'logo' : kindRaw.includes('marca') || kindRaw.includes('watermark') ? 'marca' : 'texto';
    const label = String(e.label || e.text || e.texto || e.nome || '').replace(/\s+/g, ' ').trim().slice(0, 40) || (kind === 'logo' ? 'logo' : 'texto pequeno');
    return [{ id: `visao-${i}-${label}`, label, kind, confidence, source: 'visao', box }];
  });
  return dedupeMarks(marks);
}

/**
 * Deteção local: traços de alto contraste nas faixas de borda (onde logos e
 * textos pequenos vivem), agrupados em linhas. É candidata, não certeza —
 * a prévia deixa o João escolher o que apagar.
 */
export function detectMarksLocal(px: Uint8ClampedArray, w: number, h: number): DetectedMark[] {
  if (w < 40 || h < 40) return [];
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) gray[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
  const inBand = (x: number, y: number) => y < h * 0.26 || y > h * 0.74 || x < w * 0.2 || x > w * 0.8;
  // Arestas fortes (Sobel simples) só nas faixas de borda.
  const edge = new Uint8Array(w * h);
  const mags: number[] = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (!inBand(x, y)) continue;
    const i = y * w + x;
    const gx = gray[i + 1] - gray[i - 1];
    const gy = gray[i + w] - gray[i - w];
    const m = Math.abs(gx) + Math.abs(gy);
    if (m > 70) { edge[i] = 1; mags.push(m); }
  }
  if (!mags.length) return [];
  // Componentes ligados de aresta = traços/letras.
  const seen = new Uint8Array(w * h);
  interface Comp { x1: number; y1: number; x2: number; y2: number; n: number }
  const comps: Comp[] = [];
  const stack = new Int32Array(w * h);
  for (let s = 0; s < w * h; s++) {
    if (!edge[s] || seen[s]) continue;
    let sp = 0; stack[sp++] = s; seen[s] = 1;
    let x1 = w, y1 = h, x2 = 0, y2 = 0, n = 0;
    while (sp > 0) {
      const idx = stack[--sp]; n++;
      const x = idx % w, y = (idx / w) | 0;
      if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const nb = ny * w + nx;
        if (edge[nb] && !seen[nb]) { seen[nb] = 1; stack[sp++] = nb; }
      }
    }
    const cw = x2 - x1 + 1, ch = y2 - y1 + 1;
    // Traço tipo letra/logo pequeno: nem ruído de 1px nem objeto da cena.
    if (n >= 6 && ch >= Math.max(6, h * 0.012) && ch <= h * 0.16 && cw >= 3 && cw <= w * 0.3 && n / (cw * ch) >= 0.06) {
      comps.push({ x1, y1, x2, y2, n });
    }
  }
  if (!comps.length) return [];
  // Agrupar traços da mesma linha (centros Y próximos, pouca distância X).
  comps.sort((a, b) => a.y1 - b.y1 || a.x1 - b.x1);
  const used = new Uint8Array(comps.length);
  const marks: DetectedMark[] = [];
  for (let i = 0; i < comps.length; i++) {
    if (used[i]) continue;
    const group = [comps[i]]; used[i] = 1;
    let grew = true;
    while (grew) {
      grew = false;
      const gy1 = Math.min(...group.map((c) => c.y1)), gy2 = Math.max(...group.map((c) => c.y2));
      const gh = Math.max(8, gy2 - gy1 + 1);
      const gx1 = Math.min(...group.map((c) => c.x1)), gx2 = Math.max(...group.map((c) => c.x2));
      for (let j = 0; j < comps.length; j++) {
        if (used[j]) continue;
        const c = comps[j];
        const cy = (c.y1 + c.y2) / 2;
        const sameLine = cy >= gy1 - gh * 0.4 && cy <= gy2 + gh * 0.4;
        const nearX = c.x1 <= gx2 + gh * 2.2 && c.x2 >= gx1 - gh * 2.2;
        if (sameLine && nearX) { group.push(c); used[j] = 1; grew = true; }
      }
    }
    const x1 = Math.min(...group.map((c) => c.x1)), x2 = Math.max(...group.map((c) => c.x2));
    const y1 = Math.min(...group.map((c) => c.y1)), y2 = Math.max(...group.map((c) => c.y2));
    const bw = x2 - x1 + 1, bh = y2 - y1 + 1;
    const box = { x: x1 / w, y: y1 / h, w: bw / w, h: bh / h };
    if (!isSmallMarkBox(box)) continue;
    const strokes = group.length;
    const edgeDensity = group.reduce((a, c) => a + c.n, 0) / Math.max(1, bw * bh);
    // Texto = vários traços alinhados; logo = 1 traço compacto num canto.
    const inCorner = (box.x < 0.3 || box.x + box.w > 0.7) && (box.y < 0.3 || box.y + box.h > 0.7);
    const isTextLine = strokes >= 3 && bw >= bh * 1.4;
    const isLogo = strokes <= 2 && inCorner && edgeDensity >= 0.1;
    if (!isTextLine && !isLogo) continue;
    const confidence = Math.min(0.85, 0.45 + Math.min(0.25, strokes * 0.04) + (inCorner ? 0.1 : 0));
    marks.push({
      id: `local-${marks.length}-${Math.round(box.x * 100)}-${Math.round(box.y * 100)}`,
      label: isTextLine ? 'texto pequeno (local)' : 'logo/marca (local)',
      kind: isTextLine ? 'texto' : 'logo',
      confidence, source: 'local', box,
    });
  }
  return dedupeMarks(marks);
}

/**
 * Máscara precisa dos traços dentro das caixas: píxel que difere muito do
 * fundo local estimado (média larga à volta) é traço de letra/logo. Assim
 * apaga só as letras e o inpainting copia a textura envolvente real.
 */
export function buildMarkMask(px: Uint8ClampedArray, w: number, h: number, marks: DetectedMark[]): { mask: Uint8Array; coverage: number } {
  const mask = new Uint8Array(w * h);
  if (!marks.length) return { mask, coverage: 0 };
  // Imagem integral para média local rápida.
  const iw = w + 1;
  const integral = new Float64Array(iw * (h + 1) * 3);
  for (let y = 0; y < h; y++) {
    let sr = 0, sg = 0, sb = 0;
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      sr += px[p]; sg += px[p + 1]; sb += px[p + 2];
      const o = ((y + 1) * iw + (x + 1)) * 3;
      const above = (y * iw + (x + 1)) * 3;
      integral[o] = integral[above] + sr;
      integral[o + 1] = integral[above + 1] + sg;
      integral[o + 2] = integral[above + 2] + sb;
    }
  }
  const localMean = (x: number, y: number, r: number): [number, number, number] => {
    const x1 = Math.max(0, x - r), y1 = Math.max(0, y - r);
    const x2 = Math.min(w, x + r + 1), y2 = Math.min(h, y + r + 1);
    const n = Math.max(1, (x2 - x1) * (y2 - y1));
    const corner = (cx: number, cy: number, ch: number) => integral[(cy * iw + cx) * 3 + ch];
    return [0, 1, 2].map((ch) => (corner(x2, y2, ch) - corner(x1, y2, ch) - corner(x2, y1, ch) + corner(x1, y1, ch)) / n) as [number, number, number];
  };
  let masked = 0;
  for (const mark of marks) {
    const bx1 = Math.max(0, Math.floor(mark.box.x * w) - 2);
    const by1 = Math.max(0, Math.floor(mark.box.y * h) - 2);
    const bx2 = Math.min(w - 1, Math.ceil((mark.box.x + mark.box.w) * w) + 2);
    const by2 = Math.min(h - 1, Math.ceil((mark.box.y + mark.box.h) * h) + 2);
    const r = Math.max(6, Math.round((by2 - by1) * 0.9));
    const boxArea = Math.max(1, (bx2 - bx1 + 1) * (by2 - by1 + 1));
    const candidate = new Uint8Array(w * h);
    let cand = 0;
    for (let y = by1; y <= by2; y++) for (let x = bx1; x <= bx2; x++) {
      const i = y * w + x; const p = i * 4;
      if (px[p + 3] < 16) continue;
      const [mr, mg, mb] = localMean(x, y, r);
      const diff = Math.abs(px[p] - mr) + Math.abs(px[p + 1] - mg) + Math.abs(px[p + 2] - mb);
      if (diff > 95) { candidate[i] = 1; cand++; }
    }
    // Se a segmentação falhar (quase nada ou quase tudo), apagar a caixa
    // pequena inteira com textura real continua melhor que deixar o logo.
    const useWholeBox = cand < boxArea * 0.01 || cand > boxArea * 0.72;
    for (let y = by1; y <= by2; y++) for (let x = bx1; x <= bx2; x++) {
      const i = y * w + x;
      if ((useWholeBox || candidate[i]) && !mask[i]) { mask[i] = 1; masked++; }
    }
  }
  return { mask, coverage: masked / Math.max(1, w * h) };
}

/** Visão IA: só texto/logo pequeno, caixas 0-1000. Sem chave = erro honesto. */
export async function detectMarksWithVision(params: {
  settings: AppSettings;
  dataUrl: string;
  onStatus?: (status: string) => void;
}): Promise<{ marks: DetectedMark[]; providerLabel: string }> {
  const { settings, onStatus } = params;
  const dataUrl = await prepareVisionDataUrl(params.dataUrl, 1280);
  onStatus?.('A visão IA está a procurar texto/logo pequeno…');
  const result = await sendChatMessage({
    prompt: [
      'Procura APENAS texto pequeno, logos, marcas de água ou assinaturas sobrepostos nesta imagem (ex.: "VIP" num canto, logo de IA, copyright).',
      'NÃO incluas: título grande da cena, texto que faz parte do objeto fotografado (matrícula, placa de rua, roupa), nem o sujeito principal.',
      'Responde APENAS com JSON válido, sem markdown, neste formato:',
      '{"marks":[{"label":"VIP","kind":"texto","confidence":0.9,"box":{"x":20,"y":880,"w":120,"h":60}}]}',
      'Caixas x/y/w/h em escala 0-1000, justas ao texto/logo. Se não houver nenhum, responde {"marks":[]}. Não inventes.',
    ].join('\n'),
    history: [],
    attachments: [{
      id: `marks_${Date.now()}`,
      name: 'detetar-texto-logo.jpg',
      kind: 'image',
      mimeType: dataUrl.startsWith('data:image/png') ? 'image/png' : dataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg',
      size: Math.round(dataUrl.length * 0.75),
      dataUrl,
    }],
    rules: [],
    lessons: [],
    settings: { ...settings, providerPreference: 'auto', reasoningMode: 'medium', webSearchEnabled: false },
    onStatus,
    visionJsonOnly: true,
  });
  return { marks: parseVisionMarks(result.content), providerLabel: result.providerLabel };
}
