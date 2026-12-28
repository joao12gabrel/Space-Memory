import React, { useRef, useState } from 'react';
import { addToAudioLibrary } from '../services/chatAudioV478'; // chat-audio-v478
import { cincoNotebook, cincoNotebookName, loadCincoRequests } from '../services/cincoBlocosV478'; // cinco-blocos-v478

/** chat-audio-v478: cartao de audio na conversa — notebook Kaggle,
 *  importar o audio gerado, ouvir, descarregar e «Usar no video»
 *  (Biblioteca de audio do Estudio). Nada finge ter gerado. */
export function ChatAudioCard({ audio }: {
  audio: { id: string; kind: 'musica' | 'narracao'; title: string; motor: string; licenca: string; state: 'fila' | 'pronto'; requestId?: string; url?: string };
}) {
  const [url, setUrl] = useState(audio.url || '');
  const [note, setNote] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const nome = `${audio.kind === 'musica' ? 'musica' : 'narracao'}-${audio.id.slice(-6)}`;
  const baixarNotebook = () => {
    const req = loadCincoRequests().find((r) => r.id === audio.requestId);
    if (!req) { setNote('⚠️ Pedido já não está na fila — pede outra vez no chat.'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([cincoNotebook(req)], { type: 'application/x-ipynb+json' }));
    a.download = cincoNotebookName(req); a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    setNote('📓 Notebook descarregado: corre no Kaggle grátis, descarrega o áudio e importa aqui.');
  };
  const importar = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('audio/')) { setNote('⚠️ Escolhe um ficheiro de áudio (wav/mp3).'); return; }
    if (file.size > 6 * 1024 * 1024) { setNote('⚠️ Áudio grande demais para guardar no telemóvel (>6MB).'); return; }
    const reader = new FileReader();
    reader.onload = () => { setUrl(String(reader.result || '')); setNote('🎧 Áudio importado — ouve aqui e toca «Usar no vídeo» para o meteres na Biblioteca de áudio do Estúdio.'); };
    reader.readAsDataURL(file);
  };
  const usarNoVideo = () => {
    if (!url) return;
    const saved = addToAudioLibrary({ name: nome, kind: audio.kind, url, requestId: audio.requestId });
    setNote(saved
      ? `🎬 «${nome}» guardado na Biblioteca de áudio do Estúdio — em Vídeos escolhes este áudio como ${audio.kind === 'musica' ? 'música' : 'narração'} do clipe.`
      : '⚠️ Não coube no telemóvel — apaga áudios/clipes antigos e tenta outra vez.');
  };
  return (
    <div className="mt-3 w-full max-w-[420px] rounded-2xl bg-black/50 border border-lime-400/30 p-3 flex flex-col gap-2"
      aria-label="Áudio pedido no chat" data-chat-audio="chat-audio-v478">
      <p className="text-sm font-black">{audio.kind === 'musica' ? '🎵 Música' : '🎙️ Narração'} · {audio.motor} <span className="text-[11px] font-bold text-zinc-400">({audio.licenca})</span></p>
      <p className="text-xs text-zinc-300 break-words">{audio.title}</p>
      {url ? (
        <audio src={url} controls preload="metadata" className="w-full" aria-label="Ouvir áudio na conversa" />
      ) : (
        <p className="text-[11px] text-amber-200" role="status">⏳ Na fila — ainda não gerou. Corre o notebook no Kaggle grátis e importa o áudio aqui.</p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {!url && <button type="button" onClick={baixarNotebook} className="min-h-[48px] px-3 rounded-xl bg-violet-500 text-white text-xs font-bold">📓 Notebook Kaggle</button>}
        <button type="button" onClick={() => fileRef.current?.click()} className="min-h-[48px] px-3 rounded-xl bg-white/10 text-zinc-100 text-xs font-bold">⬆ Importar áudio</button>
        <input ref={fileRef} type="file" accept="audio/*" className="hidden" aria-label="Importar áudio gerado"
          onChange={(e) => { importar(e.target.files?.[0]); e.target.value = ''; }} />
        {url && <a href={url} download={`${nome}.wav`} className="min-h-[48px] px-3 rounded-xl bg-white/10 text-zinc-100 text-xs font-bold flex items-center">⬇ Descarregar</a>}
        {url && <button type="button" data-usar-no-video="chat-audio-v478" onClick={usarNoVideo} className="min-h-[48px] px-3 rounded-xl bg-lime-400 text-zinc-950 text-xs font-black">🎬 Usar no vídeo</button>}
      </div>
      {note && <p className="text-[11px] leading-relaxed text-zinc-300" role="status">{note}</p>}
    </div>
  );
}
