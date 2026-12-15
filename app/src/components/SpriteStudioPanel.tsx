// sprites-licenciados-pintar-js3d-v185: biblioteca de sprites dentro do
// Estúdio 3D — pesquisa licenciada, pintar pixel-a-pixel, importar de fora,
// projetos/pastas e código JavaScript 3D editável com prévia.
import React, { useMemo, useRef, useState } from 'react';
import { Code2, Download, FolderPlus, ImagePlus, Paintbrush, Search, Trash2, Upload } from 'lucide-react';
import type { GalleryItem } from '../types/spaceMemory';
import { galleryItemLabel } from '../services/chatGalleryTasks';
import { inspectUpload } from '../services/uploadGuard'; // bloqueio-apk-executaveis-uploads-sandbox-v244
import { searchLicensedImages, triggerUnsplashDownload, type LicensedImageResult, type LicensedImageSource, type StockImageKeys } from '../services/imageWebSearch';
import {
  addSpriteAsset, buildJs3DCode, buildJs3DHtml, buildPixelSpriteSvg, floodFillPixels,
  licensedSpriteToGalleryItem, loadSpriteAssets, loadSpriteProjects, mirrorPixels, paintPixel,
  pixelSpriteDataUrl, rankSpriteResults, saveSpriteAssets, saveSpriteProjects, spriteFolders,
  spriteSearchQuery, upsertSpriteProject, validateSpriteImport,
  type PixelGrid, type SpriteAsset, type SpriteProject,
} from '../services/spriteStudio';
import { downloadStudio3D, type Studio3DProject } from '../services/studio3d';

const PAINT_COLORS = ['#111827', '#f8fafc', '#ef4444', '#f97316', '#facc15', '#10b981', '#38bdf8', '#3b82f6', '#8b5cf6', '#ec4899', '#92400e', '#f2c49b'];
const GRID = 16;

async function fileToSpriteDataUrl(file: File): Promise<{ url: string; width: number; height: number }> {
  const raw = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('leitura do ficheiro falhou'));
    r.readAsDataURL(file);
  });
  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) return { url: raw, width: 512, height: 512 };
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('não consegui ler esta imagem'));
    i.src = raw;
  });
  const scale = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { url: raw, width: img.naturalWidth, height: img.naturalHeight };
  ctx.drawImage(img, 0, 0, w, h);
  return { url: canvas.toDataURL('image/png'), width: w, height: h };
}

export function SpriteStudioPanel({ gallery, activeProjectId, stockKeys, scene, onSaveGalleryItem, onAddToScene, onNotice }: {
  gallery: GalleryItem[];
  activeProjectId: string;
  stockKeys: StockImageKeys;
  scene: Studio3DProject;
  onSaveGalleryItem: (item: GalleryItem) => void;
  onAddToScene: (item: GalleryItem) => void;
  onNotice: (msg: string) => void;
}) {
  const [projects, setProjects] = useState<SpriteProject[]>(() => loadSpriteProjects());
  const [assets, setAssets] = useState<SpriteAsset[]>(() => loadSpriteAssets());
  const [folder, setFolder] = useState('Sprites');
  const [projectName, setProjectName] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LicensedImageResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [grid, setGrid] = useState<PixelGrid>({});
  const [paintColor, setPaintColor] = useState('#10b981');
  const [paintTool, setPaintTool] = useState<'paint' | 'erase' | 'fill'>('paint');
  const [spriteName, setSpriteName] = useState('O meu sprite');
  const [code, setCode] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const folders = useMemo(() => spriteFolders(projects, assets), [projects, assets]);
  const imageById = useMemo(() => new Map(gallery.map((g) => [g.id, g.imageUrl])), [gallery]);
  const folderAssets = assets.filter((a) => a.folder === folder);
  const folderProjects = projects.filter((p) => p.folder === folder);

  const persistProjects = (list: SpriteProject[]) => { setProjects(list); saveSpriteProjects(list); };
  const persistAssets = (list: SpriteAsset[]) => { setAssets(list); saveSpriteAssets(list); };

  const createProject = () => {
    const name = projectName.trim() || scene.name || 'Projeto sprite';
    const { list, project, created } = upsertSpriteProject(projects, { name, folder, code });
    persistProjects(list);
    setProjectName('');
    onNotice(created ? `📁 Projeto “${project.name}” criado na pasta “${project.folder}”.` : `📁 Projeto “${project.name}” atualizado na pasta “${project.folder}”.`);
  };

  const search = async () => {
    const term = query.trim();
    if (!term || searching) return;
    setSearching(true);
    try {
      const sources: LicensedImageSource[] = ['Openverse', 'Wikimedia Commons'];
      if (stockKeys.pexelsKey?.trim()) sources.push('Pexels');
      if (stockKeys.pixabayKey?.trim()) sources.push('Pixabay');
      if (stockKeys.unsplashKey?.trim()) sources.push('Unsplash');
      const outcome = await searchLicensedImages(spriteSearchQuery(term), { sources, limit: 18, keys: stockKeys });
      const ranked = rankSpriteResults(outcome.results, term).slice(0, 18);
      setResults(ranked);
      onNotice(ranked.length
        ? `🎨 ${ranked.length} sprite(s) licenciado(s) para “${term}” — toca num para importar para a galeria, pasta “${folder}” e cena 3D.`
        : `Sem sprites licenciados para “${term}”${outcome.errors.length ? ` (${outcome.errors[0]})` : ''}. Tenta outro termo ou pinta/importa o teu.`);
    } catch (e) {
      onNotice(`Pesquisa de sprites falhou: ${e instanceof Error ? e.message : 'erro de rede'}. Nada foi importado.`);
    } finally { setSearching(false); }
  };

  const importLicensed = (r: LicensedImageResult) => {
    const item = licensedSpriteToGalleryItem(r, activeProjectId, folder);
    onSaveGalleryItem(item);
    onAddToScene(item);
    const { list } = addSpriteAsset(assets, {
      name: r.title, folder, source: 'licensed', galleryId: item.id, imageUrl: r.imageUrl,
      attribution: r.attribution, license: r.license, sourceUrl: r.sourceUrl,
    });
    persistAssets(list);
    if (r.downloadTriggerUrl) void triggerUnsplashDownload(r.downloadTriggerUrl, stockKeys.unsplashKey || '');
    onNotice(`✓ Sprite licenciado importado: “${r.title}” (${r.license}). Atribuição guardada; entrou na cena 3D.`);
  };

  const savePainted = () => {
    if (!Object.keys(grid).length) { onNotice('Pinta pelo menos um píxel antes de guardar o sprite.'); return; }
    const name = spriteName.trim() || 'O meu sprite';
    const item: GalleryItem = {
      id: `img_sprite_paint_${Date.now()}`, projectId: activeProjectId, prompt: name, name,
      mode: 'code', provider: 'Sprite pintado · Space Memory', imageUrl: pixelSpriteDataUrl(grid, GRID),
      svgCode: buildPixelSpriteSvg(grid, GRID), createdAt: Date.now(), width: GRID * 32, height: GRID * 32,
      sourceKind: 'generated', tags: ['sprite', 'pixel-art', folder],
    };
    onSaveGalleryItem(item);
    onAddToScene(item);
    persistAssets(addSpriteAsset(assets, { name, folder, source: 'painted', galleryId: item.id }).list);
    onNotice(`🎨 Sprite “${name}” guardado na galeria/pasta “${folder}” e metido na cena 3D.`);
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    const scan = await inspectUpload(file, 'image'); if (!scan.ok) { onNotice(scan.reason); return; }
    const problem = validateSpriteImport(file);
    if (problem) { onNotice(problem); return; }
    try {
      const { url, width, height } = await fileToSpriteDataUrl(file);
      const name = file.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 48) || 'Sprite importado';
      const item: GalleryItem = {
        id: `img_sprite_imp_${Date.now()}`, projectId: activeProjectId, prompt: name, name,
        mode: 'real', provider: 'Sprite importado de fora', imageUrl: url, createdAt: Date.now(),
        width, height, sourceKind: 'imported', originalFileName: file.name, tags: ['sprite', 'importado', folder],
      };
      onSaveGalleryItem(item);
      onAddToScene(item);
      persistAssets(addSpriteAsset(assets, { name, folder, source: 'imported', galleryId: item.id }).list);
      onNotice(`⬆ Sprite “${name}” importado para a galeria/pasta “${folder}” e cena 3D (máx. 1024px, transparência mantida).`);
    } catch (e) {
      onNotice(`Importação falhou: ${e instanceof Error ? e.message : 'erro desconhecido'}.`);
    }
  };

  const generateCode = () => {
    const next = buildJs3DCode(scene, imageById);
    setCode(next);
    setShowPreview(true);
    onNotice('💻 Código JavaScript 3D gerado da cena (canvas próprio, sem CDN). Edita, pré-visualiza ou descarrega JS/HTML.');
    return next;
  };

  const saveCodeToProject = () => {
    const current = code || generateCode();
    const name = projectName.trim() || scene.name || 'Projeto sprite';
    const { list, project } = upsertSpriteProject(projects, { name, folder, code: current });
    persistProjects(list);
    onNotice(`💾 Código JS 3D guardado no projeto “${project.name}” (pasta “${project.folder}”).`);
  };

  return (
    <section aria-label="Sprites e código JS 3D" data-sprites="sprites-licenciados-pintar-js3d-v185"
      className="rounded-2xl border border-emerald-300/20 bg-emerald-400/[.04] p-3 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-bold flex-1">🎨 Sprites · projetos · JS 3D</h3>
        <span className="text-[11px] text-zinc-400">só fontes licenciadas · sem Google/Bing</span>
      </div>

      {/* Pastas e projetos */}
      <div className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Pastas de sprites">
        {folders.map((f) => (
          <button key={f} type="button" onClick={() => setFolder(f)} aria-pressed={folder === f}
            className={`shrink-0 min-h-[40px] px-3 rounded-xl text-xs font-bold border ${folder === f ? 'bg-emerald-400 text-emerald-950 border-emerald-300' : 'bg-white/6 border-white/10'}`}>
            📁 {f}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <input aria-label="Nome do projeto de sprites" value={projectName} onChange={(e) => setProjectName(e.target.value)}
          placeholder="Novo projeto (ex.: Aventura)" className="flex-1 min-w-[160px] min-h-[44px] rounded-xl bg-black/35 border border-white/10 px-3 text-sm" />
        <button type="button" onClick={createProject} className="min-h-[44px] px-3 rounded-xl bg-emerald-400/20 text-emerald-100 text-xs font-bold flex items-center gap-1">
          <FolderPlus className="w-4 h-4" /> Criar projeto na pasta
        </button>
      </div>
      {!!folderProjects.length && (
        <ul className="space-y-1">
          {folderProjects.map((p) => (
            <li key={p.id} className="flex items-center gap-2 rounded-lg bg-black/25 px-2.5 py-1.5 text-xs">
              <span className="flex-1 truncate">📦 {p.name}{p.code ? ' · com código JS' : ''}</span>
              {p.code && <button type="button" onClick={() => { setCode(p.code); setShowPreview(true); }} className="min-h-[36px] px-2 rounded-lg bg-white/7 font-semibold">Abrir código</button>}
              <button type="button" aria-label={`Apagar projeto ${p.name}`}
                onClick={() => persistProjects(projects.filter((x) => x.id !== p.id))}
                className="min-h-[36px] min-w-[36px] rounded-lg bg-red-400/15 text-red-200"><Trash2 className="w-4 h-4 mx-auto" /></button>
            </li>
          ))}
        </ul>
      )}
      {!!folderAssets.length && (
        <p className="text-[11px] text-zinc-400">Na pasta “{folder}”: {folderAssets.slice(0, 8).map((a) => a.name).join(' · ')}{folderAssets.length > 8 ? ` · +${folderAssets.length - 8}` : ''}</p>
      )}

      {/* Pesquisa licenciada */}
      <div className="space-y-2">
        <div className="flex gap-1.5">
          <input aria-label="Pesquisar sprites licenciados" value={query} onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void search(); }}
            placeholder="Procurar sprites licenciados (ex.: robô, gato, cavaleiro)"
            className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-black/35 border border-white/10 px-3 text-sm" />
          <button type="button" disabled={searching} onClick={() => void search()}
            className="min-h-[44px] px-3 rounded-xl bg-emerald-400 text-emerald-950 text-xs font-bold flex items-center gap-1 disabled:opacity-50">
            <Search className="w-4 h-4" /> {searching ? 'A procurar…' : 'Procurar'}
          </button>
        </div>
        <p className="text-[11px] text-zinc-400">Openverse/Wikimedia sem chave; Pexels/Pixabay/Unsplash só com a tua chave nas Definições. Licença e atribuição ficam guardadas.</p>
        {!!results.length && (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {results.map((r) => (
              <button key={r.id} type="button" onClick={() => importLicensed(r)}
                title={`${r.attribution}\nTocar: importar para galeria + cena 3D`}
                className="rounded-xl border border-white/10 bg-black/30 p-1.5 text-left hover:border-emerald-300/50">
                <img src={r.thumbUrl} alt={r.title} loading="lazy" className="w-full h-[72px] object-contain rounded-lg bg-white/5" />
                <span className="block text-[10px] truncate mt-1">{r.title}</span>
                <span className="block text-[10px] text-emerald-300 truncate">{r.source} · {r.license}</span>
                <span className="block text-[10px] text-zinc-500 truncate">{r.creator}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Pintar + importar */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <h4 className="text-xs font-bold flex items-center gap-1.5"><Paintbrush className="w-4 h-4 text-emerald-300" /> Pintar sprite (pixel art {GRID}×{GRID})</h4>
          <div className="flex flex-wrap gap-1" aria-label="Cores do sprite">
            {PAINT_COLORS.map((c) => (
              <button key={c} type="button" aria-label={`Cor ${c}`} aria-pressed={paintColor === c && paintTool !== 'erase'}
                onClick={() => { setPaintColor(c); if (paintTool === 'erase') setPaintTool('paint'); }}
                className={`w-8 h-8 rounded-lg border-2 ${paintColor === c && paintTool !== 'erase' ? 'border-emerald-300' : 'border-white/15'}`}
                style={{ background: c }} />
            ))}
            <input type="color" aria-label="Cor personalizada do sprite" value={paintColor}
              onChange={(e) => { setPaintColor(e.target.value); setPaintTool('paint'); }}
              className="w-8 h-8 rounded-lg bg-black/35 border border-white/15" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {([['paint', '🖌️ Pintar'], ['fill', '🪣 Encher'], ['erase', '🧽 Apagar']] as const).map(([tool, label]) => (
              <button key={tool} type="button" aria-pressed={paintTool === tool} onClick={() => setPaintTool(tool)}
                className={`min-h-[40px] px-2.5 rounded-lg text-xs font-bold ${paintTool === tool ? 'bg-emerald-400 text-emerald-950' : 'bg-white/7'}`}>{label}</button>
            ))}
            <button type="button" onClick={() => setGrid((g) => mirrorPixels(g, GRID))} className="min-h-[40px] px-2.5 rounded-lg bg-white/7 text-xs font-semibold">🪞 Espelhar</button>
            <button type="button" onClick={() => setGrid({})} className="min-h-[40px] px-2.5 rounded-lg bg-white/7 text-xs font-semibold">Limpar</button>
          </div>
          <div className="grid w-full max-w-[320px] aspect-square rounded-xl overflow-hidden border border-white/15 bg-[repeating-conic-gradient(#27272a_0_25%,#18181b_0_50%)] bg-[length:24px_24px]"
            style={{ gridTemplateColumns: `repeat(${GRID}, minmax(0,1fr))` }} aria-label="Grelha para pintar sprite">
            {Array.from({ length: GRID * GRID }, (_, idx) => {
              const x = idx % GRID, y = Math.floor(idx / GRID);
              return (
                <button key={idx} type="button" aria-label={`Píxel ${x + 1},${y + 1}`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    const color = paintTool === 'erase' ? null : paintColor;
                    setGrid((g) => paintTool === 'fill' ? floodFillPixels(g, GRID, x, y, color) : paintPixel(g, GRID, x, y, color));
                  }}
                  className="aspect-square border border-white/[.04] touch-none"
                  style={{ background: grid[idx] || 'transparent' }} />
              );
            })}
          </div>
          <div className="flex gap-1.5">
            <input aria-label="Nome do sprite pintado" value={spriteName} onChange={(e) => setSpriteName(e.target.value)}
              className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-black/35 border border-white/10 px-3 text-sm" />
            <button type="button" onClick={savePainted} className="min-h-[44px] px-3 rounded-xl bg-emerald-400 text-emerald-950 text-xs font-bold">Guardar sprite</button>
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-bold flex items-center gap-1.5"><Upload className="w-4 h-4 text-emerald-300" /> Importar de fora</h4>
          <p className="text-[11px] text-zinc-400">PNG/JPG/WebP/GIF/SVG até 12 MB. Entra na galeria, na pasta “{folder}” e na cena 3D; raster é reduzido a 1024px mantendo transparência.</p>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" className="hidden"
            aria-label="Importar sprite de fora"
            onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = ''; }} />
          <button type="button" onClick={() => fileRef.current?.click()}
            className="min-h-[44px] px-3 rounded-xl bg-white/7 text-xs font-bold flex items-center gap-1.5">
            <ImagePlus className="w-4 h-4" /> Escolher imagem / sprite
          </button>
          {!!gallery.length && <p className="text-[11px] text-zinc-500">Da galeria: usa os cartões “Personagens da galeria / chat” abaixo ou diz no chat “adiciona @{galleryItemLabel(gallery[0])} como sprite”.</p>}
        </div>
      </div>

      {/* Código JS 3D */}
      <div className="space-y-2">
        <h4 className="text-xs font-bold flex items-center gap-1.5"><Code2 className="w-4 h-4 text-emerald-300" /> Código JavaScript 3D da cena</h4>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={generateCode} className="min-h-[42px] px-3 rounded-lg bg-emerald-400/20 text-emerald-100 text-xs font-bold">Gerar código JS 3D</button>
          <button type="button" disabled={!code} onClick={() => setShowPreview((v) => !v)} className="min-h-[42px] px-3 rounded-lg bg-white/7 text-xs font-semibold disabled:opacity-40">{showPreview ? 'Esconder prévia' : 'Pré-visualizar'}</button>
          <button type="button" disabled={!code} onClick={() => { downloadStudio3D('cena-3d.js', code, 'text/javascript'); onNotice('✓ cena-3d.js descarregado.'); }}
            className="min-h-[42px] px-3 rounded-lg bg-white/7 text-xs font-bold flex items-center gap-1 disabled:opacity-40"><Download className="w-4 h-4" /> JS</button>
          <button type="button" disabled={!code} onClick={() => { downloadStudio3D('cena-3d-js.html', buildJs3DHtml(code, scene.name), 'text/html'); onNotice('✓ HTML JS 3D descarregado — abre no telemóvel.'); }}
            className="min-h-[42px] px-3 rounded-lg bg-white/7 text-xs font-bold flex items-center gap-1 disabled:opacity-40"><Download className="w-4 h-4" /> HTML</button>
          <button type="button" onClick={saveCodeToProject} className="min-h-[42px] px-3 rounded-lg bg-white/7 text-xs font-semibold">Guardar no projeto</button>
        </div>
        {!!code && (
          <textarea aria-label="Código JavaScript 3D editável" value={code} onChange={(e) => setCode(e.target.value.slice(0, 120000))}
            spellCheck={false} className="w-full h-44 rounded-xl bg-black/50 border border-white/10 p-2.5 text-[11px] font-mono leading-relaxed" />
        )}
        {showPreview && !!code && (
          <iframe title="Prévia do código JavaScript 3D" sandbox="allow-scripts" srcDoc={buildJs3DHtml(code, scene.name)}
            className="w-full h-[380px] rounded-xl border border-white/15 bg-[#111827]" />
        )}
        <p className="text-[11px] text-zinc-500">Pelo chat: “/sprites gato”, “cria um novo projeto de sprites chamado Aventura na pasta Personagens”, “gera código JavaScript 3D da cena”.</p>
      </div>
    </section>
  );
}
