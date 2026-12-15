// audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204: painel 🔊 Áudio do
// Estúdio 3D — skill adaptativa por projeto, buses, testar eventos, sons
// externos Openverse CC0/CC BY dentro da app, importar ficheiro/URL, créditos.
import React, { useRef, useState } from 'react';
import { Download, Music, Play, Search, Square, Volume2, VolumeX } from 'lucide-react';
import type { Studio3DProject } from '../services/studio3d';
import { downloadStudio3D } from '../services/studio3d';
import {
  AUDIO_BUS_LABEL, AUDIO_EVENT_LABEL, AUDIO_SEARCH_SUGGESTIONS, COMMERCIAL_MUSIC_SOURCES, audioCreditsManifest, audioProfileSummary, type AudioSearchSuggestion,
  guessAudioEvent, learnAudioPreference, loadAudioProfile, playGameAudio,
  saveAudioProfile, searchExternalSounds, startSceneAudio, stopSceneAudio,
  type AudioBus, type AudioEvent, type ExternalSound, type ProjectAudioProfile,
} from '../services/gameAudio';
import { inspectUpload } from '../services/uploadGuard'; // bloqueio-apk-executaveis-uploads-sandbox-v244

const EVENTS = Object.keys(AUDIO_EVENT_LABEL) as AudioEvent[];
const BUSES = Object.keys(AUDIO_BUS_LABEL) as AudioBus[];

export function GameAudioPanel({ project, onNotice }: { project: Studio3DProject; onNotice: (m: string) => void }) {
  const [profile, setProfile] = useState<ProjectAudioProfile>(() => loadAudioProfile(project));
  const [query, setQuery] = useState('moeda');
  const [soundKind, setSoundKind] = useState<'sound' | 'music'>('sound');
  const [targetEvent, setTargetEvent] = useState<AudioEvent>('coin');
  const [results, setResults] = useState<ExternalSound[]>([]);
  const [busy, setBusy] = useState(false);
  const [sceneOn, setSceneOn] = useState(false);
  const [error, setError] = useState('');
  const [urlImport, setUrlImport] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Perfil segue o projeto aberto (skill adaptativa: cada jogo o seu perfil).
  const current = profile.projectKey === loadAudioProfile(project).projectKey ? profile : loadAudioProfile(project);
  const persist = (next: ProjectAudioProfile) => { const saved = saveAudioProfile(next); setProfile(saved); return saved; };

  const search = async (suggestion?: AudioSearchSuggestion) => {
    const clean = (suggestion?.query || query).trim(); if (!clean || busy) return;
    const kind = suggestion?.kind || soundKind;
    if (suggestion) { setQuery(clean); setSoundKind(kind); }
    setBusy(true); setError('');
    try {
      const sounds = await searchExternalSounds(clean, kind, { limit: 16 });
      setResults(sounds);
      setTargetEvent(suggestion?.event || guessAudioEvent(clean, kind));
      persist({ ...current, learned: { ...current.learned, searches: [clean, ...current.learned.searches.filter((s) => s !== clean)].slice(0, 10) } });
      onNotice(`🔊 ${sounds.length} som(ns) CC0/CC BY do Openverse para “${clean}” — ouve e liga ao evento sem sair da app.`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Pesquisa de sons falhou.'); }
    finally { setBusy(false); }
  };
  const assign = (snd: ExternalSound) => {
    const next = persist({ ...current, assignments: { ...current.assignments, [targetEvent]: snd } });
    const learned = learnAudioPreference(next, `${AUDIO_EVENT_LABEL[targetEvent]}: ${snd.title} (${snd.license})`);
    setProfile(learned);
    playGameAudio(learned, targetEvent === 'music' || targetEvent === 'ambience' ? 'interact' : targetEvent);
    onNotice(`🔊 “${snd.title}” (${snd.source} · ${snd.license}) ligado a ${AUDIO_EVENT_LABEL[targetEvent]} neste projeto — a skill de áudio aprendeu e reutiliza.`);
  };
  const importFile = async (file: File) => {
    const scan = await inspectUpload(file, 'audio'); if (!scan.ok) { setError(scan.reason); return; }
    if (!/^audio\//.test(file.type) && !/\.(mp3|ogg|wav|m4a)$/i.test(file.name)) { setError('Escolhe um ficheiro de áudio (mp3/ogg/wav/m4a).'); return; }
    if (file.size > 12 * 1024 * 1024) { setError('Áudio demasiado grande para guardar no telemóvel (máx. 12 MB).'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || ''); if (!url) return;
      const next = persist({ ...current, assignments: { ...current.assignments, [targetEvent]: {
        title: file.name.replace(/\.[^.]+$/, ''), url, source: 'Importado do telemóvel', license: 'do utilizador',
        attribution: `${file.name} — importado pelo utilizador`,
      } } });
      onNotice(`🔊 Áudio teu ligado a ${AUDIO_EVENT_LABEL[targetEvent]}. Fica neste telemóvel, neste projeto.`);
      playGameAudio(next, targetEvent === 'music' || targetEvent === 'ambience' ? 'interact' : targetEvent);
    };
    reader.onerror = () => setError('Não consegui ler esse áudio.');
    reader.readAsDataURL(file);
  };

  return (
    <section id="studio3d-audio" aria-label="Áudio do jogo" className="rounded-2xl border border-fuchsia-300/25 bg-gradient-to-br from-fuchsia-400/[.07] to-transparent p-3 space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-black flex-1 flex items-center gap-2"><Music className="w-4 h-4 text-fuchsia-300" /> 🔊 Áudio do jogo · skill adaptativa</h3>
        <button type="button" aria-pressed={current.enabled}
          onClick={() => { const next = persist({ ...current, enabled: !current.enabled }); if (!next.enabled) { stopSceneAudio(); setSceneOn(false); } onNotice(next.enabled ? '🔊 Som do jogo ligado.' : '🔇 Som do jogo desligado neste projeto.'); }}
          className={`min-h-[42px] px-3 rounded-full text-xs font-black flex items-center gap-1.5 ${current.enabled ? 'bg-fuchsia-400 text-fuchsia-950' : 'bg-white/8 border border-white/15'}`}>
          {current.enabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />} {current.enabled ? 'Som ligado' : 'Som desligado'}
        </button>
      </div>
      <p className="text-[11px] leading-relaxed text-zinc-400">
        Aprendido deste projeto: ambiente <b className="text-zinc-200">{current.learned.environment}</b> · género <b className="text-zinc-200">{current.learned.genre}</b> · clima <b className="text-zinc-200">{current.learned.mood}</b>.
        Roteamento por buses com ducking (a música baixa no dano/vitória). Sem sons externos, a síntese própria dá vida à cena.
        Pelo chat: “procura som de moeda para o jogo”, “mete música de aventura no jogo”, <b className="text-zinc-200">/sons</b>.
      </p>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {BUSES.map((bus) => (
          <label key={bus} className="text-[11px] font-bold text-zinc-300 flex items-center gap-2 rounded-xl bg-black/30 border border-white/10 px-2.5 py-1.5">
            <span className="w-24 shrink-0">{AUDIO_BUS_LABEL[bus]} {Math.round(current.volumes[bus] * 100)}%</span>
            <input aria-label={`Volume ${AUDIO_BUS_LABEL[bus]}`} type="range" min={0} max={100} value={Math.round(current.volumes[bus] * 100)}
              onChange={(e) => persist({ ...current, volumes: { ...current.volumes, [bus]: Number(e.target.value) / 100 } })}
              className="flex-1 accent-fuchsia-400" />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Testar sons do jogo">
        {EVENTS.filter((e) => e !== 'music' && e !== 'ambience').map((event) => (
          <button key={event} type="button" onClick={() => { playGameAudio(current, event); }}
            className="min-h-[42px] px-3 rounded-full bg-white/7 border border-white/12 text-[11px] font-black">
            ▶ {AUDIO_EVENT_LABEL[event]}{current.assignments[event] ? ' · externo' : ''}
          </button>
        ))}
        <button type="button" aria-pressed={sceneOn}
          onClick={() => { if (sceneOn) { stopSceneAudio(); setSceneOn(false); } else { setSceneOn(startSceneAudio(current)); } }}
          className={`min-h-[42px] px-3 rounded-full text-[11px] font-black flex items-center gap-1.5 ${sceneOn ? 'bg-fuchsia-400 text-fuchsia-950' : 'bg-white/7 border border-white/12'}`}>
          {sceneOn ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />} Música + ambiente da cena
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {(['sound', 'music'] as const).map((k) => (
          <button key={k} type="button" aria-pressed={soundKind === k} onClick={() => setSoundKind(k)}
            className={`min-h-[42px] px-3 rounded-full text-xs font-black border ${soundKind === k ? 'bg-fuchsia-400 text-fuchsia-950 border-fuchsia-300' : 'bg-white/7 border-white/12'}`}>
            {k === 'sound' ? '💥 Som/efeito' : '🎵 Música'}
          </button>
        ))}
        <label className="text-[11px] font-bold flex items-center gap-1.5">Ligar a
          <select aria-label="Evento de áudio alvo" value={targetEvent} onChange={(e) => setTargetEvent(e.target.value as AudioEvent)}
            className="min-h-[42px] rounded-xl bg-black/35 border border-white/10 px-2 text-xs font-black">
            {EVENTS.map((e) => <option key={e} value={e}>{AUDIO_EVENT_LABEL[e]}</option>)}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap gap-1.5" aria-label="Categorias de sons para pesquisar">
        {AUDIO_SEARCH_SUGGESTIONS.map((sug) => (
          <button key={sug.label} type="button" disabled={busy} onClick={() => void search(sug)}
            className="min-h-[40px] px-2.5 rounded-full bg-white/7 border border-fuchsia-300/25 text-[11px] font-bold disabled:opacity-50">{sug.label}</button>
        ))}
      </div>
      <div className="flex gap-1.5">
        <input aria-label="Procurar som externo licenciado" value={query} onChange={(e) => setQuery(e.target.value.slice(0, 60))}
          onKeyDown={(e) => { if (e.key === 'Enter') void search(); }}
          placeholder="Ex.: moeda, salto, vento floresta, aventura…"
          className="min-h-[48px] flex-1 min-w-0 rounded-xl bg-black/35 border border-white/10 px-3 text-sm" />
        <button type="button" disabled={busy} onClick={() => void search()}
          className="min-h-[48px] px-4 rounded-xl bg-fuchsia-400 text-fuchsia-950 text-sm font-black flex items-center gap-1.5 disabled:opacity-50">
          <Search className="w-4 h-4" /> {busy ? 'A procurar…' : 'Procurar sons'}
        </button>
        <button type="button" onClick={() => fileRef.current?.click()}
          className="min-h-[48px] px-3 rounded-xl bg-white/8 text-xs font-black">Importar áudio</button>
        <input ref={fileRef} type="file" accept="audio/*,.mp3,.ogg,.wav,.m4a" className="hidden" aria-label="Importar áudio do telemóvel"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ''; }} />
      </div>
      <div className="flex gap-1.5">
        <input aria-label="URL de áudio externo" value={urlImport} onChange={(e) => setUrlImport(e.target.value.slice(0, 400))}
          placeholder="…ou cola URL direto de áudio teu/licenciado (mp3/ogg)"
          className="min-h-[44px] flex-1 min-w-0 rounded-xl bg-black/35 border border-white/10 px-3 text-xs" />
        <button type="button" disabled={!/^https:\/\//i.test(urlImport.trim())}
          onClick={() => { const url = urlImport.trim(); persist({ ...current, assignments: { ...current.assignments, [targetEvent]: {
            title: decodeURIComponent(url.split('/').pop() || 'Áudio externo').slice(0, 80), url,
            source: 'URL do utilizador', license: 'confirmar na fonte', sourceUrl: url,
            attribution: `Áudio de ${url} — confirmar licença na fonte`,
          } } }); setUrlImport(''); onNotice(`🔊 URL ligado a ${AUDIO_EVENT_LABEL[targetEvent]}. Confirma a licença na fonte antes de publicar o jogo.`); }}
          className="min-h-[44px] px-3 rounded-xl bg-white/8 text-xs font-black disabled:opacity-40">Ligar URL</button>
      </div>
      {error && <p role="status" className="text-[11px] text-amber-100 bg-amber-400/10 border border-amber-300/25 rounded-xl px-3 py-2">{error}</p>}
      {!!results.length && (
        <div className="grid gap-1.5 sm:grid-cols-2">
          {results.map((snd) => (
            <article key={snd.id} className="rounded-xl border border-fuchsia-300/25 bg-black/30 p-2 space-y-1.5">
              <p className="text-[11px] font-bold leading-tight line-clamp-2">🔊 {snd.title}</p>
              <p className="text-[10px] text-zinc-400">{snd.source} · {snd.license} · {snd.creator}{snd.durationSec ? ` · ${snd.durationSec}s` : ''}</p>
              <audio controls preload="none" src={snd.url} className="w-full h-9" aria-label={`Ouvir ${snd.title}`} />
              <button type="button" onClick={() => assign(snd)}
                className="w-full min-h-[44px] rounded-lg bg-fuchsia-400 text-fuchsia-950 text-[11px] font-black">
                Ligar a {AUDIO_EVENT_LABEL[targetEvent]}
              </button>
            </article>
          ))}
        </div>
      )}
      {!!Object.keys(current.assignments).length && (
        <div className="text-[11px] text-zinc-300 space-y-1">
          {(Object.entries(current.assignments) as Array<[AudioEvent, NonNullable<ProjectAudioProfile['assignments'][AudioEvent]>]>).map(([event, a]) => (
            <p key={event} className="flex items-center gap-2 rounded-lg bg-black/25 border border-white/8 px-2.5 py-1.5">
              <span className="flex-1 min-w-0 truncate">{AUDIO_EVENT_LABEL[event]}: <b>{a.title}</b> · {a.license}</span>
              <button type="button" className="min-h-[36px] px-2 rounded-lg bg-white/7 font-bold"
                onClick={() => { const assignments = { ...current.assignments }; delete assignments[event]; persist({ ...current, assignments }); onNotice(`↩ ${AUDIO_EVENT_LABEL[event]} voltou ao som sintetizado próprio.`); }}>
                Repor síntese
              </button>
            </p>
          ))}
          <button type="button" onClick={() => { downloadStudio3D('creditos-audio.json', audioCreditsManifest(current), 'application/json'); onNotice('✓ Créditos de áudio descarregados (licença/atribuição de cada som externo).'); }}
            className="min-h-[42px] px-3 rounded-lg bg-white/7 text-xs font-bold flex items-center gap-1.5">
            <Download className="w-4 h-4" /> Exportar créditos de áudio
          </button>
        </div>
      )}
      <details className="rounded-lg bg-black/25 border border-white/8 p-2" aria-label="Fontes de música livre comercial">
        <summary className="text-[11px] font-bold cursor-pointer">🎵 Fontes de música grátis comercial/jogos</summary>
        <ul className="mt-2 space-y-1.5">
          {COMMERCIAL_MUSIC_SOURCES.map((src) => (
            <li key={src.name} className="text-[11px] leading-relaxed text-zinc-400">
              <a href={src.url} target="_blank" rel="noreferrer" className="font-black text-emerald-200 underline">{src.name}</a>
              {' '}· {src.kind} · <b className="text-zinc-200">{src.license}</b>{src.inApp ? ' · dentro da app' : ''}<br />{src.note}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[10px] text-zinc-500">Regra: só CC0/CC BY entra automaticamente (comercial; CC BY com crédito guardado). NC/ND fora. BandLab = criar a tua música e importar o export.</p>
      </details>
      <details className="rounded-lg bg-black/25 border border-white/8 p-2">
        <summary className="text-[11px] font-bold cursor-pointer">O que a skill de áudio aprendeu deste projeto</summary>
        <pre className="mt-2 text-[10px] leading-relaxed text-zinc-400 whitespace-pre-wrap">{audioProfileSummary(current)}</pre>
      </details>
    </section>
  );
}
