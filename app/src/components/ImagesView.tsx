import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Download,
  Paperclip,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AppSettings, GalleryItem, ImageGenerationMode, Project } from '../types/spaceMemory';
import { getMetaImageBudget, metaImageBudgetLabel } from '../services/metaImageBudget';
import { FREE_DATASET_CATALOG, searchOpenverseFreeImages } from '../services/distillation';
import { searchLicensedImages, triggerUnsplashDownload, STOCK_IMAGE_SOURCES, STOCK_SOURCE_INFO, type LicensedImageResult, type LicensedImageSource } from '../services/imageWebSearch';
import { DrawingStudio, type DrawingSavePayload, type TraceFeedback } from './DrawingStudio';
import { PROMPT_IDEAS, PROMPT_IDEA_CATEGORIES, loadPromptIdeaFeedback, savePromptIdeaFeedback, type PromptIdeaFeedback } from '../services/promptIdeas';
import { PROMPT_TEMPLATES, templateVariables, fillTemplate, loadCustomPromptTemplates, saveCustomPromptTemplates, type PromptTemplate } from '../services/studioTemplates';
import { parseNaturalEdit, applyNaturalEdit } from '../services/naturalEdit';
import { buildProjectIdeas, buildEditSuggestions } from '../services/projectIdeas';
import { ConfirmDialog } from './ConfirmDialog'; // popup-apagar-profissional-v160
import { HarnessPanel } from './HarnessPanel'; // harness-variantes-licao-v370
import BeforeAfterCompare, { ExactDownloadButtons } from './BeforeAfterCompare'; // antes-depois-download-exato-v182
import { downloadExactImage, downloadSvgExact } from '../services/exactImage'; // antes-depois-download-exato-v182
import { displayGalleryTitle } from '../services/galleryTitle'; // v253 titulo PT
import { attachGlbSource, glbPreflightSummary, parseGlb, preflightGlb } from '../services/gameStudioAi'; // ai-sandbox-compilar-testar-v198 threejs-glb-texturas-skinning-v208
import { PENDING_GLB_KEY } from '../services/aiSandbox'; // ai-sandbox-compilar-testar-v198
import { inspectUpload } from '../services/uploadGuard';
import { GALLERY_ALBUMS, inAlbum, type GalleryAlbum } from '../services/designSystem';
import { ImageStudioSd } from './ImageStudioSd'; // estudio-imagem-sd-v385
import { importImageInbox } from '../services/imageInbox'; // galeria-selecionar-autoimport-v415
import { buildSdxlImproveRequest, enqueueImageRequest, isSdxlGalleryItem, queueHonestNote } from '../services/imageQueue'; // sdxl-galeria-melhorar-v427
import { imageGenerationOn, IMAGE_GENERATION_OFF_NOTE } from '../services/imageReferenceMode'; // interruptor-imagem-v444
import { getImageReports, reportGalleryImage } from '../services/contentSafetyV458'; // filtro-conteudo-v458 denuncia
import { loadCharacters, CHARACTERS_EVENT } from '../services/charactersV475'; // personagens-opsis-leve-v475
import { emptyAlbumNote } from '../services/mobileUx'; // ux-telemovel-ecra-pequeno-v349 // v330 álbuns automáticos // bloqueio-apk-executaveis-uploads-sandbox-v244

interface ImagesViewProps {
  projects: Project[];
  activeProject: Project;
  gallery: GalleryItem[];
  settings: AppSettings;
  highlightedId: string | null;
  isGenerating: boolean;
  progressText: string;
  errorState: { message: string; details: string[]; prompt: string; mode: ImageGenerationMode } | null;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string) => void;
  onRenameProject: (id: string, name: string) => void;
  onRenameItem?: (id: string, name: string) => void;
  onImportFiles: (files: File[]) => void;
  onImportGalleryItems?: (items: GalleryItem[]) => void;
  onGenerate: (prompt: string, mode: ImageGenerationMode, referenceDataUrl?: string) => void;
  onCancelGenerate?: () => void;
  onEditItem: (item: GalleryItem) => void;
  onLearnItem?: (item: GalleryItem) => void | Promise<void>;
  onDeleteItem: (id: string) => void;
  onDeleteItems?: (ids: string[]) => void; // v415 apagar selecionadas em massa
  onClearError: () => void;
  onUpdateFeedback?: (id: string, feedback: 'ok' | 'nok') => void;
  onValidateVision?: (item: GalleryItem, right: string[], wrong: string[], note: string) => void;
  onCaptchaAnnotate?: (item: GalleryItem, ann: NonNullable<GalleryItem['captchaAnnotations']>[number]) => void;
  onTogglePin?: (id: string) => void;
  onSaveDrawing?: (p: DrawingSavePayload) => void;
  onDrawingFeedback?: (f: TraceFeedback) => void; // feedback-trace-v157
  onSwipeFeedback?: (item: GalleryItem, ok: boolean, why: string) => void;
  onDeleteProject?: (id: string) => void;
  onMoveItemToProject?: (itemId: string, projectId: string) => void;
  onNaturalEdit?: (item: GalleryItem, editedUrl: string, prompt: string, actions: string[]) => void;
  onEditFeedback?: (item: GalleryItem, ok: boolean, note: string) => void;
  onOpenGameStudio?: () => void;
  onImproveSdPrompt?: (pt: string) => Promise<{ text: string; label: string } | null>; // sd-prompt-pt-en-v386
  onSendImageToChat?: (item: GalleryItem) => void; // v393
  openDrawingSignal?: number; // v331 // ai-sandbox-compilar-testar-v198
}

export const ImagesView: React.FC<ImagesViewProps> = ({
  projects,
  activeProject,
  gallery,
  settings,
  highlightedId,
  isGenerating,
  progressText,
  errorState,
  onSelectProject,
  onCreateProject,
  onRenameProject,
  onRenameItem,
  onImportFiles,
  onImportGalleryItems,
  onGenerate,
  onCancelGenerate,
  onEditItem,
  onLearnItem,
  onDeleteItem,
  onDeleteItems,
  onClearError,
  onUpdateFeedback,
  onValidateVision,
  onCaptchaAnnotate,
  onTogglePin,
  onSaveDrawing,
  onDrawingFeedback,
  onSwipeFeedback,
  onDeleteProject,
  onOpenGameStudio,
  openDrawingSignal,
  onImproveSdPrompt,
  onSendImageToChat,
  onMoveItemToProject,
  onNaturalEdit,
  onEditFeedback,
}) => {
  const [prompt, setPrompt] = useState('');
  const [characters, setCharacters] = useState(() => loadCharacters()); // personagens-opsis-leve-v475
  useEffect(() => { const sync = () => setCharacters(loadCharacters()); window.addEventListener(CHARACTERS_EVENT, sync); return () => window.removeEventListener(CHARACTERS_EVENT, sync); }, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllProjects, setShowAllProjects] = useState(false);
  const [newProjOpen, setNewProjOpen] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameText, setRenameText] = useState('');
  const [renameItemId, setRenameItemId] = useState<string | null>(null);
  const [renameItemText, setRenameItemText] = useState('');
  const [searchOpen, setSearchOpen] = useState(false); // v445 gerar primeiro, galeria a um toque
  const [sdSubmitSignal, setSdSubmitSignal] = useState(0); // v388 Enter do compositor único SD
  const [referenceImage, setReferenceImage] = useState<{ name: string; dataUrl: string } | null>(null);
  const [ideasOpen, setIdeasOpen] = useState(false);
  const [datasetOpen, setDatasetOpen] = useState(false);
  const [datasetQuery, setDatasetQuery] = useState('cat');
  const [datasetBusy, setDatasetBusy] = useState(false);
  const [datasetNotice, setDatasetNotice] = useState('');
  const [webOpen, setWebOpen] = useState(false);
  const [webQuery, setWebQuery] = useState('');
  const [webSources, setWebSources] = useState<LicensedImageSource[]>(() => [
    'Openverse', 'Wikimedia Commons',
    ...(settings.pexelsKey?.trim() ? ['Pexels' as const] : []),
    ...(settings.pixabayKey?.trim() ? ['Pixabay' as const] : []),
    ...(settings.unsplashKey?.trim() ? ['Unsplash' as const] : []),
  ]);
  const [webBusy, setWebBusy] = useState(false);
  const [webResults, setWebResults] = useState<LicensedImageResult[]>([]);
  const [webSelected, setWebSelected] = useState<string[]>([]);
  const [webNotice, setWebNotice] = useState('');
  const [captcha, setCaptcha] = useState<Record<string,{x:number;y:number;label:string;guess:string}>>({});
  const [validation, setValidation] = useState<Record<string,{right:string[];wrong:string[];note:string}>>({});
  const [ideaCategory, setIdeaCategory] = useState('Todas');
  const [ideaFeedback, setIdeaFeedback] = useState<PromptIdeaFeedback>(() => loadPromptIdeaFeedback());
  const visibleIdeas = PROMPT_IDEAS.filter((idea) => ideaCategory === 'Todas' || idea.category === ideaCategory).slice(0, 30);
  const [moreOpen, setMoreOpen] = useState(false);
  const [studio, setStudio] = useState<{ traceUrl?: string; prompt?: string } | null>(null);
  useEffect(() => { if (openDrawingSignal) setStudio({}); }, [openDrawingSignal]); // v331 chat abre desenho
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewedIds, setReviewedIds] = useState<string[]>([]);
  const [dragX, setDragX] = useState(0);
  const dragStart = useRef<number | null>(null);
  const [whyFor, setWhyFor] = useState<GalleryItem | null>(null);
  const [whyChips, setWhyChips] = useState<string[]>([]);
  const [whyText, setWhyText] = useState('');
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [customTemplates, setCustomTemplates] = useState<PromptTemplate[]>(() => loadCustomPromptTemplates());
  const [templateValues, setTemplateValues] = useState<Record<string, string>>({});
  const [activeTemplate, setActiveTemplate] = useState<PromptTemplate | null>(null);
  const [dragItemId, setDragItemId] = useState<string | null>(null);
  const [moveMenuFor, setMoveMenuFor] = useState<string | null>(null); // mover-pasta-touch: menu tocável (drag HTML5 não funciona no telemóvel)
  const [imgRatios, setImgRatios] = useState<Record<string, number>>({}); // captcha: proporção real p/ coordenadas na imagem, não na caixa
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({}); // v263 imagem partida/expirada
  const [dropFolderId, setDropFolderId] = useState<string | null>(null);
  const [folderNotice, setFolderNotice] = useState('');
  const [learningIds, setLearningIds] = useState<string[]>([]); // aprender-v155 estado do botão
  // galeria-selecionar-autoimport-v415: selecionar várias/todas e apagar
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inboxNotice, setInboxNotice] = useState('');
  const [sdxlBusyId, setSdxlBusyId] = useState<string | null>(null); // v427
  const inboxBusyRef = useRef(false);
  const galleryRef = useRef(gallery); galleryRef.current = gallery;
  const toggleSelected = (id: string) => setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  const exitSelect = () => { setSelectMode(false); setSelectedIds([]); };
  // v415 auto-import: abrir a Galeria traz as imagens Kaggle da caixa Render
  // sozinho (antes só o botão manual da comparação). Repete a cada 30s e
  // ao voltar ao separador; sem token/URL não faz nada; erro avisa 1 vez.
  const checkImageInbox = async (manual = false) => {
    if (inboxBusyRef.current) return;
    if (!settings.renderApiUrl?.trim() || !settings.renderToken?.trim()) {
      if (manual) setInboxNotice('⚠️ Recetor sem URL/token nas Definições — cola o RENDER_TOKEN para as imagens Kaggle chegarem sozinhas.');
      return;
    }
    inboxBusyRef.current = true;
    try {
      const items = await importImageInbox(
        { serverUrl: settings.renderApiUrl, token: settings.renderToken },
        activeProject.id, galleryRef.current.map((g) => g.id));
      if (items.length) {
        onImportGalleryItems?.(items);
        setInboxNotice(`📥 ${items.length} imagem(ns) Kaggle chegou(aram) sozinha(s) à Galeria. Valida Fixe/Não fixe.`);
      } else if (manual) setInboxNotice('📭 Caixa do recetor vazia — ainda nenhuma imagem Kaggle nova.');
    } catch (e) {
      if (manual) setInboxNotice(`⚠️ Não consegui falar com o recetor (${e instanceof Error ? e.message : 'erro'}). Servidor a acordar? Tenta outra vez daqui a 1 min.`);
    } finally { inboxBusyRef.current = false; }
  };
  const checkInboxRef = useRef(checkImageInbox); checkInboxRef.current = checkImageInbox;
  useEffect(() => {
    void checkInboxRef.current();
    const t = setInterval(() => { if (!document.hidden) void checkInboxRef.current(); }, 30000);
    const onVis = () => { if (!document.hidden) void checkInboxRef.current(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', onVis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('focus', onVis); };
  }, []);
  // sdxl-galeria-melhorar-v427: empurrão intermédio — nova geração SDXL a
  // partir do prompt/metadados; original intacta, resultado ligado a ela.
  const improveWithSdxl = async (item: GalleryItem) => {
    if (!imageGenerationOn(settings)) { setFolderNotice(IMAGE_GENERATION_OFF_NOTE); return; } // interruptor-imagem-v444
    if (sdxlBusyId) return;
    setSdxlBusyId(item.id);
    try {
      const queued = await enqueueImageRequest(
        { serverUrl: settings.renderApiUrl, token: settings.renderToken },
        buildSdxlImproveRequest(item));
      setFolderNotice(queued
        ? '🎓 Melhorar com SDXL: pedido na fila Kaggle. A original fica intacta; a melhoria volta sozinha à Galeria ligada a ela (nova geração do prompt, não edição de píxeis).'
        : queueHonestNote('not-configured'));
    } catch (e) {
      setFolderNotice(queueHonestNote('error', e instanceof Error ? e.message : 'erro'));
    } finally { setSdxlBusyId(null); }
  };
  // popup-apagar-profissional-v160: nada do confirm feio do navegador.
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: 'item'; id: string; name: string }
    | { kind: 'project'; id: string; name: string; count: number }
    | { kind: 'bulk'; ids: string[]; count: number }
    | null
  >(null);
  const [editPrompt, setEditPrompt] = useState<Record<string, string>>({});
  const [reportedIds, setReportedIds] = useState<string[]>(() => getImageReports().map((r) => r.imageId)); // filtro-conteudo-v458
  const [album, setAlbum] = useState<GalleryAlbum>('todas'); // v330
  const [editBusy, setEditBusy] = useState<string | null>(null);
  const [editNotice, setEditNotice] = useState<Record<string, string>>({});
  const [editWhy, setEditWhy] = useState<Record<string, string>>({});
  const [projectIdeasOpen, setProjectIdeasOpen] = useState(false);
  const projectIdeas = buildProjectIdeas(gallery, projects);
  const webPanelRef = useRef<HTMLElement>(null);
  const webResultsRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const folderItems = gallery.filter((g) => (g.projectId || 'geral') === activeProject.id);
  // v263 galeria "partida": pasta ativa vazia (ex.: Jogo 3D) escondia todas
  // as imagens. Sem pesquisa, pasta vazia + galeria com itens = mostrar tudo.
  const emptyFolderFallback = !showAllProjects && folderItems.length === 0 && gallery.length > 0;
  const projectFiltered = showAllProjects || emptyFolderFallback ? gallery : folderItems;

  // v134: pesquisa DENTRO da app procura em TODOS os projetos/espaços, por
  // nome dado pelo João, título da visão/fonte, projeto, tags e objetos.
  const normSearch = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const filtered = searchQuery.trim()
    ? gallery.filter((g) => normSearch([
        g.name, g.visionTitle, g.meaning, g.prompt, g.description, g.recreationPrompt, g.style, g.context,
        g.creator, g.license, g.attribution, g.provider, g.originalFileName,
        projects.find((pr) => pr.id === (g.projectId || 'geral'))?.name,
        ...(g.tags || []), ...(g.objects || []), ...(g.colors || []),
      ].filter(Boolean).join(' ')).includes(normSearch(searchQuery.trim())))
    : projectFiltered;

  const albumFiltered = filtered.filter((i) => inAlbum(i, album)); // v330
  const ordered = highlightedId
    ? [
        ...albumFiltered.filter((i) => i.id === highlightedId),
        ...albumFiltered.filter((i) => i.id !== highlightedId),
      ]
    : albumFiltered;

  const handleAttachRef = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const scan = await inspectUpload(file, 'image'); if (!scan.ok) { setFolderNotice(`⚠️ ${scan.reason}`); e.target.value=''; return; }
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });
    setReferenceImage({ name: file.name, dataUrl });
    e.target.value = '';
  };

  const handleImportChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      onImportFiles(files);
    }
    e.target.value = '';
  };

  const handleExportItem = (item: GalleryItem) => {
    if (item.svgCode) {
      try { const f = downloadSvgExact(item.svgCode, item.name || item.visionTitle || item.id); setFolderNotice(`⬇️ Exportado exatamente: ${f}`); }
      catch (e) { setFolderNotice(`⚠️ Exportação falhou: ${e instanceof Error ? e.message : 'SVG inválido — nada descarregado.'}`); }
      return;
    }
    // v253 falha de exportacao visivel (nunca abrir separador em silencio)
    void downloadExactImage(item.imageUrl, displayGalleryTitle(item.name || item.visionTitle || item.prompt, item.provider), 'png')
      .then((f) => setFolderNotice(`⬇️ Exportado exatamente como guardado: ${f}`))
      .catch((e) => setFolderNotice(`⚠️ Exportação falhou: ${e instanceof Error ? e.message : 'não consegui ler a imagem.'} Tenta Guardar no editor ou exporta um backup.`));
  };

  const webResultToGalleryItem = (r: LicensedImageResult): GalleryItem => ({
    id: `img_web_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    projectId: activeProject.id, prompt: r.title, name: displayGalleryTitle(r.title, r.source || 'web'), mode: 'real',
    provider: `${r.source} · ${r.license}`, imageUrl: r.imageUrl, createdAt: Date.now(),
    width: r.width || 512, height: r.height || 512, sourceKind: 'imported', tags: r.tags,
    description: r.attribution, context: r.trainingExcluded ? `Banco de imagens ${r.source} (uso pessoal/edição; fora de dataset/treino IA): ${r.attribution}` : `Pesquisa web licenciada (${r.source}): ${r.attribution}`,
    sourceUrl: r.sourceUrl, creator: r.creator, license: r.license, attribution: r.attribution,
    // v130: bancos stock servem para usar/editar/desenhar; termos restringem treino IA.
    learningStatus: r.trainingExcluded ? undefined : 'pending',
    trainingExcluded: r.trainingExcluded || undefined,
  });
  const importWebResults = (list: LicensedImageResult[]) => {
    const fresh = list.filter((r) => !gallery.some((g) => g.sourceUrl && g.sourceUrl === r.sourceUrl));
    if (!fresh.length) { setWebNotice('Essas imagens já estão na tua biblioteca.'); return []; }
    const items = fresh.map(webResultToGalleryItem);
    for (const r of fresh) if (r.downloadTriggerUrl) void triggerUnsplashDownload(r.downloadTriggerUrl, settings.unsplashKey || '');
    onImportGalleryItems?.(items);
    setWebSelected([]);
    setWebNotice(`${items.length} imagem(ns) importada(s) para “${activeProject.name}” com atribuição.${fresh.some((r) => r.trainingExcluded) ? ' Bancos stock ficam fora de dataset/treino IA (termos da fonte); CC a visão aprende.' : ' A visão vai aprender (dataset/Kaggle).'}`);
    return items;
  };
  const runWebSearch = async () => {
    const q = webQuery.trim();
    if (!q || webBusy) return;
    // v135: limpar já os resultados antigos (nada de gatos atrás do "carro")
    // e não tentar bancos stock sem chave (erros longos escondiam resultados).
    setWebResults([]); setWebSelected([]);
    const keyOf = (src: LicensedImageSource) => ({ Pexels: settings.pexelsKey, Pixabay: settings.pixabayKey, Unsplash: settings.unsplashKey } as Record<string, string>)[src]?.trim();
    const effective = webSources.filter((src) => !STOCK_IMAGE_SOURCES.includes(src) || keyOf(src));
    if (!effective.length) { setWebNotice('Escolhe Openverse/Wikimedia (sem chave) ou cola uma chave grátis em Definições ⚙️.'); return; }
    setWebBusy(true); setWebNotice(`A pesquisar “${q}”…`);
    try {
      const { results, errors, translatedQuery } = await searchLicensedImages(q, { sources: effective, limit: 18, keys: { pexelsKey: settings.pexelsKey, pixabayKey: settings.pixabayKey, unsplashKey: settings.unsplashKey } });
      setWebResults(results);
      const translated = translatedQuery && translatedQuery.toLowerCase() !== q.toLowerCase() ? ` (${q} → ${translatedQuery})` : '';
      setWebNotice(results.length
        ? `${results.length} imagem(ns) para “${q}”${translated}. Toca para selecionar e importar.${errors.length ? ` Fonte com falha: ${errors[0]}` : ''}`
        : `Sem resultados para “${q}”${translated}. Tenta outra palavra.${errors.length ? ` (${errors[0]})` : ''}`);
    } catch (e) {
      setWebResults([]);
      setWebNotice(e instanceof Error ? e.message : 'Pesquisa web falhou.');
    } finally { setWebBusy(false); }
  };

  // v131: pesquisa web é ação primária visível na galeria (nunca escondida no ···).
  const toggleWebSearch = () => {
    const n = !webOpen;
    setWebOpen(n);
    if (n) { setSearchOpen(false); setProjectIdeasOpen(false); setTemplatesOpen(false); setIdeasOpen(false); setDatasetOpen(false); }
  };

  // v135: resultados novos ficam visíveis — o painel rola até eles.
  useEffect(() => {
    if (webOpen && webResults.length) {
      webResultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [webOpen, webResults]);

  // v388 compositor ÚNICO do gerador SD: Enter/seta cria o pedido SD.
  // Nunca pesquisa referências aqui — isso é o modo 🌐 Referências, separado.
  const handleSubmit = () => {
    if (!prompt.trim()) return;
    setSdSubmitSignal((n) => n + 1);
  };
  const sdMode = !webOpen && !searchOpen;

  return (
    <div className="sm-gallery sm-gallery-v390 sm-gallery-v391 sm-gallery-v398 flex flex-col gap-4 h-full min-h-0 w-full max-w-6xl mx-auto overflow-y-auto overflow-x-hidden min-w-0 pb-6"> {/* galeria-estudio-v390 galeria-overflow-v208 um so scroll, sem sobreposicao */}
      <header className="sm-gallery-toolbar order-1 px-4 pt-4 min-w-0" data-galeria="galeria-limpa-v417">
        <div className="min-w-0 w-full">
          <h2 className="text-xl font-black text-zinc-50 leading-tight">🖼️ Galeria</h2>
          <p className="text-xs text-zinc-400 break-words"> {/* truncados-v420 */}{ordered.length} a mostrar · {gallery.length} no total · 📁 {activeProject.name} ({folderItems.length})</p>
        </div>
        <div className={`sm-gallery-actions mt-2 grid gap-2 w-full ${gallery.length > 0 ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {gallery.length > 0 && <button type="button" aria-pressed={selectMode} onClick={() => selectMode ? exitSelect() : setSelectMode(true)} className={`min-h-[48px] px-3 rounded-full text-xs font-bold border ${selectMode ? 'bg-sky-400 text-zinc-950 border-sky-300' : 'bg-white/6 border-white/12 text-zinc-100'}`}>☑️ Selecionar</button>}
          <button type="button" onClick={() => setStudio({})} className="min-h-[48px] px-3 rounded-full bg-emerald-500 text-zinc-950 text-xs font-bold">🎨 Desenhar</button>
          <button type="button" onClick={() => { const n=!moreOpen; setMoreOpen(n); }} aria-expanded={moreOpen} className="min-h-[48px] px-3 rounded-full bg-white/6 border border-white/12 text-zinc-200 text-xs font-bold">⚙️ Ferramentas</button>
        </div>
      </header>
      {/* v134: FORA (internet) vs DENTRO (minha galeria) — curto, sem texto cortado */}
      {/* v388 modos separados: gerar SD (compositor único) vs referências vs galeria — nunca os dois ao mesmo tempo */}
      <div className="sm-gallery-search sm-gallery-actions order-2 px-4 grid grid-cols-3 gap-2" role="tablist" aria-label="Modo das Imagens">
        <button type="button" role="tab" aria-selected={sdMode} onClick={() => { setWebOpen(false); setSearchOpen(false); onClearError(); }} className={`order-2 min-w-0 min-h-[56px] px-2 py-2 rounded-2xl flex flex-col items-center justify-center gap-0.5 leading-tight active:scale-[0.99] ${sdMode ? 'bg-emerald-400 text-zinc-950' : 'bg-white/6 border border-white/12 text-zinc-100'}`}>
          <span className="text-[12px] font-black text-center">🎨 Gerar imagem</span>
          <span className="text-[10px] font-bold opacity-80 text-center">FLUX · a nossa · Ambas</span>
        </button>
        <button type="button" role="tab" aria-selected={webOpen} onClick={() => { if (!webOpen) toggleWebSearch(); }} aria-expanded={webOpen} className={`order-3 min-w-0 min-h-[56px] px-2 py-2 rounded-2xl flex flex-col items-center justify-center gap-0.5 leading-tight active:scale-[0.99] ${webOpen ? 'bg-emerald-400 text-zinc-950' : 'bg-white/6 border border-white/12 text-zinc-100'}`}>
          <span className="text-[12px] font-black text-center">🌐 Referências</span>
          <span className="text-[10px] font-bold opacity-80 text-center">pesquisar fora</span>
        </button>
        <button type="button" role="tab" aria-selected={searchOpen} onClick={() => { setSearchOpen(true); setWebOpen(false); setProjectIdeasOpen(false); setTemplatesOpen(false); setIdeasOpen(false); setDatasetOpen(false); }} aria-expanded={searchOpen} className={`order-1 min-w-0 min-h-[56px] px-2 py-2 rounded-2xl flex flex-col items-center justify-center gap-0.5 leading-tight active:scale-[0.99] ${searchOpen ? 'bg-emerald-400 text-zinc-950' : 'bg-white/6 border border-white/12 text-zinc-100'}`}>
          <span className="text-[12px] font-black text-center">🔍 Minha galeria</span>
          <span className="text-[10px] font-bold opacity-80 text-center">procurar dentro</span>
        </button>
      </div>
      <div id="criar-imagem-sd" aria-label="Criar imagem" className="order-3 px-4"> {/* v398 compositor no topo do modo Gerar */}
      <div className={sdMode ? '' : 'hidden'}>
        <div className="max-w-4xl mx-auto space-y-3">
          {isGenerating && !sdMode && (
            <div className="px-3.5 py-2.5 rounded-2xl bg-[#0e1512]/95 border border-emerald-500/30 text-xs text-emerald-200 flex items-center justify-between gap-2">
              <span className="truncate">{progressText || (settings.imageGenerationEnabled ? 'A gerar imagem…' : 'A pesquisar referências…')}</span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="h-2 w-12 rounded-full bg-white/10 overflow-hidden">
                  <span className="block h-full w-1/2 bg-emerald-400 animate-thinking-bar" />
                </span>
                {onCancelGenerate && (
                  <button
                    type="button"
                    onClick={onCancelGenerate}
                    className="min-h-[32px] px-2.5 rounded-lg bg-white/10 hover:bg-red-500/20 text-zinc-200 hover:text-red-200 text-[11px] font-semibold"
                  >
                    Parar
                  </button>
                )}
              </div>
            </div>
          )}

          {errorState && !isGenerating && !sdMode && (
            <div className="p-3 rounded-2xl bg-[#1a0d0f]/95 border border-red-500/40 text-xs text-red-100 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-red-200">{errorState.message}</p>
                    {errorState.details.length > 0 && (
                      <p className="mt-1 text-[11px] text-red-200/80 font-mono break-all">
                        {errorState.details.join(' | ')}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClearError}
                  aria-label="Fechar erro"
                  className="p-1 text-red-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onGenerate(errorState.prompt, 'real')}
                  className="min-h-[38px] px-3 rounded-xl bg-red-500 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Tentar outra vez
                </button>
              </div>
            </div>
          )}


          {prompt.trim() && <details className="rounded-2xl border border-white/10 bg-white/[0.03] px-2 py-1"><summary className="min-h-[44px] flex items-center cursor-pointer text-[11px] font-black text-zinc-300">Comparar variantes do prompt (opcional)</summary><div className="max-h-[46dvh] overflow-y-auto"><HarnessPanel kind="imagem" prompt={prompt} onUse={setPrompt} /></div></details>}
          <div className="sm-images-composer p-3 sm:p-4 rounded-[28px] bg-[#0e1512]/95 border border-white/12 shadow-2xl shadow-black/70 space-y-3">
            <div className="flex items-end gap-1.5">
              <input ref={fileRef} type="file" accept="image/*" onChange={handleAttachRef} className="hidden" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Anexar imagem para recriar ou mudar" title="Anexar imagem para recriar/mudar"
                className="min-h-[44px] min-w-[44px] rounded-full bg-white/6 hover:bg-white/12 text-zinc-300 flex items-center justify-center shrink-0"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                rows={1}
                placeholder="Descreve a imagem em português… Enter gera já"
                className="flex-1 min-h-[44px] max-h-24 py-2.5 px-2 bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 resize-none focus:outline-none"
              />

              <button
                type="button"
                onClick={handleSubmit}
                disabled={!prompt.trim()}
                aria-label="Criar pedido de imagem SD"
                className="min-h-[44px] min-w-[44px] rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-500/25 disabled:text-zinc-500 text-zinc-950 flex items-center justify-center shrink-0 transition-colors"
              >
                <ArrowUp className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar" aria-label="Personagens" data-personagens="personagens-opsis-leve-v475">
              {characters.map((c) => (
                <button key={c.id} type="button" onClick={() => setPrompt((cur) => `${cur.trim()} @${c.handle} `.trimStart())}
                  className="shrink-0 min-h-[36px] px-3 rounded-full bg-emerald-500/12 border border-emerald-400/35 text-[11px] font-bold text-emerald-200">🎭 @{c.handle}</button>
              ))}
              {characters.flatMap((c) => c.looks.map((l) => (
                <button key={l.id} type="button" onClick={() => setPrompt((cur) => `${cur.trim()} @${c.handle}:${l.name} `.trimStart())}
                  className="shrink-0 min-h-[36px] px-3 rounded-full bg-white/6 border border-white/12 text-[11px] font-semibold text-zinc-200">@{c.handle}:{l.name}</button>
              )))}
            </div>
            <ImageStudioSd settings={settings} prompt={prompt} onPromptChange={setPrompt} onImprove={onImproveSdPrompt} reference={referenceImage} onClearReference={() => setReferenceImage(null)} submitSignal={sdSubmitSignal} onCreated={() => { setPrompt(''); setReferenceImage(null); }} inbox={{ serverUrl: settings.renderApiUrl, token: settings.renderToken }} projectId={activeProject.id} onImport={onImportGalleryItems} onSendToChat={onSendImageToChat} />
          </div>
        </div>
      </div>

      </div>
      {moreOpen && (
        <div className="order-7 px-4 flex gap-2 overflow-x-auto no-scrollbar" aria-label="Ferramentas secundárias">
          <button type="button" onClick={() => { const n=!projectIdeasOpen; setProjectIdeasOpen(n); if(n){setSearchOpen(false);setTemplatesOpen(false);setIdeasOpen(false);setDatasetOpen(false);setWebOpen(false);} }} className="min-h-[40px] px-3 rounded-full bg-gradient-to-r from-emerald-500/25 to-violet-500/25 border border-emerald-400/30 text-emerald-100 text-xs font-bold whitespace-nowrap shrink-0">✨ Ideias dos projetos</button>
          <button type="button" onClick={() => { const n=!templatesOpen; setTemplatesOpen(n); if(n){setSearchOpen(false);setProjectIdeasOpen(false);setIdeasOpen(false);setDatasetOpen(false);setWebOpen(false);} }} className="min-h-[40px] px-3 rounded-full bg-white/5 border border-white/10 text-zinc-200 text-xs font-semibold whitespace-nowrap shrink-0">🧩 Templates</button>
          <button type="button" onClick={() => { const n=!ideasOpen; setIdeasOpen(n); if(n){setSearchOpen(false);setProjectIdeasOpen(false);setTemplatesOpen(false);setDatasetOpen(false);setWebOpen(false);} }} className="min-h-[40px] px-3 rounded-full bg-white/5 border border-white/10 text-zinc-200 text-xs font-semibold whitespace-nowrap shrink-0">💡 Ideias 200</button>
          <button type="button" onClick={() => { const n=!datasetOpen; setDatasetOpen(n); if(n){setSearchOpen(false);setProjectIdeasOpen(false);setTemplatesOpen(false);setIdeasOpen(false);setWebOpen(false);} }} className="min-h-[40px] px-3 rounded-full bg-white/5 border border-white/10 text-zinc-200 text-xs font-semibold whitespace-nowrap shrink-0">🗂️ Datasets</button>
        </div>
      )}
      {/* v387: álbuns+pastas recolhidos — criar e ver imagens primeiro */}
      <details className="order-4 mx-4 rounded-3xl border border-white/10 bg-white/[0.03]">
        <summary className="min-h-[48px] px-4 flex items-center justify-between gap-2 cursor-pointer text-xs font-black text-zinc-300">
          <span className="min-w-0 truncate">📁 {activeProject.name}</span><span className="shrink-0 text-zinc-400">{folderItems.length}/{gallery.length} ▾</span>
        </summary>
      <div className="px-3 pb-1.5 flex gap-1.5 overflow-x-auto no-scrollbar" aria-label="Álbuns automáticos">
        {GALLERY_ALBUMS.map((a) => (
          <button key={a.id} type="button" aria-pressed={album === a.id} onClick={() => { setAlbum(a.id); setBrokenIds({}); }}
            className={`min-h-[48px] px-3 rounded-full text-xs font-bold whitespace-nowrap shrink-0 ${album === a.id ? 'bg-sky-400 text-zinc-950' : 'bg-white/5 border border-white/10 text-zinc-200'}`}>{a.label}</button>
        ))}
        
      </div>
      {/* Pastas de projeto v121: capa, contagem, arrastar imagem para dentro, apagar pasta */}
      <div className={`sm-gallery-folders px-3 pt-1.5 pb-1.5 border-b border-white/6 ${webOpen ? 'hidden' : ''}`}>
        <div className="flex items-stretch gap-1.5 overflow-x-auto no-scrollbar" aria-label="Pastas de projeto: arrasta uma imagem para uma pasta">
          {projects.map((proj) => {
            const active = !showAllProjects && proj.id === activeProject.id;
            const items = gallery.filter((g) => (g.projectId || 'geral') === proj.id);
            const cover = items[0]?.imageUrl;
            return (
              <div key={proj.id}
                onDragOver={(e) => { e.preventDefault(); setDropFolderId(proj.id); }}
                onDragLeave={() => setDropFolderId((v) => (v === proj.id ? null : v))}
                onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain') || dragItemId; setDropFolderId(null); setDragItemId(null); if (id) { onMoveItemToProject?.(id, proj.id); setFolderNotice(`Imagem movida para a pasta “${proj.name}”.`); } }}
                className={`relative shrink-0 w-[92px] rounded-xl border overflow-hidden ${dropFolderId === proj.id ? 'border-emerald-400 ring-2 ring-emerald-400/50' : active ? 'border-sky-400 ring-1 ring-sky-400/40' : 'border-white/12'}`}>
                <button type="button" onClick={() => { setShowAllProjects(false); onSelectProject(proj.id); }} aria-current={active ? 'true' : undefined} className="block w-full text-left">
                  <span className="block h-[24px] bg-black/60">{cover ? <img src={cover} alt="" loading="lazy" decoding="async" onError={(e)=>{e.currentTarget.style.display='none';}} className="sm-web-img w-full h-full object-cover" /> : <span className="flex h-full items-center justify-center text-base">📁</span>}</span>
                  <span className={`block px-2 py-1 ${active ? 'bg-sky-400 text-zinc-950' : 'bg-[#0f1613] text-zinc-200'}`}>
                    <span className="block text-[11px] font-bold leading-tight line-clamp-2 break-words">📁 {proj.name}</span>
                    <span className="block text-[10px] opacity-80">{items.length} imagem(ns){active ? ' · aberta' : ''}</span>
                  </span>
                </button>
                {projects.length > 1 && onDeleteProject && (
                  <button type="button" aria-label={`Apagar pasta ${proj.name}`} title="Apagar pasta (imagens vão para outra pasta, não são apagadas)"
                    onClick={() => setPendingDelete({ kind: 'project', id: proj.id, name: proj.name, count: items.length })}
                    className="w-full min-h-[48px] bg-red-500/10 text-red-300 text-[11px] font-bold flex items-center justify-center gap-1"><Trash2 className="w-4 h-4" />Apagar pasta</button>
                )}
              </div>
            );
          })}
          <button type="button" onClick={() => setShowAllProjects((v) => !v)} className={`shrink-0 w-[72px] min-h-[62px] rounded-xl border text-xs font-bold ${showAllProjects ? 'bg-emerald-500 text-zinc-950 border-emerald-400' : 'bg-white/5 text-zinc-300 border-white/12'}`}>🗂️ Todos<br/><span className="text-[10px] font-semibold opacity-80">{gallery.length} no total</span></button>
          <div className="shrink-0 flex flex-col gap-1">
            <button type="button" onClick={() => { setRenameOpen((v) => !v); setRenameText(activeProject.name); setNewProjOpen(false); }} className="min-h-[36px] px-2.5 rounded-lg bg-sky-500/10 border border-sky-400/20 text-sky-300 text-[11px] font-bold flex items-center gap-1"><Pencil className="w-3.5 h-3.5" />Renomear</button>
            <button type="button" onClick={() => { setNewProjOpen((v) => !v); setRenameOpen(false); }} className="min-h-[36px] px-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px] font-bold flex items-center gap-1"><Plus className="w-3.5 h-3.5" />Nova pasta</button>
          </div>
        </div>
        
        {folderNotice && <p role="status" className="mt-1 text-[11px] text-emerald-300">{folderNotice}</p>}
      </div>

      </details>
      {renameOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!renameText.trim()) return;
            onRenameProject(activeProject.id, renameText.trim());
            setRenameOpen(false);
          }}
          className="order-4 mx-4 p-3 flex items-center gap-2 rounded-2xl border border-white/10 bg-[#0a0f0d]"
        >
          <input
            type="text"
            value={renameText}
            onChange={(e) => setRenameText(e.target.value)}
            placeholder="Novo nome do projeto…"
            autoFocus
            className="flex-1 min-h-[38px] px-3 rounded-xl bg-black/60 border border-white/10 text-sm text-zinc-100 focus:outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            className="min-h-[38px] px-3.5 rounded-xl bg-sky-400 text-zinc-950 text-xs font-semibold"
          >
            Renomear
          </button>
        </form>
      )}

      {newProjOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newProjName.trim()) return;
            onCreateProject(newProjName.trim());
            setShowAllProjects(false);
            setNewProjName('');
            setNewProjOpen(false);
          }}
          className="order-4 mx-4 p-3 flex items-center gap-2 rounded-2xl border border-white/10 bg-[#0a0f0d]"
        >
          <input
            type="text"
            value={newProjName}
            onChange={(e) => setNewProjName(e.target.value)}
            placeholder="Nome do projeto…"
            autoFocus
            className="flex-1 min-h-[38px] px-3 rounded-xl bg-black/60 border border-white/10 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="min-h-[38px] px-3.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold"
          >
            Criar
          </button>
        </form>
      )}

      {/* Pesquisa + Importar: só quando pedidos (ícone na barra de projetos) */}
      {searchOpen && (
      <div className="order-4 px-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Nome, projeto, tag, objeto… (todos os espaços)"
            aria-label="Procurar dentro da minha galeria, em todos os projetos"
            className="w-full min-h-[52px] pl-10 pr-3 rounded-2xl bg-[#0c120f] border border-white/10 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-sky-400"
          />
        </div>
        {searchQuery.trim() && <button type="button" onClick={() => setSearchQuery('')} className="min-h-[40px] px-2.5 rounded-xl bg-white/6 text-zinc-300 text-xs font-bold shrink-0">Limpar</button>}
        <input
          ref={importRef}
          type="file"
          multiple
          accept="image/*,.svg"
          onChange={handleImportChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => importRef.current?.click()}
          className="min-h-[48px] px-3 rounded-xl bg-sky-500/15 border border-sky-400/25 text-sky-300 text-xs font-semibold flex items-center gap-1.5 shrink-0"
        >
          <Upload className="w-3.5 h-3.5" />
          Importar
        </button>
        <span className="text-xs font-mono text-zinc-400 whitespace-nowrap px-1">
          {ordered.length}
        </span>
      </div>

      )}

      {projectIdeasOpen && (
        <section aria-label="Ideias a partir dos teus projetos" className="order-8 mx-4 shrink-0 max-h-[58dvh] overflow-y-auto overscroll-contain rounded-2xl border border-emerald-400/30 bg-gradient-to-b from-emerald-500/10 to-violet-500/10 p-3">
          <div className="flex items-center justify-between gap-2"><p className="text-sm font-bold text-emerald-100">✨ Ideias dos teus projetos</p><button type="button" onClick={() => setProjectIdeasOpen(false)} aria-label="Fechar ideias dos projetos" className="min-h-[36px] min-w-[36px] rounded-lg bg-white/5 text-zinc-300 flex items-center justify-center"><X className="w-4 h-4" /></button></div>
          <p className="mt-1 text-[11px] text-zinc-400">Nascem do que já fizeste: aprovadas, pastas, estilos aprendidos e erros a evitar. Toca e o prompt vai pronto.</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {projectIdeas.map((idea) => (
              <article key={idea.id} className="rounded-xl bg-black/40 border border-white/10 p-2.5">
                <p className="text-xs font-bold text-zinc-50">{idea.title}</p>
                <p className="mt-0.5 text-[11px] text-emerald-200/90">{idea.why}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-300 line-clamp-3">{idea.prompt}</p>
                <button type="button" onClick={() => { if (idea.projectId) { setShowAllProjects(false); onSelectProject(idea.projectId); } setPrompt(idea.prompt); setProjectIdeasOpen(false); }} className="mt-2 w-full min-h-[44px] rounded-lg bg-emerald-500 text-zinc-950 text-[11px] font-bold">Usar esta ideia</button>
              </article>
            ))}
          </div>
        </section>
      )}
      {templatesOpen && (
        <section aria-label="Templates de prompt" className="order-8 mx-4 shrink-0 max-h-[58dvh] overflow-y-auto overscroll-contain rounded-2xl border border-sky-400/25 bg-sky-500/8 p-3">
          <div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold text-sky-100">🧩 Templates</p><button type="button" onClick={() => setTemplatesOpen(false)} aria-label="Fechar templates" className="min-h-[36px] min-w-[36px] rounded-lg bg-white/5 text-zinc-300 flex items-center justify-center"><X className="w-4 h-4" /></button></div>
          <p className="mt-1 text-[11px] text-zinc-400">Escolhe, preenche as variáveis e o prompt vai pronto para o compositor. Podes guardar o teu prompt atual como template teu.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[...PROMPT_TEMPLATES, ...customTemplates].map((t) => (
              <span key={t.id} className="inline-flex items-center gap-1">
                <button type="button" onClick={() => { setActiveTemplate(t); setTemplateValues({}); }} className={`min-h-[40px] px-3 rounded-full text-[11px] font-bold ${activeTemplate?.id === t.id ? 'bg-sky-400 text-zinc-950' : 'bg-white/6 text-zinc-200 border border-white/10'}`}>{t.category} · {t.name}</button>
                {customTemplates.some((c) => c.id === t.id) && <button type="button" aria-label={`Apagar template ${t.name}`} onClick={() => { const next = customTemplates.filter((c) => c.id !== t.id); setCustomTemplates(next); saveCustomPromptTemplates(next); }} className="min-h-[36px] min-w-[36px] rounded-full bg-white/6 text-red-300 flex items-center justify-center"><Trash2 className="w-3.5 h-3.5" /></button>}
              </span>
            ))}
          </div>
          {activeTemplate && (
            <div className="mt-2 rounded-xl bg-black/35 border border-white/10 p-2.5 space-y-2">
              <p className="text-xs text-zinc-200">{activeTemplate.template}</p>
              {templateVariables(activeTemplate.template).map((v) => (
                <label key={v} className="block text-[11px] text-sky-200">{v}
                  <input value={templateValues[v] || ''} onChange={(e) => setTemplateValues((prev) => ({ ...prev, [v]: e.target.value }))} placeholder={`Ex.: ${v}`} className="mt-0.5 w-full min-h-[44px] px-3 rounded-xl bg-black/50 border border-white/10 text-sm text-zinc-100" />
                </label>
              ))}
              <button type="button" onClick={() => { setPrompt(fillTemplate(activeTemplate.template, templateValues)); setTemplatesOpen(false); }} className="w-full min-h-[48px] rounded-xl bg-emerald-500 text-zinc-950 text-sm font-bold">Usar este prompt</button>
            </div>
          )}
          <button type="button" disabled={!prompt.trim()} onClick={() => { const t: PromptTemplate = { id: `custom_${Date.now()}`, category: 'Meu', name: prompt.trim().slice(0, 28), template: prompt.trim(), mode: 'real' }; const next = [t, ...customTemplates].slice(0, 40); setCustomTemplates(next); saveCustomPromptTemplates(next); }} className="mt-2 min-h-[44px] px-3 rounded-xl bg-white/8 text-zinc-100 text-[11px] font-bold disabled:opacity-40">💾 Guardar prompt atual como template meu</button>
        </section>
      )}
      {webOpen && (
        <section ref={webPanelRef} aria-label="Pesquisar imagens licenciadas na web" className="sm-web-refs order-8 mx-4 mb-2 shrink-0 max-h-[70dvh] overflow-y-auto overscroll-contain scroll-pt-2 rounded-2xl border border-sky-400/25 bg-sky-500/8 p-3">
          <div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold text-sky-100">🌐 Pesquisar imagens na web</p><button type="button" onClick={() => setWebOpen(false)} aria-label="Fechar pesquisa de imagens web" className="min-h-[36px] min-w-[36px] rounded-lg bg-white/5 text-zinc-300 flex items-center justify-center"><X className="w-4 h-4" /></button></div>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">Fontes licenciadas (Openverse/Wikimedia sem chave; Pexels/Pixabay/Unsplash com chave grátis). Escreve em português: <b className="text-zinc-200">carro, casa, cão, praia…</b> Seleciona e importa para a galeria.</p>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); void runWebSearch(); }}>
            <input value={webQuery} onChange={(e) => { setWebQuery(e.target.value); setWebResults([]); setWebSelected([]); setWebNotice(''); }} placeholder="Escreve em português: carro, casa, cão, praia…" aria-label="Termo de pesquisa de imagens" className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-black/50 border border-white/10 text-sm text-zinc-100" />
            <button type="submit" disabled={webBusy || !webQuery.trim()} className="min-h-[44px] px-3 rounded-xl bg-sky-400 text-zinc-950 text-xs font-bold disabled:opacity-40 shrink-0">{webBusy ? 'A pesquisar…' : '🔍 Pesquisar'}</button>
          </form>
          <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label="Fontes licenciadas">
            {(['Openverse', 'Wikimedia Commons', ...STOCK_IMAGE_SOURCES] as LicensedImageSource[]).map((src) => {
              const on = webSources.includes(src);
              const needsKey = STOCK_IMAGE_SOURCES.includes(src) && !({ Pexels: settings.pexelsKey, Pixabay: settings.pixabayKey, Unsplash: settings.unsplashKey } as Record<string, string>)[src]?.trim();
              return <button key={src} type="button" aria-pressed={on} onClick={() => { if (!on && needsKey) setWebNotice(`${src}: cola a tua chave grátis em Definições ⚙️ → Bancos de imagens. ${STOCK_SOURCE_INFO[src]?.note || ''}`); setWebSources((prev) => on ? prev.filter((x) => x !== src) : [...prev, src]); }} className={`min-h-[36px] px-3 rounded-full text-[11px] font-bold ${on ? 'bg-emerald-500 text-zinc-950' : 'bg-white/6 text-zinc-300 border border-white/10'}`}>{on ? '✓ ' : ''}{src}{needsKey ? ' 🔑' : ''}</button>;
            })}
            <span className="text-[11px] text-zinc-500">🔑 = falta chave grátis (Definições ⚙️). Português é traduzido automaticamente.</span>
          </div>
          {webNotice && <p role="status" className="mt-2 text-xs text-sky-200">{webNotice}</p>}
          {!!webResults.length && (
            <>
              <div ref={webResultsRef} className="mt-2 flex flex-wrap gap-1.5 scroll-mt-2">
                <button type="button" disabled={!webSelected.length} onClick={() => importWebResults(webResults.filter((r) => webSelected.includes(r.id)))} className="min-h-[44px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold disabled:opacity-40">⬇ Importar selecionadas ({webSelected.length})</button>
                <button type="button" onClick={() => setWebSelected(webResults.map((r) => r.id))} className="min-h-[44px] px-3 rounded-xl bg-white/8 text-zinc-100 text-xs font-bold">Selecionar todas</button>
                <button type="button" onClick={() => setWebSelected([])} className="min-h-[44px] px-3 rounded-xl bg-white/5 text-zinc-300 text-xs font-bold">Limpar seleção</button>
              </div>
              <div className="sm-web-grid mt-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {webResults.map((r) => {
                  const selected = webSelected.includes(r.id);
                  const already = gallery.some((g) => g.sourceUrl && g.sourceUrl === r.sourceUrl);
                  return (
                    <article key={r.id} className={`rounded-xl overflow-hidden bg-black/40 border flex flex-col ${selected ? 'border-emerald-400 ring-1 ring-emerald-400/50' : 'border-white/10'}`}>
                      <button type="button" aria-pressed={selected} aria-label={`${selected ? 'Desselecionar' : 'Selecionar'} ${r.title}`} onClick={() => setWebSelected((prev) => selected ? prev.filter((x) => x !== r.id) : [...prev, r.id])} className="sm-web-thumb relative block aspect-square bg-black/60">
                        <img src={r.thumbUrl} alt={r.title} loading="lazy" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        <span className={`absolute top-1.5 left-1.5 min-h-[28px] min-w-[28px] rounded-lg text-sm font-black flex items-center justify-center ${selected ? 'bg-emerald-500 text-zinc-950' : 'bg-black/70 text-zinc-200'}`}>{selected ? '✓' : '+'}</span>
                        <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">{r.license}</span>
                        {already && <span className="absolute top-1.5 right-1.5 rounded-md bg-sky-500 px-1.5 py-0.5 text-[10px] font-bold text-zinc-950">Na biblioteca</span>}
                      </button>
                      <div className="p-2 flex flex-col gap-1 flex-1">
                        <p className="text-[11px] font-bold text-zinc-100 line-clamp-2">{r.title}</p>
                        <p className="text-[10px] leading-snug text-zinc-400 line-clamp-3">{r.attribution}</p>
                        <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] font-bold text-sky-300">Fonte: {r.source} ↗</a>
                        <div className="mt-auto grid grid-cols-3 gap-1 pt-1">
                          <button type="button" disabled={already} onClick={() => importWebResults([r])} className="min-h-[40px] rounded-lg bg-emerald-500 text-zinc-950 text-[10px] font-black disabled:opacity-40">Importar</button>
                          <button type="button" onClick={() => { const existing = gallery.find((g) => g.sourceUrl && g.sourceUrl === r.sourceUrl); if (existing) { onEditItem(existing); return; } const items = importWebResults([r]); if (items[0]) onEditItem(items[0]); else setWebNotice('Não consegui importar para editar — toca Importar primeiro.'); }} className="min-h-[40px] rounded-lg bg-white/10 text-zinc-100 text-[10px] font-black">Editar</button>
                          <button type="button" onClick={() => { importWebResults([r]); setWebOpen(false); setStudio({ traceUrl: r.imageUrl, prompt: r.title }); }} className="min-h-[48px] rounded-lg bg-violet-500/80 text-white text-[10px] font-black">Desenhar</button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}
      {datasetOpen && (
        <section aria-label="Datasets gratuitos de imagem" className="order-8 mx-4 shrink-0 max-h-[58dvh] overflow-y-auto overscroll-contain rounded-2xl border border-emerald-400/25 bg-emerald-500/8 p-3">
          <div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold text-emerald-100">🗂️ Datasets para aprender</p><button type="button" onClick={() => setDatasetOpen(false)} aria-label="Fechar datasets" className="min-h-[36px] min-w-[36px] rounded-lg bg-white/5 text-zinc-300 flex items-center justify-center"><X className="w-4 h-4" /></button></div>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">Importa 4 imagens Openverse CC por conceito, com autor/licença/atribuição guardados; depois a visão aprende objetos/tags/prompt para galeria e Kaggle. Sem raspar Google/Bing.</p>
          <div className="mt-2 flex gap-2"><input value={datasetQuery} onChange={(e)=>setDatasetQuery(e.target.value)} placeholder="Conceito, ex.: cat, car, Lisbon" className="flex-1 min-h-[44px] px-3 rounded-xl bg-black/50 border border-white/10 text-sm text-zinc-100" /><button type="button" disabled={datasetBusy || !datasetQuery.trim()} onClick={async()=>{setDatasetBusy(true);setDatasetNotice('A procurar no Openverse…');try{const found=await searchOpenverseFreeImages(datasetQuery,4);const items:GalleryItem[]=found.map((x,i)=>({id:`img_dataset_${Date.now()}_${i}`,projectId:activeProject.id,prompt:x.title,name:displayGalleryTitle(x.title,'Openverse'),mode:'real',provider:`Openverse · ${x.license}`,imageUrl:x.imageUrl,createdAt:Date.now(),width:512,height:512,sourceKind:'imported',tags:x.tags,description:x.attribution,context:`Dataset livre: ${x.attribution}`,sourceUrl:x.sourceUrl,creator:x.creator,license:x.license,attribution:x.attribution,learningStatus:'pending'}));onImportGalleryItems?.(items);setDatasetNotice(items.length?`${items.length} imagem(ns) importada(s) com atribuição; a visão vai aprender.`:'Sem resultados CC para esse conceito.');}catch(e){setDatasetNotice(e instanceof Error?e.message:'Falha Openverse.');}finally{setDatasetBusy(false);}}} className="min-h-[44px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold disabled:opacity-40">{datasetBusy?'A importar…':'Importar 4'}</button></div>
          {datasetNotice && <p className="mt-2 text-xs text-emerald-200">{datasetNotice}</p>}
          <div className="mt-2 grid gap-1.5">{FREE_DATASET_CATALOG.map((d)=><a key={d.name} href={d.url} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-black/35 border border-white/8 px-2.5 py-2 text-[11px] text-zinc-300"><b className="text-zinc-100">{d.name}</b> · {d.use} · <span className="text-emerald-300">{d.license}</span></a>)}</div>
        </section>
      )}
      {ideasOpen && (
        <section aria-label="Pack de 200 ideias de prompts" className="order-8 mx-4 shrink-0 max-h-[58dvh] overflow-y-auto overscroll-contain rounded-2xl border border-violet-400/25 bg-violet-500/8 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-violet-100">💡 200 ideias para Meta AI / imagem externa</p>
            <button type="button" onClick={() => setIdeasOpen(false)} aria-label="Fechar ideias" className="min-h-[36px] min-w-[36px] rounded-lg bg-white/5 text-zinc-300 flex items-center justify-center"><X className="w-4 h-4" /></button>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">Usa a ideia, troca as variáveis {'{assim}'}, gera fora e importa com Aprender imagem: a visão guarda descrição, tags, estilo e prompt na galeria/Kaggle.</p>
          <div className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {['Todas', ...PROMPT_IDEA_CATEGORIES].map((cat) => (
              <button key={cat} type="button" onClick={() => setIdeaCategory(cat)} className={`min-h-[36px] px-3 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${ideaCategory === cat ? 'bg-violet-400 text-zinc-950' : 'bg-white/5 text-zinc-300 border border-white/10'}`}>{cat}</button>
            ))}
          </div>
          <div className="mt-2 grid gap-2 pr-1">
            {visibleIdeas.map((idea) => (
              <article key={idea.id} className="rounded-xl bg-black/35 border border-white/8 p-2.5">
                <p className="text-[11px] font-semibold text-violet-200">{idea.category} · {idea.tags.map((t) => `#${t}`).join(' ')}</p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-200">{idea.prompt}</p>
                {!!idea.variables.length && <p className="mt-1 text-[11px] text-zinc-500">Variáveis: {idea.variables.map((v) => `{${v}}`).join(' ')}</p>}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => { setPrompt(idea.prompt); setIdeasOpen(false); }} className="min-h-[36px] px-3 rounded-lg bg-emerald-500 text-zinc-950 text-[11px] font-bold">Usar prompt</button>
                  <button type="button" onClick={() => void navigator.clipboard?.writeText(idea.prompt)} className="min-h-[36px] px-3 rounded-lg bg-white/8 text-zinc-200 text-[11px] font-semibold">Copiar</button>
                  <button type="button" aria-label="Gosto desta ideia" onClick={() => { const next = { ...ideaFeedback, [idea.id]: 'up' as const }; setIdeaFeedback(next); savePromptIdeaFeedback(next); }} className={`min-h-[36px] px-3 rounded-lg text-[11px] font-semibold ${ideaFeedback[idea.id] === 'up' ? 'bg-emerald-500/30 text-emerald-200' : 'bg-white/5 text-zinc-300'}`}>👍</button>
                  <button type="button" aria-label="Não gosto desta ideia" onClick={() => { const next = { ...ideaFeedback, [idea.id]: 'down' as const }; setIdeaFeedback(next); savePromptIdeaFeedback(next); }} className={`min-h-[36px] px-3 rounded-lg text-[11px] font-semibold ${ideaFeedback[idea.id] === 'down' ? 'bg-red-500/30 text-red-200' : 'bg-white/5 text-zinc-300'}`}>👎</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {(settings.metaImageEnabled || getMetaImageBudget().count > 0) && (() => { const b=getMetaImageBudget(); return (
        <div role="status" className={`order-8 mx-4 rounded-3xl border p-4 text-xs leading-relaxed ${b.exhausted ? 'border-red-400/40 bg-red-500/10 text-red-100' : b.warning ? 'border-amber-400/40 bg-amber-500/10 text-amber-100' : 'border-sky-400/25 bg-sky-500/10 text-sky-100'}`}>
          <b>Meta Muse Image {settings.metaImageEnabled ? 'ligada' : 'desligada'}:</b> {metaImageBudgetLabel(b)}.
          {b.warning ? <span> {b.warning}</span> : <span> Teto duro 200/€2; grátis primeiro{settings.metaImageMode==='meta-first' ? ' (modo Meta primeiro ativo)' : ''}.</span>}
        </div>); })()}

      <section aria-label="Galeria de imagens" className={`order-5 px-4 ${webOpen ? 'hidden' : ''}`}>
        {inboxNotice && <p role="status" className="mb-2 rounded-xl border border-violet-400/30 bg-violet-400/10 px-3 py-2 text-[12px] font-bold text-violet-100">{inboxNotice}</p>}
        {selectMode && (
          <div className="mb-3 rounded-2xl border border-sky-400/40 bg-sky-400/10 p-2 space-y-2" role="toolbar" aria-label="Selecionar imagens para apagar">
            <p className="px-1 text-xs font-black text-sky-100">☑️ {selectedIds.length} selecionada(s) de {ordered.length} a mostrar · toca nas imagens para escolher</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button type="button" onClick={() => setSelectedIds(ordered.map((i) => i.id))} className="min-h-[52px] rounded-xl bg-sky-400 text-zinc-950 text-xs font-black">Selecionar tudo ({ordered.length})</button>
              <button type="button" onClick={() => setSelectedIds([])} disabled={!selectedIds.length} className="min-h-[52px] rounded-xl bg-white/10 border border-white/12 text-zinc-100 text-xs font-black disabled:opacity-40">Limpar seleção</button>
              <button type="button" disabled={!selectedIds.length} onClick={() => setPendingDelete({ kind: 'bulk', ids: [...selectedIds], count: selectedIds.length })} className="min-h-[52px] rounded-xl bg-red-500 text-white text-xs font-black disabled:opacity-40">🗑️ Apagar selecionadas ({selectedIds.length})</button>
              <button type="button" onClick={exitSelect} className="min-h-[52px] rounded-xl bg-white/10 border border-white/12 text-zinc-100 text-xs font-black">Cancelar</button>
            </div>
          </div>
        )}
        {emptyFolderFallback && !searchQuery.trim() && (
          <p role="status" className="mb-2 rounded-xl border border-sky-400/30 bg-sky-400/10 px-3 py-2 text-[11px] text-sky-100">
            📁 A pasta “{activeProject.name}” está vazia — a mostrar <b>todas as {gallery.length} imagens</b> para não parecer que a galeria perdeu tudo. Toca numa pasta acima para filtrar.
          </p>
        )}
        {ordered.length === 0 ? (
          <div className="min-h-[150px] flex flex-col items-center justify-center text-center px-5 py-6 rounded-2xl border border-dashed border-white/10 bg-white/[0.02]">
            <p className="text-2xl" aria-hidden>🎨</p><p className="font-display text-[15px] font-semibold text-zinc-100">
              {showAllProjects ? 'Galeria vazia' : `Projeto "${activeProject.name}" vazio`}
            </p>
            {album !== 'todas' && gallery.length > 0 && <p role="status" className="mt-1 text-xs leading-relaxed text-sky-200 max-w-sm">{emptyAlbumNote(GALLERY_ALBUMS.find((a) => a.id === album)?.label || album, gallery.length)}</p>}
            <p className="mt-1 text-xs leading-relaxed text-zinc-400 max-w-sm">
              A tua galeria começa aqui: descreve uma <span className="text-emerald-400">imagem real</span> em português e ela fica guardada neste telemóvel. Marca <b>Fixe/Não fixe</b> para a nossa IA aprender o teu gosto — ou pesquisa referências licenciadas, desenha à mão ou importa uma imagem.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2" data-estado-vazio="galeria-v442">
              <button type="button" onClick={() => { document.getElementById('criar-imagem-sd')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); document.querySelector<HTMLTextAreaElement>('#criar-imagem-sd textarea')?.focus(); }} className="min-h-[48px] px-4 rounded-2xl bg-emerald-500 text-zinc-950 text-sm font-black">🎨 Criar a primeira imagem</button>
              <button type="button" onClick={() => { setPrompt('Um gato laranja a dormir numa janela com luz do pôr do sol, fotografia realista'); document.getElementById('criar-imagem-sd')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} className="min-h-[48px] px-4 rounded-2xl bg-white/10 border border-white/15 text-zinc-100 text-sm font-bold">Usar um exemplo</button>
              <button type="button" onClick={() => { if (!webOpen) toggleWebSearch(); }} className="min-h-[48px] px-4 rounded-2xl bg-gradient-to-r from-sky-400 to-emerald-400 text-zinc-950 text-sm font-black">🌐 Pesquisar na internet (fora da app)</button>
            </div>
          </div>
        ) : (
          <div className="sm-gallery-grid grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {ordered.map((item) => {
              const isHighlighted = item.id === highlightedId;
              return (
                <article
                  key={item.id}
                  draggable
                  onDragStart={(e) => { setDragItemId(item.id); e.dataTransfer.setData('text/plain', item.id); e.dataTransfer.effectAllowed = 'move'; }}
                  onDragEnd={() => { setDragItemId(null); setDropFolderId(null); }}
                  className={`rounded-3xl overflow-hidden bg-gradient-to-b from-[#101a15] to-[#0a0f0d] border flex flex-col shadow-lg shadow-black/40 transition-transform duration-200 hover:-translate-y-0.5 hover:border-emerald-400/40 ${
                    selectMode && selectedIds.includes(item.id)
                      ? 'border-sky-400 ring-2 ring-sky-400/60'
                      : isHighlighted
                        ? 'border-emerald-400/70 ring-1 ring-emerald-400/30'
                        : 'border-white/10'
                  }`}
                >
                  <div className="relative aspect-square bg-gradient-to-br from-zinc-800 to-zinc-900 overflow-hidden animate-pulse">
                    <button type="button" aria-label={selectMode ? (selectedIds.includes(item.id) ? 'Desselecionar imagem' : 'Selecionar imagem') : 'Tocar no objeto para o jogo captcha'} aria-pressed={selectMode ? selectedIds.includes(item.id) : undefined} className="relative w-full h-full block" onClick={(e)=>{if(selectMode){toggleSelected(item.id);return;}const btn=e.currentTarget as HTMLButtonElement;const r=btn.getBoundingClientRect();const img=btn.querySelector('img');const ratio=img&&img.naturalWidth&&img.naturalHeight?img.naturalWidth/img.naturalHeight:(imgRatios[item.id]||1);const cw=ratio>=1?r.width:r.height*ratio;const ch=ratio>=1?r.width/ratio:r.height;const ox=r.left+(r.width-cw)/2;const oy=r.top+(r.height-ch)/2;if(e.clientX<ox||e.clientX>ox+cw||e.clientY<oy||e.clientY>oy+ch)return;const x=Math.round(((e.clientX-ox)/cw)*100);const y=Math.round(((e.clientY-oy)/ch)*100);const box=(item.objectBoxes||[]).find(b=>x/100>=b.box.x&&x/100<=b.box.x+b.box.w&&y/100>=b.box.y&&y/100<=b.box.y+b.box.h);const guess=box?.labelPt||box?.label||item.objects?.[0]||item.tags?.[0]||'objeto';setCaptcha(prev=>({...prev,[item.id]:{x,y,label:'',guess}}));}}>
                      {brokenIds[item.id] || !item.imageUrl ? (
                        <span className="flex w-full h-full flex-col items-center justify-center gap-1 px-3 text-center">
                          <span className="text-2xl" aria-hidden>🖼️</span>
                          <span className="text-[11px] font-bold text-zinc-200">Imagem indisponível</span>
                          <span className="text-[10px] leading-snug text-zinc-400">Link expirado ou ficheiro em falta. O registo fica; exporta um backup ou apaga este cartão.</span>
                        </span>
                      ) : (
                      <img src={item.imageUrl} alt={item.prompt} loading="eager" decoding="async" referrerPolicy="no-referrer" onError={()=>setBrokenIds(prev=>prev[item.id]?prev:{...prev,[item.id]:true})} onLoad={(e)=>{const i=e.currentTarget;i.style.opacity='1';const ratio=i.naturalWidth&&i.naturalHeight?i.naturalWidth/i.naturalHeight:0;if(ratio)setImgRatios(prev=>Math.abs((prev[item.id]||0)-ratio)>0.001?{...prev,[item.id]:ratio}:prev);}} style={{opacity:0,transition:'opacity .25s'}} className="w-full h-full object-contain" />
                      )}
                      {(()=>{const ratio=imgRatios[item.id]||(item.width&&item.height?item.width/item.height:1);const cw=ratio>=1?100:100*ratio;const ch=ratio>=1?100/ratio:100;const ox=(100-cw)/2;const oy=(100-ch)/2;const pos=(ax:number,ay:number)=>({left:`${ox+(ax/100)*cw}%`,top:`${oy+(ay/100)*ch}%`});return <>{(item.captchaAnnotations||[]).map(a=><span key={a.id} title={`${a.label} (${a.correct?'certo':'corrigido'})`} className={`absolute w-5 h-5 -ml-2.5 -mt-2.5 rounded-full border-2 border-white text-[10px] font-bold flex items-center justify-center ${a.correct?'bg-emerald-500 text-zinc-950':'bg-red-500 text-white'}`} style={pos(a.x,a.y)}>✓</span>)}{captcha[item.id] && <span className="absolute w-6 h-6 -ml-3 -mt-3 rounded-full bg-sky-400 border-2 border-white" style={pos(captcha[item.id].x,captcha[item.id].y)} />}</>;})()}
                      {selectMode && <span aria-hidden className={`absolute top-1.5 right-1.5 w-12 h-12 rounded-full border-2 flex items-center justify-center text-xl font-black pointer-events-none ${selectedIds.includes(item.id) ? 'bg-sky-400 border-sky-200 text-zinc-950' : 'bg-black/60 border-white/70 text-white'}`}>{selectedIds.includes(item.id) ? '✓' : ''}</span>}
                      {isSdxlGalleryItem(item) && <span className="absolute top-1.5 left-1.5 text-[10px] font-black bg-violet-500 text-white px-2 py-1 rounded-full pointer-events-none shadow">🎓 SDXL · Kaggle</span>}
                      <span className="absolute bottom-1.5 left-1.5 flex gap-1 pointer-events-none">
                        {item.feedback === 'ok' && <span className="text-[10px] font-black bg-emerald-500 text-zinc-950 px-1.5 py-0.5 rounded-full">✓ BOM</span>}
                        {item.feedback === 'nok' && <span className="text-[10px] font-black bg-red-500 text-white px-1.5 py-0.5 rounded-full">✗ MAU</span>}
                        {item.learningStatus === 'learned' && <span className="text-[10px] font-black bg-violet-500 text-white px-1.5 py-0.5 rounded-full">📚</span>}
                        {item.originalUrl && item.originalUrl !== item.imageUrl && <span className="text-[10px] font-black bg-sky-500 text-zinc-950 px-1.5 py-0.5 rounded-full">◐ A/D</span>}
                      </span>
                    </button>
                  </div>

                  <div className="sm-gallery-card-body p-3 flex flex-col gap-3 flex-1 justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-medium text-zinc-100 line-clamp-2 leading-snug" title={item.name || item.visionTitle || item.prompt}>
                          {displayGalleryTitle(item.name || item.visionTitle || item.prompt, item.provider)}
                        </p>
                        <button
                          type="button"
                          onClick={() => onTogglePin?.(item.id)}
                          title={item.pinned ? 'Estética fixada para variantes' : 'Fixar estética para manter em novas gerações'}
                          aria-label="Fixar estética"
                          className={`min-h-[26px] px-2 rounded-lg text-[10px] font-bold border shrink-0 flex items-center gap-1 ${
                            item.pinned
                              ? 'bg-amber-400 text-zinc-950 border-amber-300'
                              : 'bg-white/5 text-zinc-400 border-white/10 hover:text-zinc-200'
                          }`}
                        >
                          {item.pinned ? '★ Fixado' : '☆ Fixar'}
                        </button>
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-400 truncate">
                        {item.mode === 'code' ? `Antiga · ${item.provider}` : `Real · ${item.provider}`}
                        {' · 📁 '}{projects.find((pr) => pr.id === (item.projectId || 'geral'))?.name || 'Geral'}
                      </p>
                      <details className="mt-1.5 rounded-xl border border-white/8 bg-black/25 px-2 py-1">
                        <summary className="min-h-[44px] flex items-center cursor-pointer text-[11px] font-black text-zinc-300">··· Mais opções (nome, ajustar, aprender, descarregar)</summary>
                      <button type="button" disabled={reportedIds.includes(item.id)} onClick={() => { reportGalleryImage(item.id); setReportedIds(getImageReports().map((r) => r.imageId)); }} className="mt-1 min-h-[44px] px-2.5 rounded-lg bg-red-500/10 border border-red-400/30 text-red-200 text-[11px] font-bold disabled:opacity-60">{reportedIds.includes(item.id) ? '✓ Denunciada (guardado neste telemóvel)' : '🚩 Denunciar imagem'}</button>
                      {renameItemId === item.id ? (
                        <form className="mt-1.5 flex gap-1" onSubmit={(e) => { e.preventDefault(); const n = renameItemText.trim(); if (n) onRenameItem?.(item.id, n); setRenameItemId(null); }}>
                          <input value={renameItemText} onChange={(e) => setRenameItemText(e.target.value)} autoFocus placeholder="Nome desta imagem…" aria-label="Novo nome da imagem" className="flex-1 min-w-0 min-h-[40px] px-2 rounded-lg bg-black/50 border border-sky-400/40 text-xs text-zinc-100" />
                          <button type="submit" className="min-h-[40px] px-2.5 rounded-lg bg-sky-400 text-zinc-950 text-[11px] font-black shrink-0">Guardar</button>
                          <button type="button" onClick={() => setRenameItemId(null)} className="min-h-[40px] px-2 rounded-lg bg-white/8 text-zinc-300 text-[11px] font-bold shrink-0">✕</button>
                        </form>
                      ) : (
                        <button type="button" onClick={() => { setRenameItemId(item.id); setRenameItemText(item.name || item.visionTitle || item.prompt); }} className="mt-1 min-h-[36px] px-2 rounded-lg bg-white/5 border border-white/10 text-zinc-300 text-[10px] font-bold">✏️ Dar nome / renomear</button>
                      )}
                      {captcha[item.id] && (()=>{const c=captcha[item.id];const setC=(patch:Partial<typeof c>)=>setCaptcha(prev=>({...prev,[item.id]:{...c,...patch}}));const save=(correct:boolean)=>{const label=(c.label||c.guess).trim();if(!label)return;onCaptchaAnnotate?.(item,{id:`cap_${Date.now()}`,x:c.x,y:c.y,label,aiGuess:c.guess,correct,prompt:item.recreationPrompt||item.prompt,createdAt:Date.now()});setCaptcha(prev=>{const n={...prev};delete n[item.id];return n;});};return <div className="mt-2 rounded-xl bg-fuchsia-500/10 border border-fuchsia-400/25 p-2 text-[11px] space-y-1.5"><p className="font-semibold text-fuchsia-200">🎯 Jogo captcha: tocaste em {c.x}%,{c.y}%</p><p className="text-zinc-200">A IA acha que isto é: <b>{c.guess}</b>. Está certo?</p><input value={c.label} onChange={(e)=>setC({label:e.target.value})} placeholder="Isto é… ex.: gato, carro, boca" className="w-full min-h-[40px] px-2 rounded-lg bg-black/50 border border-white/10 text-zinc-100" /><div className="grid grid-cols-2 gap-1.5"><button type="button" onClick={()=>save(true)} className="min-h-[40px] rounded-lg bg-emerald-500 text-zinc-950 font-bold">✓ Certo</button><button type="button" onClick={()=>save(false)} className="min-h-[40px] rounded-lg bg-red-500 text-white font-bold">✗ Errado, é isto</button></div></div>;})()}
                      {!!item.captchaAnnotations?.length && <p className="mt-1 text-[11px] text-fuchsia-200">🎯 {item.captchaAnnotations.length} ponto(s) captcha guardado(s) para treino.</p>}
                      {item.originalUrl && item.originalUrl !== item.imageUrl && (() => { return (
                        <div className="mt-2">
                          <BeforeAfterCompare beforeUrl={item.originalUrl} afterUrl={item.imageUrl} name={item.name || item.visionTitle || item.prompt} download />
                          <p className="text-[11px] font-semibold text-zinc-200">Gostaste desta edição?</p>
                          <input value={editWhy[item.id] || ''} onChange={(e) => setEditWhy((prev) => ({ ...prev, [item.id]: e.target.value }))} placeholder="O que devia ser melhor? Ex.: luz demais na cara" className="mt-1 w-full min-h-[40px] px-2 rounded-lg bg-black/50 border border-white/10 text-[11px] text-zinc-100" />
                          <div className="mt-1 grid grid-cols-2 gap-1.5">
                            <button type="button" onClick={() => onEditFeedback?.(item, true, editWhy[item.id] || 'edição aprovada no antes/depois')} className="min-h-[40px] rounded-lg bg-emerald-500 text-zinc-950 text-[11px] font-bold">✓ Gostei</button>
                            <button type="button" onClick={() => onEditFeedback?.(item, false, editWhy[item.id] || 'edição não aprovada no antes/depois')} className="min-h-[40px] rounded-lg bg-red-500 text-white text-[11px] font-bold">✗ Não gostei</button>
                          </div>
                        </div>); })()}
                      <details className="mt-2 rounded-xl bg-emerald-500/8 border border-emerald-400/25 p-2 text-[11px]">
                        <summary className="cursor-pointer font-bold text-emerald-200">✨ Ajustar com prompt (linguagem natural)</summary>
                        <p className="mt-1 text-zinc-400">Ex.: “mais luz e cores vivas”, “preto e branco”, “mais quente”, “rodar”, “ajusta automaticamente”. Usa as ferramentas da app; guarda antes/depois.</p>
                        <div className="mt-1.5 flex flex-wrap gap-1">{buildEditSuggestions(item).map((sg) => <button key={sg} type="button" onClick={() => setEditPrompt((prev) => ({ ...prev, [item.id]: sg }))} className="min-h-[36px] px-2.5 rounded-full bg-white/8 border border-white/12 text-zinc-100 text-[10px] font-semibold">💡 {sg}</button>)}</div>
                        <input value={editPrompt[item.id] || ''} onChange={(e) => setEditPrompt((prev) => ({ ...prev, [item.id]: e.target.value }))} placeholder="O que queres ajustar nesta imagem?" className="mt-1.5 w-full min-h-[44px] px-2 rounded-lg bg-black/50 border border-white/10 text-xs text-zinc-100" />
                        <button type="button" disabled={editBusy === item.id || !(editPrompt[item.id] || '').trim()} onClick={async () => {
                          const ask = (editPrompt[item.id] || '').trim(); const plan = parseNaturalEdit(ask);
                          if (!plan.actions.length) { setEditNotice((prev) => ({ ...prev, [item.id]: plan.unsupported.join('; ') || 'Não percebi um ajuste que eu consiga fazer aqui. Tenta: mais luz, cores vivas, contraste, quente/frio, preto e branco, sépia, vinheta, rodar, espelhar.' })); return; }
                          setEditBusy(item.id);
                          try { const url = await applyNaturalEdit(item.imageUrl, plan); onNaturalEdit?.(item, url, ask, plan.actions); setEditNotice((prev) => ({ ...prev, [item.id]: `Feito: ${plan.actions.join(', ')}.${plan.unsupported.length ? ' Não fiz: ' + plan.unsupported.join('; ') : ''} Compara no antes/depois acima.` })); }
                          catch { setEditNotice((prev) => ({ ...prev, [item.id]: 'Não consegui ajustar esta imagem (proteção do navegador/CORS). Importa-a para a galeria e tenta outra vez.' })); }
                          finally { setEditBusy(null); }
                        }} className="mt-1.5 w-full min-h-[44px] rounded-lg bg-emerald-500 text-zinc-950 text-xs font-bold disabled:opacity-40">{editBusy === item.id ? 'A ajustar…' : 'Aplicar ajuste'}</button>
                        {editNotice[item.id] && <p role="status" className="mt-1.5 text-emerald-100">{editNotice[item.id]}</p>}
                      </details>
                      {!(item.originalUrl && item.originalUrl !== item.imageUrl) && !item.svgCode && <div className="mt-2 flex flex-wrap items-center gap-2"><span className="text-[11px] text-zinc-400">Descarregar exatamente como guardado:</span><ExactDownloadButtons url={item.imageUrl} name={item.name || item.visionTitle || item.prompt} compact /></div>}
                      {item.feedbackNote && <p className="mt-1 text-[11px] text-amber-200">📝 {item.feedbackNote}</p>}
                      {(item.description || item.learningStatus) && (
                        <details className="mt-2 rounded-xl bg-white/[0.04] border border-white/10 p-2 text-[11px] leading-relaxed text-zinc-300"><summary className="cursor-pointer font-semibold text-zinc-200">Aprendizagem e validação</summary>
                          <p className="font-semibold text-sky-300">
                            {item.learningStatus === 'learned' ? '📚 Aprendida por visão' : item.learningStatus === 'error' ? '⚠️ Por aprender' : '⏳ A aprender'}
                            {item.sourceKind === 'meta-ai' ? ' · Meta AI externa' : item.sourceKind === 'external' ? ' · externa' : ''}
                          </p>
                          {(item.visionTitle || item.name) && <p className="mt-1"><b className="text-zinc-100">Título:</b> {item.visionTitle || item.name}</p>}
                          {item.meaning && <p className="mt-1"><b className="text-zinc-100">O que significa:</b> {item.meaning}</p>}
                          {item.description && <p className="mt-1"><b className="text-zinc-100">Descrição completa:</b> {item.description}</p>}
                          {item.composition && <p className="mt-1 text-zinc-400">Composição: {item.composition}</p>}
                          {item.style && <p className="mt-1 text-zinc-400">Estilo: {item.style}</p>}
                          {!!item.tags?.length && <p className="mt-1 text-sky-200/80">{item.tags.slice(0, 6).map((tag) => `#${tag}`).join(' ')}</p>}
                          {item.learningError && <p className="mt-1 text-amber-200 line-clamp-2">{item.learningError}</p>}
                          {item.recreationPrompt && <details className="mt-2 rounded-lg bg-black/35 border border-white/8 px-2 py-1.5"><summary className="cursor-pointer font-semibold text-violet-200">Prompt que a visão percebeu</summary><p className="mt-1 text-zinc-200">{item.recreationPrompt}</p>{item.context && <p className="mt-1 text-zinc-400">Contexto: {item.context}</p>}{!!item.objects?.length && <p className="mt-1">Objetos: {item.objects.join(', ')}</p>}{!!item.colors?.length && <p className="mt-1">Cores: {item.colors.join(', ')}</p>}{item.prompt && <p className="mt-1 text-zinc-400">Título/prompt original: {item.prompt}</p>}{item.attribution && <p className="mt-1 text-emerald-200">Fonte/licença: {item.attribution}</p>}{item.sourceUrl && <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-1 block font-bold text-sky-300">Abrir fonte original ↗</a>}</details>}
                          {item.learningStatus === 'learned' && (()=>{const points=[item.visionTitle?`título: ${item.visionTitle}`:'',item.meaning?'significado da imagem':'',item.description?'descrição completa':'',...(item.objects||[]).slice(0,4).map(x=>`objeto: ${x}`),...(item.tags||[]).slice(0,3).map(x=>`tag: ${x}`),...(item.colors||[]).slice(0,2).map(x=>`cor: ${x}`),item.style?`estilo: ${item.style}`:'',item.recreationPrompt?'prompt de recriação':''].filter(Boolean);const v=validation[item.id]||{right:item.visionValidation?.right||[],wrong:item.visionValidation?.wrong||[],note:item.visionValidation?.note||''};const setV=(next:{right:string[];wrong:string[];note:string})=>setValidation(prev=>({...prev,[item.id]:next}));return <div className="mt-2 space-y-1.5"><p className="font-semibold text-zinc-100">Validar visão: marca certo/errado</p>{points.map(point=><div key={point} className="flex items-center gap-1"><span className="flex-1 min-w-0 truncate">{point}</span><button type="button" aria-label={`Certo: ${point}`} onClick={()=>setV({right:Array.from(new Set([...v.right,point])),wrong:v.wrong.filter(x=>x!==point),note:v.note})} className={`min-h-[36px] px-2 rounded-lg font-bold ${v.right.includes(point)?'bg-emerald-500 text-zinc-950':'bg-white/8 text-zinc-200'}`}>✓</button><button type="button" aria-label={`Errado: ${point}`} onClick={()=>setV({wrong:Array.from(new Set([...v.wrong,point])),right:v.right.filter(x=>x!==point),note:v.note})} className={`min-h-[36px] px-2 rounded-lg font-bold ${v.wrong.includes(point)?'bg-red-500 text-white':'bg-white/8 text-zinc-200'}`}>✗</button></div>)}<input value={v.note} onChange={(e)=>setV({...v,note:e.target.value})} placeholder="O que está errado/certo? Ex.: não é gato, é cão" className="w-full min-h-[40px] px-2 rounded-lg bg-black/50 border border-white/10 text-[11px] text-zinc-100" /><button type="button" onClick={()=>onValidateVision?.(item,v.right,v.wrong,v.note)} className="w-full min-h-[40px] rounded-lg bg-violet-500 text-white text-[11px] font-bold">Guardar validação e ensinar</button>{item.visionValidation && <p className="text-emerald-200">Validação guardada: {item.visionValidation.right.length} certo(s), {item.visionValidation.wrong.length} errado(s).</p>}</div>;})()}
                        </details>
                      )}
                      </details>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/6">
                        <button
                          type="button"
                          onClick={() => onUpdateFeedback?.(item.id, 'ok')}
                          className={`flex-1 min-h-[44px] rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors ${
                            item.feedback === 'ok'
                              ? 'bg-emerald-500 text-zinc-950'
                              : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          ✓ OK
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateFeedback?.(item.id, 'nok')}
                          className={`flex-1 min-h-[44px] rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors ${
                            item.feedback === 'nok'
                              ? 'bg-red-500 text-white'
                              : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          ✗ Não OK
                        </button>
                      </div>

                      <button type="button" disabled={sdxlBusyId === item.id} onClick={() => void improveWithSdxl(item)}
                        title="Nova geração SDXL no Kaggle a partir do prompt desta imagem; original intacta"
                        className="sm-card-secondary w-full min-h-[48px] rounded-xl bg-white/5 border border-white/12 text-zinc-100 text-xs font-black disabled:opacity-50">
                        {sdxlBusyId === item.id ? '🎓 A enfileirar SDXL…' : '🎓 Melhorar com SDXL'}
                      </button>
                      {projects.length > 1 && (
                        <div className="sm-card-secondary">
                          <button type="button" aria-label="Mover imagem para pasta" aria-expanded={moveMenuFor === item.id}
                            onClick={() => setMoveMenuFor((v) => (v === item.id ? null : item.id))}
                            className="w-full min-h-[44px] px-2.5 rounded-xl bg-white/5 border border-white/10 text-zinc-200 text-[11px] font-bold flex items-center justify-between gap-2">
                            <span className="truncate">📁 Mover · {projects.find((x) => x.id === (item.projectId || 'geral'))?.name || 'Geral'}</span>
                            <span aria-hidden>{moveMenuFor === item.id ? '▴' : '▾'}</span>
                          </button>
                          {moveMenuFor === item.id && (
                            <div role="menu" aria-label="Pastas para mover a imagem" className="mt-1 grid gap-1">
                              {projects.map((proj) => {
                                const current = proj.id === (item.projectId || 'geral');
                                return (
                                  <button key={proj.id} type="button" role="menuitem" disabled={current} aria-current={current ? 'true' : undefined}
                                    onClick={() => { onMoveItemToProject?.(item.id, proj.id); setMoveMenuFor(null); setFolderNotice(`Imagem movida para “${proj.name}”.`); }}
                                    className={`min-h-[44px] px-3 rounded-xl text-left text-xs font-bold flex items-center justify-between gap-2 ${current ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200' : 'bg-black/50 border border-white/10 text-zinc-100'}`}>
                                    <span className="truncate">📁 {proj.name}</span>{current && <span>atual ✓</span>}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditItem(item)}
                          className="flex-1 min-h-[44px] px-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Editar
                        </button>

                        <button type="button" onClick={() => setStudio({ traceUrl: item.imageUrl, prompt: item.prompt })} title="Desenhar por cima / trace desta imagem" className="sm-card-secondary min-h-[48px] px-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 text-[11px] font-semibold flex items-center justify-center gap-1">🎨 Desenhar por cima</button>
                        {!item.svgCode && onLearnItem && (
                          <button
                            type="button"
                            disabled={learningIds.includes(item.id)}
                            onClick={() => {
                              if (learningIds.includes(item.id)) return;
                              setLearningIds((prev) => [...prev, item.id]);
                              void Promise.resolve(onLearnItem(item)).finally(() =>
                                setLearningIds((prev) => prev.filter((x) => x !== item.id)),
                              );
                            }}
                            title="Visão descreve contexto, estilo, tags e prompt; guarda par imagem+prompt para Kaggle"
                            className="sm-card-secondary min-h-[44px] px-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 text-[11px] font-semibold flex items-center justify-center gap-1 disabled:opacity-60"
                          >
                            {learningIds.includes(item.id) ? '⏳ A aprender…' : item.learningStatus === 'learned' ? '📚 Reaprender' : '📚 Aprender'}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleExportItem(item)}
                          title={item.svgCode ? 'Exportar .SVG' : 'Exportar .PNG'}
                          aria-label="Exportار imagem"
                          className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-white/12 text-zinc-300 flex items-center justify-center"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setPendingDelete({ kind: 'item', id: item.id, name: item.name || item.visionTitle || item.prompt || 'esta imagem' })}
                          aria-label="Apagar imagem"
                          className="sm-card-secondary min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300 flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {studio && (
        <DrawingStudio settings={settings} initialTraceUrl={studio.traceUrl} initialPrompt={studio.prompt} onFeedback={onDrawingFeedback} onClose={() => setStudio(null)} onSave={(p) => { onSaveDrawing?.(p); setStudio(null); setSearchQuery(''); setFolderNotice('✅ Desenho final guardado e verificado — está no topo da galeria, exatamente como editaste.'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} /> // desenho-guardar-final-v153
      )}
      {reviewOpen && (() => {
        const queue = ordered.filter((i) => !reviewedIds.includes(i.id));
        const item = queue[0];
        const finish = (ok: boolean, why: string) => { if (!item) return; onSwipeFeedback?.(item, ok, why); setReviewedIds((r) => [...r, item.id]); setDragX(0); setWhyFor(null); setWhyChips([]); setWhyText(''); };
        return (
          <div role="dialog" aria-label="Rever imagens com swipe" className="fixed inset-0 z-[70] bg-[#050706]/97 flex flex-col p-3">
            <div className="flex items-center gap-2"><p className="flex-1 text-sm font-bold text-zinc-100">👆 Rever: arrasta → bom · ← mau</p><span className="text-xs text-zinc-400">{reviewedIds.length}/{ordered.length}</span>
              <button type="button" onClick={() => setReviewOpen(false)} aria-label="Fechar revisão" className="min-h-[44px] min-w-[44px] rounded-xl bg-white/8 text-zinc-200 flex items-center justify-center"><X className="w-5 h-5" /></button></div>
            {!item ? <div className="flex-1 flex flex-col items-center justify-center text-center gap-3"><p className="text-lg font-bold text-zinc-100">🎉 Revisão terminada</p><p className="text-sm text-zinc-400">O feedback e os porquês ficaram guardados como lições para a IA aprender.</p><button type="button" onClick={() => setReviewOpen(false)} className="min-h-[48px] px-5 rounded-2xl bg-emerald-500 text-zinc-950 font-bold">Fechar</button></div>
            : whyFor ? (
              <div className="flex-1 min-h-0 overflow-y-auto py-3 space-y-3">
                <img src={whyFor.imageUrl} alt={whyFor.prompt} className="w-full max-h-[38dvh] object-contain rounded-2xl bg-black/50" />
                <p className="text-sm font-bold text-red-200">✗ Ficou mau — porquê? Isto ensina a IA.</p>
                <div className="flex flex-wrap gap-1.5">{['cores erradas','anatomia/mãos','texto ilegível','estilo não é o meu','prompt mal percebido','qualidade baixa','objeto errado','composição'].map((c) => <button key={c} type="button" onClick={() => setWhyChips((p) => p.includes(c) ? p.filter((x) => x !== c) : [...p, c])} className={`min-h-[44px] px-3 rounded-full text-xs font-semibold ${whyChips.includes(c) ? 'bg-red-500 text-white' : 'bg-white/6 text-zinc-200 border border-white/10'}`}>{c}</button>)}</div>
                <textarea value={whyText} onChange={(e) => setWhyText(e.target.value)} rows={3} placeholder="Ex.: o gato ficou com 3 patas e fundo escuro demais…" className="w-full rounded-2xl bg-black/50 border border-white/12 p-3 text-sm text-zinc-100" />
                <div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => { setWhyFor(null); setDragX(0); }} className="min-h-[52px] rounded-2xl bg-white/8 text-zinc-100 font-bold">Voltar</button>
                <button type="button" onClick={() => finish(false, [...whyChips, whyText.trim()].filter(Boolean).join('; ') || 'sem motivo indicado')} className="min-h-[52px] rounded-2xl bg-red-500 text-white font-bold">Guardar e aprender</button></div>
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col py-3 gap-3">
                <div className="relative flex-1 min-h-0 rounded-3xl overflow-hidden bg-black/60 border border-white/12 touch-none select-none"
                  style={{ transform: `translateX(${dragX}px) rotate(${dragX / 28}deg)`, transition: dragStart.current === null ? 'transform .18s' : 'none' }}
                  onPointerDown={(e) => { dragStart.current = e.clientX; (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId); }}
                  onPointerMove={(e) => { if (dragStart.current !== null) setDragX(e.clientX - dragStart.current); }}
                  onPointerUp={() => { const dx = dragX; dragStart.current = null; if (dx > 90) finish(true, 'aprovada no swipe'); else if (dx < -90) { setWhyFor(item); setDragX(0); } else setDragX(0); }}
                  onPointerCancel={() => { dragStart.current = null; setDragX(0); }}>
                  <img src={item.imageUrl} alt={item.prompt} draggable={false} className="absolute inset-0 w-full h-full object-contain" />
                  {dragX > 24 && <span className="absolute top-4 left-4 text-2xl font-black text-emerald-400 border-4 border-emerald-400 rounded-xl px-3 py-1 -rotate-12 bg-black/40">BOM ✓</span>}
                  {dragX < -24 && <span className="absolute top-4 right-4 text-2xl font-black text-red-400 border-4 border-red-400 rounded-xl px-3 py-1 rotate-12 bg-black/40">MAU ✗</span>}
                </div>
                <p className="text-xs text-zinc-300 line-clamp-2">{displayGalleryTitle(item.name || item.prompt, item.provider)}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setWhyFor(item)} className="min-h-[56px] rounded-2xl bg-red-500/15 border border-red-400/40 text-red-200 text-lg font-black">✗ Mau</button>
                  <button type="button" onClick={() => finish(true, 'aprovada no swipe')} className="min-h-[56px] rounded-2xl bg-emerald-500 text-zinc-950 text-lg font-black">✓ Bom</button>
                </div>
              </div>
            )}
          </div>
        );
      })()}
      <ConfirmDialog
        open={!!pendingDelete}
        title={pendingDelete?.kind === 'project' ? `Apagar a pasta “${pendingDelete.name}”?` : pendingDelete?.kind === 'bulk' ? `Apagar ${pendingDelete.count} imagem(ns) selecionadas?` : 'Apagar esta imagem?'}
        message={pendingDelete?.kind === 'project'
          ? `As ${pendingDelete.count} imagem(ns) passam para outra pasta — não são apagadas.`
          : pendingDelete?.kind === 'bulk'
            ? `As ${pendingDelete.count} imagens selecionadas saem da galeria deste telemóvel.`
            : `“${pendingDelete?.kind === 'item' ? pendingDelete.name.slice(0, 80) : ''}” sai da galeria.`}
        detail={pendingDelete?.kind === 'project' ? 'A conversa deste projeto também é apagada. Esta ação não tem desfazer.' : 'Esta ação não tem desfazer.'}
        confirmLabel={pendingDelete?.kind === 'project' ? 'Apagar pasta' : pendingDelete?.kind === 'bulk' ? `Apagar ${pendingDelete.count} imagens` : 'Apagar imagem'}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return;
          if (pendingDelete.kind === 'project') {
            onDeleteProject?.(pendingDelete.id);
            setFolderNotice(`Pasta “${pendingDelete.name}” apagada; imagens guardadas noutra pasta.`);
          } else if (pendingDelete.kind === 'bulk') {
            if (onDeleteItems) onDeleteItems(pendingDelete.ids);
            else pendingDelete.ids.forEach((id) => onDeleteItem(id));
            setInboxNotice(`🗑️ ${pendingDelete.count} imagem(ns) apagada(s). Galeria com ${Math.max(0, gallery.length - pendingDelete.count)} imagem(ns).`);
            exitSelect();
          } else {
            onDeleteItem(pendingDelete.id);
          }
          setPendingDelete(null);
        }}
      />
    </div>
  );
};
