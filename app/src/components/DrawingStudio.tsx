import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Brush, Copy, Download, Eraser, Eye, EyeOff, Hand, Highlighter, Layers, Maximize2, Minimize2, PaintBucket, Paintbrush, Palette, PenTool, Pencil, Plus, Redo2, Save, Shapes, SprayCan, Trash2, Type, Undo2, Upload, X, ZoomIn, ZoomOut } from 'lucide-react';
import { autoCorrectStroke, buildDrawingGuide, buildEdgeMapFromPixels, extractTraceLines, recognizeSketch, shapePoints, snapStrokeToEdges, type SketchPoint } from '../services/sketchAssist'; // autocorrecao-linhas-v174 // desenho-zoom-autocorrigir-v150
import { DRAWING_SKILL_ID, loadSkills } from '../services/skills';
import { CANVAS_TEMPLATES, type CanvasTemplate } from '../services/studioTemplates';
import { SHAPE_KINDS, TRACE_BACKGROUNDS, floodFillMask, shapeDragPoints, sprayDots, traceBackgroundById, traceFeedbackAdjustments, type ShapeKind, type TraceFeedback } from '../services/traceTools'; // formas-fundos-v174 // trace-ferramentas-v157
import type { AppSettings } from '../types/spaceMemory';
import { improveSvgWithAi, smoothSvgPathD } from '../services/svgAi'; // svg-ia-vetorizar-v159
import { cloneOffset, nearestStrokeIndex, realisticPaintPixels, recolorStrokes } from '../services/tracePaint'; // trace-pintura-clone-v161
import { EFFECT_CATEGORIES, GALLERY_EFFECTS, applyEffectToDataUrl, type EffectCategory, type EffectOptions, type GalleryEffect } from '../services/effectsGallery'; // efeitos-avancados-v174 // efeitos-galeria-meta-v173
import { ConfirmDialog } from './ConfirmDialog';
import { loadFavoriteStyles, recordFavoriteUse, saveFavoriteStyles, upsertFavoriteStyle, type FavoriteStyle } from '../services/favoriteStyles'; // estilos-favoritos-v181
import { inspectUpload } from '../services/uploadGuard'; // bloqueio-apk-executaveis-uploads-sandbox-v244

type ActiveTool = Tool | 'none'; // trace-desfazer-topo-pintura-desativada-v178
type Tool = 'pencil' | 'pen' | 'brush' | 'marker' | 'spray' | 'fill' | 'paint' | 'clone' | 'recolor' | 'shape' | 'text' | 'eraser' | 'picker' | 'hand'; // trace-pintura-clone-v161
interface Stroke { tool: Tool; color: string; size: number; points: SketchPoint[]; filled?: boolean; fillMask?: string; text?: string; cloneFrom?: SketchPoint }
type TraceBlend = 'source-over' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten' | 'soft-light' | 'difference';
const TRACE_BLENDS: { value: TraceBlend; label: string }[] = [
  { value: 'source-over', label: 'Normal' }, { value: 'multiply', label: 'Multiplicar' },
  { value: 'screen', label: 'Ecrã' }, { value: 'overlay', label: 'Sobrepor' },
  { value: 'darken', label: 'Escurecer' }, { value: 'lighten', label: 'Clarear' },
  { value: 'soft-light', label: 'Luz suave' }, { value: 'difference', label: 'Diferença' },
]; // trace-mistura-ferramenta-v160
interface DrawLayer { id: string; name: string; visible: boolean; opacity: number; strokes: Stroke[]; blend?: TraceBlend }
// trace-sem-camadas-imagem-v156: camadas de imagem só no editor de foto, não no trace.

const FORMATS = { square: { label: '⬜ Quadrado', w: 1024, h: 1024 }, landscape: { label: '▭ Paisagem 16:9', w: 1280, h: 720 }, portrait: { label: '▯ Vertical 9:16', w: 720, h: 1280 } } as const;
type FormatKey = keyof typeof FORMATS;
const COLORS = ['#111827', '#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#ffffff'];
const uid = () => `layer_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
// v150: nunca deixar um traço null/inválido entrar no render (erro 'tool').
const validStroke = (s: Stroke | null | undefined): s is Stroke => !!s && Array.isArray(s.points) && s.points.length > 0 && s.points.every((q) => q && Number.isFinite(q.x) && Number.isFinite(q.y));

export interface DrawingSavePayload { dataUrl: string; guess: string; originalUrl?: string; traced: boolean; width: number; height: number; feedback?: TraceFeedback }
export type { TraceFeedback };

export const DrawingStudio: React.FC<{
  initialTraceUrl?: string;
  initialPrompt?: string;
  onClose: () => void;
  onSave: (p: DrawingSavePayload) => void;
  onFeedback?: (f: TraceFeedback) => void;
  settings?: AppSettings; // svg-ia-vetorizar-v159: chaves só no telemóvel
}> = ({ initialTraceUrl, initialPrompt, onClose, onSave, onFeedback, settings }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [format, setFormat] = useState<FormatKey>('square');
  const W = FORMATS[format].w; const H = FORMATS[format].h;
  const [wide, setWide] = useState(false);
  const drawingRef = useRef<Stroke | null>(null);
  const [tool, setTool] = useState<ActiveTool>('pencil'); // ux-telemovel-ecra-pequeno-v349: abre com lápis ativo (tocar outra vez desativa, v178)
  const [color, setColor] = useState('#111827');
  const [sizes, setSizes] = useState<Record<'pencil'|'pen'|'brush'|'marker'|'spray'|'fill'|'paint'|'clone'|'shape'|'text'|'eraser', number>>({ pencil: 6, pen: 8, brush: 14, marker: 16, spray: 34, fill: 8, paint: 8, clone: 42, shape: 8, text: 44, eraser: 24 });
  const size = tool === 'none' || tool === 'picker' || tool === 'hand' || tool === 'recolor' ? sizes.pen : sizes[tool];
  const setSize = (v: number) => setSizes((p) => ({ ...p, [tool === 'none' || tool === 'picker' || tool === 'hand' || tool === 'recolor' ? 'pen' : tool]: v }));
  const toolLabel = tool === 'none' ? 'Nenhuma ferramenta ativa' : tool === 'pencil' ? 'Lápis' : tool === 'brush' ? 'Pincel' : tool === 'marker' ? 'Marcador' : tool === 'spray' ? 'Spray' : tool === 'fill' ? 'Balde de tinta' : tool === 'paint' ? 'Pintura realista' : tool === 'clone' ? 'Clone stamp' : tool === 'recolor' ? 'Recolorir traço' : tool === 'shape' ? 'Forma' : tool === 'text' ? 'Texto' : tool === 'eraser' ? 'Borracha' : tool === 'hand' ? 'Mover' : 'Caneta';
  const [shapeKind, setShapeKind] = useState<ShapeKind>('rect'); // trace-ferramentas-v157
  const [shapeFilled, setShapeFilled] = useState(false);
  const [textValue, setTextValue] = useState('');
  const [traceFeedback, setTraceFeedback] = useState<TraceFeedback | null>(null);
  const shapeStartRef = useRef<SketchPoint | null>(null);
  const fillImgCache = useRef(new Map<string, HTMLImageElement>());
  const [bg, setBg] = useState<string>('paper'); // formas-fundos-v174
  const [autoSnap, setAutoSnap] = useState(true); // autocorrecao-linhas-v174
  const edgeMapRef = useRef<{ key: string; edge: Float32Array } | null>(null);
  const [layers, setLayers] = useState<DrawLayer[]>([{ id: uid(), name: 'Camada 1', visible: true, opacity: 1, strokes: [] }]);
  const [activeLayer, setActiveLayer] = useState(0);
  // Histórico por snapshots (camadas+camada ativa+formato): desfazer/refazer
  // volta à camada certa e cobre recolorir/centrar/limpar/camadas/simetria,
  // não só "último traço da camada ativa".
  interface DrawSnapshot { layers: DrawLayer[]; activeLayer: number; format: FormatKey }
  const [past, setPast] = useState<DrawSnapshot[]>([]);
  const [future, setFuture] = useState<DrawSnapshot[]>([]);
  const preStrokeRef = useRef<DrawSnapshot | null>(null);
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const savedSignatureRef = useRef('');
  const [traceUrl, setTraceUrl] = useState(initialTraceUrl || '');
  const [traceOpacity, setTraceOpacity] = useState(0.35);
  const [traceLinesUrl, setTraceLinesUrl] = useState('');
  const [showTraceLines, setShowTraceLines] = useState(false);
  const [compare, setCompare] = useState(50);
  const [showCompare, setShowCompare] = useState(false);
  const [linesOpacity, setLinesOpacity] = useState(0.85);
  const [traceBlend, setTraceBlend] = useState<TraceBlend>('source-over'); // trace-mistura-ferramenta-v160
  const [linesFollowTool, setLinesFollowTool] = useState(true); // linhas no estilo da ferramenta ativa
  // v151: guardar/descarregar inclui a foto como se vê (antes saía papel branco).
  const [includeTrace, setIncludeTrace] = useState(!!initialTraceUrl); // desenho-guardar-com-foto-v151
  const [notice, setNotice] = useState('');
  const [exporting, setExporting] = useState(''); // trace-download-guardar-v156: feedback visível no topo
  const [aiSvg, setAiSvg] = useState(''); // svg-ia-vetorizar-v159
  const [aiSvgProvider, setAiSvgProvider] = useState('');
  const [aiSvgBusy, setAiSvgBusy] = useState(false);
  const [paintStrength, setPaintStrength] = useState(0.72); // trace-pintura-clone-v161
  const [cloneSource, setCloneSource] = useState<SketchPoint | null>(null);
  const [cloneArming, setCloneArming] = useState(false);
  const [aiPaint, setAiPaint] = useState('');
  const [aiPaintProvider, setAiPaintProvider] = useState('');
  const [aiPaintBusy, setAiPaintBusy] = useState(false);
  const [effectCategory, setEffectCategory] = useState<EffectCategory>('para-ti'); // efeitos-galeria-meta-v173
  const [effectIntensity, setEffectIntensity] = useState(100);
  const [effectOpts, setEffectOpts] = useState<Required<Omit<EffectOptions, 'intensity'>>>({ light: 0, contrast: 0, saturation: 0, warmth: 0, split: 0.5 }); // efeitos-avancados-v174
  const [favoriteStyles, setFavoriteStyles] = useState<FavoriteStyle[]>(() => loadFavoriteStyles()); // estilos-favoritos-v181
  const [lastEffect, setLastEffect] = useState<GalleryEffect | null>(null); // estilos-favoritos-v181
  const [effectBusy, setEffectBusy] = useState('');
  const [aiEffect, setAiEffect] = useState('');
  const [originalTraceUrl] = useState(initialTraceUrl || '');
  const [ghost, setGhost] = useState<{ label: string; strokes: Stroke[] } | null>(null);
  const [guideStep, setGuideStep] = useState(0);
  const [smooth, setSmooth] = useState(true);
  const [symmetry, setSymmetry] = useState(false);
  const [grid, setGrid] = useState(false);
  const [template, setTemplate] = useState<CanvasTemplate | null>(null);
  const [showGuide, setShowGuide] = useState(true);
  const [gentle, setGentle] = useState(() => { try { return localStorage.getItem('sm_sketch_suggestions_v121') !== 'off'; } catch { return true; } });
  const [snoozeUntil, setSnoozeUntil] = useState(0);
  const [idle, setIdle] = useState(false);
  const [drawingNow, setDrawingNow] = useState(false);
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 }); // zoom/pan v150
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{ dist: number; mid: { x: number; y: number }; view: { scale: number; x: number; y: number } } | null>(null);
  const panRef = useRef<{ x: number; y: number } | null>(null);
  const suppressDrawRef = useRef(false);
  const clampView = (v: { scale: number; x: number; y: number }) => { const scale = Math.min(4, Math.max(1, v.scale)); const lim = scale <= 1 ? 0 : 700; return { scale, x: Math.min(lim, Math.max(-lim, v.x)), y: Math.min(lim, Math.max(-lim, v.y)) }; };
  const zoomBy = (f: number) => setView((v) => clampView({ ...v, scale: v.scale * f }));
  const idleTimer = useRef<number | null>(null);
  const traceImgRef = useRef<HTMLImageElement | null>(null);
  const traceSrcRef = useRef(''); // desenho-guardar-final-v153: foto certa, nunca uma antiga
  const exportingRef = useRef(false);
  const linesImgRef = useRef<HTMLImageElement | null>(null);
  const [, force] = useState(0);

  const allStrokes = useMemo(() => layers.filter((l) => l.visible).flatMap((l) => (l.strokes || []).filter(validStroke).filter((s) => !['eraser', 'fill', 'paint', 'clone', 'text', 'spray'].includes(s.tool))), [layers]);
  const guess = useMemo(() => recognizeSketch(allStrokes.map((s) => ({ points: s.points.map((p) => ({ x: p.x / W, y: p.y / H })) }))), [allStrokes]);
  // trace-guardar-exato-v158: spray/balde/texto também são conteúdo visível
  // (allStrokes exclui-os só para o reconhecimento de formas). E se a foto
  // está visível na folha sem traços de caneta por cima, Guardar/PNG/JPG
  // inclui a foto na opacidade atual — exatamente como se vê, nunca bloqueia
  // com "folha vazia" tendo a foto à frente dos olhos.
  const visibleStrokes = useMemo(() => layers.filter((l) => l.visible).flatMap((l) => (l.strokes || []).filter(validStroke)), [layers]);
  const photoVisible = !!traceUrl && traceOpacity > 0;
  // includeTrace=false é absoluto: a foto nunca entra na exportação,
  // mesmo sem traços (antes entrava sozinha e Guardar incluía a foto).
  const exportWithPhoto = photoVisible && includeTrace;

  const cloneLayers = (ls: DrawLayer[]): DrawLayer[] => ls.map((l) => ({
    ...l,
    strokes: (l.strokes || []).filter(validStroke).map((st) => ({ ...st, points: st.points.map((q) => ({ ...q })), cloneFrom: st.cloneFrom ? { ...st.cloneFrom } : undefined })),
  }));
  const snapshotNow = (): DrawSnapshot => ({ layers: cloneLayers(layers), activeLayer, format });
  const commit = (nextLayers: DrawLayer[], nextActive = activeLayer, nextFormat: FormatKey = format) => {
    setPast((p) => [...p.slice(-49), snapshotNow()]);
    setFuture([]);
    setLayers(nextLayers);
    setActiveLayer(Math.max(0, Math.min(nextActive, nextLayers.length - 1)));
    if (nextFormat !== format) setFormat(nextFormat);
  };
  const applySnapshot = (snap: DrawSnapshot) => {
    setLayers(cloneLayers(snap.layers));
    setActiveLayer(Math.max(0, Math.min(snap.activeLayer, snap.layers.length - 1)));
    setFormat(snap.format);
  };

  // Máscaras raster (balde/pintura) acompanham transformações uniformes.
  const transformFillMask = (dataUrl: string, scale: number, ox: number, oy: number, w: number, h: number): Promise<string> =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) { resolve(dataUrl); return; }
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, ox, oy, img.naturalWidth * scale, img.naturalHeight * scale);
        resolve(c.toDataURL('image/png'));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  const transformStrokesUniform = async (ls: DrawLayer[], scale: number, ox: number, oy: number, w: number, h: number): Promise<DrawLayer[]> => {
    const out: DrawLayer[] = [];
    for (const l of ls) {
      const strokes: Stroke[] = [];
      for (const st of (l.strokes || []).filter(validStroke)) {
        strokes.push({
          ...st,
          size: Math.max(1, st.size * scale),
          points: st.points.map((q) => ({ x: q.x * scale + ox, y: q.y * scale + oy })),
          cloneFrom: st.cloneFrom ? { x: st.cloneFrom.x * scale + ox, y: st.cloneFrom.y * scale + oy } : undefined,
          fillMask: st.fillMask ? await transformFillMask(st.fillMask, scale, ox, oy, w, h) : undefined,
        });
      }
      out.push({ ...l, strokes });
    }
    return out;
  };

  const render = useCallback((forExport = false, target?: HTMLCanvasElement | null, withPhoto?: boolean) => {
    const canvas = target || canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    const bgDef = traceBackgroundById(bg); // formas-fundos-v174
    const grad = ctx.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, bgDef.from); grad.addColorStop(1, bgDef.to);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    if (bg === 'quadricula') { ctx.save(); ctx.strokeStyle = 'rgba(59,130,246,0.28)'; ctx.lineWidth = 2; for (let gx = 64; gx < W; gx += 64) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); } for (let gy = 64; gy < H; gy += 64) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); } ctx.restore(); }
    const drawContain = (img: HTMLImageElement | null, alpha: number, blend: TraceBlend = 'source-over') => {
      if (!img || !img.complete || !img.naturalWidth) return;
      const scale = Math.min(W / img.naturalWidth, H / img.naturalHeight); // contain: foto inteira, sem cortar
      const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
      ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = blend; ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); ctx.restore();
    };
    if (traceUrl && (forExport ? (withPhoto ?? includeTrace) : !showCompare && !(exportingRef.current && !includeTrace))) drawContain(traceImgRef.current, traceOpacity, traceBlend);
    if (showTraceLines && traceLinesUrl && !forExport && !exportingRef.current) {
      // trace-mistura-ferramenta-v160: as linhas extraídas seguem a ferramenta
      // ativa — lápis fino/cinzento, caneta firme, pincel grosso/suave,
      // marcador translúcido largo, spray pontilhado.
      const img = linesImgRef.current;
      if (img && img.complete && img.naturalWidth && linesFollowTool && ['pencil','pen','brush','marker','spray'].includes(tool)) {
        const off = document.createElement('canvas'); off.width = W; off.height = H;
        const octx = off.getContext('2d');
        if (octx) {
          const scale = Math.min(W / img.naturalWidth, H / img.naturalHeight); // contain: foto inteira, sem cortar
          const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
          octx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
          octx.globalCompositeOperation = 'source-in';
          octx.fillStyle = tool === 'pencil' ? '#4b5563' : color;
          octx.fillRect(0, 0, W, H);
          const style = tool === 'pencil' ? { alpha: 0.55, blur: 0, spread: 0 }
            : tool === 'brush' ? { alpha: 0.5, blur: 6, spread: 5 }
            : tool === 'marker' ? { alpha: 0.38, blur: 1, spread: 7 }
            : tool === 'spray' ? { alpha: 0.3, blur: 2, spread: 10 }
            : { alpha: 0.95, blur: 0, spread: 1 };
          ctx.save();
          ctx.globalAlpha = linesOpacity * style.alpha;
          if (style.blur) { ctx.shadowColor = tool === 'pencil' ? '#4b5563' : color; ctx.shadowBlur = style.blur; }
          ctx.drawImage(off, 0, 0);
          if (style.spread > 1) {
            ctx.globalAlpha = linesOpacity * style.alpha * 0.55;
            for (const [dx, dy] of [[-style.spread,0],[style.spread,0],[0,-style.spread],[0,style.spread]] as const) ctx.drawImage(off, dx, dy);
          }
          ctx.restore();
        }
      } else {
        drawContain(linesImgRef.current, linesOpacity, traceBlend === 'source-over' ? 'multiply' : traceBlend);
      }
    }
    if (template && showGuide && !forExport && !exportingRef.current) {
      ctx.save(); ctx.strokeStyle = 'rgba(56,189,248,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
      for (const [x1, y1, x2, y2] of template.lines) { ctx.beginPath(); ctx.moveTo(x1 * W, y1 * H); ctx.lineTo(x2 * W, y2 * H); ctx.stroke(); }
      for (const [cx, cy, r] of template.circles) { ctx.beginPath(); ctx.arc(cx * W, cy * H, r * Math.min(W, H), 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }
    for (const layer of layers) {
      if (!layer.visible) continue;
      const off = document.createElement('canvas'); off.width = W; off.height = H;
      const octx = off.getContext('2d'); if (!octx) continue;
      for (const stroke of layer.strokes || []) {
        if (!validStroke(stroke)) continue;
        if (stroke.tool === 'clone' && stroke.cloneFrom) {
          // Clone stamp v161: copia píxeis reais da foto (origem deslocada).
          const img = traceImgRef.current;
          if (img && img.complete && img.naturalWidth) {
            const off2 = cloneOffset(stroke.points[0], stroke.cloneFrom);
            const sc = Math.min(W / img.naturalWidth, H / img.naturalHeight); // contain
            const iw = img.naturalWidth * sc, ih = img.naturalHeight * sc;
            const r = Math.max(6, stroke.size / 2);
            let lastPt: SketchPoint | null = null;
            for (const pt of stroke.points) {
              if (lastPt && Math.hypot(pt.x - lastPt.x, pt.y - lastPt.y) < r * 0.45) continue;
              lastPt = pt;
              octx.save();
              octx.beginPath(); octx.arc(pt.x, pt.y, r, 0, Math.PI * 2); octx.clip();
              octx.globalAlpha = 0.96;
              octx.drawImage(img, (W - iw) / 2 + off2.x, (H - ih) / 2 + off2.y, iw, ih);
              octx.restore();
            }
          }
          continue;
        }
        if ((stroke.tool === 'fill' || stroke.tool === 'paint') && stroke.fillMask) {
          let img = fillImgCache.current.get(stroke.fillMask);
          if (img) { fillImgCache.current.delete(stroke.fillMask); fillImgCache.current.set(stroke.fillMask, img); } // LRU
          if (!img) { img = new Image(); img.onload = () => render(); img.src = stroke.fillMask; fillImgCache.current.set(stroke.fillMask, img);
            while (fillImgCache.current.size > 48) { const oldest = fillImgCache.current.keys().next().value as string | undefined; if (!oldest || oldest === stroke.fillMask) break; fillImgCache.current.delete(oldest); } }
          if (img.complete && img.naturalWidth) { octx.save(); octx.globalAlpha = stroke.tool === 'paint' ? 0.97 : 0.85; octx.drawImage(img, 0, 0, W, H); octx.restore(); }
          continue;
        }
        if (stroke.tool === 'spray') {
          octx.save(); octx.fillStyle = stroke.color; octx.globalAlpha = 0.5;
          const r = Math.max(1.2, stroke.size * 0.06);
          for (const pt of stroke.points) { octx.beginPath(); octx.arc(pt.x, pt.y, r, 0, Math.PI * 2); octx.fill(); }
          octx.restore(); continue;
        }
        if (stroke.tool === 'text' && stroke.text) {
          octx.save(); octx.fillStyle = stroke.color; octx.font = `800 ${Math.max(14, stroke.size)}px system-ui, sans-serif`; octx.textBaseline = 'middle';
          octx.fillText(stroke.text, stroke.points[0].x, stroke.points[0].y); octx.restore(); continue;
        }
        octx.save();
        octx.lineCap = 'round'; octx.lineJoin = 'round';
        octx.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over';
        octx.strokeStyle = stroke.color;
        octx.lineWidth = stroke.tool === 'pencil' ? Math.max(1, stroke.size * 0.45) : stroke.tool === 'brush' ? stroke.size * 2.4 : stroke.tool === 'marker' ? stroke.size * 1.8 : stroke.size;
        octx.globalAlpha = stroke.tool === 'pencil' ? 0.75 : stroke.tool === 'brush' ? 0.55 : stroke.tool === 'marker' ? 0.38 : 1;
        if (stroke.tool === 'marker') octx.lineCap = 'butt';
        if (stroke.tool === 'brush') { octx.shadowColor = stroke.color; octx.shadowBlur = stroke.size * 1.6; }
        octx.beginPath();
        stroke.points.forEach((p, i) => (i === 0 ? octx.moveTo(p.x, p.y) : octx.lineTo(p.x, p.y)));
        if (stroke.points.length === 1) octx.lineTo(stroke.points[0].x + 0.1, stroke.points[0].y + 0.1);
        if (stroke.filled) { octx.closePath(); octx.globalAlpha = 0.35; octx.fillStyle = stroke.color; octx.fill(); octx.globalAlpha = 1; }
        octx.stroke(); octx.restore();
      }
      ctx.save(); ctx.globalAlpha = layer.opacity; ctx.globalCompositeOperation = layer.blend || 'source-over'; ctx.drawImage(off, 0, 0); ctx.restore();
    }
    if (ghost && !forExport && !exportingRef.current) {
      // Linha-guia fantasma v128: tracejado ciano/violeta, nunca exporta.
      ctx.save(); ctx.setLineDash([18, 12]); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const st of ghost.strokes.filter(validStroke)) {
        ctx.strokeStyle = 'rgba(34,211,238,0.95)'; ctx.lineWidth = Math.max(4, st.size); ctx.shadowColor = 'rgba(167,139,250,0.9)'; ctx.shadowBlur = 10;
        ctx.beginPath(); st.points.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y))); ctx.stroke();
      }
      ctx.restore();
    }
    if (tool === 'clone' && cloneSource && !forExport && !exportingRef.current) {
      ctx.save(); ctx.strokeStyle = 'rgba(56,189,248,0.95)'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.arc(cloneSource.x, cloneSource.y, Math.max(14, sizes.clone / 2), 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]); ctx.beginPath();
      ctx.moveTo(cloneSource.x - 16, cloneSource.y); ctx.lineTo(cloneSource.x + 16, cloneSource.y);
      ctx.moveTo(cloneSource.x, cloneSource.y - 16); ctx.lineTo(cloneSource.x, cloneSource.y + 16); ctx.stroke(); ctx.restore();
    }
    if (showCompare && traceUrl && !forExport) {
      // Antes/depois: original à esquerda do cursor, desenho à direita.
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, (W * compare) / 100, H); ctx.clip();
      drawContain(traceImgRef.current, 1);
      ctx.restore();
      ctx.fillStyle = '#10b981'; ctx.fillRect((W * compare) / 100 - 3, 0, 6, H);
      ctx.font = 'bold 34px sans-serif'; ctx.fillStyle = '#10b981';
      ctx.fillText('ANTES', 28, 52); ctx.fillText('DEPOIS', W - 190, 52);
    }
  }, [layers, bg, traceUrl, traceOpacity, traceBlend, linesFollowTool, tool, color, traceLinesUrl, showTraceLines, linesOpacity, includeTrace, showCompare, compare, template, showGuide, ghost, cloneSource, sizes.clone, W, H]);

  useEffect(() => { render(); }, [render]);
  useEffect(() => {
    if (!traceUrl) { traceImgRef.current = null; traceSrcRef.current = ''; return; }
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => { traceImgRef.current = img; traceSrcRef.current = traceUrl; render(); };
    img.onerror = () => { const img2 = new Image(); img2.onload = () => { traceImgRef.current = img2; traceSrcRef.current = traceUrl; render(); }; img2.src = traceUrl; };
    img.src = traceUrl;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [traceUrl]);
  useEffect(() => {
    if (!traceLinesUrl) return;
    const img = new Image(); img.onload = () => { linesImgRef.current = img; render(); }; img.src = traceLinesUrl;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [traceLinesUrl]);


  const pos = (e: React.PointerEvent): SketchPoint => {
    const r = (e.currentTarget as HTMLCanvasElement).getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const addStrokes = (strokes: Stroke[]) => {
    if (!strokes.length) return;
    commit(layers.map((l, i) => (i === activeLayer ? { ...l, strokes: [...(l.strokes || []).filter(validStroke), ...strokes] } : l)));
  };
  const addStroke = (stroke: Stroke) => addStrokes([stroke]);
  // Balde de tinta v157: preenche a região fechada pelo contorno desenhado
  // na camada ativa (papel + traços, sem a foto, para o contorno fechar).
  const bucketFill = (start: SketchPoint) => {
    const base = document.createElement('canvas'); base.width = W; base.height = H;
    const bctx = base.getContext('2d'); if (!bctx) return;
    bctx.fillStyle = bg === 'dark' ? '#101613' : bg === 'white' ? '#ffffff' : '#f7f3e8';
    bctx.fillRect(0, 0, W, H);
    const layer = layers[activeLayer];
    for (const st of (layer?.strokes || []).filter(validStroke)) {
      if (st.tool === 'fill' || st.tool === 'paint' || st.tool === 'clone' || st.tool === 'text') continue;
      bctx.save(); bctx.lineCap = 'round'; bctx.lineJoin = 'round';
      bctx.globalCompositeOperation = st.tool === 'eraser' ? 'destination-out' : 'source-over';
      bctx.strokeStyle = st.color; bctx.lineWidth = Math.max(2, st.size);
      bctx.beginPath(); st.points.forEach((pt, i) => (i === 0 ? bctx.moveTo(pt.x, pt.y) : bctx.lineTo(pt.x, pt.y)));
      if (st.filled) { bctx.closePath(); bctx.fillStyle = st.color; bctx.fill(); }
      bctx.stroke(); bctx.restore();
    }
    let imgData: ImageData;
    try { imgData = bctx.getImageData(0, 0, W, H); } catch { setNotice('Balde bloqueado nesta folha. Desenha um contorno fechado e tenta outra vez.'); return; }
    const { mask, ratio } = floodFillMask(imgData.data, W, H, start.x, start.y, 46);
    if (ratio <= 0.0005) { setNotice('Balde: região demasiado pequena. Toca dentro de uma forma fechada.'); return; }
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const octx = out.getContext('2d'); if (!octx) return;
    const outData = octx.createImageData(W, H);
    const hex = color.replace('#', '');
    const r = parseInt(hex.slice(0, 2), 16) || 0, g = parseInt(hex.slice(2, 4), 16) || 0, b = parseInt(hex.slice(4, 6), 16) || 0;
    for (let i = 0; i < mask.length; i++) { if (!mask[i]) continue; const p = i * 4; outData.data[p] = r; outData.data[p + 1] = g; outData.data[p + 2] = b; outData.data[p + 3] = 255; }
    octx.putImageData(outData, 0, 0);
    addStroke({ tool: 'fill', color, size, points: [start], fillMask: out.toDataURL('image/png') });
    setNotice(ratio > 0.92 ? '🪣 Balde encheu quase a folha toda (sem contorno fechado). Desfazer volta atrás.' : `🪣 Região preenchida (${Math.round(ratio * 100)}% da folha). Desfazer remove.`);
  };
  // Pintura realista v161: toca numa região fechada e ela é pintada com a
  // cor escolhida preservando luz/sombra/textura da foto (não cor chapada).
  const realisticPaint = (start: SketchPoint) => {
    const base = document.createElement('canvas'); base.width = W; base.height = H;
    const bctx = base.getContext('2d'); if (!bctx) return;
    bctx.fillStyle = bg === 'dark' ? '#101613' : bg === 'white' ? '#ffffff' : '#f7f3e8';
    bctx.fillRect(0, 0, W, H);
    const layer = layers[activeLayer];
    for (const st of (layer?.strokes || []).filter(validStroke)) {
      if (['fill', 'paint', 'clone', 'text', 'spray'].includes(st.tool)) continue;
      bctx.save(); bctx.lineCap = 'round'; bctx.lineJoin = 'round';
      bctx.globalCompositeOperation = st.tool === 'eraser' ? 'destination-out' : 'source-over';
      bctx.strokeStyle = st.color; bctx.lineWidth = Math.max(2, st.size);
      bctx.beginPath(); st.points.forEach((pt, i) => (i === 0 ? bctx.moveTo(pt.x, pt.y) : bctx.lineTo(pt.x, pt.y)));
      if (st.filled) { bctx.closePath(); bctx.fillStyle = st.color; bctx.fill(); }
      bctx.stroke(); bctx.restore();
    }
    let imgData: ImageData;
    try { imgData = bctx.getImageData(0, 0, W, H); } catch { setNotice('Pintura bloqueada nesta folha. Desenha um contorno fechado e tenta outra vez.'); return; }
    const { mask, ratio } = floodFillMask(imgData.data, W, H, start.x, start.y, 46);
    if (ratio <= 0.0005) { setNotice('🎨 Pintura: região demasiado pequena. Toca dentro de uma forma fechada (ex.: dentro do carro).'); return; }
    if (ratio > 0.92) { setNotice('🎨 Pintura não aplicada: sem contorno fechado pintaria quase a folha toda. Fecha o contorno do objeto e toca dentro dele.'); return; }
    // píxeis da foto na mesma posição (cover) para amostrar luz/textura
    let photoData: Uint8ClampedArray | null = null;
    const img = traceImgRef.current;
    if (img && img.complete && img.naturalWidth) {
      try {
        const pc = document.createElement('canvas'); pc.width = W; pc.height = H;
        const pctx = pc.getContext('2d');
        if (pctx) {
          const sc = Math.min(W / img.naturalWidth, H / img.naturalHeight); // contain
          pctx.drawImage(img, (W - img.naturalWidth * sc) / 2, (H - img.naturalHeight * sc) / 2, img.naturalWidth * sc, img.naturalHeight * sc);
          photoData = pctx.getImageData(0, 0, W, H).data;
        }
      } catch { photoData = null; }
    }
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const octx = out.getContext('2d'); if (!octx) return;
    const outData = octx.createImageData(W, H);
    outData.data.set(realisticPaintPixels(mask, photoData, W, H, color, paintStrength));
    octx.putImageData(outData, 0, 0);
    addStroke({ tool: 'paint', color, size, points: [start], fillMask: out.toDataURL('image/png') });
    setNotice(`🎨 Região pintada de forma realista (${Math.round(ratio * 100)}% da folha, intensidade ${Math.round(paintStrength * 100)}%${photoData ? ', luz/textura da foto preservadas' : ', sombreado suave sem foto'}). Vota 👍/👎 em baixo se ficou bom.`);
  };
  // Mudar a cor dos traços já desenhados v161.
  const recolorByMode = (mode: 'last' | 'layer' | 'all') => {
    let changed = 0;
    const next = layers.map((l, i) => {
      if (mode !== 'all' && i !== activeLayer) return l;
      const r = recolorStrokes((l.strokes || []).filter(validStroke), color, mode === 'last' ? 'last' : 'all');
      changed += r.changed;
      return { ...l, strokes: r.strokes };
    });
    if (changed) commit(next);
    setNotice(changed ? `🎨 Cor mudada em ${changed} traço(s) para a cor atual. Desfazer volta atrás.` : 'Sem traços para recolorir aqui (ou já estão nesta cor). Desenha primeiro.');
  };
  const recolorAt = (at: SketchPoint) => {
    const layer = layers[activeLayer];
    const valid = (layer?.strokes || []).filter(validStroke);
    const idx = nearestStrokeIndex(valid, at, 80);
    if (idx < 0) { setNotice('🎨 Recolorir: toca mesmo em cima de um traço para mudar a cor dele.'); return; }
    const target = valid[idx];
    commit(layers.map((l, i) => (i === activeLayer ? { ...l, strokes: (l.strokes || []).filter(validStroke).map((st) => (st === target ? { ...st, color } : st)) } : l)));
    setNotice('🎨 Traço recolorido para a cor atual.');
  };
  // Feedback bom/mau v157: vira lição (App) e ajusta já o próximo trace.
  const sendTraceFeedback = (vote: 'ok' | 'nok', reason?: string) => {
    const toolsUsed = Array.from(new Set(layers.flatMap((l) => (l.strokes || []).filter(validStroke).map((st) => st.tool))));
    const feedback: TraceFeedback = { vote, reason, tools: toolsUsed, traced: !!traceUrl, guess: guess.guess, at: Date.now() };
    setTraceFeedback(feedback);
    onFeedback?.(feedback);
    const adj = traceFeedbackAdjustments(feedback);
    if (adj.linesOpacity !== undefined) setLinesOpacity(adj.linesOpacity);
    if (adj.showLines) setShowTraceLines(true);
    if (adj.traceOpacity !== undefined) setTraceOpacity(adj.traceOpacity);
    if (adj.grid) setGrid(true);
    setNotice(adj.hint);
  };
  const cancelProvisional = () => {
    const cur = drawingRef.current; drawingRef.current = null; setDrawingNow(false);
    preStrokeRef.current = null; shapeStartRef.current = null;
    if (cur) setLayers((prev) => prev.map((l) => ({ ...l, strokes: (l.strokes || []).filter((x) => validStroke(x) && x !== cur) })));
  };
  const onDown = (e: React.PointerEvent) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId); } catch { /* */ }
    if (pointersRef.current.size >= 2) {
      // Pinch com dois dedos: cancela o traço e faz zoom/pan (v150).
      cancelProvisional(); suppressDrawRef.current = true;
      const [a, b] = [...pointersRef.current.values()];
      pinchRef.current = { dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, view };
      return;
    }
    if (suppressDrawRef.current) return;
    if (tool === 'none') return; // v178: sem ferramenta ativa o toque na folha não pinta/desenha (scroll livre)
    if (tool === 'hand') { panRef.current = { x: e.clientX, y: e.clientY }; return; }
    if (tool === 'picker') {
      const p = pos(e); const ctx = canvasRef.current?.getContext('2d');
      if (ctx) { try { const d = ctx.getImageData(Math.min(W - 1, Math.max(0, Math.floor(p.x))), Math.min(H - 1, Math.max(0, Math.floor(p.y))), 1, 1).data; setColor('#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('')); setTool('none'); setNotice('Cor apanhada com o conta-gotas. Ferramenta desativada — toca em Pintura/Caneta para usar a cor.'); } catch { setNotice('Conta-gotas bloqueado nesta foto (CORS). Importa a foto para a galeria e usa Trace a partir dela.'); } }
      return;
    }
    setDrawingNow(true); setIdle(false); if (idleTimer.current) window.clearTimeout(idleTimer.current);
    const start = pos(e);
    if (tool === 'fill') { setDrawingNow(false); bucketFill(start); return; }
    if (tool === 'paint') { setDrawingNow(false); realisticPaint(start); return; }
    if (tool === 'recolor') { setDrawingNow(false); recolorAt(start); return; }
    if (tool === 'clone' && (cloneArming || !cloneSource)) {
      setDrawingNow(false); setCloneSource(start); setCloneArming(false);
      setNotice(traceUrl ? '🧬 Origem do clone definida aqui. Agora arrasta noutra zona para copiar esta textura/píxeis reais da foto.' : '🧬 Origem definida, mas o clone copia da foto de referência — carrega uma foto para trace primeiro.');
      return;
    }
    if (tool === 'text') {
      setDrawingNow(false);
      const value = textValue.trim();
      if (!value) { setNotice('Escreve primeiro o texto na caixa da ferramenta Texto e depois toca na folha onde ele entra.'); return; }
      addStroke({ tool: 'text', color, size, points: [start], text: value });
      setNotice(`Texto “${value}” colocado. Desfazer remove.`);
      return;
    }
    if (tool === 'shape') shapeStartRef.current = start;
    preStrokeRef.current = snapshotNow();
    drawingRef.current = { tool, color, size, points: tool === 'spray' ? sprayDots(start, size, Date.now() % 100000) : [start], filled: tool === 'shape' ? shapeFilled : undefined, cloneFrom: tool === 'clone' && cloneSource ? cloneSource : undefined };
    force((v) => v + 1);
  };
  const onMove = (e: React.PointerEvent) => {
    if (pointersRef.current.has(e.pointerId)) pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinchRef.current && pointersRef.current.size >= 2) {
      const [a, b] = [...pointersRef.current.values()];
      const distNow = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const base = pinchRef.current;
      setView(clampView({ scale: base.view.scale * (distNow / base.dist), x: base.view.x + (mid.x - base.mid.x), y: base.view.y + (mid.y - base.mid.y) }));
      return;
    }
    if (tool === 'hand' && panRef.current) {
      const dx = e.clientX - panRef.current.x, dy = e.clientY - panRef.current.y;
      panRef.current = { x: e.clientX, y: e.clientY };
      setView((v) => clampView({ ...v, x: v.x + dx, y: v.y + dy }));
      return;
    }
    const current = drawingRef.current; // captura local: nunca null no updater
    if (!current) return;
    if (current.tool === 'shape' && shapeStartRef.current) current.points = shapeDragPoints(shapeKind, shapeStartRef.current, pos(e));
    else if (current.tool === 'spray') current.points.push(...sprayDots(pos(e), current.size, current.points.length + 7, 14));
    else current.points.push(pos(e));
    setLayers((prev) => prev.map((l, i) => (i === activeLayer ? { ...l, strokes: [...(l.strokes || []).filter((x) => validStroke(x) && x !== current), current] } : l)));
  };
  // autocorrecao-linhas-v174: mapa de arestas da foto (cache) + agarrar traço
  const getEdgeMap = (): Float32Array | null => {
    const img = traceImgRef.current; if (!img || !img.complete || !img.naturalWidth || !traceUrl) return null;
    const key = `${traceUrl.slice(0, 64)}|${traceUrl.length}|${W}x${H}`;
    if (edgeMapRef.current?.key === key) return edgeMapRef.current.edge;
    try {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d'); if (!x) return null;
      const sc = Math.min(W / img.naturalWidth, H / img.naturalHeight); // contain
      x.drawImage(img, (W - img.naturalWidth * sc) / 2, (H - img.naturalHeight * sc) / 2, img.naturalWidth * sc, img.naturalHeight * sc);
      const edge = buildEdgeMapFromPixels(x.getImageData(0, 0, W, H).data, W, H);
      edgeMapRef.current = { key, edge }; return edge;
    } catch { return null; }
  };
  const snapPoints = (pts: SketchPoint[]) => { const edge = getEdgeMap(); return edge ? snapStrokeToEdges(pts, edge, W, H) : null; };
  const onUp = (e?: React.PointerEvent) => {
    if (e) pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 0) { suppressDrawRef.current = false; panRef.current = null; }
    // Fim de pinça não finaliza traço nem apaga o Refazer.
    if (tool === 'hand' || suppressDrawRef.current || !drawingRef.current) { setDrawingNow(false); return; }
    setDrawingNow(false);
    if (idleTimer.current) window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setIdle(true), 1400);
    const stroke = drawingRef.current; drawingRef.current = null;
    if (!validStroke(stroke)) { preStrokeRef.current = null; return; }
    if (stroke.points.length < 2) stroke.points = [stroke.points[0], { x: stroke.points[0].x + 0.1, y: stroke.points[0].y + 0.1 }];
    if (smooth && !['eraser', 'spray', 'shape', 'text', 'fill', 'paint', 'clone'].includes(stroke.tool)) {
      let pts = stroke.points;
      for (let pass = 0; pass < 2; pass++) {
        const next: SketchPoint[] = [pts[0]];
        for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; next.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 }); }
        next.push(pts[pts.length - 1]); pts = next;
      }
      stroke.points = pts;
    }
    if (autoSnap && traceUrl && ['pencil', 'pen', 'brush', 'marker'].includes(stroke.tool)) { // autocorrecao-linhas-v174
      const snapped = snapPoints(stroke.points);
      if (snapped && snapped.moved >= 3 && snapped.avgMove >= 2) { stroke.points = snapped.points; setNotice('🧲 Linha auto-corrigida: agarrou-se ao contorno da foto. Desfazer volta atrás; desliga 🧲 se não quiseres.'); }
    }
    // Simetria entra no mesmo passo de histórico: um Desfazer tira os dois.
    const mirrored: Stroke | null = symmetry && !['eraser', 'text', 'fill', 'paint', 'clone'].includes(stroke.tool)
      ? { ...stroke, points: stroke.points.map((pt) => ({ x: W - pt.x, y: pt.y })) }
      : null;
    if (preStrokeRef.current) { setPast((p) => [...p.slice(-49), preStrokeRef.current as DrawSnapshot]); setFuture([]); preStrokeRef.current = null; }
    setLayers((prev) => prev.map((l, i) => (i === activeLayer
      ? { ...l, strokes: [...(l.strokes || []).filter((x) => validStroke(x) && x !== stroke), stroke, ...(mirrored ? [mirrored] : [])] }
      : l)));
    if (stroke.tool === 'clone') setNotice('🧬 Textura clonada da foto. Continua a arrastar para mais, ◎ muda a origem, ou Desfazer volta atrás. Vota 👍/👎 em baixo.');
    force((v) => v + 1);
  };

  const undo = () => {
    if (!past.length) return;
    const prev = past[past.length - 1];
    setFuture((f) => [snapshotNow(), ...f].slice(0, 50));
    setPast(past.slice(0, -1));
    applySnapshot(prev);
  };
  const redo = () => {
    if (!future.length) return;
    const next = future[0];
    setPast((p) => [...p.slice(-49), snapshotNow()]);
    setFuture(future.slice(1));
    applySnapshot(next);
  };

  const shapeStrokes = (kind: string): Stroke[] => {
    const out: Stroke[] = [];
    const push = (st: Stroke) => { out.push(st); };
    const b = guess.bbox;
    const cx = b ? (b.x + b.w / 2) * W : W / 2;
    const cy = b ? (b.y + b.h / 2) * H : H / 2;
    const r = b ? Math.max(60, Math.max(b.w * W, b.h * H) * 0.42) : Math.min(W, H) * 0.18;
    const mk = (pts: SketchPoint[], c = color, sz = size): Stroke => ({ tool: (['pencil','pen','brush','marker','spray'].includes(tool) ? tool : 'pen') as Tool, color: c, size: sz, points: pts }); // trace-mistura-ferramenta-v160
    if (['star', 'circle', 'square', 'triangle', 'heart'].includes(kind)) { push(mk(shapePoints(kind, cx, cy, r))); return out; }
    if (kind === 'rays') { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; push(mk([{ x: cx + Math.cos(a) * r * 1.15, y: cy + Math.sin(a) * r * 1.15 }, { x: cx + Math.cos(a) * r * 1.55, y: cy + Math.sin(a) * r * 1.55 }], '#f59e0b')); } return out; }
    if (kind === 'eyes') { push(mk(shapePoints('circle', cx - r * 0.35, cy - r * 0.2, r * 0.12), '#111827')); push(mk(shapePoints('circle', cx + r * 0.35, cy - r * 0.2, r * 0.12), '#111827')); const smile: SketchPoint[] = []; for (let i = 0; i <= 20; i++) { const a = Math.PI * (0.15 + 0.7 * (i / 20)); smile.push({ x: cx + Math.cos(a) * r * 0.5, y: cy + Math.sin(a) * r * 0.45 }); } push(mk(smile, '#111827')); return out; }
    if (kind === 'petals') { for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; push(mk(shapePoints('circle', cx + Math.cos(a) * r * 1.25, cy + Math.sin(a) * r * 1.25, r * 0.45), '#ec4899')); } return out; }
    if (kind === 'roof' || kind === 'house') { push(mk([{ x: cx - r * 1.15, y: cy - r * 0.7 }, { x: cx, y: cy - r * 1.7 }, { x: cx + r * 1.15, y: cy - r * 0.7 }], '#b45309')); if (kind === 'house') { push(mk(shapePoints('square', cx, cy + r * 0.3, r))); push(mk(shapePoints('square', cx, cy + r * 0.75, r * 0.32), '#92400e')); } return out; }
    if (kind === 'window') { push(mk(shapePoints('square', cx, cy, r * 0.4), '#0284c7')); push(mk([{ x: cx - r * 0.4, y: cy }, { x: cx + r * 0.4, y: cy }], '#0284c7')); push(mk([{ x: cx, y: cy - r * 0.4 }, { x: cx, y: cy + r * 0.4 }], '#0284c7')); return out; }
    if (kind === 'wheels') { push(mk(shapePoints('circle', cx - r * 0.6, cy + r, r * 0.28), '#111827')); push(mk(shapePoints('circle', cx + r * 0.6, cy + r, r * 0.28), '#111827')); return out; }
    if (kind === 'ground') { push(mk([{ x: 60, y: Math.min(H - 60, cy + r * 1.15) }, { x: W - 60, y: Math.min(H - 60, cy + r * 1.15) }], '#16a34a')); return out; }
    if (kind === 'trunk') { push(mk([{ x: cx, y: cy + r * 0.7 }, { x: cx, y: cy + r * 1.8 }], '#92400e', Math.max(10, size * 2))); return out; }
    if (kind === 'canopy') { push(mk(shapePoints('circle', cx, cy - r * 0.4, r * 0.9), '#16a34a')); return out; }
    if (kind === 'sun') { push(mk(shapePoints('circle', W * 0.82, H * 0.18, Math.min(W, H) * 0.09), '#f59e0b')); return out; }
    if (kind === 'sparkles') { [[0.2, 0.2], [0.85, 0.3], [0.75, 0.8]].forEach(([x, y]) => push(mk(shapePoints('star', x * W, y * H, Math.min(W, H) * 0.05), '#facc15'))); return out; }
    if (kind === 'person') { push(mk(shapePoints('circle', cx, cy - r * 0.9, r * 0.35))); push(mk([{ x: cx - r * 0.6, y: cy - r * 0.1 }, { x: cx + r * 0.6, y: cy - r * 0.1 }])); push(mk([{ x: cx, y: cy + r * 0.5 }, { x: cx - r * 0.55, y: cy + r * 1.5 }])); push(mk([{ x: cx, y: cy + r * 0.5 }, { x: cx + r * 0.55, y: cy + r * 1.5 }])); }
     return out;
  };

  const addShape = (kind: string) => { addStrokes(shapeStrokes(kind)); };
  // Linha-guia fantasma v128: pré-visualiza sem desenhar; aceitar converte
  // em traços reais na camada ativa (desfazível), dispensar apaga a guia.
  const previewGhost = (kind: string, label: string) => {
    const strokes = shapeStrokes(kind);
    if (!strokes.length) { setNotice('Sem linha-guia para esta sugestão.'); return; }
    setGhost({ label, strokes });
    setNotice(`Linha-guia fantasma: ${label}. Aceita para desenhar ou dispensa — nada foi desenhado ainda.`);
  };
  const acceptGhost = () => {
    if (!ghost) return;
    addStrokes(ghost.strokes);
    setNotice(`Guia aceite: ${ghost.label} entrou na camada ativa. Um Desfazer remove a guia toda.`);
    setGhost(null);
  };

  // Assistente: troca o último traço pela forma perfeita reconhecida.
  const perfectKind = guess.guess.startsWith('círculo') ? 'circle' : guess.guess.startsWith('quadrado') ? 'square' : guess.guess.startsWith('triângulo') ? 'triangle' : guess.guess.startsWith('estrela') ? 'star' : null;
  const perfectify = () => {
    if (!perfectKind || !guess.bbox) return;
    const b = guess.bbox;
    const cx = (b.x + b.w / 2) * W, cy = (b.y + b.h / 2) * H;
    const r = Math.max(b.w * W, b.h * H) / 2;
    commit(layers.map((l, i) => {
      const valid = (l.strokes || []).filter(validStroke); if (i !== activeLayer || !valid.length) return { ...l, strokes: valid };
      const last = valid[valid.length - 1];
      return { ...l, strokes: [...valid.slice(0, -1), { ...last, points: shapePoints(perfectKind, cx, cy, r) }] };
    }));
    setNotice('Forma aperfeiçoada pelo assistente. Desfazer volta atrás.');
  };

  // v150: auto-corrigir o último traço (linha/círculo/retângulo/triângulo)
  // no mesmo lugar/tamanho, mantendo cor/espessura. Desfazível.
  const autoCorrectLast = () => {
    const layer = layers[activeLayer];
    const valid = (layer?.strokes || []).filter(validStroke);
    const last = [...valid].reverse().find((st) => st.tool !== 'eraser');
    if (!last) { setNotice('Desenha primeiro uma linha, círculo, retângulo ou triângulo e toca Auto-corrigir.'); return; }
    if (traceUrl) { // autocorrecao-linhas-v174: primeiro agarrar ao contorno da foto
      const snapped = snapPoints(last.points);
      if (snapped && snapped.moved >= 3 && snapped.avgMove >= 2) {
        commit(layers.map((l, i) => i === activeLayer ? { ...l, strokes: (l.strokes || []).filter(validStroke).map((st) => st === last ? { ...st, points: snapped.points } : st) } : l));
        setNotice('🧲 Auto-corrigido: a linha agarrou-se ao contorno real da foto. Desfazer volta ao traço original.');
        return;
      }
    }
    const fixed = autoCorrectStroke(last.points);
    if (!fixed) { setNotice('Não reconheci uma forma simples nem um contorno perto desse traço. Desenha mais perto da linha da foto ou fecha mais o círculo/retângulo.'); return; }
    commit(layers.map((l, i) => i === activeLayer ? { ...l, strokes: (l.strokes || []).filter(validStroke).map((st) => st === last ? { ...st, points: fixed.points } : st) } : l));
    setNotice(`✨ Auto-corrigido: virou ${fixed.label} perfeito no mesmo lugar. Desfazer volta ao traço original.`);
  };

  // Assistente v127: pintar forma, centrar/ajustar, limpar pontinhos,
  // completar cena e paletas por tema. Tudo opcional e desfazível por traço.
  const fillLast = () => {
    commit(layers.map((l, i) => {
      const valid = (l.strokes || []).filter(validStroke); if (i !== activeLayer || !valid.length) return { ...l, strokes: valid };
      const last = valid[valid.length - 1];
      return { ...l, strokes: [...valid.slice(0, -1), { ...last, color, filled: !last.filled }] };
    }));
    setNotice('Forma pintada com a cor atual (toca outra vez para tirar o preenchimento).');
  };
  const centerFit = () => {
    const pts = layers.flatMap((l) => (l.strokes || []).filter(validStroke).flatMap((st) => st.points));
    if (pts.length < 2) { setNotice('Desenha primeiro alguma coisa para centrar.'); return; }
    const xs = pts.map((q) => q.x), ys = pts.map((q) => q.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY);
    const scale = Math.min((W * 0.84) / bw, (H * 0.84) / bh);
    const ox = W / 2 - ((minX + maxX) / 2) * scale, oy = H / 2 - ((minY + maxY) / 2) * scale;
    void transformStrokesUniform(layers, scale, ox, oy, W, H).then((next) => commit(next));
    setNotice('Desenho centrado e ajustado à folha (sem esticar). Desfazer volta atrás.');
  };
  const cleanDots = () => {
    const isTiny = (st: Stroke) => st.tool !== 'eraser' && !st.filled && Math.max(...st.points.map((q) => q.x)) - Math.min(...st.points.map((q) => q.x)) < 14 && Math.max(...st.points.map((q) => q.y)) - Math.min(...st.points.map((q) => q.y)) < 14;
    const removed = layers.reduce((n, l) => n + (l.strokes || []).filter(validStroke).filter(isTiny).length, 0);
    if (removed) commit(layers.map((l) => ({ ...l, strokes: (l.strokes || []).filter(validStroke).filter((st) => !isTiny(st)) })));
    setNotice(removed ? `Limpei ${removed} pontinho(s) acidental(is). Desfazer volta atrás.` : 'Sem pontinhos para limpar.');
  };
  const completeScene = () => { addStrokes([...shapeStrokes('ground'), ...shapeStrokes('sun'), ...shapeStrokes('sparkles')]); setNotice('Cena completada: chão, sol e brilhos. Um Desfazer remove tudo.'); };
  const PALETTES: Record<string, string[]> = {
    '☀️ Sol/céu': ['#f59e0b', '#facc15', '#38bdf8', '#ffffff'],
    '🏠 Casa': ['#b45309', '#92400e', '#0284c7', '#16a34a'],
    '😊 Rosto': ['#111827', '#ec4899', '#f97316', '#8b5cf6'],
    '🌊 Mar': ['#0369a1', '#06b6d4', '#22d3ee', '#fde68a'],
    '🌸 Flor': ['#ec4899', '#f472b6', '#16a34a', '#facc15'],
  };



  const guide = buildDrawingGuide({ guess, strokeCount: allStrokes.length, hasTrace: !!traceUrl, hasTraceLines: showTraceLines && !!traceLinesUrl, traceOpacity, compareOn: showCompare, templateName: template?.name, prompt: initialPrompt });
  const activeGuide = guide[Math.min(guideStep, guide.length - 1)];

  const changeFormat = async (f: FormatKey) => {
    if (f === format) return;
    const nw = FORMATS[f].w, nh = FORMATS[f].h;
    // Contain uniforme: uma só escala (sem esticar), centrado, com tamanho
    // de traço/clone/máscaras a acompanhar. Desfazer repõe formato+desenho.
    const scale = Math.min(nw / W, nh / H);
    const ox = (nw - W * scale) / 2; const oy = (nh - H * scale) / 2;
    const next = await transformStrokesUniform(layers, scale, ox, oy, nw, nh);
    commit(next, activeLayer, f);
    setNotice(`Formato ${FORMATS[f].label}: desenho adaptado sem esticar nem se perder.`);
  };

  const toggleWide = async () => {
    const next = !wide;
    setWide(next);
    try {
      if (next) {
        await rootRef.current?.requestFullscreen?.();
        const orient = (screen as unknown as { orientation?: { lock?: (o: string) => Promise<void> } }).orientation;
        await orient?.lock?.('portrait').catch(() => undefined); // desenho-tela-cheia-vertical-v140
      } else { const orient = (screen as unknown as { orientation?: { unlock?: () => void } }).orientation; orient?.unlock?.(); if (document.fullscreenElement) await document.exitFullscreen(); }
    } catch { /* sem fullscreen: fica o modo largo dentro da página */ }
  };
  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement) setWide(false); };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const makeLines = () => {
    const img = traceImgRef.current;
    if (!img) { setNotice('Carrega primeiro uma foto para trace.'); return; }
    try { const url = extractTraceLines(img); if (url) { setTraceLinesUrl(url); setShowTraceLines(true); setNotice('Linhas da foto extraídas: desenha por cima para copiar.'); } }
    catch { setNotice('Não consegui extrair linhas desta imagem (proteção do navegador). Usa a foto com opacidade baixa.'); }
  };

  // desenho-guardar-final-v153: exportação exata e verificada.
  // Canvas próprio (nunca o da folha, que pode estar a meio de um render),
  // foto certa confirmada pela origem, prova anti-CORS e verificação do
  // ficheiro final descodificado antes de guardar/descarregar. Se sair
  // branco/original, não guarda nada e diz porquê.
  const probeClean = (img: HTMLImageElement): boolean => {
    try {
      const c = document.createElement('canvas'); c.width = 4; c.height = 4;
      const x = c.getContext('2d'); if (!x) return false;
      x.drawImage(img, 0, 0, 4, 4); x.getImageData(0, 0, 1, 1); c.toDataURL('image/png');
      return true;
    } catch { return false; }
  };
  const loadTraceClean = async (withPhoto: boolean): Promise<boolean> => {
    if (!traceUrl || !withPhoto) return true;
    const cur = traceImgRef.current;
    if (cur && traceSrcRef.current === traceUrl && cur.complete && cur.naturalWidth && probeClean(cur)) return true;
    const tryImg = (src: string, cors: boolean) => new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image(); if (cors) img.crossOrigin = 'anonymous';
      const t = window.setTimeout(() => resolve(null), 10000);
      img.onload = () => { window.clearTimeout(t); resolve(img.naturalWidth ? img : null); };
      img.onerror = () => { window.clearTimeout(t); resolve(null); };
      img.src = src;
    });
    let img = await tryImg(traceUrl, true);
    if (!img || !probeClean(img)) {
      // Foto remota sem CORS no <img>: buscar os bytes e usar blob local.
      try {
        const res = await fetch(traceUrl);
        if (res.ok) { const obj = URL.createObjectURL(await res.blob()); img = await tryImg(obj, false); }
      } catch { /* cai para o aviso honesto */ }
    }
    if (img && probeClean(img)) { traceImgRef.current = img; traceSrcRef.current = traceUrl; render(); return true; }
    return false;
  };
  const paperRgb = (): [number, number, number] => traceBackgroundById(bg).base; // formas-fundos-v174
  const nonPaperRatio = (canvas: HTMLCanvasElement): number => {
    try {
      const ctx = canvas.getContext('2d'); if (!ctx) return 0;
      const [pr, pg, pb] = paperRgb();
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const step = Math.max(4, Math.floor(canvas.width / 64)) * 4;
      let total = 0, diff = 0;
      for (let i = 0; i < img.length; i += step * Math.max(1, Math.floor(canvas.height / 64))) {
        total += 1;
        if (Math.abs(img[i] - pr) + Math.abs(img[i + 1] - pg) + Math.abs(img[i + 2] - pb) > 36) diff += 1;
      }
      return total ? diff / total : 0;
    } catch { return 0; }
  };
  const verifyFinalUrl = (url: string): Promise<boolean> => new Promise((resolve) => {
    const img = new Image();
    const t = window.setTimeout(() => resolve(false), 8000);
    img.onload = () => {
      window.clearTimeout(t);
      if (img.naturalWidth !== W || img.naturalHeight !== H) { resolve(false); return; }
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d'); if (!x) { resolve(false); return; }
      x.drawImage(img, 0, 0);
      resolve(nonPaperRatio(c) > 0.001 || visibleStrokes.length > 0); // trace-guardar-exato-v158: spray branco é conteúdo
    };
    img.onerror = () => { window.clearTimeout(t); resolve(false); };
    img.src = url;
  });
  const exportImage = async (save: boolean, format: 'png' | 'jpg' = 'png') => { // desenho-zoom-jpg-final-v152 desenho-guardar-final-v153 trace-download-guardar-v156
    if (exportingRef.current) { setNotice('⏳ Já estou a preparar a imagem final — espera um instante.'); return; }
    exportingRef.current = true;
    setExporting(save ? 'guardar' : format);
    setNotice(save ? '⏳ A preparar a imagem final exatamente como se vê na folha…' : `⏳ A preparar o ${format.toUpperCase()} final exatamente como se vê na folha…`);
    try {
      const loaded = await loadTraceClean(exportWithPhoto);
      if (traceUrl && exportWithPhoto && !loaded) { setNotice('⚠️ Não consegui usar esta foto na exportação (o site da foto bloqueia, CORS). Importa a foto para a galeria e abre o Trace a partir dela. Não guardei imagem branca nem a original.'); return; }
      const hasContent = exportWithPhoto || visibleStrokes.length > 0; // trace-guardar-exato-v158
      if (!hasContent) { setNotice(traceUrl && !includeTrace ? '⚠️ Sem traços e “incluir foto” desligado: desenha alguma coisa ou liga incluir foto antes de guardar.' : '⚠️ A folha está vazia (sem foto visível nem traços) — desenha alguma coisa ou sobe a opacidade da foto antes de guardar.'); return; }
      // Exatamente como se vê: papel + foto na opacidade atual + traços.
      const off = document.createElement('canvas'); off.width = W; off.height = H;
      render(true, off, exportWithPhoto);
      if (nonPaperRatio(off) <= 0.001 && visibleStrokes.length === 0) { setNotice('⚠️ A exportação saiu em branco — não guardei nada. Sobe a opacidade da foto e toca Guardar outra vez.'); return; }
      const effective = save ? 'jpg' : format;
      const mime = effective === 'jpg' ? 'image/jpeg' : 'image/png';
      let url = '';
      try { url = off.toDataURL(mime, 0.92); }
      catch { setNotice('⚠️ O navegador bloqueou exportar esta foto (CORS). Importa a foto para a galeria e abre o trace a partir dela — não guardei imagem branca.'); return; }
      if (!url || url.length < 1000 || !(await verifyFinalUrl(url))) { setNotice('⚠️ Verifiquei o ficheiro final e não vinha como a folha — não guardei nada. Toca outra vez.'); return; }
      if (save) {
        savedSignatureRef.current = JSON.stringify({ layers, format, bg, includeTrace, traceUrl });
        onSave({ dataUrl: url, guess: guess.guess, originalUrl: undefined, traced: !!traceUrl, width: W, height: H, feedback: traceFeedback || undefined });
        setNotice('✅ Guardado na galeria. Podes fechar ou continuar a desenhar.');
        return;
      }
      // Android: download por Blob (data URL grande falhava em silêncio).
      const blob = await new Promise<Blob | null>((resolve) => { try { off.toBlob((b) => resolve(b), mime, 0.92); } catch { resolve(null); } });
      const href = blob ? URL.createObjectURL(blob) : url;
      const a = document.createElement('a');
      a.href = href; a.download = `space-memory-desenho-final.${format}`; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
      if (blob) window.setTimeout(() => URL.revokeObjectURL(href), 60000);
      setNotice(`✅ ${format.toUpperCase()} final descarregado e verificado: ${exportWithPhoto ? 'foto + desenho' : 'só o desenho'}, exatamente como se vê na folha. Se não aparecer nos Downloads, vê a barra de downloads do navegador.`);
    } catch {
      setNotice('⚠️ Algo falhou a preparar a imagem final — não guardei nada. Toca outra vez; se repetir, sobe a opacidade da foto para 100%.');
    } finally { exportingRef.current = false; setExporting(''); render(); }
  };

  // svg-ia-vetorizar-v159: SVG local vetorizado (traços simplificados e
  // suavizados em curvas Bézier) + SVG IA recriado pela visão.
  const buildLocalSvg = (): string => {
    const paths = layers.filter((l) => l.visible).flatMap((l) => (l.strokes || []).filter(validStroke).map((st) => {
      if ((st.tool === 'fill' || st.tool === 'paint') && st.fillMask) return `<image href="${st.fillMask}" width="${W}" height="${H}" opacity="${(st.tool === 'paint' ? 0.97 : 0.85) * l.opacity}"/>`;
      if (st.tool === 'clone' && st.cloneFrom && traceUrl) { const off2 = cloneOffset(st.points[0], st.cloneFrom); const cid = `clone${Math.abs(Math.round(st.points[0].x * 7 + st.points[0].y * 13))}`; const circles = st.points.filter((_, i) => i % 3 === 0).map((pt) => `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${Math.max(6, st.size / 2)}"/>`).join(''); return `<clipPath id="${cid}">${circles}</clipPath><image href="${traceUrl.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" x="${off2.x}" y="${off2.y}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid meet" clip-path="url(#${cid})" opacity="${l.opacity}"/>`; }
      if (st.tool === 'text' && st.text) return `<text x="${st.points[0].x}" y="${st.points[0].y}" font-family="system-ui,sans-serif" font-weight="800" font-size="${Math.max(14, st.size)}" fill="${st.color}" opacity="${l.opacity}">${st.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
      if (st.tool === 'spray') return st.points.filter((_, i) => i % Math.max(1, Math.floor(st.points.length / 700)) === 0).map((pt) => `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${Math.max(1.2, st.size * 0.06)}" fill="${st.color}" opacity="${0.5 * l.opacity}"/>`).join('');
      const bgc = bg === 'dark' ? '#101613' : bg === 'white' ? '#ffffff' : '#f7f3e8';
      const col = st.tool === 'eraser' ? bgc : st.color;
      const wd = st.tool === 'pencil' ? Math.max(1, st.size * 0.45) : st.tool === 'brush' ? st.size * 2.4 : st.tool === 'marker' ? st.size * 1.8 : st.size;
      const op = (st.tool === 'pencil' ? 0.75 : st.tool === 'brush' ? 0.55 : st.tool === 'marker' ? 0.38 : 1) * l.opacity;
      return `<path d="${smoothSvgPathD(st.points, !!st.filled)}" fill="${st.filled ? col : 'none'}" fill-opacity="${st.filled ? 0.35 : 0}" stroke="${col}" stroke-width="${wd}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
    })).join('');
    const traceImg = exportWithPhoto ? `<image href="${traceUrl.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid meet" opacity="${traceOpacity}"/>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${bg === 'dark' ? '#101613' : bg === 'white' ? '#ffffff' : '#f7f3e8'}"/>${traceImg}${paths}</svg>`;
  };
  const downloadSvgText = (svg: string, name: string) => {
    const href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const a = document.createElement('a'); a.href = href; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(href), 60000);
  };
  const downloadLocalSvg = () => {
    if (!exportWithPhoto && visibleStrokes.length === 0) { setNotice('⚠️ Folha vazia para SVG: desenha ou mostra a foto primeiro.'); return; }
    downloadSvgText(buildLocalSvg(), 'space-memory-desenho.svg');
    setNotice('✅ SVG local descarregado: traços vetorizados e suavizados em curvas (a foto, se incluída, vai como referência). Para vetor recriado sem foto, usa ✨ SVG IA.');
  };
  const improveSvgAi = async () => {
    if (aiSvgBusy) return;
    if (!settings) { setNotice('⚠️ SVG IA indisponível aqui: abre o trace a partir das Imagens. O SVG local continua a funcionar.'); return; }
    if (!exportWithPhoto && visibleStrokes.length === 0) { setNotice('⚠️ Folha vazia para a IA vetorizar: desenha ou mostra a foto primeiro.'); return; }
    setAiSvgBusy(true);
    try {
      const loaded = await loadTraceClean(exportWithPhoto);
      if (traceUrl && exportWithPhoto && !loaded) { setNotice('⚠️ Não consegui ler esta foto para enviar à visão (CORS). Importa-a para a galeria e abre o Trace a partir dela.'); return; }
      const off = document.createElement('canvas'); off.width = W; off.height = H;
      render(true, off, exportWithPhoto);
      const scale = Math.min(1, 768 / Math.max(W, H));
      const small = document.createElement('canvas');
      small.width = Math.max(1, Math.round(W * scale)); small.height = Math.max(1, Math.round(H * scale));
      const sctx = small.getContext('2d'); if (!sctx) throw new Error('Canvas indisponível.');
      sctx.fillStyle = '#ffffff'; sctx.fillRect(0, 0, small.width, small.height);
      sctx.drawImage(off, 0, 0, small.width, small.height);
      const imageDataUrl = small.toDataURL('image/jpeg', 0.88);
      const result = await improveSvgWithAi({ settings, imageDataUrl, width: W, height: H, guess: guess.guess, prompt: initialPrompt, onStatus: setNotice });
      setAiSvg(result.svg); setAiSvgProvider(result.providerLabel);
      downloadSvgText(result.svg, 'space-memory-desenho-ia.svg');
      setNotice(`✅ SVG IA vetorial descarregado (${result.providerLabel}): recriado pela visão, sem foto raster embutida. Vê a prévia no painel SVG IA e vota no feedback se ficou bom/mau.`);
    } catch (err) {
      setNotice(`⚠️ SVG IA não conseguiu agora: ${err instanceof Error ? err.message : 'sem rota de visão a responder.'} O SVG local suavizado continua disponível no botão SVG.`);
    } finally { setAiSvgBusy(false); render(); }
  };
  // Pintura IA realista v161: a visão pinta sobre o trace (luz/sombra/
  // textura) e devolve SVG pintado; feedback bom/mau vira lição.
  const paintWithAi = async () => {
    if (aiPaintBusy) return;
    if (!settings) { setNotice('⚠️ Pintura IA indisponível aqui: abre o trace a partir das Imagens. A 🎨 Pintura local continua a funcionar.'); return; }
    if (!exportWithPhoto && visibleStrokes.length === 0) { setNotice('⚠️ Folha vazia para a IA pintar: mostra a foto ou desenha o trace primeiro.'); return; }
    setAiPaintBusy(true);
    try {
      const loaded = await loadTraceClean(exportWithPhoto);
      if (traceUrl && exportWithPhoto && !loaded) { setNotice('⚠️ Não consegui ler esta foto para enviar à visão (CORS). Importa-a para a galeria e abre o Trace a partir dela.'); return; }
      const off = document.createElement('canvas'); off.width = W; off.height = H;
      render(true, off, exportWithPhoto);
      const scale = Math.min(1, 768 / Math.max(W, H));
      const small = document.createElement('canvas');
      small.width = Math.max(1, Math.round(W * scale)); small.height = Math.max(1, Math.round(H * scale));
      const sctx = small.getContext('2d'); if (!sctx) throw new Error('Canvas indisponível.');
      sctx.fillStyle = '#ffffff'; sctx.fillRect(0, 0, small.width, small.height);
      sctx.drawImage(off, 0, 0, small.width, small.height);
      const result = await improveSvgWithAi({ settings, imageDataUrl: small.toDataURL('image/jpeg', 0.88), width: W, height: H, guess: guess.guess, prompt: initialPrompt, style: 'paint', onStatus: setNotice });
      setAiPaint(result.svg); setAiPaintProvider(result.providerLabel);
      downloadSvgText(result.svg, 'space-memory-pintura-ia.svg');
      setNotice(`✅ Pintura IA realista descarregada (${result.providerLabel}). Vê a prévia no painel 🎨 e vota 👍/👎 — se ficou irrealista, diz o motivo e vira lição.`);
    } catch (err) {
      setNotice(`⚠️ Pintura IA não conseguiu agora: ${err instanceof Error ? err.message : 'sem rota de visão a responder.'} A 🎨 Pintura local e o Clone continuam disponíveis.`);
    } finally { setAiPaintBusy(false); render(); }
  };

  // efeitos-galeria-meta-v173: galeria estilo Meta no trace. Código aplica
  // na foto de referência (Guardar/PNG/JPG sai com o efeito; Original
  // repõe). IA recria a folha em SVG com o estilo (chave no telemóvel).
  const applyGalleryEffect = async (ef: GalleryEffect, override?: { intensity: number; opts: Required<Omit<EffectOptions, 'intensity'>> }) => { // estilos-favoritos-v181
    if (effectBusy) return;
    if (ef.id === 'original') {
      if (originalTraceUrl) { setTraceUrl(originalTraceUrl); setNotice('Original reposto: foto de referência sem efeito.'); }
      else setNotice('Sem foto original para repor — carrega uma foto de referência primeiro.');
      return;
    }
    setEffectBusy(ef.id);
    try {
      if (ef.kind === 'ai') {
        if (!settings) { setNotice('⚠️ Efeito IA indisponível aqui: abre o trace a partir das Imagens. Os efeitos Código continuam.'); return; }
        if (!exportWithPhoto && visibleStrokes.length === 0) { setNotice('⚠️ Folha vazia para o efeito IA: mostra a foto ou desenha primeiro.'); return; }
        const loaded = await loadTraceClean(exportWithPhoto);
        if (traceUrl && exportWithPhoto && !loaded) { setNotice('⚠️ Não consegui ler esta foto para enviar à visão (CORS). Importa-a para a galeria e abre o Trace a partir dela.'); return; }
        const off = document.createElement('canvas'); off.width = W; off.height = H;
        render(true, off, exportWithPhoto);
        const scale = Math.min(1, 768 / Math.max(W, H));
        const small = document.createElement('canvas');
        small.width = Math.max(1, Math.round(W * scale)); small.height = Math.max(1, Math.round(H * scale));
        const sctx = small.getContext('2d'); if (!sctx) throw new Error('Canvas indisponível.');
        sctx.fillStyle = '#ffffff'; sctx.fillRect(0, 0, small.width, small.height);
        sctx.drawImage(off, 0, 0, small.width, small.height);
        const result = await improveSvgWithAi({ settings, imageDataUrl: small.toDataURL('image/jpeg', 0.88), width: W, height: H, guess: guess.guess, prompt: initialPrompt, style: 'effect', effectStyle: ef.aiStyle, onStatus: setNotice });
        setAiEffect(result.svg);
        downloadSvgText(result.svg, `space-memory-efeito-${ef.id}.svg`);
        setNotice(`✅ ${ef.label} descarregado em SVG (${result.providerLabel}): ilustração vetorial da visão. Prévia no painel Efeitos; vota 👍/👎 se ficou bom/mau.`);
        return;
      }
      if (!traceUrl) { setNotice('⚠️ Efeito Código aplica na foto de referência — carrega uma foto para trace primeiro (ou usa os efeitos IA sobre o desenho).'); return; }
      const loaded = await loadTraceClean(true);
      const img = traceImgRef.current;
      if (!loaded || !img || !img.naturalWidth) { setNotice('⚠️ Não consegui ler esta foto para o efeito (CORS). Importa-a para a galeria e abre o Trace a partir dela.'); return; }
      const cap = document.createElement('canvas');
      const sc = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
      cap.width = Math.max(1, Math.round(img.naturalWidth * sc)); cap.height = Math.max(1, Math.round(img.naturalHeight * sc));
      const cctx = cap.getContext('2d'); if (!cctx) throw new Error('Canvas indisponível.');
      cctx.drawImage(img, 0, 0, cap.width, cap.height);
      const usedIntensity = override?.intensity ?? effectIntensity; const usedOpts = override?.opts ?? effectOpts; // estilos-favoritos-v181
      const effected = await applyEffectToDataUrl(cap.toDataURL('image/png'), ef.id, { intensity: usedIntensity / 100, ...usedOpts }, 1280); // efeitos-avancados-v174
      setTraceUrl(effected); setIncludeTrace(true);
      if (traceOpacity < 0.5) setTraceOpacity(0.85);
      setLastEffect(ef); // estilos-favoritos-v181
      setNotice(`✅ Efeito ${ef.label} aplicado à foto (${usedIntensity}%). Ficou bom? Guarda como ⭐ favorito nos Efeitos para reutilizar. Guardar/PNG/JPG sai com o efeito.`);
      scrollToCanvas();
    } catch (err) {
      setNotice(`⚠️ Efeito ${ef.label} não conseguiu agora: ${err instanceof Error ? err.message : 'erro desconhecido.'} A foto ficou como estava.`);
    } finally { setEffectBusy(''); render(); }
  };

  // trace-pintura-clone-ativa-v172: ativar Pintura/Clone nunca é silencioso.
  // Antes os botões do painel só faziam setTool com a folha longe acima:
  // no telemóvel parecia que nada acontecia. Agora: aviso visível no topo,
  // estado ativo no botão e scroll suave até à folha para tocar/arrastar.
  const scrollToCanvas = () => { window.setTimeout(() => canvasRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); };
  const deactivateTool = () => { setTool('none'); setCloneArming(false); setNotice('Ferramenta desativada — tocar/arrastar na folha já não pinta nem desenha. Toca numa ferramenta (ex.: 🎨 Pintura local) para ativar. Desfazer/Refazer estão no topo.'); };
  const activateTool = (t: Tool, scroll = true) => {
    if (tool === t) { deactivateTool(); return; } // v178: tocar outra vez desativa
    setTool(t);
    if (t === 'paint') setNotice('🎨 Pintura local ATIVA — toca dentro de uma região com contorno fechado na folha (ex.: dentro do carro). Pinta com a cor atual, com luz/textura da foto. Sem contorno fechado, fecha primeiro com Caneta/Forma.');
    else if (t === 'clone') { if (!cloneSource) setCloneArming(true); setNotice(traceUrl ? (cloneSource && !cloneArming ? '🧬 Clone stamp ATIVO — origem já definida (mira azul na folha). Arrasta noutra zona para copiar a textura real da foto.' : '🧬 Clone stamp ATIVO — 1) toca na zona da foto que queres copiar (origem, mira azul) 2) arrasta onde queres colar.') : '🧬 Clone stamp ATIVO, mas copia da foto de referência — carrega primeiro uma foto para trace.'); }
    else if (t === 'fill') setNotice('🪣 Balde ATIVO — toca dentro de uma forma com contorno fechado para encher com a cor atual.');
    else setNotice(`Ferramenta ativa: ${t === 'hand' ? 'Mover' : t === 'eraser' ? 'Borracha' : t === 'shape' ? 'Forma' : t === 'text' ? 'Texto' : t === 'picker' ? 'Conta-gotas' : t === 'recolor' ? 'Recolorir traço' : t === 'pencil' ? 'Lápis' : t === 'brush' ? 'Pincel' : t === 'marker' ? 'Marcador' : t === 'spray' ? 'Spray' : 'Caneta'} — toca outra vez no botão para desativar.`);
    if (scroll) scrollToCanvas();
  };
  const toolBtn = (t: Tool, label: string, Icon: React.ElementType) => (
    <button type="button" onClick={() => activateTool(t, t === 'paint' || t === 'clone' || t === 'fill')} aria-pressed={tool === t} className={`min-h-[48px] min-w-0 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 ${tool === t ? 'bg-emerald-500 text-zinc-950' : 'bg-white/6 text-zinc-200 border border-white/10'}`}><Icon className="w-4 h-4 shrink-0" /><span className="truncate">{label}</span></button>
  );

  const requestClose = () => {
    const hasStrokes = layers.some((l) => (l.strokes || []).filter(validStroke).length > 0);
    const signature = JSON.stringify({ layers, format, bg, includeTrace, traceUrl });
    if (hasStrokes && signature !== savedSignatureRef.current) setCloseConfirmOpen(true);
    else onClose();
  };

  return (
    <div ref={rootRef} role="dialog" aria-label="Estúdio de desenho" className="sm-drawing-root fixed inset-0 z-[70] h-[100dvh] max-h-[100dvh] bg-[#050706] flex flex-col min-h-0 overflow-hidden">
      <div className="sm-drawing-header relative z-30 shrink-0 px-2 py-2 flex flex-wrap items-center gap-1.5 max-w-full overflow-x-hidden border-b border-white/10 bg-[#050706] pt-[max(0.5rem,env(safe-area-inset-top))]">
        <p className="flex-1 min-w-[120px] text-sm font-bold text-zinc-100 truncate">Desenho{initialPrompt ? ` · ${initialPrompt}` : ''}</p>
        <button type="button" onClick={undo} disabled={!past.length} aria-label="Desfazer último traço" className="min-h-[48px] min-w-[48px] px-2 rounded-xl bg-white/8 border border-white/10 text-zinc-100 text-[11px] font-bold flex items-center justify-center gap-1 shrink-0 disabled:opacity-40"><Undo2 className="w-4 h-4" /><span className="hidden min-[520px]:inline">Desfazer</span></button>
        <button type="button" onClick={redo} disabled={!future.length} aria-label="Refazer traço desfeito" className="min-h-[48px] min-w-[48px] px-2 rounded-xl bg-white/8 border border-white/10 text-zinc-100 text-[11px] font-bold flex items-center justify-center gap-1 shrink-0 disabled:opacity-40"><Redo2 className="w-4 h-4" /><span className="hidden min-[520px]:inline">Refazer</span></button>
        <button type="button" onClick={() => void toggleWide()} aria-pressed={wide} className={`min-h-[48px] px-2 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 ${wide ? 'bg-sky-400 text-zinc-950' : 'bg-white/8 text-zinc-100'}`}>{wide ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}<span className="hidden min-[430px]:inline">{wide ? 'Sair' : 'Tela cheia'}</span></button>
        <button type="button" onClick={downloadLocalSvg} aria-label="Descarregar SVG local vetorizado e suavizado" className="min-h-[48px] px-2 rounded-xl bg-white/8 text-zinc-100 text-[11px] font-bold shrink-0">SVG</button>
        <button type="button" onClick={() => void exportImage(false, 'png')} disabled={!!exporting} aria-busy={exporting === 'png'} className="min-h-[48px] px-2 rounded-xl bg-white/8 text-zinc-100 text-[11px] font-bold flex items-center gap-1 shrink-0 disabled:opacity-60"><Download className="w-4 h-4" />{exporting === 'png' ? '⏳' : 'PNG'}</button>
        <button type="button" onClick={() => void exportImage(false, 'jpg')} disabled={!!exporting} aria-busy={exporting === 'jpg'} aria-label="Descarregar imagem final JPG" className="min-h-[48px] px-2 rounded-xl bg-white/8 text-zinc-100 text-[11px] font-bold flex items-center gap-1 shrink-0 disabled:opacity-60"><Download className="w-4 h-4" />{exporting === 'jpg' ? '⏳' : 'JPG'}</button>
        <button type="button" onClick={() => void exportImage(true, 'png')} disabled={!!exporting} aria-busy={exporting === 'guardar'} className="min-h-[48px] px-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-[11px] font-bold flex items-center gap-1 shrink-0 disabled:opacity-60"><Save className="w-4 h-4" />{exporting === 'guardar' ? 'A guardar…' : 'Guardar'}</button>
        <button type="button" onClick={requestClose} aria-label="Fechar estúdio de desenho" className="min-h-[48px] min-w-[48px] rounded-xl bg-white/8 text-zinc-200 flex items-center justify-center shrink-0"><X className="w-5 h-5" /></button>
      </div>

      {notice && <p role="status" aria-live="polite" className="relative z-30 shrink-0 mx-2 mt-2 rounded-xl border border-sky-300/30 bg-sky-400/10 px-3 py-2 text-[11px] font-semibold text-sky-50">{notice}</p>}
      <div className={`sm-drawing-body relative z-0 flex-1 min-h-0 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] mx-auto w-full flex flex-col gap-2.5 [&>*]:shrink-0 ${wide ? 'overflow-hidden max-w-none [&>section]:hidden [&>.assist]:hidden' : 'overflow-y-auto overscroll-contain scroll-pt-3 max-w-7xl landscape:grid landscape:grid-cols-[minmax(0,1fr)_300px] lg:grid-cols-[minmax(0,1fr)_330px] landscape:items-start'}`}>
        <div data-drawing-format={format} className={`sm-drawing-canvas-wrap relative mx-auto w-full ${wide ? 'flex-1 min-h-0 flex flex-col' : 'max-w-[560px] landscape:max-w-[min(100%,calc(100dvh-110px))] lg:max-w-[min(74dvh,760px)] landscape:col-start-1 landscape:row-start-1 landscape:row-span-8 landscape:sticky landscape:top-0'}`}>
          <div className="sm-drawing-zoombar sticky top-0 z-20 mb-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar rounded-xl bg-[#050706]/95 backdrop-blur px-1 py-1" aria-label="Zoom do trace e auto-correção do desenho">
            <button type="button" onClick={() => zoomBy(0.8)} aria-label="Afastar zoom" className="min-h-[48px] min-w-[48px] rounded-xl bg-white/8 border border-white/10 text-zinc-100 flex items-center justify-center shrink-0"><ZoomOut className="w-5 h-5" /></button>
            <span className="text-xs font-bold text-zinc-200 min-w-[74px] text-center shrink-0">Zoom {Math.round(view.scale * 100)}%</span>
            <button type="button" onClick={() => zoomBy(1.25)} aria-label="Aproximar zoom" className="min-h-[48px] min-w-[48px] rounded-xl bg-white/8 border border-white/10 text-zinc-100 flex items-center justify-center shrink-0"><ZoomIn className="w-5 h-5" /></button>
            <button type="button" onClick={() => { setView({ scale: 1, x: 0, y: 0 }); scrollToCanvas(); }} className="min-h-[48px] px-2.5 rounded-xl bg-white/8 border border-white/10 text-zinc-100 text-[11px] font-bold shrink-0">Repor vista</button>
            <button type="button" onClick={() => (tool === 'hand' ? deactivateTool() : activateTool('hand', false))} aria-pressed={tool === 'hand'} className={`min-h-[48px] px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 ${tool === 'hand' ? 'bg-sky-400 text-zinc-950' : 'bg-white/8 border border-white/10 text-zinc-100'}`}><Hand className="w-4 h-4" />Mover</button>
            <button type="button" onClick={autoCorrectLast} className="min-h-[48px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-[11px] font-bold shrink-0">✨ Auto-corrigir forma</button>
            <span className={`text-[11px] font-bold shrink-0 rounded-full px-2 py-1 ${tool === 'none' ? 'bg-white/8 text-zinc-300' : 'bg-emerald-500/20 text-emerald-100'}`}>{tool === 'none' ? '○ Nenhuma ferramenta ativa — toca numa para pintar/desenhar' : `● ${toolLabel} ativa — toca no botão outra vez para desativar`}</span>
            <span className="text-[11px] text-zinc-400 shrink-0">2 dedos: zoom/mover</span>
          </div>
          <div className={`relative overflow-hidden rounded-2xl ${wide ? 'flex-1 min-h-0 flex items-center justify-center' : ''}`}>
            <div className="relative w-full" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`, transformOrigin: 'center center', width: wide ? `min(100%, calc((100dvh - 205px) * ${W} / ${H}))` : undefined, marginInline: wide ? 'auto' : undefined }}>
              <canvas ref={canvasRef} width={W} height={H} aria-label="Folha de desenho: desenha com o dedo, dois dedos fazem zoom e movem"
                style={{ aspectRatio: `${W} / ${H}` }}
                className={`block w-full max-w-full rounded-2xl border border-white/15 select-none ${tool === 'none' ? 'touch-pan-y' : 'touch-none'}`}
                onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onLostPointerCapture={onUp} />
              {grid && <div aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl" style={{ backgroundImage: 'linear-gradient(to right, rgba(16,185,129,.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,185,129,.18) 1px, transparent 1px)', backgroundSize: '10% 10%' }} />}
            </div>
          </div>
        </div>

        {/* v343 ferramentas rápidas sempre visíveis: lápis no primeiro ecrã, sem corte à direita (scroll contido) */}
        {!wide && (
          <div className="sm-drawing-quick shrink-0 flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.04] p-2 max-w-full" aria-label="Ferramentas rápidas de desenho">
            {toolBtn('pencil', 'Lápis', Pencil)}{toolBtn('pen', 'Caneta', PenTool)}{toolBtn('brush', 'Pincel', Brush)}{toolBtn('eraser', 'Borracha', Eraser)}{toolBtn('fill', 'Balde', PaintBucket)}{toolBtn('shape', 'Forma', Shapes)}{toolBtn('text', 'Texto', Type)}{toolBtn('hand', 'Mover', Hand)}
          </div>
        )}
        {wide && (
          <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.04] p-2 max-w-full">
            {toolBtn('pencil', 'Lápis', Pencil)}{toolBtn('pen', 'Caneta', PenTool)}{toolBtn('brush', 'Pincel', Brush)}{toolBtn('marker', 'Marcador', Highlighter)}{toolBtn('spray', 'Spray', SprayCan)}{toolBtn('fill', 'Balde', PaintBucket)}{toolBtn('paint', 'Pintura', Paintbrush)}{toolBtn('clone', 'Clone', Copy)}{toolBtn('shape', 'Forma', Shapes)}{toolBtn('eraser', 'Borracha', Eraser)}{toolBtn('hand', 'Mover', Hand)}
            <button type="button" onClick={autoCorrectLast} className="min-h-[48px] px-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold shrink-0">✨ Auto-corrigir</button>
            <label className="flex items-center gap-1.5 text-[11px] text-zinc-200 shrink-0">{toolLabel} {size}<input type="range" min={1} max={60} value={size} onChange={(e) => setSize(Number(e.target.value))} aria-label={`Tamanho ${toolLabel}`} className="w-28 accent-emerald-400" /></label>
            {traceUrl && <label className="flex items-center gap-1.5 text-[11px] text-sky-100 shrink-0">Foto {Math.round(traceOpacity * 100)}%<input type="range" min={0} max={100} value={Math.round(traceOpacity * 100)} onChange={(e) => setTraceOpacity(Number(e.target.value) / 100)} aria-label="Opacidade da foto de referência" className="w-24 accent-sky-400" /></label>}
            <button type="button" onClick={undo} className="min-h-[48px] px-2.5 rounded-xl bg-white/6 border border-white/10 text-zinc-200 text-xs font-bold flex items-center gap-1 shrink-0"><Undo2 className="w-4 h-4" />Desfazer</button>
            <button type="button" onClick={redo} disabled={!future.length} className="min-h-[48px] px-2.5 rounded-xl bg-white/6 border border-white/10 text-zinc-200 text-xs font-bold flex items-center gap-1 shrink-0 disabled:opacity-40"><Redo2 className="w-4 h-4" />Refazer</button>
          </div>
        )}
        {!wide && (
          <section aria-label="Ferramentas locais trace sem IA" className="rounded-2xl border border-emerald-300/35 bg-emerald-400/10 p-3 space-y-2">
            <p className="text-sm font-black text-emerald-50">🧰 Ferramentas locais · Trace sem IA</p>
            <p className="text-[11px] text-zinc-200">Carrega uma foto (ex.: Mona Lisa), extrai as linhas e desenha por cima. Sem IA, sem quota, no telemóvel.</p>
            <div className="flex flex-wrap gap-1.5">
              <label className="min-h-[52px] px-3 rounded-xl bg-sky-500 text-zinc-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"><Upload className="w-4 h-4" />Foto para trace
                <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value=''; if (!f || !(await inspectUpload(f, 'image')).ok) return; const r = new FileReader(); r.onload = () => { setTraceUrl(String(r.result)); setIncludeTrace(true); setTraceLinesUrl(''); setShowTraceLines(false); setNotice('Foto carregada. Agora toca em Extrair linhas da foto.'); }; r.readAsDataURL(f); }} /></label>
              <button type="button" onClick={makeLines} disabled={!traceUrl} className="min-h-[52px] px-3 rounded-xl bg-violet-500 text-white text-xs font-black disabled:opacity-40">✒️ Extrair linhas da foto</button>
              {traceLinesUrl && <button type="button" onClick={() => setShowTraceLines((v) => !v)} className="min-h-[52px] px-3 rounded-xl bg-white/10 text-zinc-100 text-xs font-bold">{showTraceLines ? 'Esconder linhas' : 'Mostrar linhas'}</button>}
            </div>
          </section>
        )}
        <div className="assist rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-xs text-zinc-200 landscape:col-start-2">
          <div className="flex items-center gap-2">
            <p className="flex-1 min-w-0">🤖 <b>Assistente suave (opcional)</b> — sugere, tu decides; só sugere depois de parares de desenhar. Nada é desenhado sem tocares. <span className="text-zinc-500">Princípios open-source, código próprio, sem copiar.</span>{(() => { const sk = loadSkills().find((x) => x.id === DRAWING_SKILL_ID); return sk && sk.evidence > 0 ? <span className="block mt-1 text-emerald-200/90">🎨 Skill de desenho ({sk.confidence}% · {sk.evidence} sinais): {sk.instructions.split('Lógica do artista aprendida:')[1] || 'a aprender a tua lógica e os teus projetos para sugerir melhor.'}</span> : <span className="block mt-1 text-zinc-400">🎨 Skill de desenho a aprender: guarda desenhos e ela aprende a tua lógica/projetos para assistir, sem fazer tudo.</span>; })()}</p>
            <button type="button" aria-pressed={gentle} onClick={() => { const next = !gentle; setGentle(next); try { localStorage.setItem('sm_sketch_suggestions_v121', next ? 'on' : 'off'); } catch { /* */ } }} className={`min-h-[48px] px-3 rounded-full text-[11px] font-bold shrink-0 ${gentle ? 'bg-emerald-500 text-zinc-950' : 'bg-white/6 text-zinc-300 border border-white/10'}`}>{gentle ? 'Sugestões ON' : 'Sugestões OFF'}</button>
          </div>
          {gentle && idle && !drawingNow && Date.now() > snoozeUntil && allStrokes.length > 0 ? (
            <>
              <p className="mt-1.5">Parece <b>{guess.guess}</b>{guess.confidence ? ` · ${guess.confidence}%` : ''}. <span className="text-violet-200/80">{guess.detail}</span></p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {perfectKind && <button type="button" onClick={perfectify} className="min-h-[48px] px-2.5 rounded-full bg-emerald-400/25 border border-emerald-300/40 text-emerald-50 text-[11px] font-bold">✨ Aperfeiçoar forma</button>}
                {guess.suggestions.slice(0, 3).map((sg) => <span key={sg.id + sg.label} className="inline-flex gap-1"><button type="button" onClick={() => addShape(sg.id)} className="min-h-[48px] px-2.5 rounded-full bg-violet-400/20 border border-violet-300/30 text-violet-50 text-[11px] font-semibold">{sg.label}</button><button type="button" aria-label={`Ver linha-guia fantasma: ${sg.label}`} onClick={() => previewGhost(sg.id, sg.label)} className="min-h-[48px] px-2.5 rounded-full bg-cyan-400/20 border border-cyan-300/40 text-cyan-50 text-[11px] font-bold">👻 Guia</button></span>)}
                <button type="button" onClick={() => setSnoozeUntil(Date.now() + 60000)} className="min-h-[48px] px-2.5 rounded-full bg-white/6 border border-white/10 text-zinc-300 text-[11px] font-semibold">Agora não (1 min)</button>
              </div>
            </>
          ) : <p className="mt-1.5 text-zinc-400">{gentle ? 'Desenha à vontade: as ideias aparecem só numa pausa, sem chatear.' : 'Sugestões desligadas. As formas perfeitas continuam em baixo.'}</p>}
          {allStrokes.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button type="button" onClick={autoCorrectLast} className="min-h-[48px] px-2.5 rounded-full bg-emerald-400/25 border border-emerald-300/40 text-emerald-50 text-[11px] font-bold">✨ Auto-corrigir último traço</button>
              <button type="button" onClick={fillLast} className="min-h-[48px] px-2.5 rounded-full bg-pink-400/20 border border-pink-300/30 text-pink-50 text-[11px] font-bold">🎨 Pintar forma</button>
              <button type="button" onClick={centerFit} className="min-h-[48px] px-2.5 rounded-full bg-sky-400/20 border border-sky-300/30 text-sky-50 text-[11px] font-bold">⊙ Centrar e ajustar</button>
              <button type="button" onClick={cleanDots} className="min-h-[48px] px-2.5 rounded-full bg-white/6 border border-white/10 text-zinc-200 text-[11px] font-bold">🧹 Limpar pontinhos</button>
              <button type="button" onClick={completeScene} className="min-h-[48px] px-2.5 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-50 text-[11px] font-bold">🌅 Completar cena</button>
            </div>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-zinc-400">Paletas:</span>
            {Object.entries(PALETTES).map(([name, cols]) => (
              <span key={name} className="flex items-center gap-1 rounded-full border border-white/10 bg-black/25 px-2 py-1">
                <span className="text-[10px] text-zinc-300">{name}</span>
                {cols.map((c) => <button key={c} type="button" aria-label={`Cor ${c} da paleta ${name}`} onClick={() => setColor(c)} className={`w-6 h-6 rounded-full border ${color === c ? 'border-emerald-300 scale-110' : 'border-white/25'}`} style={{ background: c }} />)}
              </span>
            ))}
          </div>

          <div className="mt-3 rounded-xl border border-cyan-300/25 bg-cyan-400/[0.07] p-2.5" aria-label="Guia passo a passo do assistente">
            <div className="flex items-center gap-2">
              <p className="flex-1 min-w-0 text-[11px] font-bold text-cyan-50">🧭 Guia passo a passo {traceUrl ? '(trace)' : '(desenho livre)'} · passo {Math.min(guideStep, guide.length - 1) + 1}/{guide.length}</p>
              <div className="flex gap-1" aria-hidden>{guide.map((g, i) => <span key={g.id} className={`w-2 h-2 rounded-full ${g.done ? 'bg-emerald-400' : i === guideStep ? 'bg-cyan-300' : 'bg-white/20'}`} />)}</div>
            </div>
            <p className="mt-1 text-xs text-zinc-100"><b>{activeGuide.title}:</b> {activeGuide.instruction}</p>
            <p className="mt-0.5 text-[11px] text-zinc-400">Porquê: {activeGuide.why} · Ferramenta: {activeGuide.toolTip}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {activeGuide.ghostId && <button type="button" onClick={() => previewGhost(activeGuide.ghostId as string, activeGuide.ghostLabel || activeGuide.title)} className="min-h-[48px] px-2.5 rounded-full bg-cyan-400/25 border border-cyan-300/40 text-cyan-50 text-[11px] font-bold">👻 Ver linha-guia</button>}
              <button type="button" disabled={guideStep === 0} onClick={() => setGuideStep((v) => Math.max(0, v - 1))} className="min-h-[48px] px-2.5 rounded-full bg-white/6 border border-white/10 text-zinc-200 text-[11px] font-bold disabled:opacity-40">← Anterior</button>
              <button type="button" onClick={() => setGuideStep((v) => Math.min(guide.length - 1, v + 1))} className="min-h-[48px] px-2.5 rounded-full bg-emerald-500 text-zinc-950 text-[11px] font-bold">{guideStep >= guide.length - 1 ? '✓ Último passo' : 'Feito · seguinte →'}</button>
            </div>
            <ol className="mt-2 space-y-0.5 text-[11px] text-zinc-400">
              {guide.map((g, i) => <li key={g.id}><button type="button" onClick={() => setGuideStep(i)} className={`text-left ${i === guideStep ? 'text-cyan-100 font-bold' : ''}`}>{g.done ? '✅' : i === guideStep ? '▶️' : '○'} {g.title}</button></li>)}
            </ol>
          </div>
          {ghost && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-cyan-300/40 bg-cyan-400/10 p-2" role="status">
              <p className="flex-1 min-w-[140px] text-[11px] text-cyan-50">👻 <b>Linha-guia fantasma:</b> {ghost.label} — tracejado na folha, não exporta nem guarda.</p>
              <button type="button" onClick={acceptGhost} className="min-h-[48px] px-3 rounded-full bg-emerald-500 text-zinc-950 text-[11px] font-bold">✓ Aceitar guia</button>
              <button type="button" onClick={() => { setGhost(null); setNotice('Linha-guia dispensada. Nada foi desenhado.'); }} className="min-h-[48px] px-3 rounded-full bg-white/8 border border-white/15 text-zinc-100 text-[11px] font-bold">✕ Dispensar</button>
            </div>
          )}
        </div>

        <section aria-label="Formato da folha" className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 landscape:col-start-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">Formato da folha · tela maior</p>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(FORMATS) as FormatKey[]).map((f) => (
              <button key={f} type="button" aria-pressed={format === f} onClick={() => void changeFormat(f)} className={`min-h-[48px] px-3 rounded-xl text-[11px] font-bold ${format === f ? 'bg-sky-400 text-zinc-950' : 'bg-white/6 text-zinc-200 border border-white/10'}`}>{FORMATS[f].label}</button>
            ))}
            <button type="button" onClick={() => void toggleWide()} className="min-h-[48px] px-3 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-50 text-[11px] font-bold">⛶ Tela cheia / vertical</button>
          </div>
          <p className="mt-1.5 text-[11px] text-zinc-400">Tela cheia fica em vertical/retrato (se o navegador deixar bloquear a orientação) e esconde os painéis: só folha e ferramentas essenciais. Mudar de formato adapta o desenho, não apaga.</p>
        </section>

        <section aria-label="Templates de canvas" className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 landscape:col-start-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">Templates de canvas (guia, não exporta)</p>
          <div className="flex flex-wrap gap-1.5">
            {CANVAS_TEMPLATES.map((t) => (
              <button key={t.id} type="button" aria-pressed={template?.id === t.id} title={`${t.use} · ${t.ratio}`} onClick={() => { setTemplate(template?.id === t.id ? null : t); setShowGuide(true); setNotice(template?.id === t.id ? 'Template removido.' : `Template ${t.name}: ${t.use}. As linhas azuis são só guia.`); }} className={`min-h-[48px] px-2.5 rounded-xl text-[11px] font-bold ${template?.id === t.id ? 'bg-sky-400 text-zinc-950' : 'bg-white/6 text-zinc-200 border border-white/10'}`}>{t.emoji} {t.name}</button>
            ))}
          </div>
          {template && (
            <div className="mt-2 space-y-1.5">
              <p className="text-[11px] text-sky-100">{template.use} · {template.ratio}. Prompt sugerido: <i>{template.promptHint}</i></p>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setShowGuide((v) => !v)} className="min-h-[48px] px-3 rounded-full bg-white/8 text-zinc-100 text-[11px] font-bold">{showGuide ? 'Esconder guia' : 'Mostrar guia'}</button>
                <button type="button" onClick={() => { void navigator.clipboard?.writeText(template.promptHint); setNotice('Prompt do template copiado: cola no compositor de imagem.'); }} className="min-h-[48px] px-3 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-50 text-[11px] font-bold">Copiar prompt do template</button>
              </div>
            </div>
          )}
        </section>

        <section aria-label="Ferramentas de desenho" className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 landscape:col-start-2"><p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">Ferramentas</p><div className="grid grid-cols-2 min-[420px]:grid-cols-3 gap-1.5">
          {toolBtn('pencil', 'Lápis', Pencil)}{toolBtn('pen', 'Caneta', PenTool)}{toolBtn('brush', 'Pincel', Brush)}{toolBtn('marker', 'Marcador', Highlighter)}{toolBtn('spray', 'Spray', SprayCan)}{toolBtn('fill', 'Balde de tinta', PaintBucket)}{toolBtn('paint', '🎨 Pintura realista', Paintbrush)}{toolBtn('clone', '🧬 Clone stamp', Copy)}{toolBtn('recolor', 'Recolorir traço', Palette)}{toolBtn('shape', 'Forma', Shapes)}{toolBtn('text', 'Texto', Type)}{toolBtn('eraser', 'Borracha', Eraser)}{toolBtn('picker', 'Conta-gotas', Eye)}{toolBtn('hand', 'Mover/zoom', Hand)}
          <button type="button" onClick={undo} className="min-h-[48px] px-2.5 rounded-xl bg-white/6 border border-white/10 text-zinc-200 text-xs font-bold flex items-center gap-1"><Undo2 className="w-4 h-4" />Desfazer</button>
          <button type="button" onClick={redo} disabled={!future.length} className="min-h-[48px] px-2.5 rounded-xl bg-white/6 border border-white/10 text-zinc-200 text-xs font-bold flex items-center gap-1 disabled:opacity-40"><Redo2 className="w-4 h-4" />Refazer</button>
        </div>
          {tool === 'shape' && (
            <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Tipo de forma por arrastar">
              {SHAPE_KINDS.map((k) => <button key={k.id} type="button" aria-pressed={shapeKind === k.id} onClick={() => setShapeKind(k.id)} className={`min-h-[48px] px-2.5 rounded-full text-[11px] font-bold ${shapeKind === k.id ? 'bg-sky-400 text-zinc-950' : 'bg-white/6 text-zinc-200 border border-white/10'}`}>{k.label}</button>)}
              <button type="button" aria-pressed={shapeFilled} onClick={() => setShapeFilled((v) => !v)} className={`min-h-[48px] px-2.5 rounded-full text-[11px] font-bold ${shapeFilled ? 'bg-pink-400 text-zinc-950' : 'bg-white/6 text-zinc-200 border border-white/10'}`}>Preenchida</button>
              <p className="w-full text-[11px] text-zinc-400">Arrasta na folha do início ao fim da forma; solta para fixar.</p>
            </div>
          )}
          {tool === 'text' && (
            <label className="mt-2 block text-[11px] text-zinc-300">Texto a colocar (depois toca na folha)
              <input value={textValue} onChange={(e) => setTextValue(e.target.value)} placeholder="Ex.: o meu gato" aria-label="Texto a colocar no desenho" className="mt-1 w-full min-h-[48px] rounded-xl bg-black/40 border border-white/15 px-3 text-sm text-zinc-50" />
            </label>
          )}
          {tool === 'fill' && <p className="mt-2 text-[11px] text-zinc-400">🪣 Toca dentro de uma forma com contorno fechado para encher com a cor atual. Sem contorno, enche quase a folha toda.</p>}
          {tool === 'paint' && (
            <div className="mt-2 space-y-1.5">
              <p className="text-[11px] text-zinc-400">🎨 <b>Pintura realista:</b> toca dentro de uma região fechada (ex.: dentro do carro/gato) e ela é pintada com a cor atual preservando luz, sombra e textura da foto — não fica cor chapada. Fecha o contorno primeiro.</p>
              <label className="block text-[11px] text-zinc-300">Intensidade da pintura: {Math.round(paintStrength * 100)}%<input type="range" min={15} max={100} value={Math.round(paintStrength * 100)} onChange={(e) => setPaintStrength(Number(e.target.value) / 100)} aria-label="Intensidade da pintura realista" className="w-full accent-pink-400" /></label>
            </div>
          )}
          {tool === 'clone' && (
            <div className="mt-2 space-y-1.5">
              <p className="text-[11px] text-zinc-400">🧬 <b>Clone stamp:</b> {cloneSource && !cloneArming ? 'origem definida — arrasta noutra zona para copiar os píxeis/textura reais da foto (tamanho = pincel do clone).' : 'toca primeiro na zona da foto que queres copiar (origem), depois arrasta onde queres colar.'}</p>
              <button type="button" onClick={() => { setCloneArming(true); setNotice('🧬 Toca na folha onde fica a nova origem do clone.'); }} className="min-h-[48px] px-3 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-50 text-[11px] font-bold">◎ Definir origem do clone</button>
            </div>
          )}
          {tool === 'recolor' && <p className="mt-2 text-[11px] text-zinc-400">🎨 Toca em cima de um traço para mudar a cor dele para a cor atual. Em baixo, em Cor e espessura, também podes recolorir o último traço, a camada ativa ou todos.</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button type="button" aria-pressed={autoSnap} onClick={() => { setAutoSnap((v) => !v); setNotice(autoSnap ? '🧲 Autocorreção desligada: as linhas ficam exatamente como desenhas.' : '🧲 Autocorreção ligada: ao soltar, a linha agarra-se ao contorno da foto (carro, gato, objeto).'); }} className={`min-h-[48px] px-3 rounded-full text-[11px] font-bold ${autoSnap ? 'bg-violet-400 text-zinc-950' : 'bg-white/6 text-zinc-300 border border-white/10'}`}>🧲 Agarrar às linhas da foto</button>
            {([['Suavizar traço', smooth, setSmooth], ['Simetria ↔', symmetry, setSymmetry], ['Grelha guia', grid, setGrid]] as const).map(([label, val, set]) => (
              <button key={label} type="button" aria-pressed={val} onClick={() => set(!val)} className={`min-h-[48px] px-3 rounded-full text-[11px] font-bold ${val ? 'bg-emerald-500 text-zinc-950' : 'bg-white/6 text-zinc-300 border border-white/10'}`}>{label}</button>
            ))}
          </div>
        </section>

        <section aria-label="Cores e espessura" className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 landscape:col-start-2"><p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">Cor e espessura</p><div className="flex flex-wrap items-center gap-1.5">
          {COLORS.map((c) => <button key={c} type="button" aria-label={`Cor ${c}`} onClick={() => setColor(c)} className={`w-9 h-9 rounded-full border-2 ${color === c ? 'border-emerald-400 scale-110' : 'border-white/25'}`} style={{ background: c }} />)}
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Cor personalizada" className="w-10 h-10 rounded-lg bg-transparent" />
          <label className="flex-1 min-w-[150px] text-[11px] text-zinc-300">Tamanho {toolLabel}: {size}px <span aria-hidden className="inline-block rounded-full align-middle ml-1" style={{ width: Math.min(36, Math.max(3, size)), height: Math.min(36, Math.max(3, size)), background: color }} /><input type="range" min={1} max={60} value={size} onChange={(e) => setSize(Number(e.target.value))} aria-label={`Tamanho ${toolLabel}`} className="w-full accent-emerald-400" /></label>
          <div className="flex gap-1.5">{[['Fino', 3], ['Médio', 8], ['Grosso', 18], ['Muito grosso', 36]].map(([label, v]) => <button key={label} type="button" onClick={() => setSize(Number(v))} className={`min-h-[48px] px-2.5 rounded-full text-[11px] font-bold ${size === v ? 'bg-emerald-500 text-zinc-950' : 'bg-white/6 text-zinc-300 border border-white/10'}`}>{label}</button>)}</div>
          <p className="w-full text-[11px] text-zinc-500">Cada ferramenta guarda o seu tamanho: lápis {sizes.pencil} · caneta {sizes.pen} · pincel {sizes.brush} · marcador {sizes.marker} · spray {sizes.spray} · clone {sizes.clone} · borracha {sizes.eraser}.</p>
          <div className="flex flex-wrap gap-1.5" aria-label="Mudar cor dos traços já desenhados">
            <span className="w-full text-[11px] font-bold text-zinc-300">Mudar cor dos traços para a cor atual:</span>
            <button type="button" onClick={() => recolorByMode('last')} className="min-h-[48px] px-3 rounded-full bg-pink-400/20 border border-pink-300/30 text-pink-50 text-[11px] font-bold">Último traço</button>
            <button type="button" onClick={() => recolorByMode('layer')} className="min-h-[48px] px-3 rounded-full bg-pink-400/20 border border-pink-300/30 text-pink-50 text-[11px] font-bold">Camada ativa</button>
            <button type="button" onClick={() => recolorByMode('all')} className="min-h-[48px] px-3 rounded-full bg-pink-400/20 border border-pink-300/30 text-pink-50 text-[11px] font-bold">Todos os traços</button>
          </div>
        </div></section>

        <section aria-label="Formas e fundo" className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 landscape:col-start-2"><p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">Formas · Fundo</p>
          <p className="text-[11px] text-zinc-400 mb-1.5">Formas por arrastar (toca e arrasta na folha):</p>
          <div className="flex flex-wrap gap-1.5">
          {SHAPE_KINDS.map((k) => <button key={k.id} type="button" aria-pressed={tool === 'shape' && shapeKind === k.id} onClick={() => { setShapeKind(k.id); setTool('shape'); setNotice(`Forma ${k.label} ativa — arrasta na folha do início ao fim e solta para fixar.`); scrollToCanvas(); }} className={`min-h-[48px] px-2.5 rounded-full text-[11px] font-bold ${tool === 'shape' && shapeKind === k.id ? 'bg-sky-400 text-zinc-950' : 'bg-sky-500/15 border border-sky-400/25 text-sky-100'}`}>{k.label}</button>)}
          </div>
          <p className="text-[11px] text-zinc-400 mt-2.5 mb-1.5">Fundo da folha (entra no Guardar/PNG/JPG):</p>
          <div className="flex flex-wrap gap-1.5">
          {TRACE_BACKGROUNDS.map((b) => <button key={b.id} type="button" aria-pressed={bg === b.id} onClick={() => { setBg(b.id); setNotice(`Fundo ${b.label} aplicado à folha — sai no Guardar/PNG/JPG.`); }} className={`min-h-[48px] px-2.5 rounded-full text-[11px] font-bold border ${bg === b.id ? 'border-emerald-300 ring-2 ring-emerald-400/60 text-zinc-950' : 'border-white/20 text-zinc-100'}`} style={{ background: `linear-gradient(135deg, ${b.from}, ${b.to})` }}><span className="bg-black/45 text-white rounded-full px-1.5 py-0.5">{b.label}</span></button>)}
          </div></section>

        <section aria-label="Camadas" className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 landscape:col-start-2">
          <div className="flex items-center gap-2"><Layers className="w-4 h-4 text-emerald-300" /><p className="flex-1 text-xs font-bold text-zinc-100">Camadas</p>
            <button type="button" onClick={() => commit([...layers, { id: uid(), name: `Camada ${layers.length + 1}`, visible: true, opacity: 1, strokes: [] }], layers.length)} className="min-h-[48px] px-2.5 rounded-lg bg-emerald-500/15 text-emerald-200 text-[11px] font-bold flex items-center gap-1"><Plus className="w-3.5 h-3.5" />Nova</button></div>
          <div className="mt-2 space-y-1.5">
            {layers.map((l, i) => (
              <div key={l.id} className={`flex items-center gap-1.5 rounded-xl px-2 py-1.5 ${i === activeLayer ? 'bg-emerald-500/15 border border-emerald-400/30' : 'bg-black/30 border border-white/8'}`}>
                <button type="button" onClick={() => setActiveLayer(i)} className="flex-1 min-w-0 text-left text-xs text-zinc-100 truncate">{l.name} · {(l.strokes || []).filter(validStroke).length} traço(s)</button>
                <input type="range" min={10} max={100} value={Math.round(l.opacity * 100)} aria-label={`Opacidade ${l.name}`} onChange={(e) => setLayers((p) => p.map((x, j) => (j === i ? { ...x, opacity: Number(e.target.value) / 100 } : x)))} className="w-16 accent-emerald-400" />
                <select value={l.blend || 'source-over'} aria-label={`Mistura ${l.name}`} onChange={(e) => commit(layers.map((x, j) => (j === i ? { ...x, blend: e.target.value as TraceBlend } : x)))} className="min-h-[48px] max-w-[104px] px-1.5 rounded-lg bg-black/60 border border-white/10 text-[11px] text-zinc-100">
                  {TRACE_BLENDS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
                <button type="button" aria-label={l.visible ? `Esconder ${l.name}` : `Mostrar ${l.name}`} onClick={() => commit(layers.map((x, j) => (j === i ? { ...x, visible: !x.visible } : x)))} className="min-h-[48px] min-w-[40px] rounded-lg bg-white/6 text-zinc-200 flex items-center justify-center">{l.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}</button>
                <button type="button" aria-label={`Duplicar ${l.name}`} onClick={() => { const copy = { ...l, id: uid(), name: `${l.name} cópia`, strokes: cloneLayers([l])[0].strokes }; commit([...layers.slice(0, i + 1), copy, ...layers.slice(i + 1)], i + 1); }} className="min-h-[48px] min-w-[40px] rounded-lg bg-white/6 text-zinc-200 flex items-center justify-center text-xs font-black">⧉</button>
                <button type="button" aria-label={`Mover ${l.name} para a frente`} disabled={i === layers.length - 1} onClick={() => { const n = [...layers]; [n[i], n[i + 1]] = [n[i + 1], n[i]]; commit(n, i + 1); }} className="min-h-[48px] min-w-[36px] rounded-lg bg-white/6 text-zinc-200 flex items-center justify-center text-xs font-black disabled:opacity-30">↑</button>
                <button type="button" aria-label={`Mover ${l.name} para trás`} disabled={i === 0} onClick={() => { const n = [...layers]; [n[i], n[i - 1]] = [n[i - 1], n[i]]; commit(n, i - 1); }} className="min-h-[48px] min-w-[36px] rounded-lg bg-white/6 text-zinc-200 flex items-center justify-center text-xs font-black disabled:opacity-30">↓</button>
                <button type="button" aria-label={`Apagar ${l.name}`} disabled={layers.length === 1} onClick={() => commit(layers.filter((_, j) => j !== i), 0)} className="min-h-[48px] min-w-[40px] rounded-lg bg-white/6 text-zinc-300 flex items-center justify-center disabled:opacity-30"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        </section>



        <section aria-label="Efeitos estilo Meta" className="rounded-2xl border border-emerald-300/30 bg-emerald-400/[0.06] p-3 space-y-2 landscape:col-start-2">
          <p className="text-xs font-bold text-emerald-50">✨ Efeitos</p>
          <p className="text-[11px] leading-relaxed text-zinc-300">Como na Meta: <b>Para ti · Spotlight · Film Effects · Ilustração</b>. <b>Código</b> aplica na foto real, sem quota (Super HD, Flash, Esboço, Animé…). <b>IA</b> usa a visão que já tens (OpenRouter/NVIDIA/Gemini) e recria em SVG ilustrado.</p>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar" role="tablist" aria-label="Categorias de efeitos do trace">
            {EFFECT_CATEGORIES.map((cat) => (
              <button key={cat.id} type="button" role="tab" aria-selected={effectCategory === cat.id} onClick={() => setEffectCategory(cat.id)} className={`min-h-[48px] px-3.5 rounded-full text-xs font-black whitespace-nowrap shrink-0 ${effectCategory === cat.id ? 'bg-zinc-100 text-zinc-950' : 'bg-white/6 border border-white/12 text-zinc-200'}`}>{cat.label}</button>
            ))}
          </div>
          {/* estilos-favoritos-v181: favoritos partilhados editor/chat/trace */}
          <div className="rounded-2xl border border-amber-300/30 bg-amber-400/8 p-2.5 space-y-1.5" aria-label="Os meus favoritos de estilo no trace">
            <p className="text-[11px] font-black text-amber-100">⭐ Os meus favoritos</p>
            {favoriteStyles.length ? (
              <div className="flex flex-wrap gap-1.5">
                {favoriteStyles.map((fav) => (
                  <button key={fav.id} type="button" disabled={!!effectBusy} aria-label={`Aplicar favorito ${fav.name} no trace`}
                    onClick={() => { const ef = GALLERY_EFFECTS.find((e) => e.id === fav.effectId); if (!ef) { setNotice(`Favorito “${fav.name}” usa um efeito que já não existe.`); return; } setEffectIntensity(fav.intensity); setEffectOpts({ ...fav.opts }); const next = recordFavoriteUse(favoriteStyles, fav.id); setFavoriteStyles(next); saveFavoriteStyles(next); void applyGalleryEffect(ef, { intensity: fav.intensity, opts: { ...fav.opts } }); }}
                    className="min-h-[48px] px-3 rounded-full border border-amber-300/40 bg-black/30 text-[11px] font-black text-amber-100 disabled:opacity-60">⭐ {fav.name}{fav.uses ? ` · ${fav.uses}×` : ''}</button>
                ))}
              </div>
            ) : <p className="text-[10px] text-zinc-500">Sem favoritos ainda — aplica um efeito e guarda-o aqui.</p>}
            {lastEffect && (
              <button type="button" className="min-h-[48px] px-3 rounded-xl bg-amber-400 text-zinc-950 text-[11px] font-black"
                onClick={() => { const { list, saved } = upsertFavoriteStyle(favoriteStyles, { effectId: lastEffect.id, effectLabel: lastEffect.label, kind: lastEffect.kind, intensity: effectIntensity, opts: effectOpts, source: 'trace', rating: 'ok' }); if (saved) { setFavoriteStyles(list); saveFavoriteStyles(list); setNotice(`⭐ Guardado nos favoritos: “${saved.name}” — reutiliza aqui, no editor ou pelo chat.`); } }}>
                👍 Ficou bom · ⭐ guardar “{lastEffect.label}” como favorito
              </button>
            )}
          </div>
          <label className="flex items-center gap-2 text-[11px] font-bold text-zinc-300">Intensidade (código)
            <input type="range" min={20} max={100} value={effectIntensity} onChange={(e) => setEffectIntensity(Number(e.target.value))} aria-label="Intensidade do efeito no trace" className="flex-1 accent-emerald-500" />{effectIntensity}%
          </label>
          <details className="rounded-2xl border border-white/12 bg-black/25 p-2.5" aria-label="Configurações avançadas do efeito">
            <summary className="min-h-[48px] flex items-center text-[11px] font-black text-zinc-100 cursor-pointer">⚙️ Configurações avançadas do efeito</summary>
            <p className="text-[10px] text-zinc-400 mb-1.5">Ajusta antes de tocar no cartão: se a luz ficar exagerada, baixa aqui. Vale para os efeitos Código (editor e trace).</p>
            {([['light', 'Luz', -60, 60], ['contrast', 'Contraste', -60, 80], ['saturation', 'Cor', -80, 100], ['warmth', 'Calor', -60, 60]] as const).map(([key, label, mn, mx]) => (
              <label key={key} className="flex items-center gap-2 text-[11px] font-bold text-zinc-300">{label}
                <input type="range" min={mn} max={mx} value={effectOpts[key]} onChange={(e) => setEffectOpts((o) => ({ ...o, [key]: Number(e.target.value) }))} aria-label={`${label} do efeito`} className="flex-1 accent-fuchsia-400" />{effectOpts[key]}
              </label>
            ))}
            <label className="flex items-center gap-2 text-[11px] font-bold text-zinc-300">Divisão metade P&B
              <input type="range" min={10} max={90} value={Math.round(effectOpts.split * 100)} onChange={(e) => setEffectOpts((o) => ({ ...o, split: Number(e.target.value) / 100 }))} aria-label="Divisão do efeito metade preto e branco" className="flex-1 accent-zinc-200" />{Math.round(effectOpts.split * 100)}%
            </label>
            <button type="button" onClick={() => setEffectOpts({ light: 0, contrast: 0, saturation: 0, warmth: 0, split: 0.5 })} className="mt-1 min-h-[48px] px-3 rounded-xl bg-white/8 border border-white/12 text-zinc-100 text-[11px] font-bold">↺ Repor avançadas</button>
          </details>

          <div className="grid grid-cols-3 gap-2">
            {GALLERY_EFFECTS.filter((ef) => ef.category === effectCategory).map((ef) => (
              <button key={ef.id} type="button" disabled={!!effectBusy} onClick={() => void applyGalleryEffect(ef)} aria-label={`Aplicar efeito ${ef.label} no trace`} className="rounded-2xl overflow-hidden border border-white/12 bg-white/4 text-left disabled:opacity-60">
                <span className="relative block">
                  {traceUrl ? <img src={traceUrl} alt="" loading="lazy" className="w-full h-20 object-cover bg-zinc-800" style={{ filter: ef.previewFilter }} /> : <span className="block w-full h-20 bg-gradient-to-br from-emerald-500/50 via-sky-500/40 to-fuchsia-500/50" style={{ filter: ef.previewFilter }} />}
                  <span className="absolute top-1.5 left-1.5 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-black/65 text-emerald-200">{ef.kind === 'ai' ? '✨ IA' : 'Código'}</span>
                  {effectBusy === ef.id && <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-[11px] font-black text-white">⏳ A aplicar…</span>}
                </span>
                <span className="block px-2 pt-1.5 text-[11px] font-black text-zinc-100 leading-tight">{ef.label}</span>
                <span className="block px-2 pb-2 text-[9px] leading-tight text-zinc-400">{ef.hint}</span>
              </button>
            ))}
          </div>
          {aiEffect && (
            <div className="space-y-1.5">
              <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(aiEffect)}`} alt="Prévia do efeito IA no trace" className="w-full rounded-xl border border-emerald-300/30 bg-white" />
              <button type="button" onClick={() => downloadSvgText(aiEffect, 'space-memory-efeito-ia.svg')} className="min-h-[48px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-black">⬇ Efeito IA outra vez</button>
            </div>
          )}
        </section>

        <section aria-label="Pintura realista com IA" className="rounded-2xl border border-pink-300/30 bg-pink-400/[0.07] p-3 space-y-2 landscape:col-start-2">
          <p className="text-xs font-bold text-pink-50">🎨 Pintura IA realista sobre o trace</p>
          <p className="text-[11px] leading-relaxed text-zinc-300">A visão (OpenRouter → NVIDIA → Gemini/Gemma) pinta por cima do teu trace/foto com cor, gradientes, luz, sombra e textura — como uma pintura acabada, mantendo sujeito e composição. Local e sem quota: 🎨 Pintura realista (toca na região) e 🧬 Clone stamp (copia textura real da foto). Depois vota 👍/👎: se ficar irrealista, o motivo vira lição.</p>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => void paintWithAi()} disabled={aiPaintBusy} aria-busy={aiPaintBusy} className="min-h-[48px] px-3 rounded-xl bg-pink-400 text-zinc-950 text-xs font-black disabled:opacity-60">{aiPaintBusy ? '⏳ A pintar com IA…' : '🎨 Pintar com IA (realista)'}</button>
            <button type="button" onClick={() => activateTool('paint')} aria-pressed={tool === 'paint'} className={`min-h-[48px] px-3 rounded-xl text-xs font-black ${tool === 'paint' ? 'bg-pink-400 text-zinc-950 ring-2 ring-pink-200' : 'bg-white/8 border border-white/15 text-zinc-100'}`}>{tool === 'paint' ? '✓ Pintura local ativa — toca na folha (toca aqui para desativar)' : '🎨 Pintura local (desativada)'}</button>
            <button type="button" onClick={() => activateTool('clone')} aria-pressed={tool === 'clone'} className={`min-h-[48px] px-3 rounded-xl text-xs font-black ${tool === 'clone' ? 'bg-sky-400 text-zinc-950 ring-2 ring-sky-200' : 'bg-white/8 border border-white/15 text-zinc-100'}`}>{tool === 'clone' ? '✓ Clone ativo — toca/arrasta na folha (toca aqui para desativar)' : '🧬 Clone stamp (desativado)'}</button>
            <button type="button" onClick={() => activateTool('fill')} aria-pressed={tool === 'fill'} className={`min-h-[48px] px-3 rounded-xl text-xs font-bold ${tool === 'fill' ? 'bg-emerald-400 text-zinc-950' : 'bg-white/8 border border-white/15 text-zinc-100'}`}>🪣 Balde</button>
            <button type="button" onClick={undo} className="min-h-[48px] px-3 rounded-xl bg-white/8 border border-white/15 text-zinc-100 text-xs font-bold">↩ Desfazer</button>
            {aiPaint && <button type="button" onClick={() => downloadSvgText(aiPaint, 'space-memory-pintura-ia.svg')} className="min-h-[48px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-black">⬇ Pintura IA outra vez</button>}
          </div>
          <div className="rounded-xl bg-black/30 border border-white/10 p-2.5 space-y-2" aria-label="Como usar pintura local e clone">
            <p role="status" aria-live="polite" className="text-[11px] font-bold text-pink-50">{tool === 'paint' ? '🎨 Pintura local ativa: toca dentro do contorno fechado na folha.' : tool === 'clone' ? (cloneSource && !cloneArming ? '🧬 Clone ativo: origem definida (mira azul) — arrasta onde queres colar a textura.' : '🧬 Clone ativo: toca primeiro na origem a copiar, depois arrasta onde colar.') : 'Toca em Pintura local ou Clone stamp — a folha sobe para ti e a ferramenta fica ativa.'}</p>
            <p className="text-[11px] text-zinc-400">Passos: <b>1</b> fecha o contorno (Caneta/Forma) · <b>2</b> escolhe a cor · <b>3</b> Pintura local e toca dentro. Clone: <b>1</b> toca na origem · <b>2</b> arrasta no destino — copia píxeis reais da foto, bom para estrada/erva/pele.</p>
            <div className="flex flex-wrap items-center gap-1.5" aria-label="Cor rápida da pintura">
              {COLORS.map((c) => <button key={c} type="button" aria-label={`Cor da pintura ${c}`} aria-pressed={color === c} onClick={() => { setColor(c); setNotice('🎨 Cor da pintura escolhida. Toca em Pintura local e depois dentro do contorno.'); }} className={`w-9 h-9 rounded-full border-2 ${color === c ? 'border-pink-300 scale-110' : 'border-white/25'}`} style={{ background: c }} />)}
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Cor personalizada da pintura" className="w-10 h-10 rounded-lg bg-transparent" />
            </div>
            <label className="block text-[11px] text-zinc-300">Intensidade da pintura: {Math.round(paintStrength * 100)}%<input type="range" min={15} max={100} value={Math.round(paintStrength * 100)} onChange={(e) => setPaintStrength(Number(e.target.value) / 100)} aria-label="Intensidade da pintura local" className="w-full accent-pink-400" /></label>
            <label className="block text-[11px] text-zinc-300">Tamanho do clone: {sizes.clone}px<input type="range" min={8} max={90} value={sizes.clone} onChange={(e) => setSizes((p) => ({ ...p, clone: Number(e.target.value) }))} aria-label="Tamanho do clone stamp" className="w-full accent-sky-400" /></label>
            {tool === 'clone' && <button type="button" onClick={() => { setCloneArming(true); setNotice('🧬 Toca na folha onde fica a nova origem do clone.'); scrollToCanvas(); }} className="min-h-[48px] px-3 rounded-xl bg-sky-500/20 border border-sky-400/30 text-sky-50 text-[11px] font-bold">◎ Definir nova origem do clone</button>}
          </div>
          {aiPaint && (
            <div className="space-y-1.5">
              <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(aiPaint)}`} alt="Prévia da pintura realista feita pela IA sobre o trace" className="w-full rounded-xl border border-pink-300/30 bg-white" />
              <p role="status" className="text-[11px] text-pink-100">Prévia da Pintura IA{aiPaintProvider ? ` · ${aiPaintProvider}` : ''}. Ficou bom ou mau? Vota em baixo — a nossa IA aprende com isso.</p>
            </div>
          )}
        </section>

        <section aria-label="SVG melhorado por IA" className="rounded-2xl border border-violet-300/30 bg-violet-400/[0.07] p-3 space-y-2 landscape:col-start-2">
          <p className="text-xs font-bold text-violet-50">✨ SVG IA — vetorizar e melhorar</p>
          <p className="text-[11px] leading-relaxed text-zinc-300">A visão recria a folha como vetor limpo (curvas, formas e gradientes, <b>sem foto raster embutida</b>). Rotas: <b>OpenRouter → NVIDIA → Gemini/Gemma</b>, com as tuas chaves só neste telemóvel. Não é fotografia: é ilustração vetorial detalhada. O botão <b>SVG</b> no topo é o local instantâneo, com os teus traços suavizados.</p>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => void improveSvgAi()} disabled={aiSvgBusy} aria-busy={aiSvgBusy} className="min-h-[48px] px-3 rounded-xl bg-violet-400 text-zinc-950 text-xs font-black disabled:opacity-60">{aiSvgBusy ? '⏳ A vetorizar com IA…' : '✨ Melhorar SVG com IA'}</button>
            <button type="button" onClick={downloadLocalSvg} className="min-h-[48px] px-3 rounded-xl bg-white/8 border border-white/15 text-zinc-100 text-xs font-bold">SVG local suavizado</button>
            {aiSvg && <button type="button" onClick={() => downloadSvgText(aiSvg, 'space-memory-desenho-ia.svg')} className="min-h-[48px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-black">⬇ SVG IA outra vez</button>}
          </div>
          {aiSvg && (
            <div className="space-y-1.5">
              <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(aiSvg)}`} alt="Prévia do SVG melhorado pela IA" className="w-full rounded-xl border border-violet-300/30 bg-white" />
              <p role="status" className="text-[11px] text-violet-100">Prévia do SVG IA{aiSvgProvider ? ` · ${aiSvgProvider}` : ''}. Se ficou mau, vota 👎 em baixo com o motivo — vira lição.</p>
            </div>
          )}
        </section>

        <section aria-label="Feedback do trace bom ou mau" className="rounded-2xl border border-amber-300/25 bg-amber-400/[0.06] p-3 space-y-2 landscape:col-start-2">
          <p className="text-xs font-bold text-amber-50">⭐ O {traceUrl ? 'trace' : 'desenho'} ficou bom?</p>
          <p className="text-[11px] text-zinc-400">O teu voto vira lição para a nossa IA: bom repete o fluxo, mau corrige os ajustes da próxima vez.</p>
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" aria-pressed={traceFeedback?.vote === 'ok'} onClick={() => sendTraceFeedback('ok')} className={`min-h-[48px] rounded-xl text-xs font-black ${traceFeedback?.vote === 'ok' ? 'bg-emerald-400 text-zinc-950' : 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-50'}`}>👍 Ficou bom</button>
            <button type="button" aria-pressed={traceFeedback?.vote === 'nok'} onClick={() => sendTraceFeedback('nok')} className={`min-h-[48px] rounded-xl text-xs font-black ${traceFeedback?.vote === 'nok' ? 'bg-rose-400 text-zinc-950' : 'bg-rose-500/20 border border-rose-400/40 text-rose-50'}`}>👎 Ficou mau</button>
          </div>
          {traceFeedback?.vote === 'nok' && (
            <div className="flex flex-wrap gap-1.5" aria-label="Motivo do trace mau">
              {['linhas fracas', 'desalinhado', 'foto fraca', 'cores más', 'formas tortas', 'pintura irrealista'].map((reason) => (
                <button key={reason} type="button" aria-pressed={traceFeedback.reason === reason} onClick={() => sendTraceFeedback('nok', reason)} className={`min-h-[48px] px-2.5 rounded-full text-[11px] font-bold ${traceFeedback.reason === reason ? 'bg-rose-400 text-zinc-950' : 'bg-white/6 text-zinc-200 border border-white/10'}`}>{reason}</button>
              ))}
            </div>
          )}
          {traceFeedback && <p role="status" className="text-[11px] text-amber-100">{traceFeedback.vote === 'ok' ? '👍 Lição guardada: repetir este fluxo.' : `👎 Lição guardada${traceFeedback.reason ? ` (${traceFeedback.reason})` : ''}: ajustes corrigidos para a próxima.`}</p>}
        </section>

        <section aria-label="Trace de foto e antes depois" className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 space-y-2 landscape:col-start-2">
          <p className="text-xs font-bold text-sky-100">🧰 Ferramentas locais · Desenhar por cima de uma imagem (trace)</p>
          <div className="flex flex-wrap gap-1.5">
            <label className="min-h-[48px] px-3 rounded-xl bg-sky-500/20 border border-sky-400/30 text-sky-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"><Upload className="w-4 h-4" />Imagem para desenhar por cima
              <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value=''; if (!f || !(await inspectUpload(f, 'image')).ok) return; const r = new FileReader(); r.onload = () => { setTraceUrl(String(r.result)); setIncludeTrace(true); setTraceLinesUrl(''); setShowTraceLines(false); }; r.readAsDataURL(f); e.target.value = ''; }} /></label>
            <button type="button" onClick={makeLines} disabled={!traceUrl} className="min-h-[48px] px-3 rounded-xl bg-violet-500/25 border border-violet-400/30 text-violet-50 text-xs font-bold disabled:opacity-40">✒️ Extrair linhas da foto</button>
            {traceLinesUrl && <button type="button" onClick={() => setShowTraceLines((v) => !v)} className="min-h-[48px] px-3 rounded-xl bg-white/8 text-zinc-100 text-xs font-bold">{showTraceLines ? 'Esconder linhas' : 'Mostrar linhas'}</button>}
            {traceUrl && <button type="button" onClick={() => setShowCompare((v) => !v)} className={`min-h-[48px] px-3 rounded-xl text-xs font-bold ${showCompare ? 'bg-emerald-500 text-zinc-950' : 'bg-white/8 text-zinc-100'}`}>◐ Antes / Depois</button>}
          </div>
          {traceUrl && !showCompare && (
            <div className="space-y-1.5">
              <label className="block text-[11px] text-sky-100">Imagem de referência por baixo: {Math.round(traceOpacity * 100)}%{traceOpacity === 0 ? ' (invisível: desenha de memória)' : ''}<input type="range" min={0} max={100} value={Math.round(traceOpacity * 100)} onChange={(e) => setTraceOpacity(Number(e.target.value) / 100)} aria-label="Opacidade da imagem de referência" className="w-full accent-sky-400" /></label>
              <div className="flex flex-wrap gap-1.5">{[0, 25, 50, 75, 100].map((v) => <button key={v} type="button" onClick={() => setTraceOpacity(v / 100)} className={`min-h-[48px] px-3 rounded-full text-[11px] font-bold ${Math.round(traceOpacity * 100) === v ? 'bg-sky-400 text-zinc-950' : 'bg-white/6 text-zinc-300 border border-white/10'}`}>{v}%</button>)}
                <button type="button" onClick={() => { setTraceUrl(''); setTraceLinesUrl(''); setShowTraceLines(false); setShowCompare(false); }} className="min-h-[48px] px-3 rounded-full bg-rose-500/20 border border-rose-400/30 text-rose-100 text-[11px] font-bold">Remover referência</button>
                <button type="button" aria-pressed={includeTrace} onClick={() => setIncludeTrace((v) => !v)} className={`min-h-[48px] px-3 rounded-full text-[11px] font-bold ${includeTrace ? 'bg-emerald-500 text-zinc-950' : 'bg-white/6 text-zinc-300 border border-white/10'}`}>{includeTrace ? '✓ Guardar com foto (como vês)' : 'Guardar só o desenho (sem foto)'}</button>
              </div>
              {showTraceLines && <label className="block text-[11px] text-violet-100">Linhas extraídas: {Math.round(linesOpacity * 100)}%<input type="range" min={0} max={100} value={Math.round(linesOpacity * 100)} onChange={(e) => setLinesOpacity(Number(e.target.value) / 100)} aria-label="Opacidade das linhas extraídas" className="w-full accent-violet-400" /></label>}
              <div className="flex flex-wrap items-center gap-1.5" aria-label="Modo de mistura do trace">
                <span className="text-[11px] font-bold text-sky-100">Mistura da foto:</span>
                {TRACE_BLENDS.map((b) => (
                  <button key={b.value} type="button" aria-pressed={traceBlend === b.value} onClick={() => setTraceBlend(b.value)}
                    className={`min-h-[48px] px-2.5 rounded-full text-[11px] font-bold ${traceBlend === b.value ? 'bg-sky-400 text-zinc-950' : 'bg-white/6 text-zinc-200 border border-white/10'}`}>{b.label}</button>
                ))}
              </div>
              <button type="button" aria-pressed={linesFollowTool} onClick={() => setLinesFollowTool((v) => !v)}
                className={`min-h-[48px] px-3 rounded-xl text-xs font-bold ${linesFollowTool ? 'bg-violet-400 text-zinc-950' : 'bg-white/8 text-zinc-100'}`}>
                {linesFollowTool ? `✓ Linhas no estilo: ${toolLabel}` : 'Linhas no estilo da ferramenta'}
              </button>
              <p className="text-[11px] text-zinc-400">Com isto ligado, as linhas extraídas mudam com a ferramenta ativa: lápis fino, pincel grosso e suave, marcador translúcido, spray pontilhado. A mistura (multiplicar, clarear…) aplica-se à foto e a cada camada de desenho.</p>
            </div>
          )}
          {showCompare && <label className="block text-[11px] text-emerald-100">Antes ↔ Depois<input type="range" min={0} max={100} value={compare} onChange={(e) => setCompare(Number(e.target.value))} className="w-full accent-emerald-400" /></label>}
          {notice && <p className="text-[11px] text-sky-100">{notice}</p>}
        </section>
      </div>
      <ConfirmDialog
        open={closeConfirmOpen}
        title="Fechar sem guardar?"
        message="Tens desenho por guardar nesta folha. Se fechares agora, perdes os traços."
        detail="Toca Continuar a desenhar e depois Guardar para ficar na galeria."
        confirmLabel="Fechar sem guardar"
        cancelLabel="Continuar a desenhar"
        onConfirm={() => { setCloseConfirmOpen(false); onClose(); }}
        onCancel={() => setCloseConfirmOpen(false)}
      />
    </div>
  );
};
export const drawingStudioVersion = 'drawing-studio-v128 desenho-tela-cheia-vertical-v140 desenho-zoom-autocorrigir-v150 desenho-guardar-com-foto-v151 desenho-zoom-jpg-final-v152 desenho-guardar-final-v153 trace-sem-camadas-imagem-v156 trace-download-guardar-v156 trace-ferramentas-v157 feedback-trace-v157 trace-guardar-exato-v158 svg-ia-vetorizar-v159 trace-mistura-ferramenta-v160 trace-pintura-clone-v161 pintura-ia-realista-v161 trace-pintura-clone-ativa-v172';
