import React, { useEffect, useState } from 'react';
import { loadAudioLibrary, type AudioLibraryItem } from '../services/chatAudioV478'; // chat-audio-v478 biblioteca de audio
import { LOCAL_EDIT_NOTE, runLocalEdit, type LocalEditOp } from '../services/localEditV478'; // edicao-leve-local-v478
import { loadVideoClips, saveVideoClips } from '../services/videoStudio';
import { BookOpen, Copy, Download, Trash2 } from 'lucide-react';
import {
  CINCO_BLOCOS, cincoNotebook, cincoNotebookName, cincoPackage, cincoRequestError,
  cincoTool, loadCincoRequests, saveCincoRequests,
  type CincoRequest, type CincoToolId,
} from '../services/cincoBlocosV478'; // cinco-blocos-v478

const btn = 'min-h-[48px] px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2';
const chip = 'min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5';
const input = 'w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-base';

/** cinco-blocos-v478: copiar movimento, musica, voz, lip-sync e
 *  acabamento — pedidos honestos p/ Kaggle gratis, nada gera aqui. */
export function CincoBlocosPanel({ personagens, videosReferencia, clips, onMsg }: {
  personagens: string[];
  videosReferencia: string[];
  clips: { id: string; title: string; url?: string; seconds?: number }[];
  onMsg: (m: string) => void;
}) {
  const [tool, setTool] = useState<CincoToolId>('copiar-movimento');
  const [requests, setRequests] = useState<CincoRequest[]>(() => loadCincoRequests());
  const [personagem, setPersonagem] = useState('');
  const [videoRef, setVideoRef] = useState('');
  const [prompt, setPrompt] = useState('');
  const [letra, setLetra] = useState('');
  const [texto, setTexto] = useState('');
  const [vozMotor, setVozMotor] = useState<'kokoro' | 'qwen3-tts'>('kokoro');
  const [segundos, setSegundos] = useState(30);
  const [clipId, setClipId] = useState('');
  const [audioNome, setAudioNome] = useState('');
  const [audios, setAudios] = useState<AudioLibraryItem[]>(() => loadAudioLibrary());
  const [audioClip, setAudioClip] = useState<Record<string, string>>({});
  useEffect(() => {
    const sync = () => setAudios(loadAudioLibrary());
    window.addEventListener('sm-biblioteca-audio-v478', sync);
    return () => window.removeEventListener('sm-biblioteca-audio-v478', sync);
  }, []);
  const [localOp, setLocalOp] = useState<LocalEditOp>('cortar-inicio');
  const [localClip, setLocalClip] = useState('');
  const [localAudio, setLocalAudio] = useState('');
  const [localLegenda, setLocalLegenda] = useState('');
  const [localBusy, setLocalBusy] = useState('');
  const editarLocal = async () => {
    const clip = clips.find((c) => c.id === localClip);
    if (!clip?.url) { onMsg('⚠️ Escolhe um clipe guardado neste telemóvel para editar localmente.'); return; }
    setLocalBusy('A preparar editor leve…');
    try {
      const blob = await runLocalEdit(localOp, clip.url, {
        segundos: localOp === 'cortar-fim' ? Math.max(1, (clip.seconds || 5) - 2) : 2,
        audioUrl: audios.find((a) => a.id === localAudio)?.url,
        legenda: localLegenda, onNote: setLocalBusy,
      });
      if (blob.size > 6 * 1024 * 1024) { onMsg('⚠️ Resultado local grande demais para guardar (>6MB).'); return; }
      const url = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result || '')); r.readAsDataURL(blob); });
      const novo = { id: `clip_${Date.now()}`, title: `${clip.title} (editado no telemóvel)`, modelId: 'ltx-video' as const,
        mode: 'texto' as const, prompt: clip.title, url, seconds: clip.seconds || 5, createdAt: Date.now(), sizeBytes: blob.size };
      if (saveVideoClips([novo, ...loadVideoClips()])) onMsg('✂️ Edição local pronta e guardada na Biblioteca, sem GPU nem tokens. Valida Fixe/Não fixe.');
      else onMsg('⚠️ Sem espaço no telemóvel para guardar a edição.');
    } catch (e) {
      onMsg(`⚠️ Edição local falhou: ${e instanceof Error ? e.message : 'erro'} O pedido Kaggle continua como reserva.`);
    } finally { setLocalBusy(''); }
  };
  const juntarAudioAoClipe = (a: AudioLibraryItem) => {
    const clip = clips.find((c) => c.id === audioClip[a.id]);
    if (!clip) { onMsg('⚠️ Escolhe primeiro o clipe onde este áudio vai entrar.'); return; }
    const req: CincoRequest = {
      id: `cinco_${Date.now()}`, tool: a.kind === 'musica' ? 'musica' : 'voz',
      title: `${a.kind === 'musica' ? 'Música' : 'Narração'} «${a.name}» no clipe «${clip.title}»`,
      audioNome: a.name, clipId: clip.id, clipTitle: clip.title,
      status: 'fila', createdAt: Date.now(),
    };
    persist([req, ...requests]);
    onMsg(`🎬 «${a.name}» selecionado como ${a.kind === 'musica' ? 'música' : 'narração'} de «${clip.title}» — pedido guardado; o notebook junta o áudio ao clipe no Kaggle e o resultado volta à Biblioteca.`);
  };
  useEffect(() => { // botoes de acabamento nos clipes escrevem na mesma fila
    const sync = () => setRequests(loadCincoRequests());
    window.addEventListener('sm-cinco-pedidos-v478', sync);
    return () => window.removeEventListener('sm-cinco-pedidos-v478', sync);
  }, []);
  const meta = cincoTool(tool);
  const persist = (next: CincoRequest[]) => { setRequests(next); saveCincoRequests(next); };

  const criar = () => {
    const clip = clips.find((c) => c.id === clipId);
    const req: CincoRequest = {
      id: `cinco_${Date.now()}`, tool, status: 'fila', createdAt: Date.now(),
      title: tool === 'copiar-movimento' ? `@${personagem} copia @${videoRef}`
        : tool === 'musica' ? `Música: ${prompt.trim().slice(0, 50)}`
        : tool === 'voz' ? `Voz: ${texto.trim().slice(0, 50)}`
        : `${meta.nome}: ${clip?.title || ''}`,
      personagem: personagem || undefined, videoReferencia: videoRef || undefined,
      prompt: prompt.trim() || undefined, letra: letra.trim() || undefined,
      texto: texto.trim() || undefined, vozMotor: tool === 'voz' ? vozMotor : undefined,
      segundos: tool === 'musica' ? segundos : undefined,
      clipId: clip?.id, clipTitle: clip?.title,
      audioNome: audioNome.trim() || undefined,
    };
    const erro = cincoRequestError(req);
    if (erro) { onMsg(`⚠️ ${erro} Nada foi guardado nem gerado.`); return; }
    persist([req, ...requests]);
    onMsg(`${meta.bloco} pedido guardado na fila — ainda não gerou. Descarrega o notebook, corre no Kaggle T4 grátis (${meta.tempoEstimado}) e o resultado volta à Biblioteca.`);
  };
  const baixar = (nome: string, conteudo: string, tipo: string) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
    a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  return (
    <section aria-label="Cinco blocos novos" data-cinco-blocos="cinco-blocos-v478"
      className="order-[15] rounded-3xl border border-lime-400/25 bg-[#0b101c] p-3 flex flex-col gap-2.5">
      <h3 className="text-[16px] font-black">🧩 Mais ferramentas grátis</h3>
      <p className="text-[11px] leading-snug text-zinc-400">
        Copiar movimento, música, voz, lip-sync e acabamento — motores abertos no Kaggle grátis.
        A app prepara o pedido e o notebook; <b className="text-zinc-200">nada gera no telemóvel</b>.
      </p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Escolher ferramenta">
        {CINCO_BLOCOS.map((t) => (
          <button key={t.id} type="button" aria-pressed={tool === t.id} data-cinco-ferramenta={t.id}
            onClick={() => setTool(t.id)}
            className={`${chip} ${tool === t.id ? 'bg-lime-400 text-zinc-950' : 'bg-white/10'}`}>
            {t.id === 'melhorar-qualidade' ? '✨ Melhorar qualidade' : t.id === 'legendas' ? '💬 Legendas' : t.id === 'remover-fundo' ? '🪄 Remover fundo' : t.bloco}
          </button>
        ))}
      </div>
      <p className="text-[11px] leading-relaxed text-zinc-400" data-cinco-honesto="cinco-blocos-v478">
        <b className="text-lime-300">{meta.nome}</b> · {meta.motor} · {meta.licenca} · {meta.ondeCorre} · {meta.tempoEstimado}. {meta.honesto}
      </p>

      {tool === 'copiar-movimento' && (
        <div className="flex flex-col gap-2" data-cinco-form="copiar-movimento">
          <label className="text-xs font-bold">Personagem (foto @nome)
            <select aria-label="Personagem que copia o movimento" value={personagem} onChange={(e) => setPersonagem(e.target.value)} className={`${input} mt-1`}>
              <option value="">Escolhe a personagem…</option>
              {personagens.map((h) => <option key={h} value={h}>@{h}</option>)}
            </select></label>
          {personagens.length === 0 && <p className="text-[11px] text-amber-200">Ainda sem personagens com foto — adiciona uma imagem com nome na Biblioteca do Estúdio primeiro.</p>}
          <label className="text-xs font-bold">Vídeo de referência (movimento/dança @nome)
            <select aria-label="Vídeo de referência do movimento" value={videoRef} onChange={(e) => setVideoRef(e.target.value)} className={`${input} mt-1`}>
              <option value="">Escolhe o vídeo de referência…</option>
              {videosReferencia.map((h) => <option key={h} value={h}>@{h}</option>)}
            </select></label>
          {videosReferencia.length === 0 && <p className="text-[11px] text-amber-200">Ainda sem vídeo de referência — importa um vídeo de dança com nome na Biblioteca do Estúdio primeiro.</p>}
        </div>
      )}
      {tool === 'musica' && (
        <div className="flex flex-col gap-2" data-cinco-form="musica">
          <input aria-label="Estilo da música" value={prompt} onChange={(e) => setPrompt(e.target.value)}
            placeholder="Estilo: pop português alegre, guitarra e palmas…" className={input} />
          <textarea aria-label="Letra da música (opcional)" value={letra} onChange={(e) => setLetra(e.target.value)}
            placeholder="Letra (opcional — vazio = instrumental)" rows={2} className={`${input} py-2.5`} />
          <div className="flex gap-2 items-center">
            <label className="text-xs font-bold flex items-center gap-2">Duração
              <select aria-label="Duração da música" value={segundos} onChange={(e) => setSegundos(Number(e.target.value))} className="min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-base">
                {[15, 30, 60, 120].map((s) => <option key={s} value={s}>{s}s</option>)}
              </select></label>
            <label className="text-xs font-bold flex-1">Juntar a um clipe (opcional)
              <select aria-label="Clipe para juntar a música" value={clipId} onChange={(e) => setClipId(e.target.value)} className={`${input} mt-1`}>
                <option value="">Só o áudio</option>
                {clips.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select></label>
          </div>
        </div>
      )}
      {tool === 'voz' && (
        <div className="flex flex-col gap-2" data-cinco-form="voz">
          <textarea aria-label="Texto da narração" value={texto} onChange={(e) => setTexto(e.target.value)}
            placeholder="Texto da narração em português…" rows={2} className={`${input} py-2.5`} />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Motor de voz">
            <button type="button" aria-pressed={vozMotor === 'kokoro'} onClick={() => setVozMotor('kokoro')} className={`${chip} ${vozMotor === 'kokoro' ? 'bg-lime-400 text-zinc-950' : 'bg-white/10'}`}>Kokoro · leve (CPU)</button>
            <button type="button" aria-pressed={vozMotor === 'qwen3-tts'} onClick={() => setVozMotor('qwen3-tts')} className={`${chip} ${vozMotor === 'qwen3-tts' ? 'bg-lime-400 text-zinc-950' : 'bg-white/10'}`}>Qwen3-TTS · expressiva (Kaggle)</button>
          </div>
          <label className="text-xs font-bold">Juntar a um clipe (opcional)
            <select aria-label="Clipe para juntar a voz" value={clipId} onChange={(e) => setClipId(e.target.value)} className={`${input} mt-1`}>
              <option value="">Só o áudio</option>
              {clips.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select></label>
        </div>
      )}
      {(tool === 'lipsync' || tool === 'melhorar-qualidade' || tool === 'legendas' || tool === 'remover-fundo') && (
        <div className="flex flex-col gap-2" data-cinco-form={tool}>
          <label className="text-xs font-bold">Clipe da Biblioteca
            <select aria-label="Clipe escolhido" value={clipId} onChange={(e) => setClipId(e.target.value)} className={`${input} mt-1`}>
              <option value="">Escolhe o clipe…</option>
              {clips.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select></label>
          {clips.length === 0 && <p className="text-[11px] text-amber-200">Biblioteca sem clipes ainda — gera ou importa um vídeo primeiro. Também tens estes botões em cada clipe da Biblioteca.</p>}
          {tool === 'lipsync' && (
            <input aria-label="Nome do áudio guardado" value={audioNome} onChange={(e) => setAudioNome(e.target.value)}
              placeholder="Áudio/voz guardado (ex.: voz-mia.wav)" className={input} />
          )}
        </div>
      )}

      <button type="button" onClick={criar} data-cinco-criar="cinco-blocos-v478" className={`${btn} bg-lime-400 text-zinc-950`}>
        Guardar pedido {meta.bloco}
      </button>

      <div className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/5 p-2.5" data-edicao-local="edicao-leve-local-v478">
        <h4 className="text-xs font-black">✂️ Edição leve no telemóvel</h4>
        <p className="text-[11px] text-zinc-400">{LOCAL_EDIT_NOTE}</p>
        <select aria-label="Clipe para editar localmente" value={localClip} onChange={(e) => setLocalClip(e.target.value)} className={input}>
          <option value="">Escolhe o clipe…</option>
          {clips.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Operação de edição local">
          {([['cortar-inicio','Cortar início 2s'],['cortar-fim','Cortar fim 2s'],['juntar-audio','Juntar música/narração'],['legendas','Legendas simples'],['converter-916','Converter 9:16'],['converter-11','Converter 1:1'],['converter-169','Converter 16:9']] as [LocalEditOp,string][]).map(([op,label]) => (
            <button key={op} type="button" aria-pressed={localOp === op} onClick={() => setLocalOp(op)}
              className={`${chip} ${localOp === op ? 'bg-lime-400 text-zinc-950' : 'bg-white/10'}`}>{label}</button>
          ))}
        </div>
        {localOp === 'juntar-audio' && (
          <select aria-label="Áudio para juntar" value={localAudio} onChange={(e) => setLocalAudio(e.target.value)} className={input}>
            <option value="">Escolhe o áudio da Biblioteca…</option>
            {audios.map((a) => <option key={a.id} value={a.id}>{a.kind === 'musica' ? '🎵' : '🎙️'} {a.name}</option>)}
          </select>
        )}
        {localOp === 'legendas' && (
          <input aria-label="Texto da legenda" value={localLegenda} onChange={(e) => setLocalLegenda(e.target.value)}
            placeholder="Texto da legenda…" className={input} />
        )}
        <button type="button" disabled={!!localBusy} onClick={() => void editarLocal()}
          className={`${btn} bg-lime-400 text-zinc-950 disabled:opacity-50`}>
          {localBusy || '✂️ Editar aqui no telemóvel'}
        </button>
      </div>

      <div className="flex flex-col gap-2" data-biblioteca-audio="chat-audio-v478">
        <h4 className="text-xs font-black">🎧 Biblioteca de áudio ({audios.length})</h4>
        {audios.length === 0
          ? <p className="text-[11px] text-zinc-400">Sem áudio ainda — pede no chat («cria uma música…», «narra este texto…»), importa o áudio gerado e toca «Usar no vídeo».</p>
          : audios.slice(0, 6).map((a) => (
            <article key={a.id} className="rounded-2xl border border-white/10 bg-white/5 p-2.5 flex flex-col gap-2">
              <p className="text-xs font-bold">{a.kind === 'musica' ? '🎵 Música' : '🎙️ Narração'} · {a.name}</p>
              <audio src={a.url} controls preload="metadata" className="w-full" aria-label={`Ouvir ${a.name}`} />
              <div className="flex flex-wrap gap-2 items-center">
                <select aria-label={`Clipe para ${a.name}`} value={audioClip[a.id] || ''}
                  onChange={(e) => setAudioClip({ ...audioClip, [a.id]: e.target.value })}
                  className="flex-1 min-w-[150px] min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-base">
                  <option value="">Escolhe o clipe…</option>
                  {clips.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
                <button type="button" data-juntar-audio-clipe="chat-audio-v478" onClick={() => juntarAudioAoClipe(a)}
                  className={`${chip} bg-lime-400 text-zinc-950`}>🎬 Usar neste clipe</button>
                <a href={a.url} download={`${a.name}.wav`} className={`${chip} bg-white/10`}>⬇ Descarregar</a>
              </div>
            </article>
          ))}
      </div>

      {requests.length > 0 && (
        <div className="flex flex-col gap-2" data-cinco-fila="cinco-blocos-v478">
          <h4 className="text-xs font-black">Fila destas ferramentas ({requests.length}) — ainda não geraram</h4>
          {requests.slice(0, 6).map((r) => (
            <article key={r.id} className="rounded-2xl border border-white/10 bg-white/5 p-2.5">
              <p className="text-xs font-bold">{cincoTool(r.tool).bloco} · {r.title}</p>
              <p className="text-[11px] text-zinc-400">{cincoTool(r.tool).motor} · {cincoTool(r.tool).tempoEstimado} · na fila, corre o notebook no Kaggle</p>
              <div className="flex flex-wrap gap-2 mt-2">
                <button type="button" onClick={() => baixar(cincoNotebookName(r), cincoNotebook(r), 'application/x-ipynb+json')} className={`${chip} bg-violet-500 text-white`}><BookOpen className="w-4 h-4" /> Notebook Kaggle</button>
                <button type="button" onClick={() => baixar(`pedido-${r.id}.json`, cincoPackage(r), 'application/json')} className={`${chip} bg-white/10`}><Download className="w-4 h-4" /> Pacote JSON</button>
                <button type="button" onClick={() => { void navigator.clipboard?.writeText(cincoPackage(r)); onMsg('📋 Pacote copiado.'); }} className={`${chip} bg-white/10`}><Copy className="w-4 h-4" /> Copiar</button>
                <button type="button" aria-label="Apagar pedido" onClick={() => persist(requests.filter((x) => x.id !== r.id))} className={`${chip} bg-red-500/15 text-red-200`}><Trash2 className="w-4 h-4" /></button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
