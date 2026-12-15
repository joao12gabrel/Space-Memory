// assets-texturas-licenciados-v192: painel de assets/texturas do Jogo 3D.
// Pesquisa só em fontes licenciadas, importar do telemóvel e usar a galeria;
// aplicar muda a textura real do objeto selecionado (viewport + preview).
import React, { useRef, useState } from 'react';
import { Download, ImagePlus, Search, Shapes } from 'lucide-react';
import type { GalleryItem } from '../types/spaceMemory';
import { galleryItemLabel } from '../services/chatGalleryTasks';
import {
  searchLicensedImages, triggerUnsplashDownload,
  type LicensedImageResult, type LicensedImageSource, type StockImageKeys,
} from '../services/imageWebSearch';
import {
  ASSET_KIND_LABEL, assetSearchQuery, licensedAssetToGalleryItem, rankAssetResults,
  textureSourceFromGallery, type Asset3DKind, type TextureSource,
} from '../services/assets3d';
import { validateSpriteImport } from '../services/spriteStudio';
import type { Object3D } from '../services/studio3d';

const CHIPS = ['madeira', 'pedra', 'relva', 'tijolo', 'metal', 'tecido', 'mármore', 'areia', 'couro', 'ferrugem'];
const FOLDER: Record<Asset3DKind, string> = { texture: 'Texturas', asset: 'Assets', background: 'Fundos', character: 'Personagens' }; // graficos-3d-limpos-fullscreen-bola-v196

export function Assets3DPanel({ gallery, activeProjectId, stockKeys, selected, onSaveGalleryItem, onApplyTexture, onAddToScene, onNotice }: {
  gallery: GalleryItem[];
  activeProjectId: string;
  stockKeys: StockImageKeys;
  selected: Object3D | null;
  onSaveGalleryItem: (item: GalleryItem) => void;
  onApplyTexture: (source: TextureSource) => void;
  onAddToScene: (item: GalleryItem, asPlayer?: boolean) => void;
  onNotice: (msg: string) => void;
}) {
  const [kind, setKind] = useState<Asset3DKind>('texture');
  const [query, setQuery] = useState('madeira');
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<LicensedImageResult[]>([]);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const search = async (term = query, k = kind) => {
    const clean = term.trim();
    if (!clean || busy) return;
    setBusy(true); setError('');
    try {
      const sources: LicensedImageSource[] = ['Openverse', 'Wikimedia Commons'];
      if (stockKeys.pexelsKey?.trim()) sources.push('Pexels');
      if (stockKeys.pixabayKey?.trim()) sources.push('Pixabay');
      if (stockKeys.unsplashKey?.trim()) sources.push('Unsplash');
      const outcome = await searchLicensedImages(assetSearchQuery(clean, k), { sources, limit: 24, keys: stockKeys });
      const ranked = rankAssetResults(outcome.results, clean, k).slice(0, 12);
      setResults(ranked);
      if (!ranked.length) setError(`Sem ${ASSET_KIND_LABEL[k].toLowerCase()}s licenciados para “${clean}”${outcome.errors.length ? ` (${outcome.errors[0]})` : ''}. Tenta outro termo ou importa do telemóvel.`);
      else onNotice(`🧱 ${ranked.length} resultado(s) licenciado(s) para “${clean}” — toca Aplicar para pôr em ${selected?.name || 'objeto selecionado'}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'A pesquisa falhou. Nada foi fingido.');
    } finally { setBusy(false); }
  };

  const importLicensed = (r: LicensedImageResult): GalleryItem => {
    const existing = gallery.find((g) => g.sourceUrl && g.sourceUrl === r.sourceUrl);
    if (existing) return existing;
    const item = licensedAssetToGalleryItem(r, activeProjectId, FOLDER[kind], kind);
    onSaveGalleryItem(item);
    if (r.downloadTriggerUrl) void triggerUnsplashDownload(r.downloadTriggerUrl, stockKeys.unsplashKey || '');
    return item;
  };

  const applyLicensed = (r: LicensedImageResult) => {
    const item = importLicensed(r);
    onApplyTexture({ galleryId: item.id, imageUrl: r.imageUrl, name: r.title, attribution: r.attribution, license: r.license, sourceUrl: r.sourceUrl });
  };

  const importFile = (file: File) => {
    const invalid = validateSpriteImport(file);
    if (invalid) { setError(invalid); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) { setError('Não consegui ler essa imagem.'); return; }
      const item: GalleryItem = {
        id: `img_asset_${Date.now()}`, projectId: activeProjectId,
        prompt: file.name.replace(/\.[^.]+$/, ''), name: file.name.replace(/\.[^.]+$/, ''),
        mode: 'real', provider: 'Importado do telemóvel · asset/textura',
        imageUrl: dataUrl, createdAt: Date.now(), width: 1024, height: 1024,
        sourceKind: 'imported', tags: ['asset-3d', kind, FOLDER[kind]],
        description: 'Asset/textura importado pelo utilizador do próprio telemóvel.',
      };
      onSaveGalleryItem(item);
      if (kind === 'character') onAddToScene(item, true); else onApplyTexture(textureSourceFromGallery(item));
    };
    reader.onerror = () => setError('Não consegui ler essa imagem.');
    reader.readAsDataURL(file);
  };

  return (
    <section id="studio3d-assets" aria-label="Assets e texturas licenciados" className="rounded-2xl border border-cyan-300/25 bg-gradient-to-br from-cyan-400/[.07] to-transparent p-3 space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-black flex-1 flex items-center gap-2"><Shapes className="w-4 h-4 text-cyan-300" /> Assets &amp; texturas licenciados</h3>
        <span className="text-[10px] px-2 py-1 rounded-full bg-cyan-400/15 text-cyan-100 border border-cyan-300/25">Openverse/Wikimedia sem chave · stock com a tua chave · sem Google/Bing</span>
      </div>
      <p className="text-[11px] leading-relaxed text-zinc-400">
        Procura texturas/assets/personagens reais, importa do telemóvel ou usa a tua galeria.
        Textura aplica em <b className="text-zinc-200">{selected?.name || 'o objeto selecionado'}</b>;
        <b className="text-zinc-200"> Personagem</b> entra como jogador personalizado.
        Pelo chat: <b className="text-zinc-200">/assets madeira</b> · <b className="text-zinc-200">/assets personagem gato</b> · “procura personagem de robô para o jogo”.
      </p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tipo de asset">
        {(Object.keys(ASSET_KIND_LABEL) as Asset3DKind[]).map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}
            className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${kind === k ? 'bg-cyan-400 text-cyan-950 border-cyan-300' : 'bg-white/7 border-white/12'}`}>
            {k === 'texture' ? '🧱' : k === 'asset' ? '📦' : k === 'character' ? '🧍' : '🌄'} {ASSET_KIND_LABEL[k]}
          </button>
        ))}
      </div>
      <div className="flex gap-1.5">
        <input aria-label="Procurar asset ou textura licenciada" value={query} onChange={(e) => setQuery(e.target.value.slice(0, 60))}
          onKeyDown={(e) => { if (e.key === 'Enter') void search(); }}
          placeholder={kind === 'character' ? "Ex.: gato, robô, herói, dragão…" : "Ex.: madeira, pedra, relva, castelo…"}
          className="min-h-[48px] flex-1 min-w-0 rounded-xl bg-black/35 border border-white/10 px-3 text-sm" />
        <button type="button" disabled={busy} onClick={() => void search()}
          className="min-h-[48px] px-4 rounded-xl bg-cyan-400 text-cyan-950 text-sm font-black flex items-center gap-1.5 disabled:opacity-50">
          <Search className="w-4 h-4" /> {busy ? 'A procurar…' : 'Procurar'}
        </button>
        <button type="button" onClick={() => fileRef.current?.click()}
          className="min-h-[48px] px-3 rounded-xl bg-white/8 text-xs font-black flex items-center gap-1.5">
          <ImagePlus className="w-4 h-4" /> Importar
        </button>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" className="hidden"
          aria-label="Importar textura ou asset do telemóvel"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ''; }} />
      </div>
      <div className="flex gap-1.5 overflow-x-auto pb-0.5">
        {CHIPS.map((chip) => (
          <button key={chip} type="button" onClick={() => { setQuery(chip); setKind('texture'); void search(chip, 'texture'); }}
            className="shrink-0 min-h-[38px] px-3 rounded-full bg-white/6 border border-white/12 text-[11px] font-bold">{chip}</button>
        ))}
      </div>
      {error && <p role="status" className="text-[11px] text-amber-100 bg-amber-400/10 border border-amber-300/25 rounded-xl px-3 py-2">{error}</p>}
      {!!results.length && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {results.map((r) => (
            <article key={r.id} className="rounded-xl border border-white/10 bg-black/30 p-1.5 space-y-1.5">
              <img src={r.thumbUrl} alt={r.title} loading="lazy" className="w-full h-[86px] object-cover rounded-lg" />
              <p className="text-[11px] font-bold leading-tight line-clamp-2">{r.title}</p>
              <p className="text-[10px] leading-tight text-zinc-400">{r.source} · {r.license}<br />{r.creator}</p>
              <div className="grid grid-cols-2 gap-1">
                <button type="button" onClick={() => { if (kind === 'character') onAddToScene(importLicensed(r), true); else applyLicensed(r); }}
                  className="min-h-[42px] rounded-lg bg-cyan-400 text-cyan-950 text-[11px] font-black">{kind === 'character' ? '🧍 Jogador' : 'Aplicar'}</button>
                <button type="button" onClick={() => { const item = importLicensed(r); onAddToScene(item, kind === 'character'); }}
                  className="min-h-[42px] rounded-lg bg-white/8 text-[11px] font-bold">+ Cena</button>
              </div>
              <button type="button" onClick={() => { importLicensed(r); onNotice(`✓ “${r.title}” guardado na galeria (pasta ${FOLDER[kind]}, licença ${r.license}).`); }}
                className="w-full min-h-[38px] rounded-lg bg-white/5 text-[11px] font-semibold flex items-center justify-center gap-1">
                <Download className="w-3.5 h-3.5" /> Guardar galeria
              </button>
            </article>
          ))}
        </div>
      )}
      {!!gallery.length && (
        <div>
          <p className="text-[11px] font-bold text-zinc-300">🖼️ Da tua galeria → {kind === 'character' ? 'personagem/jogador personalizado' : `textura de ${selected?.name || 'objeto selecionado'}`}</p>
          <div className="mt-1.5 flex gap-2 overflow-x-auto pb-1">
            {gallery.slice(0, 40).map((g) => (
              <button key={g.id} type="button" title={`Usar ${galleryItemLabel(g)} como textura`}
                onClick={() => { if (kind === 'character') onAddToScene(g, true); else onApplyTexture(textureSourceFromGallery(g)); }}
                className="shrink-0 w-[76px] rounded-xl border border-white/10 bg-black/30 p-1 hover:border-cyan-300/50">
                <img src={g.imageUrl} alt={galleryItemLabel(g)} loading="lazy" className="w-full h-[58px] object-cover rounded-lg" />
                <span className="block text-[10px] truncate mt-1">{galleryItemLabel(g)}</span>
                <span className="text-[10px] text-cyan-300">{kind === 'character' ? 'jogador' : 'textura'}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="text-[10px] leading-relaxed text-zinc-500">Licença e atribuição ficam guardadas na galeria e no objeto. Bancos stock (Pexels/Pixabay/Unsplash) só com a tua chave grátis e fora de treino IA, pelos termos deles.</p>
    </section>
  );
}
