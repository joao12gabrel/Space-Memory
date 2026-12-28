import React, { useRef, useState } from 'react';
import { loadVideoClips, loadVideoRequests, saveVideoClips, videoModel, videoNotebookName, videoRequestNotebook, type VideoClip } from '../services/videoStudio'; // chat-video-estudio-v478
import { cincoNotebook, cincoNotebookName, loadCincoRequests } from '../services/cincoBlocosV478'; // chat-edicao-v478 resultado volta ao chat

/** chat-video-estudio-v478: resultado do video pedido no chat, na
 *  propria conversa — estado honesto da fila, notebook Kaggle,
 *  importar o clipe, ver aqui e guardar na Biblioteca. */
export function ChatVideoCard({ video }: {
  video: { id: string; title: string; modelId: string; seconds: number; aspect: string; requestId?: string; url?: string };
}) {
  const [url, setUrl] = useState(video.url || '');
  const [note, setNote] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const req = loadVideoRequests().find((r) => r.id === video.requestId);
  const estado = url ? '✅ Vídeo completo aqui na conversa e na Biblioteca — vê e descarrega'
    : req?.status === 'pronto' ? '✅ Pronto — abre Vídeos → Biblioteca'
    : req?.status === 'enviado' ? '⏳ Notebook descarregado — a gerar no Kaggle/Colab'
    : '⏳ Na fila do Estúdio — ainda não gerou';
  const baixarNotebook = () => {
    const cinco = loadCincoRequests().find((r) => r.id === video.requestId); // chat-edicao-v478
    if (!req && !cinco) { setNote('⚠️ Pedido já não está na fila — pede outra vez no chat.'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([cinco ? cincoNotebook(cinco) : videoRequestNotebook(req!)], { type: 'application/x-ipynb+json' }));
    a.download = cinco ? cincoNotebookName(cinco) : videoNotebookName(req!); a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    setNote('📓 Notebook descarregado: corre no Kaggle/Colab grátis e importa o clipe.mp4 aqui.');
  };
  const importar = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('video/')) { setNote('⚠️ Escolhe um ficheiro de vídeo (mp4/webm).'); return; }
    if (file.size > 6 * 1024 * 1024) { setNote('⚠️ Clipe grande demais para guardar no telemóvel (>6MB) — importa por link na Biblioteca.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const clip: VideoClip = {
        id: `clip_${Date.now()}`, title: video.title.slice(0, 60) || 'Vídeo do chat',
        modelId: (req?.modelId || 'ltx-video') as VideoClip['modelId'], mode: req?.mode || 'texto',
        prompt: req?.prompt || video.title, url: dataUrl, seconds: video.seconds,
        createdAt: Date.now(), sizeBytes: file.size, aspect: req?.aspect,
        characterRefs: req?.characterRefs, referenceVideo: req?.referenceVideo,
      };
      if (saveVideoClips([clip, ...loadVideoClips()])) {
        setUrl(dataUrl);
        setNote('✅ Vídeo completo: guardado na Biblioteca e visível aqui na conversa, com descarregar. Valida Fixe/Não fixe em Vídeos.');
      } else setNote('⚠️ Sem espaço no telemóvel para guardar o clipe — apaga antigos na Biblioteca.');
    };
    reader.readAsDataURL(file);
  };
  return (
    <div className="mt-3 w-full max-w-[420px] rounded-2xl bg-black/50 border border-lime-400/30 p-3 flex flex-col gap-2"
      aria-label="Vídeo pedido no chat" data-chat-video="chat-video-estudio-v478">
      <p className="text-sm font-black">🎬 Vídeo · {videoModel((req?.modelId || 'ltx-video') as VideoClip['modelId']).name}
        <span className="text-[11px] font-bold text-zinc-400"> · {video.seconds}s · {video.aspect}</span></p>
      <p className="text-xs text-zinc-300 break-words">{video.title}</p>
      {url
        ? <video src={url} controls playsInline preload="metadata" className="w-full max-h-72 rounded-xl bg-black" aria-label="Ver clipe na conversa" />
        : <p className="text-[11px] text-amber-200" role="status">{estado}. O pedido está no Estúdio (Vídeos → Rascunhos).</p>}
      <div className="flex flex-wrap gap-1.5">
        {!url && <button type="button" onClick={baixarNotebook} className="min-h-[48px] px-3 rounded-xl bg-violet-500 text-white text-xs font-bold">📓 Notebook Kaggle</button>}
        <button type="button" onClick={() => fileRef.current?.click()} className="min-h-[48px] px-3 rounded-xl bg-white/10 text-zinc-100 text-xs font-bold">⬆ Importar clipe</button>
        <input ref={fileRef} type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" aria-label="Importar clipe gerado"
          onChange={(e) => { importar(e.target.files?.[0]); e.target.value = ''; }} />
        {url && <a href={url} download="clipe-space-memory.mp4" className="min-h-[48px] px-3 rounded-xl bg-white/10 text-zinc-100 text-xs font-bold flex items-center">⬇ Descarregar</a>}
      </div>
      {note && <p className="text-[11px] leading-relaxed text-zinc-300" role="status">{note}</p>}
    </div>
  );
}
