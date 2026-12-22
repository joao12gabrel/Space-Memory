import React, { useState } from 'react';
import { downloadExactImage, type ExactFormat } from '../services/exactImage';

// antes-depois-download-exato-v182: antes/depois organizado, sem esticar
// (object-contain, proporção real) + download PNG/JPG exato como guardado.
export function ExactDownloadButtons({ url, name, compact }: { url: string; name: string; compact?: boolean }) {
  const [busy, setBusy] = useState<ExactFormat | null>(null);
  const [note, setNote] = useState('');
  const go = async (format: ExactFormat) => {
    setBusy(format); setNote('');
    try {
      const file = await downloadExactImage(url, name, format);
      setNote(`✓ ${file} — exatamente como guardado, sem esticar.`);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'Download falhou.');
    } finally { setBusy(null); }
  };
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {(['png', 'jpg'] as ExactFormat[]).map((f) => (
        <button key={f} type="button" disabled={!!busy} onClick={() => void go(f)}
          aria-label={`Descarregar imagem final ${f.toUpperCase()} exatamente como guardada`}
          className={`${compact ? 'min-h-[36px] px-2.5 text-[11px]' : 'min-h-[40px] px-3 text-xs'} rounded-xl bg-sky-500/18 text-sky-200 font-bold disabled:opacity-40`}>
          {busy === f ? '⏳' : `⬇ ${f.toUpperCase()}`}
        </button>
      ))}
      {note && <span role="status" className="text-[11px] text-emerald-200">{note}</span>}
    </span>
  );
}

export default function BeforeAfterCompare({ beforeUrl, afterUrl, name, download }: {
  beforeUrl: string; afterUrl: string; name: string; download?: boolean;
}) {
  const [pct, setPct] = useState(50);
  // Alinhamento antes/depois: a moldura segue a proporção do DEPOIS e o
  // ANTES entra em cover na mesma moldura. Com object-contain dos dois numa
  // caixa 4/3 fixa, proporções diferentes (recorte/rotação) davam escalas e
  // margens diferentes e o cursor cortava sítios que não correspondiam.
  const [afterRatio, setAfterRatio] = useState(4 / 3);
  const setFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width > 0) setPct(Math.max(0, Math.min(100, Math.round(((e.clientX - r.left) / r.width) * 100))));
  };
  return (
    <div aria-label="Comparar antes e depois" className="space-y-1.5">
      <div
        role="presentation"
        onPointerDown={setFromPointer}
        onPointerMove={(e) => { if (e.buttons > 0) setFromPointer(e); }}
        className="relative mx-auto max-h-[52dvh] rounded-xl overflow-hidden bg-black/60 border border-white/10 touch-pan-y cursor-ew-resize"
        style={{ aspectRatio: `${afterRatio}`, width: `min(100%, calc(52dvh * ${afterRatio}))` }}
      >
        <img src={afterUrl} alt={`Depois: ${name}`} referrerPolicy="no-referrer" draggable={false}
          onLoad={(e) => { const i = e.currentTarget; if (i.naturalWidth && i.naturalHeight) setAfterRatio(i.naturalWidth / i.naturalHeight); }}
          className="absolute inset-0 w-full h-full object-contain" />
        <img src={beforeUrl} alt={`Antes: ${name}`} referrerPolicy="no-referrer" draggable={false}
          className="absolute inset-0 w-full h-full object-cover"
          style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }} />
        <span className="absolute top-1.5 left-1.5 text-[10px] font-black bg-black/65 text-amber-300 px-1.5 py-0.5 rounded pointer-events-none">ANTES</span>
        <span className="absolute top-1.5 right-1.5 text-[10px] font-black bg-black/65 text-emerald-300 px-1.5 py-0.5 rounded pointer-events-none">DEPOIS</span>
        <span aria-hidden className="absolute top-0 bottom-0 w-1 bg-emerald-400 pointer-events-none" style={{ left: `calc(${pct}% - 2px)` }} />
        <span aria-hidden className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-11 h-11 rounded-full bg-emerald-400 text-zinc-950 border-2 border-white shadow-lg flex items-center justify-center text-base font-black pointer-events-none" style={{ left: `${pct}%` }} data-slider="antes-depois-visivel-v473">⇔</span>
      </div>
      <label className="flex items-center gap-2 text-[11px] text-zinc-400">
        <span className="shrink-0 font-bold text-amber-300">Antes</span>
        <input type="range" min={0} max={100} value={pct} onChange={(e) => setPct(Number(e.target.value))}
          aria-label="Comparar antes e depois" className="flex-1 min-h-[44px] accent-emerald-400 cursor-ew-resize" />
        <span className="shrink-0 font-bold text-emerald-300">Depois</span>
      </label>
      {download && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-zinc-400">Descarregar o depois, exatamente como guardado:</span>
          <ExactDownloadButtons url={afterUrl} name={name} compact />
        </div>
      )}
    </div>
  );
}
