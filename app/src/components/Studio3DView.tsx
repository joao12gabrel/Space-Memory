// painel-studio-essencial-v307: só o essencial, profissional e funcional — cena primeiro, sem duplicados.
// studio-3d-blender-v184: viewport/outliner/propriedades/timeline estilo
// Blender, leve para o telemóvel. Arrastar orbita; timeline reproduz
// animações e keyframes; personagens vêm da galeria ou do chat.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Copy, Download, Eye, EyeOff, Gamepad2, KeyRound, Lock, Pause, Play, Plus, RotateCcw, Sparkles, Trash2, Unlock, Video, Wrench } from 'lucide-react'; // vida-camara-reorganizado-v193
import type { GalleryItem } from '../types/spaceMemory';
import { galleryItemLabel } from '../services/chatGalleryTasks';
import { SpriteStudioPanel } from './SpriteStudioPanel'; // sprites-licenciados-pintar-js3d-v185
import { Assets3DPanel } from './Assets3DPanel'; // assets-texturas-licenciados-v192
import { GameStudioAiPanel } from './GameStudioAiPanel'; // glb-datasets-gamestudio-ai-v197
import { SceneDocumentPanel } from './SceneDocumentPanel';
import { GameAudioPanel } from './GameAudioPanel'; // audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204 // scene-document-commandbus-glb-preflight-credits-v203
import { executeSceneCommand } from '../services/sceneDocument'; // scene-document-commandbus-glb-preflight-credits-v203
import { RealisticViewport, type RealisticStats } from './RealisticViewport'; // motor-realista-webgl-godot-v202 (reserva)
import { ThreeViewport } from './ThreeViewport'; // react-321-duplicado-v209: sem lazy chunk React (query ?v duplicava React); Three.js continua import dinamico dentro do viewport
import { buildGodotExport, loadQuality, loadRenderMode, QUALITY_PROFILES, saveQuality, saveRenderMode, type Quality3D, type RenderMode3D } from '../services/realistic3d'; // motor-realista-webgl-godot-v202
import { applyTextureToObject, type TextureSource } from '../services/assets3d'; // assets-texturas-licenciados-v192
import { GAME3D_ROLE_LABEL, game3dChecklist, repairGame3D } from '../services/game3d';
import { applyAllHybridFixes, applyHybridFix, autocorrectSceneAtCreation, diagnoseHybridFixes } from '../services/hybridFix'; // v287 hibrido um clique; v293 autocorreção cena×plano
import { GAME_FLOW_STEPS, gameFlowStep } from '../services/designSystem'; // v330 fluxo visível
import { canRedoSceneEdit, latestSceneSnapshot, redoSceneEdit, rollbackSceneEdit, snapshotBeforeEdit } from '../services/sceneSnapshots'; // v294 snapshot/rollback por edição
import { generateClosedMap } from '../services/mapLife'; // v301 gerar mapa à vontade
import { EDITABLE_SYSTEMS, blueprintHistoryState, editBlueprintCamera, editBlueprintSystem, redoBlueprint, undoBlueprint } from '../services/blueprintEditor'; // v305 blueprint editável/versões
import { applyGameReference, GAME_REFERENCES } from '../services/gameSkill3d'; // skill-3d-inteligente-v188
import { applyBlueprintToProject, buildGameBlueprint } from '../services/gameBlueprintEcs'; // v267 seletor mapa fechado/género
import { backupProjectIfUnsaved, deleteSavedGame, loadSavedGames, persistSavedGames, projectNeedsSaveWarning, remixSavedGame, SAVED_GAMES_EVENT, saveGameToLibrary, type SavedGame } from '../services/savedGames'; // v237+v245 projetos sincronizados/remix
import { CHEATS, cheatCode, sanitizeCheats } from '../services/gameCheats'; // v245 cheats opcionais
import { parseMissionChat } from '../services/gameHome'; // v237 missoes
import { encodeSharedGameLink } from '../services/shareGame'; // memoria-semantica-recast-mapa-projeto-partilha-v238
import { CONTROL_PROFILES, controlsSummary } from '../services/gameControls'; // preview-fullscreen-controlos-v190
import { MATERIAL_PRESETS, drawTexturedPolygon, materialPreset } from '../services/materials3d'; // texturas-materiais-animacao-realista-v191
import { applyWorldFromText, buildWorldCode, normalizeWorld3D, randomNewMap, terrainHeightAt, WORLD_ENVIRONMENTS, worldLabel, wrapWorldCodeTest, type WorldEnvironment } from '../services/terrain3d'; // botoes-novo-mapa-glb-visivel-v211
import { recoverPolyHavenModel } from '../services/gameSources';
import { ACCESSORIES, CHARACTER_FORMS, defaultAppearance, sanitizeAppearance, SKINS, VEHICLES } from '../services/gameSkins';
import { SHOP_ITEMS, loadShopWallet, saveShopWallet, shopBuy, shopEquip } from '../services/horrorTower'; // v317 loja skins/skate moedas do jogo
import { ANIMALS } from '../services/gameLife'; // v236 animais/semaforos // pes-chao-personagens-variados-export-pwa-apk-v234
import { buildCapacitorExportFiles, buildPlayableGameHtml, buildPwaExportFiles, buildZipBlob, downloadBlob, exportSlug } from '../services/gameExport'; // skins-acessorios-armas-veiculos-fontes-glb-v229
import { attachGlbSource } from '../services/gameStudioAi'; // mundo-grande-terreno-ambientes-v194 mundo-infinito-loop-mapa-ia-viewport-v195
import { verifyCodeBlock } from '../services/codeVerifier'; // mundo-grande-terreno-ambientes-v194: testar código em sandbox
import { compileTestAndUpdate, PENDING_GLB_KEY, sandboxReport } from '../services/aiSandbox'; // ai-sandbox-compilar-testar-v198
import type { StockImageKeys } from '../services/imageWebSearch';
import {
  addGalleryCharacter3D, addKeyframe, ANIMATION_LABEL, applyAppearanceToObject, applySkinToObject, buildObj, buildStudio3DHtml, makeAnimalObject, makeHoleObject, makeHouseObject, makeStairsObject, makeTrafficCrossing, makeVehicleObject,
  downloadStudio3D, KIND_ICON, KIND_LABEL, loadStudio3DProject, makeObject3D, defaultStudio3DProject,
  ACTOR_BEHAVIOR_LABEL, CAMERA_FOLLOW_LABEL, CAMERA_FOLLOW_MODES, DEFAULT_GAME3D, DEFAULT_GAME_LOGIC, ensureAnimatedPlayer, flushStudio3DSave, isAnimatedPlayer, normalizeCamera, sanitizeCameraFollowMode, sanitizeGameLogic, sanitizeStudio3DProject, type ActorBehavior3D, type CameraFollowMode, onStudio3DSaveError, projectGrid, projectScene, saveStudio3DProject, STUDIO3D_HELP,
  type Animation3DKind, type Camera3D, type Game3DRole, type Object3D, type Object3DKind, type Studio3DProject,
} from '../services/studio3d';

const KINDS: Object3DKind[] = ['character', 'ball', 'house', 'stairs', 'hole', 'cube', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'plane']; // v237 casa/escadas/buraco // graficos-3d-limpos-fullscreen-bola-v196
const ANIMATIONS = Object.keys(ANIMATION_LABEL) as Animation3DKind[];

export function Studio3DView({ gallery, activeProjectId, stockKeys, onSaveGalleryItem, onOpenGallery, onOpenSettings, slmConfigured, onPreviewGame }: {
  gallery: GalleryItem[];
  activeProjectId: string;
  stockKeys: StockImageKeys;
  onSaveGalleryItem: (item: GalleryItem) => void;
  onOpenGallery: () => void;
  onOpenSettings: () => void;
  slmConfigured: boolean;
  onPreviewGame: () => void;
}) {
  const [project, setProject] = useState<Studio3DProject>(() => loadStudio3DProject());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [camera, setCameraState] = useState<Camera3D>(() => { const bp:any=(project.game?.logic as any)?.blueprint; return normalizeCamera(bp?.camera?{yaw:bp.camera?.yaw,pitch:bp.camera?.pitch,zoom:bp.camera?.zoom}:{ yaw: project.game?.cameraYaw ?? -18, pitch: project.game?.cameraPitch ?? 20, zoom: project.game?.cameraZoom ?? 1.55 }); }) // v253 camara do blueprint
  const setCamera = (next: Camera3D | ((c: Camera3D) => Camera3D)) =>
    setCameraState((prev) => normalizeCamera(typeof next === 'function' ? (next as (c: Camera3D) => Camera3D)(normalizeCamera(prev)) : next)); // yaw-null-personagem-real-menus-v186
  const bpCamKeyRef = useRef('');
  useEffect(() => { const bp:any=(project.game?.logic as any)?.blueprint; const key=bp?.camera?`${project.name}:${project.updatedAt}:${bp.sceneKind}:${bp.title}:${bp.attempt}:${bp.camera?.mode}:${bp.camera?.yaw}:${bp.camera?.pitch}:${bp.camera?.zoom}`:''; // v257 sem cache de camara antiga
    if(key&&key!==bpCamKeyRef.current){bpCamKeyRef.current=key;setCameraState(normalizeCamera({yaw:bp.camera?.yaw,pitch:bp.camera?.pitch,zoom:bp.camera?.zoom}));} }, [project.game?.logic]); // v254 yaw crash guard
  const [notice, setNotice] = useState('');
  const [, setSnapshotTick] = useState(0); // v294 refresca linha Voltar atrás/Refazer
  useEffect(() => { // v215 aviso desaparece sozinho (ecrã limpo)
    if (!notice) return; const id = setTimeout(() => setNotice(''), 4200); return () => clearTimeout(id);
  }, [notice]);
  // v221 biomas-zonas-sem-chip: mensagem do personagem no topo REMOVIDA (ecrã limpo)
  const selectedIdRef = useRef<string | null>(null);
  const [workspace, setWorkspace] = useState('Cena');
  const [showMore, setShowMore] = useState(false); // v307 painel mínimo: resto atrás de um único Mais
  const [shopWallet, setShopWallet] = useState(() => loadShopWallet()); // v317 carteira de moedas do jogo
  const [lifeMode, setLifeMode] = useState<'cinematic'|'orbit'|'dolly'|'still'>('cinematic');
  const [ambient, setAmbient] = useState(true);
  const [lifeTick, setLifeTick] = useState(0);
  const [savedGames, setSavedGames] = useState<SavedGame[]>(() => loadSavedGames());
  useEffect(() => { const sync = () => setSavedGames(loadSavedGames()); window.addEventListener(SAVED_GAMES_EVENT, sync); return () => window.removeEventListener(SAVED_GAMES_EVENT, sync); }, []); // v245 apagar no menu/chat reflete aqui
  const [saveFolder, setSaveFolder] = useState('Os meus jogos');
  const [saveReference, setSaveReference] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(''); const [confirmCloseCurrent, setConfirmCloseCurrent] = useState(false); // v270 confirmacao visivel junto ao X
  const [worldCode, setWorldCode] = useState(() => buildWorldCode(loadStudio3DProject().world)); // mundo-grande-terreno-ambientes-v194
  const [codeTest, setCodeTest] = useState('');
  const [testingCode, setTestingCode] = useState(false);
  const [mapDesc, setMapDesc] = useState(''); // mundo-infinito-loop-mapa-ia-viewport-v195
  const [canvasSize, setCanvasSize] = useState({ w: 1100, h: 880 });
  const [renderMode, setRenderMode] = useState<RenderMode3D>(() => loadRenderMode()); // motor-realista-webgl-godot-v202
  const [threeFailed, setThreeFailed] = useState(false); // v208 reserva honesta
  const [quality, setQuality] = useState<Quality3D>(() => loadQuality());
  const [realStats, setRealStats] = useState<RealisticStats | null>(null); // graficos-3d-limpos-fullscreen-bola-v196: backing store = tamanho real x DPR
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const camReturnRef = useRef<number | null>(null); // camara-retorno-animacoes-pes-v213
  const pinchRef = useRef<{ d: number; zoom: number } | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const imageCacheRef = useRef(new Map<string, HTMLImageElement>());
  const [imageTick, setImageTick] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollToSection = (id: string) => {
    // v207 âncora fiável: fechar o menu muda o layout, por isso espera 2
    // frames e rola o contentor certo com offset do header sticky.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const root = rootRef.current; const el = root?.querySelector(`#${id}`) as HTMLElement | null;
      if (!root || !el) return;
      const top = root.scrollTop + el.getBoundingClientRect().top - root.getBoundingClientRect().top - 118;
      root.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }));
  };
  const goWorkspace = (label: string, id: string) => { setWorkspace(label); if (!['studio3d-cena','studio3d-jogo','studio3d-biblioteca','studio3d-outliner','studio3d-propriedades'].includes(id)) setShowMore(true); scrollToSection(id); }; // v307 separador abre o Mais // vida-camara-reorganizado-v193
  // v200: vida sem mexer o mundo de um lado para o outro — respiração mínima.
  const displayCamera = normalizeCamera(lifeMode === 'still' ? camera : {
    yaw: camera.yaw + Math.sin(lifeTick / 42) * (lifeMode === 'orbit' ? 3.5 : 1.1),
    pitch: camera.pitch, // sem deriva para baixo
    zoom: camera.zoom * (lifeMode === 'dolly' ? 1 + Math.sin(lifeTick / 48) * 0.035 : 1 + Math.sin(lifeTick / 70) * 0.008),
  });

  const selected = project.objects.find((o) => o.id === selectedId)
    || project.objects.find((o) => o.role === 'player') // v205 GLB importado e o foco, nao o NPC antigo
    || project.objects.find((o) => o.kind === 'glb' || o.kind === 'character' || o.kind === 'ball' || o.kind === 'sprite')
    || project.objects[0] || null;
  const glbFocusRef = useRef('');
  useEffect(() => { // v205 importar GLB (Assets/chat/Imagens) enquadra logo a personagem
    const pl = project.objects.find((o) => o.kind === 'glb' && (o.role === 'npc' || o.role === 'enemy')); // v228 GLB NPC/inimigo
    const key = pl ? `${pl.id}:${pl.glb?.fileName || ''}` : '';
    if (key && key !== glbFocusRef.current) { const first = !glbFocusRef.current; glbFocusRef.current = key; setSelectedId(pl!.id); if (!first) { setLifeMode('still'); setCamera({ yaw: -18, pitch: 16, zoom: 1.95 }); } }
  }, [project.objects]);
  const returnCameraToPlayer = () => { // v213 soltar em baixo volta suave ao personagem
    if (camReturnRef.current) cancelAnimationFrame(camReturnRef.current);
    const step = () => setCameraState((prev) => { const c = normalizeCamera(prev);
      const pitch = c.pitch + (18 - c.pitch) * 0.16; const zoom = c.zoom + (Math.max(c.zoom, 1.35) - c.zoom) * 0.16;
      if (Math.abs(18 - pitch) > 0.4) camReturnRef.current = requestAnimationFrame(step);
      return normalizeCamera({ ...c, pitch, zoom }); });
    camReturnRef.current = requestAnimationFrame(step);
  };
  const closeUpPlayer = () => { const pl = project.objects.find((o) => o.role === 'player') || selected; if (pl) setSelectedId(pl.id); setLifeMode('still'); setCamera({ yaw: 0, pitch: 16, zoom: 1.05 }); setNotice(`🎯 Câmara atrás de ${pl?.name || 'jogador'}, de costas como no Minecraft — arrasta para orbitar, pinça para afastar.`); scrollToSection('studio3d-cena'); }; // atrás, nunca close-up frontal
  // botoes-novo-mapa-glb-visivel-v211: novo mapa visivelmente diferente,
  // jogador recolocado no spawn acima da água e câmara em close-up.
  const newMap = () => {
    const w = randomNewMap(project.world);
    const objects = project.objects.map((o) => o.role === 'player'
      ? { ...o, x: 0, z: 0, y: terrainHeightAt(w, 0, 0) + (o.glb?.bounds?.[1] || 1.9) / 2 - 0.06, visible: true } : o);
    update({ ...project, world: w, objects }); setWorldCode(buildWorldCode(w));
    setLifeMode('still'); setCamera({ yaw: 0, pitch: 16, zoom: 1.05 });
    setNotice(`🎲 Novo mapa gerado: ${worldLabel(w)} · seed ${w.seed}. Jogador no spawn, acima da água.`);
    scrollToSection('studio3d-cena');
  };
  const glbRecoverRef = useRef('');
  useEffect(() => { // v211 GLB antigo sem original: recuperar HD da Poly Haven
    const pl = project.objects.find((o) => o.kind === 'glb' && !o.glb?.sourceKey && !o.glb?.sourceUrl);
    if (!pl || glbRecoverRef.current === pl.id) return;
    glbRecoverRef.current = pl.id;
    void (async () => {
      const got = await recoverPolyHavenModel(pl.name, pl.glb?.fileName || '');
      if (!got || got.type !== 'model') { setNotice(`🧍 “${pl.name}” é um GLB antigo sem original guardado — reimporta-o em Assets/Game Studio AI para texturas HD. Entretanto a malha de reserva fica sólida e visível.`); return; }
      const parsed = await attachGlbSource(got.parsed);
      setProject((prev) => { const next = { ...prev, objects: prev.objects.map((o) => o.id === pl.id ? { ...o, glb: parsed.mesh, visible: true, y: Math.max(o.y, terrainHeightAt(prev.world, o.x, o.z) + (parsed.mesh.bounds?.[1] || 1.9) / 2 - 0.06) } : o) }; saveStudio3DProject(next); return next; });
      setNotice(`🧍 “${pl.name}” recuperado da Poly Haven com texturas HD — já entra no ambiente como ele é.`);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.objects]);
  const imageById = useMemo(() => new Map(gallery.map((g) => [g.id, g.imageUrl])), [gallery]);

  const update = (next: Studio3DProject) => { const clean = sanitizeStudio3DProject(next); setProject(clean); saveStudio3DProject(clean); }; // v267 painel sempre sincronizado (género/sistemas/jogador/inimigo)
  useEffect(() => onStudio3DSaveError((msg) => { if (msg) setNotice(`⚠️ ${msg}`); }), []);
  useEffect(() => () => { flushStudio3DSave(); }, []);
  useEffect(() => { // ai-sandbox-compilar-testar-v198: GLB vindo das Imagens entra como jogador
    try {
      const raw = localStorage.getItem(PENDING_GLB_KEY);
      if (!raw) return;
      localStorage.removeItem(PENDING_GLB_KEY);
      const pending = JSON.parse(raw);
      if (!pending?.mesh) return;
      const obj = makeObject3D('glb', String(pending.name || 'Personagem GLB').slice(0, 32));
      obj.glb = pending.mesh; obj.role = 'npc'; obj.collection = 'Jogo · NPCs'; obj.animation = 'walk'; obj.behavior = 'wander'; obj.objective = 'Vaguear pela zona, falar e ajudar o jogador'; obj.dialogue = 'Olá! Sou um NPC.'; obj.x = 2.8; obj.z = -1.6; // v228 GLB so NPC
      const base = loadStudio3DProject();
      const command = executeSceneCommand(base, { type: 'replace-project', project: { ...base, objects: [...base.objects, obj] }, label: `Importar GLB ${obj.name} das Imagens como NPC` }, { source: 'import', snapshotBefore: true });
      update(command.project);
      setSelectedId(obj.id);
      setNotice(`🧍 GLB “${obj.name}” das Imagens entrou como NPC (o herói animado continua jogador)${pending.animations?.length ? ` · animações: ${pending.animations.join(', ')}` : ''}. ${pending.preflightSummary || ''} ${command.message}`);
    } catch { /* GLB pendente inválido: ignora */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const patch = (id: string, p: Partial<Object3D>) =>
    update({ ...project, objects: project.objects.map((o) => (o.id === id ? { ...o, ...p } : o)) });

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setFrame((f) => (f + 1) % Math.max(1, project.durationFrames)), 1000 / Math.max(1, project.fps));
    return () => window.clearInterval(timer);
  }, [playing, project.durationFrames, project.fps]);

  useEffect(() => { // vida-camara-reorganizado-v193: respiração da cena/câmara
    if (!playing || lifeMode === 'still') return;
    const t = window.setInterval(() => setLifeTick((v) => v + 1), 80);
    return () => window.clearInterval(t);
  }, [playing, lifeMode]);

  useEffect(() => { // graficos-3d-limpos-fullscreen-bola-v196: canvas nitido sem esticar
    const canvas = canvasRef.current; if (!canvas) return;
    const resize = () => {
      const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
      const scale = Math.min(2, window.devicePixelRatio || 1, 1800 / r.width, 1600 / r.height);
      const w = Math.max(2, Math.round(r.width * scale));
      const h = Math.max(2, Math.round(r.height * scale));
      setCanvasSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    window.addEventListener('resize', resize);
    document.addEventListener('fullscreenchange', resize);
    return () => { ro?.disconnect(); window.removeEventListener('resize', resize); document.removeEventListener('fullscreenchange', resize); };
  }, [renderMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const W = canvas.width, H = canvas.height;
    // v333 ceu coerente com a hora do mundo: dia azul com sol (defeito
    // voxel/Minecraft), por do sol laranja, noite escura com estrelas e
    // lua — nunca ceu noturno com sol nem estrelas de dia.
    const tod = normalizeWorld3D(project.world).timeOfDay;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    if (tod === 'night') { grad.addColorStop(0, '#0b1026'); grad.addColorStop(0.6, '#172554'); grad.addColorStop(1, '#090d12'); }
    else if (tod === 'sunset') { grad.addColorStop(0, '#7c2d12'); grad.addColorStop(0.55, '#f97316'); grad.addColorStop(1, '#fde68a'); }
    else { grad.addColorStop(0, '#38bdf8'); grad.addColorStop(0.55, '#7dd3fc'); grad.addColorStop(1, '#e0f2fe'); }
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    if (tod !== 'night') {
      const sun = ctx.createRadialGradient(W*0.78,H*0.16,4,W*0.78,H*0.16,W*0.42);
      sun.addColorStop(0,'rgba(254,240,138,.95)'); sun.addColorStop(0.18,'rgba(251,191,36,.55)'); sun.addColorStop(1,'rgba(249,115,22,0)');
      ctx.fillStyle=sun; ctx.fillRect(0,0,W,H);
      ctx.beginPath(); ctx.arc(W*0.78, H*0.16, Math.max(14, W*0.035), 0, Math.PI*2); ctx.fillStyle = '#fef08a'; ctx.fill();
      // nuvens em blocos (voxel) / suaves (realista fica no Three)
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      for (let i=0;i<5;i++){ const cx=((i*263+lifeTick*0.6)%(W+220))-110, cy=H*(0.08+(i%3)*0.07), s=Math.max(18,W*0.045);
        ctx.fillRect(cx, cy, s*2.6, s*0.55); ctx.fillRect(cx+s*0.5, cy-s*0.4, s*1.5, s*0.45); }
    } else {
      ctx.beginPath(); ctx.arc(W*0.8, H*0.14, Math.max(12, W*0.03), 0, Math.PI*2); ctx.fillStyle = '#e2e8f0'; ctx.fill();
      if (ambient) for (let i=0;i<42;i++){ const x=(i*97+lifeTick*(0.35+(i%5)*0.12))%W; const y=(i*61+Math.sin((lifeTick+i*9)/12)*14)%(H*0.6); ctx.beginPath(); ctx.arc(x,y,1+(i%3),0,Math.PI*2); ctx.fillStyle=i%4?'rgba(226,232,240,.8)':'rgba(251,191,36,.8)'; ctx.fill(); }
    }
    // graficos-3d-limpos-fullscreen-bola-v196: sem grelha por cima do terreno
    if (!normalizeWorld3D(project.world).enabled) {
    ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 1;
    for (const line of projectGrid(displayCamera, W, H, project.world)) {
      ctx.beginPath(); ctx.moveTo(line[0][0], line[0][1]); ctx.lineTo(line[1][0], line[1][1]); ctx.stroke();
    } }
    // yaw-null-personagem-real-menus-v186: cache de imagens reais — não
    // recriar Image a cada frame (flicker/personagem que nunca aparece).
    const imgs = new Map<string, HTMLImageElement>();
    const textureImgs = new Map<string, HTMLImageElement>(); // assets-texturas-licenciados-v192
    const loadImg = (url: string) => {
      let img = imageCacheRef.current.get(url);
      if (!img) {
        if (imageCacheRef.current.size > 40) imageCacheRef.current.delete(imageCacheRef.current.keys().next().value as string);
        img = new Image();
        img.onload = () => setImageTick((t) => t + 1);
        img.onerror = () => setImageTick((t) => t + 1);
        img.src = url;
        imageCacheRef.current.set(url, img);
      }
      return img;
    };
    for (const o of project.objects) {
      const textureUrl = (o.textureGalleryId ? imageById.get(o.textureGalleryId) : '') || o.textureImageUrl || '';
      if (textureUrl) textureImgs.set(o.id, loadImg(textureUrl));
      const url = (o.galleryId ? imageById.get(o.galleryId) : '') || o.imageUrl || '';
      if (!url) continue;
      let img = imageCacheRef.current.get(url);
      if (!img) {
        img = new Image();
        img.onload = () => setImageTick((t) => t + 1);
        img.onerror = () => setImageTick((t) => t + 1);
        img.src = url;
        imageCacheRef.current.set(url, img);
      }
      imgs.set(o.id, img);
    }
    let raf = 0;
    const draw = () => {
      // Redesenha só sprites quando a imagem acaba de carregar.
      const focusObj = selected || project.objects.find((o) => o.role === 'player');
    for (const poly of projectScene(project, frame, displayCamera, W, H, { focusX: focusObj?.x || 0, focusY: (focusObj?.y || 0) + 0.35, focusZ: focusObj?.z || 0 })) { // v200 câmara perto do jogador
        if (poly.spriteGalleryId) {
          const img = imgs.get(poly.objectId);
          // Sombra de contacto: a imagem real assenta no chão da cena.
          ctx.beginPath();
          ctx.ellipse(poly.cx, poly.cy + 4, Math.max(18, poly.size * 0.34), Math.max(5, poly.size * 0.07), 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.fill();
          if (img?.complete && img.naturalWidth) {
            const ratio = img.naturalWidth / img.naturalHeight;
            let h = poly.size, w = (poly.sizeX || poly.size);
            if (w / h > ratio) w = h * ratio; else h = w / ratio;
            ctx.drawImage(img, poly.cx - w / 2, poly.cy - h, w, h);
          } else {
            ctx.font = `${Math.max(28, poly.size * 0.6)}px serif`; ctx.textAlign = 'center';
            ctx.fillText('🧍', poly.cx, poly.cy - poly.size * 0.35);
            ctx.font = '12px system-ui'; ctx.fillStyle = 'rgba(255,255,255,.8)';
            ctx.fillText(img ? 'A carregar imagem…' : 'Imagem em falta na galeria', poly.cx, poly.cy - 8);
          }
          if (poly.spriteName) {
            ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(255,255,255,.92)';
            ctx.fillText(poly.spriteName.slice(0, 24), poly.cx, poly.cy + 22);
          }
          if (selected?.id === poly.objectId) {
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3;
            ctx.strokeRect(poly.cx - poly.size / 2, poly.cy - poly.size, poly.size, poly.size);
          }
          continue;
        }
        ctx.beginPath();
        poly.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        if (project.shading === 'solid') drawTexturedPolygon(ctx, poly, textureImgs.get(poly.objectId)); // assets-texturas-licenciados-v192
        // graficos-3d-limpos-fullscreen-bola-v196: sem contorno no terreno
        // nem laranja em cada face do selecionado (parecia wireframe partido);
        // seleção lê-se no HUD/outliner. Wireframe continua a desenhar linhas.
        if (project.shading === 'wireframe') { ctx.strokeStyle = 'rgba(251,191,36,.75)'; ctx.lineWidth = 1; ctx.stroke(); }
        else if (poly.objectId !== '__terrain__' && poly.objectId !== '__water__') {
          ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 1; ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '12px system-ui'; ctx.textAlign = 'left';
      ctx.fillText(`🎥 ${lifeMode==='cinematic'?'Câmara cinematográfica':lifeMode==='orbit'?'Órbita viva':lifeMode==='dolly'?'Dolly suave':'Câmara fixa'} · Frame ${frame + 1}/${project.durationFrames}`, 12, 20);
    };
    draw();
    raf = window.setTimeout(draw, 350) as unknown as number;
    return () => window.clearTimeout(raf);
  }, [project, frame, camera, displayCamera.yaw, displayCamera.pitch, displayCamera.zoom, lifeTick, ambient, lifeMode, imageById, selected?.id, imageTick, canvasSize, renderMode]);

  const addKind = (kind: Object3DKind) => {
    const object = makeObject3D(kind);
    object.x = (project.objects.filter((o) => o.kind !== 'plane').length % 3 - 1) * 1.4;
    update({ ...project, objects: [...project.objects, object].slice(0, 40) });
    setSelectedId(object.id);
    setNotice(`${KIND_ICON[kind]} ${KIND_LABEL[kind]} adicionado à cena.`);
  };

  const applyTexture = (source: TextureSource) => { // assets-texturas-licenciados-v192
    const applied = applyTextureToObject(project, source, selected?.name);
    update(applied.project);
    if (applied.target) setSelectedId(applied.target.id);
    setNotice(applied.message.replace(/\*\*/g, ''));
    scrollToSection('studio3d-cena');
  };

  const slider = (label: string, value: number, min: number, max: number, step: number, onChange: (v: number) => void, disabled = selected?.locked) => (
    <label className="block text-[11px] text-zinc-400">{label}: <b className="text-zinc-200">{Number(value.toFixed(2))}</b>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-orange-400" />
    </label>
  );

  const openFullscreen = (selector?: string) => {
    const el = (selector ? rootRef.current?.querySelector(selector) : rootRef.current) as HTMLElement | null;
    if (!el?.requestFullscreen) { setNotice('Tela cheia não é suportada neste browser.'); return; }
    void el.requestFullscreen().catch(() => setNotice('Tela cheia não foi permitida pelo browser.'));
  }; // graficos-3d-limpos-fullscreen-bola-v196

  return (
    <div id="studio3d-root" className="h-full overflow-y-auto overscroll-contain scroll-pt-[118px] [scrollbar-gutter:stable]" data-scroll="auditoria-total-v207 scroll-fim-viewport-proporcao-auditoria-v206 bg-[#1b1b1b] text-zinc-100" ref={rootRef} data-studio3d="scroll-fim-viewport-proporcao-auditoria-v206 glb-endireitar-camara-closeup-audio-v205 audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204 scene-document-commandbus-glb-preflight-credits-v203 motor-realista-webgl-godot-v202 controles-generos-fontes-jogo-animacao-ia-v201 fisicas-terreno-camara-sprites-3ias-v200 ai-sandbox-compilar-testar-v198 glb-datasets-gamestudio-ai-v197 graficos-3d-limpos-fullscreen-bola-v196 studio-3d-blender-v184 sprites-licenciados-pintar-js3d-v185 yaw-null-personagem-real-menus-v186 jogo-3d-chat-preview-v187 skill-3d-inteligente-v188 biblioteca-jogos-guardados-v189 preview-fullscreen-controlos-v190 texturas-materiais-animacao-realista-v191 assets-texturas-licenciados-v192 vida-camara-reorganizado-v193 mundo-grande-terreno-ambientes-v194 mundo-infinito-loop-mapa-ia-viewport-v195">
      <style>{`#studio3d-root button{min-height:44px}#studio3d-root input:not([type=range]):not([type=color]):not([type=checkbox]),#studio3d-root select,#studio3d-root summary{min-height:44px}#studio3d-root input[type=range]{min-height:36px}#studio3d-root section[id],#studio3d-root div[id^=studio3d-]{scroll-margin-top:118px}#studio3d-root:fullscreen{background:#111;overflow-y:auto}#studio3d-cena:fullscreen{background:#050807;display:flex;flex-direction:column;padding:0;border:0;border-radius:0}#studio3d-cena:fullscreen canvas{flex:1;height:auto!important;min-height:0;border-radius:0}`}</style>
      <div className="sm-studio-wrap max-w-7xl mx-auto p-3 pb-28 flex flex-col gap-3"> {/* v206 folga p/ fim alcançável acima da nav */}
        {/* vida-camara-reorganizado-v193: topbar única + hambúrguer agrupado */}
        <header className="sm-studio-header order-1 sticky top-0 z-30 -mx-1 px-1 py-1.5 bg-[#151515]/95 backdrop-blur rounded-2xl border border-white/10">
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="text-sm sm:text-base font-black flex items-center gap-1.5 truncate"><Box className="w-5 h-5 text-orange-400 shrink-0" /> Estúdio Jogo 3D <span className="hidden sm:inline text-[10px] px-2 py-0.5 rounded-full bg-orange-400/15 text-orange-200">vivo · chat programa</span></h2>
              <p className="text-[10px] text-zinc-400 truncate">{workspace} · {project.objects.length} objetos · {selected ? `selecionado: ${selected.name}` : 'sem seleção'} · frame {frame+1}/{project.durationFrames}</p>
            </div>
            <input aria-label="Nome da cena 3D" value={project.name} onChange={(e) => update({ ...project, name: e.target.value.slice(0, 44) })}
              className="hidden md:block min-h-[42px] w-44 rounded-xl bg-white/5 border border-white/10 px-3 text-sm" />
            <button type="button" onClick={() => setPlaying((p) => !p)} className="min-h-[48px] px-3 rounded-xl bg-orange-400 text-orange-950 font-black text-xs flex items-center gap-1.5">
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}<span className="hidden sm:inline">{playing ? 'Pausar' : 'Reproduzir'}</span>
            </button>
            <button type="button" onClick={() => { snapshotBeforeEdit(project, 'Antes de gerar outro mapa'); const gen = generateClosedMap(project); update(gen.project); setSnapshotTick((t) => t + 1); setNotice(`🎲 ${gen.summary}`); }}
              className="min-h-[48px] px-3 rounded-lg bg-amber-400 text-amber-950 text-xs font-black">🎲 Gerar mapa</button>
            <button type="button" onClick={onPreviewGame} className="min-h-[48px] px-3 rounded-xl bg-emerald-400 text-emerald-950 font-black text-xs flex items-center gap-1.5">
              <Gamepad2 className="w-4 h-4" /><span className="hidden sm:inline">Pré-visualizar</span><span className="sm:hidden">Jogar</span>
            </button>
          </div>
          {/* v330 fluxo Ideia→Plano→Gerar→Ajustar visível, sem tapar o canvas */}
          <ol className="mt-1.5 flex items-center gap-1" aria-label="Fluxo do jogo: Ideia, Plano, Gerar, Ajustar">
            {GAME_FLOW_STEPS.map((step, i) => (
              <li key={step} aria-current={i === gameFlowStep(project.objects.length > 1, !!project.game) ? 'step' : undefined}
                className={`flex-1 min-h-[32px] rounded-lg flex items-center justify-center text-[10px] font-black ${i <= gameFlowStep(project.objects.length > 1, !!project.game) ? 'bg-emerald-400/20 text-emerald-200' : 'bg-white/5 text-zinc-500'}`}>{i + 1}. {step}</li>
            ))}
          </ol>
          <nav aria-label="Menu agrupado do Estúdio 3D · Workspaces do Estúdio 3D" className="mt-1.5 flex gap-1 overflow-x-auto pb-0.5">
            {([['Cena','studio3d-cena'],['🌍 Mundo','studio3d-mundo'],['Modelação','studio3d-outliner'],['Animação','studio3d-animacao'],['Jogo','studio3d-jogo'],['👕 Skins','studio3d-skins'],['Assets','studio3d-assets'],['🎮 Game Studio AI','studio3d-gamestudio'],['Sprites','studio3d-sprites'],['🎮 Projetos de jogos','studio3d-biblioteca'],['Exportar','studio3d-exportar']] as const).map(([label,id])=>(
              <button key={label} type="button" aria-pressed={workspace===label} onClick={()=>goWorkspace(label,id)}
                className={`shrink-0 min-h-[38px] px-3 rounded-lg text-xs font-black ${workspace===label?'bg-orange-400 text-orange-950':'bg-white/6 text-zinc-200'}`}>{label}</button>
            ))}
          </nav>
        </header>
        <input aria-label="Nome da cena 3D" value={project.name} onChange={(e) => update({ ...project, name: e.target.value.slice(0, 44) })}
          className="sm-studio-name order-2 md:hidden w-full min-h-[42px] rounded-xl bg-white/5 border border-white/10 px-3 text-sm" />
        {/* npc-ia-local-menus-agua-controlos-v225: sem mensagem/aviso no topo do estúdio */}
        <div className="order-9"><button type="button" aria-expanded={showMore} onClick={() => setShowMore((v) => !v)} className="w-full min-h-[44px] rounded-2xl border border-white/10 bg-black/30 text-xs font-black text-zinc-300">{showMore ? '▴ Menos ferramentas' : '▾ Mais ferramentas (mundo, skins, assets, animação, exportar…)'}</button></div>
        <details className="order-20 rounded-2xl border border-white/10 bg-black/30 p-3">
          <summary className="cursor-pointer text-xs font-black min-h-[36px] flex items-center">🧭 Como funciona cada parte (e o chat faz tudo)</summary>
          <div className="mt-2 grid gap-1.5 text-[11px] leading-relaxed text-zinc-300 sm:grid-cols-2">
            <p><b>🎬 Cena</b> — o jogo; arrasta orbita, pinça zoom, ⛶ tela cheia. <b>🎲 Gerar mapa</b> faz mapa novo do género.</p>
            <p><b>🎮 Jogo</b> — híbrido/sugestões, blueprint, voltar atrás/refazer, feedback, regras e controlos.</p>
            <p><b>📚 Projetos</b> — guardar, abrir, remix e fechar. <b>🌍 Mundo</b> — terreno e ambientes.</p>
            <p><b>🧱 Modelação/Assets/Skins</b> — objetos, texturas licenciadas, personagens e acessórios.</p>
            <p><b>⬇ Exportar</b> — HTML jogável, PWA, Capacitor, Godot e código do mundo em sandbox.</p>
            <p>Pelo chat fazes tudo: “cria um FPS”, “muda a arma”, “pré-visualizar jogo”.</p>
          </div>
        </details>
        <section aria-label="Câmara viva e ambiente" className={`${showMore ? '' : 'hidden '}order-7 rounded-2xl border border-cyan-300/20 bg-gradient-to-r from-cyan-400/10 via-emerald-400/5 to-orange-400/10 p-2.5`}>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-black flex items-center gap-1.5 mr-1"><Video className="w-4 h-4 text-cyan-300"/> Câmara viva</span>
            {([['cinematic','🎬 Cinematográfica'],['orbit','🌀 Órbita'],['dolly','🔭 Dolly'],['still','⏸ Fixa']] as const).map(([id,label])=>(
              <button key={id} type="button" aria-pressed={lifeMode===id} onClick={()=>{setLifeMode(id); setNotice(`🎥 Câmara: ${label}. Arrasta no viewport para orbitar manualmente.`);}}
                className={`min-h-[40px] px-3 rounded-full text-xs font-black border ${lifeMode===id?'bg-cyan-300 text-cyan-950 border-cyan-200':'bg-black/30 border-white/12'}`}>{label}</button>
            ))}
            <button type="button" aria-pressed={ambient} onClick={()=>setAmbient(v=>!v)} className={`min-h-[40px] px-3 rounded-full text-xs font-black border ${ambient?'bg-emerald-400 text-emerald-950 border-emerald-300':'bg-black/30 border-white/12'}`}>
              <Sparkles className="inline w-3.5 h-3.5"/> Ambiente {ambient?'ligado':'desligado'}
            </button>
            {([['45°',-45,24,1.05],['Topo',0,72,1],['Frente',0,8,1],['Perto',-18,14,1.35]] as const).map(([label,yaw,pitch,zoom])=>(
              <button key={label} type="button" onClick={()=>setCamera({yaw,pitch,zoom})} className="min-h-[40px] px-3 rounded-full bg-white/7 text-xs font-bold">{label}</button>
            ))}
          </div>
          <p className="text-[11px] text-zinc-300 mt-1.5">A cena respira: luz, partículas leves e movimento suave de câmara — sem pesar no Android. Pelo chat: “câmara 45 graus”.</p>
        </section>


        {/* mundo-grande-terreno-ambientes-v194 */}
        <section id="studio3d-mundo" aria-label="Mundo grande e terreno" className={`${showMore ? '' : 'hidden '}order-6 rounded-2xl border border-emerald-300/25 bg-gradient-to-br from-emerald-400/[.09] via-cyan-400/[.05] to-amber-400/[.07] p-3 space-y-2.5`}>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-black flex-1">🌍 Mundo grande · terreno & ambientes</h3>
            <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-400 text-emerald-950">{worldLabel(project.world)}</span>
            <button type="button" aria-pressed={normalizeWorld3D(project.world).enabled}
              onClick={() => { const w = normalizeWorld3D(project.world); update({ ...project, world: { ...w, enabled: !w.enabled } }); setNotice(w.enabled ? '🌍 Terreno desligado — volta o chão simples.' : `🌍 Terreno ligado: ${worldLabel(w)}.`); }}
              className="min-h-[42px] px-3 rounded-xl bg-white/8 text-xs font-black">{normalizeWorld3D(project.world).enabled ? 'Desligar terreno' : 'Ligar terreno'}</button>
          </div>
          <p className="text-[11px] text-zinc-300">Sandbox voxel maior (até 96×96 blocos) com colinas/montanhas, água, árvores, rochas e spawn plano — leve no telemóvel, sem descarregar assets. Pelo chat: “mundo Minecraft 64”, “ambiente montanhas”, “terreno deserto enorme”, “novo terreno”.</p>
          {/* v267 seletor de mapa por género: fechado não é ambiente aberto */}
          <div className="flex flex-wrap items-center gap-1.5" aria-label="Tipo de mapa por género">
            <span className="text-[11px] font-black text-zinc-300">🗺️ Tipo de mapa:</span>
            {([['🌍 Aberto','cria um jogo de aventura explorar objetivo','adventure','plains',''],
               ['🚇 Fechado · túnel metro','cria um jogo tipo Subway Surfers mapa fechado túnel 3 faixas comboios moedas sem tiros','endless','city','endless-metro'],
               ['🎯 Arena fechada FPS','cria um jogo shooter primeira pessoa arena fechada mira disparar inimigos','fps','arena','fps'], // v293 arena, não cidade
               ['🎣 Lago/cais pesca','cria um jogo de pesca com oxigénio','adventure','island','fishing']] as const).map(([label,prompt,genre,env,scene]) => {
              const active = scene ? project.game?.logic?.blueprint?.sceneKind === scene : !project.game?.logic?.blueprint?.sceneKind;
              return <button key={label} type="button" aria-pressed={active}
                onClick={() => { snapshotBeforeEdit(project, `Antes do mapa ${label}`); const bp = buildGameBlueprint(prompt, genre, env, []); const auto = autocorrectSceneAtCreation(applyBlueprintToProject(project, bp)); const next = auto.project; update(next); setWorldCode(buildWorldCode(next.world)); setNotice(`🗺️ Mapa aplicado: ${label} — ${next.objects.length} objetos na cena, género/controlos/sistemas só deste jogo.${auto.corrected.length ? ` 🔀 Híbrido corrigiu: ${auto.corrected.join(' · ')}.` : ''}`); scrollToSection('studio3d-cena'); }} // v293 aviso só com o verificado
                className={`min-h-[44px] px-3 rounded-full text-xs font-black border ${active ? 'bg-emerald-400 text-emerald-950 border-emerald-300' : 'bg-black/30 border-white/12'}`}>{label}</button>;
            })}
          </div>
          <div className="flex flex-wrap gap-1.5" aria-label="Ambientes do mundo">
            {WORLD_ENVIRONMENTS.map((env) => (
              <button key={env.id} type="button" title={env.hint} aria-pressed={normalizeWorld3D(project.world).environment === env.id}
                onClick={() => { const w = { ...normalizeWorld3D(project.world), enabled: true, environment: env.id as WorldEnvironment }; update({ ...project, world: w }); setWorldCode(buildWorldCode(w)); setNotice(`${env.icon} Ambiente: ${env.label} — ${env.hint}.`); }}
                className={`min-h-[44px] px-3 rounded-full text-xs font-black border ${normalizeWorld3D(project.world).environment === env.id ? 'bg-emerald-400 text-emerald-950 border-emerald-300' : 'bg-black/30 border-white/12'}`}>{env.icon} {env.label}</button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5" aria-label="Biomas por zonas">
            <span className="text-[11px] font-black text-zinc-300">🗺️ Biomas no mesmo mapa (toca 2–4):</span>
            {WORLD_ENVIRONMENTS.map((env) => {
              const w = normalizeWorld3D(project.world);
              const active = w.biomes.includes(env.id);
              return (
                <button key={env.id} type="button" aria-pressed={active}
                  onClick={() => {
                    const cur = normalizeWorld3D(project.world);
                    const next = active ? cur.biomes.filter((b) => b !== env.id) : [...cur.biomes, env.id].slice(-4);
                    const nw = { ...cur, enabled: true, biomes: next, environment: next[0] || cur.environment, size: next.length > 1 ? Math.max(cur.size, 64) : cur.size };
                    update({ ...project, world: nw }); setWorldCode(buildWorldCode(nw));
                    setNotice(next.length > 1 ? `🗺️ Biomas: ${next.join(' + ')} — anda pelo mapa e o ambiente muda por zona.` : '🗺️ Um só ambiente outra vez.');
                  }}
                  className={`min-h-[40px] px-2.5 rounded-full text-[11px] font-black border ${active ? 'bg-cyan-300 text-cyan-950 border-cyan-200' : 'bg-black/30 border-white/12'}`}>{env.icon} {env.label}</button>
              );
            })}
            {normalizeWorld3D(project.world).biomes.length > 1 && (
              <button type="button" onClick={() => { const w = { ...normalizeWorld3D(project.world), biomes: [] }; update({ ...project, world: w }); setNotice('🗺️ Biomas desligados — um só ambiente.'); }}
                className="min-h-[40px] px-2.5 rounded-full text-[11px] font-black bg-white/8">✕ Sem biomas</button>
            )}
          </div>
          {/* agua-fisica-lava-vulcao-gelo-poeiras-v222 */}
          <div className="flex flex-wrap items-center gap-1.5" aria-label="Água, vulcão, gelo e poeiras">
            <span className="text-[11px] font-black text-zinc-300">💧🌋 Efeitos do mundo:</span>
            <button type="button" aria-pressed={normalizeWorld3D(project.world).volcano}
              onClick={() => { const w = normalizeWorld3D(project.world); const nw = { ...w, enabled: true, volcano: !w.volcano, waterLevel: Math.max(w.waterLevel, 0.15) }; update({ ...project, world: nw }); setNotice(nw.volcano ? '🌋 Vulcão ligado: lava a escorrer, fogo e brasas no topo. Pelo chat: “mete um vulcão com lava”.' : '🌋 Vulcão desligado.'); }}
              className={`min-h-[40px] px-2.5 rounded-full text-[11px] font-black border ${normalizeWorld3D(project.world).volcano ? 'bg-orange-400 text-orange-950 border-orange-200' : 'bg-black/30 border-white/12'}`}>🌋 Vulcão + lava</button>
            <button type="button" onClick={() => { const w = normalizeWorld3D(project.world); update({ ...project, world: { ...w, enabled: true, waterLevel: Math.min(1, w.waterLevel + 0.35) } }); setNotice('💧 Mais água: ondas, ripples e salpicos quando o personagem entra — e flutua/nada.'); }}
              className="min-h-[40px] px-2.5 rounded-full text-[11px] font-black bg-sky-400/90 text-sky-950">💧 Mais água</button>
            <button type="button" aria-pressed={normalizeWorld3D(project.world).weather === 'rain'}
              onClick={() => { const w = normalizeWorld3D(project.world); const nw = { ...w, enabled: true, weather: w.weather === 'rain' ? 'clear' as const : 'rain' as const }; update({ ...project, world: nw }); setNotice(nw.weather === 'rain' ? '🌧️ Chuva ligada: gotas a cair e impactos na água/chão. Pelo chat: “mete chuva”.' : '☀️ Chuva desligada.'); }}
              className={`min-h-[40px] px-2.5 rounded-full text-[11px] font-black border ${normalizeWorld3D(project.world).weather === 'rain' ? 'bg-sky-400 text-sky-950 border-sky-200' : 'bg-black/30 border-white/12'}`}>🌧️ Chuva</button>
            {([['heat', '🔥 Poeira de calor'], ['cold', '🥶 Poeira de frio/neve'], ['embers', '✨ Brasas'], ['auto', '🌦️ Poeiras auto'], ['off', '✕ Sem poeiras']] as const).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={normalizeWorld3D(project.world).ambientFx === id}
                onClick={() => { const w = normalizeWorld3D(project.world); update({ ...project, world: { ...w, ambientFx: id } }); setNotice(`${label} — poeiras ambientais do mundo.`); }}
                className={`min-h-[40px] px-2.5 rounded-full text-[11px] font-black border ${normalizeWorld3D(project.world).ambientFx === id ? 'bg-cyan-300 text-cyan-950 border-cyan-200' : 'bg-black/30 border-white/12'}`}>{label}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {slider('Tamanho do mundo', normalizeWorld3D(project.world).size, 16, 96, 8, (size) => update({ ...project, world: { ...normalizeWorld3D(project.world), enabled: true, size: Math.round(size) } }), false)}
            {slider('Altura terreno', normalizeWorld3D(project.world).height, 0, 8, 0.2, (height) => update({ ...project, world: { ...normalizeWorld3D(project.world), height } }), false)}
            {slider('Árvores', normalizeWorld3D(project.world).treeDensity, 0, 1, 0.05, (treeDensity) => update({ ...project, world: { ...normalizeWorld3D(project.world), treeDensity } }), false)}
            {slider('Nível da água', normalizeWorld3D(project.world).waterLevel, -1, 1, 0.05, (waterLevel) => update({ ...project, world: { ...normalizeWorld3D(project.world), waterLevel } }), false)}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[24, 48, 64, 96].map((size) => (
              <button key={size} type="button" onClick={() => { const w = { ...normalizeWorld3D(project.world), enabled: true, size }; update({ ...project, world: w }); setCamera((c) => ({ ...c, zoom: size >= 64 ? 0.34 : size >= 48 ? 0.45 : 0.8 })); setNotice(`🌍 Mundo ${size}×${size} — câmara afastada para veres a escala.`); }}
                className={`min-h-[42px] px-3 rounded-xl text-xs font-black ${normalizeWorld3D(project.world).size === size ? 'bg-cyan-300 text-cyan-950' : 'bg-white/8'}`}>{size}×{size}</button>
            ))}
            <button type="button" onClick={newMap}
              className="min-h-[48px] px-4 rounded-xl bg-amber-400 text-amber-950 text-sm font-black">🎲 Novo mapa · seed {normalizeWorld3D(project.world).seed}</button>
            <button type="button" onClick={() => setCamera({ yaw: -35, pitch: 34, zoom: normalizeWorld3D(project.world).size >= 64 ? 0.3 : 0.48 })}
              className="min-h-[42px] px-3 rounded-xl bg-white/8 text-xs font-black">🔭 Ver mundo inteiro</button>
            <button type="button" onClick={onPreviewGame} className="min-h-[42px] px-3 rounded-xl bg-emerald-400 text-emerald-950 text-xs font-black">▶ Jogar neste mundo</button>
          </div>
          {/* mundo-infinito-loop-mapa-ia-viewport-v195 */}
          <div className="rounded-xl bg-black/30 border border-fuchsia-300/25 p-2.5 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-xs font-black flex-1">♾️ Mundo infinito em loop (endless runner)</h4>
              <button type="button" aria-pressed={normalizeWorld3D(project.world).mode === 'endless'}
                onClick={() => { const w = normalizeWorld3D(project.world); const next = { ...w, enabled: true, mode: w.mode === 'endless' ? 'finite' as const : 'endless' as const, size: Math.max(w.size, 64) }; update({ ...project, world: next }); setWorldCode(buildWorldCode(next)); setNotice(next.mode === 'endless' ? '♾️ Mundo infinito ligado: corre sem fim, o segmento recicla em loop (tipo Subway/Endless Runner). ◀ ▶ muda de faixa, A salta, agachar passa por baixo.' : '🌍 Mundo finito outra vez.'); }}
                className={`min-h-[42px] px-3 rounded-xl text-xs font-black ${normalizeWorld3D(project.world).mode === 'endless' ? 'bg-fuchsia-400 text-fuchsia-950' : 'bg-white/8'}`}>
                {normalizeWorld3D(project.world).mode === 'endless' ? '♾️ Infinito ligado' : 'Ligar mundo infinito'}</button>
            </div>
            <p className="text-[11px] text-zinc-300">Não é um mundo sem fim de verdade: é um segmento que volta ao início sem se notar — parece infinito, nunca acaba e não pesa no telemóvel. Obstáculos e moedas nascem por segmento e são reciclados. Pelo chat: “mundo infinito”, “jogo endless runner tipo Subway”, “mundo finito”.</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {slider('Loop (blocos)', normalizeWorld3D(project.world).loopLength, 16, 96, 4, (loopLength) => update({ ...project, world: { ...normalizeWorld3D(project.world), loopLength: Math.round(loopLength) } }), false)}
              {slider('Faixas', normalizeWorld3D(project.world).lanes, 1, 5, 1, (lanes) => update({ ...project, world: { ...normalizeWorld3D(project.world), lanes: Math.round(lanes) } }), false)}
              {slider('Velocidade auto', normalizeWorld3D(project.world).autoRunSpeed, 2, 16, 0.5, (autoRunSpeed) => update({ ...project, world: { ...normalizeWorld3D(project.world), autoRunSpeed } }), false)}
              {slider('Obstáculos', normalizeWorld3D(project.world).obstacleDensity, 0, 1, 0.05, (obstacleDensity) => update({ ...project, world: { ...normalizeWorld3D(project.world), obstacleDensity } }), false)}
            </div>
            <label className="block text-[11px] text-zinc-300">🗺️ Gerar mapa por descrição (a IA local lê as palavras e constrói o terreno)
              <input value={mapDesc} onChange={(e) => setMapDesc(e.target.value.slice(0, 180))}
                placeholder="Ex.: mapa de floresta com rio e montanhas ao fundo"
                className="mt-1 w-full min-h-[44px] rounded-xl bg-zinc-950 border border-white/12 px-3 text-sm" />
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => {
                  const text = mapDesc.trim() || 'mapa de planície com rio e árvores';
                  const applied = applyWorldFromText(project.world, text.startsWith('mapa') ? `cria um ${text}` : `cria um mapa de ${text}`);
                  if (!applied) { setNotice('🗺️ Descreve o mapa, ex.: “mapa de deserto com oásis”.'); return; }
                  update({ ...project, world: applied.world }); setWorldCode(buildWorldCode(applied.world));
                  setNotice(`🗺️ Mapa gerado: ${worldLabel(applied.world)}. ${applied.steps.join(' · ')}`);
                }} className="min-h-[44px] px-4 rounded-xl bg-fuchsia-400 text-fuchsia-950 text-xs font-black">🗺️ Gerar mapa</button>
              <button type="button" onClick={onPreviewGame} className="min-h-[44px] px-4 rounded-xl bg-emerald-400 text-emerald-950 text-xs font-black">▶ Jogar / correr neste mundo</button>
            </div>
            {!!normalizeWorld3D(project.world).mapDescription && <p className="text-[11px] text-zinc-400">Mapa atual: “{normalizeWorld3D(project.world).mapDescription}”</p>}
          </div>
          <details className="rounded-xl bg-black/30 border border-white/10 p-2.5">
            <summary className="cursor-pointer text-xs font-black min-h-[36px] flex items-center">🧪 Programar e testar código do jogo (sandbox isolada)</summary>
            <p className="text-[11px] text-zinc-400 mt-1">JavaScript com <code>world</code>, <code>player</code> e <code>assert(condição, mensagem)</code>. Corre num iframe sandbox sem acesso à app/chaves — se falhar, diz o erro.</p>
            <textarea aria-label="Código JavaScript do mundo" value={worldCode} onChange={(e) => setWorldCode(e.target.value.slice(0, 6000))} rows={8} spellCheck={false}
              className="mt-2 w-full rounded-xl bg-zinc-950 border border-white/12 p-2.5 font-mono text-[11px] leading-relaxed text-emerald-100" />
            <div className="flex flex-wrap gap-1.5 mt-2">
              <button type="button" disabled={testingCode} onClick={async () => {
                setTestingCode(true); setCodeTest('⏳ A testar em sandbox…');
                const result = await verifyCodeBlock({ language: 'javascript', code: wrapWorldCodeTest(worldCode, project.world) });
                setTestingCode(false);
                setCodeTest(result.status === 'ok' ? '✅ Código testado em sandbox: executou sem erros. O mundo está pronto a programar.' : `⚠️ Sandbox: ${result.detail}`);
              }} className="min-h-[44px] px-4 rounded-xl bg-emerald-400 text-emerald-950 text-xs font-black disabled:opacity-60">{testingCode ? 'A testar…' : '🧪 Testar código'}</button>
              <button type="button" disabled={testingCode} onClick={async () => { setTestingCode(true); setCodeTest('⏳ Passo 1 · a compilar… Passo 2 · a executar isolado… Passo 3 · a simular…'); const { result, project: next } = await compileTestAndUpdate(project, worldCode); if (result.ok) update(next); setTestingCode(false); setCodeTest(sandboxReport(result)); }} className="min-h-[44px] px-4 rounded-xl bg-fuchsia-400 text-fuchsia-950 text-xs font-black disabled:opacity-60">🤖 Compilar + testar + atualizar jogo</button>
              <button type="button" onClick={() => { setWorldCode(buildWorldCode(project.world)); setCodeTest('Código do mundo atual gerado.'); }}
                className="min-h-[44px] px-3 rounded-xl bg-white/8 text-xs font-black">Gerar código deste mundo</button>
              <button type="button" onClick={() => downloadStudio3D('space-memory-mundo.js', worldCode, 'text/javascript')}
                className="min-h-[44px] px-3 rounded-xl bg-white/8 text-xs font-black flex items-center gap-1"><Download className="w-3.5 h-3.5" /> JS</button>
            </div>
            {!!codeTest && <p className="text-xs mt-2 text-zinc-100 whitespace-pre-line">{codeTest}</p>}
          </details>
        </section>

        <div className={`${showMore ? '' : 'hidden '}order-8 flex gap-1.5 overflow-x-auto pb-1`} aria-label="Adicionar objeto 3D">
          {KINDS.map((kind) => (
            <button key={kind} type="button" onClick={() => addKind(kind)}
              className="shrink-0 min-h-[44px] px-3 rounded-xl bg-white/6 border border-white/10 text-xs font-semibold hover:border-orange-300/50">
              <Plus className="inline w-3.5 h-3.5" /> {KIND_ICON[kind]} {KIND_LABEL[kind]}
            </button>
          ))}
        </div>

        <div className="order-3 grid gap-3 lg:grid-cols-[220px_minmax(0,1fr)_280px]">
          {/* Outliner estilo Blender */}
          <section id="studio3d-outliner" aria-label="Outliner 3D" className="rounded-2xl border border-white/10 bg-[#242424] p-2.5 order-2 lg:order-1">
            <h3 className="text-xs font-bold uppercase tracking-wide text-zinc-400">Outliner · camadas</h3>
            {Array.from(new Set(project.objects.map((o) => o.collection))).map((collection) => (
              <div key={collection} className="mt-2">
                <p className="text-[11px] font-bold text-orange-200">📁 {collection}</p>
                <ul className="mt-1 space-y-1">
                  {project.objects.filter((o) => o.collection === collection).map((o) => (
                    <li key={o.id} className={`flex items-center gap-1 rounded-lg ${selected?.id === o.id ? 'bg-orange-400/20' : 'hover:bg-white/5'}`}>
                      <button type="button" onClick={() => setSelectedId(o.id)} className="flex-1 min-w-0 min-h-[40px] text-left px-2 text-sm flex items-center gap-2">
                        <span>{KIND_ICON[o.kind]}</span><span className="truncate">{o.name}</span>
                        {o.role && o.role !== 'prop' && <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-400/15 text-emerald-100 shrink-0">{GAME3D_ROLE_LABEL[o.role]}</span>}{o.animation !== 'none' && <span className="text-[10px] text-orange-200 shrink-0">🎬</span>}
                      </button>
                      <button type="button" aria-label={`${o.visible ? 'Ocultar' : 'Mostrar'} ${o.name}`} onClick={() => patch(o.id, { visible: !o.visible })} className="min-h-[40px] min-w-[36px] text-zinc-300">
                        {o.visible ? <Eye className="w-4 h-4 mx-auto" /> : <EyeOff className="w-4 h-4 mx-auto" />}
                      </button>
                      <button type="button" aria-label={`${o.locked ? 'Desbloquear' : 'Bloquear'} ${o.name}`} onClick={() => patch(o.id, { locked: !o.locked })} className="min-h-[40px] min-w-[36px] text-zinc-300">
                        {o.locked ? <Lock className="w-4 h-4 mx-auto" /> : <Unlock className="w-4 h-4 mx-auto" />}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="mt-3 space-y-1.5">
              <p className="text-[11px] text-zinc-400">Vista</p>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => update({ ...project, shading: project.shading === 'solid' ? 'wireframe' : 'solid' })}
                  className="min-h-[38px] px-2.5 rounded-lg bg-white/7 text-[11px] font-semibold">
                  {project.shading === 'solid' ? 'Wireframe' : 'Sólido'}
                </button>
              </div>
              {slider('Zoom', camera.zoom, 0.16, 2.2, 0.02, (zoom) => setCamera((c) => ({ ...c, zoom })))}
            </div>
          </section>

          {/* Viewport */}
          <section id="studio3d-cena" aria-label="Viewport 3D" className="relative rounded-2xl border border-white/10 bg-black/50 p-2 order-1 lg:order-2 shadow-[0_18px_50px_rgba(0,0,0,.35)]">
            <div className="flex flex-wrap items-center gap-1.5 mb-1.5" aria-label="Motor gráfico">
              <button type="button" aria-pressed={renderMode==='realistic'} onClick={() => { setRenderMode('realistic'); saveRenderMode('realistic'); }} className={`min-h-[40px] px-3 rounded-lg text-xs font-black ${renderMode==='realistic' ? 'bg-emerald-400 text-emerald-950' : 'bg-white/7'}`}>🌄 Realista HD</button>
              <button type="button" aria-pressed={renderMode==='voxel'} onClick={() => { setRenderMode('voxel'); saveRenderMode('voxel'); setLifeMode('still'); setCamera({ yaw: 0, pitch: 16, zoom: 1.05 }); }} className={`min-h-[40px] px-3 rounded-lg text-xs font-black ${renderMode==='voxel' ? 'bg-orange-400 text-orange-950' : 'bg-white/7'}`}>🧊 Voxel/blocos</button>
              {renderMode==='realistic' && QUALITY_PROFILES.map((q) => (
                <button key={q.id} type="button" aria-pressed={quality===q.id} title={q.hint} onClick={() => { setQuality(q.id); saveQuality(q.id); }} className={`min-h-[40px] px-2.5 rounded-lg text-[11px] font-bold ${quality===q.id ? 'bg-cyan-300 text-cyan-950' : 'bg-white/7'}`}>{q.label}</button>
              ))}
              {renderMode==='realistic' && realStats && <span className="text-[10px] text-zinc-400">{realStats.triangles.toLocaleString('pt-PT')} triângulos · {realStats.trees} árvores </span>}
            </div>
            {renderMode==='realistic' ? (
              <div onPointerDown={(e) => { (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId); pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pointersRef.current.size === 1) dragRef.current = { x: e.clientX, y: e.clientY, yaw: camera.yaw, pitch: camera.pitch }; if (pointersRef.current.size === 2) { const [a,b] = Array.from(pointersRef.current.values()); pinchRef.current = { d: Math.hypot(a.x-b.x, a.y-b.y), zoom: camera.zoom }; dragRef.current = null; } }}
                onPointerMove={(e) => { if (!pointersRef.current.has(e.pointerId)) return; pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); const pinch = pinchRef.current; const drag = dragRef.current; if (pointersRef.current.size === 2 && pinch) { const [a,b] = Array.from(pointersRef.current.values()); const zoom = Math.max(0.16, Math.min(2.2, pinch.zoom * Math.hypot(a.x-b.x, a.y-b.y) / Math.max(1, pinch.d))); setCamera((c) => ({ ...c, zoom })); } else if (drag) { const yaw = drag.yaw + (e.clientX - drag.x) * 0.35; const pitch = Math.max(4, Math.min(68, drag.pitch - (e.clientY - drag.y) * 0.3)); setCamera((c) => ({ ...c, yaw, pitch })); } }}
                onPointerUp={(e) => { pointersRef.current.delete(e.pointerId); if (!pointersRef.current.size) { dragRef.current = null; pinchRef.current = null; if (camera.pitch < 16) returnCameraToPlayer(); } }}
                onPointerCancel={(e) => { pointersRef.current.delete(e.pointerId); dragRef.current = null; pinchRef.current = null; }}>
                {threeFailed ? (
                    <RealisticViewport project={project} frame={frame} camera={displayCamera} quality={quality} imageById={imageById} onStats={setRealStats} focusId={selected?.id} />
                  ) : (
                    <ThreeViewport project={project} frame={frame} camera={displayCamera} quality={quality} imageById={imageById} onStats={setRealStats} focusId={selected?.id} onError={() => setThreeFailed(true)} />
                )}
              </div>
            ) : (
            <canvas ref={canvasRef} width={canvasSize.w} height={canvasSize.h} className="block w-full h-[min(62dvh,128vw)] lg:h-[78dvh] rounded-xl touch-none cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => {
                (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
                pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
                if (pointersRef.current.size === 1) dragRef.current = { x: e.clientX, y: e.clientY, yaw: camera.yaw, pitch: camera.pitch };
                if (pointersRef.current.size === 2) {
                  const [a, b] = Array.from(pointersRef.current.values());
                  pinchRef.current = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom: camera.zoom };
                  dragRef.current = null;
                }
              }}
              onPointerMove={(e) => {
                if (!pointersRef.current.has(e.pointerId)) return;
                pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
                // yaw-null-personagem-real-menus-v186: capturar já os valores;
                // o updater do React pode correr depois de soltar o dedo,
                // quando dragRef/pinchRef já são null (crash reading 'yaw').
                const pinch = pinchRef.current;
                const drag = dragRef.current;
                if (pointersRef.current.size === 2 && pinch) {
                  const [a, b] = Array.from(pointersRef.current.values());
                  const d = Math.hypot(a.x - b.x, a.y - b.y);
                  const zoom = Math.max(0.16, Math.min(2.2, pinch.zoom * d / Math.max(1, pinch.d)));
                  setCamera((c) => ({ ...c, zoom }));
                } else if (drag) {
                  const yaw = drag.yaw + (e.clientX - drag.x) * 0.35;
                  const pitch = Math.max(12, Math.min(68, drag.pitch - (e.clientY - drag.y) * 0.3)); // v215 câmara nunca desce ao chão/debaixo do terreno
                  setCamera((c) => ({ ...c, yaw, pitch }));
                }
              }}
              onPointerUp={(e) => { pointersRef.current.delete(e.pointerId); if (!pointersRef.current.size) { dragRef.current = null; pinchRef.current = null; if (camera.pitch < 16) returnCameraToPlayer(); } }}
              onPointerCancel={(e) => { pointersRef.current.delete(e.pointerId); dragRef.current = null; pinchRef.current = null; }}
              onWheel={(e) => setCamera((c) => ({ ...c, zoom: Math.max(0.16, Math.min(2.2, c.zoom - Math.sign(e.deltaY) * 0.08)) }))}
            />)}
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              <p className="text-[11px] text-zinc-400 basis-full sm:basis-auto sm:flex-1">Arrasta orbita · pinça zoom · ⛶ enche o ecrã.</p>
              <button type="button" onClick={newMap} className="shrink-0 min-h-[44px] px-3 rounded-xl bg-amber-400 text-amber-950 text-xs font-black">🎲 Novo mapa</button>
              <button type="button" onClick={closeUpPlayer}
                className="shrink-0 min-h-[44px] px-3 rounded-xl bg-emerald-400 text-emerald-950 text-xs font-black">🎯 Atrás do jogador</button>
              <button type="button" onClick={() => openFullscreen('#studio3d-cena')}
                className="shrink-0 min-h-[44px] px-3 rounded-xl bg-cyan-300 text-cyan-950 text-xs font-black">⛶ Viewport tela cheia</button>
              <button type="button" onClick={() => openFullscreen()}
                className="shrink-0 min-h-[44px] px-3 rounded-xl bg-white/8 text-xs font-black">⛶ Estúdio</button>
            </div>
          </section>

          {/* Propriedades */}
          <section id="studio3d-propriedades" aria-label="Propriedades 3D" className="rounded-2xl border border-white/10 bg-[#242424] p-2.5 space-y-2.5 order-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-zinc-400">Propriedades</h3>
            {selected ? (<>
              <label className="block text-[11px] text-zinc-400">Nome
                <input value={selected.name} disabled={selected.locked}
                  onChange={(e) => patch(selected.id, { name: e.target.value.slice(0, 32) })}
                  className="mt-1 w-full min-h-[40px] rounded-lg bg-black/35 border border-white/10 px-2.5 text-sm" />
              </label>

              <label className="block text-[11px] text-zinc-400">Papel no jogo
                <select value={selected.role || 'prop'} disabled={selected.locked}
                  onChange={(e) => {
                    const role = e.target.value as Game3DRole; // v280 GLB animado pode ser jogador
                    update({ ...project, objects: project.objects.map((o) => o.id === selected.id
                      ? { ...o, role, collection: role === 'player' ? 'Jogo · Jogador' : role === 'enemy' ? 'Jogo · Inimigos' : role === 'npc' ? 'Jogo · NPCs' : role === 'item' ? 'Jogo · Itens' : o.collection }
                      : role === 'player' && o.role === 'player' ? { ...o, role: 'npc' as const } : o) });
                  }}
                  className="mt-1 w-full min-h-[42px] rounded-lg bg-zinc-900 border border-white/10 px-2 text-sm">
                  {(Object.keys(GAME3D_ROLE_LABEL) as Game3DRole[]).map((role) => <option key={role} value={role}>{GAME3D_ROLE_LABEL[role]}{selected.kind === 'glb' && role === 'player' ? ' (GLB animado)' : ''}</option>)}
                </select>
              </label>

              {(selected.role === 'npc' || selected.role === 'enemy') && (
              <div className="rounded-xl border border-red-300/25 bg-red-400/[.06] p-2 space-y-2">
                <p className="text-[11px] font-black text-red-100">{selected.role === 'npc' ? '💬 NPC' : '👹 Inimigo'} · spawn, comportamento e objetivo</p>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[11px] text-zinc-400">Comportamento
                    <select value={selected.behavior || 'idle'} disabled={selected.locked}
                      onChange={(e) => patch(selected.id, { behavior: e.target.value as ActorBehavior3D, animation: e.target.value === 'fly' ? 'bounce' : e.target.value === 'talk' ? 'wave' : 'walk' })}
                      className="mt-1 w-full min-h-[42px] rounded-lg bg-zinc-900 border border-white/10 px-2 text-sm">
                      {(Object.keys(ACTOR_BEHAVIOR_LABEL) as ActorBehavior3D[]).map((b) => <option key={b} value={b}>{ACTOR_BEHAVIOR_LABEL[b]}</option>)}
                    </select></label>
                  <label className="text-[11px] text-zinc-400">Spawn
                    <select value={selected.spawnMode || 'fixed'} disabled={selected.locked}
                      onChange={(e) => patch(selected.id, { spawnMode: e.target.value as 'fixed' | 'random' })}
                      className="mt-1 w-full min-h-[42px] rounded-lg bg-zinc-900 border border-white/10 px-2 text-sm">
                      <option value="fixed">📍 Fixo neste ponto</option><option value="random">🎲 Aleatório no raio</option>
                    </select></label>
                </div>
                {slider('Raio do spawn', selected.spawnRadius ?? 5, 0, 16, 0.5, (spawnRadius) => patch(selected.id, { spawnRadius }))}
                {slider('Velocidade do ator', selected.actorSpeed ?? 1, 0, 3, 0.1, (actorSpeed) => patch(selected.id, { actorSpeed }))}
                <label className="block text-[11px] text-zinc-400">Objetivo dele
                  <input value={selected.objective || ''} disabled={selected.locked} placeholder="ex.: proteger o castelo"
                    onChange={(e) => patch(selected.id, { objective: e.target.value.slice(0, 180) })}
                    className="mt-1 w-full min-h-[42px] rounded-lg bg-black/35 border border-white/10 px-2.5 text-sm" /></label>
                <label className="block text-[11px] text-zinc-400">Fala ao interagir (Y)
                  <input value={selected.dialogue || ''} disabled={selected.locked} placeholder="ex.: Boa sorte, herói!"
                    onChange={(e) => patch(selected.id, { dialogue: e.target.value.slice(0, 220) })}
                    className="mt-1 w-full min-h-[42px] rounded-lg bg-black/35 border border-white/10 px-2.5 text-sm" /></label>
              </div>)}
              {/* v218 editar posicoes na aba: sliders mundo inteiro + numeros + setas */}
              <div className="rounded-xl border border-cyan-300/25 bg-cyan-400/[.06] p-2 space-y-2">
                <p className="text-[11px] font-black text-cyan-100">📍 Posição de {selected.name} — X {selected.x.toFixed(1)} · Y {selected.y.toFixed(1)} · Z {selected.z.toFixed(1)}</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['x','y','z'] as const).map((axis) => (
                    <label key={axis} className="text-[11px] text-zinc-400">{axis.toUpperCase()}
                      <input type="number" step={0.1} value={selected[axis]} disabled={selected.locked}
                        onChange={(e) => patch(selected.id, { [axis]: Number(e.target.value) || 0 } as Partial<Object3D>)}
                        className="mt-1 w-full min-h-[42px] rounded-lg bg-black/35 border border-white/10 px-2 text-sm" />
                    </label>))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {([['◀ X-1',{x:selected.x-1}],['X+1 ▶',{x:selected.x+1}],['▲ Z-1 frente',{z:selected.z-1}],['▼ Z+1 trás',{z:selected.z+1}],['⬆ Y+0.5',{y:selected.y+0.5}],['⬇ Y-0.5',{y:selected.y-0.5}]] as Array<[string,Partial<Object3D>]>).map(([label,delta])=>(
                    <button key={label} type="button" disabled={selected.locked} onClick={() => patch(selected.id, delta)}
                      className="min-h-[42px] px-3 rounded-lg bg-white/8 text-xs font-black">{label}</button>))}
                </div>
                <p className="text-[10px] text-zinc-400">Ou pelo chat: “move {selected.name} para x=3 z=-2” · “move {selected.name} 2 para a direita”.</p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {slider('X', selected.x, -24, 24, 0.1, (x) => patch(selected.id, { x }))}
                {slider('Y', selected.y, -2, 12, 0.1, (y) => patch(selected.id, { y }))}
                {slider('Z', selected.z, -24, 24, 0.1, (z) => patch(selected.id, { z }))}
                {/* v267 personagem em pé/proporções humanas; props livres */}
                {slider('Rot X°', selected.rx, selected.kind === 'character' ? -40 : -180, selected.kind === 'character' ? 40 : 180, 1, (rx) => patch(selected.id, { rx }))}
                {slider('Rot Y°', selected.ry, -180, 180, 1, (ry) => patch(selected.id, { ry }))}
                {slider('Rot Z°', selected.rz, selected.kind === 'character' ? -40 : -180, selected.kind === 'character' ? 40 : 180, 1, (rz) => patch(selected.id, { rz }))}
                {slider('Escala X', selected.sx, selected.kind === 'character' ? 0.75 : 0.1, selected.kind === 'character' ? 1.25 : 4, 0.05, (sx) => patch(selected.id, { sx }))}
                {slider('Escala Y', selected.sy, selected.kind === 'character' ? 0.8 : 0.1, selected.kind === 'character' ? 1.3 : 4, 0.05, (sy) => patch(selected.id, { sy }))}
                {slider('Escala Z', selected.sz, selected.kind === 'character' ? 0.75 : 0.1, selected.kind === 'character' ? 1.25 : 4, 0.05, (sz) => patch(selected.id, { sz }))}
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[11px] text-zinc-400 flex-1">Cor/material
                  <input type="color" value={selected.color} disabled={selected.locked}
                    onChange={(e) => patch(selected.id, { color: e.target.value })}
                    className="mt-1 w-full h-[42px] rounded-lg bg-black/35 border border-white/10" />
                </label>
                <div className="flex-1 space-y-1">
                  {slider('Rugosidade', selected.roughness, 0, 1, 0.05, (roughness) => patch(selected.id, { roughness }))}
                  {slider('Metálico', selected.metallic, 0, 1, 0.05, (metallic) => patch(selected.id, { metallic }))}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/25 p-2 space-y-2">
                <p className="text-[11px] font-bold text-zinc-300">🎨 Textura/material · {materialPreset(selected.material).icon} {materialPreset(selected.material).label}</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {MATERIAL_PRESETS.map((m) => (
                    <button key={m.id} type="button" disabled={selected.locked} aria-pressed={(selected.material || 'smooth') === m.id}
                      onClick={() => { patch(selected.id, { material: m.id, roughness: m.roughness, metallic: m.metallic, emissive: m.emissive, textureStrength: Math.max(selected.textureStrength ?? 0, 0.75) }); setNotice(`${m.icon} Textura ${m.label} aplicada a ${selected.name}.`); }}
                      className={`min-h-[52px] rounded-lg border p-1 text-[10px] font-bold text-white [text-shadow:0_1px_3px_#000] ${(selected.material || 'smooth') === m.id ? 'border-orange-300 ring-2 ring-orange-400/50' : 'border-white/15'}`}
                      style={{ background: m.swatch }}>{m.icon}<br />{m.label}</button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {slider('Escala textura', selected.textureScale ?? 1, 0.35, 3, 0.05, (textureScale) => patch(selected.id, { textureScale }))}
                  {slider('Intensidade textura', selected.textureStrength ?? 0.75, 0, 1, 0.05, (textureStrength) => patch(selected.id, { textureStrength }))}
                  {slider('Brilho emissivo', selected.emissive ?? 0, 0, 1, 0.05, (emissive) => patch(selected.id, { emissive }))}
                  {slider('Opacidade', selected.opacity ?? 1, 0.15, 1, 0.05, (opacity) => patch(selected.id, { opacity }))}
                </div>
                {selected.textureName ? (
                  <div className="flex items-center gap-2 rounded-lg bg-cyan-400/10 border border-cyan-300/25 px-2 py-1.5">
                    <p className="flex-1 min-w-0 text-[10px] leading-tight text-cyan-100">🧱 Textura real: <b>{selected.textureName}</b>{selected.textureLicense ? ` · ${selected.textureLicense}` : ''}</p>
                    <button type="button" disabled={selected.locked} onClick={() => { patch(selected.id, { textureGalleryId: undefined, textureImageUrl: undefined, textureName: undefined, textureAttribution: undefined, textureLicense: undefined, textureSourceUrl: undefined }); setNotice(`Textura real removida de ${selected.name}; ficou o material procedural.`); }}
                      className="shrink-0 min-h-[38px] px-2.5 rounded-lg bg-white/8 text-[11px] font-bold">Remover</button>
                  </div>
                ) : <p className="text-[10px] text-zinc-500">Sem textura real — procura/importa em 🧱 Assets/Texturas ou diz /assets madeira no chat.</p>}
                <p className="text-[10px] leading-relaxed text-zinc-400">Pelo chat: “aplica textura madeira ao {selected.name}” · “material armadura” · “anima a correr/atacar/agachar/nadar”.</p>
              </div>
              <label className="block text-[11px] text-zinc-400">Animação pronta
                <select value={selected.animation} disabled={selected.locked}
                  onChange={(e) => patch(selected.id, { animation: e.target.value as Animation3DKind })}
                  className="mt-1 w-full min-h-[42px] rounded-lg bg-zinc-900 border border-white/10 px-2 text-sm">
                  {ANIMATIONS.map((a) => <option key={a} value={a}>{ANIMATION_LABEL[a]}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {slider('Velocidade anim.', selected.animSpeed, 0.1, 3, 0.1, (animSpeed) => patch(selected.id, { animSpeed }))}
                {slider('Amplitude', selected.animAmp, 0, 2.5, 0.1, (animAmp) => patch(selected.id, { animAmp }))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" disabled={selected.locked} onClick={() => { patch(selected.id, addKeyframe(selected, frame)); setNotice(`◆ Keyframe guardado no frame ${frame + 1} para ${selected.name}.`); }}
                  className="min-h-[42px] px-3 rounded-lg bg-orange-400/20 text-orange-100 text-xs font-bold">◆ Keyframe aqui</button>
                <button type="button" disabled={!selected.keyframes.length} onClick={() => patch(selected.id, { keyframes: [] })}
                  className="min-h-[42px] px-3 rounded-lg bg-white/7 text-xs font-semibold">Limpar keyframes</button>
                <button type="button" onClick={() => {
                  const copy = { ...selected, id: `obj3d_${Date.now()}`, name: `${selected.name} cópia`, x: selected.x + 0.7, locked: false, keyframes: [...selected.keyframes] };
                  update({ ...project, objects: [...project.objects, copy].slice(0, 40) }); setSelectedId(copy.id);
                }} className="min-h-[42px] px-3 rounded-lg bg-white/7 text-xs font-semibold flex items-center gap-1"><Copy className="w-3.5 h-3.5" /> Duplicar</button>
                <button type="button" disabled={selected.locked} aria-label="Apagar objeto 3D"
                  onClick={() => { update({ ...project, objects: project.objects.filter((o) => o.id !== selected.id) }); setSelectedId(null); }}
                  className="min-h-[42px] px-3 rounded-lg bg-red-400/15 text-red-200"><Trash2 className="w-4 h-4" /></button>
              </div>
              {!!selected.keyframes.length && <p className="text-[11px] text-orange-200">◆ Keyframes: {selected.keyframes.map((k) => k.frame + 1).join(', ')}</p>}
            </>) : <p className="text-xs text-zinc-400">Sem objetos — adiciona uma personagem ou primitiva acima.</p>}
          </section>
        </div>


        {/* jogo-3d-chat-preview-v187: regras jogáveis sem aba 2D */}
        <section id="studio3d-jogo" aria-label="Regras do jogo 3D" className="order-4 rounded-2xl border border-emerald-300/25 bg-gradient-to-br from-emerald-400/[.08] to-orange-400/[.06] p-3 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-black flex-1 flex items-center gap-2"><Gamepad2 className="w-4 h-4 text-emerald-300" /> Jogo jogável</h3>
            <button type="button" onClick={() => { snapshotBeforeEdit(project, 'Antes de Corrigir jogo'); const repaired = repairGame3D(project); update(repaired.project); setNotice(`🔧 Auto-correção: ${repaired.steps.join('; ')}.`); }}
              className="min-h-[42px] px-3 rounded-lg bg-white/8 text-xs font-bold flex items-center gap-1.5"><Wrench className="w-4 h-4" /> Corrigir jogo</button>
            <button type="button" onClick={onPreviewGame}
              className="min-h-[42px] px-4 rounded-lg bg-emerald-400 text-emerald-950 text-xs font-black">▶ Pré-visualizar jogo</button>
          </div>
          <div className="flex flex-wrap gap-1.5" aria-label="Estado do jogo">
            {game3dChecklist(project).map((item) => (
              <span key={item.label} className={`text-[11px] font-bold px-2 py-1 rounded-full border ${item.ok ? 'bg-emerald-400/15 border-emerald-300/30 text-emerald-100' : 'bg-red-400/10 border-red-300/30 text-red-100'}`}>
                {item.ok ? '✓' : '○'} {item.label}
              </span>
            ))}
          </div>
          {/* v287 híbrido visual+código: deteta o que não bate certo na cena
              (visual) e nos dados/lógica (código), mostra a correção e
              aplica num clique — sem copiar código. Re-diagnostica sozinho. */}
          {(() => { const fixes = diagnoseHybridFixes(project);
            const sev = { erro: 'bg-red-400/15 border-red-300/40 text-red-100', aviso: 'bg-amber-400/15 border-amber-300/40 text-amber-100', melhoria: 'bg-sky-400/15 border-sky-300/40 text-sky-100' } as const;
            return (
            <div className="rounded-xl bg-cyan-400/8 border border-cyan-300/30 p-2.5 space-y-2" aria-label="Sugestões de correção híbridas visual e código">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-black flex-1">🔀 Híbrido visual+código · {fixes.length ? `${fixes.length} correção(ões) sugerida(s)` : 'sem problemas detetados'}</p>
                {!!fixes.length && <button type="button" onClick={() => { snapshotBeforeEdit(project, 'Antes de aplicar todas as correções do híbrido'); const r = applyAllHybridFixes(project); update(r.project); setSnapshotTick((t) => t + 1); setNotice(`🔀 Híbrido: ${r.applied.length} correção(ões) aplicadas num clique. Pré-visualiza para confirmar.`); }}
                  className="min-h-[44px] px-3 rounded-lg bg-cyan-300 text-cyan-950 text-xs font-black">Aplicar todas</button>}
              </div>
              {(() => { const snap = latestSceneSnapshot(); const redo = canRedoSceneEdit(); if (!snap && !redo) return null; return (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-black/30 border border-white/10 px-2.5 py-2">
                  <p className="text-[11px] text-zinc-300 flex-1 min-w-[140px]">{snap ? <>↩ <b>Antes desta edição:</b> {snap.label} · {new Date(snap.at).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}</> : '↩ Edição desfeita — podes refazer.'}</p>
                  {!!snap && <button type="button" onClick={() => { const r = rollbackSceneEdit(project); if (r) { update(r.project); setWorldCode(buildWorldCode(r.project.world)); setNotice(`↩ Voltou atrás: ${r.label} — estado anterior restaurado exatamente.`); } setSnapshotTick((t) => t + 1); }}
                    className="min-h-[44px] px-3 rounded-lg bg-white/10 text-xs font-black">↩ Voltar atrás</button>}
                  {redo && <button type="button" onClick={() => { const r = redoSceneEdit(project); if (r) { update(r.project); setWorldCode(buildWorldCode(r.project.world)); setNotice('↪ Edição refeita.'); } setSnapshotTick((t) => t + 1); }}
                    className="min-h-[44px] px-3 rounded-lg bg-white/10 text-xs font-black">↪ Refazer</button>}
                </div>); })()}
              {!fixes.length && <p className="text-[11px] text-zinc-300">✓ Cena e código batem certo com o género (sistemas, bola, câmara, jogador, lógica). Se vires algo mal no preview, dá feedback ⭐ e pede a correção no chat.</p>}
              {fixes.map((f) => (
                <article key={f.id} className="rounded-lg bg-black/30 border border-white/10 p-2.5 space-y-1.5">
                  <p className="text-xs font-black flex flex-wrap items-center gap-1.5">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${sev[f.severity]}`}>{f.severity}</span>{f.title}
                  </p>
                  <p className="text-[11px] leading-relaxed text-zinc-200">👁️ <b>Visual:</b> {f.visual}</p>
                  <p className="text-[11px] leading-relaxed text-zinc-400">🧩 <b>Código/lógica:</b> {f.problem}</p>
                  <details>
                    <summary className="min-h-[36px] flex items-center text-[11px] font-bold text-cyan-200 cursor-pointer">Ver código da correção</summary>
                    <pre className="mt-1 overflow-x-auto rounded-lg bg-zinc-950 border border-white/10 p-2 text-[11px] leading-relaxed text-emerald-200">{f.code}</pre>
                  </details>
                  <button type="button" onClick={() => { snapshotBeforeEdit(project, `Antes de: ${f.title}`); update(applyHybridFix(project, f.id)); setSnapshotTick((t) => t + 1); setNotice(`🔀 Aplicado: ${f.title}. Pré-visualiza para confirmar.`); }}
                    className="w-full min-h-[44px] rounded-lg bg-emerald-400 text-emerald-950 text-xs font-black">✓ {f.actionLabel} — um clique</button>
                </article>
              ))}
            </div>); })()}
          {/* v305 blueprint editável: sistemas/HUD/câmara do plano do jogo
              aberto — a cena reage já, snapshot antes, versões guardadas. */}
          {(() => { const bp = sanitizeGameLogic(project.game?.logic).blueprint; if (!bp) return null;
            const hist = blueprintHistoryState(bp.title);
            return (
            <div className="rounded-xl bg-violet-400/8 border border-violet-300/30 p-2.5 space-y-2" aria-label="Blueprint editável do jogo">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-black flex-1">🧩 Blueprint · {bp.title} <span className="font-bold text-zinc-400">({bp.genre})</span></p>
                <button type="button" disabled={!hist.canUndo} onClick={() => { snapshotBeforeEdit(project, 'Antes de voltar atrás no blueprint'); const r = undoBlueprint(project); if (r) { update(r.project); setNotice(r.note); } setSnapshotTick((t) => t + 1); }}
                  className="min-h-[44px] px-3 rounded-lg bg-white/10 text-xs font-black disabled:opacity-40">↩ Blueprint anterior</button>
                <button type="button" disabled={!hist.canRedo} onClick={() => { const r = redoBlueprint(project); if (r) { update(r.project); setNotice(r.note); } setSnapshotTick((t) => t + 1); }}
                  className="min-h-[44px] px-3 rounded-lg bg-white/10 text-xs font-black disabled:opacity-40">↪ Refazer blueprint</button>
              </div>
              <p className="text-[11px] text-zinc-300">Liga/desliga sistemas e HUD do plano — o jogo reage já, sem reconstruir o mapa. Também pelo chat: «blueprint: liga minimapa». Dá «Fixe» e estes defaults ficam aprendidos para o género.</p>
              <div className="flex flex-wrap gap-1.5">
                {EDITABLE_SYSTEMS.map(({ key, label }) => { const on = !!(bp.relevant || {})[key]; return (
                  <button key={key} type="button" aria-pressed={on}
                    onClick={() => { snapshotBeforeEdit(project, `Antes de editar blueprint: ${label}`); const r = editBlueprintSystem(project, key); if (r) { update(r.project); setNotice(r.note); } setSnapshotTick((t) => t + 1); }}
                    className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${on ? 'bg-violet-300 text-violet-950 border-violet-200' : 'bg-white/7 border-white/12'}`}>{on ? '✓ ' : ''}{label}</button>); })}
              </div>
              <div className="flex flex-wrap gap-1.5" aria-label="Câmara do blueprint">
                {([['behind','🎥 Atrás'],['first','🎥 1ª pessoa'],['side','🎥 Lateral'],['top','🎥 De topo']] as const).map(([mode, label]) => (
                  <button key={mode} type="button" aria-pressed={bp.camera?.mode === mode}
                    onClick={() => { snapshotBeforeEdit(project, 'Antes de mudar câmara do blueprint'); const r = editBlueprintCamera(project, mode); if (r) { update(r.project); setNotice(r.note); } setSnapshotTick((t) => t + 1); }}
                    className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${bp.camera?.mode === mode ? 'bg-violet-300 text-violet-950 border-violet-200' : 'bg-white/7 border-white/12'}`}>{label}</button>))}
              </div>
            </div>); })()}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {slider('Gravidade', project.game?.gravity ?? DEFAULT_GAME3D.gravity, 4, 30, 1, (gravity) => update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), gravity } }), false)}
            {slider('Velocidade jogador', project.game?.moveSpeed ?? DEFAULT_GAME3D.moveSpeed, 1, 6, 0.1, (moveSpeed) => update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), moveSpeed } }), false)}
            {slider('Força do salto', project.game?.jumpPower ?? DEFAULT_GAME3D.jumpPower, 2, 10, 0.1, (jumpPower) => update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), jumpPower } }), false)}
            {slider('Velocidade inimigo', project.game?.enemySpeed ?? DEFAULT_GAME3D.enemySpeed, 0, 3, 0.1, (enemySpeed) => update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), enemySpeed } }), false)}
            {slider('Vidas', project.game?.lives ?? DEFAULT_GAME3D.lives, 1, 9, 1, (lives) => update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), lives: Math.round(lives) } }), false)}
            {slider('Pontos para ganhar', project.game?.scoreTarget ?? DEFAULT_GAME3D.scoreTarget, 10, 200, 10, (scoreTarget) => update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), scoreTarget: Math.round(scoreTarget) } }), false)}
          </div>
          {/* game-chat-logica-ilimitada-moedas-menus-gps-minimapa-v218 */}
          {(() => { const logic = sanitizeGameLogic(project.game?.logic);
            const setLogic = (patchLogic: Partial<typeof logic>) => update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), logic: sanitizeGameLogic({ ...logic, ...patchLogic }) } });
            return (
            <div className="rounded-xl bg-black/25 border border-amber-300/25 p-2.5 space-y-2">
              <p className="text-xs font-black">🎮 Build Game Chat · lógica, moedas, menu, GPS/minimapa</p>
              <div className="flex flex-wrap gap-1.5">
                {([['🪙 Moedas','coinsEnabled'],['📋 Menu inicial/pausa','menuEnabled'],['🗺️ Minimapa','minimapEnabled'],['📍 GPS','gpsEnabled']] as const).map(([label,key])=>(
                  <button key={key} type="button" aria-pressed={logic[key]} onClick={() => setLogic({ [key]: !logic[key] } as Partial<typeof logic>)}
                    className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${logic[key] ? 'bg-amber-300 text-amber-950 border-amber-200' : 'bg-white/7 border-white/12'}`}>{logic[key] ? '✓ ' : ''}{label}</button>))}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {slider('Valor moeda', logic.coinValue, 1, 100, 1, (coinValue) => setLogic({ coinValue: Math.round(coinValue) }), false)}
                {slider('Moedas p/ objetivo', logic.coinTarget, 1, 60, 1, (coinTarget) => setLogic({ coinTarget: Math.round(coinTarget) }), false)}
                {slider('GPS X', logic.gpsX, -24, 24, 0.5, (gpsX) => setLogic({ gpsX }), false)}
                {slider('GPS Z', logic.gpsZ, -24, 24, 0.5, (gpsZ) => setLogic({ gpsZ }), false)}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="text-[11px] text-zinc-400">Título do menu
                  <input value={logic.menuTitle} placeholder={project.name} onChange={(e) => setLogic({ menuTitle: e.target.value.slice(0, 60) })}
                    className="mt-1 w-full min-h-[42px] rounded-lg bg-black/35 border border-white/10 px-2.5 text-sm" /></label>
                <label className="text-[11px] text-zinc-400">Alvo GPS
                  <input value={logic.gpsLabel} onChange={(e) => setLogic({ gpsLabel: e.target.value.slice(0, 40) })}
                    className="mt-1 w-full min-h-[42px] rounded-lg bg-black/35 border border-white/10 px-2.5 text-sm" /></label>
              </div>

              {/* npc-ia-local-menus-agua-controlos-v225 menus personalizados */}
              <div className="rounded-xl bg-emerald-400/8 border border-emerald-300/25 p-2.5 space-y-2">
                <p className="text-xs font-black">🎮 Menu personalizado · Start / Loja / Configurações</p>
                <div className="flex flex-wrap gap-1.5">
                  {(['classic','neon','fantasy','minimal','racing'] as const).map(st=>(
                    <button key={st} type="button" aria-pressed={logic.menuStyle===st} onClick={()=>setLogic({menuStyle:st})}
                      className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${logic.menuStyle===st?'bg-emerald-400 text-emerald-950':'bg-white/7 border-white/12'}`}>{st}</button>))}
                  <button type="button" aria-pressed={logic.shopEnabled} onClick={()=>setLogic({shopEnabled:!logic.shopEnabled})} className="min-h-[42px] px-3 rounded-full text-xs font-black bg-white/7 border border-white/12">{logic.shopEnabled?'✓ ':''}🛒 Loja</button>
                  <button type="button" aria-pressed={logic.settingsEnabled} onClick={()=>setLogic({settingsEnabled:!logic.settingsEnabled})} className="min-h-[42px] px-3 rounded-full text-xs font-black bg-white/7 border border-white/12">{logic.settingsEnabled?'✓ ':''}⚙️ Configurações</button>
                  <label className="flex items-center gap-2 text-[11px] font-bold">Cor <input type="color" value={logic.menuColor} onChange={e=>setLogic({menuColor:e.target.value})} className="w-11 h-11 rounded-lg bg-black/35 border border-white/10" /></label>
                  <label className="text-[11px] font-bold">Botão Start <input value={logic.startLabel} onChange={e=>setLogic({startLabel:e.target.value.slice(0,28)})} className="min-h-[42px] rounded-lg bg-black/35 border border-white/10 px-2.5 text-sm" /></label>
                </div>
                <p className="text-[11px] text-zinc-400">Pelo chat: “menu neon azul com loja e configurações, botão Start” · NPC/inimigos têm cérebro local por género, sem API.</p>
              </div>
              {/* v226 chat no jogo OPCIONAL: desligado por omissao, so se pedires */}
              <div className="rounded-xl bg-violet-400/8 border border-violet-300/25 p-2.5 space-y-2">
                <p className="text-xs font-black">💬 Chat dentro do jogo · opcional</p>
                <button type="button" aria-pressed={logic.chatEnabled} onClick={()=>setLogic({chatEnabled:!logic.chatEnabled})}
                  className={`min-h-[44px] px-3 rounded-full text-xs font-black border ${logic.chatEnabled?'bg-violet-300 text-violet-950 border-violet-100':'bg-white/7 border-white/12'}`}>
                  {logic.chatEnabled?'✓ Chat ligado neste jogo':'Chat desligado (normal)'}</button>
                <p className="text-[11px] text-zinc-400">Só liga quando pedires para este jogo (jogar com mais pessoas, NPC/polícia a avisar). Sem pedido, o jogo não tem chat nenhum. Pelo chat: “mete chat neste jogo” · “tira o chat do jogo”.</p>
              </div>
              {/* swipe-opcional-lava-mortal-agua-aviso-v230 deslize opcional + perigos reais */}
              <div className="rounded-xl bg-sky-400/8 border border-sky-300/25 p-2.5 space-y-2">
                <p className="text-xs font-black">👆 Deslizar dedo = rodar câmara · ligado em todos os jogos</p>
                <div className="flex flex-wrap gap-1.5">
                  {([['✓ Automático (ligado)',undefined],['✓ Ligado',true],['Desligado',false]] as const).map(([label,val])=>(
                    <button key={label} type="button" aria-pressed={logic.swipeCamera===val} onClick={()=>setLogic({swipeCamera:val})}
                      className={`min-h-[44px] px-3 rounded-full text-xs font-black border ${logic.swipeCamera===val?'bg-sky-300 text-sky-950 border-sky-100':'bg-white/7 border-white/12'}`}>{label}</button>))}
                </div>
                <p className="text-[11px] text-zinc-400">Automático = LIGADO em todos os jogos (plataformas/puzzle/endless incluídos), com inércia ao soltar o dedo; só desliga se escolheres Desligado para este jogo. Pelo chat: “liga o deslize da câmara” · “sem deslize”. Perigos: tocar na lava do vulcão mata na hora; água funda avisa e tira vida só lá dentro — na margem seca não aparece mensagem nenhuma.</p>
              </div>
              {/* soco-fisica-sem-atravessar-vida-hud-opcional-v227 HUD opcional + vida */}
              <div className="rounded-xl bg-red-400/8 border border-red-300/25 p-2.5 space-y-2">
                <p className="text-xs font-black">❤️ HUD e vida · só o que este jogo pede</p>
                <div className="flex flex-wrap gap-1.5">
                  {([['🏆 Taça/pontos','scoreEnabled'],['🪙 Moedas','coinsEnabled'],['❤️ Vida','healthEnabled'],['🧨 Munições','ammoEnabled']] as const).map(([label,key])=>(
                    <button key={key} type="button" aria-pressed={logic.hud[key]} onClick={()=>setLogic({hud:{...logic.hud,[key]:!logic.hud[key]}})}
                      className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${logic.hud[key]?'bg-red-300 text-red-950 border-red-100':'bg-white/7 border-white/12'}`}>{logic.hud[key]?'✓ ':''}{label}</button>))}
                  {(['bar','hearts','number'] as const).map(st=>(
                    <button key={st} type="button" aria-pressed={logic.hud.healthStyle===st} onClick={()=>setLogic({hud:{...logic.hud,healthStyle:st,healthEnabled:true}})}
                      className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${logic.hud.healthStyle===st?'bg-red-300 text-red-950':'bg-white/7 border-white/12'}`}>{st==='bar'?'▰ Barra':st==='hearts'?'❤️ Corações':'🔢 Número'}</button>))}
                  <label className="flex items-center gap-2 text-[11px] font-bold">Cor da vida <input type="color" value={logic.hud.healthColor} onChange={e=>setLogic({hud:{...logic.hud,healthColor:e.target.value}})} className="w-11 h-11 rounded-lg bg-black/35 border border-white/10" /></label>
                  <label className="flex items-center gap-2 text-[11px] font-bold">Ícone <input value={logic.hud.healthIcon} onChange={e=>setLogic({hud:{...logic.hud,healthIcon:e.target.value.slice(0,4)}})} className="w-14 min-h-[42px] rounded-lg bg-black/35 border border-white/10 px-2 text-center text-base" /></label>
                </div>
                {slider('Vida máxima (100 estilo GTA)', logic.hud.healthMax, 10, 500, 10, (v)=>setLogic({hud:{...logic.hud,healthMax:Math.round(v)}}), false)}
                <div className="h-3 rounded-full bg-black/50 border border-white/20 overflow-hidden" aria-hidden>
                  <div className="h-full" style={{width:'72%',background:logic.hud.healthColor}}/></div>
                <p className="text-[11px] text-zinc-400">Taça/moedas/vida/munições só aparecem se ligares aqui ou pedires no chat (“tira a taça e as moedas do HUD”, “barra de vida vermelha de 100”, “mostra só a vida”, “sem HUD”). Jogo novo infere da ideia. Soco: mão à frente e volta à guarda; nada atravessa árvores/paredes/prédios — balas e espada param na primeira superfície.</p>
              </div>
              {/* modo-espectador-sistemas-tradicionais-v224 */}
              <div className="rounded-xl bg-cyan-400/8 border border-cyan-300/25 p-2.5 space-y-2">
                <p className="text-xs font-black">👁️ Sistemas tradicionais · espectador, respawn, munições, inventário, placar</p>
                <div className="flex flex-wrap gap-1.5">
                  {([['👁️ Espectador','spectatorEnabled'],['💀 Espectador ao morrer','spectatorOnDeath'],['♻️ Respawn','respawnEnabled'],['📍 Checkpoint','checkpointEnabled'],['🧨 Munições/recarregar','ammoEnabled'],['🎒 Inventário/hotbar','inventoryEnabled'],['📜 Kill feed','killFeedEnabled'],['🏆 Placar','scoreboardEnabled'],['🔵🔴 Equipas','teamsEnabled'],['✨ Power-ups','powerupsEnabled']] as const).map(([label,key])=>(
                    <button key={key} type="button" aria-pressed={logic.systems[key]} onClick={() => setLogic({ systems: { ...logic.systems, [key]: !logic.systems[key] } })}
                      className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${logic.systems[key] ? 'bg-cyan-300 text-cyan-950 border-cyan-100' : 'bg-white/7 border-white/12'}`}>{logic.systems[key] ? '✓ ' : ''}{label}</button>))}
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {slider('Respawn (s)', logic.systems.respawnSeconds, 0, 30, 1, (v) => setLogic({ systems: { ...logic.systems, respawnSeconds: Math.round(v) } }), false)}
                  {slider('Carregador', logic.systems.magazineSize, 1, 60, 1, (v) => setLogic({ systems: { ...logic.systems, magazineSize: Math.round(v) } }), false)}
                  {slider('Recarregar (s)', logic.systems.reloadSeconds, 0.2, 6, 0.1, (v) => setLogic({ systems: { ...logic.systems, reloadSeconds: Math.round(v * 10) / 10 } }), false)}
                  {slider('Reserva munições', logic.systems.reserveAmmo, 0, 300, 6, (v) => setLogic({ systems: { ...logic.systems, reserveAmmo: Math.round(v) } }), false)}
                  {slider('Ronda (s, 0=sem limite)', logic.systems.roundTimerSeconds, 0, 600, 10, (v) => setLogic({ systems: { ...logic.systems, roundTimerSeconds: Math.round(v) } }), false)}
                </div>
                <p className="text-[11px] text-zinc-400">Em Jogar: morrer entra em espectador a ver NPC/inimigos em campo (◀ ▶ troca, 🎥 câmara livre, ♻️ renascer no spawn/checkpoint). Hotbar 1-6, L recarregar, B placar, O espectador. Pelo chat: “liga modo espectador” · “respawn em 5 segundos” · “ronda de 90 segundos” · “quando morrer entra em modo espectador”.</p>
              </div>
              {/* casas-portas-escadas-subterraneo-folego-missoes-projeto-v237 */}
              <div className="rounded-xl bg-orange-400/8 border border-orange-300/25 p-2.5 space-y-2">
                <p className="text-xs font-black">🏠 Casa, escadas, fôlego, alerta e missões · mesmo projeto</p>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => { const pl = project.objects.find((o) => o.role === 'player'); const obj = makeHouseObject((pl?.x ?? 0) + 5.5, (pl?.z ?? 0) + 2.5, 180); update({ ...project, objects: [...project.objects, obj].slice(0, 120) }); setSelectedId(obj.id); setNotice('🏠 Casa entravel: porta abre ao aproximar/Y, interior com mesa/cama/luz.'); scrollToSection('studio3d-cena'); }}
                    className="min-h-[44px] px-3 rounded-full text-xs font-black bg-orange-300 text-orange-950">🏠 Casa (entrar)</button>
                  <button type="button" onClick={() => { const pl = project.objects.find((o) => o.role === 'player'); const obj = makeStairsObject((pl?.x ?? 0) - 4.5, (pl?.z ?? 0) + 3.5, 0); update({ ...project, objects: [...project.objects, obj].slice(0, 120) }); setSelectedId(obj.id); setNotice('🪜 Escadas para baixo da terra — desce degrau a degrau.'); scrollToSection('studio3d-cena'); }}
                    className="min-h-[44px] px-3 rounded-full text-xs font-black bg-white/7 border border-white/12">🪜 Escadas ↓ terra</button>
                  <button type="button" onClick={() => { const pl = project.objects.find((o) => o.role === 'player'); const obj = makeHoleObject((pl?.x ?? 0) + 4.5, (pl?.z ?? 0) - 5.5, 0); update({ ...project, objects: [...project.objects, obj].slice(0, 120) }); setSelectedId(obj.id); setNotice('🕳️ Buraco com rampa para baixo da terra.'); scrollToSection('studio3d-cena'); }}
                    className="min-h-[44px] px-3 rounded-full text-xs font-black bg-white/7 border border-white/12">🕳️ Buraco ↓ terra</button>
                  <button type="button" aria-pressed={logic.staminaEnabled!==false} onClick={() => setLogic({ staminaEnabled: logic.staminaEnabled===false })}
                    className={`min-h-[44px] px-3 rounded-full text-xs font-black border ${logic.staminaEnabled!==false?'bg-sky-300 text-sky-950 border-sky-100':'bg-white/7 border-white/12'}`}>{logic.staminaEnabled!==false?'✓ ':''}😮‍💨 Fôlego (uff)</button>
                  <button type="button" aria-pressed={logic.enemyAlertEnabled!==false} onClick={() => setLogic({ enemyAlertEnabled: logic.enemyAlertEnabled===false })}
                    className={`min-h-[44px] px-3 rounded-full text-xs font-black border ${logic.enemyAlertEnabled!==false?'bg-red-300 text-red-950 border-red-100':'bg-white/7 border-white/12'}`}>{logic.enemyAlertEnabled!==false?'✓ ':''}⚠️ Inimigo perto</button>
                </div>
                <div className="flex flex-wrap gap-1.5" aria-label="Missões de exemplo">
                  {['missão: apanha 5 moedas','missão fala com o Aldeão','missão derrota 2 inimigos','missão entra na casa','missão desce as escadas'].map((ex) => (
                    <button key={ex} type="button" onClick={() => { const m = parseMissionChat(ex); if (m) { setLogic({ missions: [...(logic.missions || []), m].slice(-24) }); setNotice(`🎯 Missão adicionada: ${m.title}`); } }}
                      className="min-h-[42px] px-3 rounded-full text-xs font-black bg-amber-400/15 border border-amber-300/35">🎯 {ex.replace('missão: ','').replace('missão ','')}</button>))}
                </div>
                {!!(logic.missions || []).length && <div className="space-y-1.5">
                  {(logic.missions || []).map((m) => (
                    <div key={m.id} className="flex items-center gap-2 rounded-lg bg-white/5 border border-white/10 px-2 py-1.5">
                      <button type="button" aria-pressed={m.enabled} onClick={() => setLogic({ missions: (logic.missions || []).map((x) => x.id === m.id ? { ...x, enabled: !x.enabled } : x) })}
                        className={`shrink-0 min-h-[38px] px-2.5 rounded-lg text-[11px] font-black ${m.enabled ? 'bg-emerald-400 text-emerald-950' : 'bg-white/10'}`}>{m.enabled ? 'ON' : 'OFF'}</button>
                      <p className="flex-1 min-w-0 text-[11px] leading-tight">🎯 {m.title}<br /><span className="text-zinc-400">{m.kind} · alvo {m.target} · recompensa +{m.reward}</span></p>
                      <button type="button" aria-label={`Apagar missão ${m.title}`} onClick={() => setLogic({ missions: (logic.missions || []).filter((x) => x.id !== m.id) })}
                        className="shrink-0 min-h-[38px] px-2.5 rounded-lg bg-red-400/15 text-red-200 text-xs font-bold">Apagar</button>
                    </div>))}
                </div>}
                <p className="text-[11px] text-zinc-400">Pelo chat: “mete uma casa” · “escadas para baixo da terra” · “sem fôlego” · “avisa quando o inimigo estiver perto” · “missão: apanha 5 moedas e fala com o Aldeão”. Prompts seguintes editam o MESMO jogo; jogo novo avisa para guardar e faz backup do anterior.</p>
              </div>
              {!!logic.blueprint && <div className="space-y-1.5 rounded-xl bg-violet-400/10 border border-violet-300/30 p-2.5"> {/* v252 blueprint ECS */}
                <p className="text-[11px] font-black text-violet-100">🧩 Blueprint ECS Miniplex · tentativa {logic.blueprint.attempt} · {logic.blueprint.genre}/{logic.blueprint.environment}</p>
                <p className="text-[11px] text-zinc-300">{logic.blueprint.objective}</p>
                <p className="text-[11px] text-zinc-400">Entidades: {logic.blueprint.entities.map((e) => e.name).join(' · ')}</p>
                <p className="text-[11px] text-zinc-400">Sistemas: {logic.blueprint.systems.map((x) => `${x.name}${x.created ? ' (criado do zero)' : ''}`).join(' · ')}</p>
                <p className="text-[11px] text-emerald-200">Variáveis: {Object.entries(logic.variables).map(([k, v]) => `${k}=${v}`).join(' · ') || '—'}</p>
                {!!logic.blueprint.sources.length && <div className="space-y-1.5" aria-label="Fontes de referência do jogo"> {/* v257 fontes alem Wikipedia */}
                  <p className="text-[11px] font-black text-sky-200">🔎 Fontes de referência (screenshots só para perceber género/estética — não copiar assets)</p>
                  <div className="grid grid-cols-2 gap-1.5">{logic.blueprint.sources.slice(0,6).map((x) => (
                    <a key={x.url} href={x.url} target="_blank" rel="noopener noreferrer" className="min-h-[44px] rounded-lg bg-black/30 border border-sky-300/25 overflow-hidden text-left">
                      {!!x.imageUrl && <img src={x.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="w-full h-16 object-cover" />}
                      <span className="block px-2 py-1.5 text-[10px] leading-tight text-sky-100"><b>{x.title}</b> · {x.origin}{x.attribution ? <><br /><span className="text-zinc-400">{x.attribution}</span></> : null}</span>
                    </a>))}</div>
                </div>}
              </div>}
              {!!logic.rules.length && <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-amber-100">🧩 Regras de lógica ({logic.rules.length}) — compõem-se sem limite de tipos</p>
                {logic.rules.map((r) => (
                  <div key={r.id} className="flex items-center gap-2 rounded-lg bg-white/5 border border-white/10 px-2 py-1.5">
                    <button type="button" aria-pressed={r.enabled} onClick={() => setLogic({ rules: logic.rules.map((x) => x.id === r.id ? { ...x, enabled: !x.enabled } : x) })}
                      className={`shrink-0 min-h-[38px] px-2.5 rounded-lg text-[11px] font-black ${r.enabled ? 'bg-emerald-400 text-emerald-950' : 'bg-white/10'}`}>{r.enabled ? 'ON' : 'OFF'}</button>
                    <p className="flex-1 min-w-0 text-[11px] leading-tight">{r.name}<br /><span className="text-zinc-400">{r.trigger}{r.threshold != null ? ` ≥ ${r.threshold}` : ''} → {r.action} {r.value || ''}</span></p>
                    <button type="button" aria-label={`Apagar regra ${r.name}`} onClick={() => setLogic({ rules: logic.rules.filter((x) => x.id !== r.id) })}
                      className="shrink-0 min-h-[38px] px-2.5 rounded-lg bg-red-400/15 text-red-200 text-xs font-bold">Apagar</button>
                  </div>))}
              </div>}
              <p className="text-[11px] text-zinc-400">Pelo chat: “cria um jogo com 12 moedas, menu, GPS e minimapa” · “quando apanhar 10 moedas ganha o jogo” · “a cada 10 segundos ganha 5 pontos” · “GPS para a Estrela” · “move Caixa 2 para a direita” · “liga espectador e munições”. DEFAULT {DEFAULT_GAME_LOGIC.coinTarget} moedas.</p>
            </div>); })()}

          {/* jogador-animado-npc-inimigos-spawn-v220: mapa de spawns editável */}
          {(() => { const actors = project.objects.filter((o) => o.role === 'npc' || o.role === 'enemy');
            const playerObj = project.objects.find((o) => o.role === 'player');
            const addActor = (role: 'npc' | 'enemy') => {
              const n = actors.filter((o) => o.role === role).length + 1;
              const a = makeObject3D('character', role === 'npc' ? `Aldeão ${n}` : `Guarda ${n}`, role === 'npc' ? '#06b6d4' : '#ef4444');
              a.role = role; a.collection = role === 'npc' ? 'Jogo · NPCs' : 'Jogo · Inimigos';
              a.x = role === 'npc' ? -3.2 : 4.2; a.z = -2.6 - n * 0.8;
              a.behavior = role === 'npc' ? 'talk' : 'patrol'; a.animation = role === 'npc' ? 'wave' : 'walk';
              a.spawnMode = role === 'enemy' ? 'random' : 'fixed'; a.spawnRadius = 5;
              a.objective = role === 'npc' ? 'Dar ajuda/missão ao jogador' : 'Patrulhar e proteger a zona';
              a.dialogue = role === 'npc' ? 'Olá! Precisas de ajuda?' : '';
              update({ ...project, objects: [...project.objects, a].slice(0, 120) }); setSelectedId(a.id);
              setNotice(`${role === 'npc' ? '💬 NPC' : '👹 Inimigo'} ${a.name} criado — toca no mapa para o spawn, edita nome/objetivo nas Propriedades ou pelo chat.`);
            };
            const halfMap = Math.max(8, normalizeWorld3D(project.world).size / 2);
            const toPct = (v: number) => Math.max(2, Math.min(98, 50 + (v / halfMap) * 48));
            return (
            <div className="rounded-xl bg-black/25 border border-red-300/25 p-2.5 space-y-2">
              <p className="text-xs font-black">🧍 Jogador animado · 💬 NPCs · 👹 Inimigos e spawns</p>
              <p className="text-[11px] text-zinc-300">Jogador: <b>{playerObj?.name || 'nenhum'}</b> {isAnimatedPlayer(playerObj) ? '✓ mexe braços/pernas/pés' : '⚠️ estático'} · {actors.length} ator(es) com nome, spawn, comportamento e objetivo.</p>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => { const next = ensureAnimatedPlayer(project); update(next); const pl = next.objects.find((o) => o.role === 'player'); if (pl) setSelectedId(pl.id); setNotice('🧍 Jogador animado ativo — braços, pernas e pés mexem ao andar/correr/saltar. GLB estático ficou como NPC.'); }}
                  className="min-h-[44px] px-3 rounded-full bg-emerald-400 text-emerald-950 text-xs font-black">🧍 Usar jogador animado</button>
                <button type="button" onClick={() => addActor('npc')} className="min-h-[44px] px-3 rounded-full bg-cyan-400 text-cyan-950 text-xs font-black">+ NPC</button>
                <button type="button" onClick={() => addActor('enemy')} className="min-h-[44px] px-3 rounded-full bg-red-400 text-red-950 text-xs font-black">+ Inimigo</button>
              </div>
              <div role="button" aria-label="Mapa de spawns: toca para mover o ator selecionado" tabIndex={0}
                className="relative w-full aspect-[16/10] rounded-2xl bg-emerald-950/80 border border-white/15 overflow-hidden touch-manipulation"
                onClick={(e) => { if (!selected || (selected.role !== 'npc' && selected.role !== 'enemy')) { setNotice('Seleciona um NPC/inimigo na lista e toca no mapa para marcar o spawn.'); return; }
                  const r = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
                  const x = Math.round((((e.clientX - r.left) / r.width) * 2 - 1) * halfMap * 10) / 10;
                  const z = Math.round((((e.clientY - r.top) / r.height) * 2 - 1) * halfMap * 10) / 10;
                  patch(selected.id, { x, z }); setNotice(`📍 Spawn de ${selected.name}: X=${x} Z=${z} (${selected.spawnMode === 'random' ? `aleatório raio ${selected.spawnRadius ?? 5}` : 'fixo'}).`); }}>
                <span className="absolute text-[10px] font-bold text-white/60 left-2 top-1">🗺️ Mapa · toca = spawn do selecionado</span>
                {playerObj && <span title={playerObj.name} className="absolute -translate-x-1/2 -translate-y-1/2 text-base" style={{ left: `${toPct(playerObj.x)}%`, top: `${toPct(playerObj.z || 0)}%` }}>🧍</span>}
                {actors.map((o) => (
                  <button key={o.id} type="button" title={`${o.name} · ${ACTOR_BEHAVIOR_LABEL[o.behavior || 'idle']} · ${o.objective || ''}`}
                    onClick={(e) => { e.stopPropagation(); setSelectedId(o.id); }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] rounded-full text-sm border ${selected?.id === o.id ? 'bg-white text-black border-white' : o.role === 'enemy' ? 'bg-red-500/85 border-red-200' : 'bg-cyan-400/85 border-cyan-100'}`}
                    style={{ left: `${toPct(o.x)}%`, top: `${toPct(o.z || 0)}%` }}>{o.role === 'enemy' ? '👹' : '💬'}</button>))}
              </div>
              <div className="space-y-1.5">
                {actors.map((o) => (
                  <button key={o.id} type="button" onClick={() => { setSelectedId(o.id); scrollToSection('studio3d-propriedades'); }}
                    className={`w-full min-h-[44px] text-left rounded-lg border px-2.5 py-1.5 text-[11px] ${selected?.id === o.id ? 'bg-white/12 border-white/40' : 'bg-white/5 border-white/10'}`}>
                    <b>{o.role === 'enemy' ? '👹' : '💬'} {o.name}</b> · {o.spawnMode === 'random' ? `🎲 spawn aleatório raio ${o.spawnRadius ?? 5}` : '📍 spawn fixo'} ({o.x.toFixed(1)},{(o.z || 0).toFixed(1)}) · {ACTOR_BEHAVIOR_LABEL[o.behavior || 'idle']}<br />
                    <span className="text-zinc-400">Objetivo: {o.objective || '—'}{o.dialogue ? ` · “${o.dialogue}”` : ''}</span>
                  </button>))}
                {!actors.length && <p className="text-[11px] text-zinc-400">Sem NPC/inimigos — usa + NPC / + Inimigo ou diz no chat: “adiciona 3 inimigos chamados Guarda spawn aleatório patrulha”.</p>}
              </div>
              <p className="text-[11px] text-zinc-400">Pelo chat: “cria NPC chamado Aldeão em x=4 z=-2 fala: Boa sorte objetivo dar a missão” · “spawn do Guarda aleatório raio 8” · “comportamento do Guarda perseguir” · “objetivo do Guarda é proteger o castelo”.</p>
            </div>); })()}
          {/* skill-3d-inteligente-v188: referências, regras próprias e câmara */}
          <div className="rounded-xl bg-black/25 border border-white/10 p-2.5 space-y-2">
            <p className="text-xs font-black">🧠 Skill 3D inteligente {project.game?.referenceName ? `· ${project.game.referenceName}` : ''}</p>
            <div className="flex flex-wrap gap-1.5">
              {GAME_REFERENCES.map((ref) => (
                <button key={ref.id} type="button" onClick={() => { const a = applyGameReference(project, ref); update(a.project); setNotice(`🧠 Referência aplicada: ${ref.name}. ${a.steps.join('; ')}`); }}
                  className={`min-h-[40px] px-3 rounded-full text-xs font-bold border ${project.game?.referenceId === ref.id ? 'bg-emerald-400 text-emerald-950 border-emerald-300' : 'bg-white/7 border-white/12'}`}>{ref.name}</button>
              ))}
            </div>
            <p className="text-[11px] text-zinc-300">🎥 Câmara segue sempre o jogador: <b>{CAMERA_FOLLOW_LABEL[sanitizeCameraFollowMode(project.game?.cameraFollowMode)]}</b> — pelo chat: “câmara atrás do jogador”, “câmara à frente”, “câmara de lado/topo”. No jogo 📷/Q/RB alterna. Nunca desce debaixo do terreno.</p>
            <div className="flex flex-wrap gap-1.5">
              {CAMERA_FOLLOW_MODES.map((m: CameraFollowMode) => (
                <button key={m} type="button" onClick={() => { update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), cameraFollow: true, cameraFollowMode: m, cameraMode: CAMERA_FOLLOW_LABEL[m], cameraPitch: m === 'top' ? 68 : 24 } }); setNotice(`📷 ${CAMERA_FOLLOW_LABEL[m]} do jogador — testa em Jogar.`); }}
                  className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${sanitizeCameraFollowMode(project.game?.cameraFollowMode) === m ? 'bg-cyan-300 text-cyan-950 border-cyan-200' : 'bg-white/7 border-white/12'}`}>{CAMERA_FOLLOW_LABEL[m]}</button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5" aria-label="Vista, nome e vida, encostar">
              {(['first','third'] as const).map((v)=><button key={v} type="button" aria-pressed={sanitizeGameLogic(project.game?.logic).perspective===v}
                onClick={()=>{const logic=sanitizeGameLogic(project.game?.logic);update({...project,game:{...DEFAULT_GAME3D,...(project.game||{}),logic:{...logic,perspective:v}}});setNotice(v==='first'?'👁️ Primeira pessoa neste jogo':'🎥 Terceira pessoa neste jogo');}}
                className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${sanitizeGameLogic(project.game?.logic).perspective===v?'bg-emerald-400 text-emerald-950 border-emerald-300':'bg-white/7 border-white/12'}`}>{v==='first'?'👁️ 1ª pessoa':'🎥 3ª pessoa'}</button>)}
              <button type="button" aria-pressed={sanitizeGameLogic(project.game?.logic).nameplates!==false}
                onClick={()=>{const logic=sanitizeGameLogic(project.game?.logic);update({...project,game:{...DEFAULT_GAME3D,...(project.game||{}),logic:{...logic,nameplates:logic.nameplates===false}}});}}
                className="min-h-[42px] px-3 rounded-full text-xs font-black border bg-white/7 border-white/12">🏷️ Nome+vida {sanitizeGameLogic(project.game?.logic).nameplates===false?'OFF':'ON'}</button>
              <button type="button" aria-pressed={sanitizeGameLogic(project.game?.logic).coverEnabled!==false}
                onClick={()=>{const logic=sanitizeGameLogic(project.game?.logic);update({...project,game:{...DEFAULT_GAME3D,...(project.game||{}),logic:{...logic,coverEnabled:logic.coverEnabled===false}}});}}
                className="min-h-[42px] px-3 rounded-full text-xs font-black border bg-white/7 border-white/12">🧱 Encostar {sanitizeGameLogic(project.game?.logic).coverEnabled===false?'OFF':'ON'}</button>
              <button type="button" onClick={onPreviewGame} className="min-h-[42px] px-3 rounded-full text-xs font-black bg-sky-400 text-sky-950">↗ Pré-visualizar / nova aba</button>
            </div>
            <p className="text-[11px] text-zinc-400">Imagem → personagem: anexa no chat e diz “cria personagem desta imagem chamado …”. Feedback: “feedback: mapa pequeno, inimigos demais”.</p>
            {!!project.game?.customRules?.length && <p className="text-[11px] text-amber-100">📌 As tuas regras: {project.game.customRules.join(' · ')}</p>}
            <p className="text-[11px] text-zinc-400">Pelo chat: “faz um jogo tipo Minecraft” · cola YouTube + “jogo parecido” · “regra do jogo: …” · “pré-visualizar jogo”.</p>
          </div>
          {/* preview-fullscreen-controlos-v190: perfil pré-definido por género */}
          <div className="rounded-xl bg-black/25 border border-white/10 p-2.5 space-y-2">
            <p className="text-xs font-black">🎮 Controlos pré-definidos por género ({CONTROL_PROFILES.length}) · tela cheia + gamepad</p>
            <div className="flex flex-wrap gap-1.5">
              {CONTROL_PROFILES.map((cp) => (
                <button key={cp.id} type="button" onClick={() => { localStorage.setItem('sm_control_profile_v190', cp.id); update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), controlProfile: cp.id } }); setNotice(`🎮 Controlos: ${cp.name}. Pré-visualizar abre em tela cheia.`); }}
                  className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${(project.game?.controlProfile || 'platform') === cp.id ? 'bg-emerald-400 text-emerald-950 border-emerald-300' : 'bg-white/7 border-white/12'}`}>{cp.icon} {cp.name}</button>
              ))}
            </div>
            <p className="text-[11px] text-zinc-300">{controlsSummary(project.game?.controlProfile)} · D-pad completo com profundidade ▲▼, A saltar, X atacar, Y interagir, LT correr, B agachar, 📷 câmara.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="min-h-[42px] px-3 rounded-lg bg-black/30 border border-white/10 text-xs font-semibold flex items-center gap-2">
              <input type="checkbox" checked={project.game?.cameraFollow ?? true}
                onChange={(e) => update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), cameraFollow: e.target.checked } })}
                className="w-4 h-4 accent-emerald-400" /> Câmara segue o jogador
            </label>
            <p className="text-[11px] text-zinc-400">Pelo chat: “programa o jogo: salto alto, 5 vidas, 50 pontos” · “corrige o jogo” · “pré-visualizar jogo”.</p>
          </div>
        </section>

        {/* Timeline estilo Blender */}
        <section id="studio3d-animacao" aria-label="Timeline 3D" className={`${showMore ? '' : 'hidden '}order-10 rounded-2xl border border-white/10 bg-[#242424] p-3 space-y-2`}>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold flex-1">🎬 Timeline</h3>
            <button type="button" onClick={() => setPlaying((p) => !p)} className="min-h-[42px] px-3 rounded-lg bg-orange-400 text-orange-950 text-xs font-bold flex items-center gap-1">
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />} {playing ? 'Pausar' : 'Reproduzir'}
            </button>
            <button type="button" onClick={() => setFrame(0)} className="min-h-[42px] px-3 rounded-lg bg-white/7 text-xs font-semibold flex items-center gap-1"><RotateCcw className="w-4 h-4" /> Início</button>
            <label className="text-[11px] text-zinc-400">Frames
              <input type="number" min={12} max={480} value={project.durationFrames}
                onChange={(e) => update({ ...project, durationFrames: Math.max(12, Math.min(480, Number(e.target.value) || 96)) })}
                className="ml-1 w-20 min-h-[38px] rounded-lg bg-black/35 border border-white/10 px-2 text-sm" />
            </label>
            <label className="text-[11px] text-zinc-400">FPS
              <input type="number" min={6} max={60} value={project.fps}
                onChange={(e) => update({ ...project, fps: Math.max(6, Math.min(60, Number(e.target.value) || 24)) })}
                className="ml-1 w-16 min-h-[38px] rounded-lg bg-black/35 border border-white/10 px-2 text-sm" />
            </label>
          </div>
          <input aria-label="Frame atual" type="range" min={0} max={Math.max(0, project.durationFrames - 1)} value={frame}
            onChange={(e) => { setPlaying(false); setFrame(Number(e.target.value)); }} className="w-full accent-orange-400" />
          <div className="relative h-5 text-[10px] text-zinc-500">
            <span>Frame {frame + 1}</span>
            {selected?.keyframes.map((k) => (
              <button key={k.frame} type="button" title={`Keyframe ${k.frame + 1}`} onClick={() => { setPlaying(false); setFrame(k.frame); }}
                className="absolute -translate-x-1/2 text-orange-300 text-sm" style={{ left: `${k.frame / Math.max(1, project.durationFrames - 1) * 100}%` }}>◆</button>
            ))}
            <span className="float-right">{project.durationFrames} frames · {(project.durationFrames / project.fps).toFixed(1)}s</span>
          </div>
        </section>

        {/* skins-acessorios-armas-veiculos-fontes-glb-v229 */}
        <section id="studio3d-skins" aria-label="Skins acessórios e veículos" className={`${showMore ? '' : 'hidden '}order-10 rounded-2xl border border-fuchsia-300/25 bg-gradient-to-br from-fuchsia-400/[.08] via-cyan-400/[.05] to-amber-400/[.07] p-3 space-y-3`}>
          <div>
            <h3 className="text-sm font-black">👕 Menu de skins · acessórios · veículos</h3>
            <p className="text-[11px] text-zinc-400">As skins vestem o herói articulado que anda (braços/pernas/pés). GLB fica só NPC/inimigo. Armas têm pega real na mão. Veículos conduzem-se no jogo com Y. Também pelo chat: “veste o herói de ninja”, “mete um helicóptero”.</p>
          </div>
          <div>
            <p className="text-xs font-black mb-1.5">🧍 Personagem personalizado · cara/idade/forma</p>
            <div className="flex flex-wrap gap-1.5">
              {CHARACTER_FORMS.map((f) => { const player = project.objects.find((o) => o.role === 'player' && o.kind === 'character'); const active = sanitizeAppearance(player?.appearance, player?.id).form === f.id; return (
                <button key={f.id} type="button" aria-pressed={active} onClick={() => { const age = sanitizeAppearance(player?.appearance, player?.id).age; update({ ...project, objects: project.objects.map((o) => o.role === 'player' && o.kind === 'character' ? applyAppearanceToObject(o, defaultAppearance(f.id, f.id === 'child' ? 9 : f.id === 'elder' ? 72 : age)) : o) }); setNotice(`${f.icon} Personagem: ${f.name}. Pés no chão, cara própria.`); scrollToSection('studio3d-cena'); }}
                  className={`min-h-[44px] px-3 rounded-full border text-xs font-black ${active ? 'bg-emerald-300 text-emerald-950 border-emerald-100' : 'bg-black/40 border-white/15'}`}>{f.icon} {f.name}</button> ); })}
            </div>
            {(() => { const player = project.objects.find((o) => o.role === 'player' && o.kind === 'character'); const app = sanitizeAppearance(player?.appearance, player?.id); return (
              <label className="mt-2 flex items-center gap-2 text-xs font-bold">Idade {app.age} anos
                <input aria-label="Idade do personagem" type="range" min={3} max={90} value={Math.min(90, app.age)} className="flex-1"
                  onChange={(e) => { const age = Number(e.target.value); update({ ...project, objects: project.objects.map((o) => o.role === 'player' && o.kind === 'character' ? applyAppearanceToObject(o, { ...defaultAppearance(app.form, age), hairStyle: app.hairStyle, hairColor: app.hairColor, shirt: app.shirt, pants: app.pants, shoes: app.shoes, skinTone: app.skinTone }) : o) }); }} />
              </label> ); })()}
            <p className="text-[11px] text-zinc-400 mt-1">Pelo chat: “mulher de 30 anos cabelo loiro comprido roupa vermelha”, “quero um alien”, “personagem peixe”, “anime de cabelo azul espetado”. NPC/inimigos nascem diferentes.</p>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5" role="list" aria-label="Skins do herói">
            {SKINS.map((skin) => {
              const player = project.objects.find((o) => o.role === 'player' && o.kind === 'character');
              const active = (player?.skinId || 'heroi') === skin.id;
              return (
                <button key={skin.id} type="button" aria-pressed={active}
                  onClick={() => { update({ ...project, objects: project.objects.map((o) => o.role === 'player' && o.kind === 'character' ? applySkinToObject(o, skin.id) : o) }); setNotice(`${skin.icon} Skin ${skin.name} vestida no herói.`); scrollToSection('studio3d-cena'); }}
                  className={`min-h-[64px] rounded-xl border p-2 text-left ${active ? 'border-fuchsia-300 bg-fuchsia-400/20' : 'border-white/10 bg-black/30'}`}>
                  <span className="text-lg" aria-hidden>{skin.icon}</span>
                  <span className="block text-xs font-black">{skin.name}</span>
                  <span className="mt-1 flex gap-1" aria-hidden>
                    {[skin.shirt, skin.pants, skin.hair, skin.shoes].map((c) => <span key={c} className="w-3.5 h-3.5 rounded-full border border-white/30" style={{ background: c }} />)}
                  </span>
                  <span className="block text-[10px] text-zinc-400 mt-1">{skin.desc}</span>
                </button>
              );
            })}
          </div>
          <div>
            <p className="text-xs font-black mb-1.5">🛒 Loja · tens 🪙 {shopWallet.coins} moedas do jogo</p>
            <p className="text-[11px] text-zinc-400 mb-1.5">Compra skins, skate/hoverboard e armas cosméticas com moedas ganhas a jogar — sem dinheiro real, sem contas, sem vantagem paga. A escolha fica guardada por género e aplica ao criar/jogar.</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5" role="list" aria-label="Loja de skins e skate">
              {SHOP_ITEMS.map((item) => { const owned = shopWallet.owned.includes(item.id); const equipped = shopWallet.equippedByGenre[item.genre] === item.id; return (
                <button key={item.id} type="button" aria-pressed={equipped}
                  onClick={() => { const r = owned ? { wallet: shopEquip(shopWallet, item.id), ok: true, note: `${item.icon} ${item.name} equipado.` } : shopBuy(shopWallet, item.id);
                    saveShopWallet(r.wallet); setShopWallet(r.wallet);
                    if (r.ok && item.skinId) update({ ...project, objects: project.objects.map((o) => o.role === 'player' && o.kind === 'character' ? applySkinToObject(o, item.skinId!) : o) });
                    setNotice(r.note); }}
                  className={`min-h-[64px] rounded-xl border p-2 text-left ${equipped ? 'border-amber-300 bg-amber-400/20' : 'border-white/10 bg-black/30'}`}>
                  <span className="text-lg" aria-hidden>{item.icon}</span>
                  <span className="block text-xs font-black">{item.name}</span>
                  <span className="block text-[10px] text-zinc-400">{item.desc}</span>
                  <span className="block text-[11px] font-black text-amber-300">{equipped ? 'Equipado ✓' : owned ? 'Equipar' : `🪙 ${item.price}`}</span>
                </button> ); })}
            </div>
          </div>
          <div>
            <p className="text-xs font-black mb-1.5">Acessório do herói</p>
            <div className="flex flex-wrap gap-1.5">
              {ACCESSORIES.map((acc) => {
                const player = project.objects.find((o) => o.role === 'player' && o.kind === 'character');
                const active = (player?.accessory || 'none') === acc.id;
                return (
                  <button key={acc.id} type="button" aria-pressed={active}
                    onClick={() => { update({ ...project, objects: project.objects.map((o) => o.role === 'player' && o.kind === 'character' ? { ...o, accessory: acc.id } : o) }); setNotice(`${acc.icon} Acessório: ${acc.name}.`); }}
                    className={`min-h-[44px] px-3 rounded-full border text-xs font-black ${active ? 'bg-fuchsia-300 text-fuchsia-950 border-fuchsia-100' : 'bg-black/40 border-white/15'}`}>{acc.icon} {acc.name}</button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="text-xs font-black mb-1.5">🐶 Animais vivos + 🚦 semáforos (vagueiam/voam, param no vermelho, som espacial)</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-3">
              {ANIMALS.map((a) => (
                <button key={a.id} type="button"
                  onClick={() => { const player = project.objects.find((o) => o.role === 'player'); const obj = makeAnimalObject(a.id, (player?.x ?? 0) + 2.4, (player?.z ?? 0) - 2.2); update({ ...project, objects: [...project.objects, obj].slice(0, 120) }); setSelectedId(obj.id); setNotice(`${a.icon} ${a.name} no mapa — vagueia${a.flies ? '/voa' : ''}, Y interage.`); scrollToSection('studio3d-cena'); }}
                  className="min-h-[52px] rounded-xl border border-white/10 bg-black/30 p-2 text-left">
                  <span className="text-lg" aria-hidden>{a.icon}</span>
                  <span className="block text-xs font-black">{a.name}</span>
                </button>
              ))}
              <button type="button"
                onClick={() => { const player = project.objects.find((o) => o.role === 'player'); const crossing = makeTrafficCrossing((player?.x ?? 0) + 4, (player?.z ?? 0) - 4); update({ ...project, objects: [...project.objects.filter((o) => o.kind !== 'traffic-light'), ...crossing].slice(0, 120) }); setNotice('🚦 Cruzamento com 4 semáforos sincronizados — NPC/animais param no vermelho.'); scrollToSection('studio3d-cena'); }}
                className="min-h-[52px] rounded-xl border border-amber-300/30 bg-amber-400/10 p-2 text-left">
                <span className="text-lg" aria-hidden>🚦</span>
                <span className="block text-xs font-black">Cruzamento c/ semáforos</span>
              </button>
            </div>
            <p className="text-xs font-black mb-1.5">🚗 Veículos para o cenário (conduzir com Y no jogo)</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {VEHICLES.map((veh) => (
                <button key={veh.id} type="button"
                  onClick={() => { const player = project.objects.find((o) => o.role === 'player'); const obj = makeVehicleObject(veh.id, (player?.x ?? 0) + 2.8, (player?.z ?? 0) + 2.2); update({ ...project, objects: [...project.objects, obj].slice(0, 120) }); setSelectedId(obj.id); setNotice(`${veh.icon} ${veh.name} no cenário — Jogar, aproxima-te e toca Y.`); scrollToSection('studio3d-cena'); }}
                  className="min-h-[58px] rounded-xl border border-white/10 bg-black/30 p-2 text-left">
                  <span className="text-lg" aria-hidden>{veh.icon}</span>
                  <span className="block text-xs font-black">{veh.name}</span>
                  <span className="block text-[10px] text-zinc-400">{veh.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className={`${showMore ? '' : 'hidden '}order-10`}><Assets3DPanel gallery={gallery} activeProjectId={activeProjectId} stockKeys={stockKeys} selected={selected} project={project} onUpdateProject={update}
          onSaveGalleryItem={onSaveGalleryItem} onApplyTexture={applyTexture}
          onAddToScene={(item, asPlayer) => { const added = addGalleryCharacter3D(project, item, asPlayer ? 'bounce' : 'idle', asPlayer ? 'player' : 'prop'); update(added.project); setSelectedId(added.object.id); setNotice(asPlayer ? `🧍 Personagem personalizada “${added.object.name}” é agora o jogador.` : `📦 Asset “${added.object.name}” entrou na cena.`); scrollToSection('studio3d-cena'); }}
          onNotice={setNotice} /></div>

        <div className={`${showMore ? '' : 'hidden '}order-10`}><GameAudioPanel project={project} onNotice={setNotice} /></div>
        <div className={`${showMore ? '' : 'hidden '}order-10`}><GameStudioAiPanel project={project} onUpdate={update} onPreview={onPreviewGame} onNotice={setNotice} onFocusPlayer={closeUpPlayer} /></div>
        <div className={`${showMore ? '' : 'hidden '}order-10`}><SceneDocumentPanel project={project} onUpdate={update} onNotice={setNotice} /></div>
        <div id="studio3d-sprites" className={`${showMore ? '' : 'hidden '}order-10`}><SpriteStudioPanel gallery={gallery} activeProjectId={activeProjectId} stockKeys={stockKeys} scene={project}
          onSaveGalleryItem={onSaveGalleryItem}
          onAddToScene={(item) => { const added = addGalleryCharacter3D(project, item); update(added.project); setSelectedId(added.object.id); }}
          onNotice={setNotice} /></div>


        {/* v245 cheats OPCIONAIS por jogo */}
        <section aria-label="Cheats opcionais deste jogo" className={`${showMore ? '' : 'hidden '}order-10 rounded-2xl border border-amber-300/25 bg-amber-400/[.06] p-3 space-y-2`}>
          <div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-black flex-1">🎮 Cheats deste jogo</h3>
            <button type="button" aria-pressed={sanitizeCheats(project.game?.logic?.cheats).enabled}
              onClick={() => { const cur=sanitizeCheats(project.game?.logic?.cheats); update({ ...project, game:{ ...project.game!, logic:sanitizeGameLogic({ ...project.game?.logic, cheats:{ ...cur, enabled:!cur.enabled, active:cur.enabled?[]:cur.active } }) } }); setNotice(cur.enabled?'🎮 Cheats desligados neste jogo.':'🎮 Cheats ligados só neste jogo — no preview toca 🎮 Cheats ou escreve o código.'); }}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-black ${sanitizeCheats(project.game?.logic?.cheats).enabled?'bg-amber-400 text-amber-950':'bg-white/8'}`}>{sanitizeCheats(project.game?.logic?.cheats).enabled?'Ligados':'Desligados'}</button></div>
          <p className="text-[11px] text-zinc-400">Desligados por omissão — só entram se a pessoa quiser neste jogo. Personaliza os códigos:</p>
          <div className="grid gap-1.5 sm:grid-cols-2">{CHEATS.map(c=>{const cfg=sanitizeCheats(project.game?.logic?.cheats);return <label key={c.id} className="flex items-center gap-2 rounded-xl bg-black/30 border border-white/10 px-2.5 py-1.5 text-xs font-bold">
            <span className="flex-1 min-w-0 truncate">{c.icon} {c.label}</span>
            <input aria-label={`Código cheat ${c.label}`} value={cheatCode(cfg,c.id)} disabled={!cfg.enabled}
              onChange={e=>update({ ...project, game:{ ...project.game!, logic:sanitizeGameLogic({ ...project.game?.logic, cheats:{ ...cfg, codes:{ ...cfg.codes, [c.id]:e.target.value.slice(0,32) } } }) } })}
              className="min-h-[40px] w-32 rounded-lg bg-black/40 border border-white/12 px-2 text-sm disabled:opacity-40" /></label>;})}</div>
        </section>
        {/* biblioteca-jogos-guardados-v189 */}
        <section id="studio3d-biblioteca" aria-label="Projetos de jogos" className="order-5 rounded-2xl border border-amber-300/25 bg-gradient-to-br from-amber-400/[.07] to-transparent p-3 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-black flex-1">🎮 Projetos de jogos</h3>
            <button type="button" onClick={()=>setConfirmCloseCurrent(v=>!v)} className="min-h-[44px] px-3 rounded-xl bg-white/8 text-xs font-black">✕ Fechar jogo atual</button></div>
          {confirmCloseCurrent && <div role="alertdialog" aria-label="Fechar jogo atual" className="rounded-xl border border-red-400/40 bg-red-400/10 p-3 flex flex-wrap items-center gap-2">
            <p className="flex-1 min-w-[200px] text-xs font-bold text-red-100">Fechar “{project.name}” e começar cena limpa? Jogos guardados ficam intactos{projectNeedsSaveWarning(project)?' — há alterações por guardar (guardo backup primeiro)':''}.</p>
            <button type="button" className="min-h-[44px] px-4 rounded-xl bg-red-500 text-white text-sm font-black" onClick={()=>{const warn=backupProjectIfUnsaved(project); if(warn) setSavedGames(loadSavedGames()); const fresh=defaultStudio3DProject(); update(fresh); setWorldCode(buildWorldCode(fresh.world)); setSelectedId(null); setConfirmCloseCurrent(false); setNotice(`✕ Jogo anterior fechado — cena limpa para o próximo.${warn?` ${warn}`:''}`); scrollToSection('studio3d-cena');}}>Fechar de vez</button>
            <button type="button" className="min-h-[44px] px-4 rounded-xl bg-white/10 text-sm font-bold" onClick={()=>setConfirmCloseCurrent(false)}>Cancelar</button>
          </div>}
          <p className="text-[11px] text-zinc-400">Guarda este jogo numa pasta com as referências que gostaste (câmara, regras, estilo). Depois abre pelo chat: “abre o jogo {project.name}” ou toca Abrir. O projeto só é apagado quando abandonares/apagares de propósito.</p>
          {projectNeedsSaveWarning(project) && <div className="rounded-xl bg-amber-400/15 border border-amber-300/40 px-3 py-2 flex flex-wrap items-center gap-2" role="alert">
            <p className="flex-1 min-w-[200px] text-xs font-bold text-amber-100">⚠️ Este jogo tem alterações por guardar — guarda antes de começar outro, senão podes perder o projeto.</p>
            <button type="button" onClick={() => { const r = saveGameToLibrary(savedGames, project, { folder: saveFolder, reference: saveReference }); setSavedGames(r.list); persistSavedGames(r.list); setNotice(`📚 Guardado: “${r.game.name}” em ${r.game.folder}.`); }}
              className="min-h-[44px] px-4 rounded-xl bg-amber-400 text-amber-950 text-sm font-black">Guardar agora</button>
          </div>}
          <div className="flex flex-wrap gap-1.5">
            <input aria-label="Pasta do jogo" value={saveFolder} onChange={(e)=>setSaveFolder(e.target.value.slice(0,36))} placeholder="Pasta (ex.: Favoritos)"
              className="min-h-[44px] flex-1 min-w-[130px] rounded-xl bg-black/35 border border-white/10 px-3 text-sm" />
            <input aria-label="Referência do jogo" value={saveReference} onChange={(e)=>setSaveReference(e.target.value.slice(0,90))} placeholder="Referência: gostei da câmara 45°…"
              className="min-h-[44px] flex-[2] min-w-[180px] rounded-xl bg-black/35 border border-white/10 px-3 text-sm" />
            <button type="button" onClick={() => { const r = saveGameToLibrary(savedGames, project, { folder: saveFolder, reference: saveReference }); setSavedGames(r.list); persistSavedGames(r.list); setNotice(`📚 Jogo “${r.game.name}” ${r.created?'guardado':'atualizado'} na pasta “${r.game.folder}”.`); }}
              className="min-h-[44px] px-4 rounded-xl bg-amber-400 text-amber-950 text-sm font-black">Guardar jogo</button>
          </div>
          {savedGames.length ? (
            <div className="grid gap-1.5 sm:grid-cols-2">
              {savedGames.map((g) => (
                <div key={g.id} className="space-y-1.5">
                <div className="flex items-center gap-2 rounded-xl bg-black/30 border border-white/10 px-2.5 py-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate">🎮 {g.name}{(g.version||1)>1?` · v${g.version}`:''}</p>
                    <p className="text-[11px] text-zinc-400 truncate">📁 {g.folder} · {g.objects} objetos{g.remixOf?` · 🔁 remix de ${g.remixOf}`:''}{g.reference?` · ⭐ ${g.reference}`:''}</p>
                  </div>
                  <button type="button" onClick={() => { const warn = backupProjectIfUnsaved(project); if (warn) setSavedGames(loadSavedGames()); update(g.project); setSelectedId(null); setNotice(warn ? `${warn} Jogo “${g.name}” aberto.` : `📚 Jogo “${g.name}” aberto no Estúdio.`); scrollToSection('studio3d-cena'); }}
                    className="min-h-[42px] px-3 rounded-lg bg-emerald-400 text-emerald-950 text-xs font-black">Abrir</button>
                  <button type="button" aria-label={`Remix do jogo ${g.name} como versão seguinte`} onClick={() => { const r = remixSavedGame(savedGames, g.id); if (r) { setSavedGames(r.list); update(r.game.project); setSelectedId(null); setNotice(`🔁 Remix criado: «${r.game.name}» v${r.game.version} reutiliza mapa/regras/armas/cheats de «${g.name}» — original intacto. Edita esta versão ou pede no chat.`); scrollToSection('studio3d-cena'); } }}
                    className="min-h-[42px] px-2.5 rounded-lg bg-violet-400 text-violet-950 text-xs font-black">🔁 Remix</button>
                  <button type="button" aria-label={`Apagar jogo guardado ${g.name}`} onClick={() => setConfirmDeleteId(confirmDeleteId===g.id?'':g.id)}
                    onPointerDown={(e)=>e.stopPropagation()} className="relative z-20 pointer-events-auto min-h-[44px] min-w-[44px] px-2 rounded-lg font-black bg-red-400/15 text-red-200">✕</button> {/* v270 X abre confirmacao logo abaixo */}
                </div>
                {confirmDeleteId===g.id && <div role="alertdialog" aria-label={`Confirmar apagar ${g.name}`} className="rounded-xl border border-red-400/40 bg-red-400/10 p-2.5 flex flex-wrap items-center gap-2">
                  <p className="flex-1 min-w-[180px] text-xs font-bold text-red-100">Apagar “{g.name}” de vez? Sai dos Projetos de jogos, do menu e do chat. A cena aberta fica.</p>
                  <button type="button" className="min-h-[44px] px-4 rounded-xl bg-red-500 text-white text-sm font-black" onClick={()=>{const next=deleteSavedGame(loadSavedGames(),g.id);setSavedGames(next);setConfirmDeleteId('');setNotice(`🗑 Jogo “${g.name}” apagado dos Projetos de jogos, do menu e do chat.`);}}>Apagar de vez</button>
                  <button type="button" className="min-h-[44px] px-4 rounded-xl bg-white/10 text-sm font-bold" onClick={()=>setConfirmDeleteId('')}>Cancelar</button>
                </div>}
                </div>
              ))}
            </div>
          ) : <p className="text-xs text-zinc-400">Ainda sem jogos guardados — toca Guardar jogo ou diz no chat “guarda o jogo chamado Aventura na pasta Favoritos”.</p>}
        </section>

        {/* Galeria + SLM + export */}
        <div className={`${showMore ? '' : 'hidden '}order-10 grid gap-3 md:grid-cols-2`}>
          <section id="studio3d-personagem" aria-label="Personagens da galeria 3D" className="rounded-2xl border border-white/10 bg-[#242424] p-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold flex-1">🧍 Personagem real da galeria</h3>
              <button type="button" onClick={onOpenGallery} className="min-h-[40px] px-3 rounded-lg bg-white/7 text-xs font-semibold">Abrir galeria</button>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">Toca numa imagem real e ela entra já na cena como personagem 3D animada, com o nome por baixo. Pelo chat: “adiciona @gato ao 3D”. Para recorte limpo, remove o fundo no editor antes.</p>
            {gallery.length ? (
              <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                {gallery.slice(0, 40).map((g) => (
                  <button key={g.id} type="button" title={`Adicionar ${galleryItemLabel(g)} ao 3D`}
                    onClick={() => { const added = addGalleryCharacter3D(project, g); update(added.project); setSelectedId(added.object.id); setNotice(`🧍 Imagem real “${added.object.name}” virou personagem 3D a saltitar — vê na cena (passo 1).`); scrollToSection('studio3d-cena'); }}
                    className="shrink-0 w-[76px] rounded-xl border border-white/10 bg-black/30 p-1 hover:border-orange-300/50">
                    <img src={g.imageUrl} alt={galleryItemLabel(g)} className="w-full h-[64px] object-contain rounded-lg" loading="lazy" />
                    <span className="block text-[10px] truncate mt-1">{galleryItemLabel(g)}</span>
                    <span className="text-[10px] text-orange-300">+ 3D</span>
                  </button>
                ))}
              </div>
            ) : <p className="text-xs text-zinc-400 mt-2">Galeria vazia — gera/importa uma personagem em Imagens.</p>}
          </section>

          <section id="studio3d-exportar" aria-label="SLM e exportar 3D" className="rounded-2xl border border-violet-300/20 bg-violet-400/[.05] p-3 space-y-2.5">
            <h3 className="text-sm font-bold flex items-center gap-2"><KeyRound className="w-4 h-4 text-violet-300" /> SLM local/API {slmConfigured ? '· ✓ configurado' : '· por configurar'}</h3>
            <p className="text-[11px] leading-relaxed text-zinc-400">
              Cola o URL, a chave e o modelo do teu SLM (ex.: SLM4ALL-v1 servido por ti em formato
              OpenAI-compatível) em Definições → ⚡ SLM local/API (secção própria no topo). A chave fica só neste telemóvel e fora
              dos backups. Sem SLM, a triagem local e os cérebros maiores continuam a funcionar —
              nenhum modelo de ~257 MB é descarregado para o telemóvel.
            </p>
            <button type="button" onClick={onOpenSettings} className="min-h-[42px] px-3 rounded-lg bg-violet-400/20 text-violet-100 text-xs font-bold">Abrir Definições · SLM</button>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button type="button" onClick={() => { downloadStudio3D('cena-3d.json', JSON.stringify(project, null, 2), 'application/json'); setNotice('✓ Cena JSON descarregada.'); }}
                className="min-h-[42px] px-3 rounded-lg bg-white/7 text-xs font-bold flex items-center gap-1"><Download className="w-4 h-4" /> JSON</button>
              <button type="button" onClick={() => { downloadStudio3D('cena-3d.obj', buildObj(project)); setNotice('✓ OBJ descarregado (primitivas/personagens; sprites ficam no JSON/HTML).'); }}
                className="min-h-[42px] px-3 rounded-lg bg-white/7 text-xs font-bold flex items-center gap-1"><Download className="w-4 h-4" /> OBJ</button>
              <button type="button" onClick={() => { downloadStudio3D('cena-3d-animada.html', buildStudio3DHtml(project, imageById), 'text/html'); setNotice('✓ HTML 3D animado descarregado — abre no telemóvel.'); }}
                className="min-h-[42px] px-3 rounded-lg bg-orange-400/20 text-orange-100 text-xs font-bold flex items-center gap-1"><Download className="w-4 h-4" /> HTML animado</button>
              <button type="button" onClick={() => { downloadStudio3D('space-memory-godot.txt', buildGodotExport(project).combined); setNotice('✓ Export Godot descarregado: project.godot + main.tscn + player.gd (renderer Mobile/Compatibility).'); }}
                className="min-h-[42px] px-3 rounded-lg bg-emerald-400/20 text-emerald-100 text-xs font-bold flex items-center gap-1"><Download className="w-4 h-4" /> Exportar Godot</button>
              <button type="button" onClick={() => { downloadStudio3D(`${exportSlug(project.name)}.html`, buildPlayableGameHtml(project, imageById), 'text/html'); setNotice('🎮 HTML jogável descarregado — abre e joga offline no telemóvel (D-pad/teclado/gamepad).'); }}
                className="min-h-[42px] px-3 rounded-lg bg-emerald-400 text-emerald-950 text-xs font-black flex items-center gap-1"><Download className="w-4 h-4" /> 🎮 HTML jogável offline</button>
              <button type="button" onClick={async () => { const made = await encodeSharedGameLink({ name: project.name, scene: project, world: project.world, rules: project.game?.logic, missions: project.game?.logic?.missions }, window.location.href); if (!made.ok) { setNotice(`⚠️ ${made.reason}`); return; } try { await navigator.clipboard.writeText(made.url); setNotice('🔗 Link offline copiado — amigos abrem e jogam sozinhos, sem servidor. Juntos online precisa servidor realtime (Colyseus/Render).'); } catch { window.prompt('Copia o link do jogo:', made.url); } }}
                className="min-h-[42px] px-3 rounded-lg bg-fuchsia-400 text-fuchsia-950 text-xs font-black flex items-center gap-1">🔗 Partilhar jogo (link offline)</button>
              <button type="button" onClick={() => { downloadBlob(`${exportSlug(project.name)}-pwa.zip`, buildZipBlob(buildPwaExportFiles(project, imageById))); setNotice('📱 ZIP PWA descarregado — publica a pasta em HTTPS e instala no Android; depois funciona offline.'); }}
                className="min-h-[42px] px-3 rounded-lg bg-sky-400/25 text-sky-100 text-xs font-black flex items-center gap-1"><Download className="w-4 h-4" /> 📱 ZIP PWA offline</button>
              <button type="button" onClick={() => { downloadBlob(`${exportSlug(project.name)}-capacitor-apk.zip`, buildZipBlob(buildCapacitorExportFiles(project, imageById))); setNotice('🤖 ZIP Capacitor descarregado — npm install, npx cap add android, sync e compilar APK no Android Studio/CI (README dentro).'); }}
                className="min-h-[48px] px-3 rounded-lg bg-amber-400/25 text-amber-100 text-xs font-black flex items-center gap-1"><Download className="w-4 h-4" /> 🤖 ZIP Capacitor p/ APK</button>
            </div>
            <details className="rounded-lg bg-black/25 border border-white/8 p-2"><summary className="text-[11px] font-bold cursor-pointer">Ajuda e comandos do chat</summary><pre className="mt-2 text-[10px] leading-relaxed text-zinc-400 whitespace-pre-wrap max-h-36 overflow-y-auto">{STUDIO3D_HELP}</pre></details>
          </section>
        </div>
        <div className="order-30 rounded-2xl border border-white/10 bg-black/30 p-3 text-center space-y-2"> {/* v206 fim alcançável */}
          <p className="text-xs font-black">🏁 Fim do Estúdio 3D</p>
          <p className="text-[11px] text-zinc-400">Chegaste ao fim — scroll completo até cá abaixo. Pelo chat fazes tudo sem descer: “/ideias”, “pré-visualizar jogo”, “valida o jogo com as 3 IAs”.</p>
          <button type="button" onClick={() => rootRef.current?.scrollTo({ top: 0, behavior: 'smooth' })} className="min-h-[44px] px-4 rounded-xl bg-orange-400 text-orange-950 text-xs font-black">⬆ Voltar ao topo / viewport</button>
        </div>
      </div>
    </div>

  );
}
