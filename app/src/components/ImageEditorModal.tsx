import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  Clock,
  Copy,
  Crop,
  Download,
  Eye,
  EyeOff,
  Hand,
  Image as ImageIcon,
  FlipHorizontal,
  Lasso,
  Layers,
  Move,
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
  Wrench,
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
import { completeContour, maskAlpha, maskCoverage, removeBackgroundWithPoof, runU2NetpMask, U2NETP_SIZE } from '../services/backgroundRemoval'; // fundo-u2netp-v148 completar-contorno-v328
import { loadLessons, loadSettings, saveLessons } from '../services/storage';
import { filesToImageLayers } from '../services/imageLayerFile'; // camadas-imagem-multiplas-v154
import { RECOLOR_PRESETS, parseRecolorPrompt, recolorDataUrl } from '../services/layerRecolor'; // editor-recolorir-camada-v160
import { lassoAreaRatio, lassoBounds, lassoLayerName, lassoVerdict } from '../services/contourLayers'; // contornos-camadas-v168
import { inpaintPixels, type CleanMode, type InpaintQuality } from '../services/cleanInpaint'; // limpar-textura-real-v169
import { clampEraseBrush, eraseCoverageVerdict, eraseStatusFor, ERASE_BRUSH_DEFAULT, ERASE_LIMIT_NOTE } from '../services/eraseObjectV471'; // apagar-objeto-v471
import { ERASE_QUALITY_DEFAULT, ERASE_QUALITY_LABELS, ERASE_SHARP_NOTE, eraseDoneNoteV474, type EraseQuality } from '../services/eraseObjectV474'; // apagar-nitido-v474
import BeforeAfterCompare from './BeforeAfterCompare'; // apagar-objeto-v471 antes/depois
import { sharpenPixels, upscalePlan, UPSCALE_NOTE } from '../services/imageUpscaleV475'; // melhorar-imagem-v475
import { applyCvLocalOp, CV_LOCAL_NOTE, CV_LOCAL_OPS, type CvLocalOp } from '../services/cvLocalV481'; // cv-local-v481
import { TEXT_STYLES, applyTextStyle, textStylePreset, type TextStyleId } from '../services/textStyles'; // estilos-texto-v169
import { BACKGROUND_PRESETS, FRAME_PRESETS, coverSize, framedScale, imageUrlToBackgroundDataUrl, isFrameLayerName, isLibraryBackgroundName, loadBackgroundLibrary, makeBackgroundDataUrl, makeFrameDataUrl, parseBackgroundLibrary, saveBackgroundLibrary, serializeBackgroundLibrary, type BackgroundLibraryItem } from '../services/backgrounds'; // fundos-biblioteca-v171
import { searchLicensedImages, triggerUnsplashDownload, type LicensedImageResult } from '../services/imageWebSearch'; // fundos-web-licenciados-v171
import { buildMarkMask, dedupeMarks, detectMarksLocal, detectMarksWithVision, type DetectedMark } from '../services/textLogoDetect'; // detetar-texto-logo-v170
import { EFFECT_CATEGORIES, GALLERY_EFFECTS, applyEffectToDataUrl, type EffectCategory, type EffectOptions, type GalleryEffect } from '../services/effectsGallery'; // efeitos-avancados-v174 // efeitos-galeria-meta-v173
import { improveSvgWithAi } from '../services/svgAi'; // efeitos-ia-v173
import { ADVANCED_DEFAULTS, applyToneAndSharpness, buildToneLut, freeCropRect, isAdvancedActive, scaleCssFilter } from '../services/advancedAdjust'; // editor-avancado-v180
import { downloadBlobExact } from '../services/exactImage';
import { inspectUpload } from '../services/uploadGuard'; // bloqueio-apk-executaveis-uploads-sandbox-v244
import { ConfirmDialog } from './ConfirmDialog';
import { favoriteStyleLesson, loadFavoriteStyles, recordFavoriteUse, removeFavoriteStyle, saveFavoriteStyles, upsertFavoriteStyle, type FavoriteStyle } from '../services/favoriteStyles'; // estilos-favoritos-v181
// sem-pincel-v167: aba de pintura manual removida a pedido do João (tudo o que lá estava foi apagado do editor).
// sem-mascara-v166: máscara de objeto removida a pedido do João (selecionava quase a imagem toda e não identificava o objeto). Ficam: objetos identificados pela visão, separar em camadas e dar nome a cada camada em Camadas.

interface ImageEditorModalProps {
  item: GalleryItem | null;
  onClose: () => void;
  onSave: (updated: GalleryItem) => void;
  // Patch só de metadados (pin/feedback/fundo): sem isto, pin/feedback
  // NÃO chamam onSave com o item antigo (apagaria edições por guardar);
  // ficam locais e entram no Guardar. App deve ligar onPatchItem.
  onPatchItem?: (id: string, patch: Partial<GalleryItem>) => void;
  onSendToDrawing?: (item: GalleryItem) => void; // cv-visivel-v482 editor->desenho
}

type EditorTool =
  | 'objects'
  | 'clean'
  | 'adjust'
  | 'cv' // cv-visivel-v482 aba propria visivel
  | 'effects'
  | 'layers'
  | 'backgrounds' // fundos-biblioteca-v171
  | 'text'
  | 'transform';

const DEFAULT_ADJUSTMENTS: ImageAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  effect: 'none',
  rotation: 0,
  flipH: false,
  ...ADVANCED_DEFAULTS, // editor-avancado-v180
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

// Rodar 90° a sério: a tela troca largura/altura e a geometria das camadas
// roda com ela (sem cortar imagem não-quadrada). adjustments.rotation fica
// só com o endireitar fino (-45..45).
export function splitRotation(rotation: number): { quarter: number; fine: number } {
  const quarter = Math.round((rotation || 0) / 90);
  return { quarter: ((quarter % 4) + 4) % 4, fine: (rotation || 0) - Math.round((rotation || 0) / 90) * 90 };
}
export function rotateSceneLayers(
  layers: EditorLayer[],
  size: { width: number; height: number },
  quarterTurns: number,
): { layers: EditorLayer[]; size: { width: number; height: number } } {
  let curLayers = layers.map((l) => ({ ...l }));
  let curSize = { ...size };
  const turns = ((quarterTurns % 4) + 4) % 4;
  for (let t = 0; t < turns; t++) {
    const { width: W, height: H } = curSize;
    curLayers = curLayers.map((l) => {
      const cx = l.x ?? W / 2; const cy = l.y ?? H / 2;
      // +90° (sentido do relógio): (x,y) -> (H-y, x); caixa local fica, roda a camada.
      return { ...l, x: Math.round(H - cy), y: Math.round(cx), rotation: ((l.rotation ?? 0) + 90) % 360 };
    });
    curSize = { width: H, height: W };
  }
  return { layers: curLayers, size: curSize };
}

export const ImageEditorModal: React.FC<ImageEditorModalProps> = ({
  item,
  onClose,
  onSave,
  onPatchItem,
  onSendToDrawing,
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
  const [lassoName, setLassoName] = useState(''); // contornos-camadas-v168: nome da camada marcada à mão (ex.: carro, copo, roda)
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
  const [cleanMode, setCleanMode] = useState<'erase' | 'inpaint' | 'bg-auto' | 'bg-pick'>('erase'); // apagar-objeto-v471
  const [eraseBrushSize, setEraseBrushSize] = useState(ERASE_BRUSH_DEFAULT);
  const [eraseHasMask, setEraseHasMask] = useState(false);
  const [eraseBusy, setEraseBusy] = useState(false);
  const [eraseQuality, setEraseQuality] = useState<EraseQuality>(ERASE_QUALITY_DEFAULT); // apagar-nitido-v474
  const [eraseCompare, setEraseCompare] = useState<{ before: string; after: string } | null>(null);
  const [cleanBrushSize, setCleanBrushSize] = useState(14);
  const [cleanQuality, setCleanQuality] = useState<CleanMode>('texture'); // limpar-textura-real-v169: textura real sem blur (predefinido) vs fundo liso
  // detetar-texto-logo-v170: candidatas a texto/logo pequeno (prévia + escolha)
  const [detectedMarks, setDetectedMarks] = useState<DetectedMark[]>([]);
  const [selectedMarkIds, setSelectedMarkIds] = useState<string[]>([]);
  const [markBusy, setMarkBusy] = useState(false);
  const [bgTolerance, setBgTolerance] = useState(() => { const prev = item?.bgRemovalFeedback; if (prev?.vote === 'nok' && prev.note?.includes('sobrou')) return Math.min(110, (prev.tolerance || 46) + 18); if (prev?.vote === 'nok' && prev.note?.includes('cortou')) return Math.max(12, (prev.tolerance || 46) - 16); return prev?.tolerance || 46; }); // feedback-fundo-v144

  // Texto
  const [newTextValue, setNewTextValue] = useState('Space Memory');
  const [newTextColor, setNewTextColor] = useState('#ffffff');
  const [newTextStyle, setNewTextStyle] = useState<TextStyleId>('normal'); // estilos-texto-v169
  // fundos-biblioteca-v171
  const [bgFrameMode, setBgFrameMode] = useState(true);
  const [bgCustomA, setBgCustomA] = useState('#022c22');
  const [bgCustomB, setBgCustomB] = useState('#10b981');
  const [frameColor, setFrameColor] = useState('#ffffff');
  const [frameThickness, setFrameThickness] = useState(3);
  const [bgLibrary, setBgLibrary] = useState<BackgroundLibraryItem[]>(() => loadBackgroundLibrary());
  const [bgWebQuery, setBgWebQuery] = useState('praia por do sol');
  const [bgWebResults, setBgWebResults] = useState<LicensedImageResult[]>([]);
  const [bgBusy, setBgBusy] = useState(false);
  const [effectCategory, setEffectCategory] = useState<EffectCategory>('para-ti'); // efeitos-galeria-meta-v173
  const [effectIntensity, setEffectIntensity] = useState(100);
  const [effectOpts, setEffectOpts] = useState<Required<Omit<EffectOptions, 'intensity'>>>({ light: 0, contrast: 0, saturation: 0, warmth: 0, split: 0.5 }); // efeitos-avancados-v174
  const [effectBusy, setEffectBusy] = useState('');
  const [upscaleBusy, setUpscaleBusy] = useState(false); // editor-hooks-310-v480: hook no topo, nunca depois do return null
  const [aiEffectSvg, setAiEffectSvg] = useState('');
  // estilos-favoritos-v181: receitas guardadas (efeito+opções+ajustes) e
  // último efeito aplicado, para avaliar 👍/👎 e guardar como favorito.
  const [favoriteStyles, setFavoriteStyles] = useState<FavoriteStyle[]>(() => loadFavoriteStyles());
  const [favoriteName, setFavoriteName] = useState('');
  const [lastAppliedEffect, setLastAppliedEffect] = useState<{ effect: GalleryEffect; intensity: number; opts: Required<Omit<EffectOptions, 'intensity'>> } | null>(null);
  const [cropAspect, setCropAspect] = useState<'1:1' | '4:3' | '16:9' | '9:16' | '4:5' | '3:4'>('1:1'); // auditoria-abas-v168
  // editor-avancado-v180: recorte livre (cortar % de cada lado, prévia na imagem)
  const [cropMode, setCropMode] = useState<'aspect' | 'free'>('aspect');
  const [freeCrop, setFreeCrop] = useState({ left: 10, top: 10, right: 10, bottom: 10 });

  // Linha do tempo / histórico
  const [history, setHistory] = useState<HistorySnapshot[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [timelineOpen, setTimelineOpen] = useState(false); const [helpOpen,setHelpOpen]=useState(false); // v254 Ajuda imagem editor-ajuda-v473 // editor-espacoso-v140: fechada por defeito
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [markFrame, setMarkFrame] = useState<{ layerId: string; cx: number; cy: number; w: number; h: number; rot: number; flip: boolean } | null>(null);
  const historyRef = useRef<HistorySnapshot[]>([]);
  const historyIndexRef = useRef(-1);
  const initialSignatureRef = useRef('');
  const dragStartPosRef = useRef<{ id: string; x?: number; y?: number } | null>(null);
  const applyingBgRef = useRef(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasSizeRef = useRef(canvasSize); canvasSizeRef.current = canvasSize;
  const inpaintMaskRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const dragModeRef = useRef<'none' | 'inpaint' | 'move' | 'lasso' | 'pan'>('none');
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
  const renderTokenRef = useRef(0); // editor-render-sem-travar-v164
  const renderQueuedRef = useRef(false); // editor-render-sem-travar-v164: pedido pendente (dirty)
  const renderBusyRef = useRef(false); // mascara-sem-travar-v165: um render de cada vez
  const lassoRafRef = useRef(0); // mascara-sem-travar-v165: pontos do lasso por frame
  const lassoPointsRef = useRef<Array<{ x: number; y: number }>>([]); // mascara-sem-travar-v165

  // Histórico via refs: pushes seguidos no mesmo tick não se apagam uns aos
  // outros com closures antigas de history/historyIndex.
  const pushHistory = useCallback(
    (nextLayers: EditorLayer[], nextAdj: ImageAdjustments, label: string, size?: { width: number; height: number }) => {
      const updated = [
        ...historyRef.current.slice(0, historyIndexRef.current + 1),
        { label, timestamp: Date.now(), layers: nextLayers.map((l) => ({ ...l })), adjustments: { ...nextAdj }, canvasSize: { ...(size || canvasSizeRef.current) } },
      ].slice(-12); // historico-leve-v143
      historyRef.current = updated;
      historyIndexRef.current = updated.length - 1;
      setHistory(updated);
      setHistoryIndex(updated.length - 1);
    },
    []
  );

  useEffect(() => {
    if (!item) return;
    setPinned(!!item.pinned); setFeedback(item.feedback); setMetaStatus('');
    setBgFeedbackSaved(item.bgRemovalFeedback); setPendingBgFeedback(null);
    setDetectedMarks([]); setSelectedMarkIds([]); setMarkFrame(null);
    setCloseConfirmOpen(false); setDetectedBg(null); setPickedBgPoint(undefined);
    initialSignatureRef.current = '';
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


    const clampAdj=(v:any,min:number,max:number,d:number)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):d;};
    const rawAdj0 = item.adjustments ? { ...item.adjustments } : { ...DEFAULT_ADJUSTMENTS };
    // v253 editor nao abre preto: ajustes guardados extremos sao limitados
    const rawAdj = { ...rawAdj0, brightness:clampAdj(rawAdj0.brightness,-70,90,0), contrast:clampAdj(rawAdj0.contrast,-70,90,0), saturation:clampAdj(rawAdj0.saturation,-90,120,0) };
    // Rotação guardada em quartos de volta entra na geometria/tela ao abrir
    // (antes rodava dentro da mesma tela e cortava imagens não-quadradas).
    const { quarter: initQuarter, fine: initFine } = splitRotation(rawAdj.rotation || 0);
    const initAdj = { ...rawAdj, rotation: initFine };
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
      // v253 base visivel: primeira camada raster nunca invisivel/transparente/multiply
      const baseRaster = scaled.find((l) => l.dataUrl && l.type !== 'paint');
      if (baseRaster) { baseRaster.visible = true; if (!(baseRaster.opacity > 0.05)) baseRaster.opacity = 1; if (baseRaster.blendMode === 'multiply') baseRaster.blendMode = 'source-over' as BlendMode; }
      else scaled.unshift({ id:`layer_base_${item.id}`, name:'Imagem base', type:'image', visible:true, opacity:1, blendMode:'source-over' as BlendMode, dataUrl:item.imageUrl, x:Math.round(size.width/2), y:Math.round(size.height/2), width:size.width, height:size.height });
      const rotated = rotateSceneLayers(scaled, size, initQuarter);
      setCanvasSize(rotated.size);
      setLayers(rotated.layers);
      latestLayersRef.current = rotated.layers;
      const baseSnap = [{ label: 'Base', timestamp: Date.now(), layers: rotated.layers.map((l) => ({ ...l })), adjustments: { ...initAdj }, canvasSize: { ...rotated.size } }];
      historyRef.current = baseSnap; historyIndexRef.current = 0;
      setHistory(baseSnap);
      setHistoryIndex(0);
      initialSignatureRef.current = JSON.stringify({
        scene: { layers: rotated.layers, adjustments: initAdj, size: rotated.size },
        meta: { pinned: !!item.pinned, feedback: item.feedback, bg: item.bgRemovalFeedback?.at || 0 },
      });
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
    setBgPickMode(false); // sem-mascara-v166: modos não vazam entre imagens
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

  const cacheImage = (src: string, img: HTMLImageElement) => {
    const cache = imageCacheRef.current;
    cache.delete(src); cache.set(src, img);
    // LRU com teto: 24 imagens e ~24M de caracteres de chave (dataUrls).
    let keyChars = 0; for (const k of cache.keys()) keyChars += k.length;
    while (cache.size > 24 || keyChars > 24_000_000) {
      const oldest = cache.keys().next().value as string | undefined;
      if (!oldest || oldest === src) break;
      keyChars -= oldest.length; cache.delete(oldest);
    }
  };
  const loadImage = async (src: string): Promise<HTMLImageElement> => {
    const cached = imageCacheRef.current.get(src);
    if (cached && cached.complete) { cacheImage(src, cached); return cached; }

    try {
      return await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          cacheImage(src, img);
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
            cacheImage(src, img);
            resolve(img);
          };
          img.onerror = reject;
          img.src = objUrl;
        });
      } catch {
        return await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            cacheImage(src, img);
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
    async (targetCanvas: HTMLCanvasElement, showSelectionOverlay: boolean, adjOverride?: ImageAdjustments) => {
      const adj = adjOverride ?? adjustments;
      const ctx = targetCanvas.getContext('2d');
      if (!ctx) return;

      const w = targetCanvas.width;
      const h = targetCanvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      // editor-avancado-v180: o xadrez da prévia entra DEPOIS, por trás
      // (destination-over), para curvas/nitidez só mexerem na imagem.

      const b = 100 + adj.brightness;
      const c = 100 + adj.contrast;
      const s = 100 + adj.saturation;
      let effectFilter = '';
      if (adj.effect === 'grayscale') effectFilter = 'grayscale(100%)';
      else if (adj.effect === 'sepia') effectFilter = 'sepia(85%)';
      else if (adj.effect === 'invert') effectFilter = 'invert(100%)';
      else if (adj.effect === 'blur') effectFilter = 'blur(2.5px)';
      else if (adj.effect === 'vivid') effectFilter = 'saturate(165%) contrast(112%)';
      else if (adj.effect === 'warm') effectFilter = 'sepia(38%) saturate(128%) hue-rotate(-8deg) brightness(104%)';
      else if (adj.effect === 'cool') effectFilter = 'hue-rotate(14deg) saturate(108%) brightness(102%) contrast(106%)';
      else if (adj.effect === 'noir') effectFilter = 'grayscale(100%) contrast(138%) brightness(96%)';
      else if (adj.effect === 'pastel') effectFilter = 'saturate(68%) contrast(90%) brightness(108%)';
      else if (adj.effect === 'dramatic') effectFilter = 'contrast(132%) saturate(118%) brightness(94%)';
      else if (adj.effect === 'fade') effectFilter = 'contrast(82%) saturate(76%) brightness(110%) sepia(16%)';
      else if (adj.effect === 'neon') effectFilter = 'saturate(190%) contrast(122%) hue-rotate(-12deg)';
      // editor-avancado-v180: intensidade do filtro rápido (0..100%)
      effectFilter = scaleCssFilter(effectFilter, adj.effectIntensity ?? 100);

      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate((adj.rotation * Math.PI) / 180);
      ctx.scale(adj.flipH ? -1 : 1, 1);
      ctx.translate(-w / 2, -h / 2);

      ctx.filter = `brightness(${b}%) contrast(${c}%) saturate(${s}%) ${effectFilter}`.trim();

      let drawnLayers = 0; // v253
      for (const layer of layers) {
        if (!layer.visible) continue;
        ctx.save();
        ctx.globalAlpha = layer.opacity;
        ctx.globalCompositeOperation = layer.blendMode;

        const lb = 100 + adj.brightness + (layer.brightness ?? 0);
        const lc = 100 + adj.contrast + (layer.contrast ?? 0);
        const ls = 100 + adj.saturation + (layer.saturation ?? 0);
        const lHue = layer.hueRotate ?? 0;
        const lBlur = layer.blur ?? 0;
        const layerFilterParts = [
          `brightness(${Math.max(10, lb)}%)`,
          `contrast(${Math.max(10, lc)}%)`,
          `saturate(${Math.max(0, ls)}%)`,
        ];
        if (lHue !== 0) layerFilterParts.push(`hue-rotate(${lHue}deg)`);
        const temp = adj.temperature ?? 0; // auditoria-abas-v168
        if (temp > 0) layerFilterParts.push(`sepia(${Math.min(45, temp)}%)`);
        else if (temp < 0) layerFilterParts.push(`hue-rotate(${Math.max(-18, temp * 0.36)}deg) saturate(104%)`);
        if (lBlur > 0) layerFilterParts.push(`blur(${lBlur}px)`);
        if (effectFilter) layerFilterParts.push(effectFilter);
        ctx.filter = layerFilterParts.join(' ');

        if ((layer.shadow ?? 0) > 0 && layer.type !== 'text') { ctx.shadowColor = layer.tintColor || 'rgba(0,0,0,0.85)'; ctx.shadowBlur = layer.shadow ?? 0; }
        if ((layer.type === 'image' || layer.type === 'paint') && layer.dataUrl) {
          try {
            const img = await loadImage(await layerSourceUrl(layer));
            const lScale = layer.scale ?? 1;
            // Camada de pintura antiga guardada é tela inteira; imagem sem tamanho = tela inteira.
            const fit = Math.min(w / Math.max(1, img.naturalWidth), h / Math.max(1, img.naturalHeight));
            const lw = layer.type === 'paint' ? w : (layer.width ?? img.naturalWidth * fit) * lScale;
            const lh = layer.type === 'paint' ? h : (layer.height ?? img.naturalHeight * fit) * lScale;
            const cx = layer.type === 'paint' ? w / 2 : layer.x ?? w / 2;
            const cy = layer.type === 'paint' ? h / 2 : layer.y ?? h / 2;
            const rot = ((layer.rotation ?? 0) * Math.PI) / 180;
            ctx.translate(cx, cy); ctx.rotate(rot); if (layer.flipH) ctx.scale(-1, 1);
            ctx.drawImage(img, -lw / 2, -lh / 2, lw, lh); drawnLayers++;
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
            ctx.drawImage(img, -ow / 2, -oh / 2, ow, oh); drawnLayers++;
          } catch {
            // Ignora falha
          }
        } else if (layer.type === 'text' && layer.text) {
          // estilos-texto-v169: clássico/neon/ouro/3D/caixa/cinema/retro…
          const size = layer.fontSize ?? 32;
          const preset = textStylePreset(layer.textStyle);
          const shown = preset.uppercase ? layer.text.toUpperCase() : layer.text;
          ctx.font = `${layer.fontStyle === 'italic' ? 'italic ' : ''}${layer.fontWeight ?? 700} ${size}px ${layer.fontFamily || '"Plus Jakarta Sans", sans-serif'}`;
          try { (ctx as unknown as { letterSpacing: string }).letterSpacing = `${layer.letterSpacing ?? 0}px`; } catch { /* navegador sem letterSpacing */ }
          ctx.textAlign = layer.textAlign || 'center';
          ctx.textBaseline = 'middle';
          const tx = layer.x ?? w / 2;
          const ty = layer.y ?? h / 2;
          const rot = ((layer.rotation ?? 0) * Math.PI) / 180;
          ctx.save();
          ctx.translate(tx, ty); if (rot !== 0) ctx.rotate(rot);
          const textW = ctx.measureText(shown).width;
          const anchorX = ctx.textAlign === 'left' ? 0 : ctx.textAlign === 'right' ? -textW : -textW / 2;
          if (layer.textStyle === 'caixa') {
            const padX = size * 0.45, padY = size * 0.32;
            ctx.fillStyle = 'rgba(0,0,0,0.72)';
            ctx.beginPath();
            ctx.roundRect(anchorX - padX, -size / 2 - padY, textW + padX * 2, size + padY * 2, size * 0.28);
            ctx.fill();
          }
          if (layer.textStyle === 'sombra3d') {
            ctx.fillStyle = 'rgba(0,0,0,0.85)';
            for (let d = Math.max(2, size * 0.14); d >= 1; d -= 1) ctx.fillText(shown, d, d);
          }
          if (layer.textStyle === 'retro') { ctx.fillStyle = '#b45309'; ctx.fillText(shown, size * 0.07, size * 0.07); }
          if (layer.textStyle === 'neon') { ctx.shadowColor = layer.color || '#22d3ee'; ctx.shadowBlur = size * 0.55; }
          else if (layer.textStyle === 'ouro') { ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = size * 0.12; ctx.shadowOffsetY = 2; }
          const drawOutline = layer.textOutline !== false;
          if (drawOutline) {
            ctx.lineWidth = layer.textStyle === 'contorno' ? Math.max(5, size * 0.24) : Math.max(3, size * 0.14);
            ctx.strokeStyle = layer.textStyle === 'contorno' ? '#111827' : 'rgba(0,0,0,0.78)';
            ctx.lineJoin = 'round';
            ctx.strokeText(shown, 0, 0);
          }
          if (layer.textStyle === 'ouro') {
            const grad = ctx.createLinearGradient(0, -size / 2, 0, size / 2);
            grad.addColorStop(0, '#fef3c7'); grad.addColorStop(0.45, '#f59e0b'); grad.addColorStop(1, '#92400e');
            ctx.fillStyle = grad;
          } else ctx.fillStyle = layer.color || '#ffffff';
          ctx.fillText(shown, 0, 0);
          if (layer.textStyle === 'neon') ctx.fillText(shown, 0, 0); // reforça o brilho
          ctx.restore();
        }

        ctx.restore();
      }

      ctx.restore();
      if (drawnLayers === 0 && item?.imageUrl) { // v253 fallback visivel, nunca preto silencioso
        try { const img = await loadImage(item!.imageUrl); const fit = Math.min(w / Math.max(1, img.naturalWidth), h / Math.max(1, img.naturalHeight));
          ctx.drawImage(img, (w - img.naturalWidth * fit) / 2, (h - img.naturalHeight * fit) / 2, img.naturalWidth * fit, img.naturalHeight * fit);
        } catch { ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#991b1b'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('Não consegui carregar esta imagem.', w / 2, h / 2 - 12); ctx.font = '16px sans-serif'; ctx.fillText('Fecha e volta a abrir, ou importa outra vez.', w / 2, h / 2 + 18); }
      }

      // editor-avancado-v180: curvas/níveis + nitidez real sobre a cena
      // composta (prévia e Guardar/PNG/JPG saem iguais).
      if (isAdvancedActive(adjustments)) {
        try {
          const imgData = ctx.getImageData(0, 0, w, h);
          applyToneAndSharpness(imgData.data, w, h, adjustments);
          ctx.putImageData(imgData, 0, 0);
        } catch { /* sem leitura de píxeis (CORS): mantém a cena como está */ }
      }
      // Padrão discreto só na prévia, por trás da imagem (nunca no exportado)
      if (showSelectionOverlay) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-over';
        const tile = 16;
        for (let y = 0; y < h; y += tile) {
          for (let x = 0; x < w; x += tile) {
            ctx.fillStyle = (x / tile + y / tile) % 2 === 0 ? '#e5e7eb' : '#cbd5e1'; // v253 xadrez claro: transparente nao parece preto
            ctx.fillRect(x, y, tile, tile);
          }
        }
        ctx.restore();
      }

      if (adj.effect === 'vignette') {
        const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.72);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, `rgba(0,0,0,${(0.68 * (adj.effectIntensity ?? 100)) / 100})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Guia visual não destrutiva volta do objeto/texto selecionado para facilitar mover/editar
      if (showSelectionOverlay && activeTool !== 'clean') {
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
          ctx.rotate((adj.rotation * Math.PI) / 180);
          ctx.scale(adj.flipH ? -1 : 1, 1);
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
            ctx.rotate((adj.rotation * Math.PI) / 180);
            ctx.scale(adj.flipH ? -1 : 1, 1);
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


      // editor-avancado-v180: prévia do recorte livre (retângulo + fora escuro)
      if (showSelectionOverlay && activeTool === 'transform' && cropMode === 'free') {
        const r = freeCropRect(w, h, freeCrop.left, freeCrop.top, freeCrop.right, freeCrop.bottom);
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.62)';
        ctx.fillRect(0, 0, w, r.sy); ctx.fillRect(0, r.sy + r.ch, w, h - r.sy - r.ch);
        ctx.fillRect(0, r.sy, r.sx, r.ch); ctx.fillRect(r.sx + r.cw, r.sy, w - r.sx - r.cw, r.ch);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = Math.max(2, w / 320);
        ctx.strokeRect(r.sx, r.sy, r.cw, r.ch);
        ctx.fillStyle = '#38bdf8';
        const hs = Math.max(7, w / 90);
        for (const [hx, hy] of [[r.sx, r.sy], [r.sx + r.cw, r.sy], [r.sx, r.sy + r.ch], [r.sx + r.cw, r.sy + r.ch]]) ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs);
        ctx.restore();
      }

      // detetar-texto-logo-v170: caixas das marcas detetadas (só prévia;
      // verde = selecionada para apagar, âmbar = candidata por confirmar)
      if (showSelectionOverlay && activeTool === 'clean' && detectedMarks.length) {
        ctx.save();
        ctx.lineWidth = Math.max(2, w / 320);
        ctx.setLineDash([10, 6]);
        ctx.font = `bold ${Math.max(13, Math.round(w / 42))}px sans-serif`;
        for (const mark of detectedMarks) {
          const selected = selectedMarkIds.includes(mark.id);
          // Caixas vivem no espaço local da camada alvo (markFrame).
          const mf = markFrame;
          let bx = mark.box.x * w, by = mark.box.y * h, bw = mark.box.w * w, bh = mark.box.h * h;
          if (mf) {
            const rad = (mf.rot * Math.PI) / 180;
            let lx = (mark.box.x + mark.box.w / 2 - 0.5) * mf.w;
            const ly = (mark.box.y + mark.box.h / 2 - 0.5) * mf.h;
            if (mf.flip) lx = -lx;
            const ccx = mf.cx + lx * Math.cos(rad) - ly * Math.sin(rad);
            const ccy = mf.cy + lx * Math.sin(rad) + ly * Math.cos(rad);
            const swap = Math.abs(Math.sin(rad)) > Math.abs(Math.cos(rad));
            bw = (swap ? mark.box.h * mf.h : mark.box.w * mf.w);
            bh = (swap ? mark.box.w * mf.w : mark.box.h * mf.h);
            bx = ccx - bw / 2; by = ccy - bh / 2;
          }
          ctx.strokeStyle = selected ? '#10b981' : '#f59e0b';
          ctx.fillStyle = selected ? 'rgba(16,185,129,0.14)' : 'rgba(245,158,11,0.12)';
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeRect(bx, by, bw, bh);
          const tag = `${selected ? '✓ ' : ''}${mark.label}`;
          const tw = Math.min(bw + 80, ctx.measureText(tag).width + 12);
          const ty = by > 26 ? by - 24 : by + bh + 4;
          ctx.setLineDash([]);
          ctx.fillStyle = selected ? '#065f46' : '#92400e';
          ctx.fillRect(bx, ty, tw, 22);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(tag, bx + 6, ty + 16, tw - 10);
          ctx.setLineDash([10, 6]);
        }
        ctx.restore();
      }

      // Mostra máscara de borracha mágica enquanto o utilizador passa o dedo
      if (
        showSelectionOverlay &&
        activeTool === 'clean' &&
        (cleanMode === 'inpaint' || cleanMode === 'erase') &&
        inpaintMaskRef.current &&
        (isDrawingRef.current || (cleanMode === 'erase' && eraseHasMask))
      ) {
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.drawImage(inpaintMaskRef.current, 0, 0, w, h);
        ctx.restore();
      }
    },
    [activeLayerId, activeTool, adjustments, cleanMode, layers, lassoPoints, showObjectOutline, detectedMarks, selectedMarkIds, cropMode, freeCrop, markFrame, eraseHasMask]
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

  const canUndo = historyIndex > 0 || eraseHasMask; // desfazer-ao-pintar-v473
  const canRedo = historyIndex < history.length - 1;

  const jumpToHistory = (index: number) => {
    const snap = history[index];
    if (!snap) return;
    setLayers(snap.layers.map((l) => ({ ...l })));
    setAdjustments({ ...snap.adjustments });
    if (snap.canvasSize) setCanvasSize({ ...snap.canvasSize });
    historyIndexRef.current = index;
    setHistoryIndex(index);
  };

  const rotateSceneBy = (degrees: number, nextAdj: ImageAdjustments, label: string) => {
    const quarter = Math.round(degrees / 90);
    const rotated = rotateSceneLayers(latestLayersRef.current, canvasSize, quarter);
    const adj = { ...nextAdj, rotation: splitRotation(nextAdj.rotation || 0).fine };
    setCanvasSize(rotated.size);
    setLayers(rotated.layers);
    setAdjustments(adj);
    pushHistory(rotated.layers, adj, label, rotated.size);
    setObjectStatus(`Rodado ${degrees}° — tela agora ${rotated.size.width}×${rotated.size.height}, sem cortar.`);
  };

  const getTargetImageLayer = (): EditorLayer | undefined => getTargetImageLayerIn(layers);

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


  // Alvo = camada SELECIONADA (imagem/objeto), nunca "a que se chama fundo":
  // renomear camadas não pode mudar o que as ferramentas apagam. Sem seleção
  // raster, a primeira imagem visível (a de trás na pilha).
  const getTargetImageLayerIn = (sourceLayers: EditorLayer[]): EditorLayer | undefined => {
    const sel = sourceLayers.find((l) => l.id === activeLayerId && (l.type === 'image' || l.type === 'object') && l.dataUrl);
    if (sel) return sel;
    return sourceLayers.find((l) => l.visible && l.type === 'image' && l.dataUrl)
      || sourceLayers.find((l) => (l.type === 'image' || l.type === 'object') && l.dataUrl);
  };

  // Geometria local da camada: as ferramentas de píxeis trabalham no espaço
  // da camada e só trocam o dataUrl — posição/tamanho/rotação/flip/opacidade
  // ficam exatamente como estavam (antes tudo era esticado p/ tela inteira).
  const layerBoxOf = (layer: EditorLayer, natural?: { width: number; height: number }) => {
    const sc = layer.scale ?? 1;
    const fit = natural ? Math.min(canvasSize.width / Math.max(1, natural.width), canvasSize.height / Math.max(1, natural.height)) : 1;
    return {
      cx: layer.x ?? canvasSize.width / 2,
      cy: layer.y ?? canvasSize.height / 2,
      w: Math.max(1, (layer.width ?? (natural ? natural.width * fit : canvasSize.width)) * sc),
      h: Math.max(1, (layer.height ?? (natural ? natural.height * fit : canvasSize.height)) * sc),
      rot: layer.rotation ?? 0,
      flip: !!layer.flipH,
    };
  };
  const renderTargetLocal = async (target: EditorLayer, maxSide = 1536) => {
    const img = await loadImage(target.dataUrl || '');
    const box = layerBoxOf(target, { width: img.naturalWidth, height: img.naturalHeight });
    const k = Math.min(1, maxSide / Math.max(box.w, box.h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(8, Math.round(box.w * k));
    canvas.height = Math.max(8, Math.round(box.h * k));
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { canvas, ctx, box, img };
  };
  const canvasPointToLocal = (pt: { x: number; y: number }, box: ReturnType<typeof layerBoxOf>, localW: number, localH: number) => {
    const rad = -(box.rot * Math.PI) / 180;
    const dx = pt.x - box.cx; const dy = pt.y - box.cy;
    let lx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
    if (box.flip) lx = -lx;
    return { x: (lx / box.w + 0.5) * localW, y: (ly / box.h + 0.5) * localH };
  };
  const canvasBoxToLocal = (b: { x: number; y: number; w: number; h: number }, box: ReturnType<typeof layerBoxOf>) => {
    const corners = [
      { x: b.x * canvasSize.width, y: b.y * canvasSize.height },
      { x: (b.x + b.w) * canvasSize.width, y: b.y * canvasSize.height },
      { x: b.x * canvasSize.width, y: (b.y + b.h) * canvasSize.height },
      { x: (b.x + b.w) * canvasSize.width, y: (b.y + b.h) * canvasSize.height },
    ].map((pt) => canvasPointToLocal(pt, box, 1, 1));
    const xs = corners.map((c) => c.x); const ys = corners.map((c) => c.y);
    const x = Math.max(0, Math.min(...xs)); const y = Math.max(0, Math.min(...ys));
    return { x, y, w: Math.max(0, Math.min(1, Math.max(...xs)) - x), h: Math.max(0, Math.min(1, Math.max(...ys)) - y) };
  };
  const maskCanvasToLocal = (mask: HTMLCanvasElement, box: ReturnType<typeof layerBoxOf>, localW: number, localH: number) => {
    const out = document.createElement('canvas'); out.width = localW; out.height = localH;
    const ctx = out.getContext('2d')!;
    ctx.translate(localW / 2, localH / 2);
    ctx.scale((localW / box.w) * (box.flip ? -1 : 1), localH / box.h);
    ctx.rotate(-(box.rot * Math.PI) / 180);
    ctx.translate(-box.cx, -box.cy);
    ctx.drawImage(mask, 0, 0);
    return out;
  };


  // Substituir só as camadas consumidas pela separação, no lugar da primeira,
  // preservando ocultas e as outras (texto/pintura/objetos não recriados).
  const replaceConsumedLayers = (source: EditorLayer[], replacement: EditorLayer[], consumed: (l: EditorLayer) => boolean): EditorLayer[] => {
    const next: EditorLayer[] = [];
    let inserted = false;
    for (const l of source) {
      if (consumed(l)) { if (!inserted) { next.push(...replacement); inserted = true; } continue; }
      next.push(l);
    }
    if (!inserted) next.unshift(...replacement);
    return next;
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
    // Espaço local da camada selecionada (≤1024px): geometria preservada.
    const { canvas: off, ctx: octx, box } = await renderTargetLocal(target, 1024);
    const imgData = octx.getImageData(0, 0, off.width, off.height);
    const localSample = samplePoint ? canvasPointToLocal(samplePoint, box, off.width, off.height) : undefined;
    let color = hexToRgb(colorHex || pickedBgColor);
    if (localSample && !colorHex) {
      const sx = Math.min(off.width - 1, Math.max(0, Math.floor(localSample.x)));
      const sy = Math.min(off.height - 1, Math.max(0, Math.floor(localSample.y)));
      const ix = (sy * off.width + sx) * 4;
      color = { r: imgData.data[ix], g: imgData.data[ix + 1], b: imgData.data[ix + 2] };
    }
    const { coverage, residualRemoved } = removeConnectedColorBackground(imgData.data, off.width, off.height, {
      color,
      tolerance: bgTolerance,
      seedPoint: localSample,
      protectBox: identifiedSubject && (identifiedSubject.confidence || 0) >= 0.5 ? canvasBoxToLocal(identifiedSubject.box, box) : undefined,
    });
    if (coverage < 0.003 || coverage > 0.93) return { nextLayers: sourceLayers, changed: false, coverage };
    octx.putImageData(imgData, 0, 0);
    const nextDataUrl = off.toDataURL('image/png');
    const nextLayers = sourceLayers.map((l) => (l.id === target.id ? { ...l, dataUrl: nextDataUrl } : l));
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


  /**
   * Executa inpainting por difusão de vizinhos sobre uma máscara numa lista de camadas.
   */
  const computeInpaintedLayers = async (
    sourceLayers: EditorLayer[],
    maskCanvas: HTMLCanvasElement,
    opts?: { mode?: CleanMode; quality?: InpaintQuality }
  ): Promise<{ nextLayers: EditorLayer[]; changed: boolean; coverage?: number; complex?: boolean; diffusionFilled?: number; smoothFast?: boolean }> => {
    // limpar-textura-real-v169 + geometria: inpaint no espaço local da
    // camada selecionada; a máscara (espaço da tela) é transformada para lá.
    const target = getTargetImageLayerIn(sourceLayers);
    if (!target?.dataUrl) return { nextLayers: sourceLayers, changed: false };
    const { canvas: work, ctx: wctx, box } = await renderTargetLocal(target, 1536);
    const w = work.width, h = work.height;
    const imgData = wctx.getImageData(0, 0, w, h);
    const maskLocal = maskCanvasToLocal(maskCanvas, box, w, h);
    const maskData = maskLocal.getContext('2d')!.getImageData(0, 0, w, h).data;
    const mask = new Uint8Array(w * h);
    let maskedCount = 0;
    for (let i = 0; i < w * h; i++) if (maskData[i * 4 + 3] > 20) { mask[i] = 1; maskedCount++; }
    if (maskedCount === 0) return { nextLayers: sourceLayers, changed: false };
    const stats = await inpaintPixels(imgData.data, w, h, mask, opts?.mode ?? cleanQuality, { quality: opts?.quality }); // apagar-nitido-v474
    wctx.putImageData(imgData, 0, 0);
    const mctx = maskCanvas.getContext('2d');
    if (mctx) mctx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    const nextLayers = sourceLayers.map((l) => (l.id === target.id ? { ...l, dataUrl: work.toDataURL('image/png') } : l));
    return { nextLayers, changed: stats.filled > 0, coverage: stats.coverage, complex: stats.complex, diffusionFilled: stats.diffusionFilled, smoothFast: stats.smoothFast };
  };

  /**
   * Limpa textos, logos ou marcas pintadas pelo utilizador usando difusão de pixels vizinhos (inpainting).
   */
  const applyInpaintRemoval = async () => {
    const maskCanvas = inpaintMaskRef.current;
    if (!maskCanvas) return;
    setObjectStatus(cleanQuality === 'texture' ? 'A limpar com textura real (sem blur)…' : 'A limpar fundo liso…');
    await yieldToPaint();
    try {
      const { nextLayers, changed, coverage } = await computeInpaintedLayers(layers, maskCanvas);
      if (!changed) { setObjectStatus('Nada limpo — passa o dedo só por cima das letras/logo.'); return; }
      setLayers(nextLayers);
      pushHistory(nextLayers, adjustments, 'Limpar texto/logo');
      setObjectStatus((coverage ?? 0) > 0.18 ? 'Limpo, mas a zona era grande: se vires textura repetida, desfaz e marca só as letras com pincel menor. Desfazer volta atrás.' : '✓ Limpo com textura real do fundo vizinho, sem blur. Desfazer volta atrás.');
    } catch (err) { failStatus('Limpar texto/logo falhou', err); }
  };

  // melhorar-imagem-v475 (hook upscaleBusy movido para o topo, v480): ampliar 2x local + detalhe, sem quota nem IA
  // generativa. Honesto na nota: não inventa conteúdo novo.
  const handleUpscaleImage = async () => {
    const target = getTargetImageLayerIn(layers);
    if (!target?.dataUrl || upscaleBusy) { setNaturalStatus('Abre uma imagem primeiro.'); return; }
    setUpscaleBusy(true); setNaturalStatus('A melhorar a imagem no aparelho…');
    await yieldToPaint();
    try {
      const img = await loadImage(target.dataUrl);
      const plan = upscalePlan(img.naturalWidth, img.naturalHeight);
      const out = document.createElement('canvas'); out.width = plan.width; out.height = plan.height;
      const ctx = out.getContext('2d')!;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, plan.width, plan.height);
      const data = ctx.getImageData(0, 0, plan.width, plan.height);
      sharpenPixels(data.data, plan.width, plan.height, plan.alreadyBig ? 0.3 : 0.35);
      ctx.putImageData(data, 0, 0);
      const nextLayers = layers.map((l) => (l.id === target.id ? { ...l, dataUrl: out.toDataURL('image/png') } : l));
      setLayers(nextLayers);
      pushHistory(nextLayers, adjustments, plan.alreadyBig ? 'Melhorar detalhe' : 'Melhorar imagem 2×');
      setNaturalStatus(plan.alreadyBig
        ? `✓ Já estava grande (${plan.width}×${plan.height}): detalhe reforçado. ${UPSCALE_NOTE} Desfazer volta atrás.`
        : `✓ Imagem melhorada: ${img.naturalWidth}×${img.naturalHeight} → ${plan.width}×${plan.height}. ${UPSCALE_NOTE} Desfazer volta atrás.`);
    } catch (err) { failStatus('Melhorar imagem falhou', err); } finally { setUpscaleBusy(false); }
  };

  // cv-local-v481: ferramentas tipo OpenCV sem IA (histograma, convolucao,
  // Sobel) sobre a camada alvo; teto 1600px p/ nao congelar o telemovel.
  const handleCvLocal = async (op: CvLocalOp, label: string) => {
    const target = getTargetImageLayerIn(layers);
    if (!target?.dataUrl || upscaleBusy) { setNaturalStatus('Abre uma imagem primeiro.'); return; }
    setUpscaleBusy(true); setNaturalStatus(`A aplicar ${label} no aparelho…`);
    await yieldToPaint();
    try {
      const img = await loadImage(target.dataUrl);
      const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(3, Math.round(img.naturalWidth * scale));
      const h = Math.max(3, Math.round(img.naturalHeight * scale));
      const out = document.createElement('canvas'); out.width = w; out.height = h;
      const ctx = out.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h);
      applyCvLocalOp(data.data, w, h, op);
      ctx.putImageData(data, 0, 0);
      const nextLayers = layers.map((l) => (l.id === target.id ? { ...l, dataUrl: out.toDataURL('image/png') } : l));
      setLayers(nextLayers);
      pushHistory(nextLayers, adjustments, label);
      setNaturalStatus(`✓ ${label} aplicado (${w}×${h}), sem IA nem quota. Desfazer volta atrás.`);
    } catch (err) { failStatus(`${label} falhou`, err); } finally { setUpscaleBusy(false); }
  };

  // apagar-objeto-v471: marcar com pincel (várias passagens acumulam),
  // apagar só no botão, comparar antes/depois, desfazer pelo histórico.
  const eraseMaskCoverage = (): number => {
    const maskCanvas = inpaintMaskRef.current;
    if (!maskCanvas) return 0;
    const ctx = maskCanvas.getContext('2d');
    if (!ctx) return 0;
    const { data } = ctx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);
    let marked = 0;
    const step = 4 * 7; // amostra 1 em cada 7 píxeis: rápido no telemóvel
    let sampled = 0;
    for (let i = 3; i < data.length; i += step) { sampled++; if (data[i] > 20) marked++; }
    return sampled ? marked / sampled : 0;
  };
  const clearEraseMask = () => {
    const maskCanvas = inpaintMaskRef.current;
    const ctx = maskCanvas?.getContext('2d');
    if (maskCanvas && ctx) ctx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    setEraseHasMask(false);
    setObjectStatus('Marcação limpa. Passa o dedo por cima do objeto para marcar outra vez.');
    void renderCanvas();
  };
  const applyEraseObject = async () => {
    const maskCanvas = inpaintMaskRef.current;
    if (!maskCanvas || eraseBusy) return;
    const coverage = eraseMaskCoverage();
    const verdict = eraseCoverageVerdict(coverage);
    if (verdict === 'vazio' || verdict === 'enorme') { setObjectStatus(eraseStatusFor(verdict, coverage)); return; }
    const targetBefore = getTargetImageLayerIn(layers);
    setEraseBusy(true);
    setObjectStatus('A apagar o objeto no aparelho e a preencher com a textura envolvente…');
    await yieldToPaint();
    try {
      // apagar-nitido-v474: apagar usa SEMPRE textura real (nunca herda o
      // «fundo liso»/difusão de Texto/logo, que desfocava pele/mãos).
      const { nextLayers, changed, complex, diffusionFilled, smoothFast } = await computeInpaintedLayers(layers, maskCanvas, { mode: 'texture', quality: eraseQuality });
      if (!changed) { setObjectStatus('Nada apagado — marca o objeto todo a rosa e tenta outra vez.'); return; }
      const after = nextLayers.find((l) => l.id === targetBefore?.id)?.dataUrl;
      setLayers(nextLayers);
      pushHistory(nextLayers, adjustments, 'Apagar objeto');
      setEraseHasMask(false);
      if (targetBefore?.dataUrl && after) setEraseCompare({ before: targetBefore.dataUrl, after });
      setObjectStatus(eraseDoneNoteV474(!!complex || verdict === 'grande', diffusionFilled ?? 0, smoothFast));
    } catch (err) { failStatus('Apagar objeto falhou', err); } finally { setEraseBusy(false); }
  };

  // detetar-texto-logo-v170: detetar texto/logo pequeno (local instantâneo +
  // visão IA quando há chave) e apagar só os traços, preenchendo com a
  // textura envolvente real (inpainting v169, sem blur). Nunca apaga sem o
  // João ver as caixas e confirmar.
  const handleDetectMarks = async () => {
    if (markBusy) return;
    const target = getTargetImageLayerIn(layers);
    if (!target?.dataUrl) { setObjectStatus('Não há imagem para analisar.'); return; }
    setMarkBusy(true);
    setObjectStatus('A procurar texto/logo pequeno nos cantos e bordas…');
    await yieldToPaint();
    try {
      const { canvas: work, ctx: wctx, box } = await renderTargetLocal(target, 1536);
      const w = work.width, h = work.height;
      const px = wctx.getImageData(0, 0, w, h).data;
      const local = detectMarksLocal(px, w, h);
      let marks = local;
      let visionNote = '';
      const settings = loadSettings();
      const hasVisionKey = Boolean(settings.openRouterKey?.trim() || settings.nvidiaKey?.trim() || settings.geminiKey?.trim());
      if (hasVisionKey) {
        try {
          const vision = await detectMarksWithVision({ settings, dataUrl: target.dataUrl, onStatus: setObjectStatus });
          if (vision.marks.length) {
            marks = dedupeMarks([...vision.marks, ...local]);
            visionNote = ` Visão IA (${vision.providerLabel}) confirmou ${vision.marks.length}.`;
          } else visionNote = ' A visão IA não viu texto/logo pequeno.';
        } catch {
          visionNote = ' A visão IA não respondeu (chave/quota); ficam as candidatas locais.';
        }
      } else {
        visionNote = ' Sem chave de visão guardada: deteção local apenas (confirma nas caixas).';
      }
      setDetectedMarks(marks);
      setMarkFrame(marks.length ? { layerId: target.id, cx: box.cx, cy: box.cy, w: box.w, h: box.h, rot: box.rot, flip: box.flip } : null);
      setSelectedMarkIds(marks.filter((m) => m.confidence >= 0.65).map((m) => m.id));
      setObjectStatus(marks.length
        ? `🔎 ${marks.length} marca(s) pequena(s) detetada(s): ${marks.map((m) => `“${m.label}”`).join(', ')}.${visionNote} Verde = selecionada; toca nas caixas da lista para escolher e depois “Apagar selecionadas”.`
        : `Não detetei texto/logo pequeno.${visionNote} Se vires um, passa o dedo só por cima dele (apaga ao levantar o dedo).`);
    } catch (err) { failStatus('Detetar texto/logo falhou', err); } finally { setMarkBusy(false); }
  };

  const handleRemoveSelectedMarks = async () => {
    if (markBusy) return;
    const chosen = detectedMarks.filter((m) => selectedMarkIds.includes(m.id));
    if (!chosen.length) { setObjectStatus('Seleciona pelo menos uma marca detetada para apagar.'); return; }
    const target = (markFrame ? layers.find((l) => l.id === markFrame.layerId && l.dataUrl) : undefined) || getTargetImageLayerIn(layers);
    if (!target?.dataUrl) return;
    setMarkBusy(true);
    setObjectStatus('A apagar só os traços e a preencher com a textura envolvente (sem blur)…');
    await yieldToPaint();
    try {
      const { canvas: work, ctx: wctx } = await renderTargetLocal(target, 1536);
      const w = work.width, h = work.height;
      const imgData = wctx.getImageData(0, 0, w, h);
      const { mask, coverage } = buildMarkMask(imgData.data, w, h, chosen);
      if (!coverage) { setObjectStatus('Não consegui isolar os traços dessa marca; passa o dedo só por cima dela.'); return; }
      if (coverage > 0.2) { setObjectStatus('Isso apanharia mais de 20% da imagem — não é texto pequeno. Desmarca e marca só as letras com o dedo.'); return; }
      const stats = await inpaintPixels(imgData.data, w, h, mask, 'texture');
      wctx.putImageData(imgData, 0, 0);
      const nextLayers = layers.map((l) => (l.id === target.id ? { ...l, dataUrl: work.toDataURL('image/png') } : l));
      setLayers(nextLayers);
      pushHistory(nextLayers, adjustments, `Apagar texto/logo detetado (${chosen.map((m) => m.label).join(', ')})`);
      setDetectedMarks((prev) => prev.filter((m) => !selectedMarkIds.includes(m.id)));
      setSelectedMarkIds([]);
      setObjectStatus(`✓ ${chosen.length} marca(s) apagada(s) (${Math.round(stats.coverage * 1000) / 10}% da imagem) e preenchidas com a textura envolvente real, sem blur. Desfazer volta atrás.`);
    } catch (err) { failStatus('Apagar texto/logo detetado falhou', err); } finally { setMarkBusy(false); }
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
      // Pinça interrompe o gesto: máscara/lasso provisórios fora e camada
      // arrastada volta ao sítio (sem histórico fantasma nem máscara presa).
      if (dragModeRef.current === 'move' && dragStartPosRef.current) {
        const start = dragStartPosRef.current;
        setLayers((prev) => prev.map((l) => (l.id === start.id ? { ...l, x: start.x, y: start.y } : l)));
      }
      if (dragModeRef.current === 'inpaint' && inpaintMaskRef.current) {
        const mctx = inpaintMaskRef.current.getContext('2d');
        mctx?.clearRect(0, 0, inpaintMaskRef.current.width, inpaintMaskRef.current.height);
      }
      if (dragModeRef.current === 'lasso') { lassoPointsRef.current = []; setLassoPoints([]); }
      dragStartPosRef.current = null; dragMovedRef.current = false;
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

    if (activeTool === 'clean' && (cleanMode === 'inpaint' || cleanMode === 'erase')) {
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
      if (cleanMode === 'erase') setEraseHasMask(true); // desfazer-ao-pintar-v473 ativo já ao pintar
      mctx.fillStyle = cleanMode === 'erase' ? '#fb7185' : '#38bdf8'; // apagar-objeto-v471 rosa
      mctx.beginPath();
      mctx.arc(pt.x, pt.y, (cleanMode === 'erase' ? eraseBrushSize : cleanBrushSize) / 2, 0, Math.PI * 2);
      mctx.fill();
      void renderCanvas();
      return;
    }

    const hit = findHitLayerAtPoint(pt);
    if (hit) {
        e.currentTarget.setPointerCapture(e.pointerId);
        setActiveLayerId(hit.id);
        dragModeRef.current = hit.locked ? 'none' : 'move'; // camadas-imagem-multiplas-v154 bloqueada nao arrasta
        dragLayerIdRef.current = hit.id;
        dragStartPosRef.current = { id: hit.id, x: hit.x, y: hit.y };
        dragOffsetRef.current = {
          dx: pt.x - (hit.x ?? canvasSize.width / 2),
          dy: pt.y - (hit.y ?? canvasSize.height / 2),
        };
        dragMovedRef.current = false;
        setObjectStatus(hit.locked ? `Selecionado: ${hit.name} (bloqueada 🔒)` : `Selecionado: ${hit.name} — arrasta para mover em tempo real.`);
    }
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

    if (activeTool === 'clean' && (cleanMode === 'inpaint' || cleanMode === 'erase') && inpaintMaskRef.current) {
      const mctx = inpaintMaskRef.current.getContext('2d')!;
      mctx.strokeStyle = cleanMode === 'erase' ? '#fb7185' : '#38bdf8';
      mctx.lineWidth = cleanMode === 'erase' ? eraseBrushSize : cleanBrushSize;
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
      dragStartPosRef.current = null;
      if (moved && movedLayer) {
        pushHistory(latestLayersRef.current, adjustments, `Mover ${movedLayer.name}`);
      }
      return;
    }

    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    dragModeRef.current = 'none';
    lastPointRef.current = null;
    if (activeTool === 'clean' && cleanMode === 'erase') {
      // apagar-objeto-v471: não apaga ao levantar o dedo; acumula marcação
      setEraseHasMask(true);
      const cov = eraseMaskCoverage();
      setObjectStatus(eraseStatusFor(eraseCoverageVerdict(cov), cov));
      void renderCanvas();
      return;
    }
    if (activeTool === 'clean' && cleanMode === 'inpaint') {
      await applyInpaintRemoval();
      return;
    }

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
    // Snapshot SEM ajustes globais: eles continuam vivos e aplicam uma só
    // vez sobre a camada junta (antes iam cozinhados + reaplicados).
    try { url = await renderCleanSnapshotDataUrl('png', { ...DEFAULT_ADJUSTMENTS }); }
    catch (err) { failStatus('Juntar camadas falhou', err); return; }
    const merged: EditorLayer = {
      id: `layer_merged_${Date.now()}`, name: '🧩 Camadas juntas', type: 'image', visible: true,
      opacity: 1, blendMode: 'source-over', dataUrl: url,
      x: Math.round(canvasSize.width / 2), y: Math.round(canvasSize.height / 2),
      width: canvasSize.width, height: canvasSize.height, scale: 1, rotation: 0,
    };
    // Ordem: a junta ocupa o lugar da visível mais à frente; ocultas ficam
    // onde estavam (antes iam todas para cima da junta ao reaparecer).
    const current = latestLayersRef.current;
    const lastVisibleIdx = current.map((l, i) => (l.visible ? i : -1)).filter((i) => i >= 0).pop() ?? -1;
    const next: EditorLayer[] = [];
    current.forEach((l, i) => { if (i === lastVisibleIdx) next.push(merged); if (!l.visible) next.push(l); });
    if (!next.includes(merged)) next.unshift(merged);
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
    // contornos-camadas-v168: trabalhar a ≤1024px (antes: resolução total +
    // inpainting de 34 passagens = parecia travado/morto no telemóvel) e
    // escalar as coordenadas das camadas de volta para a tela.
    const off = await composeRasterLayersToCanvas(sourceLayers, { maxSide: 1024 });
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
    const sx = canvasSize.width / off.width;
    const sy = canvasSize.height / off.height;
    const scaled = res.layers.map((l) => ({
      ...l,
      x: Math.round((l.x ?? off.width / 2) * sx),
      y: Math.round((l.y ?? off.height / 2) * sy),
      width: Math.round((l.width ?? off.width) * sx),
      height: Math.round((l.height ?? off.height) * sy),
    }));

    const nextLayers = replaceConsumedLayers(sourceLayers, scaled, (l) => l.visible && l.type === 'image');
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
      const next = [{ ...existing, visible: true }, ...layers.filter((l) => l.id !== existing.id && (!l.visible || l.type === 'paint'))];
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
    const next = keepOnly ? [layer, ...layers.filter((l) => !l.visible || l.type === 'paint')] : [...layers, layer];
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
      const recreated = new Set(objectLayersNext.map((l) => l.name));
      const next = replaceConsumedLayers(layers, [bgLayer, ...objectLayersNext],
        (l) => (l.visible && l.type === 'image') || (l.type === 'object' && recreated.has(l.name)));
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
    // contornos-camadas-v168: Detetar contornos = separar objetos em CAMADAS.
    // Se a visão já identificou os objetos (carro/copo/roda), usa esses nomes;
    // senão deteção local por contorno/cor. Nunca fica sem resultado visível:
    // ou cria camadas, ou explica e ativa Marcar à volta.
    if (objectBusy || bgColorBusy) return;
    const visionBoxes = safeObjectBoxes.filter((ob) => ob.box.w > 0.03 && ob.box.h > 0.03);
    const hasVisionLayers = layers.some((l) => l.type === 'object' && visionBoxes.some((ob) => l.name === `Objeto: ${ob.labelPt || ob.label}`));
    if (visionBoxes.length > 0 && !hasVisionLayers) {
      setSheetCollapsed(false);
      await handleSeparateVisionObjects();
      return;
    }
    setObjectBusy(true);
    setSheetCollapsed(false);
    setObjectStatus('A detetar contornos e a criar camadas…');
    await yieldToPaint();
    try {
    const res = await computeDetectedObjectsLayers(layers);
    if (res.nextLayers === layers) {
      setObjectStatus(res.summary);
      if (res.objectCount === 0) {
        setLassoMode(true); setLassoPoints([]); setPanMode(false); setSheetCollapsed(true);
      }
      return;
    }
    const firstObj = res.nextLayers.find((l) => l.type === 'object') || res.nextLayers[res.nextLayers.length - 1];
    setLayers(res.nextLayers);
    if (firstObj) setActiveLayerId(firstObj.id);
    setShowObjectOutline(true);
    setSheetCollapsed(false);
    const names = res.nextLayers.filter((l) => l.type === 'object' || /sujeito|frente/i.test(l.name)).map((l) => l.name).slice(0, 4).join(' · ');
    setObjectStatus(`${res.summary}${names ? ` Camadas: ${names}.` : ''} Toca num objeto abaixo ou abre Camadas para renomear/pintar só ele.`);
    setActiveTool('objects');
    pushHistory(res.nextLayers, adjustments, `Detetar contornos → ${res.objectCount} camada(s)`);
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

    const nextLayers = replaceConsumedLayers(sourceLayers, decomposed, (l) => l.visible && l.type === 'image');
    return { nextLayers, count: decomposed.length };
  };

  const handleDecomposeRealLayers = async (mode: 'subject-bg' | 'color-regions') => {
    if (objectBusy || bgColorBusy) return;
    setObjectBusy(true);
    setObjectStatus('A separar fundo/frente sem bloquear a página…');
    await yieldToPaint();
    try {
    const { nextLayers, count } = await computeDecomposedRealLayers(layers, mode);
    if (count === 0) { setObjectStatus('Não consegui separar fundo/frente com segurança — imagem original intacta. Usa “Remover fundo IA leve” ou os objetos identificados abaixo.'); return; }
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
        setObjectStatus('Não ocultei: não há sujeito visível por cima do fundo. A imagem fica como está — usa “Remover fundo IA leve”.');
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
        setObjectStatus('Não consegui separar o fundo com segurança nesta imagem — original intacto, nada foi apagado. Usa “Remover fundo IA leve” ou “Marcar à volta”.');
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
      rotation: adjustments.rotation,
      flipH: plan.flipH ? !adjustments.flipH : adjustments.flipH,
    };
    if (plan.rotate) rotateSceneBy(plan.rotate, next, `Ajuste natural: ${plan.actions.join(', ')}`);
    else { setAdjustments(next); pushHistory(layers, next, `Ajuste natural: ${plan.actions.join(', ')}`); }
    setNaturalStatus(`Feito: ${plan.actions.join(', ')}.${plan.unsupported.length ? ' ' + plan.unsupported.join('; ') : ''} Proporção preservada.`);
  };


  const handleDetectBorderColor = async () => { // editor-ecra-preto-v145
    if (bgColorBusy) return;
    setBgColorBusy(true);
    await yieldToPaint();
    try {
      const target = getTargetImageLayerIn(layers);
      if (!target?.dataUrl) { setObjectStatus('Sem imagem para detetar a cor do fundo.'); return; }
      const { canvas: off } = await renderTargetLocal(target, 1024);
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
  const applyCutoutDataUrl = (nextDataUrl: string, method: 'u2netp' | 'poof', coverage: number, targetId?: string) => {
    // Sobre as camadas mais recentes e só o dataUrl: geometria preservada.
    const current = latestLayersRef.current;
    const target = targetId ? current.find((l) => l.id === targetId) : getTargetImageLayerIn(current);
    if (!target) return false;
    const nextLayers = current.map((l) => (l.id === target.id ? { ...l, dataUrl: nextDataUrl } : l));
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
      const { canvas: local, ctx: lctx } = await renderTargetLocal(target, 1536);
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
      const off = local; const octx = lctx;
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
      // completar-contorno-v328: fechar falhas, suavizar borda, limpar franja.
      setObjectStatus('A completar o contorno (fechar falhas e limpar a franja)…');
      await yieldToPaint();
      const contour = completeContour(imageData.data, off.width, off.height);
      octx.putImageData(imageData, 0, 0);
      if (!applyCutoutDataUrl(off.toDataURL('image/png'), 'u2netp', 1 - coverage, target.id)) throw new Error('sem camada alvo');
      setObjectStatus(`Fundo removido com IA leve U²-Netp: ${subjectLabel} mantido (${Math.round(coverage * 100)}% da imagem), contorno completado (${contour.closedPixels} píxeis de falhas fechadas). Sem chave, sem upload. Se sobrar/cortar, diz 👍/👎 para aprender.`);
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
    // Poof recebe SÓ a camada alvo (como U²-Netp/cor): enviar a composição
    // toda e pôr o recorte numa camada duplicava sujeito/camadas por cima.
    const target = getTargetImageLayerIn(layers);
    if (!target?.dataUrl) { setObjectStatus('Sem imagem para enviar ao Poof.'); return; }
    const { canvas: composed } = await renderTargetLocal(target, 2048);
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
        off.width = composed.width; off.height = composed.height;
        const octx = off.getContext('2d')!;
        octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = 'high';
        const scale = Math.min(off.width / img.naturalWidth, off.height / img.naturalHeight);
        const w = img.naturalWidth * scale; const h = img.naturalHeight * scale;
        octx.drawImage(img, (off.width - w) / 2, (off.height - h) / 2, w, h);
        if (!applyCutoutDataUrl(off.toDataURL('image/png'), 'poof', 0, target.id)) throw new Error('sem camada alvo');
        setObjectStatus(`Fundo removido no Poof: ${subjectLabel} mantido com qualidade profissional.`);
      } finally { URL.revokeObjectURL(url); }
    } catch (error) {
      setObjectStatus(`Poof falhou (${error instanceof Error ? error.message : String(error)}). Usa a IA leve U²-Netp ou a rota por cor.`);
    } finally { setBgColorBusy(false); }
  };

  // Metadados sem tocar na imagem/camadas: patch dedicado ou local até Guardar.
  const patchMeta = (patch: Partial<GalleryItem>) => { onPatchItem?.(item.id, patch); };
  const saveBgRemovalFeedback = (vote: 'ok' | 'nok', note?: string) => {
    if (!pendingBgFeedback) return;
    const record = { vote, method: pendingBgFeedback.method, subject: subjectLabel, color: pendingBgFeedback.color, tolerance: pendingBgFeedback.tolerance, coverage: pendingBgFeedback.coverage, note, at: Date.now() };
    setBgFeedbackSaved(record); setFeedback(vote); setPendingBgFeedback(null);
    patchMeta({ pinned, feedback: vote, feedbackNote: `Remoção de fundo ${vote === 'ok' ? 'boa' : 'má'} (${record.method})${note ? `: ${note}` : ''}`, bgRemovalFeedback: record });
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
    const next = [{ ...selected, visible: true }, ...layers.filter((l) => l.id !== selected.id && (!l.visible || l.type === 'paint'))];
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
    const verdict = lassoVerdict(lassoPoints, canvasSize.width, canvasSize.height); // contornos-camadas-v168
    if (verdict !== 'ok') {
      setObjectStatus(verdict === 'pequena'
        ? 'A volta ficou muito pequena. Desenha à volta do objeto inteiro (ex.: à volta do carro) e depois toca Criar camada.'
        : 'A volta apanhou quase a imagem toda. Marca só à volta do objeto, sem o fundo à volta.');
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
    const { minX, minY, width, height } = lassoBounds(lassoPoints, canvasSize.width, canvasSize.height); // contornos-camadas-v168
    const maxX = minX + width - 1;
    const maxY = minY + height - 1;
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
      name: lassoLayerName(lassoName, known ? label : undefined), // contornos-camadas-v168: nome do João manda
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
      ? [layer, ...layers.filter((l) => !l.visible || l.type === 'paint')]
      : [...layers, layer];
    setLayers(next);
    setActiveLayerId(layer.id);
    setLassoPoints([]);
    setLassoMode(false);
    setLassoName('');
    setShowObjectOutline(true);
    setSheetCollapsed(false); // contornos-camadas-v168: resultado visível, não escondido na folha recolhida
    setObjectStatus(keepOnly ? `Só ficou “${layer.name}”; o resto foi apagado.` : `✓ Camada “${layer.name}” criada com o contorno que marcaste (${Math.round(lassoAreaRatio(lassoPoints, canvasSize.width, canvasSize.height) * 100)}% da imagem). Arrasta-a, ou em Camadas renomeia/pinta só ela.`);
    pushHistory(next, adjustments, keepOnly ? 'Só objeto marcado' : 'Objeto marcado à volta');
    } catch (err) { failStatus('Recortar seleção manual falhou', err); }
  };


  // fundos-biblioteca-v171: fundo atrás (cor/gradiente/web/dispositivo),
  // moldura de cor por cima e biblioteca pessoal importável/exportável.
  const downloadBlob = (blob: Blob, name: string) => { downloadBlobExact(blob, name); };
  // Geometria pré-moldura guardada na camada de fundo (sourcePrompt): remover
  // o fundo repõe o tamanho original e reaplicar não encolhe outra vez.
  type FrameGeom = { x?: number; y?: number; width?: number; height?: number; fontSize?: number };
  const parseFrameOriginals = (bgLayer?: EditorLayer): Record<string, { orig: FrameGeom; shrunk: FrameGeom }> => {
    try {
      const raw = bgLayer?.sourcePrompt || '';
      if (!raw.startsWith('frame-originals:')) return {};
      const parsed = JSON.parse(raw.slice('frame-originals:'.length)) as Record<string, { orig: FrameGeom; shrunk: FrameGeom }>;
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch { return {}; }
  };
  const applyBackgroundDataUrl = async (dataUrl: string, name: string, attribution?: string) => {
    if (applyingBgRef.current) return;
    applyingBgRef.current = true;
    try {
    const current = latestLayersRef.current;
    const oldBg = current.find((l) => isLibraryBackgroundName(l.name));
    const hadBg = !!oldBg;
    const scale = framedScale(hadBg, bgFrameMode);
    const cx = canvasSize.width / 2; const cy = canvasSize.height / 2;
    // Cover sem esticar: caixa com a proporção da imagem a preencher a tela
    // (excesso cortado pela tela), nunca width/height da tela à força.
    let cover = { width: canvasSize.width, height: canvasSize.height };
    try { const img = await loadImage(dataUrl); cover = coverSize(img.naturalWidth, img.naturalHeight, canvasSize.width, canvasSize.height); } catch { /* mantém tela */ }
    const originals = parseFrameOriginals(oldBg);
    const rest = current.filter((l) => !isLibraryBackgroundName(l.name)).map((l) => {
      if (scale === 1 || isFrameLayerName(l.name)) return l;
      const shrunk = { x: Math.round(cx + ((l.x ?? cx) - cx) * scale), y: Math.round(cy + ((l.y ?? cy) - cy) * scale),
        width: Math.max(1, Math.round((l.width ?? canvasSize.width) * scale)), height: Math.max(1, Math.round((l.height ?? canvasSize.height) * scale)),
        fontSize: l.fontSize ? Math.max(8, Math.round(l.fontSize * scale)) : l.fontSize };
      if (!originals[l.id]) originals[l.id] = { orig: { x: l.x, y: l.y, width: l.width, height: l.height, fontSize: l.fontSize }, shrunk };
      return { ...l, ...shrunk };
    });
    const bg: EditorLayer = { id: `layer_fundo_biblioteca_${Date.now()}`, name: `Fundo biblioteca: ${name}`.slice(0, 70), type: 'image', visible: true, opacity: 1, blendMode: 'source-over', dataUrl, x: Math.round(cx), y: Math.round(cy), width: cover.width, height: cover.height, scale: 1, rotation: 0, locked: true,
      sourcePrompt: Object.keys(originals).length ? `frame-originals:${JSON.stringify(originals)}` : undefined };
    const next = [bg, ...rest];
    setLayers(next); setActiveLayerId(bg.id);
    setObjectStatus(scale < 1 ? `✓ Fundo “${name}” atrás, como moldura à volta da foto.${attribution ? ` ${attribution}` : ''} Troca por outro fundo quando quiseres; Desfazer volta atrás.` : `✓ Fundo “${name}” atrás da foto.${attribution ? ` ${attribution}` : ''} Se a foto estiver opaca, usa Remover fundo/Ocultar fundo para o ver no meio.`);
    pushHistory(next, adjustments, `Fundo: ${name}`);
    } finally { applyingBgRef.current = false; }
  };
  const applyFrameDataUrl = (dataUrl: string, name: string) => {
    const frame: EditorLayer = { id: `layer_moldura_${Date.now()}`, name: `Moldura: ${name}`.slice(0, 60), type: 'image', visible: true, opacity: 1, blendMode: 'source-over', dataUrl, x: Math.round(canvasSize.width / 2), y: Math.round(canvasSize.height / 2), width: canvasSize.width, height: canvasSize.height, scale: 1, rotation: 0, locked: true };
    const next = [...layers.filter((l) => !isFrameLayerName(l.name)), frame];
    setLayers(next); setActiveLayerId(frame.id);
    setObjectStatus(`✓ Moldura “${name}” aplicada por cima. Ajusta espessura/cor e toca outra vez, ou remove a moldura.`);
    pushHistory(next, adjustments, `Moldura: ${name}`);
  };
  const removeBackgroundOrFrame = (kind: 'bg' | 'frame') => {
    const originals = kind === 'bg' ? parseFrameOriginals(layers.find((l) => isLibraryBackgroundName(l.name))) : {};
    const sameGeom = (l: EditorLayer, g: FrameGeom) =>
      (l.x ?? undefined) === (g.x ?? undefined) && (l.y ?? undefined) === (g.y ?? undefined)
      && (l.width ?? undefined) === (g.width ?? undefined) && (l.height ?? undefined) === (g.height ?? undefined);
    const next = layers
      .filter((l) => kind === 'bg' ? !isLibraryBackgroundName(l.name) : !isFrameLayerName(l.name))
      .map((l) => {
        const rec = originals[l.id];
        // Só repõe se a camada continua exatamente como a moldura a deixou;
        // se o João a moveu/redimensionou entretanto, manda a escolha dele.
        return rec && sameGeom(l, rec.shrunk) ? { ...l, ...rec.orig } : l;
      });
    if (next.length === layers.length) { setObjectStatus(kind === 'bg' ? 'Não há fundo da biblioteca aplicado.' : 'Não há moldura aplicada.'); return; }
    setLayers(next); setActiveLayerId(next[next.length - 1]?.id || '');
    setObjectStatus(kind === 'bg' ? 'Fundo da biblioteca removido e foto reposta no tamanho original.' : 'Moldura removida.');
    pushHistory(next, adjustments, kind === 'bg' ? 'Remover fundo biblioteca' : 'Remover moldura');
  };
  const persistBgLibrary = (items: BackgroundLibraryItem[], okMsg: string) => {
    const capped = items.slice(0, 12); setBgLibrary(capped);
    setObjectStatus(saveBackgroundLibrary(capped) ? okMsg : 'Biblioteca cheia no telemóvel: exporta a biblioteca e apaga fundos antigos.');
  };
  const addToBgLibrary = (name: string, dataUrl: string, attribution?: string) => {
    if (bgLibrary.some((x) => x.dataUrl === dataUrl)) return;
    persistBgLibrary([{ id: `bg_${Date.now()}`, name: name.slice(0, 60), dataUrl, attribution, createdAt: Date.now() }, ...bgLibrary], `✓ “${name}” guardado na tua biblioteca de fundos.`);
  };
  const handleImportBackgroundFile = async (files: FileList | null) => {
    if (!files?.length) return; setBgBusy(true);
    try { const [img] = await filesToImageLayers(files); if (!img) { setObjectStatus('Não consegui ler essa imagem do dispositivo.'); return; }
      await applyBackgroundDataUrl(img.dataUrl, img.name); addToBgLibrary(img.name, img.dataUrl);
    } catch (err) { failStatus('Importar fundo falhou', err); } finally { setBgBusy(false); }
  };
  const handleSearchWebBackgrounds = async () => {
    const q = bgWebQuery.trim(); if (!q) return; setBgBusy(true); setBgWebResults([]);
    try {
      const st = loadSettings();
      const sources = ['Openverse', 'Wikimedia Commons', ...(st.pexelsKey?.trim() ? ['Pexels' as const] : []), ...(st.pixabayKey?.trim() ? ['Pixabay' as const] : []), ...(st.unsplashKey?.trim() ? ['Unsplash' as const] : [])];
      const { results, errors } = await searchLicensedImages(`${q} fundo`, { sources: sources as never, limit: 18, keys: { pexelsKey: st.pexelsKey, pixabayKey: st.pixabayKey, unsplashKey: st.unsplashKey } });
      setBgWebResults(results);
      setObjectStatus(results.length ? `${results.length} fundos licenciados encontrados. Toca num para pôr atrás (atribuição guardada).` : `Sem fundos licenciados para “${q}”. ${errors.join(' ')} Tenta praia, cidade, floresta ou céu.`);
    } catch (err) { failStatus('Pesquisar fundos web falhou', err); } finally { setBgBusy(false); }
  };
  const handleUseWebBackground = async (r: LicensedImageResult) => {
    setBgBusy(true);
    try {
      const dataUrl = await imageUrlToBackgroundDataUrl(r.imageUrl) || await imageUrlToBackgroundDataUrl(r.thumbUrl);
      if (!dataUrl) { setObjectStatus(`Não consegui importar “${r.title}” (rede/CORS da fonte). Escolhe outro fundo; nada foi alterado.`); return; }
      if (r.downloadTriggerUrl) void triggerUnsplashDownload(r.downloadTriggerUrl, loadSettings().unsplashKey || '');
      await applyBackgroundDataUrl(dataUrl, r.title, r.attribution); addToBgLibrary(r.title, dataUrl, r.attribution);
    } catch (err) { failStatus('Usar fundo web falhou', err); } finally { setBgBusy(false); }
  };
  const handleExportBgLibrary = () => {
    if (!bgLibrary.length) { setObjectStatus('A tua biblioteca de fundos está vazia: importa um fundo ou guarda o atual primeiro.'); return; }
    downloadBlob(new Blob([serializeBackgroundLibrary(bgLibrary)], { type: 'application/json' }), 'space-memory-fundos.json');
    setObjectStatus(`✓ Biblioteca exportada (${bgLibrary.length} fundos) em space-memory-fundos.json.`);
  };
  const handleImportBgLibrary = async (files: FileList | null) => {
    const file = files?.[0]; if (!file) return;
    const scan = await inspectUpload(file, 'json'); if (!scan.ok) { setObjectStatus(scan.reason); return; }
    if (file.size > 25 * 1024 * 1024) { setObjectStatus('Biblioteca demasiado grande (máx. 25 MB). Nada foi importado.'); return; } // v239
    try { const items = parseBackgroundLibrary(JSON.parse(await file.text()));
      if (!items.length) { setObjectStatus('Esse ficheiro não tem fundos válidos da biblioteca.'); return; }
      const merged = [...items, ...bgLibrary.filter((x) => !items.some((y) => y.dataUrl === x.dataUrl))];
      persistBgLibrary(merged, `✓ ${items.length} fundo(s) importados para a tua biblioteca.`);
    } catch { setObjectStatus('Não consegui importar: escolhe o ficheiro space-memory-fundos.json exportado daqui.'); }
  };
  const handleSaveCurrentBackground = () => {
    const bg = layers.find((l) => isLibraryBackgroundName(l.name) && l.dataUrl);
    if (!bg?.dataUrl) { setObjectStatus('Aplica primeiro um fundo (cor, web ou dispositivo) e depois guarda-o na biblioteca.'); return; }
    addToBgLibrary(bg.name.replace(/^Fundo biblioteca:\s*/i, ''), bg.dataUrl);
  };
  const handleExportCurrentBackground = () => {
    const bg = layers.find((l) => isLibraryBackgroundName(l.name) && l.dataUrl);
    if (!bg?.dataUrl) { setObjectStatus('Não há fundo da biblioteca aplicado para exportar.'); return; }
    const ext = bg.dataUrl.includes('image/webp') ? 'webp' : bg.dataUrl.includes('image/jpeg') ? 'jpg' : 'png';
    void fetch(bg.dataUrl).then((r) => r.blob()).then((blob) => downloadBlobExact(blob, `space-memory-fundo.${ext}`)).catch(() => setObjectStatus('Não consegui exportar o fundo.'));
    setObjectStatus('✓ Fundo atual exportado como imagem.');
  };

  const handleApplyCrop = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvasSize.width; canvas.height = canvasSize.height;
    await renderSceneToCanvas(canvas, false);
    const w = canvas.width;
    const h = canvas.height;
    let cw: number; let ch: number; let sx: number; let sy: number;
    if (cropMode === 'free') { // editor-avancado-v180: recorte livre
      ({ sx, sy, cw, ch } = freeCropRect(w, h, freeCrop.left, freeCrop.top, freeCrop.right, freeCrop.bottom));
    } else {
      const [aw, ah] = cropAspect.split(':').map(Number); const target = aw / ah; // auditoria-abas-v168
      cw = w;
      ch = Math.round(cw / target);
      if (ch > h) { ch = h; cw = Math.round(ch * target); }
      sx = Math.round((w - cw) / 2);
      sy = Math.round((h - ch) / 2);
    }
    const cropLabel = cropMode === 'free' ? 'livre' : cropAspect;

    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    const octx = out.getContext('2d')!;
    octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = 'high';
    octx.drawImage(canvas, sx, sy, cw, ch, 0, 0, cw, ch);

    const croppedLayer: EditorLayer = {
      id: `layer_crop_${Date.now()}`,
      name: `Recorte ${cropLabel}`,
      type: 'image',
      visible: true,
      opacity: 1,
      blendMode: 'source-over',
      dataUrl: out.toDataURL('image/png'),
      x: Math.round(cw / 2), y: Math.round(ch / 2), width: cw, height: ch, scale: 1, rotation: 0,
    };
    // Visíveis achatam no recorte; ocultas sobrevivem deslocadas p/ a nova tela.
    const hiddenShifted = layers.filter((l) => !l.visible).map((l) => ({
      ...l,
      x: l.x !== undefined ? Math.round(l.x - sx) : undefined,
      y: l.y !== undefined ? Math.round(l.y - sy) : undefined,
    }));
    const nextLayers = replaceConsumedLayers(layers, [croppedLayer], (l) => l.visible)
      .map((l) => hiddenShifted.find((h) => h.id === l.id) || l);
    const nextSize = { width: cw, height: ch };
    setCanvasSize(nextSize);
    setLayers(nextLayers);
    setAdjustments({ ...DEFAULT_ADJUSTMENTS });
    pushHistory(nextLayers, DEFAULT_ADJUSTMENTS, `Recorte ${cropLabel}`, nextSize);
    setObjectStatus(`✓ Recorte ${cropLabel} aplicado (${cw}×${ch}). Desfazer volta atrás.`);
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
      fontSize: 36,
      color: newTextColor,
      textAlign: 'center',
    };
    const styledLayer = applyTextStyle(newLayer, newTextStyle); // estilos-texto-v169
    const nextLayers = [...layers, styledLayer];
    setLayers(nextLayers);
    setActiveLayerId(styledLayer.id);
    pushHistory(nextLayers, adjustments, 'Adicionar texto');
  };

  const renderCleanSnapshotCanvas = async (adjOverride?: ImageAdjustments): Promise<HTMLCanvasElement> => {
    const cleanCanvas = document.createElement('canvas');
    cleanCanvas.width = canvasSize.width;
    cleanCanvas.height = canvasSize.height;
    await renderSceneToCanvas(cleanCanvas, false, adjOverride);
    return cleanCanvas;
  };
  const renderCleanSnapshotDataUrl = async (format: 'png' | 'jpg' = 'png', adjOverride?: ImageAdjustments): Promise<string> => {
    const cleanCanvas = await renderCleanSnapshotCanvas(adjOverride);
    // editor-jpg-final-v152: JPG final exatamente da cena editada (fundo branco só onde há transparência, limitação do JPG).
    if (format === 'jpg') {
      const flat = document.createElement('canvas'); flat.width = cleanCanvas.width; flat.height = cleanCanvas.height;
      const fctx = flat.getContext('2d'); if (fctx) { fctx.fillStyle = '#ffffff'; fctx.fillRect(0, 0, flat.width, flat.height); fctx.drawImage(cleanCanvas, 0, 0); }
      return flat.toDataURL('image/jpeg', 0.92);
    }
    return cleanCanvas.toDataURL('image/png');
  };


  // efeitos-galeria-meta-v173: galeria estilo Meta. Código = píxeis reais
  // sobre a composição atual, como camada nova por cima (ocultar/apagar em
  // Camadas ou Desfazer volta atrás). IA = visão recria em SVG ilustrado.
  const applyGalleryEffect = async (ef: GalleryEffect, override?: { intensity: number; opts: Required<Omit<EffectOptions, 'intensity'>> }) => { // estilos-favoritos-v181
    if (effectBusy) return;
    if (ef.id === 'original') { const next = { ...adjustments, effect: 'none' as const }; setAdjustments(next); pushHistory(layers, next, 'Efeito: Original'); setObjectStatus('Original: filtro rápido removido. Camadas de efeito apagam-se em Camadas.'); return; }
    setEffectBusy(ef.id);
    try {
      const snapshot = await renderCleanSnapshotDataUrl('png', ef.kind === 'ai' ? undefined : { ...DEFAULT_ADJUSTMENTS });
      if (ef.kind === 'ai') {
        const settings = loadSettings();
        const img = await loadImage(snapshot);
        const scale = Math.min(1, 768 / Math.max(img.naturalWidth, img.naturalHeight));
        const small = document.createElement('canvas');
        small.width = Math.max(1, Math.round(img.naturalWidth * scale)); small.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const sctx = small.getContext('2d'); if (!sctx) throw new Error('Canvas indisponível.');
        sctx.fillStyle = '#ffffff'; sctx.fillRect(0, 0, small.width, small.height);
        sctx.drawImage(img, 0, 0, small.width, small.height);
        const result = await improveSvgWithAi({ settings, imageDataUrl: small.toDataURL('image/jpeg', 0.88), width: canvasSize.width, height: canvasSize.height, guess: item.visionTitle || item.name || '', prompt: item.prompt, style: 'effect', effectStyle: ef.aiStyle, onStatus: setObjectStatus });
        setAiEffectSvg(result.svg); setLastAppliedEffect({ effect: ef, intensity: effectIntensity, opts: { ...effectOpts } }); // estilos-favoritos-v181
        const href = URL.createObjectURL(new Blob([result.svg], { type: 'image/svg+xml' }));
        const a = document.createElement('a'); a.href = href; a.download = `space-memory-efeito-${ef.id}.svg`; a.rel = 'noopener';
        document.body.appendChild(a); a.click(); a.remove();
        window.setTimeout(() => URL.revokeObjectURL(href), 60000);
        setObjectStatus(`✅ ${ef.label} descarregado em SVG (${result.providerLabel}): ilustração vetorial da visão, não fotografia. Prévia abaixo nos Efeitos.`);
        return;
      }
      const usedIntensity = override?.intensity ?? effectIntensity; const usedOpts = override?.opts ?? effectOpts; // estilos-favoritos-v181
      const effected = await applyEffectToDataUrl(snapshot, ef.id, { intensity: usedIntensity / 100, ...usedOpts }, Math.max(canvasSize.width, canvasSize.height)); // efeitos-avancados-v174
      const layer: EditorLayer = { id: `efeito_${ef.id}_${Date.now()}`, name: `Efeito: ${ef.label}`, type: 'image', visible: true, opacity: 1, blendMode: 'source-over', dataUrl: effected, x: Math.round(canvasSize.width / 2), y: Math.round(canvasSize.height / 2), width: canvasSize.width, height: canvasSize.height, scale: 1, rotation: 0 };
      // Snapshot sem ajustes globais -> ajustes aplicam uma vez, ao vivo.
      const next = [...latestLayersRef.current, layer];
      setLayers(next); setActiveLayerId(layer.id);
      pushHistory(next, adjustments, `Efeito: ${ef.label}`);
      setLastAppliedEffect({ effect: ef, intensity: usedIntensity, opts: { ...usedOpts } }); // estilos-favoritos-v181
      setObjectStatus(`✅ Efeito ${ef.label} aplicado como camada por cima (${usedIntensity}%). Ficou bom? Avalia 👍/👎 ou guarda como ⭐ favorito aqui nos Efeitos. Guardar/PNG/JPG sai com o efeito.`);
    } catch (err) { failStatus(`Efeito ${ef.label} falhou`, err); }
    finally { setEffectBusy(''); }
  };


  // estilos-favoritos-v181: guardar/avaliar/reutilizar receitas de estilo.
  const persistFavorites = (next: FavoriteStyle[]) => { setFavoriteStyles(next); saveFavoriteStyles(next); };
  const rememberFavoriteLesson = (fav: FavoriteStyle, action: 'guardado' | 'usado' | 'avaliado-bom') => {
    try {
      const lessons = loadLessons();
      saveLessons([{ id: `lesson_fav_${Date.now()}`, category: 'style' as const, sentiment: 'positive' as const,
        summary: favoriteStyleLesson(fav, action),
        context: 'estilos-favoritos-v181: memória de como o João gosta de trabalhar; reutilizar favoritos no editor e no chat.',
        createdAt: Date.now() }, ...lessons]);
    } catch { /* lição é bónus; favorito já ficou guardado */ }
  };
  const saveCurrentAsFavorite = (rating?: 'ok' | 'nok') => {
    if (!lastAppliedEffect) { setObjectStatus('Aplica primeiro um efeito e depois guarda-o como ⭐ favorito (fica a receita toda: efeito, intensidade, opções e ajustes).'); return; }
    if (rating === 'nok') { setObjectStatus('👎 Registado: este estilo não entra nos favoritos nem treina como exemplo do teu gosto.'); return; }
    const { list, saved, updated } = upsertFavoriteStyle(favoriteStyles, {
      name: favoriteName, effectId: lastAppliedEffect.effect.id, effectLabel: lastAppliedEffect.effect.label,
      kind: lastAppliedEffect.effect.kind, intensity: lastAppliedEffect.intensity, opts: lastAppliedEffect.opts,
      adjustments: { ...adjustments }, source: 'editor', rating,
    });
    if (!saved) return;
    persistFavorites(list); setFavoriteName('');
    rememberFavoriteLesson(saved, rating === 'ok' ? 'avaliado-bom' : 'guardado');
    setObjectStatus(updated ? `⭐ Favorito “${saved.name}” atualizado — fica no menu de favoritos e a IA aprendeu o teu gosto.` : `⭐ Guardado nos favoritos: “${saved.name}”. Reutiliza com um toque aqui ou pelo chat: “aplica o meu favorito ${saved.name} a @foto”.`);
  };
  const applyFavoriteStyle = async (fav: FavoriteStyle) => {
    const ef = GALLERY_EFFECTS.find((e) => e.id === fav.effectId);
    if (!ef) { setObjectStatus(`O favorito “${fav.name}” usa um efeito que já não existe (${fav.effectLabel}).`); return; }
    setEffectIntensity(fav.intensity); setEffectOpts({ ...fav.opts });
    if (fav.adjustments) setAdjustments((a) => ({ ...a, ...fav.adjustments }));
    persistFavorites(recordFavoriteUse(favoriteStyles, fav.id));
    rememberFavoriteLesson(fav, 'usado');
    await applyGalleryEffect(ef, { intensity: fav.intensity, opts: { ...fav.opts } });
  };

  const handleExportImage = async (format: 'png' | 'jpg') => {
    try {
      const canvas = await renderCleanSnapshotCanvas();
      let out = canvas;
      if (format === 'jpg') {
        out = document.createElement('canvas'); out.width = canvas.width; out.height = canvas.height;
        const fctx = out.getContext('2d'); if (!fctx) throw new Error('Canvas indisponível.');
        fctx.fillStyle = '#ffffff'; fctx.fillRect(0, 0, out.width, out.height); fctx.drawImage(canvas, 0, 0);
      }
      const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, format === 'jpg' ? 'image/jpeg' : 'image/png', 0.92));
      if (!blob) throw new Error('Não consegui gerar o ficheiro final.');
      downloadBlobExact(blob, `space-memory-final-${item.id}.${format}`);
    } catch (err) { failStatus('Descarregar imagem falhou', err); }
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
  const isDirty = () => {
    if (!initialSignatureRef.current) return historyIndex > 0;
    try {
      const initial = JSON.parse(initialSignatureRef.current) as { scene: unknown; meta: unknown };
      if (JSON.stringify({ layers, adjustments, size: canvasSize }) !== JSON.stringify(initial.scene)) return true;
      // Com onPatchItem os metadados já estão guardados; sem ele contam.
      return !onPatchItem && JSON.stringify({ pinned, feedback, bg: bgFeedbackSaved?.at || 0 }) !== JSON.stringify(initial.meta);
    } catch { return historyIndex > 0; }
  };
  const requestClose = () => { if (isDirty()) setCloseConfirmOpen(true); else onClose(); };
  const selectedLayer = layers.find((l) => l.id === activeLayerId);
  const objectLayers = layers.filter((l) => l.type === 'object');

  return (
    <div className="editor-shell fixed inset-0 z-50 bg-[#050706] flex flex-col pt-safe pb-safe overflow-hidden" data-editor-responsive="v141">
      {/* Cabeçalho do Editor */}
      <header className="editor-header px-2 py-1.5 border-b border-white/10 bg-[#0a0f0d] flex flex-wrap items-center justify-between gap-1 shrink-0 min-w-0"><p className="hidden xl:block text-sm font-bold text-zinc-100 mr-1">Editor</p>
        <div className="flex flex-wrap items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={requestClose}
            aria-label="Fechar editor" className="min-h-[44px] px-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-zinc-100 text-xs font-semibold flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            Fechar
          </button>

          <button
            type="button"
            onClick={() => { if (eraseHasMask) clearEraseMask(); else if (historyIndex > 0) jumpToHistory(historyIndex - 1); }}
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

        <div className="flex flex-wrap items-center justify-end gap-1 min-w-0"><button type="button" onClick={()=>setHelpOpen(v=>!v)} aria-expanded={helpOpen} className="min-h-[44px] px-3 rounded-xl bg-sky-400 text-zinc-950 text-xs font-black">🆘 Ajuda</button>
          <button type="button" onClick={() => setHeaderMore((v) => !v)} aria-expanded={headerMore} aria-label="Fixar, avaliar OK ou não OK" className={`min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1 text-[11px] font-black ${headerMore ? 'bg-amber-300 text-zinc-950' : pinned || feedback ? 'bg-amber-300/20 text-amber-200 border border-amber-300/40' : 'bg-white/6 text-zinc-200'}`}>{pinned ? '★' : '☆'} Fixar/OK</button>
          {headerMore && (<>
          <button
            type="button"
            aria-pressed={pinned}
            onClick={() => { const next = !pinned; setPinned(next); setMetaStatus(next ? '★ Fixado.' : 'Fixar desligado.'); patchMeta({ pinned: next }); }}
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
            onClick={() => { const next = feedback === 'ok' ? undefined : 'ok'; setFeedback(next); setMetaStatus(next ? '✓ Marcado OK.' : 'Avaliação OK removida.'); patchMeta({ feedback: next }); }}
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
            onClick={() => { const next = feedback === 'nok' ? undefined : 'nok'; setFeedback(next); setMetaStatus(next ? '✗ Marcado não OK: a IA aprende com isto.' : 'Avaliação removida.'); patchMeta({ feedback: next }); }}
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
      {helpOpen&&<section className="shrink-0 max-h-[42dvh] overflow-y-auto border-b border-sky-300/30 bg-sky-950/95 p-3 text-xs leading-6 text-sky-50" aria-label="Ajuda do editor">
        <p className="font-black text-sm">🆘 Ajuda — editor + chat</p>
        <p>No chat: <b>/help</b> ou <b>-help</b> · <b>/myphotos</b> lista · <b>/search gato</b> importa licenciado · <b>@foto</b> escolhe · <b>-fundo noite</b> troca ambiente.</p>
        <p>Editar: “remove o fundo de @foto”, “aplica Animé a @foto”, “mais luz nesta foto”, “escreve «Olá»”.</p>
        <p><b>Criar efeito novo:</b> “cria um efeito novo chamado Noite Neon com neon quente e cores vivas nesta foto” — o chat inventa a receita, aplica, guarda cópia e favorito reutilizável. Não estás limitado aos efeitos prontos.</p>
        <button type="button" onClick={()=>setHelpOpen(false)} className="mt-1 min-h-[44px] px-4 rounded-xl bg-white/12 font-black">Fechar ajuda</button>
      </section>}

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
            panMode ? 'cursor-grab active:cursor-grabbing' : lassoMode || (activeTool === 'clean' && cleanMode !== 'bg-auto')
              ? 'cursor-crosshair'
              : 'cursor-grab active:cursor-grabbing'
          }`}
        />
        </div>
        {selectedLayer &&
          (selectedLayer.type === 'object' || selectedLayer.type === 'text') &&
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

      {/* contornos-camadas-v168: barra do Marcar à volta SEMPRE visível fora
          da folha recolhida — antes os botões Criar camada ficavam escondidos
          dentro da folha e parecia que marcar não fazia nada. */}
      {activeTool === 'objects' && (lassoMode || lassoPoints.length >= 3) && (
        <div className="editor-lasso-bar shrink-0 px-2 py-1.5 bg-sky-500/12 border-t border-sky-400/30 space-y-1.5" aria-label="Marcar à volta do objeto">
          {lassoPoints.length >= 3 ? (
            <>
              <div className="flex items-center gap-1.5">
                <input type="text" value={lassoName} onChange={(e) => setLassoName(e.target.value)} placeholder="Nome da camada (ex.: carro, copo, roda)" aria-label="Nome da camada marcada" className="flex-1 min-w-0 min-h-[44px] px-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-zinc-100" />
                <button type="button" onClick={() => { setLassoPoints([]); setLassoMode(false); setLassoName(''); }} className="min-h-[44px] px-2.5 rounded-xl bg-white/8 text-zinc-100 text-[11px] font-bold shrink-0">Cancelar</button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={() => void handleCreateLassoObject(false)} className="min-h-[48px] px-1 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-black">✓ Criar camada do objeto</button>
                <button type="button" onClick={() => void handleCreateLassoObject(true)} className="min-h-[48px] px-1 rounded-xl bg-sky-400 text-zinc-950 text-xs font-black">Só isto · apagar resto</button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <p className="flex-1 min-w-0 text-[11px] font-semibold text-sky-100">✏️ Desenha com o dedo uma volta fechada à volta do objeto (ex.: à volta do carro). Depois dá-lhe um nome e toca Criar camada.</p>
              <button type="button" onClick={() => { setLassoMode(false); setLassoPoints([]); setSheetCollapsed(false); }} className="min-h-[44px] px-2.5 rounded-xl bg-white/8 text-zinc-100 text-[11px] font-bold shrink-0">Cancelar</button>
            </div>
          )}
        </div>
      )}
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
              <button type="button" onClick={() => { setShowIdeas(false); setActiveTool('clean'); setCleanMode('erase'); }} className="min-h-[48px] px-2 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-100 text-xs font-black">🗑 Apagar objeto</button>
              <button type="button" onClick={() => { setShowIdeas(false); setActiveTool('clean'); setCleanMode('inpaint'); }} className="min-h-[48px] px-2 rounded-xl bg-white/8 border border-white/12 text-zinc-100 text-xs font-bold">🧹 Limpar texto/logo</button>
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
              <button type="button" disabled={objectBusy || bgColorBusy} onClick={() => void handleDetectObjects()} className="min-h-[48px] px-2 rounded-xl bg-sky-500/20 border border-sky-400/35 text-sky-200 text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"><ScanSearch className="w-4 h-4" /> {objectBusy ? 'A detetar…' : 'Detetar contornos → camadas'}</button>
              <button type="button" onClick={() => { setLassoMode((v) => !v); setLassoPoints([]); setPanMode(false); setSheetCollapsed(true); setObjectStatus(lassoMode ? 'Seleção manual desligada.' : 'Desenha uma volta fechada à volta do objeto. Depois dá-lhe um nome na barra azul e toca Criar camada.'); }} aria-pressed={lassoMode} className={`min-h-[48px] px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${lassoMode ? 'bg-sky-400 text-zinc-950 border-sky-300' : 'bg-white/6 border-white/12 text-zinc-100'}`}><Lasso className="w-4 h-4" /> Marcar à volta → camada</button>
            </div>
            <p className="text-[11px] text-zinc-400 rounded-xl border border-white/10 bg-white/4 px-2.5 py-2"><b className="text-zinc-200">Para que serve:</b> <b className="text-zinc-200">Detetar contornos</b> separa os objetos em camadas automaticamente (com os nomes da visão: carro, copo, roda…). <b className="text-zinc-200">Marcar à volta</b> és tu a desenhar o contorno e a criar a camada com o nome que deres. Depois cada camada move-se, pinta-se e apaga-se sozinha em <b className="text-zinc-200">Camadas</b>. <b className="text-zinc-200">Contorno ligado</b> é só a silhueta verde de prévia da camada selecionada — não apaga nada.</p>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar" aria-label="Mais ações de objetos">
              <button type="button" disabled={objectBusy || bgColorBusy} onClick={() => void handleDecomposeRealLayers('subject-bg')} className="min-h-[40px] px-3 rounded-full bg-white/6 border border-white/12 text-zinc-100 text-[11px] font-bold flex items-center gap-1.5 shrink-0"><Layers className="w-3.5 h-3.5" /> Fundo / frente</button>
              <button type="button" disabled={objectBusy || bgColorBusy} onClick={() => void handleToggleBackgroundLayer()} aria-pressed={layers.some((l) => /fundo/i.test(l.name) && !l.visible)} className="min-h-[40px] px-3 rounded-full bg-white/6 border border-white/12 text-zinc-100 text-[11px] font-bold flex items-center gap-1.5 shrink-0 disabled:opacity-50">{layers.some((l) => /fundo/i.test(l.name) && !l.visible) ? <><Eye className="w-3.5 h-3.5" /> Mostrar fundo</> : <><EyeOff className="w-3.5 h-3.5" /> {objectBusy ? 'A separar…' : 'Ocultar fundo'}</>}</button>
              <button type="button" onClick={() => setShowObjectOutline((v) => !v)} aria-pressed={showObjectOutline} className={`min-h-[40px] px-3 rounded-full border text-[11px] font-bold shrink-0 ${showObjectOutline ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200' : 'bg-white/6 border-white/12 text-zinc-100'}`}>Contorno {showObjectOutline ? 'ligado · só prévia' : 'desligado'}</button>
            </div>
            {/* v255: sem Cancelar duplicado — a barra azul acima já tem Criar/Só isto/Cancelar. */}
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
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                aria-pressed={cleanMode === 'erase'}
                onClick={() => { setCleanMode('erase'); setObjectStatus('Passa o dedo por cima do objeto todo para o marcar a rosa.'); }}
                className={`min-h-[48px] px-1 rounded-xl text-[11px] font-black ${
                  cleanMode === 'erase'
                    ? 'bg-rose-500 text-white'
                    : 'bg-white/6 text-zinc-200'
                }`}
              >
                🗑 Apagar objeto
              </button>
              <button
                type="button"
                onClick={() => setCleanMode('inpaint')}
                className={`min-h-[48px] px-1 rounded-xl text-[11px] font-semibold ${
                  cleanMode === 'inpaint'
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'bg-white/6 text-zinc-200'
                }`}
              >
                Texto/logo
              </button>
              <button
                type="button"
                onClick={() => setCleanMode('bg-auto')}
                className={`min-h-[48px] px-1 rounded-xl text-[11px] font-semibold ${
                  cleanMode === 'bg-auto'
                    ? 'bg-sky-400 text-zinc-950'
                    : 'bg-white/6 text-zinc-200'
                }`}
              >
                Fundo auto
              </button>
              <button
                type="button"
                onClick={() => setCleanMode('bg-pick')}
                className={`min-h-[48px] px-1 rounded-xl text-[11px] font-semibold ${
                  cleanMode === 'bg-pick'
                    ? 'bg-sky-400 text-zinc-950'
                    : 'bg-white/6 text-zinc-200'
                }`}
              >
                Cor do fundo
              </button>
            </div>

            {cleanMode === 'erase' ? (
              <div className="space-y-2" aria-label="Apagar objeto">
                <p className="text-[11px] text-zinc-300">Passa o dedo <strong className="text-rose-200">por cima do objeto todo</strong> (fica rosa). Podes fazer várias passagens; só apaga quando tocares no botão.</p>
                <div className="grid grid-cols-2 gap-1.5" aria-label="Qualidade do apagar objeto">
                  {(['sharp', 'fast'] as EraseQuality[]).map((q) => (
                    <button key={q} type="button" aria-pressed={eraseQuality === q} onClick={() => setEraseQuality(q)} className={`min-h-[48px] px-2 rounded-xl text-xs font-black ${eraseQuality === q ? 'bg-rose-500 text-white' : 'bg-white/6 border border-white/12 text-zinc-100'}`}>{ERASE_QUALITY_LABELS[q]}</button>
                  ))}
                </div>
                <p className="text-[11px] text-zinc-400">{ERASE_SHARP_NOTE}</p>
                <label className="flex items-center gap-3 text-xs text-zinc-300">
                  <span>Pincel</span>
                  <input type="range" min={12} max={140} value={eraseBrushSize} onChange={(e) => setEraseBrushSize(clampEraseBrush(Number(e.target.value)))} className="flex-1 accent-rose-500" aria-label="Tamanho do pincel de apagar objeto" />
                  <span className="font-mono w-12 text-right">{eraseBrushSize}px</span>
                </label>
                <div className="grid grid-cols-[1fr_auto] gap-1.5">
                  <button type="button" disabled={eraseBusy || !eraseHasMask} onClick={() => void applyEraseObject()} className="min-h-[52px] px-2 rounded-2xl bg-rose-500 text-white text-sm font-black disabled:opacity-50">{eraseBusy ? '⏳ A apagar no aparelho…' : '🗑 Apagar objeto marcado'}</button>
                  <button type="button" disabled={eraseBusy || !eraseHasMask} onClick={clearEraseMask} className="min-h-[52px] px-3 rounded-2xl bg-white/8 text-zinc-100 text-xs font-bold disabled:opacity-50">Limpar marcação</button>
                </div>
                <p className="text-[11px] text-zinc-400">{ERASE_LIMIT_NOTE} Desfazer (histórico) volta atrás; Guardar no topo fica na Galeria.</p>
                {eraseCompare && <BeforeAfterCompare beforeUrl={eraseCompare.before} afterUrl={eraseCompare.after} name="Apagar objeto" />}
              </div>
            ) : cleanMode === 'inpaint' ? (
              <div className="space-y-1.5">
                <div className="grid grid-cols-2 gap-1.5" aria-label="Qualidade da limpeza">
                  <button type="button" aria-pressed={cleanQuality === 'texture'} onClick={() => setCleanQuality('texture')} className={`min-h-[48px] px-2 rounded-xl text-xs font-black ${cleanQuality === 'texture' ? 'bg-emerald-500 text-zinc-950' : 'bg-white/6 border border-white/12 text-zinc-100'}`}>✨ Textura real · sem blur</button>
                  <button type="button" aria-pressed={cleanQuality === 'smooth'} onClick={() => setCleanQuality('smooth')} className={`min-h-[48px] px-2 rounded-xl text-xs font-black ${cleanQuality === 'smooth' ? 'bg-emerald-500 text-zinc-950' : 'bg-white/6 border border-white/12 text-zinc-100'}`}>Fundo liso · céu/parede</button>
                </div>
                {/* detetar-texto-logo-v170 */}
                <button type="button" disabled={markBusy} onClick={() => void handleDetectMarks()} className="w-full min-h-[52px] px-3 rounded-2xl bg-sky-400 text-zinc-950 text-sm font-black disabled:opacity-60">{markBusy ? '⏳ A detetar…' : '🔎 Detetar texto/logo pequeno'}</button>
                <p className="text-[11px] text-zinc-400">Procura marcas pequenas tipo “VIP”/logo de IA nos cantos: deteção local instantânea + visão IA se houver chave guardada. Vês as caixas antes de apagar — nada é apagado sozinho.</p>
                {detectedMarks.length > 0 && (
                  <div className="space-y-1.5" aria-label="Marcas detetadas">
                    {detectedMarks.map((mark) => {
                      const selected = selectedMarkIds.includes(mark.id);
                      return (
                        <button key={mark.id} type="button" aria-pressed={selected} onClick={() => setSelectedMarkIds((prev) => selected ? prev.filter((id) => id !== mark.id) : [...prev, mark.id])} className={`w-full min-h-[48px] px-2.5 rounded-xl text-left text-xs font-bold flex items-center gap-2 ${selected ? 'bg-emerald-500/20 border border-emerald-400/60 text-emerald-100' : 'bg-amber-400/10 border border-amber-300/40 text-amber-100'}`}>
                          <span>{selected ? '✓' : '○'}</span>
                          <span className="flex-1 min-w-0 truncate">{mark.kind === 'logo' ? '🏷️' : '🔤'} “{mark.label}” · {mark.source === 'visao' ? 'visão IA' : 'local'} · {Math.round(mark.confidence * 100)}%</span>
                          <span className="text-[10px] opacity-80">{Math.round(mark.box.w * mark.box.h * 1000) / 10}% da imagem</span>
                        </button>
                      );
                    })}
                    <div className="grid grid-cols-[1fr_auto] gap-1.5">
                      <button type="button" disabled={markBusy || !selectedMarkIds.length} onClick={() => void handleRemoveSelectedMarks()} className="min-h-[52px] px-2 rounded-2xl bg-emerald-500 text-zinc-950 text-xs font-black disabled:opacity-50">🧹 Apagar selecionadas · preencher textura envolvente</button>
                      <button type="button" disabled={markBusy} onClick={() => { setDetectedMarks([]); setSelectedMarkIds([]); }} className="min-h-[52px] px-3 rounded-2xl bg-white/8 text-zinc-100 text-xs font-bold disabled:opacity-50">Limpar deteção</button>
                    </div>
                  </div>
                )}
                <p className="text-[11px] text-zinc-400">
                  Marca <strong className="text-zinc-200">só as letras/logo</strong> (não um retângulo grande): a textura real copia estrada/erva/pele vizinha e não desfoca. Pincel menor = melhor.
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

        {activeTool === 'cv' && (
          <div className="max-w-lg mx-auto space-y-2.5" aria-label="Ferramentas locais tipo OpenCV">
            <p className="text-sm font-black text-zinc-50">🧰 Ferramentas locais (tipo OpenCV, sem IA)</p>
            <p className="text-[11px] leading-tight text-zinc-300">{CV_LOCAL_NOTE} Toca numa ferramenta para aplicar já nesta foto. Para linhas de desenho usa Contornos.</p>
            <div className="grid grid-cols-2 gap-1.5">
              {CV_LOCAL_OPS.map((op) => (
                <button key={op.id} type="button" disabled={upscaleBusy} onClick={() => void handleCvLocal(op.id, op.label.replace(/^\S+\s/, ''))} className="min-h-[52px] px-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-[13px] font-black text-emerald-50 disabled:opacity-50">{op.label}</button>
              ))}
            </div>
            {naturalStatus && <p role="status" className="text-[11px] text-emerald-200">{naturalStatus}</p>}
            {onSendToDrawing && item && <button type="button" onClick={() => onSendToDrawing(item)} className="w-full min-h-[52px] px-3 rounded-2xl bg-violet-500 text-white text-sm font-black">✒️ Enviar esta foto para o Desenho (trace)</button>}
          </div>
        )}

        {activeTool === 'adjust' && (
          <div className="max-w-lg mx-auto space-y-2.5">
            <button type="button" disabled={upscaleBusy} onClick={() => void handleUpscaleImage()} className="w-full min-h-[52px] px-3 rounded-2xl bg-emerald-500 text-zinc-950 text-sm font-black disabled:opacity-60">{upscaleBusy ? 'A melhorar…' : '✨ Melhorar imagem 2× · detalhe'}</button>
            <p className="text-[10px] leading-tight text-zinc-400">{UPSCALE_NOTE} Sem quota, no aparelho.</p>
            <div className="space-y-1.5" aria-label="Ferramentas locais tipo OpenCV">
              <span className="text-[11px] font-bold text-zinc-200 block">🧰 Ferramentas locais (tipo OpenCV, sem IA)</span>
              <div className="flex flex-wrap gap-1.5">
                {CV_LOCAL_OPS.map((op) => (
                  <button key={op.id} type="button" disabled={upscaleBusy} onClick={() => void handleCvLocal(op.id, op.label.replace(/^\S+\s/, ''))} className="min-h-[44px] px-3 rounded-full bg-white/6 border border-white/12 text-[12px] font-bold text-zinc-100 disabled:opacity-50">{op.label}</button>
                ))}
              </div>
              <p className="text-[10px] leading-tight text-zinc-400">{CV_LOCAL_NOTE}</p>
            </div>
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
            {/* auditoria-abas-v168: temperatura + repor (faltava face a Canva/Photoshop) */}
            <label className="flex items-center justify-between gap-3 text-xs text-zinc-300">
              <span className="w-20">Temperatura</span>
              <input type="range" min={-50} max={50} value={adjustments.temperature ?? 0} aria-label="Temperatura frio quente"
                onChange={(e) => setAdjustments((a) => ({ ...a, temperature: Number(e.target.value) }))}
                onMouseUp={(e) => pushHistory(layers, { ...adjustments, temperature: Number((e.currentTarget as HTMLInputElement).value) }, 'Ajuste temperatura')}
                onTouchEnd={(e) => pushHistory(layers, { ...adjustments, temperature: Number((e.currentTarget as HTMLInputElement).value) }, 'Ajuste temperatura')}
                className="flex-1 accent-amber-400" />
              <span className="w-10 text-right font-mono">{adjustments.temperature ?? 0}</span>
            </label>
            {/* editor-avancado-v180: curvas, níveis e nitidez real */}
            <div className="rounded-2xl border border-white/12 bg-black/25 p-2.5 space-y-2" aria-label="Avançado curvas níveis nitidez">
              <div className="flex items-center gap-2.5">
                <svg viewBox="0 0 100 64" className="w-24 h-16 shrink-0 rounded-lg bg-black/50 border border-white/10" role="img" aria-label="Prévia da curva tonal">
                  <line x1="0" y1="64" x2="100" y2="0" stroke="#3f3f46" strokeDasharray="3 3" />
                  <polyline fill="none" stroke="#34d399" strokeWidth="2" points={Array.from({ length: 17 }, (_, i) => { const x = i * 16; const lut = buildToneLut(adjustments); return `${(x / 255) * 100},${64 - (lut[Math.min(255, x)] / 255) * 64}`; }).join(' ')} />
                </svg>
                <div className="min-w-0">
                  <p className="text-[11px] font-black text-zinc-100">📈 Curvas · Níveis · Nitidez</p>
                  <p className="text-[10px] leading-tight text-zinc-400">Sombras/meios/luzes como no Photoshop, ponto preto/branco, gama e nitidez real. Sai igual no Guardar/PNG/JPG.</p>
                </div>
              </div>
              {([
                ['curveShadows', 'Curva sombras', -50, 50, 0],
                ['curveMidtones', 'Curva meios', -50, 50, 0],
                ['curveHighlights', 'Curva luzes', -50, 50, 0],
                ['levelsBlack', 'Nível preto', 0, 120, 0],
                ['levelsWhite', 'Nível branco', 135, 255, 255],
                ['levelsGamma', 'Gama (meios)', 40, 220, 100],
                ['sharpness', 'Nitidez', 0, 100, 0],
              ] as const).map(([key, label, mn, mx, def]) => (
                <label key={key} className="flex items-center justify-between gap-3 text-xs text-zinc-300">
                  <span className="w-24 shrink-0">{label}</span>
                  <input type="range" min={mn} max={mx} value={adjustments[key] ?? def} aria-label={label}
                    onChange={(e) => setAdjustments((a) => ({ ...a, [key]: Number(e.target.value) }))}
                    onMouseUp={(e) => pushHistory(layers, { ...adjustments, [key]: Number((e.currentTarget as HTMLInputElement).value) }, label)}
                    onTouchEnd={(e) => pushHistory(layers, { ...adjustments, [key]: Number((e.currentTarget as HTMLInputElement).value) }, label)}
                    className="flex-1 accent-emerald-400" />
                  <span className="w-10 text-right font-mono">{adjustments[key] ?? def}</span>
                </label>
              ))}
              <button type="button" onClick={() => { const next = { ...adjustments, ...ADVANCED_DEFAULTS, effectIntensity: adjustments.effectIntensity ?? 100 }; setAdjustments(next); pushHistory(layers, next, 'Repor curvas/níveis/nitidez'); }} className="min-h-[40px] px-3 rounded-xl bg-white/6 border border-white/12 text-zinc-100 text-[11px] font-bold">↺ Repor curvas/níveis/nitidez</button>
            </div>
            <button type="button" onClick={() => { const next = { ...DEFAULT_ADJUSTMENTS, rotation: adjustments.rotation, flipH: adjustments.flipH }; setAdjustments(next); pushHistory(layers, next, 'Repor luz/cor'); setNaturalStatus('Luz/cor reposta ao original.'); }} className="min-h-[44px] px-3 rounded-xl bg-white/6 border border-white/12 text-zinc-100 text-xs font-bold">↺ Repor luz/cor</button>
          </div>
        )}

        {activeTool === 'effects' && (
          <div className="max-w-lg mx-auto space-y-3">
            <div>
              <p className="text-xs font-black text-zinc-100">✨ Efeitos</p>
              <p className="text-[11px] text-zinc-400">Código = efeito real na foto, sem quota. IA = visão (OpenRouter/NVIDIA/Gemini) recria em SVG ilustrado, com a tua chave. Toca num cartão para aplicar.</p>
            </div>
            {/* estilos-favoritos-v181: menu de favoritos / receitas guardadas */}
            <div className="rounded-2xl border border-amber-300/30 bg-amber-400/8 p-2.5 space-y-2" aria-label="Os meus favoritos de estilo">
              <p className="text-[11px] font-black text-amber-100">⭐ Os meus favoritos</p>
              <p className="text-[10px] leading-tight text-zinc-400">A tua memória de edição: guarda a receita toda (efeito + intensidade + opções + ajustes) e reutiliza com um toque — aqui ou pelo chat (“aplica o meu favorito … a @foto”).</p>
              {favoriteStyles.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {favoriteStyles.map((fav) => (
                    <span key={fav.id} className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-black/30 pl-1 pr-1 py-1">
                      <button type="button" disabled={!!effectBusy} onClick={() => void applyFavoriteStyle(fav)} aria-label={`Aplicar favorito ${fav.name}`} className="min-h-[36px] px-2.5 rounded-full text-[11px] font-black text-amber-100 disabled:opacity-60">⭐ {fav.name}{fav.uses ? ` · ${fav.uses}×` : ''}</button>
                      <button type="button" onClick={() => { persistFavorites(removeFavoriteStyle(favoriteStyles, fav.id)); setObjectStatus(`Favorito “${fav.name}” removido.`); }} aria-label={`Remover favorito ${fav.name}`} className="min-h-[36px] min-w-[36px] rounded-full text-zinc-400 text-xs font-black">✕</button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] text-zinc-500">Ainda sem favoritos: aplica um efeito, avalia 👍 e guarda — fica aqui para reutilizares.</p>
              )}
              {lastAppliedEffect && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-zinc-200">Último efeito: {lastAppliedEffect.effect.label} ({lastAppliedEffect.intensity}%) — ficou bom?</p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button type="button" onClick={() => saveCurrentAsFavorite('ok')} className="min-h-[40px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-[11px] font-black">👍 Ficou bom · guardar favorito</button>
                    <button type="button" onClick={() => saveCurrentAsFavorite('nok')} className="min-h-[40px] px-3 rounded-xl bg-white/8 border border-white/12 text-zinc-100 text-[11px] font-bold">👎 Não gostei</button>
                  </div>
                  <div className="flex gap-1.5">
                    <input value={favoriteName} onChange={(e) => setFavoriteName(e.target.value)} placeholder="Nome do meu estilo (ex.: Noite neon suave)" aria-label="Nome do estilo favorito" className="flex-1 min-w-0 min-h-[40px] rounded-xl bg-black/40 border border-white/12 px-3 text-xs text-zinc-100 placeholder:text-zinc-500" />
                    <button type="button" onClick={() => saveCurrentAsFavorite()} className="min-h-[40px] px-3 rounded-xl bg-amber-400 text-zinc-950 text-[11px] font-black shrink-0">⭐ Guardar estilo</button>
                  </div>
                </div>
              )}
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar" role="tablist" aria-label="Categorias de efeitos">
              {EFFECT_CATEGORIES.map((cat) => (
                <button key={cat.id} type="button" role="tab" aria-selected={effectCategory === cat.id} onClick={() => setEffectCategory(cat.id)} className={`min-h-[40px] px-3.5 rounded-full text-xs font-black whitespace-nowrap shrink-0 ${effectCategory === cat.id ? 'bg-zinc-100 text-zinc-950' : 'bg-white/6 border border-white/12 text-zinc-200'}`}>{cat.label}</button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-[11px] font-bold text-zinc-300">Intensidade (código)
              <input type="range" min={20} max={100} value={effectIntensity} onChange={(e) => setEffectIntensity(Number(e.target.value))} aria-label="Intensidade do efeito" className="flex-1 accent-emerald-500" />{effectIntensity}%
            </label>
          <details className="rounded-2xl border border-white/12 bg-black/25 p-2.5" aria-label="Configurações avançadas do efeito">
            <summary className="min-h-[40px] flex items-center text-[11px] font-black text-zinc-100 cursor-pointer">⚙️ Configurações avançadas do efeito</summary>
            <p className="text-[10px] text-zinc-400 mb-1.5">Ajusta antes de tocar no cartão: se a luz ficar exagerada, baixa aqui. Vale para os efeitos Código (editor e trace).</p>
            {([['light', 'Luz', -60, 60], ['contrast', 'Contraste', -60, 80], ['saturation', 'Cor', -80, 100], ['warmth', 'Calor', -60, 60]] as const).map(([key, label, mn, mx]) => (
              <label key={key} className="flex items-center gap-2 text-[11px] font-bold text-zinc-300">{label}
                <input type="range" min={mn} max={mx} value={effectOpts[key]} onChange={(e) => setEffectOpts((o) => ({ ...o, [key]: Number(e.target.value) }))} aria-label={`${label} do efeito`} className="flex-1 accent-fuchsia-400" />{effectOpts[key]}
              </label>
            ))}
            <label className="flex items-center gap-2 text-[11px] font-bold text-zinc-300">Divisão metade P&B
              <input type="range" min={10} max={90} value={Math.round(effectOpts.split * 100)} onChange={(e) => setEffectOpts((o) => ({ ...o, split: Number(e.target.value) / 100 }))} aria-label="Divisão do efeito metade preto e branco" className="flex-1 accent-zinc-200" />{Math.round(effectOpts.split * 100)}%
            </label>
            <button type="button" onClick={() => setEffectOpts({ light: 0, contrast: 0, saturation: 0, warmth: 0, split: 0.5 })} className="mt-1 min-h-[40px] px-3 rounded-xl bg-white/8 border border-white/12 text-zinc-100 text-[11px] font-bold">↺ Repor avançadas</button>
          </details>

            <div className="grid grid-cols-3 gap-2">
              {GALLERY_EFFECTS.filter((ef) => ef.category === effectCategory).map((ef) => (
                <button key={ef.id} type="button" disabled={!!effectBusy} onClick={() => void applyGalleryEffect(ef)} aria-label={`Aplicar efeito ${ef.label}`} className="rounded-2xl overflow-hidden border border-white/12 bg-white/4 text-left disabled:opacity-60">
                  <span className="relative block">
                    <img src={item.imageUrl} alt="" loading="lazy" className="w-full h-24 object-cover bg-zinc-800" style={{ filter: ef.previewFilter }} />
                    <span className="absolute top-1.5 left-1.5 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-black/65 text-emerald-200">{ef.kind === 'ai' ? '✨ IA' : 'Código'}</span>
                    {effectBusy === ef.id && <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-[11px] font-black text-white">⏳ A aplicar…</span>}
                  </span>
                  <span className="block px-2 pt-1.5 text-[11px] font-black text-zinc-100 leading-tight">{ef.label}</span>
                  <span className="block px-2 pb-2 text-[9px] leading-tight text-zinc-400">{ef.hint}</span>
                </button>
              ))}
            </div>
            {aiEffectSvg && (
              <div className="rounded-2xl border border-fuchsia-300/30 bg-fuchsia-400/8 p-2">
                <p className="text-[11px] font-black text-fuchsia-100 mb-1.5">Prévia do efeito IA (SVG ilustrado)</p>
                <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(aiEffectSvg)}`} alt="Prévia do efeito IA" className="w-full max-h-64 object-contain rounded-xl bg-white" />
              </div>
            )}
            <div>
              <p className="text-[11px] font-black text-zinc-300 mb-1.5">Filtros rápidos (sem camada nova)</p>
              {/* editor-avancado-v180: intensidade também nos filtros rápidos */}
              <label className="flex items-center gap-2 text-[11px] font-bold text-zinc-300 mb-1.5">Intensidade do filtro rápido
                <input type="range" min={0} max={100} value={adjustments.effectIntensity ?? 100} aria-label="Intensidade do filtro rápido"
                  onChange={(e) => setAdjustments((a) => ({ ...a, effectIntensity: Number(e.target.value) }))}
                  onMouseUp={(e) => pushHistory(layers, { ...adjustments, effectIntensity: Number((e.currentTarget as HTMLInputElement).value) }, 'Intensidade do filtro')}
                  onTouchEnd={(e) => pushHistory(layers, { ...adjustments, effectIntensity: Number((e.currentTarget as HTMLInputElement).value) }, 'Intensidade do filtro')}
                  className="flex-1 accent-fuchsia-400" />{adjustments.effectIntensity ?? 100}%
              </label>
              <div className="flex flex-wrap gap-2">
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
            </div>
          </div>
        )}


        {activeTool === 'backgrounds' && (
          <div className="max-w-lg mx-auto space-y-3">
            <div>
              <p className="text-xs font-black text-zinc-100">🖼️ Fundos e molduras</p>
              <p className="text-[11px] text-zinc-400">Fundo atrás da foto: cores da app, a tua biblioteca, dispositivo ou web licenciada. Com “moldura atrás”, a foto encolhe uma vez e o fundo aparece à volta.</p>
              <label className="mt-2 flex items-center gap-2 text-[11px] font-bold text-zinc-200"><input type="checkbox" checked={bgFrameMode} onChange={(e) => setBgFrameMode(e.target.checked)} className="w-5 h-5 accent-emerald-500" /> Moldura atrás (encolher foto 12% na 1ª vez)</label>
            </div>
            <div>
              <p className="text-[11px] font-black text-zinc-300 mb-1.5">Fundos de cor / gradiente da app</p>
              <div className="grid grid-cols-4 gap-1.5">
                {BACKGROUND_PRESETS.map((preset) => (
                  <button key={preset.id} type="button" aria-label={`Fundo ${preset.name}`} onClick={() => void applyBackgroundDataUrl(makeBackgroundDataUrl(preset, canvasSize.width, canvasSize.height), preset.name)} className="min-h-[52px] rounded-xl border border-white/15 text-[10px] font-black text-white [text-shadow:0_1px_3px_rgba(0,0,0,.8)] px-1" style={{ background: preset.colors.length > 1 ? `linear-gradient(${preset.angle ?? 135}deg, ${preset.colors.join(',')})` : preset.colors[0] }}>{preset.name}</button>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input type="color" aria-label="Cor inicial do fundo" value={bgCustomA} onChange={(e) => setBgCustomA(e.target.value)} className="w-11 h-11 rounded-xl bg-black/40 border border-white/20 p-1" />
                <input type="color" aria-label="Cor final do fundo" value={bgCustomB} onChange={(e) => setBgCustomB(e.target.value)} className="w-11 h-11 rounded-xl bg-black/40 border border-white/20 p-1" />
                <button type="button" onClick={() => void applyBackgroundDataUrl(makeBackgroundDataUrl({ id: 'custom', name: 'A minha cor', colors: [bgCustomA, bgCustomB], angle: 135 }, canvasSize.width, canvasSize.height), 'A minha cor')} className="min-h-[44px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-black">Aplicar a minha cor</button>
                <button type="button" onClick={() => removeBackgroundOrFrame('bg')} className="min-h-[44px] px-3 rounded-xl bg-white/6 border border-white/12 text-zinc-100 text-xs font-bold">Remover fundo</button>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-black text-zinc-300 mb-1.5">Molduras de cor (por cima)</p>
              <div className="flex flex-wrap gap-1.5">
                {FRAME_PRESETS.map((preset) => (
                  <button key={preset.id} type="button" onClick={() => { setFrameColor(preset.color); applyFrameDataUrl(makeFrameDataUrl(preset, frameThickness, canvasSize.width, canvasSize.height), preset.name); }} className="min-h-[44px] px-3 rounded-xl bg-white/6 border-2 text-[11px] font-black text-zinc-100" style={{ borderColor: preset.color }}>{preset.name}</button>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input type="color" aria-label="Cor da moldura" value={frameColor} onChange={(e) => setFrameColor(e.target.value)} className="w-11 h-11 rounded-xl bg-black/40 border border-white/20 p-1" />
                <label className="flex items-center gap-2 flex-1 min-w-[150px] text-[11px] text-zinc-300">Espessura<input type="range" min={1} max={10} step={0.5} value={frameThickness} onChange={(e) => setFrameThickness(Number(e.target.value))} aria-label="Espessura da moldura" className="flex-1 accent-emerald-500" />{frameThickness}%</label>
                <button type="button" onClick={() => applyFrameDataUrl(makeFrameDataUrl({ id: 'custom', name: 'A minha moldura', color: frameColor, style: 'classic' }, frameThickness, canvasSize.width, canvasSize.height), 'A minha moldura')} className="min-h-[44px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-black">Aplicar moldura</button>
                <button type="button" onClick={() => removeBackgroundOrFrame('frame')} className="min-h-[44px] px-3 rounded-xl bg-white/6 border border-white/12 text-zinc-100 text-xs font-bold">Remover moldura</button>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-black text-zinc-300 mb-1.5">🌐 Fundos da web licenciada</p>
              <p className="text-[11px] text-zinc-400 mb-1.5">Openverse/Wikimedia sem chave; Pexels/Pixabay/Unsplash se tiveres chave em Definições. Atribuição guardada; sem Google/Bing.</p>
              <div className="flex gap-1.5">
                <input type="text" value={bgWebQuery} onChange={(e) => setBgWebQuery(e.target.value)} aria-label="Pesquisar fundos web" placeholder="praia, cidade, floresta, céu…" className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-black/50 border border-white/12 text-xs text-zinc-100" />
                <button type="button" disabled={bgBusy} onClick={() => void handleSearchWebBackgrounds()} className="min-h-[44px] px-3 rounded-xl bg-sky-500 text-zinc-950 text-xs font-black disabled:opacity-50">{bgBusy ? '⏳ A procurar…' : 'Pesquisar fundos'}</button>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">{['praia por do sol','cidade noite','floresta','ceu estrelado','montanha','parede textura'].map((q) => <button key={q} type="button" onClick={() => setBgWebQuery(q)} className="min-h-[36px] px-2.5 rounded-full bg-white/6 border border-white/12 text-[11px] font-bold text-zinc-200">{q}</button>)}</div>
              {bgWebResults.length > 0 && <div className="mt-2 grid grid-cols-3 gap-1.5">{bgWebResults.map((r) => (
                <button key={r.id} type="button" disabled={bgBusy} onClick={() => void handleUseWebBackground(r)} aria-label={`Usar fundo ${r.title} de ${r.source}`} className="rounded-xl overflow-hidden border border-white/15 text-left disabled:opacity-50">
                  <img src={r.thumbUrl} alt="" loading="lazy" className="w-full h-20 object-cover bg-black/40" />
                  <span className="block px-1.5 py-1 text-[9px] leading-tight text-zinc-300 truncate">{r.source} · {r.license}</span>
                </button>))}</div>}
            </div>
            <div>
              <p className="text-[11px] font-black text-zinc-300 mb-1.5">📚 A minha biblioteca de fundos ({bgLibrary.length})</p>
              <div className="flex flex-wrap gap-1.5">
                <label className="min-h-[44px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-black flex items-center cursor-pointer">⬆ Importar do dispositivo<input type="file" accept="image/*" className="hidden" aria-label="Importar fundo do dispositivo" onChange={(e) => { void handleImportBackgroundFile(e.target.files); e.target.value = ''; }} /></label>
                <button type="button" onClick={handleSaveCurrentBackground} className="min-h-[44px] px-3 rounded-xl bg-white/6 border border-white/12 text-zinc-100 text-xs font-bold">Guardar fundo atual</button>
                <button type="button" onClick={handleExportCurrentBackground} className="min-h-[44px] px-3 rounded-xl bg-white/6 border border-white/12 text-zinc-100 text-xs font-bold">⬇ Exportar fundo atual</button>
                <button type="button" onClick={handleExportBgLibrary} className="min-h-[44px] px-3 rounded-xl bg-white/6 border border-white/12 text-zinc-100 text-xs font-bold">⬇ Exportar biblioteca</button>
                <label className="min-h-[44px] px-3 rounded-xl bg-white/6 border border-white/12 text-zinc-100 text-xs font-bold flex items-center cursor-pointer">⬆ Importar biblioteca<input type="file" accept="application/json,.json" className="hidden" aria-label="Importar biblioteca de fundos" onChange={(e) => { void handleImportBgLibrary(e.target.files); e.target.value = ''; }} /></label>
              </div>
              {bgLibrary.length === 0 ? <p className="mt-2 text-[11px] text-zinc-500">Ainda vazia: importa do dispositivo/web ou guarda o fundo atual. Fica neste telemóvel; exporta para levar para outro.</p> :
              <div className="mt-2 grid grid-cols-3 gap-1.5">{bgLibrary.map((bg) => (
                <div key={bg.id} className="rounded-xl overflow-hidden border border-white/15">
                  <button type="button" onClick={() => void applyBackgroundDataUrl(bg.dataUrl, bg.name, bg.attribution)} aria-label={`Usar fundo guardado ${bg.name}`} className="block w-full text-left">
                    <img src={bg.dataUrl} alt="" className="w-full h-20 object-cover bg-black/40" />
                    <span className="block px-1.5 py-1 text-[9px] leading-tight text-zinc-300 truncate">{bg.name}</span>
                  </button>
                  <button type="button" aria-label={`Apagar fundo guardado ${bg.name}`} onClick={() => persistBgLibrary(bgLibrary.filter((x) => x.id !== bg.id), `Fundo “${bg.name}” apagado da biblioteca.`)} className="w-full min-h-[36px] bg-white/6 text-[11px] font-bold text-zinc-300">Apagar</button>
                </div>))}</div>}
            </div>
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
                  <span className="text-[11px] font-bold text-zinc-300 self-center">Nome da camada</span>
                  <input type="text" value={selectedLayer.name} placeholder="ex.: carro, copo, roda" aria-label="Nome da camada" onChange={(e) => setLayers((prev) => prev.map((l) => l.id === selectedLayer.id ? { ...l, name: e.target.value } : l))} className="flex-1 min-w-[130px] min-h-[40px] px-2 rounded-lg bg-black/50 border border-white/10 text-xs text-zinc-100" />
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

            {/* estilos-texto-v169: um toque aplica o estilo ao texto selecionado (ou ao próximo) */}
            <div className="grid grid-cols-3 min-[430px]:grid-cols-4 gap-1.5" aria-label="Estilos de texto">
              {TEXT_STYLES.map((st) => {
                const active = (selectedLayer?.type === 'text' ? (selectedLayer.textStyle || 'normal') : newTextStyle) === st.id;
                return (
                  <button key={st.id} type="button" aria-pressed={active}
                    onClick={() => {
                      setNewTextStyle(st.id);
                      if (selectedLayer?.type === 'text') {
                        const next = layers.map((l) => (l.id === selectedLayer.id ? applyTextStyle(l, st.id) : l));
                        setLayers(next); pushHistory(next, adjustments, `Estilo texto ${st.label}`);
                      }
                    }}
                    style={{ fontFamily: st.fontFamily, fontWeight: st.fontWeight, fontStyle: st.italic ? 'italic' : 'normal', letterSpacing: Math.min(3, st.letterSpacing), color: st.id === 'neon' ? '#67e8f9' : st.id === 'ouro' ? '#fbbf24' : st.id === 'retro' ? '#fde68a' : undefined, textShadow: st.id === 'neon' ? '0 0 8px #22d3ee' : st.id === 'sombra3d' ? '2px 2px 0 #000' : undefined, background: st.id === 'caixa' ? 'rgba(0,0,0,0.85)' : undefined }}
                    className={`min-h-[48px] px-1.5 rounded-xl text-[13px] ${active ? 'bg-emerald-500 text-zinc-950' : 'bg-white/6 border border-white/12 text-zinc-100'}`}>{st.label}</button>
                );
              })}
            </div>
            {layers.some((l) => l.type === 'text') && (
              <div className="flex flex-wrap gap-1.5" aria-label="Textos na imagem">
                {layers.filter((l) => l.type === 'text').map((l) => (
                  <button key={l.id} type="button" onClick={() => setActiveLayerId(l.id)} className={`min-h-[44px] px-3 rounded-xl text-xs font-bold ${selectedLayer?.id === l.id ? 'bg-emerald-500 text-zinc-950' : 'bg-white/6 border border-white/12 text-zinc-100'}`}>T · {(l.text || '').slice(0, 18)}</button>
                ))}
              </div>
            )}

            {selectedLayer?.type === 'text' && (
              <div className="space-y-2">
              {/* auditoria-abas-v168: editar texto existente, fonte e contorno */}
              <div className="flex items-center gap-2">
                <input type="text" value={selectedLayer.text || ''} aria-label="Editar texto selecionado"
                  onChange={(e) => { const text = e.target.value; setLayers((prev) => prev.map((l) => (l.id === selectedLayer.id ? { ...l, text, name: `Texto: ${text.slice(0, 12)}` } : l))); }}
                  className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-black/60 border border-white/10 text-xs text-zinc-100" />
                <input type="color" value={selectedLayer.color || '#ffffff'} aria-label="Cor do texto selecionado"
                  onChange={(e) => { const color = e.target.value; setLayers((prev) => prev.map((l) => (l.id === selectedLayer.id ? { ...l, color } : l))); }}
                  className="w-11 h-11 rounded-xl bg-transparent border border-white/15 shrink-0" />
              </div>
              <div className="flex flex-wrap gap-1.5" aria-label="Fonte do texto">
                {[{ label: 'Moderna', value: '"Plus Jakarta Sans", sans-serif' }, { label: 'Clássica', value: 'Georgia, serif' }, { label: 'Impacto', value: 'Impact, "Arial Black", sans-serif' }, { label: 'Manuscrita', value: '"Comic Sans MS", cursive' }].map((f) => (
                  <button key={f.label} type="button" aria-pressed={(selectedLayer.fontFamily || '"Plus Jakarta Sans", sans-serif') === f.value}
                    onClick={() => { const next = layers.map((l) => (l.id === selectedLayer.id ? { ...l, fontFamily: f.value } : l)); setLayers(next); pushHistory(next, adjustments, `Fonte ${f.label}`); }}
                    className={`min-h-[44px] px-3 rounded-xl text-xs font-bold ${(selectedLayer.fontFamily || '"Plus Jakarta Sans", sans-serif') === f.value ? 'bg-emerald-500 text-zinc-950' : 'bg-white/6 border border-white/12 text-zinc-100'}`}>{f.label}</button>
                ))}
                <button type="button" aria-pressed={selectedLayer.textOutline !== false}
                  onClick={() => { const next = layers.map((l) => (l.id === selectedLayer.id ? { ...l, textOutline: l.textOutline === false } : l)); setLayers(next); pushHistory(next, adjustments, 'Contorno do texto'); }}
                  className="min-h-[44px] px-3 rounded-xl bg-white/6 border border-white/12 text-zinc-100 text-xs font-bold">Contorno {selectedLayer.textOutline !== false ? 'ligado' : 'desligado'}</button>
                              {(['left', 'center', 'right'] as const).map((a) => (
                  <button key={a} type="button" aria-pressed={(selectedLayer.textAlign || 'center') === a} aria-label={`Alinhar ${a === 'left' ? 'esquerda' : a === 'right' ? 'direita' : 'centro'}`}
                    onClick={() => { const next = layers.map((l) => (l.id === selectedLayer.id ? { ...l, textAlign: a } : l)); setLayers(next); pushHistory(next, adjustments, 'Alinhamento do texto'); }}
                    className={`min-h-[44px] px-3 rounded-xl text-xs font-bold ${(selectedLayer.textAlign || 'center') === a ? 'bg-emerald-500 text-zinc-950' : 'bg-white/6 border border-white/12 text-zinc-100'}`}>{a === 'left' ? '⬅' : a === 'right' ? '➡' : '↔'}</button>
                ))}
                <button type="button" aria-pressed={(selectedLayer.fontWeight ?? 700) >= 800}
                  onClick={() => { const next = layers.map((l) => (l.id === selectedLayer.id ? { ...l, fontWeight: (l.fontWeight ?? 700) >= 800 ? 500 : 900 } : l)); setLayers(next); pushHistory(next, adjustments, 'Negrito do texto'); }}
                  className="min-h-[44px] px-3 rounded-xl bg-white/6 border border-white/12 text-zinc-100 text-xs font-black">B Negrito</button>
                <button type="button" aria-pressed={selectedLayer.fontStyle === 'italic'}
                  onClick={() => { const next = layers.map((l) => (l.id === selectedLayer.id ? { ...l, fontStyle: l.fontStyle === 'italic' ? 'normal' as const : 'italic' as const } : l)); setLayers(next); pushHistory(next, adjustments, 'Itálico do texto'); }}
                  className="min-h-[44px] px-3 rounded-xl bg-white/6 border border-white/12 text-zinc-100 text-xs font-bold italic">I Itálico</button>
              </div>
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
                    min={14}
                    max={110}
                    value={selectedLayer.fontSize ?? 36}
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
              </div>
            )}
          </div>
        )}

        {activeTool === 'transform' && (
          <div className="max-w-lg mx-auto space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => rotateSceneBy(90, adjustments, 'Rodar 90°')}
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
                onChange={(e) => setCropAspect(e.target.value as typeof cropAspect)}
                aria-label="Formato do recorte"
                className="min-h-[44px] px-2.5 rounded-xl bg-black/60 border border-white/10 text-xs text-zinc-100"
              >
                <option value="1:1">Recorte 1:1 (quadrado)</option>
                <option value="4:5">Recorte 4:5 (Instagram)</option>
                <option value="3:4">Recorte 3:4 (retrato)</option>
                <option value="9:16">Recorte 9:16 (Reels/Stories)</option>
                <option value="4:3">Recorte 4:3</option>
                <option value="16:9">Recorte 16:9 (vídeo)</option>
              </select>
              <button
                type="button"
                onClick={() => void handleApplyCrop()}
                className="min-h-[40px] px-3 rounded-xl bg-sky-500/20 text-sky-300 text-xs font-semibold flex items-center gap-1.5"
              >
                <Crop className="w-3.5 h-3.5" /> Aplicar recorte
              </button>
            </div>
            {/* editor-avancado-v180: recorte livre com prévia na imagem */}
            <div className="rounded-2xl border border-sky-400/25 bg-sky-500/8 p-2.5 space-y-2" aria-label="Recorte livre">
              <div className="flex gap-1.5" role="tablist" aria-label="Modo de recorte">
                <button type="button" role="tab" aria-selected={cropMode === 'aspect'} onClick={() => setCropMode('aspect')} className={`min-h-[40px] px-3 rounded-xl text-[11px] font-black ${cropMode === 'aspect' ? 'bg-sky-400 text-zinc-950' : 'bg-white/6 border border-white/12 text-zinc-200'}`}>Proporção (centro)</button>
                <button type="button" role="tab" aria-selected={cropMode === 'free'} onClick={() => setCropMode('free')} className={`min-h-[40px] px-3 rounded-xl text-[11px] font-black ${cropMode === 'free' ? 'bg-sky-400 text-zinc-950' : 'bg-white/6 border border-white/12 text-zinc-200'}`}>✂️ Recorte livre</button>
              </div>
              {cropMode === 'free' && (<>
                <p className="text-[10px] text-zinc-400">Corta a percentagem que quiseres de cada lado — o retângulo azul na imagem mostra exatamente o que fica. Depois toca <b>Aplicar recorte</b>.</p>
                {([['left', 'Cortar esquerda'], ['right', 'Cortar direita'], ['top', 'Cortar cima'], ['bottom', 'Cortar baixo']] as const).map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between gap-3 text-xs text-zinc-300">
                    <span className="w-28 shrink-0">{label}</span>
                    <input type="range" min={0} max={60} value={freeCrop[key]} aria-label={label}
                      onChange={(e) => setFreeCrop((c) => ({ ...c, [key]: Number(e.target.value) }))}
                      className="flex-1 accent-sky-400" />
                    <span className="w-10 text-right font-mono">{freeCrop[key]}%</span>
                  </label>
                ))}
                <p className="text-[10px] font-semibold text-sky-200">Fica: {freeCropRect(canvasSize.width, canvasSize.height, freeCrop.left, freeCrop.top, freeCrop.right, freeCrop.bottom).cw}×{freeCropRect(canvasSize.width, canvasSize.height, freeCrop.left, freeCrop.top, freeCrop.right, freeCrop.bottom).ch}px</p>
              </>)}
            </div>
            {/* auditoria-abas-v168: endireitar fino, como Canva/Photoshop */}
            <label className="flex items-center justify-between gap-3 text-xs text-zinc-300">
              <span className="w-20">Endireitar</span>
              <input type="range" min={-15} max={15} step={0.5} aria-label="Endireitar graus"
                value={adjustments.rotation - Math.round(adjustments.rotation / 90) * 90}
                onChange={(e) => { const fine = Number(e.target.value); setAdjustments((a) => ({ ...a, rotation: Math.round(a.rotation / 90) * 90 + fine })); }}
                onMouseUp={(e) => pushHistory(layers, { ...adjustments, rotation: Math.round(adjustments.rotation / 90) * 90 + Number((e.currentTarget as HTMLInputElement).value) }, 'Endireitar')}
                onTouchEnd={(e) => pushHistory(layers, { ...adjustments, rotation: Math.round(adjustments.rotation / 90) * 90 + Number((e.currentTarget as HTMLInputElement).value) }, 'Endireitar')}
                className="flex-1 accent-sky-400" />
              <span className="w-12 text-right font-mono">{(adjustments.rotation - Math.round(adjustments.rotation / 90) * 90).toFixed(1)}°</span>
            </label>
          </div>
        )}
        </>)}
          </div>
        )}
      </div>

      {/* Barra de ferramentas inferior do Editor com scroll horizontal suave */}
      <nav aria-label="Ferramentas do editor" className="editor-nav border-t border-white/10 bg-[#070a09] px-1 py-1.5 flex items-stretch gap-0.5 shrink-0 min-w-0 max-w-full">
        {(
          [
            { id: 'objects', label: 'Objetos', icon: Shapes },
            { id: 'clean', label: 'Limpar', icon: WandSparkles },
            { id: 'layers', label: 'Camadas', icon: Layers },
            { id: 'backgrounds', label: 'Fundos', icon: ImageIcon },
            { id: 'text', label: 'Texto', icon: Type },
            { id: 'adjust', label: 'Luz', icon: SlidersHorizontal },
            { id: 'cv', label: 'Ferram. locais', icon: Wrench }, // cv-visivel-v482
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
                // sem-mascara-v166: modos transitórios não vazam
                // entre abas (lasso/pan presos = aba "morta").
                setActiveTool(tab.id);
                setShowIdeas(false);
                setSheetCollapsed(false);
                setLassoMode(false);
                setBgPickMode(false);
                setPanMode(false);
                pointersRef.current.clear();
                pinchRef.current = null;
                dragModeRef.current = 'none';
                isDrawingRef.current = false;
              }}
              className={`min-h-[48px] flex-1 min-w-0 px-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-medium transition-colors ${
                active ? 'bg-emerald-500/18 text-emerald-300' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="max-w-full text-center leading-[1.05] break-words" data-rotulo="rotulos-sem-truncar-v473">{tab.label}</span>
            </button>
          );
        })}
      </nav>
      <ConfirmDialog
        open={closeConfirmOpen}
        title="Fechar sem guardar?"
        message="Tens edições por guardar neste editor. Se fechares agora, perdes essas alterações."
        detail="Toca Continuar a editar e depois Guardar para ficar na galeria."
        confirmLabel="Fechar sem guardar"
        cancelLabel="Continuar a editar"
        onConfirm={() => { setCloseConfirmOpen(false); onClose(); }}
        onCancel={() => setCloseConfirmOpen(false)}
      />
    </div>
  );
};
