// assets-texturas-licenciados-v192 + controles-generos-fontes-jogo-animacao-ia-v201: fontes de jogo na app.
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
import type { Object3D, Studio3DProject } from '../services/studio3d';
import { importGameSource, searchGameSources, type GameSourceResult } from '../services/gameSources'; // v201
import { addGlbToProject, attachGlbSource, type ParsedGlb } from '../services/gameStudioAi'; // v201 threejs-glb-texturas-skinning-v208
import { executeSceneCommand } from '../services/sceneDocument'; // scene-document-commandbus-glb-preflight-credits-v203
import { guessAudioEvent, learnAudioPreference, loadAudioProfile, playGameAudio, saveAudioProfile } from '../services/gameAudio'; // audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204

const CHIPS = ['madeira', 'pedra', 'relva', 'tijolo', 'metal', 'tecido', 'mármore', 'areia', 'couro', 'ferrugem'];
const FOLDER: Record<Asset3DKind, string> = { texture: 'Texturas', asset: 'Assets', background: 'Fundos', character: 'Personagens', animation: 'Personagens', sound: 'Sons', music: 'Música' }; // v201 audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204

export function Assets3DPanel({ gallery, activeProjectId, stockKeys, selected, project, onUpdateProject, onSaveGalleryItem, onApplyTexture, onAddToScene, onNotice }: {
  gallery: GalleryItem[];
  activeProjectId: string;
  stockKeys: StockImageKeys;
  selected: Object3D | null;
  project: Studio3DProject;
  onUpdateProject: (p: Studio3DProject) => void;
  onSaveGalleryItem: (item: GalleryItem) => void;
  onApplyTexture: (source: TextureSource) => void;
  onAddToScene: (item: GalleryItem, asPlayer?: boolean) => void;
  onNotice: (msg: string) => void;
}) {
  const [kind, setKind] = useState<Asset3DKind>('texture');
  const [query, setQuery] = useState('madeira');
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<LicensedImageResult[]>([]);
  const [gameResults, setGameResults] = useState<GameSourceResult[]>([]); // v201
  const [sketchfabToken, setSketchfabToken] = useState(() => { try { return localStorage.getItem('sm_sketchfab_token_v201') || ''; } catch { return ''; } });
  const [rememberToken, setRememberToken] = useState(() => { try { return !!localStorage.getItem('sm_sketchfab_token_v201'); } catch { return false; } });
  const [showToken, setShowToken] = useState(false);
  const [importingId, setImportingId] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const search = async (term = query, k = kind) => {
    const clean = term.trim();
    if (!clean || busy) return;
    setBusy(true); setError('');
    try {
      // v201: fontes DE JOGO primeiro, dentro da app.
      const game = await searchGameSources(clean, k);
      setGameResults(game.results);
      const sources: LicensedImageSource[] = ['Openverse', 'Wikimedia Commons'];
      // Stock de fotos só como fundo opcional — não é fonte de jogo.
      if (k === 'background') {
        if (stockKeys.pexelsKey?.trim()) sources.push('Pexels');
        if (stockKeys.pixabayKey?.trim()) sources.push('Pixabay');
        if (stockKeys.unsplashKey?.trim()) sources.push('Unsplash');
      }
      const outcome = k === 'animation' || k === 'sound' || k === 'music' ? { results: [], errors: [] as string[] }
        : await searchLicensedImages(assetSearchQuery(clean, k), { sources, limit: 24, keys: stockKeys });
      const ranked = rankAssetResults(outcome.results, clean, k).slice(0, 8);
      setResults(ranked);
      if (!game.results.length && !ranked.length) setError(`Sem ${ASSET_KIND_LABEL[k].toLowerCase()}s de jogo para “${clean}”${game.errors.length ? ` (${game.errors[0]})` : ''}. Tenta outro termo ou importa do telemóvel.`);
      else onNotice(`🎮 ${game.results.length} resultado(s) de fontes de jogo unificadas (Poly Haven/Sketchfab/Gobkit/Openverse/ambientCG) + ${ranked.length} imagem(ns) licenciada(s) para “${clean}” — importa sem sair da app.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'A pesquisa falhou. Nada foi fingido.');
    } finally { setBusy(false); }
  };

  const importGame = async (r: GameSourceResult) => {
    setImportingId(r.id); setError('');
    try {
      const imported = await importGameSource(r, { sketchfabToken });
      if (imported.type === 'audio') {
        const event = guessAudioEvent(`${query} ${r.title}`, kind === 'music' ? 'music' : 'sound');
        const profile = loadAudioProfile(project);
        const next = saveAudioProfile({ ...profile, assignments: { ...profile.assignments, [event]: {
          title: r.title, url: imported.audioUrl, source: r.source, license: r.license,
          creator: r.creator, sourceUrl: r.sourceUrl, attribution: r.attribution, durationSec: r.durationSec,
        } } });
        learnAudioPreference(next, `${event}: ${r.title} (${r.license})`);
        playGameAudio(next, event === 'music' || event === 'ambience' ? 'interact' : event);
        onNotice(`🔊 ${r.source} (${r.license}): “${r.title}” ligado ao evento ${event} deste projeto — skill de áudio aprendeu. Ajusta no painel 🔊 Áudio.`);
      } else if (imported.type === 'image') {
        const item: GalleryItem = {
          id: `img_game_${Date.now()}`, projectId: activeProjectId, prompt: r.title, name: r.title,
          mode: 'real', provider: `${r.source} · ${r.license}`, imageUrl: imported.imageUrl,
          createdAt: Date.now(), width: 1024, height: 1024, sourceKind: 'imported',
          tags: ['asset-3d', r.kind, FOLDER[kind]], description: r.attribution,
          sourceUrl: r.sourceUrl, creator: r.creator, license: r.license, attribution: r.attribution,
        };
        onSaveGalleryItem(item);
        onApplyTexture({ galleryId: item.id, imageUrl: imported.imageUrl, name: r.title, attribution: r.attribution, license: r.license, sourceUrl: r.sourceUrl });
        onNotice(`🧱 ${r.source} (${r.license}): “${r.title}” aplicado a ${selected?.name || 'objeto'} e guardado na galeria.`);
      } else {
        const added = addGlbToProject(project, await attachGlbSource(imported.parsed as ParsedGlb)); // v208 original HD guardado
        const asPlayer = kind === 'character' || kind === 'animation';
        const next = asPlayer ? added.project : {
          ...added.project,
          objects: added.project.objects.map((o) => o.id === added.object.id ? { ...o, role: 'prop' as const, collection: 'Assets importados' }
            : o.role === 'npc' && project.objects.find((x) => x.id === o.id)?.role === 'player' ? { ...o, role: 'player' as const } : o),
        };
        const command = executeSceneCommand(project, { type: 'replace-project', project: next, label: `Importar GLB ${imported.parsed.name}` }, { source: 'studio', snapshotBefore: true });
        onUpdateProject(command.project);
        onNotice(`🧍 ${r.source} (${r.license}): “${imported.parsed.name}” importado ${asPlayer ? 'como jogador' : 'para a cena'} — ${imported.parsed.triangleCount.toLocaleString('pt-PT')} triângulos${imported.parsed.animations.length ? `, animações: ${imported.parsed.animations.join(', ')}` : ''}. ${imported.preflightSummary} ${command.message} Atribuição: ${r.attribution}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Importação falhou. Nada foi fingido.');
    } finally { setImportingId(''); }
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
      const probe = new Image();
      probe.onload = () => finishImport(dataUrl, probe.naturalWidth || 1024, probe.naturalHeight || 1024);
      probe.onerror = () => finishImport(dataUrl, 1024, 1024);
      probe.src = dataUrl;
    };
    const finishImport = (dataUrl: string, width: number, height: number) => {
      const item: GalleryItem = {
        id: `img_asset_${Date.now()}`, projectId: activeProjectId,
        prompt: file.name.replace(/\.[^.]+$/, ''), name: file.name.replace(/\.[^.]+$/, ''),
        mode: 'real', provider: 'Importado do telemóvel · asset/textura',
        imageUrl: dataUrl, createdAt: Date.now(), width, height,
        sourceKind: 'imported', tags: ['asset-3d', kind, FOLDER[kind]],
        description: 'Asset/textura importado pelo utilizador do próprio telemóvel.',
      };
      onSaveGalleryItem(item);
      if (kind === 'character' || kind === 'animation') onAddToScene(item, true); else onApplyTexture(textureSourceFromGallery(item));
    };
    reader.onerror = () => setError('Não consegui ler essa imagem.');
    reader.readAsDataURL(file);
  };

  return (
    <section id="studio3d-assets" aria-label="Assets e texturas licenciados" className="rounded-2xl border border-cyan-300/25 bg-gradient-to-br from-cyan-400/[.07] to-transparent p-3 space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-black flex-1 flex items-center gap-2"><Shapes className="w-4 h-4 text-cyan-300" /> Assets de jogo · procurar e importar na app</h3>
        <span className="text-[10px] px-2 py-1 rounded-full bg-cyan-400/15 text-cyan-100 border border-cyan-300/25">Unificado: Poly Haven · Sketchfab/Gobkit · Openverse sons · ambientCG</span>
      </div>
      <p className="text-[11px] leading-relaxed text-zinc-400">
        Fontes <b className="text-zinc-200">de jogo</b> pesquisadas e importadas aqui dentro, sem sair para sites.
        Textura aplica em <b className="text-zinc-200">{selected?.name || 'o objeto selecionado'}</b>;
        <b className="text-zinc-200"> Personagem/Animação</b> entra como jogador (GLB real).
        Pelo chat: <b className="text-zinc-200">/assets madeira</b> · <b className="text-zinc-200">/assets personagem robô animado</b> · <b className="text-zinc-200">/assets som moeda</b> · <b className="text-zinc-200">/assets musica aventura</b> — uma pesquisa para personagens, fundos, assets, texturas e sons.
        Pexels/Pixabay/Unsplash são fotos — só fundo opcional, não servem como fonte de jogo.
      </p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tipo de asset">
        {(Object.keys(ASSET_KIND_LABEL) as Asset3DKind[]).map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}
            className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${kind === k ? 'bg-cyan-400 text-cyan-950 border-cyan-300' : 'bg-white/7 border-white/12'}`}>
            {k === 'texture' ? '🧱' : k === 'asset' ? '📦' : k === 'character' ? '🧍' : k === 'animation' ? '🎬' : k === 'sound' ? '💥' : k === 'music' ? '🎵' : '🌄'} {ASSET_KIND_LABEL[k]}
          </button>
        ))}
      </div>
      <div className="flex gap-1.5">
        <input aria-label="Procurar asset ou textura licenciada" value={query} onChange={(e) => setQuery(e.target.value.slice(0, 60))}
          onKeyDown={(e) => { if (e.key === 'Enter') void search(); }}
          placeholder={kind === 'character' || kind === 'animation' ? 'Ex.: robô, cavaleiro, dragão, gato…' : kind === 'sound' || kind === 'music' ? 'Ex.: moeda, salto, vento, aventura…' : 'Ex.: madeira, pedra, relva, castelo…'}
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
      {(kind === 'character' || kind === 'animation' || kind === 'asset') && (
        <div className="rounded-xl border border-white/10 bg-black/25 p-2 space-y-1.5">
          <label htmlFor="sm-sketchfab-token" className="block text-[10px] text-zinc-400">
            Token Sketchfab (opcional, só para descarregar modelos Sketchfab CC)
          </label>
          <div className="flex gap-1.5">
            <input id="sm-sketchfab-token" name="sm-sketchfab-token" type={showToken ? 'text' : 'password'}
              autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
              data-1p-ignore="true" data-lpignore="true" aria-label="Token Sketchfab"
              value={sketchfabToken} placeholder="Cola o token gratuito do Sketchfab…"
              onChange={(e) => { const v = e.target.value; setSketchfabToken(v);
                try { if (rememberToken) localStorage.setItem('sm_sketchfab_token_v201', v.trim()); } catch { /* quota */ } }}
              className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-black/35 border border-white/10 px-3 text-sm" />
            <button type="button" aria-pressed={showToken} onClick={() => setShowToken((v) => !v)}
              className="min-h-[44px] px-3 rounded-xl bg-white/8 text-[11px] font-black">{showToken ? 'Ocultar' : 'Mostrar'}</button>
            {!!sketchfabToken && <button type="button" onClick={() => { setSketchfabToken(''); try { localStorage.removeItem('sm_sketchfab_token_v201'); } catch { /* ok */ } }}
              className="min-h-[44px] px-3 rounded-xl bg-red-400/15 text-red-200 text-[11px] font-black">Apagar</button>}
          </div>
          <label className="flex items-center gap-2 text-[11px] text-zinc-300 min-h-[44px]">
            <input type="checkbox" checked={rememberToken} className="w-5 h-5 accent-cyan-400"
              onChange={(e) => { const on = e.target.checked; setRememberToken(on);
                try { if (on) localStorage.setItem('sm_sketchfab_token_v201', sketchfabToken.trim()); else localStorage.removeItem('sm_sketchfab_token_v201'); } catch { /* quota */ } }} />
            Guardar neste telemóvel (sem isto fica só nesta sessão; nunca vai para a cena/backup)
          </label>
        </div>
      )}
      {error && <p role="status" className="text-[11px] text-amber-100 bg-amber-400/10 border border-amber-300/25 rounded-xl px-3 py-2">{error}</p>}
      {!!gameResults.length && (
        <div>
          <p className="text-[11px] font-black text-cyan-100">🎮 Fontes de jogo — importar sem sair da app</p>
          <div className="mt-1.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {gameResults.map((r) => (
              <article key={r.id} className="rounded-xl border border-cyan-300/25 bg-black/30 p-1.5 space-y-1.5">
                {r.thumbUrl
                  ? <img src={r.thumbUrl} alt={r.title} loading="lazy" className="w-full h-[86px] object-cover rounded-lg" />
                  : <div className="w-full h-[86px] rounded-lg bg-cyan-400/10 flex items-center justify-center text-3xl" aria-hidden="true">{r.importKind === 'audio' ? '🔊' : '🧍'}</div>}
                <p className="text-[11px] font-bold leading-tight line-clamp-2">{r.title}</p>
                <p className="text-[10px] leading-tight text-zinc-400">{r.source} · {r.license}<br />{r.creator}{r.animated ? ` · 🎬 animado${r.animationCount ? ` (${r.animationCount})` : ''}` : ''}{r.needsToken ? ' · token Sketchfab' : ' · direto'}</p>
                {r.importKind === 'audio' && r.audioUrl && <audio controls preload="none" src={r.audioUrl} className="w-full h-9" aria-label={`Ouvir ${r.title}`} />}
                <button type="button" disabled={importingId === r.id} onClick={() => void importGame(r)}
                  className="w-full min-h-[44px] rounded-lg bg-cyan-400 text-cyan-950 text-[11px] font-black disabled:opacity-50">
                  {importingId === r.id ? 'A importar…' : r.importKind === 'audio' ? '🔊 Ligar ao jogo' : r.importKind === 'image' ? 'Aplicar textura/fundo' : kind === 'character' || kind === 'animation' ? '🧍 Importar jogador' : '📦 Importar cena'}
                </button>
              </article>
            ))}
          </div>
        </div>
      )}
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
      <p className="text-[10px] leading-relaxed text-zinc-500">Licença e atribuição ficam guardadas na galeria/objeto. CC0 direto sem conta; Sketchfab CC exige o teu token para descarregar. Fotos stock só fundo opcional e fora de treino IA.</p>
    </section>
  );
}
