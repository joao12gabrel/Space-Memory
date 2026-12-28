import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, BookOpen, Camera, CheckCircle2, Clapperboard, Copy, Download, ExternalLink, Film, HardDrive, ImageOff, ImagePlus, Library, ListVideo, PenLine, Plus, Sparkles, Square, CheckSquare, ThumbsDown, ThumbsUp, Trash2, Type, Upload, Wand2 } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';
import { Mascot } from './Mascot'; // videos-flow-topo-sino-v475 logótipo nosso
import { APP_VERSION } from '../services/appVersion'; // videos-flow-topo-sino-v475 aviso de atualização real
import { HarnessPanel } from './HarnessPanel'; // harness-variantes-licao-v370
import type { GalleryItem } from '../types/spaceMemory';
import {
  VIDEO_CONNECTION, VIDEO_KEEP_OPTIONS, VIDEO_STUDIO_IDEAS, videoStudioStages, VIDEO_LIBRARY_FILTERS, VIDEO_MODES, VIDEO_MODELS, VIDEO_QUEUE_STEPS, VIDEO_STATUS_META, applyRetention, filterVideoClips, validateVideoMode, videoModeOf, videoTrainingSummary,
  clampSeconds, formatBytes, loadVideoClips, loadVideoRequests, loadVideoRetention,
  loadVideoSequence, planRetention, referenceThumbFor, saveVideoClips, saveVideoRequests,
  saveVideoRetention, saveVideoSequence, sequenceTotalSeconds, videoModel, videoRequestNotebook, videoBatchNotebook,
  videoRequestPackage, videoStats, deriveVideoRequestState, reconcileVideoRequests, videoStorageUsage, videoWaitLabel, VIDEO_NOT_GENERATING,
  VIDEO_PROMPT_SUGGESTIONS, VIDEO_PROMPT_HELPER_NOTE, appendPromptSuggestion, improveVideoPromptLocal, aprimorarPromptLocalEn,
  loadVideoDraft, saveVideoDraft, videoGenerateGuide, videoNotebookName, videoStageState, SPACE_MEMORY_VIDEO, VIDEO_LEARNING, videoDistillationDataset, VIDEO_MOBILE_LAYOUT_V382, VIDEO_WEAK_GPU, weakGpuPlan, VIDEO_PRESETS, videoPreset, VIDEO_MOBILE_ADVANTAGE, VIDEO_REAL_GENERATION, VIDEO_ON_DEVICE_ROADMAP, type VideoPresetId,
  type VideoClip, type VideoLibraryFilter, type VideoMode, type VideoModelId, type VideoRequest, type VideoRetention,
  VIDEO_ASPECTS, VIDEO_DURATIONS, VIDEO_FREE_MAX_SECONDS, videoNeedsStrongGpu, normalizeVideoAspect, videoDimensions, type VideoAspect, // formato-todos-modelos-v477
} from '../services/videoStudio';
import { WEBGPU_PROTOTYPE, probeWebGpuCaps, runWebGpuPrototype, type WebGpuCaps } from '../services/videoWebGpuPrototype'; // video-webgpu-prototipo-v380
import { VIDEO_NOTIFICATIONS, estimateVideoMinutes, notifyVideo, requestVideoNotifyPermission, videoNotifyPermission, videoStateLabel, type VideoNotifyPermission } from '../services/videoNotifications'; // video-notificacoes-v384
import { loadCharacters, saveCharacters, expandCharacterMentions, applyCharacterFragment, CHARACTERS_EVENT, CHARACTERS_PHOTOS_EVENT, loadCharacterPhotos, primaryReference, referenceImageUrl, referenceRoleLabel, mentionOrigin, toggleMentionInPrompt, promptHasMention, handleFromName, addNamedPhotoCharacter, importCharacterPhoto } from '../services/charactersV475'; // personagens-opsis-leve-v475 + biblioteca-personagens-fotos-v475 + videos-flow-biblioteca-v475
import { clampAgnesSeconds, generateAgnesVideo } from '../services/agnesVideo'; // formato-todos-modelos-v477 formato unificado // agnes-video-nuvem-v475
import { VIDEO_INBOX_NOTE, VIDEO_INBOX_SETUP, blobToDataUrl, deleteVideoInboxClip, fetchVideoInboxClip, inboxItemToClip, listVideoInbox, planInboxImport, videoInboxConfigured, type VideoInboxConfig } from '../services/videoInbox'; // video-recetor-automatico-v372
import { CincoBlocosPanel } from './CincoBlocosPanel'; // cinco-blocos-v478
import { cincoTool, loadCincoRequests, saveCincoRequests, type CincoToolId } from '../services/cincoBlocosV478'; // cinco-blocos-v478 acabamento por clipe

// videos-limpo-v476: abaixo do Estudio so o essencial visivel
// (Rascunhos/Biblioteca compactos + estado honesto); paineis longos
// fechados em <details> de uma linha, nada apagado funcionalmente.
const btn = 'min-h-[48px] px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2';
const chip = 'min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5';

/** v360 miniatura leve da referência (máx. 160px, JPEG) para a fila não
 *  guardar a imagem inteira nem carregar a memória. Link http fica link. */
function makeReferenceThumb(url?: string): Promise<string | undefined> {
  if (!url) return Promise.resolve(undefined);
  if (!url.startsWith('data:')) return Promise.resolve(url);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, 160 / Math.max(img.naturalWidth, img.naturalHeight, 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const thumb = canvas.toDataURL('image/jpeg', 0.7);
        resolve(thumb.length < 90000 ? thumb : undefined);
      } catch { resolve(undefined); }
    };
    img.onerror = () => resolve(undefined);
    img.src = url;
  });
}

/** v357 aba Vídeos: modelos abertos fora do telemóvel (Kaggle/Colab),
 *  fila de pedidos, clipes validados Fixe/Não fixe e sequência. */
export function VideosView({ gallery, onFeedback, onImprovePrompt, inbox, agnesKey, userLabel }: {
  /** videos-flow-topo-sino-v475 pessoa logada (email) ou convidado, p/ avatar. */
  userLabel?: string;
  gallery: GalleryItem[];
  /** agnes-video-nuvem-v475 chave gratuita Agnes das Definições (cofre). */
  agnesKey?: string;
  onFeedback?: (clip: VideoClip, vote: 'fixe' | 'nao-fixe') => void;
  /** v369 modelo real melhora o prompt; null = sem rota (fallback local honesto). */
  onImprovePrompt?: (prompt: string, mode: VideoMode, imageDataUrl?: string) => Promise<{ text: string; label: string } | null>;
  /** v372 recetor: servidor+token das Definições (token nunca sai daqui). */
  inbox?: VideoInboxConfig;
}) {
  const [draft0] = useState(loadVideoDraft); // v371 formulário persistente
  const [modelId, setModelId] = useState<VideoModelId>(draft0.modelId);
  const [prompt, setPrompt] = useState(draft0.prompt);
  const [characters, setCharacters] = useState(() => loadCharacters()); // personagens-opsis-leve-v475
  const [charPhotosTick, setCharPhotosTick] = useState(0);
  useEffect(() => { const sync = () => setCharacters(loadCharacters()); window.addEventListener(CHARACTERS_EVENT, sync); void loadCharacterPhotos().then(() => setCharPhotosTick((t) => t + 1)); const hp = () => setCharPhotosTick((t) => t + 1); window.addEventListener(CHARACTERS_PHOTOS_EVENT, hp); return () => { window.removeEventListener(CHARACTERS_EVENT, sync); window.removeEventListener(CHARACTERS_PHOTOS_EVENT, hp); }; }, []);
  void charPhotosTick;
  const [negative, setNegative] = useState(draft0.negative);
  const [seconds, setSeconds] = useState(draft0.seconds);
  const [resolution, setResolution] = useState(draft0.resolution);
  const [referenceId, setReferenceId] = useState(draft0.referenceId);
  const [mode, setMode] = useState<VideoMode>(draft0.mode);
  const [ownPhoto, setOwnPhoto] = useState<{ name: string; url: string } | null>(
    draft0.ownPhotoUrl ? { name: draft0.ownPhotoName || 'Foto minha', url: draft0.ownPhotoUrl } : null);
  const [preset, setPreset] = useState<VideoPresetId>(draft0.preset || 'equilibrado'); // v376 presets mobile 1 toque
  const [guideReq, setGuideReq] = useState<VideoRequest | null>(null);
  const [guideWhere, setGuideWhere] = useState<'kaggle' | 'colab'>('kaggle');
  const photoRef = useRef<HTMLInputElement>(null);
  const [requests, setRequests] = useState<VideoRequest[]>(() => reconcileVideoRequests(loadVideoRequests(), loadVideoClips())); // v400 estado antigo reconciliado
  const [clips, setClips] = useState<VideoClip[]>(() => loadVideoClips());
  // videos-flow-topo-sino-v475 sino honesto: badge só com vídeo
  // realmente concluído (clipe novo na Biblioteca) ou versão da app
  // que mudou desde a última vez. Nada inventado.
  const [notifSeen, setNotifSeen] = useState<{ clipAt: number; version: number }>(() => {
    try { const v = JSON.parse(localStorage.getItem('sm_studio_notifs_v475') || 'null');
      if (v && typeof v.clipAt === 'number') return { clipAt: v.clipAt, version: Number(v.version) || APP_VERSION };
    } catch { /* primeira vez */ }
    return { clipAt: Date.now(), version: APP_VERSION };
  });
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifShown, setNotifShown] = useState<{ clips: VideoClip[]; update: boolean }>({ clips: [], update: false });
  const newClips = clips.filter((c) => c.createdAt > notifSeen.clipAt);
  const updateNotif = notifSeen.version < APP_VERSION;
  const notifCount = newClips.length + (updateNotif ? 1 : 0);
  const markNotifsRead = () => {
    const next = { clipAt: Math.max(notifSeen.clipAt, ...clips.map((c) => c.createdAt), 0), version: APP_VERSION };
    setNotifSeen(next);
    try { localStorage.setItem('sm_studio_notifs_v475', JSON.stringify(next)); } catch { /* privado */ }
  };
  const [sequence, setSequence] = useState<string[]>(() => loadVideoSequence());
  const [clipUrl, setClipUrl] = useState('');
  const [msg, setMsg] = useState('');
  const [playingSeq, setPlayingSeq] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [improving, setImproving] = useState(false);
  const [gpuCaps, setGpuCaps] = useState<WebGpuCaps | null>(null); // v380
  const [gpuBusy, setGpuBusy] = useState('');
  const [promptBefore, setPromptBefore] = useState('');
  const [ideaIdx, setIdeaIdx] = useState(0); // v382 ideias navegáveis
  const [notifyPerm, setNotifyPerm] = useState<VideoNotifyPermission>(() => videoNotifyPermission()); // v384
  const [aspect, setAspect] = useState<VideoAspect>(normalizeVideoAspect(draft0.aspect)); // formato-todos-modelos-v477 todos os modelos
  const [agnesBusy, setAgnesBusy] = useState(false);
  const [agnesStatus, setAgnesStatus] = useState('');
  const agnesAbortRef = useRef<AbortController | null>(null);
  // videos-flow-biblioteca-v475: biblioteca estilo Flow no topo —
  // cartões com foto/nome, tocar seleciona e insere o @nome.
  const [flowAdd, setFlowAdd] = useState<{ file: File; preview: string; name: string; kind: 'imagem' | 'video' } | null>(null);
  // videos-flow-video-referencia-v475: importar VÍDEO de referência
  // (copiar estilo/movimento, ex. dança), com nome e pré-visualização.
  type VideoRef = { handle: string; name: string; url: string };
  const [videoRefs, setVideoRefs] = useState<VideoRef[]>(() => { try { const v = JSON.parse(localStorage.getItem('sm_video_refs_v475') || '[]'); return Array.isArray(v) ? v.filter((x) => x && x.handle && x.url) : []; } catch { return []; } });
  const saveVideoRefs = (next: VideoRef[]) => { setVideoRefs(next); try { localStorage.setItem('sm_video_refs_v475', JSON.stringify(next.filter((x) => x.url.length <= 8_000_000).slice(0, 12))); } catch { /* fica nesta sessão */ } };
  const selectedVideoRef = videoRefs.find((r) => promptHasMention(prompt, r.handle));
  // videos-flow-frame-frame-v475 frame inicial/final (biblioteca ou importado)
  const [frameStart, setFrameStart] = useState<{ name: string; url: string; handle?: string } | null>(null);
  const [frameEnd, setFrameEnd] = useState<{ name: string; url: string; handle?: string } | null>(null);
  const frameFileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const onFramePhoto = (which: 'start' | 'end', file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setMsg('⚠️ Escolhe uma imagem para o frame.'); return; }
    const reader = new FileReader();
    reader.onload = () => (which === 'start' ? setFrameStart : setFrameEnd)({ name: file.name, url: String(reader.result || '') });
    reader.readAsDataURL(file);
  };
  const frameFromCharacter = (which: 'start' | 'end', handle: string) => {
    const c = characters.find((x) => x.handle === handle); if (!c) return;
    const pr = primaryReference(c); const u = pr ? referenceImageUrl(pr, gallery) : undefined;
    if (!u) { setMsg(`⚠️ @${handle} ainda não tem foto na Biblioteca — adiciona uma imagem com esse nome primeiro.`); return; }
    (which === 'start' ? setFrameStart : setFrameEnd)({ name: `${c.name} (@${c.handle})`, url: u, handle: c.handle });
  };
  // estender-video-v477 Auto Extend: último frame do clipe vira frame
  // inicial da cena seguinte; gera só a cena nova, ligada ao original.
  const [extendFrom, setExtendFrom] = useState<VideoClip | null>(null);
  const [extendFrame, setExtendFrame] = useState<string>('');
  const [joinBusy, setJoinBusy] = useState('');
  const extractLastFrame = (url: string): Promise<string> => new Promise((resolve, reject) => {
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.src = url;
    const fail = () => reject(new Error('sem acesso ao último frame'));
    v.onerror = fail;
    v.onloadedmetadata = () => { try { v.currentTime = Math.max(0, (v.duration || 1) - 0.05); } catch { fail(); } };
    v.onseeked = () => {
      try {
        const c = document.createElement('canvas');
        c.width = v.videoWidth || 480; c.height = v.videoHeight || 832;
        c.getContext('2d')?.drawImage(v, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.85));
      } catch { fail(); }
    };
    setTimeout(fail, 12000);
  });
  const startExtend = async (clip: VideoClip) => {
    setExtendFrom(clip); setArea('rascunhos');
    setAspect(normalizeVideoAspect(clip.aspect));
    setPrompt('');
    try {
      const frame = await extractLastFrame(clip.url);
      setExtendFrame(frame);
      setOwnPhoto({ name: `Último frame de «${clip.title}»`, url: frame });
      setFrameStart({ name: `Último frame de «${clip.title}»`, url: frame });
      setMode(videoModel(modelId).imageToVideo || modelId === 'agnes' ? 'imagem' : 'texto');
      setMsg(`⏩ Estender «${clip.title}» (cena ${(clip.sceneNumber || 1) + 1}): último frame guardado como frame inicial. Escreve a continuação no prompt ou toca Auto. Gera só a cena nova, sem regenerar a anterior.`);
    } catch {
      setExtendFrame('');
      setMsg(`⏩ Estender «${clip.title}»: não consegui ler o último frame deste clipe (link externo/CORS). A continuação fica ligada ao original e o frame vai nomeado no pacote Kaggle; na Agnes precisa de URL pública/ponte.`);
    }
    document.querySelector('[data-caixa-chat]')?.scrollIntoView({ block: 'center' });
  };
  const autoExtendPrompt = () => {
    if (!extendFrom) return;
    setPrompt(`Continua exatamente o movimento e a cena de «${extendFrom.title}» a partir do último frame, mesma personagem, roupa, lugar e luz, câmara suave, sem corte visível`);
  };
  // Juntar cena anterior + esta num vídeo só (local, tempo real).
  const joinScenes = async (child: VideoClip) => {
    const parent = clips.find((c) => c.id === child.extendsClipId);
    if (!parent || joinBusy) return;
    if (!parent.url.startsWith('data:') || !child.url.startsWith('data:')) {
      setMsg('⚠️ Juntar só com os dois clipes guardados localmente neste telemóvel. Um deles é só link — importa o ficheiro primeiro.'); return;
    }
    setJoinBusy(child.id);
    try {
      const load = (url: string) => new Promise<HTMLVideoElement>((res, rej) => {
        const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.src = url;
        v.onloadedmetadata = () => res(v); v.onerror = () => rej(new Error('clipe ilegível'));
      });
      const a = await load(parent.url); const b = await load(child.url);
      const canvas = document.createElement('canvas');
      canvas.width = a.videoWidth || 480; canvas.height = a.videoHeight || 832;
      const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('sem canvas');
      const stream = canvas.captureStream(24);
      const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' });
      const chunks: Blob[] = []; rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      const done = new Promise<Blob>((res) => { rec.onstop = () => res(new Blob(chunks, { type: 'video/webm' })); });
      const play = (v: HTMLVideoElement) => new Promise<void>((res) => {
        const tick = () => { ctx.drawImage(v, 0, 0, canvas.width, canvas.height); if (!v.ended) requestAnimationFrame(tick); };
        v.onended = () => res(); void v.play(); tick();
      });
      rec.start(); await play(a); await play(b); rec.stop();
      const blob = await done;
      if (blob.size > 6 * 1024 * 1024) { setMsg('⚠️ Vídeo junto ficou grande demais para guardar no telemóvel (>6MB). As cenas separadas continuam na Biblioteca.'); return; }
      const joined: VideoClip = { id: `clip_${Date.now()}`, title: `${parent.title} + cena ${child.sceneNumber || 2} (junto)`,
        modelId: child.modelId, mode: child.mode, prompt: child.prompt, url: await blobToDataUrl(blob),
        seconds: (parent.seconds || 0) + (child.seconds || 0), createdAt: Date.now(), sizeBytes: blob.size,
        aspect: child.aspect, extendsClipId: parent.id, sceneNumber: child.sceneNumber, extendFromTitle: parent.title };
      if (persistClips([joined, ...clips])) setMsg('🎞️ Cenas juntas num vídeo só, guardado na Biblioteca. As cenas separadas ficam também.');
    } catch (e) {
      setMsg(`⚠️ Não consegui juntar: ${e instanceof Error ? e.message : 'erro'}. As cenas separadas continuam guardadas.`);
    } finally { setJoinBusy(''); }
  };
  const [flowBusy, setFlowBusy] = useState(false);
  const flowFileRef = useRef<HTMLInputElement>(null);
  const toggleCharacterCard = (handle: string) => {
    const next = toggleMentionInPrompt(prompt, handle);
    setPrompt(next.prompt);
    setMsg(next.selected ? `✓ @${handle} selecionado para o próximo vídeo — diz no prompt o que vai fazer.` : `@${handle} desselecionado.`);
  };
  const onFlowPhoto = (file?: File) => {
    if (!file) return;
    const kind = file.type.startsWith('video/') ? 'video' : file.type.startsWith('image/') ? 'imagem' : null;
    if (!kind) { setMsg('⚠️ Escolhe uma imagem ou um vídeo para a Biblioteca.'); return; }
    if (kind === 'video' && file.size > 6 * 1024 * 1024) { setMsg('⚠️ Vídeo grande demais para guardar no telemóvel (>6MB) — usa um clipe mais curto/leve.'); return; }
    const reader = new FileReader();
    reader.onload = () => setFlowAdd({ file, preview: String(reader.result || ''), kind, name: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 40) });
    reader.readAsDataURL(file);
  };
  const saveFlowPhoto = async () => {
    if (!flowAdd || flowBusy) return;
    if (!flowAdd.name.trim()) { setMsg('⚠️ Dá um nome à imagem primeiro — é esse nome que vais usar no prompt e no chat.'); return; }
    setFlowBusy(true);
    try {
      if (flowAdd.kind === 'video') {
        const handle = handleFromName(flowAdd.name);
        saveVideoRefs([{ handle, name: flowAdd.name.trim(), url: flowAdd.preview }, ...videoRefs.filter((r) => r.handle !== handle)]);
        if (!promptHasMention(prompt, handle)) setPrompt((cur) => toggleMentionInPrompt(cur, handle).prompt);
        setFlowAdd(null);
        setMsg(`🎬 @${handle} guardado como vídeo de referência e selecionado — pré-visualiza em baixo e diz no prompt o que copiar (estilo/movimento). Fica registado no pedido.`);
        return;
      }
      const { photoId } = await importCharacterPhoto(flowAdd.file);
      const { list, character, created } = addNamedPhotoCharacter(characters, flowAdd.name, photoId, flowAdd.file.name.replace(/\.[^.]+$/, ''));
      setCharacters(saveCharacters(list.map((c) => ({ ...c, updatedAt: Date.now() }))));
      setCharPhotosTick((t) => t + 1);
      if (!promptHasMention(prompt, character.handle)) setPrompt((cur) => toggleMentionInPrompt(cur, character.handle).prompt);
      setFlowAdd(null);
      setMsg(created
        ? `📚 @${character.handle} guardado na Biblioteca e selecionado. Escreve no prompt o que vai fazer — o mesmo nome funciona no chat.`
        : `📚 Foto juntada a @${character.handle} e selecionado para o próximo vídeo.`);
    } catch (e) {
      setMsg(`⚠️ Não guardei a imagem: ${e instanceof Error ? e.message : 'erro'} Nada foi fingido.`);
    } finally { setFlowBusy(false); }
  };
  useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),30000);return ()=>clearInterval(t);},[]);
  const [retention, setRetention] = useState<VideoRetention>(() => loadVideoRetention());
  const [refThumb, setRefThumb] = useState<string | undefined>(undefined);
  const [area, setArea] = useState<'rascunhos' | 'biblioteca'>('rascunhos');
  const [showAllReqs, setShowAllReqs] = useState(false); // videos-limpo-v476 lista curta
  const [showAllClips, setShowAllClips] = useState(false); // videos-limpo-v476 lista curta
  const [libFilter, setLibFilter] = useState<VideoLibraryFilter>('todos');
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, setPending] = useState<{ title: string; message: string; detail?: string; confirmLabel: string; onConfirm: () => void; onCancel?: () => void } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const model = videoModel(modelId);
  const reference = gallery.find((g) => g.id === referenceId);
  const refName = ownPhoto?.name || reference?.name || reference?.visionTitle || undefined;
  const refUrl = ownPhoto?.url || reference?.imageUrl;
  useEffect(() => { let live = true; void makeReferenceThumb(refUrl).then((t) => { if (live) setRefThumb(t); }); return () => { live = false; }; }, [refUrl]);
  useEffect(() => { saveVideoDraft({ modelId, mode, prompt, negative, seconds, resolution, aspect, referenceId, preset,
    ownPhotoName: ownPhoto?.name, ownPhotoUrl: ownPhoto && ownPhoto.url.length <= 400000 ? ownPhoto.url : refThumb }); },
    [modelId, mode, prompt, negative, seconds, resolution, aspect, referenceId, preset, ownPhoto, refThumb]);
  const usage = videoStorageUsage(clips, requests);
  const prunePlan = planRetention(clips, retention.keep);
  const seqClips = useMemo(() => sequence.map((id) => clips.find((c) => c.id === id)).filter(Boolean) as VideoClip[], [sequence, clips]);

  const persistReq = (next: VideoRequest[]) => { setRequests(next); saveVideoRequests(next); };
  const persistClips = (next: VideoClip[]): boolean => { const ok = saveVideoClips(next); if (ok) setClips(next); else setMsg('⚠️ Sem espaço no telemóvel para guardar o clipe — fica na caixa do servidor; apaga clipes antigos e procura outra vez.'); return ok; }; // video-biblioteca-v391
  const persistSeq = (next: string[]) => { setSequence(next); saveVideoSequence(next); };
  const pruneTo = (next: VideoClip[], keep: number) => {
    const kept = applyRetention(next, keep);
    const keptIds = new Set(kept.map((c) => c.id));
    persistClips(kept);
    persistSeq(sequence.filter((id) => keptIds.has(id)));
    return next.length - kept.length;
  };
  const askPrune = (next: VideoClip[], keep: number, onCancelKeep: () => void) => {
    const plan = planRetention(next, keep);
    if (!plan.length) { onCancelKeep(); return; }
    setPending({
      title: `Apagar ${plan.length} clipe(s) antigo(s)?`,
      message: `Para não carregar a memória, ficam os últimos ${keep} clipes não-Fixe. Os Fixe estão protegidos e nunca são apagados automaticamente.`,
      detail: `Vai apagar: ${plan.map((c) => c.title).join(' · ')}`,
      confirmLabel: 'Apagar antigos',
      onConfirm: () => { const n = pruneTo(next, keep); setMsg(`🧹 ${n} clipe(s) antigo(s) apagado(s). Fixe protegidos ficaram.`); },
      onCancel: () => { onCancelKeep(); setMsg('⚠️ Ficou acima do limite — apaga antigos quando quiseres no cartão de espaço.'); },
    });
  };
  const changeRetention = (next: VideoRetention) => {
    setRetention(next); saveVideoRetention(next);
    if (next.auto && planRetention(clips, next.keep).length) askPrune(clips, next.keep, () => persistClips(clips));
  };

  const onOwnPhoto = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setMsg('⚠️ Escolhe uma imagem (foto) para Imagem → Vídeo.'); return; }
    if (file.size > 8 * 1024 * 1024) { setMsg('⚠️ Foto grande demais (>8MB) — escolhe uma mais leve.'); return; }
    const reader = new FileReader();
    reader.onload = () => { setOwnPhoto({ name: file.name, url: String(reader.result || '') }); setReferenceId(''); setMode('imagem'); setMsg('🖼️ Foto tua escolhida. No Kaggle/Colab carrega a mesma foto como referencia.jpg.'); };
    reader.readAsDataURL(file);
  };
  // videos-flow-aprimorar-prompt-v475: escreve em PT, toca aprimorar,
  // prompt melhorado em ingles mantendo os @nomes selecionados.
  const improvePrompt = async () => {
    if (!prompt.trim()) { setMsg('Escreve primeiro, em português, o que queres ver — depois toca ✨ Aprimorar prompt.'); return; }
    const before = prompt.trim();
    const mentions = before.match(/@[a-zA-Z][a-zA-Z0-9_-]*(?::[a-zA-Z][a-zA-Z0-9_-]*)?/g) || [];
    setPromptBefore(prompt); setImproving(true);
    try {
      const ai = onImprovePrompt ? await onImprovePrompt(
        `Rewrite this video prompt in English, richer and ready for a video model (subject, action, camera, light, quality). Keep these mentions exactly as written: ${mentions.join(' ') || '(none)'}. Reply only with the improved prompt. Prompt: ${before}`,
        mode, mode === 'imagem' && refUrl?.startsWith('data:') ? refUrl : undefined).catch(() => null) : null;
      if (ai?.text?.trim()) {
        let text = ai.text.trim();
        for (const m of mentions) if (!text.includes(m)) text = `${m} ${text}`;
        setPrompt(text);
        setMsg(`✨ Prompt aprimorado em inglês por ${ai.label}, @nomes mantidos. Antes: «${before}» — revê e gera. Isto não gerou vídeo.`);
      } else {
        const local = aprimorarPromptLocalEn(before, mode);
        setPrompt(local.text);
        setMsg(`✨ Prompt aprimorado em inglês com regras locais (sem modelo disponível agora — não é IA): juntei ${local.added.join(', ')}. Antes: «${before}». Isto não gerou vídeo.`);
      }
    } finally { setImproving(false); }
  };
  const addRequest = async () => {
    if (!prompt.trim()) { setMsg('Escreve primeiro o que queres ver no vídeo.'); return; }
    const modeError = validateVideoMode(mode, modelId, mode === 'frames' ? !!frameStart : !!refUrl, !!frameEnd); // videos-flow-frame-frame-v475
    if (modeError) { setMsg(`⚠️ ${modeError}`); return; }
    // personagens-opsis-leve-v475: @mia/@bigodes expandem p/ traços EN;
    // foto de referência da personagem entra se nenhuma foi escolhida.
    const charExp = expandCharacterMentions(prompt.trim(), characters);
    const finalPrompt = charExp.mentions.length
      ? applyCharacterFragment(charExp.sceneText, charExp) : prompt.trim();
    await loadCharacterPhotos(); // biblioteca-personagens-fotos-v475 fotos importadas
    const charPrimary = charExp.mentions.map((m) => m.references[0]).find(Boolean);
    const charRefUrl = charPrimary ? referenceImageUrl(charPrimary, gallery) : undefined;
    const charRef = charPrimary?.galleryId ? gallery.find((g) => g.id === charPrimary.galleryId) : undefined;
    const charThumb = mode !== 'imagem' && charRefUrl ? await makeReferenceThumb(charRefUrl) : undefined;
    const charOrigin = charExp.mentions.map(mentionOrigin);
    const req: VideoRequest = {
      id: `vid_${Date.now()}`, modelId, mode, prompt: finalPrompt, negative: negative.trim() || undefined,
      seconds: clampSeconds(modelId, seconds), resolution, aspect, preset, // formato-todos-modelos-v477
      referenceName: mode === 'imagem' ? refName : charPrimary ? `Personagem @${charExp.mentions[0].character.handle} · ${referenceRoleLabel(charPrimary.role)}` : undefined,
      referenceId: mode === 'imagem' ? reference?.id : charRef?.id,
      referenceThumb: mode === 'imagem' ? refThumb : charThumb,
      characterRefs: charOrigin.length ? charOrigin : undefined, // biblioteca-personagens-fotos-v475
      referenceVideo: selectedVideoRef ? { name: selectedVideoRef.name, handle: selectedVideoRef.handle } : undefined, // videos-flow-video-referencia-v475
      frameStart: mode === 'frames' && frameStart ? { name: frameStart.name, handle: frameStart.handle, thumb: await makeReferenceThumb(frameStart.url) } : undefined, // videos-flow-frame-frame-v475
      frameEnd: mode === 'frames' && frameEnd ? { name: frameEnd.name, handle: frameEnd.handle, thumb: await makeReferenceThumb(frameEnd.url) } : undefined,
      status: 'fila', createdAt: Date.now(), statusAt: Date.now(), extendsClipId: extendFrom?.id, sceneNumber: extendFrom ? (extendFrom.sceneNumber || 1) + 1 : undefined, extendFromTitle: extendFrom?.title, // estender-video-v477
      note: videoNeedsStrongGpu(modelId, seconds) ? `Precisa GPU forte: ${seconds}s acima do limite grátis (${VIDEO_FREE_MAX_SECONDS[modelId]}s) — pedido preparado para a GPU alugada.` : undefined,
    };
    persistReq([req, ...requests]);
    setPrompt(''); setNegative(''); setPromptBefore(''); // v371 limpa o composer
    setGuideReq(req); setGuideWhere('kaggle'); void notifyVideo('⏳ Vídeo na fila', `${req.prompt.slice(0,80)} — ${estimateVideoMinutes(req.modelId, req.seconds, req.resolution).label}. Toca Gerar no Kaggle/Colab.`, req.id); setMsg(`🎬 Cena real a caminho: escolhe Kaggle ou Colab na folha — a GPU gera, o recetor devolve à Biblioteca. Ainda não está a gerar até correres o notebook.${charExp.notes.length ? ` ${charExp.notes.join(' ')}` : ''}`); // personagens-opsis-leve-v475
  };
  // agnes-video-nuvem-v475 texto→vídeo na nuvem; sem chave não finge.
  const generateAgnes = async () => {
    if (!prompt.trim()) { setMsg('Escreve primeiro o que queres ver no vídeo.'); return; }
    if (!agnesKey?.trim()) { setAgnesStatus('Sem chave Agnes AI — cola a tua chave gratuita em Definições (☰) → Chaves API. Nada foi gerado.'); setMsg('⚠️ Sem chave Agnes AI — cola a tua chave gratuita em Definições (☰) → Chaves API. Nada foi gerado.'); return; }
    if (mode === 'frames' && (!frameStart || !frameEnd)) { setMsg('⚠️ Frame → Frame precisa da imagem inicial e da imagem final. Nada foi gerado.'); return; }
    const agnesFirst = ((mode === 'frames' && frameStart) || extendFrom) && frameStart && /^https:\/\//.test(frameStart.url) ? frameStart.url : undefined; // estender-video-v477
    const agnesLast = mode === 'frames' && frameEnd && /^https:\/\//.test(frameEnd.url) ? frameEnd.url : undefined;
    if ((mode === 'frames' || extendFrom) && !agnesFirst && !agnesLast) {
      const label = extendFrom ? 'Estender na Agnes precisa do último frame com URL pública (ponte, fase seguinte) — o frame do telemóvel ainda não vai. Guarda o pedido para o Kaggle, que usa o frame no pacote. Nada foi gerado.' : 'Frame inicial/final do telemóvel ainda não vai para a Agnes: ela precisa de URL pública da imagem e a ponte é a fase seguinte. Guarda o pedido para o Kaggle ou gera em Texto→Vídeo. Nada foi gerado.';
      setAgnesStatus(label); setMsg(`⚠️ ${label}`); return;
    }
    const charExp = expandCharacterMentions(prompt.trim(), characters);
    const finalPrompt = charExp.mentions.length ? applyCharacterFragment(charExp.sceneText, charExp) : prompt.trim();
    const secs = clampAgnesSeconds(seconds);
    const ctrl = new AbortController(); agnesAbortRef.current = ctrl;
    setAgnesBusy(true); setAgnesStatus('A pedir à Agnes (nuvem)…');
    try {
      const { url } = await generateAgnesVideo(
        { apiKey: agnesKey, prompt: finalPrompt, seconds: secs, aspect, signal: ctrl.signal, firstFrameUrl: agnesFirst, lastFrameUrl: agnesLast,
          onProgress: (pr) => setAgnesStatus(pr.label) });
      setAgnesStatus('Vídeo pronto — a guardar na Biblioteca…');
      let clipUrl = url; let sizeBytes = 0;
      try {
        const blob = await (await fetch(url)).blob();
        if (blob.size <= 6 * 1024 * 1024) { clipUrl = await blobToDataUrl(blob); sizeBytes = blob.size; }
      } catch { /* fica o link da Agnes na Biblioteca */ }
      const clip: VideoClip = {
        id: `clip_${Date.now()}`, title: prompt.trim().slice(0, 60) || 'Vídeo Agnes',
        modelId: 'agnes', mode, prompt: finalPrompt, url: clipUrl,
        frameStart: mode === 'frames' && frameStart ? { name: frameStart.name, handle: frameStart.handle } : undefined, // videos-flow-frame-frame-v475
        frameEnd: mode === 'frames' && frameEnd ? { name: frameEnd.name, handle: frameEnd.handle } : undefined,
        seconds: secs, createdAt: Date.now(), sizeBytes, aspect, extendsClipId: extendFrom?.id, sceneNumber: extendFrom ? (extendFrom.sceneNumber || 1) + 1 : undefined, extendFromTitle: extendFrom?.title, // estender-video-v477
        characterRefs: charExp.mentions.length ? charExp.mentions.map(mentionOrigin) : undefined,
        referenceVideo: selectedVideoRef ? { name: selectedVideoRef.name, handle: selectedVideoRef.handle } : undefined, // videos-flow-video-referencia-v475
      };
      const next = [clip, ...clips];
      if (persistClips(retention.auto ? applyRetention(next, retention.keep) : next)) {
        setArea('biblioteca');
        setAgnesStatus('✅ Vídeo Agnes guardado na Biblioteca. Valida Fixe/Não fixe.');
        setMsg(`✅ Vídeo Agnes pronto na Biblioteca (origem: Agnes, nuvem grátis).${charExp.notes.length ? ` ${charExp.notes.join(' ')}` : ''}`);
        void notifyVideo('✅ Vídeo Agnes pronto', `${clip.title.slice(0, 80)} — valida Fixe/Não fixe na Biblioteca.`, clip.id);
      } else setAgnesStatus('⚠️ Vídeo gerado mas não coube no telemóvel — apaga clipes antigos e gera outra vez.');
    } catch (e) {
      const label = e instanceof Error ? e.message : 'A Agnes falhou — nada foi guardado.';
      setAgnesStatus(label); setMsg(`⚠️ ${label}`);
    } finally { setAgnesBusy(false); agnesAbortRef.current = null; }
  };
  const downloadPackage = (req: VideoRequest) => {
    const blob = new Blob([videoRequestPackage(req)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `pedido-video-${req.id}.json`; a.click();
    URL.revokeObjectURL(a.href);
    persistReq(requests.map((r) => r.id === req.id ? { ...r, status: 'enviado' as const, statusAt: Date.now() } : r));
  };
  const downloadNotebook = (req: VideoRequest) => {
    const blob = new Blob([videoRequestNotebook(req, inbox?.serverUrl || '')], { type: 'application/x-ipynb+json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = videoNotebookName(req); a.click();
    URL.revokeObjectURL(a.href);
    persistReq(requests.map((r) => r.id === req.id ? { ...r, status: 'enviado' as const, statusAt: Date.now() } : r));
    setMsg('📓 Notebook pronto: abre no Kaggle/Colab com o teu login, liga a GPU grátis, corre as células e traz o clipe.mp4 de volta.');
  };
  // v389 lote: todos os pedidos por gerar numa sessão, token uma vez
  const downloadBatch = () => {
    const pend = requests.filter((r) => r.status === 'fila' || r.status === 'enviado');
    if (!pend.length) return;
    const blob = new Blob([videoBatchNotebook(pend, inbox?.serverUrl || '')], { type: 'application/x-ipynb+json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `videos-lote-${pend.length}-pedidos.ipynb`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    persistReq(requests.map((r) => pend.some((x) => x.id === r.id) ? { ...r, status: 'enviado' as const, statusAt: Date.now() } : r));
    setMsg(`📓 Lote de ${pend.length} vídeo(s) descarregado: importa no Kaggle/Colab, GPU on, Run All. O token é um só — colas uma vez no início e serve para todos (ou guarda nos Kaggle Secrets RENDER_TOKEN e nunca mais colas).`);
  };
  // v371: Gerar abre folha de passos com escolha Kaggle/Colab (não abre
  // site genérico sem instruções).
  const generateNow = (req: VideoRequest) => { setGuideReq(req); setGuideWhere('kaggle'); };
  const startGenerate = (req: VideoRequest, where: 'kaggle' | 'colab') => {
    downloadNotebook(req);
    window.open(where === 'kaggle' ? VIDEO_CONNECTION.kaggle : VIDEO_CONNECTION.colab, '_blank', 'noreferrer');
    void notifyVideo('🎬 Gerando no ' + (where==='kaggle'?'Kaggle':'Colab'), `${req.prompt.slice(0,80)} — ${estimateVideoMinutes(req.modelId, req.seconds, req.resolution).label}. Avisamos quando chegar à Biblioteca.`, req.id); setMsg(`▶ Notebook ${videoNotebookName(req)} descarregado. Segue os passos da folha: upload, GPU, Run All, descarregar clipe.mp4, importar na Biblioteca e parar a sessão.`);
  };
  const stats = videoStats(requests, clips);
  const pendingReqs = requests.filter((r) => r.status === 'fila' || r.status === 'enviado');
  // v372 recetor automático: procura na caixa, importa e apaga de lá.
  const inboxReady = !!inbox && videoInboxConfigured(inbox);
  const [inboxBusy, setInboxBusy] = useState(false);
  const [inboxMsg, setInboxMsg] = useState('');
  const inboxBusyRef = useRef(false);
  const checkInbox = async (manual = false) => {
    if (!inbox || !videoInboxConfigured(inbox) || inboxBusyRef.current) return;
    inboxBusyRef.current = true; setInboxBusy(true);
    try {
      const items = await listVideoInbox(inbox);
      const plan = planInboxImport(items, loadVideoClips());
      let nextClips = loadVideoClips(); let nextReqs = loadVideoRequests(); let imported = 0;
      for (const item of plan.importar) {
        const blob = await fetchVideoInboxClip(inbox, item.id);
        const clip = inboxItemToClip(item, await blobToDataUrl(blob), nextReqs);
        nextClips = [clip, ...nextClips.filter((c) => c.inboxId !== item.id)];
        if (item.request_id) nextReqs = nextReqs.map((r) => r.id === item.request_id ? { ...r, status: 'pronto' as const, statusAt: Date.now() } : r);
        imported += 1;
      }
      if (imported) {
        const kept = retention.auto ? applyRetention(nextClips, retention.keep) : nextClips;
        if (!persistClips(kept)) { setInboxMsg('⚠️ Clipe chegou mas não coube no telemóvel — NÃO apaguei da caixa. Apaga clipes antigos e toca Procurar vídeos novos.'); return; }
        persistReq(nextReqs); setArea('biblioteca');
        for (const item of plan.importar) await deleteVideoInboxClip(inbox, item.id).catch(() => {});
        void notifyVideo('✅ Vídeo pronto na Biblioteca', `${imported} clipe(s) chegou(aram) — abre Vídeos → Biblioteca e valida Fixe/Não fixe.`, 'biblioteca'); setInboxMsg(`📥 ${imported} clipe(s) chegou(aram) sozinho(s) à Biblioteca. Valida Fixe/Não fixe.`);
        setMsg(`📥 ${imported} vídeo(s) novo(s) na Biblioteca — chegou pela caixa do servidor.`);
      } else if (plan.grandes.length) {
        setInboxMsg(`⚠️ ${plan.grandes.length} clipe(s) na caixa grande(s) demais para guardar no telemóvel (>6MB) — fica(m) na caixa até 7 dias; descarrega do Kaggle e importa por link.`);
      } else if (manual) {
        setInboxMsg('Caixa vazia por agora — quando o notebook enviar, o clipe aparece aqui sozinho.');
      }
      for (const item of plan.jaTem) await deleteVideoInboxClip(inbox, item.id).catch(() => {});
    } catch (e) {
      if (manual) setInboxMsg(`⚠️ Não consegui falar com a caixa: ${e instanceof Error ? e.message : 'erro'} Se o servidor grátis estiver a dormir, espera ~1 min e tenta outra vez.`);
    } finally { inboxBusyRef.current = false; setInboxBusy(false); }
  };
  useEffect(() => {
    if (!inboxReady) return;
    void checkInbox(false);
    const t = setInterval(() => void checkInbox(false), 20000); const vis=()=>{if(!document.hidden) void checkInbox(false);}; document.addEventListener('visibilitychange',vis); window.addEventListener('focus',vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange',vis); window.removeEventListener('focus',vis); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inboxReady, inbox?.serverUrl]);
  const addClip = (url: string, title: string, sizeBytes = 0) => {
    const clip: VideoClip = {
      id: `clip_${Date.now()}`, title: title || prompt.trim().slice(0, 60) || 'Clipe de vídeo',
      modelId, mode, prompt: prompt.trim(), url, seconds: clampSeconds(modelId, seconds), createdAt: Date.now(),
      referenceId: mode === 'imagem' ? reference?.id : undefined, referenceName: mode === 'imagem' ? refName : undefined,
      referenceThumb: mode === 'imagem' ? refThumb : undefined, sizeBytes, preset,
    };
    const next = [clip, ...clips]; setArea('biblioteca'); void notifyVideo('✅ Vídeo importado na Biblioteca', `${clip.title.slice(0,80)} — valida Fixe/Não fixe.`, clip.id);
    if (retention.auto && planRetention(next, retention.keep).length) {
      askPrune(next, retention.keep, () => persistClips(next));
    } else {
      persistClips(next);
      setMsg(planRetention(next, retention.keep).length
        ? `🎞️ Clipe guardado, mas já passaste o limite de ${retention.keep} — apaga antigos no cartão de espaço.`
        : '🎞️ Clipe guardado. Valida com Fixe/Não fixe para a app aprender.');
    }
  };
  // v380 protótipo WebGPU real: gate capacidade + confirmação download.
  const testPhoneGpu = async () => { setGpuBusy('A testar WebGPU, RAM e espaço deste telemóvel…'); try { const c = await probeWebGpuCaps(); setGpuCaps(c); setMsg(`🧪 ${c.resumo}`); } finally { setGpuBusy(''); } };
  const runPhonePrototype = () => {
    if (mode === 'imagem') { setMsg(`⚠️ ${WEBGPU_PROTOTYPE.imagem}`); return; }
    if (!prompt.trim()) { setMsg('Escreve a cena primeiro (ex.: gato a andar na rua).'); return; }
    if (!gpuCaps || gpuCaps.veredito === 'sem-webgpu' || gpuCaps.veredito === 'sem-espaco') { setMsg('⚠️ Testa primeiro este telemóvel — sem WebGPU/espaço o protótipo não descarrega nada.'); return; }
    setPending({ title: 'Descarregar modelo ~6,7GB?', message: WEBGPU_PROTOTYPE.aviso, detail: `${WEBGPU_PROTOTYPE.modelo} · ${WEBGPU_PROTOTYPE.plano.frames} frames ${WEBGPU_PROTOTYPE.plano.width}×${WEBGPU_PROTOTYPE.plano.height} · só texto→vídeo`, confirmLabel: 'Sim, tentar no processador',
      onConfirm: () => { void (async () => { try { const blob = await runWebGpuPrototype(prompt, setGpuBusy); if (blob.size > 6*1024*1024) { setMsg('⚠️ Clipe local >6MB, grande demais p/ Biblioteca — não guardado.'); return; } addClip(await blobToDataUrl(blob), 'WebGPU no telemóvel', blob.size); setMsg('🎉 Clipe gerado no processador e guardado na Biblioteca. Valida Fixe/Não fixe.'); } catch (e) { setMsg(`⚠️ Protótipo não gerou: ${e instanceof Error ? e.message : 'erro desconhecido'} Ponte GPU continua disponível.`); } finally { setGpuBusy(''); } })(); } });
  };
  const onFile = (file?: File) => {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) { setMsg('⚠️ Ficheiro grande demais para guardar no telemóvel (>6MB) — usa um link do clipe.'); return; }
    const reader = new FileReader();
    reader.onload = () => addClip(String(reader.result || ''), file.name.replace(/\.[^.]+$/, ''), file.size);
    reader.readAsDataURL(file);
  };
  // cinco-blocos-v478 acabamento por clipe: pedido Kaggle honesto,
  // resultado volta como clipe novo ligado ao original.
  const finishClip = (clip: VideoClip, tool: CincoToolId) => {
    const req = { id: `cinco_${Date.now()}`, tool, status: 'fila' as const, createdAt: Date.now(),
      title: `${cincoTool(tool).nome}: ${clip.title}`, clipId: clip.id, clipTitle: clip.title };
    saveCincoRequests([req, ...loadCincoRequests()]);
    window.dispatchEvent(new Event('sm-cinco-pedidos-v478'));
    setMsg(`${cincoTool(tool).bloco} «${clip.title}» guardado na fila das ferramentas — ainda não gerou. Corre o notebook no Kaggle grátis (${cincoTool(tool).tempoEstimado}) e o resultado volta como clipe novo ligado ao original.`);
    document.querySelector('[data-cinco-blocos]')?.scrollIntoView({ block: 'center' });
  };
  const vote = (clip: VideoClip, v: 'fixe' | 'nao-fixe') => {
    persistClips(clips.map((c) => c.id === clip.id ? { ...c, feedback: v } : c));
    onFeedback?.(clip, v);
    setMsg(v === 'fixe' ? '👍 Fixe guardado — este estilo/prompt fica como exemplo bom.' : '👎 Não fixe guardado — a app aprende a evitar isto.');
  };
  const downloadLessons = () => {
    const data = videoDistillationDataset(clips);
    if (!data) { setMsg('Ainda sem lições: valida clipes com Fixe/Não fixe na Biblioteca.'); return; }
    const blob = new Blob([data + '\n'], { type: 'application/x-ndjson' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'space-memory-video-licoes-destilacao.jsonl'; a.click();
    URL.revokeObjectURL(a.href);
    setMsg('🧠 Lições descarregadas para o dataset de destilação. Ainda não é treino feito.');
  };
  const shownClips = filterVideoClips(clips, libFilter);
  const training = videoTrainingSummary(clips);
  const toggleSel = (id: string) => setSelected((cur) => cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
  const bulkVote = (v: 'fixe' | 'nao-fixe') => {
    const sel = clips.filter((c) => selected.includes(c.id));
    persistClips(clips.map((c) => selected.includes(c.id) ? { ...c, feedback: v } : c));
    sel.forEach((c) => onFeedback?.(c, v));
    setMsg(v === 'fixe' ? `👍 ${sel.length} clipe(s) Fixe na biblioteca — exemplos bons para treinar.` : `👎 ${sel.length} clipe(s) Não fixe — a app aprende a evitar.`);
    setSelected([]);
  };
  const bulkDelete = () => {
    const sel = clips.filter((c) => selected.includes(c.id));
    const del = () => { persistClips(clips.filter((c) => !selected.includes(c.id))); persistSeq(sequence.filter((id) => !selected.includes(id))); setSelected([]); setMsg(`🧹 ${sel.length} clipe(s) apagado(s) da biblioteca.`); };
    if (sel.some((c) => c.feedback === 'fixe')) setPending({ title: 'Apagar selecionados?', message: `Inclui clipe(s) Fixe protegidos. Apagar ${sel.length} clipe(s) mesmo assim?`, confirmLabel: 'Apagar selecionados', onConfirm: del });
    else del();
  };
  const moveSeq = (i: number, dir: -1 | 1) => {
    const next = [...sequence]; const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]]; persistSeq(next);
  };

  return (
    <div className="sm-videos h-full overflow-y-auto px-3 py-2 pb-24 bg-[#070a12]">
      <div className="max-w-[880px] mx-auto flex flex-col gap-3">
        <details data-videos-limpo="videos-limpo-v476" className="sm-videos-fold order-[40] rounded-2xl border border-white/10 bg-white/[0.03] px-3">
          <summary className="min-h-[52px] flex items-center gap-2 text-sm font-black cursor-pointer list-none">ℹ️ Como funciona — Space Memory Video</summary>
          <div className="pb-3">
        <header className="sm-videos-intro rounded-3xl border border-emerald-400/25 bg-emerald-500/10 p-4">
          <h2 className="text-xl font-black flex items-center gap-2"><Clapperboard className="w-6 h-6 text-violet-300" /> {SPACE_MEMORY_VIDEO.titulo.replace('🎬 ','')}</h2>
          <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
            {SPACE_MEMORY_VIDEO.promessa} A geração corre <b>fora do telemóvel</b> (Kaggle/Colab) — sem geração falsa. {SPACE_MEMORY_VIDEO.honesto} Módulo próprio: <b>space-memory-video/</b> (datasets 602 vídeo + 240 imagem).
          </p>
          <ol className="sm-videos-pipeline grid grid-cols-5 gap-1 mt-3" aria-label="Como o nosso gerador funciona">
            {SPACE_MEMORY_VIDEO.pipeline.map((step) => (
              <li key={step.id} title={step.detalhe} className="min-h-[52px] rounded-xl bg-black/35 border border-white/10 px-1 py-1.5 text-center">
                <span className="block text-[10px] font-black leading-tight">{step.label}</span>
                <span className="hidden sm:block text-[9px] text-zinc-400 leading-tight mt-0.5">{step.detalhe}</span>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2 mt-3" aria-label="Resumo">
            {[`${stats.pedidos} pedido(s)`, `${stats.porGerar} por gerar`, `${stats.clipes} clipe(s) na Biblioteca`, `👍 ${stats.fixe} Fixe`, `👎 ${stats.naoFixe} Não fixe`, `${stats.porValidar} por validar`].map((t) => (
              <span key={t} className="min-h-[32px] px-3 rounded-full bg-black/35 border border-white/10 text-[11px] font-bold flex items-center">{t}</span>
            ))}
          </div>
          <div className="mt-3 rounded-2xl bg-black/35 border border-white/10 p-3">
            <p className="text-xs font-black flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-amber-300" /> {VIDEO_CONNECTION.titulo}</p>
            <details><summary className="min-h-[48px] flex items-center text-[11px] text-zinc-400 cursor-pointer">Como funciona a ligação?</summary><p className="text-[11px] text-zinc-400 leading-relaxed">{VIDEO_CONNECTION.detalhe}</p></details>
            <div className="flex flex-wrap gap-2 mt-2">
              <a href={VIDEO_CONNECTION.kaggle} target="_blank" rel="noreferrer" className={`${chip} bg-white/10`}><ExternalLink className="w-4 h-4" /> Abrir Kaggle</a>
              <a href={VIDEO_CONNECTION.colab} target="_blank" rel="noreferrer" className={`${chip} bg-white/10`}><ExternalLink className="w-4 h-4" /> Abrir Colab</a>
            </div>
          </div>
        </header>
          </div>
        </details>

{pendingReqs.length > 0 && !guideReq && (
          <p role="alert" className="order-[5] text-xs font-bold rounded-2xl border border-amber-400/40 bg-amber-500/15 px-3 py-3 leading-relaxed break-words">
            ⚠️ {stats.porGerar} pedido(s) por gerar — não estão a gerar sozinhos
            (mais antigo {videoWaitLabel(Math.min(...pendingReqs.map((r) => r.createdAt)), now)}).
            Toca em «▶ Gerar» no pedido e segue a folha de passos.
          </p>
        )}
        {msg && (
          <p role="status" className="order-[5] text-xs rounded-2xl border border-violet-400/30 bg-violet-500/10 px-3 py-3 leading-relaxed break-words flex gap-2">
            <span className="flex-1">{msg}</span>
            <button type="button" aria-label="Fechar aviso" onClick={() => setMsg('')} className="min-h-[48px] min-w-[48px] -my-2 rounded-full bg-white/10 shrink-0">✕</button>
          </p>
        )}
        <nav aria-label="Áreas de vídeo" data-areas-compactas="videos-limpo-v476" className="sm-videos-areas order-[10] grid grid-cols-2 gap-2">
          <button type="button" aria-pressed={area === 'rascunhos'} onClick={() => setArea('rascunhos')}
            className={`${btn} ${area === 'rascunhos' ? 'bg-emerald-500 text-zinc-950' : 'bg-white/10'}`}>
            <PenLine className="w-4 h-4" /> Rascunhos ({requests.length})
          </button>
          <button type="button" aria-pressed={area === 'biblioteca'} onClick={() => setArea('biblioteca')}
            className={`${btn} ${area === 'biblioteca' ? 'bg-emerald-500 text-zinc-950' : 'bg-white/10'}`}>
            <Library className="w-4 h-4" /> Biblioteca ({clips.length})
          </button>
        </nav>
        <p className="sr-only">{area === 'rascunhos'
          ? 'Rascunhos: pedidos e fila à espera de gerar no Kaggle/Colab.'
          : 'Biblioteca: vídeos gerados guardados dentro da app — seleciona, valida Fixe/Não fixe e treina sem gastar Google nem sistema externo.'}</p>

        <CincoBlocosPanel personagens={characters.map((c) => c.handle)}
          videosReferencia={videoRefs.map((r) => r.handle)}
          clips={clips.map((c) => ({ id: c.id, title: c.title, url: c.url, seconds: c.seconds }))} onMsg={setMsg} />

        <details data-videos-limpo="videos-limpo-v476" className="order-[41] rounded-2xl border border-white/10 bg-white/[0.03] px-3">
          <summary className="min-h-[52px] flex items-center gap-2 text-sm font-black cursor-pointer list-none">📥 Recetor automático — o clipe volta sozinho</summary>
          <div className="pb-3">
        <section aria-label="Recetor automático de vídeo" className="rounded-2xl border border-emerald-400/30 bg-emerald-500/5 p-3 flex flex-col gap-2">
          {inboxReady ? (<>
            <p className="text-[11px] text-zinc-300 leading-relaxed">Ligado ao teu servidor. Quando o notebook terminar, envia o clipe para a caixa e ele entra aqui na Biblioteca sem importares à mão. A app procura ao abrir e de minuto a minuto.</p>
            <button type="button" disabled={inboxBusy} onClick={() => void checkInbox(true)} className={`${btn} bg-emerald-500 text-zinc-950 disabled:opacity-50`}>
              {inboxBusy ? 'A procurar na caixa…' : 'Procurar vídeos novos'}
            </button>
          </>) : (<>
            <p className="text-[11px] text-zinc-300 leading-relaxed">Ainda não configurado — por isso o regresso é manual. É grátis e usa o teu servidor Render que já existe; falta só o teu token (passo teu, nunca no chat):</p>
            <ol className="flex flex-col gap-1">
              {VIDEO_INBOX_SETUP.map((step) => <li key={step} className="text-[11px] text-zinc-400 leading-relaxed">{step}</li>)}
            </ol>
          </>)}
          {inboxMsg && <p className="text-xs text-emerald-200" role="status">{inboxMsg}</p>}
          <p className="text-[11px] text-zinc-500 leading-relaxed">{VIDEO_INBOX_NOTE}</p>
        </section>
          </div>
        </details>

        <details data-videos-limpo="videos-limpo-v476" className="order-[42] rounded-2xl border border-white/10 bg-white/[0.03] px-3">
          <summary className="min-h-[52px] flex items-center gap-2 text-sm font-black cursor-pointer list-none">{VIDEO_NOTIFICATIONS.titulo}</summary>
          <div className="pb-3">
        <section aria-label="Notificações de vídeo" className="rounded-2xl border border-amber-400/30 bg-amber-500/5 p-3 flex flex-col gap-2">
          <p className="text-[11px] text-zinc-300 leading-relaxed">{VIDEO_NOTIFICATIONS.detalhe}</p>
          <ol className="flex flex-wrap gap-1.5" aria-label="Estados do vídeo">{VIDEO_NOTIFICATIONS.estados.map((e)=><li key={e} className="min-h-[32px] px-2.5 rounded-full bg-black/35 border border-white/10 text-[11px] font-bold flex items-center">{e}</li>)}</ol>
          {notifyPerm === 'granted' ? (<>
            <p className="text-xs text-emerald-200" role="status">✅ Notificações ligadas — avisamos quando o clipe chegar à Biblioteca.</p>
            <button type="button" onClick={() => void notifyVideo('🔔 Teste Space Memory', 'É assim que vais ser avisado quando o vídeo ficar pronto.', 'teste')} className={`${btn} bg-white/10`}>Testar aviso</button>
          </>) : notifyPerm === 'denied' ? (
            <p className="text-xs text-amber-200" role="status">⚠️ Notificações bloqueadas neste browser — ativa nas definições do site/telemóvel para seres avisado.</p>
          ) : notifyPerm === 'unsupported' ? (
            <p className="text-xs text-amber-200" role="status">Este browser não suporta notificações — o estado continua visível aqui nos Rascunhos/Biblioteca.</p>
          ) : (
            <button type="button" onClick={() => void requestVideoNotifyPermission().then((perm) => { setNotifyPerm(perm); if (perm === 'granted') void notifyVideo('🔔 Notificações ligadas', 'Avisamos quando o teu vídeo chegar à Biblioteca.', 'teste'); })} className={`${btn} bg-amber-400 text-zinc-950`}>🔔 Ativar notificações</button>
          )}
          <p className="text-[11px] text-zinc-500 leading-relaxed">{VIDEO_NOTIFICATIONS.honesto}</p>
        </section>
          </div>
        </details>

        <details data-videos-limpo="videos-limpo-v476" className="order-[43] rounded-2xl border border-white/10 bg-white/[0.03] px-3">
          <summary className="min-h-[52px] flex items-center gap-2 text-sm font-black cursor-pointer list-none">▶️ Player — palco do estúdio</summary>
          <div className="pb-3">
        <section aria-label="Palco do estúdio" className="rounded-3xl border border-white/10 bg-black/60 overflow-hidden">
          <div className="relative aspect-video max-h-[420px] w-full flex items-center justify-center bg-gradient-to-br from-violet-900/60 via-black to-emerald-900/40">
{(() => { const stage = videoStageState({ hasPhoto: !!refUrl && mode === 'imagem', prompt, requests, clips }); return (<>
            {stage.kind === 'clipe' && clips[0] ? (
              <video src={clips[0].url} controls playsInline preload="metadata" className="absolute inset-0 h-full w-full object-contain bg-black" />
            ) : stage.kind === 'foto' && refUrl ? (
              <img src={refUrl} alt={`Palco: ${refName || 'foto de partida'}`} className="absolute inset-0 h-full w-full object-contain bg-black" />
            ) : (
              <div className="px-6 text-center">
                <Clapperboard className="mx-auto w-10 h-10 text-violet-300" />
                <p className="mt-2 text-sm font-black">▶️ Player Space Memory Video</p>
                <p className="text-xs text-zinc-400 mt-1 break-words">{stage.kind === 'ideia' ? prompt.trim() : stage.kind === 'pedido' && requests[0] ? requests[0].prompt : 'Escreve uma ideia abaixo ou escolhe uma foto — o clipe gerado aparece aqui e fica na Biblioteca.'}</p>
              </div>
            )}
            <span className="absolute left-3 top-3 max-w-[calc(100%-24px)] min-h-[28px] px-2.5 py-1 rounded-full bg-black/70 text-[11px] font-black flex items-center break-words">
              {stage.badge}
            </span></>); })()}
          </div>
          <ol className="grid grid-cols-4 gap-1 p-2" aria-label="Percurso de criação">
            {videoStudioStages(requests, clips).map((st, i) => (
              <li key={st.id} title={st.hint} className={`min-h-[48px] rounded-xl px-1 py-1.5 text-center ${st.done ? 'bg-emerald-500/20 text-emerald-200' : 'bg-white/5 text-zinc-400'}`}>
                <span className="block text-[11px] font-black">{st.done ? '✓' : i + 1} {st.label}</span>
                <span className="hidden sm:block text-[9px] leading-tight mt-0.5">{st.hint}</span>
              </li>
            ))}
          </ol>
        </section>
          </div>
        </details>

        {area === 'biblioteca' && <>
        <details data-videos-limpo="videos-limpo-v476" className="order-[30] rounded-2xl border border-white/10 bg-white/[0.03] px-3">
          <summary className="min-h-[52px] flex items-center gap-2 text-sm font-black cursor-pointer list-none"><HardDrive className="w-4 h-4" /> Espaço no telemóvel: {formatBytes(usage.bytes)}</summary>
          <div className="pb-3">
        <section aria-label="Espaço e retenção" className="rounded-2xl border border-white/10 bg-white/5 p-3 flex flex-col gap-2">
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            {usage.localClips} clipe(s) guardado(s) aqui ({formatBytes(usage.clipBytes)}), {usage.linkClips} só por link (não gastam memória),
            miniaturas {formatBytes(usage.thumbBytes)}. Para não carregar dados/memória, a app mantém os últimos clipes e apaga os antigos —
            os <b>👍 Fixe ({usage.fixeProtegidos}) estão protegidos</b> e só se apagam à mão, confirmando.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-bold">Manter últimos
              <select value={retention.keep} aria-label="Manter últimos clipes"
                onChange={(e) => changeRetention({ ...retention, keep: Number(e.target.value) })}
                className="mt-1 w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-base">
                {VIDEO_KEEP_OPTIONS.map((n) => <option key={n} value={n}>{n} clipes</option>)}
              </select>
            </label>
            <button type="button" aria-pressed={retention.auto}
              onClick={() => changeRetention({ ...retention, auto: !retention.auto })}
              className={`${btn} mt-[22px] ${retention.auto ? 'bg-emerald-500 text-zinc-950' : 'bg-white/10'}`}>
              Limpeza automática: {retention.auto ? 'ligada' : 'desligada'}
            </button>
          </div>
          {prunePlan.length > 0 && (
            <p role="status" className="text-xs rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2">
              ⚠️ {prunePlan.length} clipe(s) antigo(s) acima do limite de {retention.keep}. Nada é apagado sem o teu aviso/confirmação.
            </p>
          )}
          <button type="button" disabled={!prunePlan.length}
            onClick={() => askPrune(clips, retention.keep, () => persistClips(clips))}
            className={`${btn} bg-red-500/15 text-red-200 disabled:opacity-40`}>
            <Trash2 className="w-4 h-4" /> Apagar antigos agora{prunePlan.length ? ` (${prunePlan.length})` : ''}
          </button>
        </section>
          </div>
        </details>

        </>}
        <section id="videos-compositor" aria-label="Novo pedido" data-mockup-estudio="videos-mockup-joao-v475" className="sm-videos-composer order-first flex flex-col gap-2 pt-0.5">
          <div className="flex items-center gap-2" data-topo-estudio="videos-flow-topo-sino-v475">
            <span className="flex items-center gap-2 min-w-0 flex-1">
              <Mascot size={34} />
              <span className="leading-none"><span className="block text-[15px] font-black">Space</span><span className="block text-[15px] font-black text-zinc-400">Memory</span></span>
            </span>
            <span className="relative shrink-0">
              <button type="button" aria-label={notifCount ? `Notificações: ${notifCount} nova(s)` : 'Notificações: nada novo'}
                aria-expanded={notifOpen} data-sino-notificacoes="videos-flow-topo-sino-v475"
                onClick={() => { if (!notifOpen) { setNotifShown({ clips: newClips, update: updateNotif }); markNotifsRead(); } setNotifOpen((o) => !o); }}
                className="min-h-[44px] min-w-[44px] rounded-full border border-white/12 bg-[#101623] flex items-center justify-center">
                <Bell className="w-5 h-5" />
              </button>
              {notifCount > 0 && <span aria-hidden className="absolute -right-0.5 -top-0.5 min-h-[20px] min-w-[20px] px-1 rounded-full bg-lime-400 text-zinc-950 text-[11px] font-black flex items-center justify-center">{notifCount}</span>}
            </span>
            <span aria-label={userLabel ? `Conta: ${userLabel}` : 'Convidado'} title={userLabel || 'Convidado'}
              className="shrink-0 w-11 h-11 rounded-full border border-lime-400/50 bg-lime-400/10 text-lime-300 text-base font-black flex items-center justify-center">
              {(userLabel || 'C').trim().charAt(0).toUpperCase() || 'C'}
            </span>
          </div>
          {notifOpen && (
            <div aria-label="Painel de notificações" data-painel-notificacoes="videos-flow-topo-sino-v475" className="rounded-[18px] border border-white/12 bg-[#101623] p-3 flex flex-col gap-2">
              <p className="text-sm font-black">🔔 Notificações</p>
              {notifShown.update && (
                <p className="text-xs leading-relaxed text-zinc-200">🔄 <b>Nova atualização v{APP_VERSION}</b> — a Space Memory foi atualizada. O Estúdio de Vídeo tem biblioteca com nomes, vídeo de referência e caixa de chat em baixo.</p>
              )}
              {notifShown.clips.map((c) => (
                <button key={c.id} type="button" onClick={() => { setNotifOpen(false); setArea('biblioteca'); }}
                  className="min-h-[48px] text-left rounded-xl bg-white/5 px-3 py-2 text-xs font-bold leading-snug">
                  ✅ Vídeo pronto: {c.title} <span className="text-lime-300">— abrir na Biblioteca ›</span>
                </button>
              ))}
              {!notifShown.update && notifShown.clips.length === 0 && (
                <p className="text-xs text-zinc-400 leading-relaxed">Nada novo por agora. Quando um vídeo ficar pronto ou a app atualizar, avisamos aqui — sem notificações inventadas.</p>
              )}
              <button type="button" onClick={() => { setNotifOpen(false); setArea('biblioteca'); }} className="min-h-[44px] rounded-xl bg-white/10 text-xs font-black">Abrir Biblioteca de clipes</button>
            </div>
          )}
          <div className="flex items-start gap-2" data-estudio-video="videos-flow-biblioteca-v475">
            <div className="flex-1 min-w-0">
              <h3 className="text-[24px] font-black leading-none tracking-tight">Estúdio de Vídeo</h3>
              <p className="sr-only">Crie vídeos com IA em segundos</p>
            </div>
            <span className="shrink-0 min-h-[32px] px-3 rounded-full border border-lime-400/60 bg-lime-400/10 text-lime-300 text-[11px] font-black flex items-center">✨ Beta</span>
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-[20px] bg-[#101623] border border-white/10 p-1.5" role="group" aria-label="Modo de geração" data-modos-video="videos-flow-frame-frame-v475">
            {VIDEO_MODES.map((m) => (
              <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}
                className={`min-h-[46px] rounded-2xl px-1 text-[12px] font-black flex items-center justify-center gap-1 ${mode === m.id ? 'bg-lime-400 text-zinc-950 shadow' : 'text-zinc-300'}`}>
                {m.id === 'texto' ? <Type className="w-4 h-4 shrink-0" /> : m.id === 'frames' ? <Film className="w-4 h-4 shrink-0" /> : <ImagePlus className="w-4 h-4 shrink-0" />}<span className="leading-tight">{m.id === 'texto' ? 'Texto para Vídeo' : m.id === 'frames' ? 'Frame para Frame' : 'Imagem para Vídeo'}</span>
              </button>
            ))}
          </div>
          <p className="hidden">{VIDEO_MODES.find((m) => m.id === mode)?.hint}</p>
          <div aria-label="Biblioteca de imagens e personagens" data-flow-biblioteca="videos-flow-biblioteca-v475" className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <h3 className="flex-1 text-[18px] font-black leading-none">Biblioteca</h3>
              <span className="text-xs font-bold text-zinc-400">Ver tudo ›</span>
            </div>
            <p className="hidden">Coloca as tuas imagens aqui e dá um <b>nome</b> a cada pessoa. Toca num cartão para selecionar quem entra no vídeo — o <b>@nome</b> vai para o prompt, e o mesmo nome funciona no chat. Depois diz o que vão fazer.</p>
            {characters.length === 0 && videoRefs.length === 0 && (
              <p className="text-[11px] leading-snug text-zinc-400" data-biblioteca-vazia="videos-flow-biblioteca-v475">📚 <b className="text-zinc-200">A tua Biblioteca está vazia</b> — Adiciona a primeira imagem ou vídeo e dá-lhe um nome (ex.: <b className="text-emerald-300">@mia</b>, <b className="text-emerald-300">@danca</b>). Depois seleciona e diz o que vai fazer.</p>
            )}
            <div className="grid grid-cols-4 gap-2" role="group" aria-label="Cartões da Biblioteca">
              {characters.map((c) => { const pr = primaryReference(c); const u = pr ? referenceImageUrl(pr, gallery) : undefined; const sel = promptHasMention(prompt, c.handle); return (
                <button key={c.id} type="button" aria-pressed={sel} data-cartao-biblioteca={`@${c.handle}`}
                  onClick={() => toggleCharacterCard(c.handle)}
                  className={`relative min-w-0 min-h-[104px] rounded-[18px] border overflow-hidden flex flex-col text-left bg-[#101623] ${sel ? 'border-lime-400 ring-1 ring-lime-400' : 'border-white/10'}`}>
                  <span className="relative block w-full">
                    {u
                      ? <img src={u} alt={c.name} referrerPolicy="no-referrer" className="w-full h-[56px] object-cover bg-black" />
                      : <span className="w-full h-[56px] bg-black/40 flex items-center justify-center text-3xl" aria-hidden>🎭</span>}
                    {sel && <span className="absolute right-1 top-1 min-h-[24px] min-w-[24px] px-1 rounded-full bg-lime-400 text-zinc-950 text-[11px] font-black flex items-center justify-center" aria-hidden>✓</span>}
                  </span>
                  <span className="block px-2.5 pt-1.5 text-[13px] font-black leading-tight truncate"><span className="text-lime-400">@</span>{c.handle}</span>
                  <span className="block px-2.5 pb-1.5 text-[10px] font-bold text-zinc-500 leading-tight truncate">{c.name}{c.references.length ? ` · ${c.references.length}📸` : ' · sem foto'}</span>
                </button> ); })}
              {videoRefs.map((r) => { const sel = promptHasMention(prompt, r.handle); return (
                <button key={r.handle} type="button" aria-pressed={sel} data-cartao-video-referencia={`@${r.handle}`}
                  onClick={() => toggleCharacterCard(r.handle)}
                  className={`relative min-w-0 min-h-[104px] rounded-[18px] border overflow-hidden flex flex-col text-left bg-[#101623] ${sel ? 'border-lime-400 ring-1 ring-lime-400' : 'border-white/10'}`}>
                  <span className="relative block w-full">
                    <video src={r.url} muted playsInline preload="metadata" className="w-full h-[56px] object-cover bg-black" />
                    <span className="absolute left-1 top-1 min-h-[20px] px-1.5 rounded-full bg-black/70 text-[9px] font-black flex items-center" aria-hidden>▶ vídeo</span>
                    {sel && <span className="absolute right-1 top-1 min-h-[24px] min-w-[24px] px-1 rounded-full bg-lime-400 text-zinc-950 text-[11px] font-black flex items-center justify-center" aria-hidden>✓</span>}
                  </span>
                  <span className="block px-2.5 pt-1.5 text-[13px] font-black leading-tight truncate"><span className="text-lime-400">@</span>{r.handle}</span>
                  <span className="block px-2.5 pb-1.5 text-[10px] font-bold text-zinc-500 leading-tight truncate">{r.name} · referência</span>
                </button> ); })}
              <button type="button" data-adicionar-imagem="videos-flow-biblioteca-v475" onClick={() => flowFileRef.current?.click()}
                className="min-w-0 min-h-[104px] rounded-[18px] border border-dashed border-zinc-600 bg-[#0b101c] p-2 flex flex-col items-center justify-center gap-1.5 text-center">
                <span className="w-9 h-9 rounded-full border border-zinc-600 flex items-center justify-center text-lg" aria-hidden>＋</span>
                <span className="text-[12px] font-bold leading-tight text-zinc-300">Adicionar<br/>imagem ou vídeo</span>
              </button>
              <input ref={flowFileRef} type="file" accept="image/*,video/*" className="hidden" aria-label="Adicionar imagem ou vídeo à Biblioteca"
                onChange={(e) => { onFlowPhoto(e.target.files?.[0]); e.target.value = ''; }} />
            </div>
            {characters.some((c) => c.looks.length) && (
              <div className="flex flex-wrap gap-1.5" aria-label="Looks das personagens">
                {characters.flatMap((c) => c.looks.map((l) => (
                  <button key={l.id} type="button" aria-pressed={prompt.includes(`@${c.handle}:${l.name}`)}
                    onClick={() => setPrompt((cur) => cur.includes(`@${c.handle}:${l.name}`) ? cur.replace(`@${c.handle}:${l.name}`, `@${c.handle}`) : toggleMentionInPrompt(cur.replace(new RegExp(`@${c.handle}(?::[a-zA-Z][a-zA-Z0-9_-]*)?(?=\\s|$)`), ' ').replace(/\s{2,}/g, ' ').trim(), `${c.handle}:${l.name}`).prompt)}
                    className={`shrink-0 min-h-[48px] px-3 rounded-full border text-[11px] font-bold ${prompt.includes(`@${c.handle}:${l.name}`) ? 'border-emerald-300 bg-emerald-500 text-zinc-950' : 'border-white/12 bg-white/5 text-zinc-200'}`}>@{c.handle}:{l.name}</button>
                )))}
              </div>
            )}
            {flowAdd && (
              <div className="rounded-2xl border border-emerald-400/40 bg-black/40 p-3 flex flex-col gap-2" aria-label="Dar nome à imagem" data-dar-nome-imagem="videos-flow-biblioteca-v475">
                <div className="flex items-center gap-3">
                  {flowAdd.kind === 'video' ? <video src={flowAdd.preview} controls muted playsInline className="w-20 h-16 rounded-2xl object-cover bg-black shrink-0" /> : <img src={flowAdd.preview} alt="Imagem escolhida para a Biblioteca" className="w-16 h-16 rounded-2xl object-cover bg-black shrink-0" />}
                  <div className="min-w-0">
                    <p className="text-sm font-black">{flowAdd.kind === 'video' ? 'Que nome queres dar a este vídeo de referência?' : 'Que nome queres dar a esta imagem?'}</p>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">É o nome que vais usar no prompt e no chat: <b className="text-emerald-300">@{handleFromName(flowAdd.name)}</b></p>
                  </div>
                </div>
                <input value={flowAdd.name} autoFocus aria-label="Nome da imagem ou pessoa"
                  onChange={(e) => setFlowAdd({ ...flowAdd, name: e.target.value })}
                  placeholder="Ex.: Mia, Senhor Bigodes, Dona Dolores"
                  className="min-h-[52px] rounded-xl bg-black/50 border border-white/15 px-3 text-base" />
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" disabled={flowBusy || !flowAdd.name.trim()} onClick={() => void saveFlowPhoto()}
                    className={`${btn} bg-emerald-500 text-zinc-950 disabled:opacity-50`}>{flowBusy ? 'A guardar…' : `Guardar como @${handleFromName(flowAdd.name)}`}</button>
                  <button type="button" disabled={flowBusy} onClick={() => setFlowAdd(null)} className={`${btn} bg-white/10 disabled:opacity-50`}>Cancelar</button>
                </div>
                <p className="text-[10px] text-zinc-500 leading-relaxed">A foto fica guardada neste telemóvel, na Biblioteca de Personagens. Se o nome já existir, a foto junta-se a essa personagem.</p>
              </div>
            )}
          </div>
          {mode === 'imagem' && (
            <div className="rounded-2xl border border-dashed border-violet-300/40 bg-black/30 p-3 flex flex-col gap-2">
              {refUrl ? (
                <div className="relative">
                  <img src={refUrl} alt={`Foto de partida: ${refName || 'referência'}`} className="w-full max-h-64 rounded-2xl object-contain bg-black" />
                  <span className="absolute left-2 top-2 min-h-[28px] px-2.5 rounded-full bg-black/70 text-[11px] font-black flex items-center gap-1"><Camera className="w-3.5 h-3.5" /> {refName || 'Foto escolhida'}</span>
                </div>
              ) : <p className="text-xs text-zinc-400 text-center py-3">Sem foto ainda — a pessoa e o lugar do vídeo vêm desta imagem.</p>}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => photoRef.current?.click()} className={`${btn} bg-violet-500 text-white`}><Upload className="w-4 h-4" /> Foto minha</button>
{refUrl && <button type="button" onClick={() => { setOwnPhoto(null); setReferenceId(''); }} className={`${btn} bg-white/10`}>Limpar foto</button>}
              </div>
              
              <label className="text-xs font-bold">…ou da Galeria
                <select value={referenceId} onChange={(e) => { setReferenceId(e.target.value); if (e.target.value) setOwnPhoto(null); }}
                  className="mt-1 w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-base">
                  <option value="">Escolher da Galeria</option>
                  {gallery.slice(0, 60).map((g) => (
                    <option key={g.id} value={g.id}>{g.name || g.visionTitle || g.prompt.slice(0, 48)}</option>
                  ))}
                </select>
              </label>
              {!videoModel(modelId).imageToVideo && <p role="status" className="text-xs rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2">⚠️ {model.name} é só texto→vídeo. Para imagem→vídeo escolhe Ecto/Wan ou LTX-Video acima.</p>}
            </div>
          )}
          {mode === 'frames' && (
            <div className="flex flex-col gap-2" aria-label="Frame inicial e frame final" data-frame-frame="videos-flow-frame-frame-v475">
              <p className="hidden">🎞️ Frame inicial → Frame final — Coloca a imagem de onde o vídeo começa e a imagem onde acaba — da Biblioteca (pelo nome) ou importada do telemóvel. O modelo cria o movimento entre as duas.</p>
              <div className="relative grid grid-cols-2 gap-6">
                <span aria-hidden className="absolute left-1/2 top-[64px] z-10 -translate-x-1/2 w-9 h-9 rounded-full border border-zinc-600 bg-[#0b101c] flex items-center justify-center text-lg font-black">→</span>
                {([['start', 'Frame inicial', frameStart, setFrameStart], ['end', 'Frame final', frameEnd, setFrameEnd]] as const).map(([which, label, frame, setFrame]) => (
                  <div key={which} className="flex flex-col gap-2 min-w-0" data-frame-slot={which}>
                    <p className="text-sm font-bold text-zinc-300">🖼 {label}</p>
                    {frame
                      ? <span className="relative block"><img src={frame.url} alt={`${label}: ${frame.name}`} referrerPolicy="no-referrer" className="w-full h-[68px] rounded-[16px] border border-white/10 object-cover bg-black" /><button type="button" aria-label={`Limpar ${label}`} onClick={() => setFrame(null)} className="absolute right-1.5 top-1.5 min-h-[32px] min-w-[32px] rounded-full bg-black/70 text-sm font-black flex items-center justify-center">✕</button></span>
                      : <span className="w-full h-[68px] rounded-[16px] bg-[#101623] border border-dashed border-zinc-700 flex items-center justify-center text-2xl" aria-hidden>🖼️</span>}
                    <p className="text-[10px] text-zinc-400 truncate">{frame ? frame.name : 'Ainda sem imagem'}</p>
                    <div className="grid grid-cols-[1fr_auto] gap-1.5">
                    <select value={frame?.handle || ''} aria-label={`${label}: escolher da Biblioteca`}
                      onChange={(e) => { if (e.target.value) frameFromCharacter(which, e.target.value); }}
                      className="min-w-0 w-full min-h-[44px] rounded-xl bg-black/40 border border-white/10 px-2 text-xs">
                      <option value="">Da Biblioteca (@nome)…</option>
                      {characters.map((c) => <option key={c.id} value={c.handle}>@{c.handle} — {c.name}{c.references.length ? '' : ' (sem foto)'}</option>)}
                    </select>
                    <button type="button" aria-label={`${label}: importar imagem`} onClick={() => frameFileRefs.current[which]?.click()} className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 flex items-center justify-center"><Upload className="w-4 h-4" /></button>
                    </div>
                    <input ref={(el) => { frameFileRefs.current[which] = el; }} type="file" accept="image/*" className="hidden"
                      aria-label={`${label}: importar imagem`}
                      onChange={(e) => { onFramePhoto(which, e.target.files?.[0]); e.target.value = ''; }} />
                  </div>
                ))}
              </div>
              <p className="hidden">Honesto: na Agnes, frame inicial/final precisa de URL pública da imagem (ponte é a fase seguinte) — fotos do telemóvel ficam registadas no pedido para o Kaggle, nunca fingimos que foram enviadas.</p>
            </div>
          )}
          <details data-videos-limpo="videos-limpo-v476" className="order-10 rounded-2xl border border-white/10 bg-white/[0.03] px-3">
            <summary className="min-h-[52px] flex items-center gap-2 text-sm font-black cursor-pointer list-none">💡 Ideias rápidas e anexar foto</summary>
            <div className="pb-3 flex flex-col gap-2">
          <div aria-label="Ideias rápidas" className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Ideia anterior" onClick={() => setIdeaIdx((i) => (i - 1 + VIDEO_STUDIO_IDEAS.length) % VIDEO_STUDIO_IDEAS.length)}
                className="min-h-[48px] min-w-[48px] rounded-full bg-white/10 text-base font-black shrink-0">‹</button>
              <button type="button" onClick={() => { setPrompt(VIDEO_STUDIO_IDEAS[ideaIdx]); setMode('texto'); }}
                className="min-h-[52px] flex-1 min-w-0 rounded-2xl bg-white/10 px-3 py-2 text-left text-[11px] font-bold leading-tight break-words">✨ {VIDEO_STUDIO_IDEAS[ideaIdx]}</button>
              <button type="button" aria-label="Ideia seguinte" onClick={() => setIdeaIdx((i) => (i + 1) % VIDEO_STUDIO_IDEAS.length)}
                className="min-h-[48px] min-w-[48px] rounded-full bg-white/10 text-base font-black shrink-0">›</button>
            </div>
            <p className="text-[10px] text-zinc-500 text-center" aria-live="polite">Ideia {ideaIdx + 1} de {VIDEO_STUDIO_IDEAS.length} — {VIDEO_MOBILE_LAYOUT_V382.ideias}</p>
          </div>
          <div className="order-10 rounded-2xl bg-black/45 border border-white/10 p-2 flex items-center gap-2" aria-label="Composer de vídeo">
            <button type="button" onClick={() => photoRef.current?.click()} aria-label="Anexar foto"
              className="min-h-[52px] min-w-[52px] rounded-full bg-white/10 flex items-center justify-center shrink-0"><ImagePlus className="w-5 h-5" /></button>
{refUrl && mode === 'texto' ? (
              <span className="flex items-center gap-2 min-w-0">
                <img src={refUrl} alt={`Foto anexada: ${refName || 'referência'}`} className="w-12 h-12 rounded-xl object-cover bg-black shrink-0" />
                <span className="text-[11px] font-bold truncate">{refName || 'Foto anexada'}<span className="block text-zinc-500">Imagem → Vídeo</span></span>
                <button type="button" aria-label="Remover foto anexada" onClick={() => { setOwnPhoto(null); setReferenceId(''); setMode('texto'); }} className="min-h-[48px] min-w-[48px] rounded-full bg-white/10 shrink-0">✕</button>
              </span>
            ) : <span className="text-[11px] text-zinc-400">{refUrl ? 'Foto escolhida acima (Imagem → Vídeo).' : 'Anexar foto (opcional) — ou escreve só texto.'}</span>}
            <input ref={photoRef} type="file" accept="image/*" className="hidden" aria-label="Anexar foto"
              onChange={(e) => { onOwnPhoto(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
            </div>
          </details>
          <div aria-label="Escolher modelo de vídeo" data-seletor-modelo="seletor-modelo-video-v475" className="flex flex-col gap-1.5">
            <p className="sr-only">Modelo</p>
            <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Qual IA gera o vídeo?">
              {([
                ['agnes', 'Agnes', 'nuvem, grátis · precisa chave'],
                ['ltx-video', 'LTX-Video', 'Kaggle · sessão GPU ligada'],
                ['ecto-wan', 'Wan 2.2', 'Kaggle · sessão GPU ligada'],
                ['cogvideox-2b', 'CogVideoX', 'Kaggle · sessão GPU ligada'],
              ] as const).map(([id, label, hint]) => (
                <button key={id} type="button" aria-pressed={modelId === id}
                  onClick={() => { setModelId(id); setSeconds((x) => clampSeconds(id, x)); const m = videoModel(id); if (!m.resolutions.includes(resolution)) setResolution(m.resolutions[0]); if (id === 'agnes' && mode === 'imagem') setMode('texto'); }}
                  className={`min-w-0 min-h-[44px] rounded-2xl border px-2 py-1 text-center flex flex-col items-center justify-center gap-0.5 ${modelId === id ? 'border-lime-400 bg-lime-400/10 text-lime-300' : 'border-white/10 bg-[#101623] text-zinc-200'}`}>
                  <span className="text-xs font-black flex items-center gap-1">{modelId === id && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}{label}</span>
                  <span className="hidden min-[560px]:block text-[10px] font-bold opacity-80 leading-tight">{hint}</span>
                </button>
              ))}
            </div>
            <p role="status" className="sr-only">
              {modelId === 'agnes'
                ? (agnesKey?.trim() ? 'Selecionado: Agnes — gera na nuvem com a tua chave gratuita e volta sozinho à Biblioteca.' : 'Selecionado: Agnes — precisa da tua chave gratuita em Definições (☰) → Chaves API. Sem chave, nada gera.')
                : `Selecionado: ${model.name} — gera no Kaggle/Colab com a tua sessão GPU ligada; a app guarda o pedido, não gera sozinha.`}
            </p>
          </div>
          {(mode !== 'frames' && (selectedVideoRef || refUrl || clips[0])) && (
            <div aria-label="Pré-visualização" data-previsualizacao="videos-flow-video-referencia-v475" className="flex items-center gap-3 rounded-[18px] border border-white/10 bg-[#101623] p-2">
              {selectedVideoRef
                ? <video key={selectedVideoRef.handle} src={selectedVideoRef.url} controls autoPlay muted loop playsInline className="w-28 h-[52px] rounded-xl object-cover bg-black shrink-0" />
                : refUrl && mode !== 'texto'
                  ? <img src={refUrl} alt={`Pré-visualização: ${refName || 'imagem selecionada'}`} className="w-28 h-[52px] rounded-xl object-cover bg-black shrink-0" />
                  : clips[0]
                    ? <video key={clips[0].id} src={clips[0].url} controls playsInline preload="metadata" className="w-28 h-[52px] rounded-xl object-cover bg-black shrink-0" />
                    : null}
              <div className="min-w-0">
                <p className="text-xs font-black">▶ Pré-visualização</p>
                <p className="text-[11px] text-zinc-400 leading-snug break-words">{selectedVideoRef
                  ? `Vídeo de referência @${selectedVideoRef.handle} — copia estilo/movimento, registado no pedido.`
                  : refUrl && mode !== 'texto' ? `Imagem selecionada: ${refName || 'referência'}.`
                  : clips[0] ? `Último clipe: ${clips[0].title} — toca aqui dentro da página.` : ''}</p>
              </div>
            </div>
          )}
          <div data-caixa-chat="videos-flow-chat-fixo-v475" className="rounded-[22px] border border-white/10 bg-[#0b101c] p-2 flex flex-col gap-1.5">
          {(characters.some((c) => promptHasMention(prompt, c.handle)) || selectedVideoRef) && (
            <div className="flex flex-wrap items-center gap-1.5" aria-label="Selecionados da Biblioteca" data-selecionados-biblioteca="videos-flow-biblioteca-v475">
              <span className="text-[11px] font-black text-zinc-300">No vídeo:</span>
              {selectedVideoRef && (
                <button type="button" aria-label={`Tirar @${selectedVideoRef.handle} do vídeo`} onClick={() => toggleCharacterCard(selectedVideoRef.handle)}
                  className="shrink-0 min-h-[40px] pl-2 pr-2.5 rounded-full border border-lime-400/50 bg-[#101623] text-zinc-100 text-xs font-black flex items-center gap-1.5">▶ @{selectedVideoRef.handle} ✕</button>
              )}
              {characters.filter((c) => promptHasMention(prompt, c.handle)).map((c) => { const pr = primaryReference(c); const u = pr ? referenceImageUrl(pr, gallery) : undefined; return (
                <button key={c.id} type="button" aria-label={`Tirar @${c.handle} do vídeo`} onClick={() => toggleCharacterCard(c.handle)}
                  className="shrink-0 min-h-[40px] pl-1 pr-2.5 rounded-full border border-white/15 bg-[#101623] text-zinc-100 text-xs font-black flex items-center gap-1.5">
                  {u ? <img src={u} alt="" referrerPolicy="no-referrer" className="w-7 h-7 rounded-full object-cover" /> : <span aria-hidden>🎭</span>}
                  @{c.handle} ✕
                </button> ); })}
            </div>
          )}
          {extendFrom && (
            <div data-estender="estender-video-v477" className="flex items-center gap-2 rounded-2xl border border-lime-400/40 bg-lime-400/10 p-2">
              {extendFrame && <img src={extendFrame} alt="Último frame do clipe anterior" className="w-12 h-12 rounded-xl object-cover bg-black shrink-0" />}
              <p className="flex-1 text-[11px] leading-snug"><b>⏩ Estender «{extendFrom.title}» — cena {(extendFrom.sceneNumber || 1) + 1}</b><br />Último frame = frame inicial. Escreve a continuação ou usa Auto. Só gera a cena nova.</p>
              <button type="button" onClick={autoExtendPrompt} className="min-h-[44px] px-3 rounded-xl bg-lime-400 text-zinc-950 text-xs font-black shrink-0">Auto</button>
              <button type="button" aria-label="Cancelar estender" onClick={() => { setExtendFrom(null); setExtendFrame(''); }} className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 shrink-0">✕</button>
            </div>
          )}
          <label className="sr-only" htmlFor="vid-prompt"><Wand2 className="w-4 h-4 text-violet-300" /> {mode === 'imagem' ? 'Que movimento queres dar à foto?' : 'O que queres ver?'}</label>
          <textarea id="vid-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={2}
            placeholder="Descreve o que acontece no vídeo..."
            className="min-h-[46px] rounded-[16px] bg-[#101623] border border-white/10 px-3.5 py-2.5 text-base" />
          <div className="flex flex-wrap gap-2">
<button type="button" disabled={improving} onClick={() => void improvePrompt()} data-aprimorar-prompt="videos-flow-aprimorar-prompt-v475" className={`${chip} border border-lime-400/60 bg-lime-400/10 text-lime-300 disabled:opacity-50`}>
              <Sparkles className="w-4 h-4" /> {improving ? 'A aprimorar…' : '✨ Aprimorar prompt'}
            </button>
            {promptBefore && promptBefore !== prompt && (
              <button type="button" onClick={() => { setPrompt(promptBefore); setPromptBefore(''); }} className={`${chip} bg-white/10`}>↩ Desfazer melhoria</button>
            )}
          </div>
          <p className="hidden">{VIDEO_PROMPT_HELPER_NOTE}</p>
          <div className="flex flex-wrap gap-2" aria-label="Duração formato e qualidade" data-mockup-pills="videos-mockup-joao-v475">
            <label className="min-h-[48px] px-3 rounded-full border border-white/15 bg-[#101623] text-xs font-bold flex items-center gap-1.5">🕐
              <select value={seconds} aria-label="Duração em segundos" onChange={(e) => setSeconds(clampSeconds(modelId, Number(e.target.value)))} className="bg-transparent text-xs font-black outline-none">
                {VIDEO_DURATIONS[modelId].map((n) => <option key={n} value={n} className="bg-zinc-900">{n}s{n > VIDEO_FREE_MAX_SECONDS[modelId] ? ' · GPU forte' : ''}</option>)}
              </select>
            </label>
            <label data-formato-modelos="formato-todos-modelos-v477" className="min-h-[48px] px-3 rounded-full border border-lime-400/50 bg-[#101623] text-xs font-bold flex items-center gap-1.5">▦ Formato
              <select value={aspect} aria-label="Formato do vídeo" onChange={(e) => setAspect(normalizeVideoAspect(e.target.value))} className="bg-transparent text-xs font-black outline-none">
                {VIDEO_ASPECTS.map((a) => <option key={a} value={a} className="bg-zinc-900">{a}</option>)}
              </select>
            </label>
            <span aria-label="Tamanho real do vídeo" className="min-h-[48px] px-3 rounded-full border border-white/15 bg-[#101623] text-xs font-black flex items-center gap-1.5">⚙ {videoDimensions(modelId, resolution, aspect).label}{modelId === 'agnes' ? ' · 720P HD' : ` · ${resolution}`}</span>
          </div>
{<p role="status" data-duracao-estimativa="duracao-maior-v477" className="text-[11px] text-zinc-400 leading-snug">{modelId === 'agnes'
              ? `⏱ ${seconds}s na Agnes (nuvem, até 12s) — fila gratuita pode demorar minutos nas horas de pico.`
              : videoNeedsStrongGpu(modelId, seconds)
                ? `⚠️ ${seconds}s no ${model.name} precisa GPU forte (alugada, futuro) — na GPU grátis atual o limite é ${VIDEO_FREE_MAX_SECONDS[modelId]}s. O pedido fica guardado preparado; não finge gerar agora.`
                : `⏱ ${seconds}s no ${model.name}: ${estimateVideoMinutes(modelId, seconds, resolution).label}.${seconds > 5 ? ' Mais segundos = mais frames e mais tempo de GPU.' : ''}${modelId === 'ecto-wan' ? ' Wan fica curto (2–5s) na GPU grátis de propósito: é o mais pesado; 8–15s fica preparado para a GPU forte.' : ''}`}</p>}
          {modelId === 'agnes' && aspect === '9:16' && <p role="status" className="text-[11px] rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2">⚠️ 9:16 na Agnes tem defeito conhecido: pode vir rodado 90°. O 3:4 é o vertical seguro nela; nos outros modelos o 9:16 é normal.</p>}
          <button type="button" disabled={agnesBusy} onClick={() => void (modelId === 'agnes' ? generateAgnes() : addRequest())} className="min-h-[50px] w-full px-4 rounded-[18px] bg-lime-400 text-zinc-950 text-lg font-black flex items-center justify-center gap-2 disabled:opacity-50">
            <Sparkles className="w-5 h-5" /> {agnesBusy ? 'A gerar na Agnes…' : 'Gerar vídeo'}
          </button>
          </div>
          <details data-videos-limpo="videos-limpo-v476" className="rounded-2xl border border-white/10 bg-white/[0.03] px-3"><summary className="min-h-[52px] flex items-center gap-2 text-sm font-black cursor-pointer list-none">⚙️ Mais opções do prompt — variantes, sugestões, segundos</summary><div className="flex flex-col gap-3 pt-1">
          <HarnessPanel kind="video" prompt={prompt} onUse={(t) => { setPromptBefore(prompt); setPrompt(t); setMsg('🔁 Variante escolhida no prompt. Revê e guarda o pedido — isto não gerou vídeo.'); }} />
          <div aria-label="Sugestões para o prompt">
            <p className="text-[11px] font-black text-zinc-300 mb-1.5">Sugestões — toca para juntar ao prompt:</p>
            <div className="flex flex-wrap gap-1.5">
              {VIDEO_PROMPT_SUGGESTIONS.map((sug) => {
                const active = prompt.toLowerCase().includes(sug.fragment.toLowerCase());
                return (
                  <button key={sug.fragment} type="button" aria-pressed={active} title={sug.fragment}
                    onClick={() => setPrompt((cur) => appendPromptSuggestion(cur, sug.fragment))}
                    className={`min-h-[48px] rounded-full px-3 text-[11px] font-bold ${active ? 'bg-emerald-500 text-zinc-950' : 'bg-white/10'}`}>
                    {active ? '✓ ' : '+ '}{sug.category} · {sug.label}
                  </button>
                );
              })}
            </div>
          </div>
          <input value={negative} onChange={(e) => setNegative(e.target.value)} aria-label="Evitar"
            placeholder="Evitar (opcional): mãos deformadas, texto, marca de água"
            className="min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-base" />
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-bold">Segundos (máx. {model.maxSeconds})
              <input type="number" min={modelId === 'agnes' ? 4 : 2} max={model.maxSeconds} value={seconds}
                onChange={(e) => setSeconds(clampSeconds(modelId, Number(e.target.value)))}
                className="mt-1 w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-base" />
            </label>
            <label className="text-xs font-bold">Resolução
              <select value={resolution} onChange={(e) => setResolution(e.target.value)}
                className="mt-1 w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-base">
                {model.resolutions.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
          </div></div></details>
          {modelId === 'agnes' && (agnesBusy || agnesStatus) && (
            <p role="status" data-agnes-estado="videos-limpo-v476" className="text-xs rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2.5 leading-relaxed flex items-center gap-2">
              <span className="flex-1">{agnesStatus || 'A gerar na Agnes…'}</span>
              {agnesBusy && <button type="button" onClick={() => agnesAbortRef.current?.abort()} className="min-h-[44px] px-3 rounded-xl bg-red-500/15 text-red-200 text-xs font-black shrink-0">Cancelar</button>}
            </p>
          )}
          {modelId === 'agnes' && (
            <details data-videos-limpo="videos-limpo-v476" className="rounded-2xl border border-white/10 bg-white/[0.03] px-3">
            <summary className="min-h-[52px] flex items-center gap-2 text-sm font-black cursor-pointer list-none">☁️ Agnes (nuvem, grátis) — detalhes e formato</summary>
            <div className="pb-3">
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/5 p-3 flex flex-col gap-2" aria-label="Motor Agnes nuvem grátis" data-agnes="agnes-video-nuvem-v475">
              <p className="text-xs font-black">☁️ Agnes (nuvem, grátis) — texto→vídeo 4–12s · 720P</p>
              <p className="text-[11px] text-zinc-300 leading-relaxed">Gera na nuvem da Agnes com a tua chave gratuita e volta sozinho à Biblioteca — sem Kaggle. {agnesKey?.trim() ? '✓ Chave guardada neste telemóvel.' : '⚠️ Sem chave: cola a tua chave gratuita em Definições (☰) → Chaves API. Sem chave, nada gera.'} Primeiro frame com a foto da @mia é fase 3; agora entram os traços de texto da personagem.</p>
              <label className="text-xs font-bold">Formato
                <select value={aspect} onChange={(e) => setAspect(normalizeVideoAspect(e.target.value))} aria-label="Formato Agnes"
                  className="mt-1 w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-base">
                  {VIDEO_ASPECTS.map((a) => <option key={a} value={a}>{a}{a === '3:4' ? ' vertical seguro (recomendado)' : a === '9:16' ? ' vertical — defeito de rotação conhecido' : ''}</option>)}
                </select>
              </label>
              {aspect === '9:16' && <p role="status" className="text-[11px] rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2">⚠️ 9:16 na Agnes tem defeito conhecido: pode vir rodado 90°. O 3:4 é o vertical seguro.</p>}
              {agnesStatus && <p role="status" className="text-xs text-emerald-200 leading-relaxed">{agnesStatus}</p>}
              {agnesBusy && (
                <button type="button" onClick={() => agnesAbortRef.current?.abort()} className={`${btn} bg-red-500/15 text-red-200`}>Cancelar pedido Agnes</button>
              )}
            </div>
            </div>
            </details>
          )}
          <details data-videos-limpo="videos-limpo-v476" className="rounded-2xl border border-white/10 bg-white/[0.03] px-3">
            <summary className="min-h-[52px] flex items-center gap-2 text-sm font-black cursor-pointer list-none">🧠 Aprendizagem/dataset — {training.bons} Fixe · {training.maus} Não fixe</summary>
            <div className="pb-3">
          <div className="rounded-2xl bg-black/30 border border-emerald-400/25 p-3 flex flex-col gap-2">
            <p className="text-xs font-black">{VIDEO_LEARNING.titulo}</p>
            <p className="text-[11px] text-zinc-400 leading-relaxed">👍 {training.bons} Fixe = exemplos bons · 👎 {training.maus} Não fixe = correções · {training.porValidar} por validar. {VIDEO_LEARNING.honesto}</p>
            <button type="button" onClick={downloadLessons} className={`${btn} bg-white/10`}><Download className="w-4 h-4" /> {VIDEO_LEARNING.botao}</button>
          </div>
            </div>
          </details>
          <details data-videos-limpo="videos-limpo-v476" className="rounded-2xl border border-white/10 bg-white/[0.03] px-3"><summary className="min-h-[52px] flex items-center gap-2 text-sm font-black cursor-pointer list-none">ℹ️ Como funciona (4 passos)</summary><ol className="list-none grid gap-1.5" aria-label="Como funciona">
            {VIDEO_QUEUE_STEPS.map((step, i) => (
              <li key={step} className="flex gap-2.5 rounded-xl bg-black/25 border border-white/5 px-3 py-2">
                <span className="shrink-0 w-6 h-6 rounded-full bg-violet-500/30 text-violet-100 text-[11px] font-black flex items-center justify-center">{i + 1}</span>
                <span className="text-[11px] text-zinc-300 leading-relaxed">{step.replace(/^\d\)\s*/, '')}</span>
              </li>
            ))}
          </ol></details>
        </section>

        {area === 'rascunhos' && <>
        <details data-videos-limpo="videos-limpo-v476" className="order-[44] rounded-2xl border border-white/10 bg-white/5 px-3">
          <summary className="min-h-[52px] flex items-center text-sm font-black cursor-pointer">⚙️ Opções avançadas — preset, modelo e detalhes</summary>
          <div className="flex flex-col gap-3 pb-3">
        <section aria-label="Geração real" className="rounded-2xl border border-violet-400/40 bg-violet-500/10 p-3 flex flex-col gap-2">
          <h3 className="text-sm font-black">{VIDEO_REAL_GENERATION.titulo}</h3>
          <p className="text-[11px] text-zinc-300 leading-relaxed">{VIDEO_REAL_GENERATION.honesto}</p>
          <ol className="flex flex-wrap gap-1.5" aria-label="Estados da geração real">{VIDEO_REAL_GENERATION.estados.map((e)=><li key={e} className="min-h-[32px] px-2.5 rounded-full bg-black/35 border border-white/10 text-[11px] font-bold flex items-center">{e}</li>)}</ol>
          <details><summary className="min-h-[48px] flex items-center text-xs font-black cursor-pointer">{VIDEO_ON_DEVICE_ROADMAP.objetivo}</summary>
            <p className="text-[11px] text-zinc-400 leading-relaxed">{VIDEO_ON_DEVICE_ROADMAP.hoje}</p>
            <div className="mt-2 rounded-xl bg-black/30 border border-white/10 p-2 flex flex-col gap-2">
              <p className="text-[11px] font-black">{WEBGPU_PROTOTYPE.titulo}</p>
              <p className="text-[11px] text-zinc-400 leading-relaxed">{WEBGPU_PROTOTYPE.aviso} {WEBGPU_PROTOTYPE.imagem}</p>
              {gpuCaps && <p className="text-[11px] text-zinc-300 leading-relaxed">WebGPU: {gpuCaps.adapter ? 'sim' : 'não'} — {gpuCaps.resumo}</p>}
              {gpuBusy && <p className="text-[11px] text-amber-200" role="status">{gpuBusy}</p>}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" disabled={!!gpuBusy} onClick={() => void testPhoneGpu()} className={`${btn} bg-white/10 disabled:opacity-50`}>🧪 Testar este telemóvel</button>
                <button type="button" disabled={!!gpuBusy} onClick={runPhonePrototype} className={`${btn} bg-violet-500 text-white disabled:opacity-50`}>▶ Tentar no processador</button>
              </div>
            </div></details>
          <button type="button" onClick={()=>{setPrompt(VIDEO_REAL_GENERATION.exemplo);setMode('texto');setPreset('equilibrado');setModelId('ecto-wan');setSeconds(5);setResolution('480p');}} className={`${btn} bg-white/10`}>🐱 Exemplo: gato a andar na rua</button>
        </section>
        <section aria-label="Preset rápido mobile" className="flex flex-col gap-2">
          <p className="text-[11px] text-zinc-400 leading-relaxed">{VIDEO_MOBILE_ADVANTAGE}</p>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Escolher preset de 1 toque">
          {VIDEO_PRESETS.map((x) => (
            <button key={x.id} type="button" aria-pressed={preset === x.id}
              onClick={() => { setPreset(x.id); setModelId(x.modelId); setSeconds(clampSeconds(x.modelId, x.seconds)); setResolution(x.resolution); setMsg(`${x.label}: ${x.hint} · ${x.estimativa}. Ainda não gera — guarda o pedido e toca Gerar.`); }}
              className={`min-h-[56px] rounded-2xl border px-2 text-xs font-black flex flex-col items-center justify-center gap-0.5 ${preset === x.id ? 'border-emerald-300/70 bg-emerald-500 text-zinc-950' : 'border-white/10 bg-white/5'}`}>
              <span>{x.label}</span><span className="text-[10px] font-bold opacity-80">{x.seconds}s · {x.resolution}</span>
            </button>
          ))}
          </div>
          <p className="text-[11px] text-zinc-400">{videoPreset(preset).hint} · estimativa honesta: {videoPreset(preset).estimativa} (quota grátis, sem créditos/marca de água).</p>
        </section>
        <section aria-label="Modelo" className="flex flex-col gap-2">
          <div className="grid grid-cols-2 min-[560px]:grid-cols-3 gap-2" role="group" aria-label="Escolher modelo">
          {VIDEO_MODELS.map((m, mi) => (
            <button key={m.id} type="button" onClick={() => { setModelId(m.id); setSeconds((x) => clampSeconds(m.id, x)); if (!m.resolutions.includes(resolution)) setResolution(m.resolutions[0]); }}
              aria-pressed={modelId === m.id}
              className={`min-h-[56px] min-w-0 rounded-2xl border px-3 py-2 text-sm font-black flex flex-col items-center justify-center gap-0.5 text-center break-words ${mi === VIDEO_MODELS.length - 1 ? 'col-span-2 min-[560px]:col-span-1' : ''} ${modelId === m.id ? 'border-violet-300/70 bg-violet-500 text-white' : 'border-white/10 bg-white/5'}`}>
              <span className="flex items-center justify-center gap-1.5 break-words">{modelId === m.id && <CheckCircle2 className="w-4 h-4 shrink-0" />}{m.name}</span>
              <span className="text-[10px] font-bold opacity-80">até {m.maxSeconds}s{m.imageToVideo ? ' · foto' : ' · só texto'}</span>
            </button>
          ))}
          </div>
          <p className="text-[10px] text-zinc-500">{VIDEO_MOBILE_LAYOUT_V382.modelos}</p>
          <details className="rounded-2xl bg-white/5 border border-white/10 px-3">
            <summary className="min-h-[48px] flex items-center text-[11px] font-bold text-zinc-300 cursor-pointer">{model.name}: {model.bestFor} Detalhes e licença</summary>
            <p className="text-[11px] text-zinc-400 pb-3 leading-relaxed">{model.engine} · {model.resolutions.join('/')} · {model.fps}fps. Licença: {model.license}. Limites: {model.limits}</p>
          </details>
        </section>

          </div>
        </details>

        <section aria-label="Rascunhos e fila de pedidos" data-rascunhos-compactos="videos-limpo-v476" className="order-[20] flex flex-col gap-2">
          <h3 className="text-sm font-black">Rascunhos / fila ({requests.length})</h3>
          <details data-videos-limpo="videos-limpo-v476" className="rounded-2xl border border-white/10 bg-white/[0.03] px-3">
            <summary className="min-h-[48px] flex items-center gap-2 text-xs font-black cursor-pointer list-none">🔑 Token Kaggle/Colab — um só para todos os pedidos</summary>
            <p className="pb-3 text-[11px] leading-relaxed text-zinc-400">O token é <b className="text-zinc-200">um só para todos os pedidos</b> — não é um por vídeo. Colas uma vez por sessão do Kaggle/Colab, ou guardas nos <b className="text-zinc-200">Kaggle Secrets (RENDER_TOKEN)</b> e nunca mais colas.</p>
          </details>
          {pendingReqs.length > 1 && <button type="button" onClick={downloadBatch} className="w-full min-h-[52px] rounded-xl bg-emerald-500 text-zinc-950 text-sm font-black">▶ Gerar todos ({pendingReqs.length}) numa sessão — token uma vez</button>}
          {requests.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-4 py-5 text-center" data-estado-vazio="videos-pedidos-v442">
              <p className="text-sm font-bold text-zinc-100">🎬 O teu primeiro vídeo começa aqui</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400 max-w-sm mx-auto">Escreve a cena (ou anexa uma foto), guarda o pedido e gera grátis no Kaggle/Colab — o clipe volta sozinho à Biblioteca pelo recetor. Nada gera sozinho nem gasta quota sem tocares.</p>
              <button type="button" onClick={() => document.getElementById('videos-compositor')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="mt-3 min-h-[48px] px-4 rounded-2xl bg-violet-500 text-white text-sm font-black">Criar o primeiro pedido</button>
            </div>
          )}
          {(showAllReqs ? requests : requests.slice(0, 5)).map((r) => (
            <article key={r.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
              <div className="flex gap-3">
                {referenceThumbFor(r, gallery) ? (
                  <img src={referenceThumbFor(r, gallery)} alt={`Referência: ${r.referenceName || r.prompt}`}
                    className="shrink-0 w-[72px] h-[72px] rounded-xl object-cover bg-black" />
                ) : (
                  <span className="shrink-0 w-[72px] h-[72px] rounded-xl bg-black/40 border border-white/10 flex flex-col items-center justify-center gap-1 text-zinc-500">
                    <ImageOff className="w-5 h-5" /><span className="text-[9px] font-bold text-center px-1">{r.referenceName ? 'Foto já não está na Galeria' : 'Sem foto de referência'}</span>
                  </span>
                )}
                <div className="min-w-0">
              <p className="text-sm font-bold">{r.prompt}</p>
              <p className="text-[11px] text-zinc-400 mt-0.5">{videoModeOf(r) === 'frames' ? '🎞️ Frame → Frame' : videoModeOf(r) === 'imagem' ? '🖼️ Imagem → Vídeo' : '✍️ Texto → Vídeo'} · {videoModel(r.modelId).name} · {r.seconds}s · {r.resolution}{r.referenceName ? ` · ref: ${r.referenceName}` : ''}</p>
              <p className="mt-1.5"><span className={`inline-flex min-h-[28px] items-center px-2.5 rounded-full text-[11px] font-black ${r.status === 'fila' ? 'bg-amber-400/20 text-amber-200' : r.status === 'pronto' ? 'bg-emerald-400/20 text-emerald-200' : 'bg-sky-400/20 text-sky-200'}`}>{deriveVideoRequestState(r, now).label}</span>
              <span className="text-[11px] text-zinc-500 ml-2">{deriveVideoRequestState(r, now).hint} · criado {videoWaitLabel(r.createdAt, now)}{r.status!=='pronto' ? ' · não está a gerar sozinho' : ''} · {estimateVideoMinutes(r.modelId, r.seconds, r.resolution).label}</span></p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                <button type="button" onClick={() => generateNow(r)} className={`${chip} bg-emerald-500 text-zinc-950`}>▶ Gerar no Kaggle/Colab</button>
                <button type="button" onClick={() => downloadNotebook(r)} className={`${chip} bg-violet-500 text-white`}><BookOpen className="w-4 h-4" /> Notebook pronto</button>
                <button type="button" onClick={() => downloadPackage(r)} className={`${chip} bg-white/10`}><Download className="w-4 h-4" /> Pacote JSON</button>
                <button type="button" onClick={() => { void navigator.clipboard?.writeText(videoRequestPackage(r)); setMsg('📋 Pacote copiado.'); }} className={`${chip} bg-white/10`}><Copy className="w-4 h-4" /> Copiar pacote</button>
                <button type="button" aria-label="Apagar pedido" onClick={() => persistReq(requests.filter((x) => x.id !== r.id))} className={`${chip} bg-red-500/15 text-red-200`}><Trash2 className="w-4 h-4" /> Apagar</button>
              </div>
            </article>
          ))}
          {requests.length > 5 && (
            <button type="button" onClick={() => setShowAllReqs((v) => !v)} className={`${btn} bg-white/10`}>
              {showAllReqs ? 'Mostrar só os 5 recentes' : `Ver todos os pedidos (${requests.length})`}
            </button>
          )}
        </section>

        </>}
        {area === 'biblioteca' && <>
        <section aria-label="Trazer clipe" className="order-[21] rounded-2xl border border-white/10 bg-white/5 p-3 flex flex-col gap-2">
          <h3 className="text-sm font-black flex items-center gap-2"><Film className="w-4 h-4" /> Trazer o clipe gerado</h3>
          <div className="flex flex-col sm:flex-row gap-2">
            <input value={clipUrl} onChange={(e) => setClipUrl(e.target.value)} placeholder="Link do clipe (mp4/webm)"
              className="flex-1 min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-base" />
            <button type="button" disabled={!/^https?:\/\//.test(clipUrl.trim())}
              onClick={() => { addClip(clipUrl.trim(), ''); setClipUrl(''); }}
              className={`${btn} bg-emerald-500 text-zinc-950 disabled:opacity-40`}>Guardar link</button>
            <button type="button" onClick={() => fileRef.current?.click()} className={`${btn} bg-white/10`}>
              <Upload className="w-4 h-4" /> Ficheiro
            </button>
            <input ref={fileRef} type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden"
              onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
        </section>

        <section aria-label="Biblioteca de vídeos gerados" data-biblioteca-compacta="videos-limpo-v476" className="order-[20] flex flex-col gap-2">
          <h3 className="text-sm font-black">Biblioteca de vídeos ({clips.length})</h3>
          <p className="text-[11px] text-zinc-400">Treino local: 👍 {training.bons} bons · 👎 {training.maus} a evitar · {training.porValidar} por validar. Tudo dentro da app, sem gastar Google.</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar biblioteca">
            {VIDEO_LIBRARY_FILTERS.map((f) => (
              <button key={f.id} type="button" aria-pressed={libFilter === f.id} onClick={() => setLibFilter(f.id)}
                className={`${chip} ${libFilter === f.id ? 'bg-emerald-500 text-zinc-950' : 'bg-white/10'}`}>{f.label} ({filterVideoClips(clips, f.id).length})</button>
            ))}
          </div>
          {selected.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-2" role="status">
              <span className="text-xs font-black px-1">{selected.length} selecionado(s)</span>
              <button type="button" onClick={() => bulkVote('fixe')} className={`${chip} bg-emerald-500 text-zinc-950`}><ThumbsUp className="w-4 h-4" /> Fixe</button>
              <button type="button" onClick={() => bulkVote('nao-fixe')} className={`${chip} bg-red-500 text-white`}><ThumbsDown className="w-4 h-4" /> Não fixe</button>
              <button type="button" onClick={() => { persistSeq([...sequence, ...selected].slice(0, 40)); setMsg('🎞️ Selecionados juntos na sequência.'); setSelected([]); }} className={`${chip} bg-violet-500/25`}><ListVideo className="w-4 h-4" /> Sequência</button>
              <button type="button" onClick={bulkDelete} className={`${chip} bg-red-500/15 text-red-200`}><Trash2 className="w-4 h-4" /> Apagar</button>
              <button type="button" onClick={() => setSelected([])} className={`${chip} bg-white/10`}>Limpar</button>
            </div>
          )}
          {clips.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-4 py-5 text-center" data-estado-vazio="videos-biblioteca-v442">
              <p className="text-sm font-bold text-zinc-100">📚 Biblioteca vazia — por enquanto</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400 max-w-sm mx-auto">Os clipes gerados aparecem aqui para validares Fixe/Não fixe. Os Fixe ficam protegidos e nunca são apagados automaticamente.</p>
              <button type="button" onClick={() => setArea('rascunhos')} className="mt-3 min-h-[48px] px-4 rounded-2xl bg-emerald-500 text-zinc-950 text-sm font-black">Criar o primeiro pedido</button>
            </div>
          )}
          {clips.length > 0 && shownClips.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-4 py-4 text-center" data-estado-vazio="videos-filtro-v442">
              <p className="text-xs text-zinc-300">Nenhum clipe neste filtro — os teus {clips.length} clipe(s) continuam guardados.</p>
              <button type="button" onClick={() => setLibFilter('todos')} className="mt-2 min-h-[44px] px-4 rounded-xl bg-white/10 text-xs font-bold text-zinc-100">Ver todos os clipes</button>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {(showAllClips ? shownClips : shownClips.slice(0, 6)).map((c) => (
              <article key={c.id} className={`rounded-3xl border bg-white/5 p-2.5 ${c.feedback === 'fixe' ? 'border-emerald-400/50' : c.feedback === 'nao-fixe' ? 'border-red-400/40' : 'border-white/10'}`}>
                <video src={c.url} controls playsInline preload="metadata" className="w-full max-h-64 rounded-xl bg-black" />
                <p className="text-xs font-bold mt-2">{c.title}</p>
                {c.extendsClipId && <p className="text-[11px] text-lime-300">⏩ Cena {c.sceneNumber || 2} — continua «{c.extendFromTitle || 'clipe anterior'}» (cadeia ligada)</p>}
                <p className="text-[11px] text-zinc-400">{videoModeOf(c) === 'frames' ? '🎞️ Frame → Frame' : videoModeOf(c) === 'imagem' ? '🖼️ Imagem → Vídeo' : '✍️ Texto → Vídeo'} · {videoModel(c.modelId).name} · {c.seconds}s{c.feedback ? ` · ${c.feedback === 'fixe' ? '👍 Fixe' : '👎 Não fixe'}` : ''} · {c.url.startsWith('data:') ? formatBytes(c.sizeBytes ?? 0) : 'link (sem memória)'}</p>
                {(c.referenceName || referenceThumbFor(c, gallery)) && (
                  <p className="flex items-center gap-2 mt-1.5 text-[11px] text-zinc-400">
                    {referenceThumbFor(c, gallery)
                      ? <img src={referenceThumbFor(c, gallery)} alt={`Referência: ${c.referenceName || c.title}`} className="w-10 h-10 rounded-lg object-cover bg-black" />
                      : <ImageOff className="w-4 h-4 text-zinc-500" />}
                    <span>Referência: {c.referenceName || 'sem nome'}{c.characterRefs?.length ? ` · 🎭 ${c.characterRefs.map((x) => `@${x.handle} (${x.roles.join(', ')})`).join(' + ')}` : ''}</span>
                  </p>
                )}
                <div className="flex flex-wrap gap-2 mt-2">
                  <button type="button" aria-pressed={selected.includes(c.id)} onClick={() => toggleSel(c.id)} className={`${chip} ${selected.includes(c.id) ? 'bg-emerald-500 text-zinc-950' : 'bg-white/10'}`}>{selected.includes(c.id) ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />} Selecionar</button>
                  <button type="button" onClick={() => vote(c, 'fixe')} className={`${chip} ${c.feedback === 'fixe' ? 'bg-emerald-500 text-zinc-950' : 'bg-white/10'}`}><ThumbsUp className="w-4 h-4" /> Fixe</button>
                  <button type="button" onClick={() => vote(c, 'nao-fixe')} className={`${chip} ${c.feedback === 'nao-fixe' ? 'bg-red-500 text-white' : 'bg-white/10'}`}><ThumbsDown className="w-4 h-4" /> Não fixe</button>
                  <button type="button" data-estender-botao="estender-video-v477" onClick={() => void startExtend(c)} className={`${chip} bg-lime-400 text-zinc-950 font-black`}>⏩ Estender</button>
                  {c.extendsClipId && clips.some((x) => x.id === c.extendsClipId) && (
                    <button type="button" disabled={!!joinBusy} onClick={() => void joinScenes(c)} className={`${chip} bg-violet-500/25 disabled:opacity-50`}>{joinBusy === c.id ? 'A juntar…' : '🎞️ Juntar cenas'}</button>
                  )}
                  <a href={c.url} download={`${c.title.slice(0, 40) || 'clipe'}.mp4`} className={`${chip} bg-white/10`}>⬇ Descarregar</a>
                  <button type="button" onClick={() => { const share = navigator.share?.bind(navigator); if (share) void share({ title: c.title, text: c.prompt, url: c.url.startsWith('http') ? c.url : undefined }).catch(() => {}); else { void navigator.clipboard?.writeText(c.url.startsWith('http') ? c.url : c.title); setMsg('📋 Sem partilha neste browser — copiei o link/título. Descarrega o clipe para partilhar o ficheiro.'); } }} className={`${chip} bg-white/10`}>↗ Partilhar</button>
                  <button type="button" data-acabamento-botao="cinco-blocos-v478" onClick={() => finishClip(c, 'melhorar-qualidade')} className={`${chip} bg-lime-400/20 text-lime-200`}>✨ Melhorar qualidade</button>
                  <button type="button" data-acabamento-botao="cinco-blocos-v478" onClick={() => finishClip(c, 'legendas')} className={`${chip} bg-white/10`}>💬 Legendas</button>
                  <button type="button" data-acabamento-botao="cinco-blocos-v478" onClick={() => finishClip(c, 'remover-fundo')} className={`${chip} bg-white/10`}>🪄 Remover fundo</button>
                  <button type="button" onClick={() => persistSeq([...sequence, c.id].slice(0, 40))} className={`${chip} bg-violet-500/20`}><ListVideo className="w-4 h-4" /> Sequência</button>
                  <button type="button" aria-label="Apagar clipe" onClick={() => {
                    const del = () => { persistClips(clips.filter((x) => x.id !== c.id)); persistSeq(sequence.filter((id) => id !== c.id)); };
                    if (c.feedback === 'fixe') setPending({ title: 'Apagar clipe Fixe?', message: `«${c.title}» está marcado Fixe e protegido da limpeza automática. Apagar mesmo assim?`, confirmLabel: 'Apagar Fixe', onConfirm: del });
                    else del();
                  }} className={`${chip} bg-red-500/15 text-red-200`}><Trash2 className="w-4 h-4" /></button>
                </div>
              </article>
            ))}
          </div>
          {shownClips.length > 6 && (
            <button type="button" onClick={() => setShowAllClips((v) => !v)} className={`${btn} bg-white/10`}>
              {showAllClips ? 'Mostrar só os 6 recentes' : `Ver todos os clipes (${shownClips.length})`}
            </button>
          )}
        </section>

        <details data-videos-limpo="videos-limpo-v476" className="order-[31] rounded-2xl border border-white/10 bg-white/[0.03] px-3">
          <summary className="min-h-[52px] flex items-center gap-2 text-sm font-black cursor-pointer list-none">🎞️ Sequência — {seqClips.length} clipe(s), ≈{sequenceTotalSeconds(clips, sequence)}s</summary>
          <div className="pb-3">
        <section aria-label="Sequência" className="rounded-2xl border border-white/10 bg-white/5 p-3 flex flex-col gap-2">
          <p className="text-[11px] text-zinc-400">Junta clipes validados: 6×5s ≈ 30s com a mesma personagem/referência.</p>
          <div className="h-2.5 rounded-full bg-black/40 overflow-hidden" role="progressbar" aria-valuenow={Math.min(30, sequenceTotalSeconds(clips, sequence))} aria-valuemin={0} aria-valuemax={30} aria-label="Progresso para 30 segundos">
            <div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-emerald-400" style={{ width: `${Math.min(100, sequenceTotalSeconds(clips, sequence) / 30 * 100)}%` }} />
          </div>
          {seqClips[playingSeq] && (
            <video key={seqClips[playingSeq].id + playingSeq} src={seqClips[playingSeq].url} controls autoPlay playsInline
              onEnded={() => setPlayingSeq((i) => Math.min(i + 1, seqClips.length - 1))}
              className="w-full max-h-72 rounded-xl bg-black" />
          )}
          {seqClips.map((c, i) => (
            <div key={`${c.id}-${i}`} className="flex items-center gap-2">
              <button type="button" onClick={() => setPlayingSeq(i)} className="flex-1 min-h-[48px] text-left rounded-xl bg-black/30 px-3 text-xs font-bold truncate">
                {i + 1}. {c.title} ({c.seconds}s)
              </button>
              <button type="button" aria-label="Subir" onClick={() => moveSeq(i, -1)} className="min-h-[48px] min-w-[48px] rounded-xl bg-white/10">↑</button>
              <button type="button" aria-label="Descer" onClick={() => moveSeq(i, 1)} className="min-h-[48px] min-w-[48px] rounded-xl bg-white/10">↓</button>
              <button type="button" aria-label="Tirar da sequência" onClick={() => persistSeq(sequence.filter((_, j) => j !== i))} className="min-h-[48px] min-w-[48px] rounded-xl bg-red-500/15 text-red-200">✕</button>
            </div>
          ))}
        </section>
          </div>
        </details>
        </>}
      </div>
{guideReq && (() => { const guide = videoGenerateGuide(guideReq); const steps = guideWhere === 'kaggle' ? guide.kaggle : guide.colab; return (
        <section aria-label="Folha de passos para gerar" className="fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] overflow-y-auto rounded-t-3xl border border-violet-400/40 bg-zinc-950 p-4 pb-8 shadow-2xl">
          <div className="max-w-[880px] mx-auto flex flex-col gap-3">
            <div className="flex items-start gap-2">
              <h3 className="flex-1 text-base font-black break-words">▶ {guide.titulo}</h3>
              <button type="button" aria-label="Fechar folha de passos" onClick={() => setGuideReq(null)} className="min-h-[48px] min-w-[48px] rounded-full bg-white/10 shrink-0">✕</button>
            </div>
            <p className="text-xs text-zinc-300 break-words">Notebook: <b>{guide.ficheiro}</b>. Escolhe onde gerar — a app não entra na tua conta; tu fazes login e corres lá.</p>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Escolher Kaggle ou Colab">
              <button type="button" aria-pressed={guideWhere === 'kaggle'} onClick={() => setGuideWhere('kaggle')} className={`${btn} ${guideWhere === 'kaggle' ? 'bg-emerald-500 text-zinc-950' : 'bg-white/10'}`}>Kaggle</button>
              <button type="button" aria-pressed={guideWhere === 'colab'} onClick={() => setGuideWhere('colab')} className={`${btn} ${guideWhere === 'colab' ? 'bg-emerald-500 text-zinc-950' : 'bg-white/10'}`}>Colab</button>
            </div>
            <ol className="grid gap-2" aria-label={`Passos ${guideWhere === 'kaggle' ? 'Kaggle' : 'Colab'}`}>
              {steps.map((step, i) => (
                <li key={step} className="flex gap-2.5 rounded-2xl bg-white/5 border border-white/10 px-3 py-2.5">
                  <span className="shrink-0 w-7 h-7 rounded-full bg-emerald-500/25 text-emerald-100 text-xs font-black flex items-center justify-center">{i + 1}</span>
                  <span className="text-xs text-zinc-200 leading-relaxed break-words">{step}</span>
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => startGenerate(guideReq, guideWhere)} className={`${btn} bg-emerald-500 text-zinc-950`}>
              <Download className="w-4 h-4" /> Descarregar {guide.ficheiro} e abrir {guideWhere === 'kaggle' ? 'Kaggle' : 'Colab'}
            </button>
            <button type="button" onClick={() => { setGuideReq(null); setArea('biblioteca'); }} className={`${btn} bg-white/10`}>
              Já tenho o clipe.mp4 — importar na Biblioteca
            </button>
          </div>
        </section>); })()}
      <ConfirmDialog open={!!pending} title={pending?.title || ''} message={pending?.message || ''}
        detail={pending?.detail} confirmLabel={pending?.confirmLabel}
        onConfirm={() => { const p = pending; setPending(null); p?.onConfirm(); }}
        onCancel={() => { const p = pending; setPending(null); p?.onCancel?.(); }} />
    </div>
  );
}
