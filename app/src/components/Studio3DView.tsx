// studio-3d-blender-v184: viewport/outliner/propriedades/timeline estilo
// Blender, leve para o telemóvel. Arrastar orbita; timeline reproduz
// animações e keyframes; personagens vêm da galeria ou do chat.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Copy, Download, Eye, EyeOff, Gamepad2, KeyRound, Lock, Pause, Play, Plus, RotateCcw, Trash2, Unlock, Wrench } from 'lucide-react';
import type { GalleryItem } from '../types/spaceMemory';
import { galleryItemLabel } from '../services/chatGalleryTasks';
import { SpriteStudioPanel } from './SpriteStudioPanel'; // sprites-licenciados-pintar-js3d-v185
import { Assets3DPanel } from './Assets3DPanel'; // assets-texturas-licenciados-v192
import { applyTextureToObject, type TextureSource } from '../services/assets3d'; // assets-texturas-licenciados-v192
import { GAME3D_ROLE_LABEL, game3dChecklist, repairGame3D } from '../services/game3d';
import { applyGameReference, GAME_REFERENCES } from '../services/gameSkill3d'; // skill-3d-inteligente-v188
import { loadSavedGames, persistSavedGames, saveGameToLibrary, type SavedGame } from '../services/savedGames'; // biblioteca-jogos-guardados-v189
import { CONTROL_PROFILES, controlsSummary } from '../services/gameControls'; // preview-fullscreen-controlos-v190
import { MATERIAL_PRESETS, drawTexturedPolygon, materialPreset } from '../services/materials3d'; // texturas-materiais-animacao-realista-v191
import type { StockImageKeys } from '../services/imageWebSearch';
import {
  addGalleryCharacter3D, addKeyframe, ANIMATION_LABEL, buildObj, buildStudio3DHtml,
  downloadStudio3D, KIND_ICON, KIND_LABEL, loadStudio3DProject, makeObject3D,
  DEFAULT_GAME3D, normalizeCamera, projectGrid, projectScene, saveStudio3DProject, STUDIO3D_HELP,
  type Animation3DKind, type Camera3D, type Game3DRole, type Object3D, type Object3DKind, type Studio3DProject,
} from '../services/studio3d';

const KINDS: Object3DKind[] = ['character', 'cube', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'plane'];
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
  const [camera, setCameraState] = useState<Camera3D>(() => normalizeCamera({ yaw: -24, pitch: 18, zoom: 1 }));
  const setCamera = (next: Camera3D | ((c: Camera3D) => Camera3D)) =>
    setCameraState((prev) => normalizeCamera(typeof next === 'function' ? (next as (c: Camera3D) => Camera3D)(normalizeCamera(prev)) : next)); // yaw-null-personagem-real-menus-v186
  const [notice, setNotice] = useState('');
  const [savedGames, setSavedGames] = useState<SavedGame[]>(() => loadSavedGames());
  const [saveFolder, setSaveFolder] = useState('Os meus jogos');
  const [saveReference, setSaveReference] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const pinchRef = useRef<{ d: number; zoom: number } | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const imageCacheRef = useRef(new Map<string, HTMLImageElement>());
  const [imageTick, setImageTick] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollToSection = (id: string) => rootRef.current?.querySelector(`#${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const selected = project.objects.find((o) => o.id === selectedId)
    || project.objects.find((o) => o.kind === 'character' || o.kind === 'sprite')
    || project.objects[0] || null;
  const imageById = useMemo(() => new Map(gallery.map((g) => [g.id, g.imageUrl])), [gallery]);

  const update = (next: Studio3DProject) => { setProject(next); saveStudio3DProject(next); };
  const patch = (id: string, p: Partial<Object3D>) =>
    update({ ...project, objects: project.objects.map((o) => (o.id === id ? { ...o, ...p } : o)) });

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setFrame((f) => (f + 1) % Math.max(1, project.durationFrames)), 1000 / Math.max(1, project.fps));
    return () => window.clearInterval(timer);
  }, [playing, project.durationFrames, project.fps]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const W = canvas.width, H = canvas.height;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#2b2b2b'); grad.addColorStop(0.72, '#1f2937'); grad.addColorStop(1, '#111827');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1;
    for (const line of projectGrid(camera, W, H)) {
      ctx.beginPath(); ctx.moveTo(line[0][0], line[0][1]); ctx.lineTo(line[1][0], line[1][1]); ctx.stroke();
    }
    // yaw-null-personagem-real-menus-v186: cache de imagens reais — não
    // recriar Image a cada frame (flicker/personagem que nunca aparece).
    const imgs = new Map<string, HTMLImageElement>();
    const textureImgs = new Map<string, HTMLImageElement>(); // assets-texturas-licenciados-v192
    const loadImg = (url: string) => {
      let img = imageCacheRef.current.get(url);
      if (!img) {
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
      for (const poly of projectScene(project, frame, camera, W, H)) {
        if (poly.spriteGalleryId) {
          const img = imgs.get(poly.objectId);
          // Sombra de contacto: a imagem real assenta no chão da cena.
          ctx.beginPath();
          ctx.ellipse(poly.cx, poly.cy + 4, Math.max(18, poly.size * 0.34), Math.max(5, poly.size * 0.07), 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.fill();
          if (img?.complete && img.naturalWidth) {
            const ratio = img.naturalWidth / img.naturalHeight;
            const h = poly.size, w = h * Math.min(1.5, Math.max(0.4, ratio));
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
        ctx.strokeStyle = selected?.id === poly.objectId ? '#f59e0b' : 'rgba(0,0,0,.45)';
        ctx.lineWidth = selected?.id === poly.objectId ? 2 : 1;
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '12px system-ui'; ctx.textAlign = 'left';
      ctx.fillText(`Frame ${frame + 1}/${project.durationFrames} · arrasta para orbitar`, 12, 20);
    };
    draw();
    raf = window.setTimeout(draw, 350) as unknown as number;
    return () => window.clearTimeout(raf);
  }, [project, frame, camera, imageById, selected?.id, imageTick]);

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

  return (
    <div className="h-full overflow-y-auto overscroll-contain bg-[#1b1b1b] text-zinc-100" ref={rootRef} data-studio3d="studio-3d-blender-v184 sprites-licenciados-pintar-js3d-v185 yaw-null-personagem-real-menus-v186 jogo-3d-chat-preview-v187 skill-3d-inteligente-v188 biblioteca-jogos-guardados-v189 preview-fullscreen-controlos-v190 texturas-materiais-animacao-realista-v191 assets-texturas-licenciados-v192">
      <div className="max-w-7xl mx-auto p-3 space-y-3 pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-bold flex items-center gap-2"><Box className="w-5 h-5 text-orange-400" /> Estúdio Jogo 3D</h2>
          <span className="text-[11px] px-2 py-1 rounded-full bg-orange-400/15 text-orange-200 border border-orange-300/25">Blender + jogo jogável · chat programa</span>
          <input aria-label="Nome da cena 3D" value={project.name}
            onChange={(e) => update({ ...project, name: e.target.value.slice(0, 44) })}
            className="min-h-[40px] rounded-xl bg-white/5 border border-white/10 px-3 text-sm flex-1 min-w-[140px]" />
          <button type="button" onClick={() => setPlaying((p) => !p)}
            className="min-h-[44px] px-4 rounded-xl bg-orange-400 text-orange-950 font-bold text-sm flex items-center gap-1.5">
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />} {playing ? 'Pausar' : 'Reproduzir'}
          </button>
          <button type="button" onClick={onPreviewGame}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-400 text-emerald-950 font-black text-sm flex items-center gap-1.5">
            <Gamepad2 className="w-4 h-4" /> Pré-visualizar jogo
          </button>
        </div>
        {notice && <p className="text-xs text-orange-100 bg-orange-400/10 border border-orange-300/25 rounded-xl px-3 py-2">{notice}</p>}
        {/* biblioteca-jogos-guardados-v189: barra de workspaces profissional */}
        <div className="flex items-center gap-2 overflow-x-auto rounded-xl border border-white/10 bg-[#242424] px-2 py-1.5" aria-label="Workspaces do estúdio">
          {([['Layout','studio3d-cena'],['Modelação','studio3d-cena'],['Animação','studio3d-animacao'],['Jogo','studio3d-jogo'],['Sprites','studio3d-sprites'],['🧱 Assets','studio3d-assets'],['📚 Biblioteca','studio3d-biblioteca'],['Exportar','studio3d-exportar']] as const).map(([label,id],i) => (
            <button key={label} type="button" onClick={() => scrollToSection(id)}
              className={`shrink-0 min-h-[38px] px-3 rounded-lg text-xs font-bold ${i===0?'bg-orange-400 text-orange-950':'bg-white/6 text-zinc-200'}`}>{label}</button>
          ))}
          <span className="shrink-0 text-[11px] text-zinc-400 ml-auto">{project.objects.length} objetos · {project.objects.filter(o=>o.visible).length} visíveis · frame {frame+1}/{project.durationFrames} · {project.shading}</span>
        </div>

        {/* yaw-null-personagem-real-menus-v186: menu fácil em 3 passos */}
        <nav aria-label="Menu fácil do Estúdio 3D" className="sticky top-0 z-20 -mx-1 px-1 py-1.5 bg-[#1b1b1b]/95 backdrop-blur rounded-2xl">
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {([['studio3d-cena','1 · 🎬 Cena'],['studio3d-personagem','2 · 🧍 Personagem real'],['studio3d-sprites','🎨 Sprites'],['studio3d-assets','🧱 Assets/Texturas'],['studio3d-animacao','3 · ▶ Animação'],['studio3d-jogo','🎮 Regras do jogo'],['studio3d-biblioteca','📚 Biblioteca'],['studio3d-exportar','⬇ Exportar']] as const).map(([id,label]) => (
              <button key={id} type="button" onClick={() => scrollToSection(id)}
                className="shrink-0 min-h-[46px] px-3.5 rounded-xl bg-orange-400/15 border border-orange-300/30 text-orange-100 text-[13px] font-bold">
                {label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-zinc-400 px-1 pt-1">Fácil: <b>1</b> vê a cena · <b>2</b> personagem real/sprite · <b>3</b> regras/animação · <b>Pré-visualizar jogo</b> abre página jogável à parte. Ou pede tudo no chat.</p>
        </nav>

        <div className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Adicionar objeto 3D">
          {KINDS.map((kind) => (
            <button key={kind} type="button" onClick={() => addKind(kind)}
              className="shrink-0 min-h-[44px] px-3 rounded-xl bg-white/6 border border-white/10 text-xs font-semibold hover:border-orange-300/50">
              <Plus className="inline w-3.5 h-3.5" /> {KIND_ICON[kind]} {KIND_LABEL[kind]}
            </button>
          ))}
        </div>

        <div className="grid gap-3 lg:grid-cols-[220px_minmax(0,1fr)_280px]">
          {/* Outliner estilo Blender */}
          <section aria-label="Outliner 3D" className="rounded-2xl border border-white/10 bg-[#242424] p-2.5 order-2 lg:order-1">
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
              <p className="text-[11px] text-zinc-400">Câmara / vista</p>
              <div className="flex flex-wrap gap-1.5">
                {([['Perspetiva', -24, 18], ['Frente', 0, 0], ['Lado', -90, 0], ['Topo', 0, 72]] as const).map(([label, yaw, pitch]) => (
                  <button key={label} type="button" onClick={() => setCamera((c) => ({ ...c, yaw, pitch }))}
                    className="min-h-[38px] px-2.5 rounded-lg bg-white/7 text-[11px] font-semibold">{label}</button>
                ))}
                <button type="button" onClick={() => update({ ...project, shading: project.shading === 'solid' ? 'wireframe' : 'solid' })}
                  className="min-h-[38px] px-2.5 rounded-lg bg-white/7 text-[11px] font-semibold">
                  {project.shading === 'solid' ? 'Wireframe' : 'Sólido'}
                </button>
              </div>
              {slider('Zoom', camera.zoom, 0.55, 1.8, 0.05, (zoom) => setCamera((c) => ({ ...c, zoom })))}
            </div>
          </section>

          {/* Viewport */}
          <section id="studio3d-cena" aria-label="Viewport 3D" className="rounded-2xl border border-white/10 bg-black/50 p-2 order-1 lg:order-2">
            <canvas ref={canvasRef} width={900} height={620} className="w-full h-auto rounded-xl touch-none cursor-grab active:cursor-grabbing"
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
                  const zoom = Math.max(0.55, Math.min(1.8, pinch.zoom * d / Math.max(1, pinch.d)));
                  setCamera((c) => ({ ...c, zoom }));
                } else if (drag) {
                  const yaw = drag.yaw + (e.clientX - drag.x) * 0.35;
                  const pitch = Math.max(-75, Math.min(75, drag.pitch + (e.clientY - drag.y) * 0.3));
                  setCamera((c) => ({ ...c, yaw, pitch }));
                }
              }}
              onPointerUp={(e) => { pointersRef.current.delete(e.pointerId); if (!pointersRef.current.size) { dragRef.current = null; pinchRef.current = null; } }}
              onPointerCancel={(e) => { pointersRef.current.delete(e.pointerId); dragRef.current = null; pinchRef.current = null; }}
              onWheel={(e) => setCamera((c) => ({ ...c, zoom: Math.max(0.55, Math.min(1.8, c.zoom - Math.sign(e.deltaY) * 0.08)) }))}
            />
            <p className="text-[11px] text-zinc-400 text-center mt-1.5">Arrasta para orbitar · pinça para zoom · pelo chat: “cria uma personagem 3D chamada Robo azul a dançar”.</p>
          </section>

          {/* Propriedades */}
          <section aria-label="Propriedades 3D" className="rounded-2xl border border-white/10 bg-[#242424] p-2.5 space-y-2.5 order-3">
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
                    const role = e.target.value as Game3DRole;
                    update({ ...project, objects: project.objects.map((o) => o.id === selected.id
                      ? { ...o, role, collection: role === 'player' ? 'Jogo · Jogador' : role === 'enemy' ? 'Jogo · Inimigos' : role === 'item' ? 'Jogo · Itens' : o.collection }
                      : role === 'player' && o.role === 'player' ? { ...o, role: 'npc' as const } : o) });
                  }}
                  className="mt-1 w-full min-h-[42px] rounded-lg bg-zinc-900 border border-white/10 px-2 text-sm">
                  {(Object.keys(GAME3D_ROLE_LABEL) as Game3DRole[]).map((role) => <option key={role} value={role}>{GAME3D_ROLE_LABEL[role]}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {slider('X', selected.x, -4, 4, 0.1, (x) => patch(selected.id, { x }))}
                {slider('Y', selected.y, -1.2, 3, 0.1, (y) => patch(selected.id, { y }))}
                {slider('Z', selected.z, -4, 4, 0.1, (z) => patch(selected.id, { z }))}
                {slider('Rot X°', selected.rx, -180, 180, 1, (rx) => patch(selected.id, { rx }))}
                {slider('Rot Y°', selected.ry, -180, 180, 1, (ry) => patch(selected.id, { ry }))}
                {slider('Rot Z°', selected.rz, -180, 180, 1, (rz) => patch(selected.id, { rz }))}
                {slider('Escala X', selected.sx, 0.1, 4, 0.05, (sx) => patch(selected.id, { sx }))}
                {slider('Escala Y', selected.sy, 0.1, 4, 0.05, (sy) => patch(selected.id, { sy }))}
                {slider('Escala Z', selected.sz, 0.1, 4, 0.05, (sz) => patch(selected.id, { sz }))}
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
        <section id="studio3d-jogo" aria-label="Regras do jogo 3D" className="rounded-2xl border border-emerald-300/25 bg-gradient-to-br from-emerald-400/[.08] to-orange-400/[.06] p-3 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-black flex-1 flex items-center gap-2"><Gamepad2 className="w-4 h-4 text-emerald-300" /> Jogo jogável</h3>
            <button type="button" onClick={() => { const repaired = repairGame3D(project); update(repaired.project); setNotice(`🔧 Auto-correção: ${repaired.steps.join('; ')}.`); }}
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
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {slider('Gravidade', project.game?.gravity ?? DEFAULT_GAME3D.gravity, 4, 30, 1, (gravity) => update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), gravity } }), false)}
            {slider('Velocidade jogador', project.game?.moveSpeed ?? DEFAULT_GAME3D.moveSpeed, 1, 6, 0.1, (moveSpeed) => update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), moveSpeed } }), false)}
            {slider('Força do salto', project.game?.jumpPower ?? DEFAULT_GAME3D.jumpPower, 2, 10, 0.1, (jumpPower) => update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), jumpPower } }), false)}
            {slider('Velocidade inimigo', project.game?.enemySpeed ?? DEFAULT_GAME3D.enemySpeed, 0, 3, 0.1, (enemySpeed) => update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), enemySpeed } }), false)}
            {slider('Vidas', project.game?.lives ?? DEFAULT_GAME3D.lives, 1, 9, 1, (lives) => update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), lives: Math.round(lives) } }), false)}
            {slider('Pontos para ganhar', project.game?.scoreTarget ?? DEFAULT_GAME3D.scoreTarget, 10, 200, 10, (scoreTarget) => update({ ...project, game: { ...DEFAULT_GAME3D, ...(project.game || {}), scoreTarget: Math.round(scoreTarget) } }), false)}
          </div>
          {/* skill-3d-inteligente-v188: referências, regras próprias e câmara */}
          <div className="rounded-xl bg-black/25 border border-white/10 p-2.5 space-y-2">
            <p className="text-xs font-black">🧠 Skill 3D inteligente {project.game?.referenceName ? `· ${project.game.referenceName}` : ''}</p>
            <div className="flex flex-wrap gap-1.5">
              {GAME_REFERENCES.map((ref) => (
                <button key={ref.id} type="button" onClick={() => { const a = applyGameReference(project, ref); update(a.project); setNotice(`🧠 Referência aplicada: ${ref.name}. ${a.steps.join('; ')}`); }}
                  className={`min-h-[40px] px-3 rounded-full text-xs font-bold border ${project.game?.referenceId === ref.id ? 'bg-emerald-400 text-emerald-950 border-emerald-300' : 'bg-white/7 border-white/12'}`}>{ref.name}</button>
              ))}
            </div>
            <p className="text-[11px] text-zinc-300">🎥 Câmara: <b>{project.game?.cameraMode || 'segue suave/natural'}</b> · {project.game?.cameraYaw ?? -24}° / {project.game?.cameraPitch ?? 18}° — pelo chat: “câmara 45 graus”, “câmara de topo”, “câmara perto”.</p>
            {!!project.game?.customRules?.length && <p className="text-[11px] text-amber-100">📌 As tuas regras: {project.game.customRules.join(' · ')}</p>}
            <p className="text-[11px] text-zinc-400">Pelo chat: “faz um jogo tipo Minecraft” · cola YouTube + “jogo parecido” · “regra do jogo: …” · “pré-visualizar jogo”.</p>
          </div>
          {/* preview-fullscreen-controlos-v190: perfil pré-definido por género */}
          <div className="rounded-xl bg-black/25 border border-white/10 p-2.5 space-y-2">
            <p className="text-xs font-black">🎮 Controlos pré-definidos · tela cheia + gamepad</p>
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
        <section id="studio3d-animacao" aria-label="Timeline 3D" className="rounded-2xl border border-white/10 bg-[#242424] p-3 space-y-2">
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

        <Assets3DPanel gallery={gallery} activeProjectId={activeProjectId} stockKeys={stockKeys} selected={selected}
          onSaveGalleryItem={onSaveGalleryItem} onApplyTexture={applyTexture}
          onAddToScene={(item) => { const added = addGalleryCharacter3D(project, item, 'idle', 'prop'); update(added.project); setSelectedId(added.object.id); setNotice(`📦 Asset “${added.object.name}” entrou na cena.`); scrollToSection('studio3d-cena'); }}
          onNotice={setNotice} />

        <div id="studio3d-sprites"><SpriteStudioPanel gallery={gallery} activeProjectId={activeProjectId} stockKeys={stockKeys} scene={project}
          onSaveGalleryItem={onSaveGalleryItem}
          onAddToScene={(item) => { const added = addGalleryCharacter3D(project, item); update(added.project); setSelectedId(added.object.id); }}
          onNotice={setNotice} /></div>


        {/* biblioteca-jogos-guardados-v189 */}
        <section id="studio3d-biblioteca" aria-label="Biblioteca de jogos guardados" className="rounded-2xl border border-amber-300/25 bg-gradient-to-br from-amber-400/[.07] to-transparent p-3 space-y-2.5">
          <h3 className="text-sm font-black">📚 Biblioteca de jogos guardados</h3>
          <p className="text-[11px] text-zinc-400">Guarda este jogo numa pasta com as referências que gostaste (câmara, regras, estilo). Depois abre pelo chat: “abre o jogo {project.name}” ou toca Abrir.</p>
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
                <div key={g.id} className="flex items-center gap-2 rounded-xl bg-black/30 border border-white/10 px-2.5 py-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate">🎮 {g.name}</p>
                    <p className="text-[11px] text-zinc-400 truncate">📁 {g.folder} · {g.objects} objetos{g.reference?` · ⭐ ${g.reference}`:''}</p>
                  </div>
                  <button type="button" onClick={() => { update(g.project); setSelectedId(null); setNotice(`📚 Jogo “${g.name}” aberto no Estúdio.`); scrollToSection('studio3d-cena'); }}
                    className="min-h-[42px] px-3 rounded-lg bg-emerald-400 text-emerald-950 text-xs font-black">Abrir</button>
                  <button type="button" aria-label={`Apagar jogo guardado ${g.name}`} onClick={() => { const next=savedGames.filter(x=>x.id!==g.id); setSavedGames(next); persistSavedGames(next); setNotice(`🗑 Jogo guardado “${g.name}” apagado da biblioteca (cena atual intacta).`); }}
                    className="min-h-[42px] min-w-[40px] rounded-lg bg-red-400/15 text-red-200"><Trash2 className="w-4 h-4 mx-auto" /></button>
                </div>
              ))}
            </div>
          ) : <p className="text-xs text-zinc-400">Ainda sem jogos guardados — toca Guardar jogo ou diz no chat “guarda o jogo chamado Aventura na pasta Favoritos”.</p>}
        </section>

        {/* Galeria + SLM + export */}
        <div className="grid gap-3 md:grid-cols-2">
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
            </div>
            <details className="rounded-lg bg-black/25 border border-white/8 p-2"><summary className="text-[11px] font-bold cursor-pointer">Ajuda e comandos do chat</summary><pre className="mt-2 text-[10px] leading-relaxed text-zinc-400 whitespace-pre-wrap max-h-36 overflow-y-auto">{STUDIO3D_HELP}</pre></details>
          </section>
        </div>
      </div>
    </div>
  );
}
