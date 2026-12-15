import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  Clock,
  Copy,
  Crop,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Hand,
  FlipHorizontal,
  Lasso,
  Layers,
  Move,
  Paintbrush,
  Plus,
  Redo2,
  RotateCw,
  ScanSearch,
  Scissors,
  Shapes,
  Lightbulb,
  MoreHorizontal,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  WandSparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  decomposeCanvasIntoRealLayers,
  detectObjectsFromCanvas,
} from '../services/svgStudio';
import { BlendMode, EditorLayer, GalleryItem, ImageAdjustments, ObjectBox } from '../types/spaceMemory';
import { parseNaturalEdit } from '../services/naturalEdit';
import { colorNamePt, detectBorderColor, hexToRgb, removeConnectedColorBackground, rgbToHex } from '../services/colorBackground'; // fundo-por-cor-v142
import { maskAlpha, maskCoverage, removeBackgroundWithPoof, runU2NetpMask, U2NETP_SIZE } from '../services/backgroundRemoval'; // fundo-u2netp-v148
import { loadSettings } from '../services/storage';
import { filesToImageLayers } from '../services/imageLayerFile'; // camadas-imagem-multiplas-v154
import { RECOLOR_PRESETS, parseRecolorPrompt, recolorDataUrl } from '../services/layerRecolor'; // editor-recolorir-camada-v160
import { recolorMaskedPixels, rgbHex, selectConnectedColorRegion, smallestBoxAt } from '../services/objectPaint'; // editor-objeto-pintar-v162
import { extractMaskedPixels, maskBounds, normalizeMaskName } from '../services/maskObject'; // editor-mascara-objeto-v163

interface ImageEditorModalProps {
  item: GalleryItem | null;
  onClose: () => void;
  onSave: (updated: GalleryItem) => void;
}

type EditorTool =
  | 'objects'
  | 'clean'
  | 'adjust'
  | 'effects'
  | 'layers'
  | 'draw'
  | 'text'
  | 'transform';

const DEFAULT_ADJUSTMENTS: ImageAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  effect: 'none',
  rotation: 0,
  flipH: false,
};

const BLEND_OPTIONS: { value: BlendMode; label: string }[] = [
  { value: 'source-over', label: 'Normal' },
  { value: 'multiply', label: 'Multiplicar' },
  { value: 'screen', label: 'Ecrã' },
  { value: 'overlay', label: 'Sobrepor' },
  { value: 'darken', label: 'Escurecer' },
  { value: 'lighten', label: 'Clarear' },
];

interface HistorySnapshot {
  label: string;
  timestamp: number;
  layers: EditorLayer[];
  adjustments: ImageAdjustments;
  canvasSize: { width: number; height: number };
}

// v138 editor-proporcao-original: a tela segue a proporção real da imagem
// (lado maior até 1536px para qualidade sem rebentar o telemóvel).
export function fitEditorCanvasSize(naturalWidth: number, naturalHeight: number): { width: number; height: number } {
  const w = Math.max(1, naturalWidth || 512);
  const h = Math.max(1, naturalHeight || 512);
  const scale = Math.min(1, 1536 / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

export const ImageEditorModal: React.FC<ImageEditorModalProps> = ({
  item,
  onClose,
  onSave,
}) => {
  const [layers, setLayers] = useState<EditorLayer[]>([]);
  const [activeLayerId, setActiveLayerId] = useState<string>('');
  const [adjustments, setAdjustments] = useState<ImageAdjustments>(DEFAULT_ADJUSTMENTS);
  const [activeTool, setActiveTool] = useState<EditorTool>('objects');
  const [canvasSize, setCanvasSize] = useState({ width: 512, height: 512 });
  const [sheetCollapsed, setSheetCollapsed] = useState(false);
  const [headerMore, setHeaderMore] = useState(false); // editor-espacoso-v140 editor-responsivo-v141
  const [showIdeas, setShowIdeas] = useState(false); // sugestoes-edicao-v140
  const [pinned, setPinned] = useState(false); // fixar-ok-x-v140
  const [feedback, setFeedback] = useState<'ok' | 'nok' | undefined>(undefined);
  const [metaStatus, setMetaStatus] = useState('');

  // editor-espacoso-v140 · editor-sem-programados-v139 · editor-proporcao-original-v138 · editor-zoom-objetos-v137 · Objetos reais: contorno, seleção manual e fundo (sem objetos programados)
  const [objectStatus, setObjectStatus] = useState('');
  const [showObjectOutline, setShowObjectOutline] = useState(true);
  const [lassoMode, setLassoMode] = useState(false);
  const [lassoPoints, setLassoPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [bgColorBusy, setBgColorBusy] = useState(false); // fundo-por-cor-v142
  const [objectBusy, setObjectBusy] = useState(false); // objetos-visao-camadas-v143
  // feedback-fundo-v144: depois de remover, perguntar bom/mau e guardar lição.
  const [pendingBgFeedback, setPendingBgFeedback] = useState<{ method: 'leve-cor' | 'ia-pesada' | 'u2netp' | 'poof'; color?: string; tolerance?: number; coverage?: number } | null>(null);
  const [bgFeedbackSaved, setBgFeedbackSaved] = useState(item?.bgRemovalFeedback);
  const [bgPickMode, setBgPickMode] = useState(false);
  const [pickedBgColor, setPickedBgColor] = useState('#ffffff');
  const [pickedBgPoint, setPickedBgPoint] = useState<{ x: number; y: number } | undefined>(undefined);
  const [detectedBg, setDetectedBg] = useState<{ hex: string; share: number } | null>(null);
  const [naturalText, setNaturalText] = useState('');
  const [naturalStatus, setNaturalStatus] = useState(''); // ajuste-natural-editor-v139

  // Zoom/pan da prévia (não altera os píxeis guardados)
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panMode, setPanMode] = useState(false);

  // Limpeza: remover textos/logos (inpainting) & remover fundo
  const [cleanMode, setCleanMode] = useState<'inpaint' | 'bg-auto' | 'bg-pick'>('inpaint');
  const [cleanBrushSize, setCleanBrushSize] = useState(18);
  const [bgTolerance, setBgTolerance] = useState(() => { const prev = item?.bgRemovalFeedback; if (prev?.vote === 'nok' && prev.note?.includes('sobrou')) return Math.min(110, (prev.tolerance || 46) + 18); if (prev?.vote === 'nok' && prev.note?.includes('cortou')) return Math.max(12, (prev.tolerance || 46) - 16); return prev?.tolerance || 46; }); // feedback-fundo-v144

  // Desenho e texto
  const [drawMode, setDrawMode] = useState<'brush' | 'eraser' | 'object'>('brush'); // editor-objeto-pintar-v162
  const [objectPaintTolerance, setObjectPaintTolerance] = useState(42); // editor-objeto-pintar-v162
  const [objectPaintStrength, setObjectPaintStrength] = useState(0.85); // editor-objeto-pintar-v162
  const [objectSelInfo, setObjectSelInfo] = useState<{ label: string; coverage: number; sampleHex: string } | null>(null); // editor-objeto-pintar-v162
  const [objectPaintBusy, setObjectPaintBusy] = useState(false); // editor-objeto-pintar-v162
  const [maskMode, setMaskMode] = useState(false); // editor-mascara-objeto-v163
  const [maskName, setMaskName] = useState(''); // editor-mascara-objeto-v163 nome dado pelo João (ex.: copo)
  const [brushColor, setBrushColor] = useState('#10b981');
  const [brushSize, setBrushSize] = useState(8);
  const [newTextValue, setNewTextValue] = useState('Space Memory');
  const [newTextColor, setNewTextColor] = useState('#ffffff');
  const [cropAspect, setCropAspect] = useState<'1:1' | '4:3' | '16:9'>('1:1');

  // Linha do tempo / histórico
  const [history, setHistory] = useState<HistorySnapshot[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [timelineOpen, setTimelineOpen] = useState(false); // editor-espacoso-v140: fechada por defeito

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paintBufferRef = useRef<HTMLCanvasElement | null>(null);
  const inpaintMaskRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const dragModeRef = useRef<'none' | 'paint' | 'inpaint' | 'move' | 'lasso' | 'pan'>('none');
  const dragLayerIdRef = useRef<string>('');
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const dragMovedRef = useRef<boolean>(false);
  const latestLayersRef = useRef<EditorLayer[]>([]);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ distance: number; zoom: number; pan: { x: number; y: number }; center: { x: number; y: number } } | null>(null);
  const panDragRef = useRef<{ x: number; y: number; pan: { x: number; y: number } } | null>(null);
  const detectedForRef = useRef<string>(''); // fundo-por-cor-v142
  const detectBorderRef = useRef<() => Promise<void>>(async () => undefined); // editor-ecra-preto-v145
  const objectMaskRef = useRef<{ mask: Uint8Array; width: number; height: number } | null>(null); // editor-objeto-pintar-v162
  const objectOverlayRef = useRef<HTMLCanvasElement | null>(null); // editor-objeto-pintar-v162
  const renderTokenRef = useRef(0); // editor-render-sem-travar-v164
  const renderQueuedRef = useRef(false); // editor-render-sem-travar-v164: pedido pendente (dirty)
  const renderBusyRef = useRef(false); // mascara-sem-travar-v165: um render de cada vez
  const paintSyncRafRef = useRef(0); // mascara-sem-travar-v165: toDataURL do pincel por frame
  const lassoRafRef = useRef(0); // mascara-sem-travar-v165: pontos do lasso por frame
  const lassoPointsRef = useRef<Array<{ x: number; y: number }>>([]); // mascara-sem-travar-v165

  const pushHistory = useCallback(
    (nextLayers: EditorLayer[], nextAdj: ImageAdjustments, label: string, size = canvasSize) => {
      const updated = [
        ...history.slice(0, historyIndex + 1),
        { label, timestamp: Date.now(), layers: nextLayers.map((l) => ({ ...l })), adjustments: { ...nextAdj }, canvasSize: { ...size } },
      ].slice(-12); // historico-leve-v143
      setHistory(updated);
      setHistoryIndex(updated.length - 1);
    },
    [canvasSize, history, historyIndex]
  );

  useEffect(() => {
    if (!item) return;
    setPinned(!!item.pinned); setFeedback(item.feedback); setMetaStatus('');
    let cancelled = false;
    // v139: camadas antigas de stickers/objetos programados (SVG gerado por
    // código, ex.: cão dourado) não voltam a aparecer no editor.
    const isLegacyProgrammed = (l: EditorLayer) =>
      !!l.dataUrl?.startsWith('data:image/svg+xml') &&
      (l.type === 'object' || /fundo e cen[aá]rio/i.test(l.name));
    const savedLayers = (Array.isArray(item.layers) ? item.layers : []).filter((l) => l && typeof l === 'object' && !isLegacyProgrammed(l)); // editor-ecra-preto-v145 dados antigos
    const baseLayers: EditorLayer[] =
      savedLayers.length > 0
        ? savedLayers.map((l) => ({ ...l }))
        : [
            {
              id: `layer_base_${item.id}`,
              name: 'Imagem base',
              type: 'image',
              visible: true,
              opacity: 1,
              blendMode: 'source-over',
              dataUrl: item.imageUrl,
            },
          ];

    if (!baseLayers.some((l) => l.type === 'paint')) {
      baseLayers.push({
        id: `layer_paint_${Date.now()}`,
        name: 'Camada de pincel',
        type: 'paint',
        visible: true,
        opacity: 1,
        blendMode: 'source-over',
      });
    }

    const initAdj = item.adjustments ? { ...item.adjustments } : { ...DEFAULT_ADJUSTMENTS };
    // Dimensões reais: editorWidth/Height guardadas, senão item, senão imagem natural.
    const knownSize = item.editorWidth && item.editorHeight
      ? fitEditorCanvasSize(item.editorWidth, item.editorHeight)
      : item.width && item.height && !(item.width === 512 && item.height === 512)
        ? fitEditorCanvasSize(item.width, item.height)
        : null;
    const applySize = (size: { width: number; height: number }) => {
      if (cancelled) return;
      // Camadas antigas viviam numa tela 512x512: escala coordenadas/tamanhos
      // proporcionalmente para a tela real (sem esticar a imagem base).
      const fromW = item.editorWidth || 512;
      const fromH = item.editorHeight || 512;
      const sx = size.width / fromW;
      const sy = size.height / fromH;
      const scaled = baseLayers.map((l) => {
        // Camada de imagem que ocupava a tela antiga inteira passa a ocupar
        // a tela real inteira, sem esticar para os lados.
        if (l.type === 'image' && (l.width ?? fromW) >= fromW * 0.98 && (l.height ?? fromH) >= fromH * 0.98) {
          return { ...l, x: Math.round(size.width / 2), y: Math.round(size.height / 2), width: size.width, height: size.height };
        }
        if (sx === 1 && sy === 1) return l;
        const next = { ...l };
        if (next.x !== undefined) next.x = Math.round(next.x * sx);
        if (next.y !== undefined) next.y = Math.round(next.y * sy);
        if (next.width !== undefined) next.width = Math.max(1, Math.round(next.width * sx));
        if (next.height !== undefined) next.height = Math.max(1, Math.round(next.height * sy));
        if (next.fontSize !== undefined) next.fontSize = Math.max(8, Math.round(next.fontSize * Math.sqrt(sx * sy)));
        return next;
      });
      // ocultar-fundo-seguro-v163: recuperar edições guardadas em que o
      // fundo ficou oculto e o sujeito vazio (ecrã todo transparente).
      if (!scaled.some((l) => l.visible && l.dataUrl)) {
        const firstRaster = scaled.find((l) => l.dataUrl && l.type !== 'paint');
        if (firstRaster) firstRaster.visible = true;
      }
      setCanvasSize(size);
      setLayers(scaled);
      latestLayersRef.current = scaled;
      setHistory([{ label: 'Base', timestamp: Date.now(), layers: scaled.map((l) => ({ ...l })), adjustments: { ...initAdj }, canvasSize: { ...size } }]);
      setHistoryIndex(0);
    };
    const firstObj = [...baseLayers].reverse().find((l) => l.type === 'object' || l.type === 'text');
    setActiveLayerId(firstObj ? firstObj.id : baseLayers[0].id);
    setAdjustments(initAdj);
    if (knownSize) applySize(knownSize);
    else {
      // Mede a imagem real antes de desenhar: nunca assumir quadrado.
      const probe = new Image();
      probe.crossOrigin = 'anonymous';
      probe.onload = () => applySize(fitEditorCanvasSize(probe.naturalWidth, probe.naturalHeight));
      probe.onerror = () => { const retry = new Image(); retry.onload = () => applySize(fitEditorCanvasSize(retry.naturalWidth, retry.naturalHeight)); retry.onerror = () => applySize({ width: 512, height: 512 }); retry.src = item.imageUrl; };
      probe.src = item.imageUrl;
    }
    setActiveTool('objects');
    setSheetCollapsed(false);
    setMaskMode(false); setBgPickMode(false); // mascara-sem-travar-v165: modos não vazam entre imagens
    objectMaskRef.current = null; objectOverlayRef.current = null; setObjectSelInfo(null);
    pointersRef.current.clear(); pinchRef.current = null; dragModeRef.current = 'none'; isDrawingRef.current = false;
    setObjectStatus('');
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setPanMode(false);
    setLassoMode(false);
    setLassoPoints([]);
    setShowObjectOutline(true);
    return () => { cancelled = true; };
  }, [item]);

  useEffect(() => {
    latestLayersRef.current = layers;
  }, [layers]);

  const loadImage = async (src: string): Promise<HTMLImageElement> => {
    const cached = imageCacheRef.current.get(src);
    if (cached && cached.complete) return cached;

    try {
      return await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          imageCacheRef.current.set(src, img);
          resolve(img);
        };
        img.onerror = reject;
        img.src = src;
      });
    } catch {
      try {
        const res = await fetch(src);
        const blob = await res.blob();
        const objUrl = URL.createObjectURL(blob);
        return await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            imageCacheRef.current.set(src, img);
            resolve(img);
          };
          img.onerror = reject;
          img.src = objUrl;
        });
      } catch {
        return await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            imageCacheRef.current.set(src, img);
            resolve(img);
          };
          img.onerror = reject;
          img.src = src;
        });
      }
    }
  };

  // editor-recolorir-camada-v160: fonte já pintada (cacheada); original intacto.
  const layerSourceUrl = async (layer: EditorLayer): Promise<string> => {
    if (!layer.dataUrl) return '';
    if (layer.tintColor && (layer.tintStrength ?? 0.85) > 0.01 && layer.type !== 'paint') {
      return recolorDataUrl(layer.dataUrl, layer.tintColor, layer.tintStrength ?? 0.85);
    }
    return layer.dataUrl;
  };

  const renderSceneToCanvas = useCallback(
    async (targetCanvas: HTMLCanvasElement, showSelectionOverlay: boolean) => {
      const ctx = targetCanvas.getContext('2d');
      if (!ctx) return;

      const w = targetCanvas.width;
      const h = targetCanvas.height;
      ctx.clearRect(0, 0, w, h);

      // Padrão discreto só na prévia (nunca no PNG guardado/exportado)
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const tile = showSelectionOverlay ? 16 : Math.max(w, h);
      for (let y = 0; y < h; y += tile) {
        for (let x = 0; x < w; x += tile) {
          ctx.fillStyle = !showSelectionOverlay ? 'rgba(0,0,0,0)' : (x / tile + y / tile) % 2 === 0 ? '#0b100e' : '#111815';
          ctx.fillRect(x, y, tile, tile);
        }
      }

      const b = 100 + adjustments.brightness;
      const c = 100 + adjustments.contrast;
      const s = 100 + adjustments.saturation;
      let effectFilter = '';
      if (adjustments.effect === 'grayscale') effectFilter = 'grayscale(100%)';
      else if (adjustments.effect === 'sepia') effectFilter = 'sepia(85%)';
      else if (adjustments.effect === 'invert') effectFilter = 'invert(100%)';
      else if (adjustments.effect === 'blur') effectFilter = 'blur(2.5px)';
      else if (adjustments.effect === 'vivid') effectFilter = 'saturate(165%) contrast(112%)';
      else if (adjustments.effect === 'warm') effectFilter = 'sepia(38%) saturate(128%) hue-rotate(-8deg) brightness(104%)';
      else if (adjustments.effect === 'cool') effectFilter = 'hue-rotate(14deg) saturate(108%) brightness(102%) contrast(106%)';
      else if (adjustments.effect === 'noir') effectFilter = 'grayscale(100%) contrast(138%) brightness(96%)';
      else if (adjustments.effect === 'pastel') effectFilter = 'saturate(68%) contrast(90%) brightness(108%)';
      else if (adjustments.effect === 'dramatic') effectFilter = 'contrast(132%) saturate(118%) brightness(94%)';
      else if (adjustments.effect === 'fade') effectFilter = 'contrast(82%) saturate(76%) brightness(110%) sepia(16%)';
      else if (adjustments.effect === 'neon') effectFilter = 'saturate(190%) contrast(122%) hue-rotate(-12deg)';

      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate((adjustments.rotation * Math.PI) / 180);
      ctx.scale(adjustments.flipH ? -1 : 1, 1);
      ctx.translate(-w / 2, -h / 2);

      ctx.filter = `brightness(${b}%) contrast(${c}%) saturate(${s}%) ${effectFilter}`.trim();

      for (const layer of layers) {
        if (!layer.visible) continue;
        ctx.save();
        ctx.globalAlpha = layer.opacity;
        ctx.globalCompositeOperation = layer.blendMode;

        const lb = 100 + adjustments.brightness + (layer.brightness ?? 0);
        const lc = 100 + adjustments.contrast + (layer.contrast ?? 0);
        const ls = 100 + adjustments.saturation + (layer.saturation ?? 0);
        const lHue = layer.hueRotate ?? 0;
        const lBlur = layer.blur ?? 0;
        const layerFilterParts = [
          `brightness(${Math.max(10, lb)}%)`,
          `contrast(${Math.max(10, lc)}%)`,
          `saturate(${Math.max(0, ls)}%)`,
        ];
        if (lHue !== 0) layerFilterParts.push(`hue-rotate(${lHue}deg)`);
        if (lBlur > 0) layerFilterParts.push(`blur(${lBlur}px)`);
        if (effectFilter) layerFilterParts.push(effectFilter);
        ctx.filter = layerFilterParts.join(' ');

        if ((layer.shadow ?? 0) > 0 && layer.type !== 'text') { ctx.shadowColor = layer.tintColor || 'rgba(0,0,0,0.85)'; ctx.shadowBlur = layer.shadow ?? 0; }
        if ((layer.type === 'image' || layer.type === 'paint') && layer.dataUrl) {
          try {
            const img = await loadImage(await layerSourceUrl(layer));
            const lScale = layer.scale ?? 1;
            // Pincel é tela inteira; imagem sem tamanho = tela inteira (mesma proporção).
            const fit = Math.min(w / Math.max(1, img.naturalWidth), h / Math.max(1, img.naturalHeight));
            const lw = layer.type === 'paint' ? w : (layer.width ?? img.naturalWidth * fit) * lScale;
            const lh = layer.type === 'paint' ? h : (layer.height ?? img.naturalHeight * fit) * lScale;
            const cx = layer.type === 'paint' ? w / 2 : layer.x ?? w / 2;
            const cy = layer.type === 'paint' ? h / 2 : layer.y ?? h / 2;
            const rot = ((layer.rotation ?? 0) * Math.PI) / 180;
            ctx.translate(cx, cy); ctx.rotate(rot); if (layer.flipH) ctx.scale(-1, 1);
            ctx.drawImage(img, -lw / 2, -lh / 2, lw, lh);
          } catch {
            // Ignora falha individual de camada
          }
        } else if (layer.type === 'object' && layer.dataUrl) {
          try {
            const img = await loadImage(await layerSourceUrl(layer));
            const scale = layer.scale ?? 1;
            const ow = (layer.width ?? 180) * scale;
            const oh = (layer.height ?? 180) * scale;
            const cx = layer.x ?? w / 2;
            const cy = layer.y ?? h / 2;
            const rot = ((layer.rotation ?? 0) * Math.PI) / 180;
            ctx.translate(cx, cy); ctx.rotate(rot); if (layer.flipH) ctx.scale(-1, 1);
            ctx.drawImage(img, -ow / 2, -oh / 2, ow, oh);
          } catch {
            // Ignora falha
          }
        } else if (layer.type === 'text' && layer.text) {
          const size = layer.fontSize ?? 32;
          ctx.font = `700 ${size}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = Math.max(3, size * 0.14);
          ctx.strokeStyle = 'rgba(0,0,0,0.78)';
          const tx = layer.x ?? w / 2;
          const ty = layer.y ?? h / 2;
          const rot = ((layer.rotation ?? 0) * Math.PI) / 180;
          ctx.save();
          if (rot !== 0) {
            ctx.translate(tx, ty);
            ctx.rotate(rot);
            ctx.strokeText(layer.text, 0, 0);
            ctx.fillStyle = layer.color || '#ffffff';
            ctx.fillText(layer.text, 0, 0);
          } else {
            ctx.strokeText(layer.text, tx, ty);
            ctx.fillStyle = layer.color || '#ffffff';
            ctx.fillText(layer.text, tx, ty);
          }
          ctx.restore();
        }

        ctx.restore();
      }

      ctx.restore();

      if (adjustments.effect === 'vignette') {
        const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.72);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.68)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Guia visual não destrutiva volta do objeto/texto selecionado para facilitar mover/editar
      if (showSelectionOverlay && activeTool !== 'draw' && activeTool !== 'clean') {
        const activeLayer = layers.find((l) => l.id === activeLayerId && l.visible);
        if (
          activeLayer &&
          (activeLayer.type === 'object' ||
            activeLayer.type === 'text' ||
            (activeLayer.type === 'image' && activeLayer.id !== layers[0]?.id))
        ) {
          const cx = activeLayer.x ?? w / 2;
          const cy = activeLayer.y ?? h / 2;
          let bw = 180;
          let bh = 180;
          if (activeLayer.type === 'object') {
            bw = (activeLayer.width ?? 180) * (activeLayer.scale ?? 1);
            bh = (activeLayer.height ?? 180) * (activeLayer.scale ?? 1);
          } else if (activeLayer.type === 'text' && activeLayer.text) {
            const fsize = activeLayer.fontSize ?? 32;
            bw = Math.max(88, activeLayer.text.length * fsize * 0.62);
            bh = fsize * 1.45;
          } else if (activeLayer.type === 'image') {
            bw = (activeLayer.width ?? w) * (activeLayer.scale ?? 1);
            bh = (activeLayer.height ?? h) * (activeLayer.scale ?? 1);
          }

          ctx.save();
          ctx.translate(w / 2, h / 2);
          ctx.rotate((adjustments.rotation * Math.PI) / 180);
          ctx.scale(adjustments.flipH ? -1 : 1, 1);
          ctx.translate(-w / 2, -h / 2);

          ctx.translate(cx, cy);
          ctx.rotate(((activeLayer.rotation ?? 0) * Math.PI) / 180);
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.strokeRect(-bw / 2 - 4, -bh / 2 - 4, bw + 8, bh + 8);
          ctx.setLineDash([]);
          const corners = [
            [-bw / 2 - 4, -bh / 2 - 4],
            [bw / 2 + 4, -bh / 2 - 4],
            [-bw / 2 - 4, bh / 2 + 4],
            [bw / 2 + 4, bh / 2 + 4],
          ];
          ctx.fillStyle = '#34d399';
          for (const [kx, ky] of corners) {
            ctx.beginPath();
            ctx.arc(kx, ky, 4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }


      // v137: contorno real do objeto selecionado (silhueta da máscara, só prévia)
      if (showSelectionOverlay && showObjectOutline && activeTool === 'objects') {
        const activeLayer = layers.find((l) => l.id === activeLayerId && l.visible && l.type === 'object' && l.dataUrl);
        if (activeLayer?.dataUrl) {
          try {
            const img = await loadImage(activeLayer.dataUrl);
            const ow = (activeLayer.width ?? 180) * (activeLayer.scale ?? 1);
            const oh = (activeLayer.height ?? 180) * (activeLayer.scale ?? 1);
            ctx.save();
            ctx.translate(w / 2, h / 2);
            ctx.rotate((adjustments.rotation * Math.PI) / 180);
            ctx.scale(adjustments.flipH ? -1 : 1, 1);
            ctx.translate(-w / 2, -h / 2);
            ctx.translate(activeLayer.x ?? w / 2, activeLayer.y ?? h / 2);
            ctx.rotate(((activeLayer.rotation ?? 0) * Math.PI) / 180);
            ctx.globalAlpha = 0.5; // contorno-fino-v147: prévia leve, não halo verde grosso
            ctx.filter = 'brightness(0) saturate(100%) invert(72%) sepia(70%) saturate(650%) hue-rotate(92deg)';
            for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) { // contorno-fino-v147
              ctx.drawImage(img, -ow / 2 + dx, -oh / 2 + dy, ow, oh);
            }
            ctx.filter = 'none';
            ctx.globalAlpha = activeLayer.opacity;
            ctx.drawImage(img, -ow / 2, -oh / 2, ow, oh);
            ctx.restore();
          } catch { /* contorno é só prévia */ }
        }
      }

      // v137: seleção manual à volta do objeto (lasso, só prévia até criar camada)
      if (showSelectionOverlay && lassoPoints.length > 1) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(lassoPoints[0].x, lassoPoints[0].y);
        for (const pt of lassoPoints.slice(1)) ctx.lineTo(pt.x, pt.y);
        ctx.closePath();
        ctx.fillStyle = 'rgba(56,189,248,0.16)';
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(lassoPoints[0].x, lassoPoints[0].y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // editor-objeto-pintar-v162: seleção do objeto a rosa (só prévia)
      if (showSelectionOverlay && (activeTool === 'draw' || maskMode) && objectOverlayRef.current) {
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.drawImage(objectOverlayRef.current, 0, 0, w, h);
        ctx.restore();
      }

      // Mostra máscara de borracha mágica enquanto o utilizador passa o dedo
      if (
        showSelectionOverlay &&
        activeTool === 'clean' &&
        cleanMode === 'inpaint' &&
        inpaintMaskRef.current &&
        isDrawingRef.current
      ) {
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.drawImage(inpaintMaskRef.current, 0, 0, w, h);
        ctx.restore();
      }
    },
    [activeLayerId, activeTool, adjustments, cleanMode, layers, lassoPoints, showObjectOutline, objectSelInfo, maskMode]
  );

  // editor-render-sem-travar-v164: sliders (contraste/intensidade) disparam
  // dezenas de renders; antes cada um limpava a tela e esperava recolorir a
  // imagem grande -> xadrez transparente + página travada. Agora: coalesce
  // por frame, desenha fora de ecrã e só mostra o render mais recente.
  const renderSceneRef = useRef(renderSceneToCanvas); renderSceneRef.current = renderSceneToCanvas; // editor-render-sem-travar-v164
  // mascara-sem-travar-v165: single-flight a sério. Antes, pedidos repetidos
  // geravam timers e renders PARALELOS (recolorir/codificar PNG ao mesmo
  // tempo) que saturavam a thread e travavam abas/sliders/máscara. Agora:
  // um render de cada vez; pedidos durante o render marcam dirty e o ciclo
  // repete uma vez com o estado mais recente.
  const renderCanvas = useCallback(async () => {
    if (renderBusyRef.current) { renderQueuedRef.current = true; return; }
    renderBusyRef.current = true;
    try {
      do {
        renderQueuedRef.current = false;
        await new Promise<void>((r) => requestAnimationFrame(() => r()));
        const canvas = canvasRef.current;
        if (!canvas) break;
        const token = ++renderTokenRef.current;
        const off = document.createElement('canvas');
        off.width = canvas.width; off.height = canvas.height;
        await renderSceneRef.current(off, true);
        if (canvasRef.current !== canvas) break;
        const ctx = canvas.getContext('2d');
        if (!ctx) break;
        ctx.save(); ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(off, 0, 0);
        ctx.restore();
        void token;
      } while (renderQueuedRef.current);
    } catch {
      // Prévia falhou (ex.: imagem sem CORS): mantém a última imagem boa,
      // nunca deita o editor abaixo por causa de um render.
    } finally {
      renderBusyRef.current = false;
    }
  }, []);

  useEffect(() => {
    void renderCanvas();
  }, [renderCanvas, renderSceneToCanvas]); // editor-render-sem-travar-v164

  // editor-ecra-preto-v145: este efeito TEM de ficar antes do return null —
  // um hook depois de um return condicional fazia o React rebentar ao abrir
  // o editor ("rendered more hooks") e a app inteira ficava em ecrã preto.
  // fundo-por-cor-v142: deteta automaticamente a cor das bordas ao abrir.
  useEffect(() => {
    if (!item || detectedForRef.current === item.id || !layers.some((l) => l.type === 'image' && l.dataUrl)) return;
    detectedForRef.current = item.id;
    const timer = setTimeout(() => { void detectBorderRef.current(); }, 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id, layers.length]);

  if (!item) return null;

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const jumpToHistory = (index: number) => {
    const snap = history[index];
    if (!snap) return;
    setLayers(snap.layers.map((l) => ({ ...l })));
    setAdjustments({ ...snap.adjustments });
    if (snap.canvasSize) setCanvasSize({ ...snap.canvasSize });
    setHistoryIndex(index);
  };

  const getTargetImageLayer = (): EditorLayer | undefined => {
    const sel = layers.find((l) => l.id === activeLayerId && l.type === 'image' && l.dataUrl);
    if (sel) return sel;
    return layers.find((l) => l.type === 'image' && l.dataUrl);
  };

  const getActivePaintLayer = (): EditorLayer => {
    const found = layers.find((l) => l.id === activeLayerId && l.type === 'paint');
    if (found) return found;
    const anyPaint = layers.find((l) => l.type === 'paint');
    if (anyPaint) return anyPaint;
    const created: EditorLayer = {
      id: `layer_paint_${Date.now()}`,
      name: 'Camada de pincel',
      type: 'paint',
      visible: true,
      opacity: 1,
      blendMode: 'source-over',
    };
    setLayers((prev) => [...prev, created]);
    setActiveLayerId(created.id);
    return created;
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(canvas.width - 1, ((e.clientX - rect.left) / rect.width) * canvas.width)),
      y: Math.max(0, Math.min(canvas.height - 1, ((e.clientY - rect.top) / rect.height) * canvas.height)),
    };
  };

  const clampPan = (nextZoom: number, nextPan: { x: number; y: number }) => {
    if (nextZoom <= 1.01) return { x: 0, y: 0 };
    const rect = canvasRef.current?.getBoundingClientRect();
    const base = rect ? Math.min(rect.width, rect.height) / Math.max(1, zoom) : 360;
    const limit = Math.max(40, (base * (nextZoom - 1)) / 2 + 30);
    return {
      x: Math.max(-limit, Math.min(limit, nextPan.x)),
      y: Math.max(-limit, Math.min(limit, nextPan.y)),
    };
  };

  const applyZoom = (nextZoomRaw: number, nextPanRaw = pan) => {
    const nextZoom = Math.max(1, Math.min(4, Number(nextZoomRaw.toFixed(2))));
    setZoom(nextZoom);
    setPan(clampPan(nextZoom, nextPanRaw));
    if (nextZoom <= 1.01) setPanMode(false);
  };

  const resetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setPanMode(false);
  };


  const getTargetImageLayerIn = (sourceLayers: EditorLayer[]): EditorLayer | undefined => {
    const background = sourceLayers.find((l) => l.type === 'image' && l.dataUrl && /fundo|base/i.test(l.name));
    if (background) return background;
    const sel = sourceLayers.find((l) => l.id === activeLayerId && l.type === 'image' && l.dataUrl && !/sujeito|frente/i.test(l.name));
    if (sel) return sel;
    return sourceLayers.find((l) => l.type === 'image' && l.dataUrl && !/sujeito|frente/i.test(l.name));
  };


  // fundo-por-cor-v142: sujeito conhecido pelo título/visão protege-se ao remover a cor.
  const safeObjectBoxes = (Array.isArray(item.objectBoxes) ? item.objectBoxes : []).filter((ob) => ob && ob.box && Number.isFinite(ob.box.x) && Number.isFinite(ob.box.y) && Number.isFinite(ob.box.w) && Number.isFinite(ob.box.h)); // editor-ecra-preto-v145
  const identifiedSubject = [...safeObjectBoxes].sort((a, b) => (b.confidence || 0) - (a.confidence || 0))[0];
  const subjectLabel = identifiedSubject?.labelPt || identifiedSubject?.label || (Array.isArray(item.objects) ? item.objects[0] : undefined) || item.name || item.visionTitle || 'sujeito';
  const yieldToPaint = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
  // mascara-sem-travar-v165: erros do editor NUNCA silenciosos. Antes, um
  // getImageData em canvas "tainted" (imagem remota sem CORS) rebentava a
  // promessa sem catch: máscara/abas pareciam mortas e nada era dito.
  const failStatus = (action: string, err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    const cors = /taint|security|cross-origin|insecure|origin/i.test(msg);
    setObjectStatus(cors
      ? `${action}: esta imagem veio de um site que bloqueia a leitura de píxeis (CORS). Importa-a para a galeria ou usa uma cópia local — nada foi apagado.`
      : `${action}: ${msg}. Nada foi apagado; tenta outra vez.`);
  };

  /**
   * Remoção de fundo em imagem real por amostra de cor (bordas automáticas ou cor tocada).
   */
  const computeRemovedBackgroundLayers = async (
    sourceLayers: EditorLayer[],
    samplePoint?: { x: number; y: number },
    colorHex?: string
  ): Promise<{ nextLayers: EditorLayer[]; changed: boolean; coverage: number; residualRemoved?: number }> => {
    const target = getTargetImageLayerIn(sourceLayers);
    if (!target?.dataUrl) return { nextLayers: sourceLayers, changed: false, coverage: 0 };
    const img = await loadImage(target.dataUrl);
    // fundo-leve-v143: trabalhar no máximo a 1024px evita encravar o telemóvel;
    // a camada volta a ocupar a tela toda (proporção igual).
    const workScale = Math.min(1, 1024 / Math.max(canvasSize.width, canvasSize.height));
    const off = document.createElement('canvas');
    off.width = Math.max(8, Math.round(canvasSize.width * workScale));
    off.height = Math.max(8, Math.round(canvasSize.height * workScale));
    const octx = off.getContext('2d')!;
    octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = 'high';
    octx.drawImage(img, 0, 0, off.width, off.height);
    const imgData = octx.getImageData(0, 0, off.width, off.height);
    let color = hexToRgb(colorHex || pickedBgColor);
    if (samplePoint && !colorHex) {
      const ix = (Math.min(off.height - 1, Math.max(0, Math.floor(samplePoint.y * workScale))) * off.width + Math.min(off.width - 1, Math.max(0, Math.floor(samplePoint.x * workScale)))) * 4;
      color = { r: imgData.data[ix], g: imgData.data[ix + 1], b: imgData.data[ix + 2] };
    }
    const { coverage, residualRemoved } = removeConnectedColorBackground(imgData.data, off.width, off.height, {
      color,
      tolerance: bgTolerance,
      seedPoint: samplePoint ? { x: samplePoint.x * workScale, y: samplePoint.y * workScale } : undefined,
      protectBox: identifiedSubject && (identifiedSubject.confidence || 0) >= 0.5 ? identifiedSubject.box : undefined,
    });
    if (coverage < 0.003 || coverage > 0.93) return { nextLayers: sourceLayers, changed: false, coverage };
    octx.putImageData(imgData, 0, 0);
    const nextDataUrl = off.toDataURL('image/png');
    const nextLayers = sourceLayers.map((l) =>
      l.id === target.id ? { ...l, dataUrl: nextDataUrl, x: Math.round(canvasSize.width / 2), y: Math.round(canvasSize.height / 2), width: canvasSize.width, height: canvasSize.height } : l
    );
    return { nextLayers, changed: true, coverage, residualRemoved };
  };

  const removeBackgroundFromLayer = async (samplePoint?: { x: number; y: number }, colorHex?: string) => {
    if (bgColorBusy) return;
    setBgColorBusy(true);
    setObjectStatus('A remover o fundo por cor…');
    await yieldToPaint();
    try {
      const { nextLayers, changed, coverage, residualRemoved } = await computeRemovedBackgroundLayers(layers, samplePoint, colorHex);
      if (!changed) {
        setObjectStatus(coverage > 0.93
          ? 'Tolerância alta demais: apagaria quase tudo. Baixa a tolerância e tenta outra vez.'
          : 'Essa cor não está ligada ao fundo. Toca diretamente no fundo ou aumenta a tolerância.');
        return;
      }
      setLayers(nextLayers);
      setShowObjectOutline(false); // contorno-fino-v147: ver resultado limpo, sem halo verde
      pushHistory(nextLayers, adjustments, `Remover fundo por cor (${subjectLabel})`);
      setPendingBgFeedback({ method: 'leve-cor', color: colorHex || pickedBgColor, tolerance: bgTolerance, coverage });
      setObjectStatus(`Fundo por cor removido (${Math.round(coverage * 100)}% da imagem${residualRemoved ? `, manchas residuais limpas` : ''}). Contorno desligado para veres limpo — liga em “Contorno” se quiseres.  ${identifiedSubject ? `${subjectLabel} identificado ficou protegido.` : 'Brancos/cores dentro do sujeito foram preservados por não estarem ligados às bordas.'}`);
    } catch (err) { failStatus('Remover fundo por cor falhou', err); } finally { setBgColorBusy(false); }
  };


  // editor-objeto-pintar-v162: tocar num objeto seleciona a região ligada
  // daquela cor (limitada à caixa da visão); pintar muda só a seleção.
  const objectWorkCanvas = async () => {
    // mascara-sem-travar-v165: base = composição visível (imagem + objetos),
    // exatamente o que o João vê e toca, a <=1024px para não travar.
    const off = await composeRasterLayersToCanvas(layers, { maxSide: 1024, includeObjects: true });
    if (!off) return null;
    const octx = off.getContext('2d')!;
    return { off, octx, scale: off.width / Math.max(1, canvasSize.width) };
  };
  // Base nova a partir da composição editada (pintar/separar/apagar máscara):
  // substitui imagem+objetos compostos, mantém pincel/texto. Desfazer volta.
  const composedBaseLayer = (dataUrl: string, name = 'Imagem base'): EditorLayer => ({
    id: `layer_base_${Date.now()}`, name, type: 'image', visible: true, opacity: 1,
    blendMode: 'source-over', dataUrl,
    x: Math.round(canvasSize.width / 2), y: Math.round(canvasSize.height / 2),
    width: canvasSize.width, height: canvasSize.height, scale: 1, rotation: 0,
  });
  const keepPaintText = () => layers.filter((l) => l.type === 'paint' || l.type === 'text');

  const refreshObjectOverlay = () => {
    const sel = objectMaskRef.current;
    if (!sel) { objectOverlayRef.current = null; return; }
    const c = document.createElement('canvas');
    c.width = sel.width; c.height = sel.height;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(sel.width, sel.height);
    for (let i = 0; i < sel.mask.length; i++) {
      if (!sel.mask[i]) continue;
      img.data[i * 4] = 236; img.data[i * 4 + 1] = 72; img.data[i * 4 + 2] = 153; img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    objectOverlayRef.current = c;
  };

  const handleSelectObjectAtPoint = async (pt: { x: number; y: number }) => {
    if (objectPaintBusy) return;
    setObjectPaintBusy(true);
    setObjectStatus('A selecionar o objeto…');
    await yieldToPaint(); // mascara-sem-travar-v165: pintar o estado antes do flood
    try {
      const work = await objectWorkCanvas();
      if (!work) { setObjectStatus('Sem imagem base para selecionar o objeto.'); return; }
      const { off, octx, scale } = work;
      const imgData = octx.getImageData(0, 0, off.width, off.height);
      const hit = smallestBoxAt(safeObjectBoxes, pt.x / canvasSize.width, pt.y / canvasSize.height);
      const { mask, count, sample } = selectConnectedColorRegion(
        imgData.data, off.width, off.height,
        { x: pt.x * scale, y: pt.y * scale }, objectPaintTolerance, hit?.box,
      );
      if (!count) { setObjectStatus('Não consegui selecionar aí (zona transparente?). Toca dentro do objeto.'); return; }
      // Pincel automático: cada toque SOMA a região à seleção atual.
      const prev = objectMaskRef.current;
      let total = count;
      if (prev && prev.width === off.width && prev.height === off.height) {
        total = 0;
        for (let i = 0; i < mask.length; i++) { if (prev.mask[i]) mask[i] = 1; if (mask[i]) total++; }
      }
      objectMaskRef.current = { mask, width: off.width, height: off.height };
      refreshObjectOverlay();
      const label = hit?.labelPt || hit?.label || 'objeto tocado';
      const coverage = total / (off.width * off.height);
      setObjectSelInfo({ label, coverage, sampleHex: rgbHex(sample.r, sample.g, sample.b) });
      if (hit && label !== 'objeto tocado') setMaskName((prev) => prev.trim() ? prev : label); // editor-mascara-objeto-v163
      setObjectStatus(coverage > 0.85
        ? `Seleção muito grande (${Math.round(coverage * 100)}% — ${label}). Baixa a tolerância se apanhou o fundo; toca noutras partes para somar.`
        : `Selecionado: ${label} (${Math.round(coverage * 100)}% da imagem, cor ${rgbHex(sample.r, sample.g, sample.b)}). Toca noutras partes para somar, escolhe a cor e pinta só isto.`);
      if (maskMode) setSheetCollapsed(false); // editor-mascara-objeto-v163: mostrar nome/ações
      void renderCanvas();
    } catch (err) { failStatus('Selecionar objeto falhou', err); } finally { setObjectPaintBusy(false); }
  };

  const handlePaintSelectedObject = async (hex: string) => {
    const sel = objectMaskRef.current;
    if (!sel || objectPaintBusy) { setObjectStatus('Primeiro toca no objeto para o selecionar.'); return; }
    setObjectPaintBusy(true);
    setObjectStatus('A pintar só o objeto selecionado…');
    await yieldToPaint();
    try {
      const work = await objectWorkCanvas();
      if (!work) { setObjectStatus('Sem imagem visível para pintar.'); return; }
      const { off, octx } = work;
      if (off.width !== sel.width || off.height !== sel.height) { setObjectStatus('A imagem mudou de tamanho — seleciona o objeto outra vez.'); return; }
      const imgData = octx.getImageData(0, 0, off.width, off.height);
      const changed = recolorMaskedPixels(imgData.data, sel.mask, hex, objectPaintStrength);
      if (!changed) { setObjectStatus('Nada pintado — seleciona o objeto outra vez.'); return; }
      octx.putImageData(imgData, 0, 0);
      const base = composedBaseLayer(off.toDataURL('image/png'));
      const nextLayers = [base, ...keepPaintText()];
      setLayers(nextLayers); setActiveLayerId(base.id);
      pushHistory(nextLayers, adjustments, `Pintar objeto ${objectSelInfo?.label || ''} ${hex}`);
      setObjectStatus(`Objeto pintado de ${hex} — luz, sombra e textura mantidas. Podes pintar outra cor ou limpar a seleção.`);
    } catch (err) { failStatus('Pintar objeto falhou', err); } finally { setObjectPaintBusy(false); }
  };

  const clearObjectSelection = () => {
    objectMaskRef.current = null;
    objectOverlayRef.current = null;
    setObjectSelInfo(null);
    setObjectStatus('Seleção limpa. Toca num objeto para selecionar outra vez.');
    void renderCanvas();
  };

  // editor-mascara-objeto-v163: a máscara tocada vira camada com o nome que
  // o João der (ex.: "copo"). Separar = objeto sai da base para a camada;
  // apagar = sai da imagem mas fica camada oculta recuperável; só = resto oculto.
  const handleMaskObjectLayer = async (mode: 'copy' | 'separate' | 'erase' | 'only') => {
    const sel = objectMaskRef.current;
    if (!sel || objectPaintBusy) { setObjectStatus('Primeiro ativa a Máscara e toca no objeto para o selecionar.'); return; }
    if (objectSelInfo && objectSelInfo.coverage > 0.95) { setObjectStatus('Seleção grande demais (quase a imagem toda). Baixa a tolerância, limpa e toca outra vez.'); return; }
    const name = normalizeMaskName(maskName, objectSelInfo?.label || 'objeto');
    setObjectPaintBusy(true);
    setObjectStatus(`A criar a camada “${name}” a partir da máscara…`);
    await yieldToPaint();
    try {
      const work = await objectWorkCanvas();
      if (!work) { setObjectStatus('Sem imagem base para criar a camada da máscara.'); return; }
      const { off, octx, scale } = work;
      if (off.width !== sel.width || off.height !== sel.height) { setObjectStatus('A imagem mudou de tamanho — seleciona o objeto outra vez.'); return; }
      const bounds = maskBounds(sel.mask, sel.width, sel.height);
      if (!bounds) { setObjectStatus('Máscara vazia — toca dentro do objeto.'); return; }
      const imgData = octx.getImageData(0, 0, off.width, off.height);
      const cutData = extractMaskedPixels(imgData.data, sel.mask, 'keep');
      const cutFull = document.createElement('canvas'); cutFull.width = off.width; cutFull.height = off.height;
      const cutCtx = cutFull.getContext('2d')!;
      const cutImg = cutCtx.createImageData(off.width, off.height);
      cutImg.data.set(cutData); cutCtx.putImageData(cutImg, 0, 0);
      const crop = document.createElement('canvas'); crop.width = bounds.width; crop.height = bounds.height;
      crop.getContext('2d')!.drawImage(cutFull, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, bounds.width, bounds.height);
      const layer: EditorLayer = {
        id: `mask_object_${Date.now()}`, name, type: 'object',
        visible: mode !== 'erase', opacity: 1, blendMode: 'source-over',
        dataUrl: crop.toDataURL('image/png'),
        x: Math.round((bounds.x + bounds.width / 2) / scale), y: Math.round((bounds.y + bounds.height / 2) / scale),
        width: Math.max(8, Math.round(bounds.width / scale)), height: Math.max(8, Math.round(bounds.height / scale)),
        scale: 1, rotation: 0, hueRotate: 0, brightness: 0, contrast: 0, saturation: 0, blur: 0,
        sourcePrompt: `Máscara de objeto: ${name}${objectSelInfo?.label ? ` · identificado: ${objectSelInfo.label}` : ''} · ${Math.round((objectSelInfo?.coverage || 0) * 100)}% da imagem`,
      };
      let next: EditorLayer[];
      if (mode === 'copy') {
        next = [...layers, layer];
      } else if (mode === 'only') {
        next = [...layers.map((l) => (l.type === 'text' ? l : { ...l, visible: false })), layer];
      } else {
        const restData = extractMaskedPixels(imgData.data, sel.mask, 'remove');
        const restImg = octx.createImageData(off.width, off.height);
        restImg.data.set(restData); octx.putImageData(restImg, 0, 0);
        next = [composedBaseLayer(off.toDataURL('image/png')), ...keepPaintText(), layer];
      }
      setLayers(next); setActiveLayerId(layer.id); setMaskMode(false);
      objectMaskRef.current = null; objectOverlayRef.current = null; setObjectSelInfo(null);
      const label = mode === 'copy' ? `Camada “${name}” criada`
        : mode === 'separate' ? `“${name}” separado da imagem para a sua camada — move, oculta ou recolore em Camadas`
        : mode === 'erase' ? `“${name}” apagado da imagem — ficou camada oculta em Camadas, toca no olho para voltar`
        : `Só ficou “${name}”; o resto ficou oculto nas camadas`;
      setObjectStatus(label + '. Desfazer volta atrás.');
      pushHistory(next, adjustments, `Máscara: ${name} (${mode})`);
    } catch (err) { failStatus('Criar camada da máscara falhou', err); } finally { setObjectPaintBusy(false); }
  };

  /**
   * Executa inpainting por difusão de vizinhos sobre uma máscara numa lista de camadas.
   */
  const computeInpaintedLayers = async (
    sourceLayers: EditorLayer[],
    maskCanvas: HTMLCanvasElement
  ): Promise<{ nextLayers: EditorLayer[]; changed: boolean }> => {
    // mascara-sem-travar-v165: BFS a partir das bordas da máscara, a
    // <=1024px. Antes eram 30 passagens sobre a imagem inteira (até
    // 1536px) na thread principal — a aba Limpar travava a app toda.
    const target = getTargetImageLayerIn(sourceLayers);
    if (!target?.dataUrl) return { nextLayers: sourceLayers, changed: false };
    const img = await loadImage(target.dataUrl);
    const scale = Math.min(1, 1024 / Math.max(canvasSize.width, canvasSize.height));
    const w = Math.max(8, Math.round(canvasSize.width * scale));
    const h = Math.max(8, Math.round(canvasSize.height * scale));
    const work = document.createElement('canvas');
    work.width = w; work.height = h;
    const wctx = work.getContext('2d')!;
    wctx.imageSmoothingEnabled = true; wctx.imageSmoothingQuality = 'high';
    wctx.drawImage(img, 0, 0, w, h);
    const imgData = wctx.getImageData(0, 0, w, h);
    const maskScaled = document.createElement('canvas');
    maskScaled.width = w; maskScaled.height = h;
    maskScaled.getContext('2d')!.drawImage(maskCanvas, 0, 0, w, h);
    const maskData = maskScaled.getContext('2d')!.getImageData(0, 0, w, h).data;
    const px = imgData.data;
    const masked = new Uint8Array(w * h);
    let maskedCount = 0;
    for (let i = 0; i < w * h; i++) {
      if (maskData[i * 4 + 3] > 20) { masked[i] = 1; maskedCount++; }
    }
    if (maskedCount === 0) return { nextLayers: sourceLayers, changed: false };
    // Fila BFS: píxeis mascarados junto a píxeis conhecidos entram primeiro;
    // cada um é preenchido pela média dos vizinhos já conhecidos.
    const queue = new Int32Array(w * h);
    const inQueue = new Uint8Array(w * h);
    let qHead = 0, qTail = 0;
    const enqueueIfEdge = (idx: number) => {
      if (!masked[idx] || inQueue[idx]) return;
      const x = idx % w, y = (idx / w) | 0;
      if ((x > 0 && !masked[idx - 1]) || (x < w - 1 && !masked[idx + 1]) ||
          (y > 0 && !masked[idx - w]) || (y < h - 1 && !masked[idx + w])) {
        inQueue[idx] = 1; queue[qTail++] = idx;
      }
    };
    for (let i = 0; i < w * h; i++) if (masked[i]) enqueueIfEdge(i);
    while (qHead < qTail) {
      const idx = queue[qHead++];
      if (!masked[idx]) continue;
      const x = idx % w, y = (idx / w) | 0;
      let sr = 0, sg = 0, sb = 0, sa = 0, n = 0;
      const visit = (nb: number) => {
        if (masked[nb]) return;
        const pp = nb * 4;
        sr += px[pp]; sg += px[pp + 1]; sb += px[pp + 2]; sa += px[pp + 3]; n++;
      };
      if (x > 0) visit(idx - 1);
      if (x < w - 1) visit(idx + 1);
      if (y > 0) visit(idx - w);
      if (y < h - 1) visit(idx + w);
      if (x > 0 && y > 0) visit(idx - w - 1);
      if (x < w - 1 && y > 0) visit(idx - w + 1);
      if (x > 0 && y < h - 1) visit(idx + w - 1);
      if (x < w - 1 && y < h - 1) visit(idx + w + 1);
      if (!n) continue;
      const pp = idx * 4;
      px[pp] = Math.round(sr / n); px[pp + 1] = Math.round(sg / n);
      px[pp + 2] = Math.round(sb / n); px[pp + 3] = Math.round(sa / n);
      masked[idx] = 0;
      if (x > 0) enqueueIfEdge(idx - 1);
      if (x < w - 1) enqueueIfEdge(idx + 1);
      if (y > 0) enqueueIfEdge(idx - w);
      if (y < h - 1) enqueueIfEdge(idx + w);
    }
    wctx.putImageData(imgData, 0, 0);
    const mctx = maskCanvas.getContext('2d');
    if (mctx) mctx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    const nextDataUrl = work.toDataURL('image/png');
    const nextLayers = sourceLayers.map((l) =>
      l.id === target.id ? { ...l, dataUrl: nextDataUrl, x: Math.round(canvasSize.width / 2), y: Math.round(canvasSize.height / 2), width: canvasSize.width, height: canvasSize.height } : l
    );
    return { nextLayers, changed: true };
  };

  /**
   * Limpa textos, logos ou marcas pintadas pelo utilizador usando difusão de pixels vizinhos (inpainting).
   */
  const applyInpaintRemoval = async () => {
    const maskCanvas = inpaintMaskRef.current;
    if (!maskCanvas) return;
    setObjectStatus('A limpar a zona marcada…');
    await yieldToPaint();
    try {
      const { nextLayers, changed } = await computeInpaintedLayers(layers, maskCanvas);
      if (!changed) { setObjectStatus('Nada limpo — passa o dedo por cima do texto/logo.'); return; }
      setLayers(nextLayers);
      pushHistory(nextLayers, adjustments, 'Limpar texto/logo');
      setObjectStatus('Zona limpa com o fundo vizinho. Desfazer volta atrás.');
    } catch (err) { failStatus('Limpar texto/logo falhou', err); }
  };

  const applyInpaintOnRegion = async (
    sourceLayers: EditorLayer[],
    region: 'top' | 'bottom' | 'center' | 'corners'
  ): Promise<{ nextLayers: EditorLayer[]; changed: boolean }> => {
    const mask = document.createElement('canvas');
    mask.width = canvasSize.width;
    mask.height = canvasSize.height;
    const mctx = mask.getContext('2d')!;
    mctx.fillStyle = '#38bdf8';
    const W = mask.width; const H = mask.height;
    if (region === 'top') mctx.fillRect(W * 0.03, H * 0.02, W * 0.94, H * 0.22);
    else if (region === 'bottom') mctx.fillRect(W * 0.03, H * 0.76, W * 0.94, H * 0.21);
    else if (region === 'center') mctx.fillRect(W * 0.14, H * 0.38, W * 0.72, H * 0.24);
    else { mctx.fillRect(W * 0.02, H * 0.77, W * 0.29, H * 0.21); mctx.fillRect(W * 0.69, H * 0.77, W * 0.29, H * 0.21); }
    return computeInpaintedLayers(sourceLayers, mask);
  };

  const findHitLayerAtPoint = (pt: { x: number; y: number }): EditorLayer | undefined => {
    for (let i = layers.length - 1; i >= 0; i--) {
      const layer = layers[i];
      if (!layer.visible || layer.type === 'paint') continue;
      if (layer.type === 'image') {
        const isBaseFull =
          i === 0 &&
          (layer.scale ?? 1) >= 0.96 &&
          Math.abs((layer.x ?? canvasSize.width / 2) - canvasSize.width / 2) < 8 &&
          Math.abs((layer.y ?? canvasSize.height / 2) - canvasSize.height / 2) < 8;
        if (isBaseFull) continue;
      }

      const cx = layer.x ?? canvasSize.width / 2;
      const cy = layer.y ?? canvasSize.height / 2;
      let bw = 180;
      let bh = 180;
      if (layer.type === 'object') {
        bw = (layer.width ?? 180) * (layer.scale ?? 1);
        bh = (layer.height ?? 180) * (layer.scale ?? 1);
      } else if (layer.type === 'text' && layer.text) {
        const fs = layer.fontSize ?? 32;
        bw = Math.max(96, layer.text.length * fs * 0.65);
        bh = fs * 1.5;
      } else if (layer.type === 'image') {
        bw = (layer.width ?? canvasSize.width) * (layer.scale ?? 1);
        bh = (layer.height ?? canvasSize.height) * (layer.scale ?? 1);
      }

      const rad = -((layer.rotation ?? 0) * Math.PI) / 180;
      const dx = pt.x - cx;
      const dy = pt.y - cy;
      const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
      if (Math.abs(rx) <= bw / 2 + 12 && Math.abs(ry) <= bh / 2 + 12) {
        return layer;
      }
    }
    return undefined;
  };

  const handlePointerDown = async (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const pts = [...pointersRef.current.values()];
      pinchRef.current = {
        distance: Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)),
        zoom,
        pan,
        center: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
      };
      isDrawingRef.current = false;
      dragModeRef.current = 'none';
      panDragRef.current = null;
      return;
    }
    const pt = getCanvasPoint(e);

    if (panMode) {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragModeRef.current = 'pan';
      panDragRef.current = { x: e.clientX, y: e.clientY, pan };
      return;
    }

    if (bgPickMode) {
      // fundo-por-cor-v142: tocar escolhe a cor real do fundo (não apaga já).
      const off = await composeRasterLayersToCanvas(layers);
      if (off) {
        const ix = (Math.min(off.height - 1, Math.max(0, Math.floor(pt.y))) * off.width + Math.min(off.width - 1, Math.max(0, Math.floor(pt.x)))) * 4;
        const data = off.getContext('2d')!.getImageData(0, 0, off.width, off.height).data;
        const hex = rgbToHex({ r: data[ix], g: data[ix + 1], b: data[ix + 2] });
        setPickedBgColor(hex); setPickedBgPoint(pt);
        setObjectStatus(`Cor escolhida: ${colorNamePt(hex)} ${hex}. Ajusta a tolerância e toca “Remover esta cor”.`);
      }
      setBgPickMode(false); setSheetCollapsed(false); setActiveTool('objects');
      return;
    }

    if (activeTool === 'objects' && maskMode) {
      await handleSelectObjectAtPoint(pt); // editor-mascara-objeto-v163
      return;
    }

    if (activeTool === 'objects' && lassoMode) {
      e.currentTarget.setPointerCapture(e.pointerId);
      isDrawingRef.current = true;
      dragModeRef.current = 'lasso';
      lastPointRef.current = pt;
      lassoPointsRef.current = [pt];
      setLassoPoints([pt]);
      setObjectStatus('A marcar à volta do objeto… fecha o contorno e depois cria a camada ou fica só com isto.');
      return;
    }

    if (activeTool === 'clean' && cleanMode === 'bg-pick') {
      await removeBackgroundFromLayer(pt);
      return;
    }

    if (activeTool === 'clean' && cleanMode === 'inpaint') {
      e.currentTarget.setPointerCapture(e.pointerId);
      if (!inpaintMaskRef.current || inpaintMaskRef.current.width !== canvasSize.width || inpaintMaskRef.current.height !== canvasSize.height) {
        inpaintMaskRef.current = document.createElement('canvas');
        inpaintMaskRef.current.width = canvasSize.width;
        inpaintMaskRef.current.height = canvasSize.height;
      }
      const mctx = inpaintMaskRef.current.getContext('2d')!;
      isDrawingRef.current = true;
      dragModeRef.current = 'inpaint';
      lastPointRef.current = pt;
      mctx.fillStyle = '#38bdf8';
      mctx.beginPath();
      mctx.arc(pt.x, pt.y, cleanBrushSize / 2, 0, Math.PI * 2);
      mctx.fill();
      void renderCanvas();
      return;
    }

    if (activeTool !== 'draw') {
      const hit = findHitLayerAtPoint(pt);
      if (hit) {
        e.currentTarget.setPointerCapture(e.pointerId);
        setActiveLayerId(hit.id);
        dragModeRef.current = hit.locked ? 'none' : 'move'; // camadas-imagem-multiplas-v154 bloqueada nao arrasta
        dragLayerIdRef.current = hit.id;
        dragOffsetRef.current = {
          dx: pt.x - (hit.x ?? canvasSize.width / 2),
          dy: pt.y - (hit.y ?? canvasSize.height / 2),
        };
        dragMovedRef.current = false;
        setObjectStatus(hit.locked ? `Selecionado: ${hit.name} (bloqueada 🔒)` : `Selecionado: ${hit.name} — arrasta para mover em tempo real.`);
      }
      return;
    }

    if (drawMode === 'object') { await handleSelectObjectAtPoint(pt); return; } // editor-objeto-pintar-v162

    e.currentTarget.setPointerCapture(e.pointerId);
    const paintLayer = getActivePaintLayer();
    const canvas = canvasRef.current!;

    if (!paintBufferRef.current) {
      paintBufferRef.current = document.createElement('canvas');
    }
    const buf = paintBufferRef.current;
    buf.width = canvas.width;
    buf.height = canvas.height;
    const bctx = buf.getContext('2d')!;
    bctx.clearRect(0, 0, buf.width, buf.height);

    if (paintLayer.dataUrl) {
      try {
        const img = await loadImage(paintLayer.dataUrl);
        bctx.drawImage(img, 0, 0, buf.width, buf.height);
      } catch {
        // Sem camada prévia
      }
    }

    isDrawingRef.current = true;
    dragModeRef.current = 'paint';
    lastPointRef.current = pt;

    bctx.save();
    bctx.globalCompositeOperation = drawMode === 'eraser' ? 'destination-out' : 'source-over';
    bctx.fillStyle = brushColor;
    bctx.beginPath();
    bctx.arc(pt.x, pt.y, brushSize / 2, 0, Math.PI * 2);
    bctx.fill();
    bctx.restore();

    const dataUrl = buf.toDataURL('image/png');
    setLayers((prev) => prev.map((l) => (l.id === paintLayer.id ? { ...l, dataUrl } : l)));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (pinchRef.current && pointersRef.current.size >= 2) {
      const pts = [...pointersRef.current.values()].slice(0, 2);
      const distance = Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      const center = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const nextZoom = Math.max(1, Math.min(4, pinchRef.current.zoom * (distance / pinchRef.current.distance)));
      const nextPan = {
        x: pinchRef.current.pan.x + center.x - pinchRef.current.center.x,
        y: pinchRef.current.pan.y + center.y - pinchRef.current.center.y,
      };
      setZoom(Number(nextZoom.toFixed(2)));
      setPan(clampPan(nextZoom, nextPan));
      return;
    }
    if (dragModeRef.current === 'pan' && panDragRef.current) {
      setPan(clampPan(zoom, {
        x: panDragRef.current.pan.x + e.clientX - panDragRef.current.x,
        y: panDragRef.current.pan.y + e.clientY - panDragRef.current.y,
      }));
      return;
    }
    const pt = getCanvasPoint(e);
    if (dragModeRef.current === 'lasso') {
      const prev = lastPointRef.current;
      if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 3) {
        lastPointRef.current = pt;
        lassoPointsRef.current = [...lassoPointsRef.current, pt];
        if (!lassoRafRef.current) {
          lassoRafRef.current = requestAnimationFrame(() => {
            lassoRafRef.current = 0;
            setLassoPoints(lassoPointsRef.current);
          });
        }
      }
      return;
    }

    if (dragModeRef.current === 'move' && dragLayerIdRef.current) {
      const nextX = Math.round(Math.max(12, Math.min(canvasSize.width - 12, pt.x - dragOffsetRef.current.dx)));
      const nextY = Math.round(Math.max(12, Math.min(canvasSize.height - 12, pt.y - dragOffsetRef.current.dy)));
      dragMovedRef.current = true;
      const targetId = dragLayerIdRef.current;
      setLayers((prev) =>
        prev.map((l) => (l.id === targetId ? { ...l, x: nextX, y: nextY } : l))
      );
      return;
    }

    if (!isDrawingRef.current) return;
    const prevPt = lastPointRef.current || pt;

    if (activeTool === 'clean' && cleanMode === 'inpaint' && inpaintMaskRef.current) {
      const mctx = inpaintMaskRef.current.getContext('2d')!;
      mctx.strokeStyle = '#38bdf8';
      mctx.lineWidth = cleanBrushSize;
      mctx.lineCap = 'round';
      mctx.lineJoin = 'round';
      mctx.beginPath();
      mctx.moveTo(prevPt.x, prevPt.y);
      mctx.lineTo(pt.x, pt.y);
      mctx.stroke();
      lastPointRef.current = pt;
      void renderCanvas();
      return;
    }

    if (activeTool !== 'draw' || !paintBufferRef.current) return;
    const buf = paintBufferRef.current;
    const bctx = buf.getContext('2d')!;

    bctx.save();
    bctx.globalCompositeOperation = drawMode === 'eraser' ? 'destination-out' : 'source-over';
    bctx.strokeStyle = brushColor;
    bctx.lineWidth = brushSize;
    bctx.lineCap = 'round';
    bctx.lineJoin = 'round';
    bctx.beginPath();
    bctx.moveTo(prevPt.x, prevPt.y);
    bctx.lineTo(pt.x, pt.y);
    bctx.stroke();
    bctx.restore();

    lastPointRef.current = pt;
    // mascara-sem-travar-v165: codificar PNG 1536px + render a cada
    // pointermove travava a aba Pincel; sincroniza no máximo 1x/frame.
    if (!paintSyncRafRef.current) {
      paintSyncRafRef.current = requestAnimationFrame(() => {
        paintSyncRafRef.current = 0;
        const paintLayer = getActivePaintLayer();
        const dataUrl = buf.toDataURL('image/png');
        setLayers((prev) => prev.map((l) => (l.id === paintLayer.id ? { ...l, dataUrl } : l)));
      });
    }
  };

  const handlePointerUp = async (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (e) pointersRef.current.delete(e.pointerId);
    if (pinchRef.current) {
      if (pointersRef.current.size < 2) pinchRef.current = null;
      return;
    }
    if (dragModeRef.current === 'pan') {
      dragModeRef.current = 'none';
      panDragRef.current = null;
      return;
    }
    if (dragModeRef.current === 'lasso') {
      isDrawingRef.current = false;
      dragModeRef.current = 'none';
      lastPointRef.current = null;
      if (lassoRafRef.current) { cancelAnimationFrame(lassoRafRef.current); lassoRafRef.current = 0; }
      setLassoPoints(lassoPointsRef.current);
      setLassoPoints((points) => {
        if (points.length < 3) {
          setObjectStatus('Marca uma volta maior à volta do objeto.');
          return [];
        }
        setObjectStatus('Seleção fechada: cria a camada do objeto ou fica só com isto (apaga o resto).');
        return points;
      });
      return;
    }
    if (dragModeRef.current === 'move') {
      const moved = dragMovedRef.current;
      const movedLayer = latestLayersRef.current.find((l) => l.id === dragLayerIdRef.current);
      dragModeRef.current = 'none';
      dragLayerIdRef.current = '';
      dragMovedRef.current = false;
      if (moved && movedLayer) {
        pushHistory(latestLayersRef.current, adjustments, `Mover ${movedLayer.name}`);
      }
      return;
    }

    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    dragModeRef.current = 'none';
    lastPointRef.current = null;
    if (paintSyncRafRef.current) { cancelAnimationFrame(paintSyncRafRef.current); paintSyncRafRef.current = 0; }
    if (activeTool === 'draw' && paintBufferRef.current) {
      const paintLayer = getActivePaintLayer();
      const dataUrl = paintBufferRef.current.toDataURL('image/png');
      const next = latestLayersRef.current.map((l) => (l.id === paintLayer.id ? { ...l, dataUrl } : l));
      latestLayersRef.current = next;
      setLayers(next);
    }

    if (activeTool === 'clean' && cleanMode === 'inpaint') {
      await applyInpaintRemoval();
      return;
    }

    pushHistory(latestLayersRef.current, adjustments, drawMode === 'eraser' ? 'Borracha' : 'Pincel');
  };

  const handleDuplicateSelectedLayer = () => {
    const target = layers.find((l) => l.id === activeLayerId);
    if (!target) return;
    const copy: EditorLayer = {
      ...target,
      id: `layer_dup_${Date.now()}`,
      name: `${target.name} (cópia)`,
      x: Math.min(canvasSize.width - 24, (target.x ?? canvasSize.width / 2) + 28),
      y: Math.min(canvasSize.height - 24, (target.y ?? canvasSize.height / 2) + 24),
    };
    const next = [...layers, copy];
    setLayers(next);
    setActiveLayerId(copy.id);
    pushHistory(next, adjustments, `Duplicar ${target.name}`);
  };

  const handleBringLayerToFront = () => {
    const target = layers.find((l) => l.id === activeLayerId);
    if (!target) return;
    const next = [...layers.filter((l) => l.id !== target.id), target];
    setLayers(next);
    pushHistory(next, adjustments, `Frente: ${target.name}`);
  };

  // camadas-imagem-multiplas-v154: varias imagens, reordenar, juntar, avancado
  const handleAddImageLayers = async (files: FileList | null) => {
    if (!files?.length) return;
    let imported;
    try { imported = await filesToImageLayers(files); }
    catch (err) { failStatus('Adicionar imagens falhou', err); return; }
    if (!imported.length) { setObjectStatus('Nenhuma imagem válida nesses ficheiros.'); return; }
    const stamp = Date.now();
    const added: EditorLayer[] = imported.map((im, i) => {
      const fit = Math.min((canvasSize.width * 0.78) / im.width, (canvasSize.height * 0.78) / im.height, 1);
      return {
        id: `layer_img_${stamp}_${i}`, name: `🖼️ ${im.name}`, type: 'image' as const,
        visible: true, opacity: 1, blendMode: 'source-over' as BlendMode, dataUrl: im.dataUrl,
        x: Math.round(canvasSize.width / 2 + i * 24), y: Math.round(canvasSize.height / 2 + i * 20),
        width: Math.round(im.width * fit), height: Math.round(im.height * fit), scale: 1, rotation: 0,
      };
    });
    const next = [...layers, ...added];
    setLayers(next); setActiveLayerId(added[added.length - 1].id);
    pushHistory(next, adjustments, `Adicionar ${added.length} imagem(ns)`);
    setObjectStatus(`${added.length} camada(s) de imagem adicionada(s). Arrasta na tela ou usa os controlos da camada.`);
  };
  const moveSelectedLayer = (dir: 1 | -1) => {
    const idx = layers.findIndex((l) => l.id === activeLayerId);
    const swap = idx + dir;
    if (idx < 0 || swap < 0 || swap >= layers.length) return;
    const next = [...layers]; [next[idx], next[swap]] = [next[swap], next[idx]];
    setLayers(next); pushHistory(next, adjustments, dir > 0 ? 'Camada para a frente' : 'Camada para trás');
  };
  const patchSelectedLayer = (patch: Partial<EditorLayer>, label: string) => {
    const next = layers.map((l) => (l.id === activeLayerId ? { ...l, ...patch } : l));
    setLayers(next); pushHistory(next, adjustments, label);
  };
  const handleMergeVisibleLayers = async () => {
    const visible = layers.filter((l) => l.visible);
    if (visible.length < 2) { setObjectStatus('Precisas de pelo menos 2 camadas visíveis para juntar.'); return; }
    let url: string;
    try { url = await renderCleanSnapshotDataUrl('png'); }
    catch (err) { failStatus('Juntar camadas falhou', err); return; }
    const merged: EditorLayer = {
      id: `layer_merged_${Date.now()}`, name: '🧩 Camadas juntas', type: 'image', visible: true,
      opacity: 1, blendMode: 'source-over', dataUrl: url,
      x: Math.round(canvasSize.width / 2), y: Math.round(canvasSize.height / 2),
      width: canvasSize.width, height: canvasSize.height, scale: 1, rotation: 0,
    };
    const next = [merged, ...layers.filter((l) => !l.visible)];
    setLayers(next); setActiveLayerId(merged.id);
    pushHistory(next, adjustments, 'Juntar camadas visíveis');
    setObjectStatus('Camadas visíveis juntas numa só. Desfazer volta atrás.');
  };

  const composeRasterLayersToCanvas = async (
    sourceLayers: EditorLayer[],
    opts?: { maxSide?: number; includeObjects?: boolean },
  ): Promise<HTMLCanvasElement | null> => {
    // mascara-sem-travar-v165: maxSide limita o trabalho no telemóvel;
    // includeObjects compõe também camadas de objeto (o que se vê).
    const rasterTargets = sourceLayers.filter((l) => l.visible && l.dataUrl && (l.type === 'image' || (opts?.includeObjects && l.type === 'object')));
    if (rasterTargets.length === 0) return null;

    const workScale = opts?.maxSide ? Math.min(1, opts.maxSide / Math.max(canvasSize.width, canvasSize.height)) : 1;
    const off = document.createElement('canvas');
    off.width = Math.max(8, Math.round(canvasSize.width * workScale));
    off.height = Math.max(8, Math.round(canvasSize.height * workScale));
    const octx = off.getContext('2d')!;
    octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = 'high';
    octx.scale(workScale, workScale);

    for (const layer of rasterTargets) {
      if (!layer.dataUrl) continue;
      try {
        const img = await loadImage(await layerSourceUrl(layer));
        octx.save();
        octx.globalAlpha = layer.opacity;
        octx.globalCompositeOperation = layer.blendMode;
        const sc = layer.scale ?? 1;
        const fit = Math.min(canvasSize.width / Math.max(1, img.naturalWidth), canvasSize.height / Math.max(1, img.naturalHeight));
        const lw = (layer.width ?? img.naturalWidth * fit) * sc;
        const lh = (layer.height ?? img.naturalHeight * fit) * sc;
        octx.translate(layer.x ?? canvasSize.width / 2, layer.y ?? canvasSize.height / 2);
        octx.rotate(((layer.rotation ?? 0) * Math.PI) / 180);
        if (layer.flipH) octx.scale(-1, 1);
        octx.drawImage(img, -lw / 2, -lh / 2, lw, lh);
        octx.restore();
      } catch {
        // Ignora
      }
    }
    return off;
  };

  const computeDetectedObjectsLayers = async (
    sourceLayers: EditorLayer[]
  ): Promise<{ nextLayers: EditorLayer[]; objectCount: number; summary: string }> => {
    const off = await composeRasterLayersToCanvas(sourceLayers);
    if (!off) {
      const existingObjs = sourceLayers.filter((l) => l.type === 'object');
      return {
        nextLayers: sourceLayers,
        objectCount: existingObjs.length,
        summary:
          existingObjs.length > 0
            ? `Esta imagem já tem ${existingObjs.length} objetos separados por camadas.`
            : 'Sem camada base detetável.',
      };
    }

    const res = detectObjectsFromCanvas(off, bgTolerance);
    if (res.layers.length === 0) {
      return { nextLayers: sourceLayers, objectCount: 0, summary: res.summary };
    }

    const nonImageLayers = sourceLayers.filter((l) => l.type !== 'image');
    const nextLayers = [...res.layers, ...nonImageLayers];
    return {
      nextLayers,
      objectCount: res.objectCount,
      summary: res.summary,
    };
  };

  const handleSemanticObjectLayer = async (ob: ObjectBox, keepOnly = false) => {
    const existing = layers.find((l) => l.type === 'object' && l.name === `Objeto: ${ob.labelPt || ob.label}`);
    if (existing && !keepOnly) {
      setActiveLayerId(existing.id);
      setObjectStatus(`Selecionado: ${ob.labelPt || ob.label} — arrasta, recolore ou usa “Só este objeto”.`);
      return;
    }
    if (existing && keepOnly) {
      const next = [{ ...existing, visible: true }, ...layers.filter((l) => l.type === 'paint')];
      setLayers(next); setActiveLayerId(existing.id);
      setObjectStatus(`Só ficou ${ob.labelPt || ob.label}; o resto/fundo foi apagado.`);
      pushHistory(next, adjustments, `Só ${ob.labelPt || ob.label}`);
      return;
    }
    setObjectStatus(`A separar ${ob.labelPt || ob.label}…`);
    await yieldToPaint();
    try {
    const off = await composeRasterLayersToCanvas(layers);
    if (!off) { setObjectStatus('Sem imagem base para separar este objeto.'); return; }
    const crop = document.createElement('canvas');
    crop.width = Math.max(24, Math.round(off.width * ob.box.w));
    crop.height = Math.max(24, Math.round(off.height * ob.box.h));
    const cctx = crop.getContext('2d')!;
    // Recorte real da caixa identificada (sem sticker nem máscara inventada);
    // sem-modelo-pesado-v146: para isolar usa fundo leve (visão+cor), objetos em camadas ou Marcar à volta.
    cctx.drawImage(off, off.width*ob.box.x, off.height*ob.box.y, off.width*ob.box.w, off.height*ob.box.h, 0, 0, crop.width, crop.height);
    const layer: EditorLayer = { id:`object_${Date.now()}`, name:`Objeto: ${ob.labelPt || ob.label}`, type:'object', visible:true, opacity:1, blendMode:'source-over', dataUrl:crop.toDataURL('image/png'), x:Math.round(canvasSize.width*(ob.box.x+ob.box.w/2)), y:Math.round(canvasSize.height*(ob.box.y+ob.box.h/2)), width:crop.width, height:crop.height, scale:1, rotation:0, hueRotate:0, brightness:0, contrast:0, saturation:0, blur:0, sourcePrompt:`${ob.label} partes:${(ob.parts||[]).join(',')} cores:${(ob.colors||[]).join(',')}` };
    const next = keepOnly ? [layer, ...layers.filter((l) => l.type === 'paint')] : [...layers, layer];
    setLayers(next); setActiveLayerId(layer.id); setActiveTool('objects');
    setObjectStatus(keepOnly ? `Só ficou ${ob.labelPt || ob.label}; o resto foi apagado.` : `Selecionado: ${ob.labelPt || ob.label} separado em camada. Arrasta ou usa Cor/Matiz só nele.`);
    pushHistory(next, adjustments, keepOnly ? `Só ${ob.labelPt || ob.label}` : `Separar ${ob.labelPt || ob.label}`);
    } catch (err) { failStatus('Separar objeto falhou', err); }
  };


  // objetos-visao-camadas-v143: a visão já sabe o que é cada coisa (título +
  // caixas). Separar tudo em camadas de uma vez: fundo com os objetos
  // tapados por cor vizinha + uma camada por objeto, para selecionar,
  // ocultar/remover ou ficar só com um — sem modelo pesado.
  const handleSeparateVisionObjects = async () => {
    const boxes = safeObjectBoxes.filter((ob) => ob.box.w > 0.03 && ob.box.h > 0.03).slice(0, 8);
    if (!boxes.length) { setObjectStatus('Ainda sem objetos identificados pela visão. Na galeria toca 📚 Aprender nesta imagem primeiro.'); return; }
    if (objectBusy || bgColorBusy) return;
    setObjectBusy(true);
    setObjectStatus(`A separar ${boxes.length} objeto(s) identificados em camadas…`);
    await yieldToPaint();
    try {
      const off = await composeRasterLayersToCanvas(layers);
      if (!off) { setObjectStatus('Sem imagem base para separar objetos.'); return; }
      const base = document.createElement('canvas'); base.width = off.width; base.height = off.height;
      const bctx = base.getContext('2d')!; bctx.drawImage(off, 0, 0);
      const objectLayersNext: EditorLayer[] = [];
      for (const ob of boxes) {
        const label = ob.labelPt || ob.label;
        const x = Math.max(0, Math.floor(off.width * ob.box.x)); const y = Math.max(0, Math.floor(off.height * ob.box.y));
        const w = Math.max(16, Math.min(off.width - x, Math.round(off.width * ob.box.w)));
        const h = Math.max(16, Math.min(off.height - y, Math.round(off.height * ob.box.h)));
        const crop = document.createElement('canvas'); crop.width = w; crop.height = h;
        crop.getContext('2d')!.drawImage(off, x, y, w, h, 0, 0, w, h);
        objectLayersNext.push({ id: `object_vision_${Date.now()}_${objectLayersNext.length}`, name: `Objeto: ${label}`, type: 'object', visible: true, opacity: 1, blendMode: 'source-over', dataUrl: crop.toDataURL('image/png'), x: Math.round(canvasSize.width * (ob.box.x + ob.box.w / 2)), y: Math.round(canvasSize.height * (ob.box.y + ob.box.h / 2)), width: Math.round(canvasSize.width * ob.box.w), height: Math.round(canvasSize.height * ob.box.h), scale: 1, rotation: 0, hueRotate: 0, brightness: 0, contrast: 0, saturation: 0, blur: 0, sourcePrompt: `${item.visionTitle || item.name || ''} · ${ob.label} partes:${(ob.parts || []).join(',')} cores:${(ob.colors || []).join(',')}` });
        // Tapa o objeto na camada de fundo esticando a faixa vizinha (leve).
        const stripX = x > 12 ? x - 12 : Math.min(off.width - 12, x + w);
        bctx.drawImage(off, stripX, y, 12, h, x, y, w, h);
        await yieldToPaint();
      }
      const bgLayer: EditorLayer = { id: `layer_fundo_visao_${Date.now()}`, name: 'Fundo (sem objetos)', type: 'image', visible: true, opacity: 1, blendMode: 'source-over', dataUrl: base.toDataURL('image/png'), x: Math.round(canvasSize.width / 2), y: Math.round(canvasSize.height / 2), width: canvasSize.width, height: canvasSize.height, scale: 1, rotation: 0 };
      const keep = layers.filter((l) => l.type === 'paint' || l.type === 'text');
      const next = [bgLayer, ...objectLayersNext, ...keep];
      setLayers(next); setActiveLayerId(objectLayersNext[0].id); setActiveTool('objects');
      setObjectStatus(`Separados em camadas: fundo + ${objectLayersNext.map((l) => l.name.replace('Objeto: ', '')).join(', ')}. Oculta um objeto para o remover, ou “Só este” para ficar só com ele.`);
      pushHistory(next, adjustments, `Separar ${boxes.length} objetos da visão`);
    } catch (err) { failStatus('Separar objetos da visão falhou', err); } finally { setObjectBusy(false); }
  };

  const handleToggleVisionObject = (ob: ObjectBox) => {
    const label = ob.labelPt || ob.label;
    const layer = layers.find((l) => l.type === 'object' && l.name === `Objeto: ${label}`);
    if (!layer) { void handleSemanticObjectLayer(ob); return; }
    const next = layers.map((l) => (l.id === layer.id ? { ...l, visible: !l.visible } : l));
    setLayers(next); setActiveLayerId(layer.id);
    setObjectStatus(layer.visible ? `${label} removido (camada oculta). Toca outra vez para voltar.` : `${label} visível outra vez.`);
    pushHistory(next, adjustments, layer.visible ? `Remover ${label}` : `Mostrar ${label}`);
  };

  const handleDetectObjects = async () => {
    if (objectBusy || bgColorBusy) return;
    setObjectBusy(true);
    setObjectStatus('A detetar contornos…');
    await yieldToPaint();
    try {
    const res = await computeDetectedObjectsLayers(layers);
    if (res.nextLayers === layers) {
      setObjectStatus(res.summary);
      return;
    }
    const firstObj = res.nextLayers.find((l) => l.type === 'object') || res.nextLayers[0];
    setLayers(res.nextLayers);
    if (firstObj) setActiveLayerId(firstObj.id);
    setObjectStatus(res.summary);
    setActiveTool('objects');
    pushHistory(res.nextLayers, adjustments, `Detetar ${res.objectCount} objetos`);
    } catch (err) { failStatus('Detetar contornos falhou', err); } finally { setObjectBusy(false); }
  };

  const computeDecomposedRealLayers = async (
    sourceLayers: EditorLayer[],
    mode: 'subject-bg' | 'color-regions'
  ): Promise<{ nextLayers: EditorLayer[]; count: number }> => {
    const off = await composeRasterLayersToCanvas(sourceLayers);
    if (!off) return { nextLayers: sourceLayers, count: 0 };

    const decomposed = decomposeCanvasIntoRealLayers(off, mode, bgTolerance);
    if (decomposed.length === 0) return { nextLayers: sourceLayers, count: 0 };

    const nonImageLayers = sourceLayers.filter((l) => l.type !== 'image');
    const nextLayers = [...decomposed, ...nonImageLayers];
    return { nextLayers, count: decomposed.length };
  };

  const handleDecomposeRealLayers = async (mode: 'subject-bg' | 'color-regions') => {
    if (objectBusy || bgColorBusy) return;
    setObjectBusy(true);
    setObjectStatus('A separar fundo/frente sem bloquear a página…');
    await yieldToPaint();
    try {
    const { nextLayers, count } = await computeDecomposedRealLayers(layers, mode);
    if (count === 0) { setObjectStatus('Não consegui separar fundo/frente com segurança — imagem original intacta. Usa “Remover fundo IA leve” ou a Máscara de objeto.'); return; }
    setLayers(nextLayers);
    setActiveLayerId(nextLayers[Math.max(0, count - 1)].id);
    pushHistory(
      nextLayers,
      adjustments,
      mode === 'subject-bg' ? 'Separar Fundo/Frente' : `Separar ${count} regiões`
    );
    setObjectStatus(mode === 'subject-bg' ? 'Fundo e frente separados em camadas. “Ocultar fundo” isola o sujeito; toca outra vez para mostrar.' : `${count} regiões separadas em camadas.`);
    } catch (err) { failStatus('Separar fundo/frente falhou', err); } finally { setObjectBusy(false); }
  };

  const handleToggleBackgroundLayer = async () => {
    // ocultar-fundo-seguro-v163: nunca deixar o ecrã todo transparente nem
    // bloquear a página; sem separação segura, original intacto.
    if (objectBusy || bgColorBusy) return;
    const bg = layers.find((l) => l.type === 'image' && /fundo/i.test(l.name));
    if (bg) {
      if (bg.visible && !layers.some((l) => l.id !== bg.id && l.visible && l.dataUrl)) {
        setObjectStatus('Não ocultei: não há sujeito visível por cima do fundo. A imagem fica como está — usa “Remover fundo IA leve” ou a Máscara.');
        return;
      }
      const next = layers.map((l) => (l.id === bg.id ? { ...l, visible: !l.visible } : l));
      setLayers(next);
      setObjectStatus(bg.visible ? 'Fundo oculto; sujeito isolado. Toca “Mostrar fundo” para voltar.' : 'Fundo visível outra vez.');
      pushHistory(next, adjustments, bg.visible ? 'Ocultar fundo' : 'Mostrar fundo');
      return;
    }
    setObjectBusy(true);
    setObjectStatus('A separar o fundo do sujeito…');
    await yieldToPaint();
    try {
      const { nextLayers, count } = await computeDecomposedRealLayers(layers, 'subject-bg');
      if (count === 0) {
        setObjectStatus('Não consegui separar o fundo com segurança nesta imagem — original intacto, nada foi apagado. Usa “Remover fundo IA leve” ou toca no objeto com a Máscara.');
        return;
      }
      const next = nextLayers.map((l) => (/fundo/i.test(l.name) ? { ...l, visible: false } : l));
      const subject = next.find((l) => /sujeito|frente/i.test(l.name) && l.visible) || next.find((l) => l.visible);
      if (!subject) { setObjectStatus('Separação recusada: ficaria tudo transparente. Original intacto.'); return; }
      setLayers(next);
      setActiveLayerId(subject.id);
      setObjectStatus('Fundo oculto; sujeito isolado na sua camada. Toca “Mostrar fundo” para voltar.');
      pushHistory(next, adjustments, 'Separar e ocultar fundo');
    } catch (err) { failStatus('Ocultar fundo falhou', err); } finally { setObjectBusy(false); }
  };


  const applyNaturalAdjustment = (text: string) => {
    const ask = text.trim();
    if (!ask) { setNaturalStatus('Escreve ex.: “mais luz e contraste”, “pinta o carro de vermelho” ou toca numa sugestão.'); return; }
    // editor-recolorir-camada-v160: "pinta o carro de vermelho" pinta só a
    // camada selecionada (objeto recortado/camada de imagem), com luz/sombra.
    const recolor = parseRecolorPrompt(ask);
    if (recolor) {
      const target = layers.find((l) => l.id === activeLayerId && l.dataUrl && l.type !== 'paint')
        || layers.find((l) => l.type === 'object' && l.dataUrl);
      if (!target) { setNaturalStatus('Seleciona primeiro a camada do objeto (Objetos → selecionar, ou Camadas) e depois pede a cor.'); return; }
      const next = layers.map((l) => (l.id === target.id ? { ...l, tintColor: recolor.hex, tintStrength: l.tintStrength ?? 0.85 } : l));
      setLayers(next); setActiveLayerId(target.id);
      pushHistory(next, adjustments, `Pintar ${target.name} de ${recolor.label}`);
      setNaturalStatus(`🎨 “${target.name}” pintado de ${recolor.label} — só esta camada, com luz e sombra. Ajusta a intensidade em Camadas.`);
      return;
    }
    const lowAsk = ask.toLowerCase();
    const filterWords: [RegExp, ImageAdjustments['effect'], string][] = [
      [/noite|neon/, 'neon', 'Noite neon'], [/por do sol|pôr do sol|dourad/, 'warm', 'Pôr do sol dourado'],
      [/frio|azulad|gelad/, 'cool', 'Frio azul'], [/dramatic|dramátic|cinema/, 'dramatic', 'Cinema dramático'],
      [/pastel|suave/, 'pastel', 'Pastel suave'], [/desbotad|fade|apagad/, 'fade', 'Desbotado'],
      [/noir|preto.*contraste/, 'noir', 'Noir'], [/viv|vibrante/, 'vivid', 'Cores vivas'],
    ];
    const fw = filterWords.find(([re]) => re.test(lowAsk));
    if (fw && !/mais|menos/.test(lowAsk)) {
      const next = { ...adjustments, effect: fw[1] };
      setAdjustments(next); pushHistory(layers, next, `Filtro: ${fw[2]}`);
      setNaturalStatus(`Feito: filtro ${fw[2]}. Proporção preservada.`);
      return;
    }
    const plan = parseNaturalEdit(ask);
    if (!plan.actions.length) {
      setNaturalStatus(plan.unsupported[0] || 'Não percebi um ajuste de luz/contraste/cor. Ex.: “mais luz”, “mais contraste”, “cores vivas”, “melhorar”.');
      return;
    }
    const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(v)));
    const next: ImageAdjustments = {
      ...adjustments,
      brightness: clamp(adjustments.brightness + (plan.brightness - 1) * 100, -70, 70),
      contrast: clamp(adjustments.contrast + (plan.contrast - 1) * 100, -70, 70),
      saturation: clamp(adjustments.saturation + (plan.saturation - 1) * 100, -100, 100),
      effect: plan.grayscale ? 'grayscale' : plan.sepia >= 0.5 ? 'sepia' : plan.vignette ? 'vignette' : plan.blur ? 'blur' : adjustments.effect,
      rotation: adjustments.rotation + plan.rotate,
      flipH: plan.flipH ? !adjustments.flipH : adjustments.flipH,
    };
    setAdjustments(next);
    pushHistory(layers, next, `Ajuste natural: ${plan.actions.join(', ')}`);
    setNaturalStatus(`Feito: ${plan.actions.join(', ')}.${plan.unsupported.length ? ' ' + plan.unsupported.join('; ') : ''} Proporção preservada.`);
  };


  const handleDetectBorderColor = async () => { // editor-ecra-preto-v145
    if (bgColorBusy) return;
    setBgColorBusy(true);
    await yieldToPaint();
    try {
      const off = await composeRasterLayersToCanvas(layers);
      if (!off) { setObjectStatus('Sem imagem para detetar a cor do fundo.'); return; }
      const sample = document.createElement('canvas');
      const scale = Math.min(1, 320 / Math.max(off.width, off.height));
      sample.width = Math.max(8, Math.round(off.width * scale));
      sample.height = Math.max(8, Math.round(off.height * scale));
      const sctx = sample.getContext('2d')!;
      sctx.drawImage(off, 0, 0, sample.width, sample.height);
      const found = detectBorderColor(sctx.getImageData(0, 0, sample.width, sample.height).data, sample.width, sample.height);
      setDetectedBg(found); setPickedBgColor(found.hex); setPickedBgPoint(undefined);
      setObjectStatus(`Cor do fundo detetada nas bordas: ${colorNamePt(found.hex)} ${found.hex} (${Math.round(found.share * 100)}% das bordas). Toca “Remover esta cor”.`);
    } catch { setDetectedBg(null); } finally { setBgColorBusy(false); }
  };

  // fundo-leve-v143: rota principal leve — visão (título/caixa do sujeito) +
  // cor das bordas. Não descarrega modelo nenhum, não encrava o telemóvel.
  const handleRemoveBackgroundLight = async () => {
    if (bgColorBusy || objectBusy) return;
    const color = detectedBg?.hex || pickedBgColor;
    setObjectStatus(identifiedSubject
      ? `A remover o fundo à volta de ${subjectLabel} (identificado pela visão) com a cor das bordas…`
      : 'A remover o fundo pela cor das bordas (rota leve, sem descarregar IA)…');
    await removeBackgroundFromLayer(undefined, color);
  };

  // fundo-u2netp-v148: IA leve real (U²-Netp 4,6 MB, Apache-2.0) em Worker.
  // Identifica o sujeito/objeto principal mesmo com fundo fotográfico
  // (carro, gato na neve, etc.), sem chave/upload e sem bloquear a página.
  const applyCutoutDataUrl = (nextDataUrl: string, method: 'u2netp' | 'poof', coverage: number) => {
    const target = getTargetImageLayerIn(layers);
    if (!target) return false;
    const nextLayers = layers.map((l) => l.id === target.id
      ? { ...l, dataUrl: nextDataUrl, x: Math.round(canvasSize.width / 2), y: Math.round(canvasSize.height / 2), width: canvasSize.width, height: canvasSize.height }
      : l);
    setLayers(nextLayers);
    setShowObjectOutline(false);
    pushHistory(nextLayers, adjustments, method === 'poof' ? `Remover fundo Poof (${subjectLabel})` : `Remover fundo IA leve U²-Netp (${subjectLabel})`);
    setPendingBgFeedback({ method, coverage });
    return true;
  };

  const handleRemoveBackgroundU2Netp = async () => {
    if (bgColorBusy || objectBusy) return;
    const target = getTargetImageLayerIn(layers);
    if (!target?.dataUrl) { setObjectStatus('Sem imagem base para remover o fundo.'); return; }
    setBgColorBusy(true);
    setObjectStatus(`A identificar ${subjectLabel} com IA leve U²-Netp (4,6 MB, no telemóvel, sem upload)…`);
    await yieldToPaint();
    try {
      const img = await loadImage(target.dataUrl);
      const small = document.createElement('canvas');
      small.width = U2NETP_SIZE; small.height = U2NETP_SIZE;
      const sctx = small.getContext('2d')!;
      sctx.imageSmoothingEnabled = true; sctx.imageSmoothingQuality = 'high';
      sctx.drawImage(img, 0, 0, U2NETP_SIZE, U2NETP_SIZE);
      const rgba = sctx.getImageData(0, 0, U2NETP_SIZE, U2NETP_SIZE).data;
      const mask = await runU2NetpMask(rgba, (stage) => {
        if (stage === 'modelo') setObjectStatus('A descarregar o modelo leve U²-Netp (4,6 MB, só na 1ª vez)…');
        else if (stage === 'inferencia') setObjectStatus(`A recortar ${subjectLabel} no telemóvel…`);
      });
      const coverage = maskCoverage(mask);
      if (coverage < 0.02 || coverage > 0.95) throw new Error('a IA leve não encontrou um sujeito claro');
      const workScale = Math.min(1, 1536 / Math.max(canvasSize.width, canvasSize.height));
      const off = document.createElement('canvas');
      off.width = Math.max(8, Math.round(canvasSize.width * workScale));
      off.height = Math.max(8, Math.round(canvasSize.height * workScale));
      const octx = off.getContext('2d')!;
      octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = 'high';
      octx.drawImage(img, 0, 0, off.width, off.height);
      const maskCanvas = document.createElement('canvas');
      maskCanvas.width = U2NETP_SIZE; maskCanvas.height = U2NETP_SIZE;
      const mctx = maskCanvas.getContext('2d')!;
      const maskData = mctx.createImageData(U2NETP_SIZE, U2NETP_SIZE);
      for (let i = 0; i < mask.length; i++) {
        const a = Math.round(maskAlpha(mask[i]) * 255);
        maskData.data[i * 4] = 255; maskData.data[i * 4 + 1] = 255; maskData.data[i * 4 + 2] = 255; maskData.data[i * 4 + 3] = a;
      }
      mctx.putImageData(maskData, 0, 0);
      const scaledMask = document.createElement('canvas');
      scaledMask.width = off.width; scaledMask.height = off.height;
      const smctx = scaledMask.getContext('2d')!;
      smctx.imageSmoothingEnabled = true; smctx.imageSmoothingQuality = 'high';
      smctx.drawImage(maskCanvas, 0, 0, off.width, off.height);
      const imageData = octx.getImageData(0, 0, off.width, off.height);
      const alpha = smctx.getImageData(0, 0, off.width, off.height).data;
      for (let i = 0; i < imageData.data.length; i += 4) {
        imageData.data[i + 3] = Math.round(imageData.data[i + 3] * (alpha[i + 3] / 255));
      }
      octx.putImageData(imageData, 0, 0);
      if (!applyCutoutDataUrl(off.toDataURL('image/png'), 'u2netp', 1 - coverage)) throw new Error('sem camada alvo');
      setObjectStatus(`Fundo removido com IA leve U²-Netp: ${subjectLabel} mantido (${Math.round(coverage * 100)}% da imagem). Sem chave, sem upload. Se sobrar/cortar, diz 👍/👎 para aprender.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setObjectStatus(`IA leve não conseguiu (${message}). A tentar a rota por cor das bordas…`);
      setBgColorBusy(false);
      await removeBackgroundFromLayer(undefined, detectedBg?.hex || pickedBgColor);
      return;
    } finally { setBgColorBusy(false); }
  };

  // fundo-poof-v148: qualidade profissional opcional (100 grátis/mês).
  const handleRemoveBackgroundPoof = async () => {
    if (bgColorBusy || objectBusy) return;
    const key = loadSettings().poofKey?.trim();
    if (!key) {
      setObjectStatus('Poof é opcional: cria a chave grátis (100/mês, sem cartão) e cola em Definições ⚙️ → Remover fundo profissional. Sem chave usa a IA leve U²-Netp.');
      return;
    }
    const composed = await composeRasterLayersToCanvas(layers);
    if (!composed) { setObjectStatus('Sem imagem para enviar ao Poof.'); return; }
    setBgColorBusy(true);
    setObjectStatus('A remover o fundo no Poof (qualidade profissional, 1 crédito grátis)…');
    await yieldToPaint();
    try {
      const blob = await new Promise<Blob>((resolve, reject) => composed.toBlob((b) => b ? resolve(b) : reject(new Error('não consegui preparar a imagem')), 'image/png'));
      const out = await removeBackgroundWithPoof(blob, key);
      const url = URL.createObjectURL(out);
      try {
        const img = await loadImage(url);
        const off = document.createElement('canvas');
        off.width = canvasSize.width; off.height = canvasSize.height;
        const octx = off.getContext('2d')!;
        octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = 'high';
        const scale = Math.min(off.width / img.naturalWidth, off.height / img.naturalHeight);
        const w = img.naturalWidth * scale; const h = img.naturalHeight * scale;
        octx.drawImage(img, (off.width - w) / 2, (off.height - h) / 2, w, h);
        if (!applyCutoutDataUrl(off.toDataURL('image/png'), 'poof', 0)) throw new Error('sem camada alvo');
        setObjectStatus(`Fundo removido no Poof: ${subjectLabel} mantido com qualidade profissional.`);
      } finally { URL.revokeObjectURL(url); }
    } catch (error) {
      setObjectStatus(`Poof falhou (${error instanceof Error ? error.message : String(error)}). Usa a IA leve U²-Netp ou a rota por cor.`);
    } finally { setBgColorBusy(false); }
  };

  const saveBgRemovalFeedback = (vote: 'ok' | 'nok', note?: string) => {
    if (!pendingBgFeedback) return;
    const record = { vote, method: pendingBgFeedback.method, subject: subjectLabel, color: pendingBgFeedback.color, tolerance: pendingBgFeedback.tolerance, coverage: pendingBgFeedback.coverage, note, at: Date.now() };
    setBgFeedbackSaved(record); setFeedback(vote); setPendingBgFeedback(null);
    onSave({ ...item, pinned, feedback: vote, feedbackNote: `Remoção de fundo ${vote === 'ok' ? 'boa' : 'má'} (${record.method})${note ? `: ${note}` : ''}`, bgRemovalFeedback: record });
    setObjectStatus(vote === 'ok'
      ? '👍 Guardado como lição: repetir este método/tolerância em imagens parecidas.'
      : `👎 Guardado como lição: ${note?.includes('sobrou') ? 'da próxima subo a tolerância' : note?.includes('cortou') ? 'da próxima baixo a tolerância e protejo mais o sujeito' : 'melhorar bordas da próxima'}.`);
  };

  const handleKeepOnlySelectedObject = () => {
    const selected = layers.find((l) => l.id === activeLayerId && (l.type === 'object' || /sujeito|frente/i.test(l.name)));
    if (!selected) {
      setObjectStatus('Seleciona primeiro um objeto detetado/separado, ou marca à volta dele.');
      return;
    }
    const keepPaint = layers.filter((l) => l.type === 'paint');
    const next = [{ ...selected, visible: true }, ...keepPaint];
    setLayers(next);
    setActiveLayerId(selected.id);
    setObjectStatus(`Só ficou ${selected.name}; o resto/fundo foi apagado das camadas.`);
    pushHistory(next, adjustments, 'Só objeto (apagar resto)');
  };

  const handleCreateLassoObject = async (keepOnly: boolean) => {
    if (lassoPoints.length < 3) {
      setObjectStatus('Marca primeiro uma volta fechada à volta do objeto.');
      return;
    }
    setObjectStatus('A recortar a seleção manual…');
    await yieldToPaint();
    try {
    const off = await composeRasterLayersToCanvas(layers);
    if (!off) {
      setObjectStatus('Sem imagem base para recortar a seleção.');
      return;
    }
    const minX = Math.max(0, Math.floor(Math.min(...lassoPoints.map((pt) => pt.x))));
    const maxX = Math.min(canvasSize.width - 1, Math.ceil(Math.max(...lassoPoints.map((pt) => pt.x))));
    const minY = Math.max(0, Math.floor(Math.min(...lassoPoints.map((pt) => pt.y))));
    const maxY = Math.min(canvasSize.height - 1, Math.ceil(Math.max(...lassoPoints.map((pt) => pt.y))));
    const width = Math.max(8, maxX - minX + 1);
    const height = Math.max(8, maxY - minY + 1);
    const crop = document.createElement('canvas');
    crop.width = width;
    crop.height = height;
    const cctx = crop.getContext('2d')!;
    cctx.save();
    cctx.beginPath();
    cctx.moveTo(lassoPoints[0].x - minX, lassoPoints[0].y - minY);
    for (const pt of lassoPoints.slice(1)) cctx.lineTo(pt.x - minX, pt.y - minY);
    cctx.closePath();
    cctx.clip();
    cctx.drawImage(off, minX, minY, width, height, 0, 0, width, height);
    cctx.restore();
    const known = safeObjectBoxes.find((ob) => {
      const cx = (ob.box.x + ob.box.w / 2) * canvasSize.width;
      const cy = (ob.box.y + ob.box.h / 2) * canvasSize.height;
      return cx >= minX && cx <= maxX && cy >= minY && cy <= maxY;
    });
    const label = known?.labelPt || known?.label || 'objeto marcado';
    const layer: EditorLayer = {
      id: `object_lasso_${Date.now()}`,
      name: `Objeto: ${label}`,
      type: 'object',
      visible: true,
      opacity: 1,
      blendMode: 'source-over',
      dataUrl: crop.toDataURL('image/png'),
      x: minX + width / 2,
      y: minY + height / 2,
      width,
      height,
      scale: 1,
      rotation: 0,
      hueRotate: 0,
      brightness: 0,
      contrast: 0,
      saturation: 0,
      blur: 0,
    };
    const next = keepOnly
      ? [layer, ...layers.filter((l) => l.type === 'paint')]
      : [...layers, layer];
    setLayers(next);
    setActiveLayerId(layer.id);
    setLassoPoints([]);
    setLassoMode(false);
    setShowObjectOutline(true);
    setObjectStatus(keepOnly ? `Só ficou ${label}; o resto foi apagado.` : `${label} criado como camada separada com o contorno que marcaste.`);
    pushHistory(next, adjustments, keepOnly ? 'Só objeto marcado' : 'Objeto marcado à volta');
    } catch (err) { failStatus('Recortar seleção manual falhou', err); }
  };

  const handleApplyCrop = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvasSize.width; canvas.height = canvasSize.height;
    await renderSceneToCanvas(canvas, false);
    const w = canvas.width;
    const h = canvas.height;
    const target = cropAspect === '1:1' ? 1 : cropAspect === '4:3' ? 4 / 3 : 16 / 9;
    let cw = w;
    let ch = Math.round(cw / target);
    if (ch > h) { ch = h; cw = Math.round(ch * target); }
    const sx = Math.round((w - cw) / 2);
    const sy = Math.round((h - ch) / 2);

    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    const octx = out.getContext('2d')!;
    octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = 'high';
    octx.drawImage(canvas, sx, sy, cw, ch, 0, 0, cw, ch);

    const croppedLayer: EditorLayer = {
      id: `layer_crop_${Date.now()}`,
      name: `Recorte ${cropAspect}`,
      type: 'image',
      visible: true,
      opacity: 1,
      blendMode: 'source-over',
      dataUrl: out.toDataURL('image/png'),
      x: Math.round(cw / 2), y: Math.round(ch / 2), width: cw, height: ch, scale: 1, rotation: 0,
    };
    const nextLayers = [
      croppedLayer,
      {
        id: `layer_paint_${Date.now() + 1}`,
        name: 'Camada de pincel',
        type: 'paint' as const,
        visible: true,
        opacity: 1,
        blendMode: 'source-over' as BlendMode,
      },
    ];
    const nextSize = { width: cw, height: ch };
    setCanvasSize(nextSize);
    setLayers(nextLayers);
    setAdjustments({ ...DEFAULT_ADJUSTMENTS });
    pushHistory(nextLayers, DEFAULT_ADJUSTMENTS, `Recorte ${cropAspect}`, nextSize);
  };

  const handleAddTextLayer = () => {
    const clean = newTextValue.trim();
    if (!clean) return;
    const newLayer: EditorLayer = {
      id: `layer_text_${Date.now()}`,
      name: `Texto: ${clean.slice(0, 12)}`,
      type: 'text',
      visible: true,
      opacity: 1,
      blendMode: 'source-over',
      text: clean,
      x: Math.round(canvasSize.width / 2),
      y: Math.round(canvasSize.height * 0.18),
      fontSize: 32,
      color: newTextColor,
    };
    const nextLayers = [...layers, newLayer];
    setLayers(nextLayers);
    setActiveLayerId(newLayer.id);
    pushHistory(nextLayers, adjustments, 'Adicionar texto');
  };

  const renderCleanSnapshotDataUrl = async (format: 'png' | 'jpg' = 'png'): Promise<string> => {
    const cleanCanvas = document.createElement('canvas');
    cleanCanvas.width = canvasSize.width;
    cleanCanvas.height = canvasSize.height;
    await renderSceneToCanvas(cleanCanvas, false);
    // editor-jpg-final-v152: JPG final exatamente da cena editada (fundo branco só onde há transparência, limitação do JPG).
    if (format === 'jpg') {
      const flat = document.createElement('canvas'); flat.width = cleanCanvas.width; flat.height = cleanCanvas.height;
      const fctx = flat.getContext('2d'); if (fctx) { fctx.fillStyle = '#ffffff'; fctx.fillRect(0, 0, flat.width, flat.height); fctx.drawImage(cleanCanvas, 0, 0); }
      return flat.toDataURL('image/jpeg', 0.92);
    }
    return cleanCanvas.toDataURL('image/png');
  };

  const handleExportImage = async (format: 'png' | 'jpg') => {
    let url: string;
    try { url = await renderCleanSnapshotDataUrl(format); }
    catch (err) { failStatus('Descarregar imagem falhou', err); return; }
    const a = document.createElement('a');
    a.href = url;
    a.download = `space-memory-final-${item.id}.${format}`;
    a.click();
  };

  const handleSaveAndClose = async () => {
    let finalUrl: string;
    try { finalUrl = await renderCleanSnapshotDataUrl(); }
    catch (err) { failStatus('Guardar falhou', err); return; }
    onSave({
      ...item,
      pinned,
      feedback,
      bgRemovalFeedback: bgFeedbackSaved,
      imageUrl: finalUrl,
      width: canvasSize.width,
      height: canvasSize.height,
      editorWidth: canvasSize.width,
      editorHeight: canvasSize.height,
      layers,
      adjustments,
    });
    onClose();
  };


  detectBorderRef.current = handleDetectBorderColor; // editor-ecra-preto-v145
  const selectedLayer = layers.find((l) => l.id === activeLayerId);
  const objectLayers = layers.filter((l) => l.type === 'object');

  return (
    <div className="editor-shell fixed inset-0 z-50 bg-[#050706] flex flex-col pt-safe pb-safe overflow-hidden" data-editor-responsive="v141">
      {/* Cabeçalho do Editor */}
      <header className="editor-header px-2 py-1.5 border-b border-white/10 bg-[#0a0f0d] flex flex-wrap items-center justify-between gap-1 shrink-0 min-w-0"><p className="hidden xl:block text-sm font-bold text-zinc-100 mr-1">Editor</p>
        <div className="flex flex-wrap items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar editor" className="min-h-[44px] px-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-zinc-100 text-xs font-semibold flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            Fechar
          </button>

          <button
            type="button"
            onClick={() => canUndo && jumpToHistory(historyIndex - 1)}
            disabled={!canUndo}
            aria-label="Desfazer"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/6 disabled:opacity-30 text-zinc-200 flex items-center justify-center"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => canRedo && jumpToHistory(historyIndex + 1)}
            disabled={!canRedo}
            aria-label="Refazer"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/6 disabled:opacity-30 text-zinc-200 flex items-center justify-center"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setTimelineOpen((v) => !v)}
            aria-label="Linha do tempo"
            className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center ${
              timelineOpen ? 'bg-sky-500/20 text-sky-300' : 'bg-white/6 text-zinc-300'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1 min-w-0">
          <button type="button" onClick={() => setHeaderMore((v) => !v)} aria-expanded={headerMore} aria-label="Fixar, avaliar OK ou não OK" className={`min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1 text-[11px] font-black ${headerMore ? 'bg-amber-300 text-zinc-950' : pinned || feedback ? 'bg-amber-300/20 text-amber-200 border border-amber-300/40' : 'bg-white/6 text-zinc-200'}`}>{pinned ? '★' : '☆'} Fixar/OK</button>
          {headerMore && (<>
          <button
            type="button"
            aria-pressed={pinned}
            onClick={() => { const next = !pinned; setPinned(next); setMetaStatus(next ? '★ Fixado: fica guardado ao tocar Guardar.' : 'Fixar desligado.'); onSave({ ...item, pinned: next, feedback }); }}
            title={pinned ? 'Estética fixada' : 'Fixar estética'}
            className={`min-h-[44px] px-2.5 rounded-xl text-[11px] font-bold border flex items-center gap-1 ${
              pinned
                ? 'bg-amber-400 text-zinc-950 border-amber-300'
                : 'bg-white/6 text-zinc-300 border-white/10'
            }`}
          >
            {pinned ? '★ Fixado' : '☆ Fixar'}
          </button>
          <button
            type="button"
            aria-pressed={feedback === 'ok'}
            onClick={() => { const next = feedback === 'ok' ? undefined : 'ok'; setFeedback(next); setMetaStatus(next ? '✓ Marcado OK.' : 'Avaliação OK removida.'); onSave({ ...item, pinned, feedback: next }); }}
            title="Avaliar edição como OK"
            className={`min-h-[44px] px-2.5 rounded-xl text-[11px] font-semibold ${
              feedback === 'ok' ? 'bg-emerald-500 text-zinc-950' : 'bg-white/6 text-zinc-300'
            }`}
          >
            ✓ OK
          </button>
          <button
            type="button"
            aria-pressed={feedback === 'nok'}
            aria-label="Avaliar edição como não OK"
            onClick={() => { const next = feedback === 'nok' ? undefined : 'nok'; setFeedback(next); setMetaStatus(next ? '✗ Marcado não OK: a IA aprende com isto.' : 'Avaliação removida.'); onSave({ ...item, pinned, feedback: next }); }}
            title="Avaliar edição como Não OK"
            className={`min-h-[44px] px-2.5 rounded-xl text-[11px] font-semibold ${
              feedback === 'nok' ? 'bg-red-500 text-white' : 'bg-white/6 text-zinc-300'
            }`}
          >
            ✗
          </button>
          </>)}
          <button
            type="button"
            onClick={() => void handleExportImage('png')}
            aria-label="Descarregar imagem final PNG"
            className="min-h-[44px] px-2.5 rounded-xl bg-sky-500/20 text-sky-300 text-[11px] font-semibold flex items-center gap-1"
          >
            <Download className="w-3 h-3" />
            PNG
          </button>
          <button
            type="button"
            onClick={() => void handleExportImage('jpg')}
            aria-label="Descarregar imagem final JPG"
            className="min-h-[44px] px-2.5 rounded-xl bg-sky-500/20 text-sky-300 text-[11px] font-semibold flex items-center gap-1"
          >
            <Download className="w-3 h-3" />
            JPG
          </button>
          <button
            type="button"
            onClick={() => void handleSaveAndClose()}
            className="min-h-[44px] px-3.5 rounded-xl bg-emerald-500 text-zinc-950 text-[11px] font-bold flex items-center gap-1"
          >
            <Check className="w-3.5 h-3.5" />
            Guardar
          </button>
        </div>
      </header>

      {headerMore && metaStatus && <p role="status" className="editor-status shrink-0 px-3 py-1.5 bg-amber-300/10 border-b border-amber-300/20 text-[11px] font-semibold text-amber-100">{metaStatus}</p>}
      {/* Linha do tempo visual da imagem */}
      {timelineOpen && (
        <div className="editor-timeline px-2 py-1 border-b border-white/8 bg-[#070b09] flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0 min-w-0">
          <span className="text-[11px] font-mono text-zinc-500 whitespace-nowrap mr-1">
            Histórico:
          </span>
          {history.map((snap, idx) => {
            const current = idx === historyIndex;
            return (
              <button
                key={`${snap.timestamp}_${idx}`}
                type="button"
                onClick={() => jumpToHistory(idx)}
                className={`min-h-[30px] px-2.5 rounded-lg text-[11px] whitespace-nowrap shrink-0 border transition-colors ${
                  current
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-semibold'
                    : 'bg-white/4 border-white/8 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {idx + 1}. {snap.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Canvas central responsivo com seleção e arrasto direto em tempo real */}
      {/* editor-espacoso-v140: zoom em barra própria, nunca por cima da imagem */}
      <div className="editor-zoom shrink-0 px-2 py-1 bg-[#040605] flex items-center gap-1 min-w-0" aria-label="Zoom e mover imagem">
        <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-zinc-400">{panMode ? 'Arrasta para mover · pinça para zoom' : selectedLayer?.type === 'object' ? selectedLayer.name : 'Imagem'}</span>
        <button type="button" onClick={() => applyZoom(zoom - 0.25)} disabled={zoom <= 1} aria-label="Diminuir zoom" className="min-h-[40px] min-w-[40px] rounded-xl bg-white/8 text-zinc-100 disabled:opacity-35 flex items-center justify-center"><ZoomOut className="w-4 h-4" /></button>
        <button type="button" onClick={resetZoom} aria-label="Repor zoom" className="min-h-[40px] min-w-[50px] px-1 rounded-xl bg-white/8 text-[11px] font-bold text-zinc-100">{Math.round(zoom * 100)}%</button>
        <button type="button" onClick={() => applyZoom(zoom + 0.25)} disabled={zoom >= 4} aria-label="Aumentar zoom" className="min-h-[40px] min-w-[40px] rounded-xl bg-white/8 text-zinc-100 disabled:opacity-35 flex items-center justify-center"><ZoomIn className="w-4 h-4" /></button>
        <button type="button" onClick={() => { if (zoom <= 1) applyZoom(2); setPanMode((v) => !v); }} aria-pressed={panMode} aria-label="Mover imagem ampliada" className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center ${panMode ? 'bg-emerald-500 text-zinc-950' : 'bg-white/8 text-zinc-100'}`}><Hand className="w-4 h-4" /></button>
      </div>
      <div className="editor-stage flex-1 min-h-0 min-w-0 flex flex-col px-2 pb-1 bg-[#040605] overflow-hidden relative">
        <div className="editor-canvas-wrap flex-1 min-h-0 min-w-0 w-full grid place-items-center overflow-hidden">
        <canvas
          ref={canvasRef}
          width={canvasSize.width}
          height={canvasSize.height}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={(e) => { e.preventDefault(); applyZoom(zoom + (e.deltaY < 0 ? 0.2 : -0.2)); }}
          onDoubleClick={() => (zoom > 1 ? resetZoom() : applyZoom(2.5))}
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: 'center center', aspectRatio: `${canvasSize.width} / ${canvasSize.height}`, ['--canvas-ratio' as string]: canvasSize.width / Math.max(1, canvasSize.height), height: 'auto', flex: 'none' } as React.CSSProperties}
          className={`editor-canvas max-h-full max-w-full h-auto rounded-2xl border border-white/12 shadow-2xl touch-none ${
            panMode ? 'cursor-grab active:cursor-grabbing' : activeTool === 'draw' || lassoMode || (activeTool === 'clean' && cleanMode !== 'bg-auto')
              ? 'cursor-crosshair'
              : 'cursor-grab active:cursor-grabbing'
          }`}
        />
        </div>
        {selectedLayer &&
          (selectedLayer.type === 'object' || selectedLayer.type === 'text') &&
          activeTool !== 'draw' &&
          activeTool !== 'clean' && (
            <div className="editor-selected-chip relative z-10 mt-1 mx-auto px-2.5 py-0.5 rounded-full bg-black/75 border border-emerald-500/35 flex items-center gap-2 text-[11px] text-zinc-200 max-w-full shrink-0">
              <Move className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate max-w-[170px] font-medium">{selectedLayer.name}</span>
              <button
                type="button"
                onClick={() => {
                  setActiveTool('objects');
                  setSheetCollapsed(false);
                }}
                className="text-emerald-300 font-semibold whitespace-nowrap hover:underline"
              >
                Editar só objeto
              </button>
            </div>
          )}
      </div>

      {objectStatus && (sheetCollapsed || activeTool !== 'objects') && (
        <p role="status" className="editor-status shrink-0 px-3 py-1.5 bg-sky-500/12 border-t border-sky-400/25 text-[11px] font-semibold text-sky-100">{objectStatus}</p>
      )}
      {/* Folha de ferramentas reais do editor */}
      <div className="editor-sheet rounded-t-3xl border-t border-white/15 bg-[#0a0f0d]/95 backdrop-blur-md shadow-[0_-14px_36px_rgba(0,0,0,0.72)] px-3 pt-1.5 pb-2 shrink-0 w-full max-w-3xl mx-auto min-w-0">
        <div className="flex items-center gap-2 pb-1">
          <button type="button" onClick={() => { setShowIdeas((v) => !v); setSheetCollapsed(false); }} aria-expanded={showIdeas} className={`min-h-[40px] px-3 rounded-full text-[11px] font-black flex items-center gap-1.5 ${showIdeas ? 'bg-amber-300 text-zinc-950' : 'bg-amber-300/15 border border-amber-300/35 text-amber-200'}`}><Lightbulb className="w-3.5 h-3.5" /> Ideias</button>
          <button type="button" onClick={() => setSheetCollapsed((v) => !v)} aria-label={sheetCollapsed ? 'Expandir folha do editor' : 'Recolher folha do editor para ver a imagem maior'} className="flex-1 min-h-[40px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-zinc-400"><span className="w-10 h-1.5 rounded-full bg-white/20" />{sheetCollapsed ? 'Mostrar ferramentas' : 'Recolher'}</button>
          <span className="w-[76px] text-right text-[10px] font-semibold text-zinc-500">{canvasSize.width}×{canvasSize.height}</span>
        </div>

        {!sheetCollapsed && (
          <div className="editor-sheet-scroll max-h-[31dvh] md:max-h-[280px] overflow-y-auto overscroll-contain pr-0.5 min-h-0">
        {showIdeas && (
          <div className="max-w-lg mx-auto space-y-2" aria-label="Sugestões de edição">
            <p className="text-[11px] text-zinc-400">Ideias para esta imagem — toca para aplicar ou abrir a ferramenta. Nada muda sem tocares.</p>
            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-1.5">
              <button type="button" disabled={bgColorBusy} onClick={() => { setShowIdeas(false); setActiveTool('objects'); void handleRemoveBackgroundU2Netp(); }} className="min-h-[48px] px-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-black disabled:opacity-50">✂️ Remover fundo</button>
              <button type="button" onClick={() => { setShowIdeas(false); setActiveTool('adjust'); setNaturalText('melhorar automaticamente com mais luz e contraste'); applyNaturalAdjustment('melhorar automaticamente com mais luz e contraste'); }} className="min-h-[48px] px-2 rounded-xl bg-white/8 border border-white/12 text-zinc-100 text-xs font-bold">✨ Melhorar luz/cor</button>
              {safeObjectBoxes.slice(0, 2).map((ob) => { const label = ob.labelPt || ob.label; return (
                <button key={label} type="button" onClick={() => { setShowIdeas(false); setActiveTool('objects'); void handleSemanticObjectLayer(ob); }} className="min-h-[48px] px-2 rounded-xl bg-violet-500/20 border border-violet-400/35 text-violet-100 text-xs font-bold truncate">🎯 Destacar {label}</button>
              ); })}
              <button type="button" onClick={() => { setShowIdeas(false); setActiveTool('adjust'); setNaturalText('cores vivas e vinheta suave'); applyNaturalAdjustment('cores vivas e vinheta suave'); }} className="min-h-[48px] px-2 rounded-xl bg-white/8 border border-white/12 text-zinc-100 text-xs font-bold">🎨 Cores + vinheta</button>
              <button type="button" onClick={() => { setShowIdeas(false); setActiveTool('adjust'); setNaturalText('preto e branco com mais contraste'); applyNaturalAdjustment('preto e branco com mais contraste'); }} className="min-h-[48px] px-2 rounded-xl bg-white/8 border border-white/12 text-zinc-100 text-xs font-bold">◐ Preto e branco</button>
              <button type="button" onClick={() => { setShowIdeas(false); setActiveTool('transform'); }} className="min-h-[48px] px-2 rounded-xl bg-white/8 border border-white/12 text-zinc-100 text-xs font-bold">✂️ Cortar / rodar</button>
              <button type="button" onClick={() => { setShowIdeas(false); setActiveTool('text'); }} className="min-h-[48px] px-2 rounded-xl bg-white/8 border border-white/12 text-zinc-100 text-xs font-bold">T Adicionar texto</button>
              <button type="button" onClick={() => { setShowIdeas(false); setActiveTool('draw'); }} className="min-h-[48px] px-2 rounded-xl bg-white/8 border border-white/12 text-zinc-100 text-xs font-bold">🖌️ Desenhar por cima</button>
              <button type="button" onClick={() => { setShowIdeas(false); setActiveTool('clean'); }} className="min-h-[48px] px-2 rounded-xl bg-white/8 border border-white/12 text-zinc-100 text-xs font-bold">🧹 Limpar texto/logo</button>
            </div>
            <div className="flex flex-wrap gap-1.5" aria-label="Prompts de ajuste sugeridos">
              {['mais luz e contraste', 'tom quente dourado', 'mais suave e delicado', 'cores vivas', 'vinheta suave'].map((chip) => (
                <button key={chip} type="button" onClick={() => { setShowIdeas(false); setActiveTool('adjust'); setNaturalText(chip); applyNaturalAdjustment(chip); }} className="min-h-[40px] px-2.5 rounded-full bg-amber-300/12 border border-amber-300/30 text-[11px] font-semibold text-amber-100">“{chip}”</button>
              ))}
            </div>
          </div>
        )}
        {!showIdeas && (<>
        {activeTool === 'objects' && (
          <div className="max-w-lg mx-auto space-y-2.5">
            {objectStatus && <p role="status" className="rounded-xl border border-sky-400/25 bg-sky-500/10 px-2.5 py-2 text-[11px] font-semibold text-sky-200">{objectStatus}</p>}
            {pendingBgFeedback && (
              <div className="rounded-2xl border border-amber-300/35 bg-amber-300/10 p-2.5 space-y-2" aria-label="Feedback da remoção de fundo">
                <p className="text-xs font-black text-amber-100">Fundo removido — ficou bom?</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => saveBgRemovalFeedback('ok')} className="min-h-[44px] rounded-xl bg-emerald-500 text-zinc-950 text-xs font-black">👍 Ficou bom</button>
                  <button type="button" onClick={() => saveBgRemovalFeedback('nok', 'ficou mau')} className="min-h-[44px] rounded-xl bg-red-500 text-white text-xs font-black">👎 Ficou mau</button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['cortou o sujeito', 'sobrou fundo', 'bordas más'].map((reason) => (
                    <button key={reason} type="button" onClick={() => saveBgRemovalFeedback('nok', reason)} className="min-h-[36px] px-2.5 rounded-full bg-white/8 border border-white/15 text-[11px] font-bold text-zinc-200">👎 {reason}</button>
                  ))}
                  <button type="button" onClick={() => setPendingBgFeedback(null)} className="min-h-[36px] px-2.5 rounded-full text-[11px] font-bold text-zinc-400">Agora não</button>
                </div>
                <p className="text-[10px] text-zinc-400">O feedback fica guardado como lição (método, sujeito, cor, tolerância) para a próxima remoção sair melhor.</p>
              </div>
            )}
            <button type="button" disabled={bgColorBusy || objectBusy} onClick={() => void handleRemoveBackgroundU2Netp()} className="w-full min-h-[52px] px-3 rounded-2xl bg-emerald-500 text-zinc-950 text-sm font-black flex items-center justify-center gap-2 disabled:opacity-60"><Scissors className="w-4 h-4" /> {bgColorBusy ? 'A remover o fundo…' : `Remover fundo IA leve${identifiedSubject ? ` · manter ${subjectLabel}` : ''}`}</button>
            <p className="text-[11px] text-zinc-400">U²-Netp grátis no telemóvel (4,6 MB, Apache-2.0, em segundo plano, sem chave/upload): identifica o objeto principal mesmo com fundo fotográfico. Cor das bordas fica como reserva.</p>
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" disabled={bgColorBusy || objectBusy} onClick={() => void handleRemoveBackgroundPoof()} className="min-h-[44px] px-2 rounded-xl bg-violet-500/25 border border-violet-400/45 text-violet-100 text-[11px] font-black disabled:opacity-50">✨ Poof profissional · 100 grátis/mês</button>
              <button type="button" disabled={bgColorBusy || objectBusy} onClick={() => void handleRemoveBackgroundLight()} className="min-h-[44px] px-2 rounded-xl bg-white/7 border border-white/12 text-zinc-100 text-[11px] font-bold disabled:opacity-50">Reserva: cor das bordas</button>
            </div>
            {safeObjectBoxes.length > 0 && <button type="button" disabled={objectBusy || bgColorBusy} onClick={() => void handleSeparateVisionObjects()} className="w-full min-h-[48px] px-3 rounded-2xl bg-violet-500/25 border border-violet-400/45 text-violet-100 text-xs font-black disabled:opacity-50">{objectBusy ? 'A separar objetos…' : `🧩 Separar objetos da visão em camadas (${safeObjectBoxes.length})`}</button>}

            <div className="rounded-2xl border border-pink-400/35 bg-pink-500/10 p-2.5 space-y-2" aria-label="Máscara de objeto">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-black text-pink-100">🎭 Máscara de objeto</p>
                  <p className="text-[11px] text-zinc-300">Ativa e toca no objeto (ex.: o copo na mesa): a seleção rosa soma a cada toque. Dá-lhe um nome e cria a camada, separa, apaga ou fica só com ele. O “Contorno” é só prévia visual — não apaga nada.</p>
                </div>
                <button type="button" aria-pressed={maskMode} onClick={() => { setMaskMode((v) => !v); setLassoMode(false); setBgPickMode(false); setPanMode(false); setSheetCollapsed(!maskMode); setObjectStatus(maskMode ? 'Máscara desligada.' : 'Máscara ligada: toca dentro do objeto. Folha recolhida para veres a imagem maior; volta a Objetos para dar o nome.'); }} className={`min-h-[44px] px-3 rounded-xl text-[11px] font-black shrink-0 ${maskMode ? 'bg-pink-400 text-zinc-950' : 'bg-pink-500/25 border border-pink-400/45 text-pink-100'}`}>{objectPaintBusy ? '⏳ A selecionar…' : maskMode ? '✓ Máscara ligada' : 'Ativar máscara'}</button>
              </div>
              {objectSelInfo && <p className="text-[11px] font-bold text-pink-100">🎯 {objectSelInfo.label} · {Math.round(objectSelInfo.coverage * 100)}% da imagem · cor {objectSelInfo.sampleHex}</p>}
              <label className="flex items-center gap-2 text-[11px] font-bold text-zinc-200">
                <span className="shrink-0">Nome da camada</span>
                <input type="text" value={maskName} onChange={(e) => setMaskName(e.target.value)} placeholder="ex.: copo" aria-label="Nome da camada do objeto" className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-black/50 border border-pink-400/35 text-xs text-zinc-100" />
              </label>
              <label className="flex items-center gap-2 text-[11px] font-semibold text-zinc-300">
                <span className="shrink-0">Tolerância {objectPaintTolerance}</span>
                <input type="range" min={10} max={90} value={objectPaintTolerance} onChange={(e) => setObjectPaintTolerance(Number(e.target.value))} className="flex-1 accent-pink-400" aria-label="Tolerância da máscara" />
                <span className="text-zinc-500">mais = apanha mais</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" disabled={!objectSelInfo || objectPaintBusy} onClick={() => void handleMaskObjectLayer('copy')} className="min-h-[44px] px-2 rounded-xl bg-pink-400 text-zinc-950 text-[11px] font-black disabled:opacity-40">{objectPaintBusy ? 'A criar…' : 'Criar camada nomeada'}</button>
                <button type="button" disabled={!objectSelInfo || objectPaintBusy} onClick={() => void handleMaskObjectLayer('separate')} className="min-h-[44px] px-2 rounded-xl bg-white/8 border border-white/15 text-zinc-100 text-[11px] font-black disabled:opacity-40">Separar da imagem</button>
                <button type="button" disabled={!objectSelInfo || objectPaintBusy} onClick={() => void handleMaskObjectLayer('erase')} className="min-h-[44px] px-2 rounded-xl bg-red-500/25 border border-red-400/45 text-red-100 text-[11px] font-black disabled:opacity-40">Apagar objeto</button>
                <button type="button" disabled={!objectSelInfo || objectPaintBusy} onClick={() => void handleMaskObjectLayer('only')} className="min-h-[44px] px-2 rounded-xl bg-sky-400 text-zinc-950 text-[11px] font-black disabled:opacity-40">Só este objeto</button>
              </div>
              {objectSelInfo && <button type="button" onClick={clearObjectSelection} className="min-h-[36px] px-3 rounded-full bg-white/6 border border-white/12 text-[11px] font-bold text-zinc-200">Limpar seleção</button>}
              <p className="text-[10px] text-zinc-400">“Apagar” não destrói: o objeto fica camada oculta em Camadas. Partes de outra cor: toca nelas para somar antes de criar.</p>
            </div>
            <div className="rounded-2xl border border-sky-400/25 bg-sky-500/8 p-2.5 space-y-2" aria-label="Remover fundo por cor">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-black text-sky-100">🎨 Remover fundo por cor</p>
                  <p className="text-[11px] text-zinc-400">Ideal para fundo branco/liso. Só apaga a cor ligada às bordas{identifiedSubject ? <> e protege <b className="text-zinc-200">{subjectLabel}</b> identificado</> : <>; cores iguais dentro do sujeito ficam</>}.</p>
                </div>
                <label className="flex items-center gap-1.5 shrink-0 text-[11px] font-bold text-zinc-200">
                  <input type="color" aria-label="Escolher cor do fundo" value={pickedBgColor} onChange={(e) => { setPickedBgColor(e.target.value); setPickedBgPoint(undefined); }} className="w-11 h-11 rounded-xl bg-black/40 border border-white/20 p-1" />
                  <span>{colorNamePt(pickedBgColor)}<br /><span className="font-mono text-zinc-400">{pickedBgColor}</span></span>
                </label>
              </div>
              {detectedBg && <p className="text-[11px] text-sky-200">Detetado nas bordas: {colorNamePt(detectedBg.hex)} {detectedBg.hex} · {Math.round(detectedBg.share * 100)}%</p>}
              <label className="flex items-center gap-2 text-[11px] font-semibold text-zinc-300">
                <span className="shrink-0">Tolerância {bgTolerance}</span>
                <input type="range" min={12} max={110} step={1} value={bgTolerance} onChange={(e) => setBgTolerance(Number(e.target.value))} className="flex-1 accent-sky-400" aria-label="Tolerância da cor do fundo" />
                <span className="text-zinc-500">mais = apaga mais</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" disabled={bgColorBusy} onClick={() => void handleDetectBorderColor()} className="min-h-[44px] px-2 rounded-xl bg-white/7 border border-white/12 text-zinc-100 text-[11px] font-bold disabled:opacity-50">Detetar cor das bordas</button>
                <button type="button" aria-pressed={bgPickMode} disabled={bgColorBusy} onClick={() => { setBgPickMode(true); setLassoMode(false); setPanMode(false); setSheetCollapsed(true); setObjectStatus('Toca na cor do fundo na imagem para a escolher.'); }} className="min-h-[44px] px-2 rounded-xl bg-white/7 border border-white/12 text-zinc-100 text-[11px] font-bold disabled:opacity-50">👆 Tocar cor na imagem</button>
                <button type="button" disabled={bgColorBusy} onClick={() => { setPickedBgColor('#ffffff'); setPickedBgPoint(undefined); void removeBackgroundFromLayer(undefined, '#ffffff'); }} className="min-h-[44px] px-2 rounded-xl bg-white text-zinc-950 text-[11px] font-black disabled:opacity-50">Remover branco</button>
                <button type="button" disabled={bgColorBusy} onClick={() => void removeBackgroundFromLayer(pickedBgPoint, pickedBgColor)} className="min-h-[44px] px-2 rounded-xl bg-sky-400 text-zinc-950 text-[11px] font-black disabled:opacity-50">{bgColorBusy ? 'A remover…' : 'Remover esta cor'}</button>
              </div>
            </div>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-1.5">
              <button type="button" onClick={() => void handleDetectObjects()} className="min-h-[44px] px-2 rounded-xl bg-sky-500/20 border border-sky-400/35 text-sky-200 text-xs font-bold flex items-center justify-center gap-1.5"><ScanSearch className="w-4 h-4" /> Detetar contornos</button>
              <button type="button" onClick={() => { setLassoMode((v) => !v); setLassoPoints([]); setPanMode(false); setSheetCollapsed(true); setObjectStatus(lassoMode ? 'Seleção manual desligada.' : 'Desenha uma volta fechada à volta do objeto. Folha recolhida para veres a imagem maior.'); }} aria-pressed={lassoMode} className={`min-h-[44px] px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${lassoMode ? 'bg-sky-400 text-zinc-950 border-sky-300' : 'bg-white/6 border-white/12 text-zinc-100'}`}><Lasso className="w-4 h-4" /> Marcar à volta</button>
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar" aria-label="Mais ações de objetos">
              <button type="button" disabled={objectBusy || bgColorBusy} onClick={() => void handleDecomposeRealLayers('subject-bg')} className="min-h-[40px] px-3 rounded-full bg-white/6 border border-white/12 text-zinc-100 text-[11px] font-bold flex items-center gap-1.5 shrink-0"><Layers className="w-3.5 h-3.5" /> Fundo / frente</button>
              <button type="button" disabled={objectBusy || bgColorBusy} onClick={() => void handleToggleBackgroundLayer()} aria-pressed={layers.some((l) => /fundo/i.test(l.name) && !l.visible)} className="min-h-[40px] px-3 rounded-full bg-white/6 border border-white/12 text-zinc-100 text-[11px] font-bold flex items-center gap-1.5 shrink-0 disabled:opacity-50">{layers.some((l) => /fundo/i.test(l.name) && !l.visible) ? <><Eye className="w-3.5 h-3.5" /> Mostrar fundo</> : <><EyeOff className="w-3.5 h-3.5" /> {objectBusy ? 'A separar…' : 'Ocultar fundo'}</>}</button>
              <button type="button" onClick={() => setShowObjectOutline((v) => !v)} aria-pressed={showObjectOutline} className={`min-h-[40px] px-3 rounded-full border text-[11px] font-bold shrink-0 ${showObjectOutline ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200' : 'bg-white/6 border-white/12 text-zinc-100'}`}>Contorno {showObjectOutline ? 'ligado' : 'desligado'}</button>
            </div>
            {lassoPoints.length >= 3 && (
              <div className="grid grid-cols-3 gap-1.5" aria-label="Ações da seleção manual">
                <button type="button" onClick={() => void handleCreateLassoObject(false)} className="min-h-[44px] px-1 rounded-xl bg-emerald-500 text-zinc-950 text-[11px] font-black">Criar camada</button>
                <button type="button" onClick={() => void handleCreateLassoObject(true)} className="min-h-[44px] px-1 rounded-xl bg-sky-400 text-zinc-950 text-[11px] font-black">Só isto · apagar resto</button>
                <button type="button" onClick={() => { setLassoPoints([]); setLassoMode(false); }} className="min-h-[44px] px-1 rounded-xl bg-white/8 text-zinc-100 text-[11px] font-bold">Cancelar</button>
              </div>
            )}
            {selectedLayer?.type === 'object' && (
              <button type="button" onClick={handleKeepOnlySelectedObject} className="w-full min-h-[44px] rounded-xl bg-sky-400 text-zinc-950 text-xs font-black">Só este objeto · apagar fundo/resto</button>
            )}

            <div className="space-y-1.5" aria-label="Objetos identificados">
              <span className="text-[11px] font-bold text-zinc-300 block">Objetos identificados nesta imagem{item.visionTitle || item.name ? ` · “${item.visionTitle || item.name}”` : ''}</span>
              {safeObjectBoxes.length === 0 && (
                <p className="text-[11px] text-zinc-400">Ainda sem identificação por visão. Na galeria toca 📚 Aprender nesta imagem, ou aqui usa “Detetar contornos” / “Marcar à volta”.</p>
              )}
              {safeObjectBoxes.map((ob, i) => {
                const label = ob.labelPt || ob.label;
                const isSelected = selectedLayer?.type === 'object' && selectedLayer.name === `Objeto: ${label}`;
                return (
                  <div key={i} className={`flex flex-wrap items-center gap-2 rounded-xl border px-2.5 py-2 ${isSelected ? 'border-emerald-400/60 bg-emerald-500/12' : 'border-white/10 bg-white/4'}`}>
                    <div className="min-w-[130px] flex-1">
                      <p className="text-xs font-bold text-zinc-100 truncate">{label}{ob.confidence ? ` · ${Math.round(ob.confidence * 100)}%` : ''}</p>
                      <p className="text-[10px] text-zinc-400 truncate">{[...(ob.parts || []).slice(0, 3), ...(ob.colors || []).slice(0, 2)].join(' · ') || 'toca Selecionar para separar em camada'}</p>
                    </div>
                    <button type="button" onClick={() => void handleSemanticObjectLayer(ob)} className={`min-h-[40px] px-2 rounded-lg text-[11px] font-black shrink-0 ${isSelected ? 'bg-emerald-500 text-zinc-950' : 'bg-violet-500/25 text-violet-100 border border-violet-400/40'}`}>{isSelected ? '✓ Selecionado' : 'Selecionar'}</button>
                    <button type="button" onClick={() => void handleSemanticObjectLayer(ob, true)} className="min-h-[40px] px-2 rounded-lg bg-sky-400 text-zinc-950 text-[11px] font-black shrink-0">Só este</button>
                    <button type="button" onClick={() => handleToggleVisionObject(ob)} className="min-h-[40px] px-2 rounded-lg bg-red-500/20 border border-red-400/40 text-red-100 text-[11px] font-black shrink-0">{layers.some((l) => l.type === 'object' && l.name === `Objeto: ${label}` && !l.visible) ? 'Mostrar' : 'Remover'}</button>
                  </div>
                );
              })}
            </div>

            {objectLayers.length > 0 && (
              <div className="space-y-1">
                <span className="text-[11px] text-zinc-400 block">
                  Objetos separados ({objectLayers.length}) — toca num objeto para mover ou editar isolado:
                </span>
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {objectLayers.map((objLayer) => {
                    const isActive = objLayer.id === activeLayerId;
                    return (
                      <button
                        key={objLayer.id}
                        type="button"
                        onClick={() => setActiveLayerId(objLayer.id)}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded-xl border shrink-0 transition-colors ${
                          isActive
                            ? 'bg-emerald-500/18 border-emerald-400 text-emerald-200'
                            : 'bg-white/5 border-white/10 text-zinc-300'
                        }`}
                      >
                        {objLayer.dataUrl && (
                          <img
                            src={objLayer.dataUrl}
                            alt={objLayer.name}
                            className="w-7 h-7 rounded-lg object-contain bg-black/50 p-0.5"
                          />
                        )}
                        <span className="text-[11px] font-medium max-w-[115px] truncate">
                          {objLayer.name.replace(/^Objeto:\s*/i, '')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}


            {selectedLayer?.type === 'object' && (
              <div className="p-2.5 rounded-xl bg-white/4 border border-emerald-500/25 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-emerald-300 truncate">
                    A editar só: {selectedLayer.name}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={handleDuplicateSelectedLayer}
                      aria-label="Duplicar objeto"
                      className="min-h-[28px] px-2 rounded-lg bg-white/8 text-zinc-200 text-[11px] flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" /> Duplicar
                    </button>
                    <button
                      type="button"
                      onClick={handleBringLayerToFront}
                      aria-label="Trazer objeto para a frente"
                      className="min-h-[28px] px-2 rounded-lg bg-white/8 text-zinc-200 text-[11px] flex items-center gap-1"
                    >
                      <ArrowUp className="w-3 h-3" /> Frente
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 min-[430px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2 text-[11px] text-zinc-300">
                  <label className="flex flex-col gap-0.5">
                    <span>Tamanho</span>
                    <input
                      type="range"
                      min={0.35}
                      max={2.4}
                      step={0.05}
                      value={selectedLayer.scale ?? 1}
                      onChange={(e) => {
                        const scale = Number(e.target.value);
                        setLayers((prev) =>
                          prev.map((l) => (l.id === selectedLayer.id ? { ...l, scale } : l))
                        );
                      }}
                      className="accent-emerald-500"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span>Rodar ({selectedLayer.rotation ?? 0}°)</span>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={5}
                      value={selectedLayer.rotation ?? 0}
                      onChange={(e) => {
                        const rotation = Number(e.target.value);
                        setLayers((prev) =>
                          prev.map((l) => (l.id === selectedLayer.id ? { ...l, rotation } : l))
                        );
                      }}
                      className="accent-sky-400"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span>Cor / Matiz</span>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={selectedLayer.hueRotate ?? 0}
                      onChange={(e) => {
                        const hueRotate = Number(e.target.value);
                        setLayers((prev) =>
                          prev.map((l) => (l.id === selectedLayer.id ? { ...l, hueRotate } : l))
                        );
                      }}
                      className="accent-emerald-500"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span>Luz (só objeto)</span>
                    <input
                      type="range"
                      min={-60}
                      max={60}
                      value={selectedLayer.brightness ?? 0}
                      onChange={(e) => {
                        const brightness = Number(e.target.value);
                        setLayers((prev) =>
                          prev.map((l) => (l.id === selectedLayer.id ? { ...l, brightness } : l))
                        );
                      }}
                      className="accent-emerald-500"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span>Contraste</span>
                    <input
                      type="range"
                      min={-60}
                      max={60}
                      value={selectedLayer.contrast ?? 0}
                      onChange={(e) => {
                        const contrast = Number(e.target.value);
                        setLayers((prev) =>
                          prev.map((l) => (l.id === selectedLayer.id ? { ...l, contrast } : l))
                        );
                      }}
                      className="accent-emerald-500"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span>Saturação</span>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={selectedLayer.saturation ?? 0}
                      onChange={(e) => {
                        const saturation = Number(e.target.value);
                        setLayers((prev) =>
                          prev.map((l) => (l.id === selectedLayer.id ? { ...l, saturation } : l))
                        );
                      }}
                      className="accent-sky-400"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span>Posição X</span>
                    <input
                      type="range"
                      min={24}
                      max={canvasSize.width - 24}
                      value={selectedLayer.x ?? Math.round(canvasSize.width / 2)}
                      onChange={(e) => {
                        const x = Number(e.target.value);
                        setLayers((prev) =>
                          prev.map((l) => (l.id === selectedLayer.id ? { ...l, x } : l))
                        );
                      }}
                      className="accent-sky-400"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span>Posição Y</span>
                    <input
                      type="range"
                      min={24}
                      max={canvasSize.height - 24}
                      value={selectedLayer.y ?? Math.round(canvasSize.height / 2)}
                      onChange={(e) => {
                        const y = Number(e.target.value);
                        setLayers((prev) =>
                          prev.map((l) => (l.id === selectedLayer.id ? { ...l, y } : l))
                        );
                      }}
                      className="accent-sky-400"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span>Desfoque</span>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.5}
                      value={selectedLayer.blur ?? 0}
                      onChange={(e) => {
                        const blur = Number(e.target.value);
                        setLayers((prev) =>
                          prev.map((l) => (l.id === selectedLayer.id ? { ...l, blur } : l))
                        );
                      }}
                      className="accent-sky-400"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTool === 'clean' && (
          <div className="max-w-lg mx-auto space-y-2.5">
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setCleanMode('inpaint')}
                className={`min-h-[38px] px-2 rounded-xl text-[11px] font-semibold ${
                  cleanMode === 'inpaint'
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'bg-white/6 text-zinc-200'
                }`}
              >
                Apagar texto/logo
              </button>
              <button
                type="button"
                onClick={() => setCleanMode('bg-auto')}
                className={`min-h-[38px] px-2 rounded-xl text-[11px] font-semibold ${
                  cleanMode === 'bg-auto'
                    ? 'bg-sky-400 text-zinc-950'
                    : 'bg-white/6 text-zinc-200'
                }`}
              >
                Remover fundo auto
              </button>
              <button
                type="button"
                onClick={() => setCleanMode('bg-pick')}
                className={`min-h-[38px] px-2 rounded-xl text-[11px] font-semibold ${
                  cleanMode === 'bg-pick'
                    ? 'bg-sky-400 text-zinc-950'
                    : 'bg-white/6 text-zinc-200'
                }`}
              >
                Tocar cor do fundo
              </button>
            </div>

            {cleanMode === 'inpaint' ? (
              <div className="space-y-1.5">
                <p className="text-[11px] text-zinc-400">
                  Passa o dedo por cima do texto, marca d&apos;água ou logo na imagem para o apagar mantendo o fundo.
                </p>
                <label className="flex items-center gap-3 text-xs text-zinc-300">
                  <span>Tamanho</span>
                  <input
                    type="range"
                    min={8}
                    max={44}
                    value={cleanBrushSize}
                    onChange={(e) => setCleanBrushSize(Number(e.target.value))}
                    className="flex-1 accent-emerald-500"
                  />
                  <span className="font-mono w-10 text-right">{cleanBrushSize}px</span>
                </label>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="flex items-center gap-3 text-xs text-zinc-300">
                  <span>Tolerância</span>
                  <input
                    type="range"
                    min={15}
                    max={95}
                    value={bgTolerance}
                    onChange={(e) => setBgTolerance(Number(e.target.value))}
                    className="flex-1 accent-sky-400"
                  />
                  <span className="font-mono w-10 text-right">{bgTolerance}</span>
                </label>
                {cleanMode === 'bg-auto' ? (
                  <button
                    type="button"
                    onClick={() => void handleRemoveBackgroundU2Netp()}
                    className="w-full min-h-[40px] rounded-xl bg-sky-400 text-zinc-950 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Scissors className="w-4 h-4" />
                    Remover fundo IA leve automaticamente
                  </button>
                ) : (
                  <p className="text-[11px] text-sky-300">
                    Toca diretamente na cor do fundo da foto para a tornar transparente.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {activeTool === 'adjust' && (
          <div className="max-w-lg mx-auto space-y-2.5">
            <div className="space-y-1.5" aria-label="Ajuste por linguagem natural">
              <span className="text-[11px] font-bold text-zinc-200 block">✨ Diz o ajuste ou a cor da camada (ex.: “pinta o carro de vermelho”)</span>
              <div className="flex gap-1.5">
                <input value={naturalText} onChange={(e) => setNaturalText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') applyNaturalAdjustment(naturalText); }} placeholder="Ex.: mais luz e contraste" className="flex-1 min-w-0 min-h-[44px] px-2.5 rounded-xl bg-black/50 border border-white/12 text-sm text-zinc-100" />
                <button type="button" onClick={() => applyNaturalAdjustment(naturalText)} className="min-h-[44px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-black shrink-0">Aplicar</button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['Melhorar automático', 'Mais luz e contraste', 'Cores vivas', 'Pôr do sol dourado', 'Noite neon', 'Frio azul', 'Cinema dramático', 'Pastel suave', 'Desbotado', 'Vinheta suave', 'Preto e branco com mais contraste', 'Sépia vintage', 'Pinta de vermelho', 'Pinta de azul'].map((chip) => (
                  <button key={chip} type="button" onClick={() => { setNaturalText(chip); applyNaturalAdjustment(chip); }} className="min-h-[40px] px-2.5 rounded-full bg-white/6 border border-white/12 text-[11px] font-semibold text-zinc-100">{chip}</button>
                ))}
              </div>
              {naturalStatus && <p className="text-[11px] text-emerald-200">{naturalStatus}</p>}
            </div>
            <label className="flex items-center justify-between gap-3 text-xs text-zinc-300">
              <span className="w-20">Luz</span>
              <input
                type="range"
                min={-70}
                max={70}
                value={adjustments.brightness}
                onChange={(e) =>
                  setAdjustments((a) => ({ ...a, brightness: Number(e.target.value) }))
                }
                onMouseUp={(e) => pushHistory(layers, { ...adjustments, brightness: Number((e.currentTarget as HTMLInputElement).value) }, 'Ajuste luz')}
                onTouchEnd={(e) => pushHistory(layers, { ...adjustments, brightness: Number((e.currentTarget as HTMLInputElement).value) }, 'Ajuste luz')}
                className="flex-1 accent-emerald-500"
              />
              <span className="w-10 text-right font-mono">{adjustments.brightness}</span>
            </label>
            <label className="flex items-center justify-between gap-3 text-xs text-zinc-300">
              <span className="w-20">Contraste</span>
              <input
                type="range"
                min={-70}
                max={70}
                value={adjustments.contrast}
                onChange={(e) =>
                  setAdjustments((a) => ({ ...a, contrast: Number(e.target.value) }))
                }
                onMouseUp={(e) => pushHistory(layers, { ...adjustments, contrast: Number((e.currentTarget as HTMLInputElement).value) }, 'Ajuste contraste')}
                onTouchEnd={(e) => pushHistory(layers, { ...adjustments, contrast: Number((e.currentTarget as HTMLInputElement).value) }, 'Ajuste contraste')}
                className="flex-1 accent-emerald-500"
              />
              <span className="w-10 text-right font-mono">{adjustments.contrast}</span>
            </label>
            <label className="flex items-center justify-between gap-3 text-xs text-zinc-300">
              <span className="w-20">Saturação</span>
              <input
                type="range"
                min={-100}
                max={100}
                value={adjustments.saturation}
                onChange={(e) =>
                  setAdjustments((a) => ({ ...a, saturation: Number(e.target.value) }))
                }
                onMouseUp={(e) => pushHistory(layers, { ...adjustments, saturation: Number((e.currentTarget as HTMLInputElement).value) }, 'Ajuste saturação')}
                onTouchEnd={(e) => pushHistory(layers, { ...adjustments, saturation: Number((e.currentTarget as HTMLInputElement).value) }, 'Ajuste saturação')}
                className="flex-1 accent-emerald-500"
              />
              <span className="w-10 text-right font-mono">{adjustments.saturation}</span>
            </label>
          </div>
        )}

        {activeTool === 'effects' && (
          <div className="max-w-lg mx-auto flex flex-wrap gap-2">
            {(
              [
                { id: 'none', label: 'Original' },
                { id: 'grayscale', label: 'Preto e Branco' },
                { id: 'sepia', label: 'Sépia' },
                { id: 'vignette', label: 'Vinheta' },
                { id: 'blur', label: 'Suavizar' },
                { id: 'invert', label: 'Inverter' },
                { id: 'vivid', label: '🌈 Cores vivas' },
                { id: 'warm', label: '🌇 Pôr do sol' },
                { id: 'cool', label: '❄️ Frio azul' },
                { id: 'noir', label: '🎬 Noir' },
                { id: 'pastel', label: '🍬 Pastel' },
                { id: 'dramatic', label: '🎥 Cinema' },
                { id: 'fade', label: '🌫️ Desbotado' },
                { id: 'neon', label: '🌃 Noite neon' },
              ] as const
            ).map((ef) => (
              <button
                key={ef.id}
                type="button"
                onClick={() => {
                  const next = { ...adjustments, effect: ef.id };
                  setAdjustments(next);
                  pushHistory(layers, next, `Efeito: ${ef.label}`);
                }}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium border ${
                  adjustments.effect === ef.id
                    ? 'bg-emerald-500 text-zinc-950 border-emerald-400 font-semibold'
                    : 'bg-white/5 text-zinc-200 border-white/10'
                }`}
              >
                {ef.label}
              </button>
            ))}
          </div>
        )}

        {activeTool === 'layers' && (
          <div className="max-w-lg mx-auto space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-medium text-zinc-300">
                Camadas ({layers.length})
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleDetectObjects()}
                  className="min-h-[34px] px-2.5 rounded-lg bg-sky-500/20 border border-sky-400/35 text-sky-200 text-[11px] font-semibold flex items-center gap-1"
                >
                  <ScanSearch className="w-3.5 h-3.5" /> Detetar Objetos
                </button>
                <button
                  type="button"
                  onClick={() => void handleDecomposeRealLayers('subject-bg')}
                  className="min-h-[34px] px-2.5 rounded-lg bg-sky-500/15 border border-sky-400/25 text-sky-300 text-[11px] font-semibold"
                >
                  Fundo/Frente
                </button>
                <button
                  type="button"
                  onClick={() => void handleDecomposeRealLayers('color-regions')}
                  className="min-h-[34px] px-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 text-[11px] font-semibold"
                >
                  Cores
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTool('objects')}
                  className="min-h-[34px] px-2 rounded-lg bg-white/8 text-zinc-200 text-[11px] font-medium flex items-center gap-1"
                >
                  <Shapes className="w-3.5 h-3.5" /> +Objeto
                </button>
                <label className="min-h-[34px] px-2 rounded-lg bg-emerald-500 text-zinc-950 text-[11px] font-black flex items-center gap-1 cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> +Imagens
                  <input type="file" accept="image/*" multiple className="hidden" aria-label="Adicionar várias imagens como camadas" onChange={(e) => { void handleAddImageLayers(e.target.files); e.target.value = ''; }} />
                </label>
                <button type="button" onClick={() => void handleMergeVisibleLayers()} className="min-h-[34px] px-2 rounded-lg bg-violet-500/20 border border-violet-400/35 text-violet-100 text-[11px] font-bold">🧩 Juntar visíveis</button>
                <button
                  type="button"
                  onClick={() => {
                    const newPaint: EditorLayer = {
                      id: `layer_paint_${Date.now()}`,
                      name: `Pintura ${layers.length + 1}`,
                      type: 'paint',
                      visible: true,
                      opacity: 1,
                      blendMode: 'source-over',
                    };
                    const next = [...layers, newPaint];
                    setLayers(next);
                    setActiveLayerId(newPaint.id);
                    pushHistory(next, adjustments, 'Nova camada');
                  }}
                  className="min-h-[34px] px-2 rounded-lg bg-white/8 text-zinc-200 text-[11px] font-medium flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> +Pintura
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              {[...layers].reverse().map((layer) => (
                <div
                  key={layer.id}
                  onClick={() => setActiveLayerId(layer.id)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border cursor-pointer ${
                    layer.id === activeLayerId
                      ? 'bg-emerald-500/12 border-emerald-500/40'
                      : 'bg-white/4 border-white/8'
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const next = layers.map((l) =>
                        l.id === layer.id ? { ...l, visible: !l.visible } : l
                      );
                      setLayers(next);
                      pushHistory(next, adjustments, `Visibilidade ${layer.name}`);
                    }}
                    className="p-1 text-zinc-300"
                    aria-label="Alternar visibilidade"
                  >
                    {layer.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4 text-zinc-500" />}
                  </button>
                  {layer.dataUrl && (layer.type === 'image' || layer.type === 'object') && <img src={layer.dataUrl} alt="" className="w-9 h-9 rounded-lg object-cover border border-white/15 shrink-0 bg-black/40" />}
                  <span className="flex-1 text-xs text-zinc-100 truncate">{layer.locked ? '🔒 ' : ''}{layer.name}</span>
                  <button type="button" aria-label={`Mover ${layer.name} para a frente`} onClick={(e) => { e.stopPropagation(); setActiveLayerId(layer.id); const idx = layers.findIndex((l) => l.id === layer.id); if (idx >= 0 && idx < layers.length - 1) { const next = [...layers]; [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]]; setLayers(next); pushHistory(next, adjustments, 'Camada para a frente'); } }} className="min-h-[36px] min-w-[32px] rounded-lg bg-white/6 text-zinc-200 text-xs font-black">↑</button>
                  <button type="button" aria-label={`Mover ${layer.name} para trás`} onClick={(e) => { e.stopPropagation(); setActiveLayerId(layer.id); const idx = layers.findIndex((l) => l.id === layer.id); if (idx > 0) { const next = [...layers]; [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]]; setLayers(next); pushHistory(next, adjustments, 'Camada para trás'); } }} className="min-h-[36px] min-w-[32px] rounded-lg bg-white/6 text-zinc-200 text-xs font-black">↓</button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const remaining = layers.filter((l) => l.id !== layer.id);
                      const next =
                        remaining.length > 0
                          ? remaining
                          : [
                              {
                                id: `layer_empty_${Date.now()}`,
                                name: 'Camada livre',
                                type: 'paint' as const,
                                visible: true,
                                opacity: 1,
                                blendMode: 'source-over' as BlendMode,
                              },
                            ];
                      setLayers(next);
                      setActiveLayerId(next[next.length - 1].id);
                      pushHistory(next, adjustments, `Apagar ${layer.name}`);
                      if (remaining.length === 0) {
                        setActiveTool('objects');
                      }
                    }}
                    className="p-1 text-zinc-500 hover:text-red-400"
                    aria-label="Remover camada"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {selectedLayer && (
              <div className="pt-2 border-t border-white/8 space-y-2">
                <p className="text-[11px] text-emerald-300 font-medium truncate">
                  A editar só a camada: {selectedLayer.name}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <input type="text" value={selectedLayer.name} aria-label="Nome da camada" onChange={(e) => setLayers((prev) => prev.map((l) => l.id === selectedLayer.id ? { ...l, name: e.target.value } : l))} className="flex-1 min-w-[130px] min-h-[40px] px-2 rounded-lg bg-black/50 border border-white/10 text-xs text-zinc-100" />
                  <button type="button" onClick={handleDuplicateSelectedLayer} className="min-h-[40px] px-2.5 rounded-lg bg-white/8 text-zinc-100 text-[11px] font-bold">⧉ Duplicar</button>
                  <button type="button" onClick={() => moveSelectedLayer(1)} className="min-h-[40px] px-2.5 rounded-lg bg-white/8 text-zinc-100 text-[11px] font-bold">↑ Frente</button>
                  <button type="button" onClick={() => moveSelectedLayer(-1)} className="min-h-[40px] px-2.5 rounded-lg bg-white/8 text-zinc-100 text-[11px] font-bold">↓ Trás</button>
                  <button type="button" aria-pressed={!!selectedLayer.locked} onClick={() => patchSelectedLayer({ locked: !selectedLayer.locked }, selectedLayer.locked ? 'Desbloquear camada' : 'Bloquear camada')} className={`min-h-[40px] px-2.5 rounded-lg text-[11px] font-bold ${selectedLayer.locked ? 'bg-amber-400 text-zinc-950' : 'bg-white/8 text-zinc-100'}`}>{selectedLayer.locked ? '🔒 Bloqueada' : '🔓 Bloquear'}</button>
                  <button type="button" aria-pressed={!!selectedLayer.flipH} onClick={() => patchSelectedLayer({ flipH: !selectedLayer.flipH }, 'Espelhar camada')} className="min-h-[40px] px-2.5 rounded-lg bg-white/8 text-zinc-100 text-[11px] font-bold">⇋ Espelhar</button>
                  <button type="button" onClick={() => patchSelectedLayer({ x: Math.round(canvasSize.width / 2), y: Math.round(canvasSize.height / 2) }, 'Centrar camada')} className="min-h-[40px] px-2.5 rounded-lg bg-white/8 text-zinc-100 text-[11px] font-bold">⊙ Centrar</button>
                  <button type="button" onClick={() => patchSelectedLayer({ x: Math.round(canvasSize.width / 2), y: Math.round(canvasSize.height / 2), width: canvasSize.width, height: canvasSize.height, scale: 1, rotation: 0 }, 'Camada a tela inteira')} className="min-h-[40px] px-2.5 rounded-lg bg-white/8 text-zinc-100 text-[11px] font-bold">⛶ Tela inteira</button>
                </div>
                <label className="flex items-center gap-2 text-[11px] text-zinc-300"><span className="w-14">Rodar</span>
                  <input type="range" min={-180} max={180} value={selectedLayer.rotation ?? 0} aria-label="Rodar camada" onChange={(e) => setLayers((prev) => prev.map((l) => l.id === selectedLayer.id ? { ...l, rotation: Number(e.target.value) } : l))} className="flex-1 accent-sky-400" />
                  <span className="w-10 text-right">{Math.round(selectedLayer.rotation ?? 0)}°</span>
                </label>

                <div className="grid grid-cols-1 min-[430px]:grid-cols-2 gap-2">
                  <label className="text-[11px] text-zinc-300 flex items-center gap-2 min-w-0">
                    <span className="w-14">Opacidade</span>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={selectedLayer.opacity}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setLayers((prev) =>
                          prev.map((l) => (l.id === selectedLayer.id ? { ...l, opacity: val } : l))
                        );
                      }}
                      className="flex-1 accent-sky-400"
                    />
                  </label>

                  <select
                    value={selectedLayer.blendMode}
                    onChange={(e) => {
                      const blendMode = e.target.value as BlendMode;
                      const next = layers.map((l) =>
                        l.id === selectedLayer.id ? { ...l, blendMode } : l
                      );
                      setLayers(next);
                      pushHistory(next, adjustments, 'Modo de mistura');
                    }}
                    className="min-h-[34px] px-2 rounded-lg bg-black/60 border border-white/10 text-xs text-zinc-100"
                  >
                    {BLEND_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        Mistura: {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedLayer.dataUrl && selectedLayer.type !== 'paint' && (
                  <div className="rounded-xl border border-pink-300/25 bg-pink-400/[0.06] p-2.5 space-y-2" aria-label="Pintar só esta camada">
                    <p className="text-[11px] font-black text-pink-50">🎨 Pintar só esta camada{selectedLayer.tintColor ? ` · ${selectedLayer.tintColor}` : ''}</p>
                    <p className="text-[11px] text-zinc-400">Muda a cor do objeto selecionado (ex.: carro castanho → vermelho) mantendo luz, sombra e brilhos. Não pinta o resto da imagem.</p>
                    <div className="flex flex-wrap gap-1.5">
                      {RECOLOR_PRESETS.map((c) => (
                        <button key={c.hex} type="button" aria-label={`Pintar camada de ${c.label}`} aria-pressed={selectedLayer.tintColor === c.hex}
                          onClick={() => patchSelectedLayer({ tintColor: c.hex, tintStrength: selectedLayer.tintStrength ?? 0.85 }, `Pintar camada ${c.label}`)}
                          className={`min-h-[40px] px-2.5 rounded-full text-[11px] font-bold border ${selectedLayer.tintColor === c.hex ? 'bg-pink-400 text-zinc-950 border-pink-300' : 'bg-white/6 text-zinc-100 border-white/12'}`}>
                          <span aria-hidden className="inline-block w-3 h-3 rounded-full align-middle mr-1 border border-white/40" style={{ background: c.hex }} />{c.label}
                        </button>
                      ))}
                      <label className="min-h-[40px] px-2.5 rounded-full bg-white/6 border border-white/12 text-[11px] font-bold text-zinc-100 flex items-center gap-1.5">
                        Outra cor
                        <input type="color" value={selectedLayer.tintColor || '#dc2626'} aria-label="Cor personalizada da camada"
                          onChange={(e) => setLayers((prev) => prev.map((l) => (l.id === selectedLayer.id ? { ...l, tintColor: e.target.value, tintStrength: l.tintStrength ?? 0.85 } : l)))}
                          className="w-8 h-8 rounded-lg bg-transparent" />
                      </label>
                      {selectedLayer.tintColor && (
                        <button type="button" onClick={() => patchSelectedLayer({ tintColor: undefined }, 'Tirar pintura da camada')}
                          className="min-h-[40px] px-2.5 rounded-full bg-white/8 border border-white/14 text-[11px] font-bold text-zinc-100">↩ Cor original</button>
                      )}
                    </div>
                    <label className="flex items-center gap-2 text-[11px] text-zinc-300">
                      <span className="w-20">Intensidade</span>
                      <input type="range" min={5} max={100} value={Math.round((selectedLayer.tintStrength ?? 0.85) * 100)} aria-label="Intensidade da pintura da camada"
                        onChange={(e) => { const v = Number(e.target.value) / 100; setLayers((prev) => prev.map((l) => (l.id === selectedLayer.id ? { ...l, tintStrength: v, tintColor: l.tintColor || '#dc2626' } : l))); }}
                        className="flex-1 accent-pink-400" />
                      <span className="w-10 text-right">{Math.round((selectedLayer.tintStrength ?? 0.85) * 100)}%</span>
                    </label>
                  </div>
                )}
                {selectedLayer.type !== 'text' && (
                  <div className="grid grid-cols-1 min-[430px]:grid-cols-2 gap-2 text-[11px] text-zinc-300">
                    <label className="flex items-center gap-2">
                      <span className="w-14">Contraste</span>
                      <input type="range" min={-60} max={60} value={selectedLayer.contrast ?? 0} aria-label="Contraste da camada"
                        onChange={(e) => { const contrast = Number(e.target.value); setLayers((prev) => prev.map((l) => (l.id === selectedLayer.id ? { ...l, contrast } : l))); }}
                        className="flex-1 accent-emerald-500" />
                    </label>
                    <label className="flex items-center gap-2">
                      <span className="w-14">Saturação</span>
                      <input type="range" min={-100} max={100} value={selectedLayer.saturation ?? 0} aria-label="Saturação da camada"
                        onChange={(e) => { const saturation = Number(e.target.value); setLayers((prev) => prev.map((l) => (l.id === selectedLayer.id ? { ...l, saturation } : l))); }}
                        className="flex-1 accent-emerald-500" />
                    </label>
                    <label className="flex items-center gap-2">
                      <span className="w-14">Contorno</span>
                      <input type="range" min={0} max={40} value={selectedLayer.shadow ?? 0} aria-label="Contorno e brilho da camada"
                        onChange={(e) => { const shadow = Number(e.target.value); setLayers((prev) => prev.map((l) => (l.id === selectedLayer.id ? { ...l, shadow } : l))); }}
                        className="flex-1 accent-sky-400" />
                    </label>
                    <label className="flex items-center gap-2">
                      <span className="w-14">Cor/Matiz</span>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={selectedLayer.hueRotate ?? 0}
                        onChange={(e) => {
                          const hueRotate = Number(e.target.value);
                          setLayers((prev) =>
                            prev.map((l) =>
                              l.id === selectedLayer.id ? { ...l, hueRotate } : l
                            )
                          );
                        }}
                        className="flex-1 accent-emerald-500"
                      />
                    </label>
                    <label className="flex items-center gap-2">
                      <span className="w-14">Luz</span>
                      <input
                        type="range"
                        min={-60}
                        max={60}
                        value={selectedLayer.brightness ?? 0}
                        onChange={(e) => {
                          const brightness = Number(e.target.value);
                          setLayers((prev) =>
                            prev.map((l) =>
                              l.id === selectedLayer.id ? { ...l, brightness } : l
                            )
                          );
                        }}
                        className="flex-1 accent-emerald-500"
                      />
                    </label>
                    <label className="flex items-center gap-2">
                      <span className="w-14">Desfoque</span>
                      <input
                        type="range"
                        min={0}
                        max={12}
                        step={0.5}
                        value={selectedLayer.blur ?? 0}
                        onChange={(e) => {
                          const blur = Number(e.target.value);
                          setLayers((prev) =>
                            prev.map((l) => (l.id === selectedLayer.id ? { ...l, blur } : l))
                          );
                        }}
                        className="flex-1 accent-sky-400"
                      />
                    </label>
                    <label className="flex items-center gap-2">
                      <span className="w-14">Tamanho</span>
                      <input
                        type="range"
                        min={0.5}
                        max={1.8}
                        step={0.05}
                        value={selectedLayer.scale ?? 1}
                        onChange={(e) => {
                          const scale = Number(e.target.value);
                          setLayers((prev) =>
                            prev.map((l) => (l.id === selectedLayer.id ? { ...l, scale } : l))
                          );
                        }}
                        className="flex-1 accent-sky-400"
                      />
                    </label>
                    <label className="flex items-center gap-2">
                      <span className="w-14">Mover X</span>
                      <input
                        type="range"
                        min={60}
                        max={canvasSize.width - 48}
                        value={selectedLayer.x ?? Math.round(canvasSize.width / 2)}
                        onChange={(e) => {
                          const x = Number(e.target.value);
                          setLayers((prev) =>
                            prev.map((l) => (l.id === selectedLayer.id ? { ...l, x } : l))
                          );
                        }}
                        className="flex-1 accent-sky-400"
                      />
                    </label>
                    <label className="flex items-center gap-2">
                      <span className="w-14">Mover Y</span>
                      <input
                        type="range"
                        min={60}
                        max={canvasSize.height - 48}
                        value={selectedLayer.y ?? Math.round(canvasSize.height / 2)}
                        onChange={(e) => {
                          const y = Number(e.target.value);
                          setLayers((prev) =>
                            prev.map((l) => (l.id === selectedLayer.id ? { ...l, y } : l))
                          );
                        }}
                        className="flex-1 accent-sky-400"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTool === 'draw' && (
          <div className="max-w-lg mx-auto space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setDrawMode('brush')} aria-pressed={drawMode === 'brush'}
                className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${drawMode === 'brush' ? 'bg-emerald-500 text-zinc-950' : 'bg-white/6 text-zinc-200'}`}>
                <Paintbrush className="w-3.5 h-3.5" /> Pincel livre
              </button>
              <button type="button" onClick={() => setDrawMode('object')} aria-pressed={drawMode === 'object'}
                className={`min-h-[44px] px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 ${drawMode === 'object' ? 'bg-pink-400 text-zinc-950' : 'bg-pink-500/20 text-pink-100 border border-pink-400/40'}`}>
                🎯 Objeto auto
              </button>
              <button type="button" onClick={() => setDrawMode('eraser')} aria-pressed={drawMode === 'eraser'}
                className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${drawMode === 'eraser' ? 'bg-sky-400 text-zinc-950' : 'bg-white/6 text-zinc-200'}`}>
                <Eraser className="w-3.5 h-3.5" /> Borracha
              </button>
              <input type="color" value={brushColor} onChange={(e) => setBrushColor(e.target.value)}
                aria-label="Cor do pincel" className="w-11 h-11 rounded-xl bg-transparent border border-white/15 cursor-pointer" />
            </div>

            {drawMode === 'object' ? (
              <div className="rounded-2xl border border-pink-400/35 bg-pink-500/10 p-3 space-y-2.5">
                <p className="text-[11px] leading-relaxed text-pink-50">
                  <b>Pincel automático por objeto/cor:</b> toca no copo, carro, pele ou outro objeto — ele
                  seleciona a região daquela cor{safeObjectBoxes.length ? ' dentro do objeto identificado pela visão' : ''} (rosa).
                  Toca noutras partes para somar. Depois pinta só a seleção, com luz e sombra mantidas.
                </p>
                {objectSelInfo ? (
                  <p className="text-[11px] font-bold text-pink-100">
                    🎯 {objectSelInfo.label} · {Math.round(objectSelInfo.coverage * 100)}% da imagem · cor tocada {objectSelInfo.sampleHex}
                  </p>
                ) : <p className="text-[11px] text-zinc-300">Ainda sem seleção — toca dentro do objeto.</p>}
                <div className="flex flex-wrap gap-1.5">
                  {RECOLOR_PRESETS.map((c) => (
                    <button key={c.hex} type="button" disabled={!objectSelInfo || objectPaintBusy}
                      onClick={() => void handlePaintSelectedObject(c.hex)}
                      className="min-h-[40px] px-2.5 rounded-full text-[11px] font-bold border bg-white/6 text-zinc-100 border-white/12 disabled:opacity-40">
                      {c.label}
                    </button>
                  ))}
                  <button type="button" disabled={!objectSelInfo || objectPaintBusy}
                    onClick={() => void handlePaintSelectedObject(brushColor)}
                    className="min-h-[40px] px-3 rounded-full text-[11px] font-black bg-pink-400 text-zinc-950 disabled:opacity-40">
                    {objectPaintBusy ? 'A pintar…' : `Pintar com a minha cor ${brushColor}`}
                  </button>
                  {objectSelInfo && (
                    <button type="button" onClick={clearObjectSelection}
                      className="min-h-[40px] px-3 rounded-full text-[11px] font-bold bg-white/6 text-zinc-200 border border-white/12">
                      Limpar seleção
                    </button>
                  )}
                </div>
                <label className="flex items-center gap-3 text-xs text-zinc-200">
                  <span className="shrink-0">Tolerância da cor</span>
                  <input type="range" min={10} max={90} value={objectPaintTolerance}
                    onChange={(e) => setObjectPaintTolerance(Number(e.target.value))} className="flex-1 accent-pink-400" />
                  <span className="font-mono w-8 text-right">{objectPaintTolerance}</span>
                </label>
                <label className="flex items-center gap-3 text-xs text-zinc-200">
                  <span className="shrink-0">Intensidade</span>
                  <input type="range" min={15} max={100} value={Math.round(objectPaintStrength * 100)}
                    onChange={(e) => setObjectPaintStrength(Number(e.target.value) / 100)} className="flex-1 accent-pink-400" />
                  <span className="font-mono w-10 text-right">{Math.round(objectPaintStrength * 100)}%</span>
                </label>
                <p className="text-[10px] text-zinc-400">Pouca seleção? Sobe a tolerância e toca outra vez. Apanhou o fundo? Baixa a tolerância, limpa e toca de novo. Desfazer volta atrás.</p>
              </div>
            ) : (
              <>
                <p className="text-[11px] text-zinc-400">Amplia com + ou pinça; usa a mão para mover e desliga a mão para pintar com precisão.</p>
                <label className="flex items-center gap-3 text-xs text-zinc-300">
                  <span>Espessura</span>
                  <input type="range" min={2} max={32} value={brushSize}
                    onChange={(e) => setBrushSize(Number(e.target.value))} className="flex-1 accent-emerald-500" />
                  <span className="font-mono w-10 text-right">{brushSize}px</span>
                </label>
              </>
            )}
          </div>
        )}

        {activeTool === 'text' && (
          <div className="max-w-lg mx-auto space-y-2.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newTextValue}
                onChange={(e) => setNewTextValue(e.target.value)}
                placeholder="Texto a adicionar…"
                className="flex-1 min-h-[40px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs text-zinc-100"
              />
              <input
                type="color"
                value={newTextColor}
                onChange={(e) => setNewTextColor(e.target.value)}
                aria-label="Cor do texto"
                className="w-10 h-10 rounded-xl bg-transparent border border-white/15"
              />
              <button
                type="button"
                onClick={handleAddTextLayer}
                className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold"
              >
                Adicionar
              </button>
            </div>

            {selectedLayer?.type === 'text' && (
              <div className="grid grid-cols-1 min-[430px]:grid-cols-2 gap-2 text-xs text-zinc-300">
                <label className="flex items-center gap-2">
                  <span>Posição Y</span>
                  <input
                    type="range"
                    min={36}
                    max={canvasSize.height - 24}
                    value={selectedLayer.y ?? Math.round(canvasSize.height * 0.18)}
                    onChange={(e) => {
                      const y = Number(e.target.value);
                      setLayers((prev) =>
                        prev.map((l) => (l.id === selectedLayer.id ? { ...l, y } : l))
                      );
                    }}
                    className="flex-1 accent-sky-400"
                  />
                </label>
                <label className="flex items-center gap-2">
                  <span>Tamanho</span>
                  <input
                    type="range"
                    min={16}
                    max={64}
                    value={selectedLayer.fontSize ?? 32}
                    onChange={(e) => {
                      const fontSize = Number(e.target.value);
                      setLayers((prev) =>
                        prev.map((l) => (l.id === selectedLayer.id ? { ...l, fontSize } : l))
                      );
                    }}
                    className="flex-1 accent-sky-400"
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {activeTool === 'transform' && (
          <div className="max-w-lg mx-auto space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = { ...adjustments, rotation: (adjustments.rotation + 90) % 360 };
                  setAdjustments(next);
                  pushHistory(layers, next, 'Rodar 90°');
                }}
                className="min-h-[40px] px-3 rounded-xl bg-white/6 text-zinc-100 text-xs font-medium flex items-center gap-1.5"
              >
                <RotateCw className="w-3.5 h-3.5" /> Rodar 90°
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = { ...adjustments, flipH: !adjustments.flipH };
                  setAdjustments(next);
                  pushHistory(layers, next, 'Espelhar');
                }}
                className="min-h-[40px] px-3 rounded-xl bg-white/6 text-zinc-100 text-xs font-medium flex items-center gap-1.5"
              >
                <FlipHorizontal className="w-3.5 h-3.5" /> Espelhar
              </button>
              <select
                value={cropAspect}
                onChange={(e) => setCropAspect(e.target.value as '1:1' | '4:3' | '16:9')}
                className="min-h-[40px] px-2.5 rounded-xl bg-black/60 border border-white/10 text-xs text-zinc-100"
              >
                <option value="1:1">Recorte 1:1</option>
                <option value="4:3">Recorte 4:3</option>
                <option value="16:9">Recorte 16:9</option>
              </select>
              <button
                type="button"
                onClick={() => void handleApplyCrop()}
                className="min-h-[40px] px-3 rounded-xl bg-sky-500/20 text-sky-300 text-xs font-semibold flex items-center gap-1.5"
              >
                <Crop className="w-3.5 h-3.5" /> Aplicar recorte
              </button>
            </div>

          </div>
        )}
        </>)}
          </div>
        )}
      </div>

      {/* Barra de ferramentas inferior do Editor com scroll horizontal suave */}
      <nav aria-label="Ferramentas do editor" className="editor-nav border-t border-white/10 bg-[#070a09] px-2 py-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0 min-w-0 md:justify-center">
        {(
          [
            { id: 'objects', label: 'Objetos', icon: Shapes },
            { id: 'clean', label: 'Limpar', icon: WandSparkles },
            { id: 'layers', label: 'Camadas', icon: Layers },
            { id: 'draw', label: 'Pincel', icon: Paintbrush },
            { id: 'text', label: 'Texto', icon: Type },
            { id: 'adjust', label: 'Luz', icon: SlidersHorizontal },
            { id: 'effects', label: 'Efeitos', icon: Sparkles },
            { id: 'transform', label: 'Rodar/Cortar', icon: Crop },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTool === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                // mascara-sem-travar-v165: modos transitórios não vazam
                // entre abas (máscara/lasso/pan presos = aba "morta").
                setActiveTool(tab.id);
                setShowIdeas(false);
                setSheetCollapsed(false);
                setMaskMode(false);
                setLassoMode(false);
                setBgPickMode(false);
                setPanMode(false);
                pointersRef.current.clear();
                pinchRef.current = null;
                dragModeRef.current = 'none';
                isDrawingRef.current = false;
              }}
              className={`min-h-[46px] min-w-[56px] sm:min-w-[62px] px-1.5 sm:px-2 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium shrink-0 transition-colors ${
                active ? 'bg-emerald-500/18 text-emerald-300' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
