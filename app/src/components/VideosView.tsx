import React, { useMemo, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, Clapperboard, Copy, Download, ExternalLink, Film, ListVideo, Plus, Sparkles, ThumbsDown, ThumbsUp, Trash2, Upload } from 'lucide-react';
import type { GalleryItem } from '../types/spaceMemory';
import {
  VIDEO_CONNECTION, VIDEO_MODELS, VIDEO_QUEUE_STEPS, VIDEO_STATUS_META, clampSeconds, loadVideoClips, loadVideoRequests,
  loadVideoSequence, saveVideoClips, saveVideoRequests, saveVideoSequence,
  sequenceTotalSeconds, videoModel, videoRequestNotebook, videoRequestPackage, videoStats,
  type VideoClip, type VideoModelId, type VideoRequest,
} from '../services/videoStudio';

const btn = 'min-h-[48px] px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2';
const chip = 'min-h-[48px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5';

/** v357 aba Vídeos: modelos abertos fora do telemóvel (Kaggle/Colab),
 *  fila de pedidos, clipes validados Fixe/Não fixe e sequência. */
export function VideosView({ gallery, onFeedback }: {
  gallery: GalleryItem[];
  onFeedback?: (clip: VideoClip, vote: 'fixe' | 'nao-fixe') => void;
}) {
  const [modelId, setModelId] = useState<VideoModelId>('ecto-wan');
  const [prompt, setPrompt] = useState('');
  const [negative, setNegative] = useState('');
  const [seconds, setSeconds] = useState(5);
  const [resolution, setResolution] = useState('720p');
  const [referenceId, setReferenceId] = useState('');
  const [requests, setRequests] = useState<VideoRequest[]>(() => loadVideoRequests());
  const [clips, setClips] = useState<VideoClip[]>(() => loadVideoClips());
  const [sequence, setSequence] = useState<string[]>(() => loadVideoSequence());
  const [clipUrl, setClipUrl] = useState('');
  const [msg, setMsg] = useState('');
  const [playingSeq, setPlayingSeq] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const model = videoModel(modelId);
  const reference = gallery.find((g) => g.id === referenceId);
  const seqClips = useMemo(() => sequence.map((id) => clips.find((c) => c.id === id)).filter(Boolean) as VideoClip[], [sequence, clips]);

  const persistReq = (next: VideoRequest[]) => { setRequests(next); saveVideoRequests(next); };
  const persistClips = (next: VideoClip[]) => { setClips(next); if (!saveVideoClips(next)) setMsg('⚠️ Sem espaço no telemóvel para guardar o clipe — usa um link ou apaga clipes antigos.'); };
  const persistSeq = (next: string[]) => { setSequence(next); saveVideoSequence(next); };

  const addRequest = () => {
    if (!prompt.trim()) { setMsg('Escreve primeiro o que queres ver no vídeo.'); return; }
    const req: VideoRequest = {
      id: `vid_${Date.now()}`, modelId, prompt: prompt.trim(), negative: negative.trim() || undefined,
      seconds: clampSeconds(modelId, seconds), resolution,
      referenceName: reference?.name || reference?.visionTitle || undefined,
      status: 'fila', createdAt: Date.now(),
    };
    persistReq([req, ...requests]);
    setMsg(`🎬 Pedido na fila (${model.name}, ${req.seconds}s). Descarrega o pacote e corre-o no Kaggle/Colab — a geração é lá fora, não no telemóvel.`);
  };
  const downloadPackage = (req: VideoRequest) => {
    const blob = new Blob([videoRequestPackage(req)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `pedido-video-${req.id}.json`; a.click();
    URL.revokeObjectURL(a.href);
    persistReq(requests.map((r) => r.id === req.id ? { ...r, status: 'enviado' } : r));
  };
  const downloadNotebook = (req: VideoRequest) => {
    const blob = new Blob([videoRequestNotebook(req)], { type: 'application/x-ipynb+json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `video-${req.id}.ipynb`; a.click();
    URL.revokeObjectURL(a.href);
    persistReq(requests.map((r) => r.id === req.id ? { ...r, status: 'enviado' } : r));
    setMsg('📓 Notebook pronto: abre no Kaggle/Colab com o teu login, liga a GPU grátis, corre as células e traz o clipe.mp4 de volta.');
  };
  const stats = videoStats(requests, clips);
  const addClip = (url: string, title: string) => {
    const clip: VideoClip = {
      id: `clip_${Date.now()}`, title: title || prompt.trim().slice(0, 60) || 'Clipe de vídeo',
      modelId, prompt: prompt.trim(), url, seconds: clampSeconds(modelId, seconds), createdAt: Date.now(),
    };
    persistClips([clip, ...clips]);
    setMsg('🎞️ Clipe guardado. Valida com Fixe/Não fixe para a app aprender.');
  };
  const onFile = (file?: File) => {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) { setMsg('⚠️ Ficheiro grande demais para guardar no telemóvel (>6MB) — usa um link do clipe.'); return; }
    const reader = new FileReader();
    reader.onload = () => addClip(String(reader.result || ''), file.name.replace(/\.[^.]+$/, ''));
    reader.readAsDataURL(file);
  };
  const vote = (clip: VideoClip, v: 'fixe' | 'nao-fixe') => {
    persistClips(clips.map((c) => c.id === clip.id ? { ...c, feedback: v } : c));
    onFeedback?.(clip, v);
    setMsg(v === 'fixe' ? '👍 Fixe guardado — este estilo/prompt fica como exemplo bom.' : '👎 Não fixe guardado — a app aprende a evitar isto.');
  };
  const moveSeq = (i: number, dir: -1 | 1) => {
    const next = [...sequence]; const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]]; persistSeq(next);
  };

  return (
    <div className="h-full overflow-y-auto px-3 py-3 pb-24">
      <div className="max-w-[880px] mx-auto flex flex-col gap-4">
        <header className="rounded-3xl border border-violet-400/25 bg-gradient-to-br from-violet-600/25 via-fuchsia-500/10 to-emerald-500/10 p-4">
          <h2 className="text-xl font-black flex items-center gap-2"><Clapperboard className="w-6 h-6 text-violet-300" /> Vídeos</h2>
          <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
            Modelos abertos a correr <b>fora do telemóvel</b> (Kaggle/Colab, GPU grátis com limites).
            A app prepara o pedido e o notebook, guarda a fila e os clipes validados — sem geração falsa e sem chaves no chat.
          </p>
          <div className="flex flex-wrap gap-2 mt-3" aria-label="Resumo">
            {[`${stats.pedidos} pedido(s)`, `${stats.naFila} na fila`, `${stats.clipes} clipe(s)`, `👍 ${stats.fixe} Fixe`, `👎 ${stats.naoFixe} Não fixe`].map((t) => (
              <span key={t} className="min-h-[32px] px-3 rounded-full bg-black/35 border border-white/10 text-[11px] font-bold flex items-center">{t}</span>
            ))}
          </div>
          <div className="mt-3 rounded-2xl bg-black/35 border border-white/10 p-3">
            <p className="text-xs font-black flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-amber-300" /> {VIDEO_CONNECTION.titulo}</p>
            <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">{VIDEO_CONNECTION.detalhe}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              <a href={VIDEO_CONNECTION.kaggle} target="_blank" rel="noreferrer" className={`${chip} bg-white/10`}><ExternalLink className="w-4 h-4" /> Abrir Kaggle</a>
              <a href={VIDEO_CONNECTION.colab} target="_blank" rel="noreferrer" className={`${chip} bg-white/10`}><ExternalLink className="w-4 h-4" /> Abrir Colab</a>
            </div>
          </div>
        </header>

        <section aria-label="Modelo" className="grid gap-2 sm:grid-cols-3">
          {VIDEO_MODELS.map((m) => (
            <button key={m.id} type="button" onClick={() => { setModelId(m.id); setSeconds((s) => clampSeconds(m.id, s)); if (!m.resolutions.includes(resolution)) setResolution(m.resolutions[0]); }}
              aria-pressed={modelId === m.id}
              className={`min-h-[48px] text-left rounded-3xl border p-3.5 transition ${modelId === m.id ? 'border-violet-300/70 bg-violet-500/20 ring-2 ring-violet-400/40' : 'border-white/10 bg-white/5'}`}>
              <span className="flex items-center justify-between gap-2 text-sm font-black">{m.name}{modelId === m.id && <span className="text-[10px] px-2 py-1 rounded-full bg-violet-400 text-zinc-950 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Escolhido</span>}</span>
              <span className="block text-[11px] text-zinc-400 mt-0.5">{m.engine}</span>
              <span className="block text-[11px] mt-1">Até {m.maxSeconds}s · {m.resolutions.join('/')} · {m.fps}fps</span>
              <span className="block text-[11px] text-zinc-400 mt-1">{m.bestFor}</span>
              <span className="block text-[10px] text-zinc-500 mt-1">Licença: {m.license}</span>
              <span className="block text-[10px] text-amber-200/80 mt-1">Limites: {m.limits}</span>
            </button>
          ))}
        </section>

        <section aria-label="Novo pedido" className="rounded-2xl border border-white/10 bg-white/5 p-3 flex flex-col gap-2">
          <label className="text-xs font-black" htmlFor="vid-prompt">O que queres ver?</label>
          <textarea id="vid-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3}
            placeholder="Ex.: a Mia sorri e acena na praia ao pôr do sol, câmara lenta"
            className="min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 py-2 text-base" />
          <input value={negative} onChange={(e) => setNegative(e.target.value)} aria-label="Evitar"
            placeholder="Evitar (opcional): mãos deformadas, texto, marca de água"
            className="min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-base" />
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-bold">Segundos (máx. {model.maxSeconds})
              <input type="number" min={2} max={model.maxSeconds} value={seconds}
                onChange={(e) => setSeconds(clampSeconds(modelId, Number(e.target.value)))}
                className="mt-1 w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-base" />
            </label>
            <label className="text-xs font-bold">Resolução
              <select value={resolution} onChange={(e) => setResolution(e.target.value)}
                className="mt-1 w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-base">
                {model.resolutions.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
          </div>
          <label className="text-xs font-bold">Imagem de referência (Galeria, opcional)
            <select value={referenceId} onChange={(e) => setReferenceId(e.target.value)}
              className="mt-1 w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-base">
              <option value="">Sem referência (só texto)</option>
              {gallery.slice(0, 60).map((g) => (
                <option key={g.id} value={g.id}>{g.name || g.visionTitle || g.prompt.slice(0, 48)}</option>
              ))}
            </select>
          </label>
          {reference && <img src={reference.imageUrl} alt="Referência escolhida" className="max-h-40 w-auto rounded-xl object-contain" />}
          <button type="button" onClick={addRequest} className={`${btn} bg-violet-500 text-white`}>
            <Plus className="w-4 h-4" /> Adicionar à fila
          </button>
          <ol className="list-none grid gap-1.5" aria-label="Como funciona">
            {VIDEO_QUEUE_STEPS.map((step, i) => (
              <li key={step} className="flex gap-2.5 rounded-xl bg-black/25 border border-white/5 px-3 py-2">
                <span className="shrink-0 w-6 h-6 rounded-full bg-violet-500/30 text-violet-100 text-[11px] font-black flex items-center justify-center">{i + 1}</span>
                <span className="text-[11px] text-zinc-300 leading-relaxed">{step.replace(/^\d\)\s*/, '')}</span>
              </li>
            ))}
          </ol>
        </section>

        {msg && <p role="status" className="text-xs rounded-xl border border-violet-400/30 bg-violet-500/10 px-3 py-2">{msg}</p>}

        <section aria-label="Fila de pedidos" className="flex flex-col gap-2">
          <h3 className="text-sm font-black">Fila ({requests.length})</h3>
          {requests.length === 0 && <p className="text-xs text-zinc-500">Sem pedidos ainda. Cria o primeiro acima.</p>}
          {requests.map((r) => (
            <article key={r.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
              <p className="text-sm font-bold">{r.prompt}</p>
              <p className="text-[11px] text-zinc-400 mt-0.5">{videoModel(r.modelId).name} · {r.seconds}s · {r.resolution}{r.referenceName ? ` · ref: ${r.referenceName}` : ''}</p>
              <p className="mt-1.5"><span className={`inline-flex min-h-[28px] items-center px-2.5 rounded-full text-[11px] font-black ${r.status === 'fila' ? 'bg-amber-400/20 text-amber-200' : r.status === 'pronto' ? 'bg-emerald-400/20 text-emerald-200' : 'bg-sky-400/20 text-sky-200'}`}>{VIDEO_STATUS_META[r.status].label}</span>
              <span className="text-[11px] text-zinc-500 ml-2">{VIDEO_STATUS_META[r.status].hint}</span></p>
              <div className="flex flex-wrap gap-2 mt-2">
                <button type="button" onClick={() => downloadNotebook(r)} className={`${chip} bg-violet-500 text-white`}><BookOpen className="w-4 h-4" /> Notebook pronto</button>
                <button type="button" onClick={() => downloadPackage(r)} className={`${chip} bg-white/10`}><Download className="w-4 h-4" /> Pacote JSON</button>
                <button type="button" onClick={() => { void navigator.clipboard?.writeText(videoRequestPackage(r)); setMsg('📋 Pacote copiado.'); }} className={`${chip} bg-white/10`}><Copy className="w-4 h-4" /> Copiar pacote</button>
                <button type="button" aria-label="Apagar pedido" onClick={() => persistReq(requests.filter((x) => x.id !== r.id))} className={`${chip} bg-red-500/15 text-red-200`}><Trash2 className="w-4 h-4" /> Apagar</button>
              </div>
            </article>
          ))}
        </section>

        <section aria-label="Trazer clipe" className="rounded-2xl border border-white/10 bg-white/5 p-3 flex flex-col gap-2">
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

        <section aria-label="Clipes validados" className="flex flex-col gap-2">
          <h3 className="text-sm font-black">Clipes ({clips.length})</h3>
          {clips.length === 0 && <p className="text-xs text-zinc-500">Ainda sem clipes. Gera no Kaggle/Colab e traz o resultado para validar.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {clips.map((c) => (
              <article key={c.id} className={`rounded-3xl border bg-white/5 p-2.5 ${c.feedback === 'fixe' ? 'border-emerald-400/50' : c.feedback === 'nao-fixe' ? 'border-red-400/40' : 'border-white/10'}`}>
                <video src={c.url} controls playsInline preload="metadata" className="w-full max-h-64 rounded-xl bg-black" />
                <p className="text-xs font-bold mt-2">{c.title}</p>
                <p className="text-[11px] text-zinc-400">{videoModel(c.modelId).name} · {c.seconds}s{c.feedback ? ` · ${c.feedback === 'fixe' ? '👍 Fixe' : '👎 Não fixe'}` : ''}</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  <button type="button" onClick={() => vote(c, 'fixe')} className={`${chip} ${c.feedback === 'fixe' ? 'bg-emerald-500 text-zinc-950' : 'bg-white/10'}`}><ThumbsUp className="w-4 h-4" /> Fixe</button>
                  <button type="button" onClick={() => vote(c, 'nao-fixe')} className={`${chip} ${c.feedback === 'nao-fixe' ? 'bg-red-500 text-white' : 'bg-white/10'}`}><ThumbsDown className="w-4 h-4" /> Não fixe</button>
                  <button type="button" onClick={() => persistSeq([...sequence, c.id].slice(0, 40))} className={`${chip} bg-violet-500/20`}><ListVideo className="w-4 h-4" /> Sequência</button>
                  <button type="button" aria-label="Apagar clipe" onClick={() => { persistClips(clips.filter((x) => x.id !== c.id)); persistSeq(sequence.filter((id) => id !== c.id)); }} className={`${chip} bg-red-500/15 text-red-200`}><Trash2 className="w-4 h-4" /></button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section aria-label="Sequência" className="rounded-2xl border border-white/10 bg-white/5 p-3 flex flex-col gap-2">
          <h3 className="text-sm font-black">Sequência — {seqClips.length} clipe(s), ≈{sequenceTotalSeconds(clips, sequence)}s</h3>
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
    </div>
  );
}
