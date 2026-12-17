import React, { useState } from 'react';
import { applyHarnessFeedback, buildHarnessVariants, HARNESS_NOTE, latestHarnessLesson, runHarness, type HarnessKind, type HarnessVariant } from '../services/harnessLoop';

/** v370 painel do ciclo tipo Harness (vídeo e imagem): variantes do
 *  mesmo prompt, comparação com pontuação/critérios, Fixe/Não fixe,
 *  usar a melhor e lição guardada para a próxima. Não treina o modelo. */
export function HarnessPanel({ kind, prompt, onUse }: {
  kind: HarnessKind; prompt: string; onUse: (prompt: string) => void;
}) {
  const [variants, setVariants] = useState<HarnessVariant[]>([]);
  const [lesson, setLesson] = useState('');
  const [savedLesson] = useState(() => latestHarnessLesson(kind));
  const compare = () => {
    const vs = buildHarnessVariants(prompt, kind);
    setVariants(vs);
    const run = runHarness(prompt, kind, vs);
    setLesson(run?.lesson || '');
  };
  const vote = (id: string, v: 'fixe' | 'nao-fixe') => {
    const next = applyHarnessFeedback(variants, kind, id, v);
    setVariants(next);
    const run = runHarness(prompt, kind, next);
    setLesson(run?.lesson || '');
  };
  return (
    <div aria-label="Comparar variantes do prompt" className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={!prompt.trim()} onClick={compare}
          className="min-h-[48px] px-4 rounded-xl bg-sky-500 text-zinc-950 text-sm font-black disabled:opacity-40">
          🔁 Comparar variantes
        </button>
        <span className="text-[11px] text-zinc-400">Mesma ideia, 4 instruções — fica a melhor.</span>
      </div>
      {savedLesson && !variants.length && (
        <p className="text-[11px] text-sky-200">💡 Lição da última vez: {savedLesson.lesson}</p>
      )}
      {variants.map((v, i) => (
        <article key={v.id} className={`rounded-xl border p-2.5 ${i === 0 ? 'border-emerald-400/50 bg-emerald-500/10' : 'border-white/10 bg-black/30'}`}>
          <p className="text-xs font-black flex flex-wrap gap-2 items-center">
            {i === 0 ? '🏆 Melhor agora' : `#${i + 1}`} · {v.label}
            <span className="px-2 py-0.5 rounded-full bg-black/40 text-[11px]">{v.score}/100</span>
            {v.feedback && <span>{v.feedback === 'fixe' ? '👍 Fixe' : '👎 Não fixe'}</span>}
          </p>
          <div className="h-2 rounded-full bg-black/40 mt-1.5 overflow-hidden" role="progressbar" aria-valuenow={v.score} aria-valuemin={0} aria-valuemax={100} aria-label={`Pontuação ${v.label}`}>
            <div className="h-full bg-gradient-to-r from-sky-400 to-emerald-400" style={{ width: `${v.score}%` }} />
          </div>
          <p className="text-[11px] text-zinc-400 mt-1">{v.strategy}</p>
          <p className="text-xs text-zinc-200 mt-1 leading-relaxed">{v.prompt}</p>
          <p className="flex flex-wrap gap-1 mt-1.5">
            {v.criteria.map((c) => (
              <span key={c.label} className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.ok ? 'bg-emerald-500/20 text-emerald-200' : 'bg-white/10 text-zinc-500'}`}>{c.ok ? '✓' : '✗'} {c.label}</span>
            ))}
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            <button type="button" onClick={() => onUse(v.prompt)} className="min-h-[48px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-black">Usar esta</button>
            <button type="button" aria-pressed={v.feedback === 'fixe'} onClick={() => vote(v.id, 'fixe')} className={`min-h-[48px] px-3 rounded-xl text-xs font-black ${v.feedback === 'fixe' ? 'bg-emerald-500 text-zinc-950' : 'bg-white/10'}`}>👍 Fixe</button>
            <button type="button" aria-pressed={v.feedback === 'nao-fixe'} onClick={() => vote(v.id, 'nao-fixe')} className={`min-h-[48px] px-3 rounded-xl text-xs font-black ${v.feedback === 'nao-fixe' ? 'bg-red-500 text-white' : 'bg-white/10'}`}>👎 Não fixe</button>
          </div>
        </article>
      ))}
      {lesson && <p role="status" className="text-[11px] text-sky-200">💡 Lição guardada para a próxima: {lesson}</p>}
      <p className="text-[11px] text-zinc-500">{HARNESS_NOTE}</p>
    </div>
  );
}
