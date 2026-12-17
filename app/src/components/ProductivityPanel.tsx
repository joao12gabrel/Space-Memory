import React, { useRef, useState } from 'react';
import { CalendarPlus, CheckSquare, Download, ExternalLink, FileText, Play, X } from 'lucide-react';
import type { ChatMessage } from '../types/spaceMemory';
import { createAnswerPdfBlob, createTasksIcs, isValidLocalDateTime, toLocalDateTimeValue } from '../services/productivityTools';
import { ResearchPdfModal } from './ResearchPdfModal'; // pdf-pesquisa-fontes-v410

const CHECK_KEY = 'sm_task_checks_v105';
function loadChecks(): Record<string, boolean> {
  try {
    const parsed = JSON.parse(localStorage.getItem(CHECK_KEY) || '{}') as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>).slice(-500)) {
      if (typeof v === 'boolean' && k.length <= 300) out[k] = v;
    }
    return out;
  } catch { return {}; }
}
function taskCheckKey(msgId: string, index: number, text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
  return `${msgId}:${index}:${(hash >>> 0).toString(36)}`;
}
function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
// v109 Android: iframe com blob: PDF abre em branco/UUID no Chrome Android.
// Pré-visualização passa a ser HTML dentro da app; descarregar usa nome
// próprio com data e, quando possível, a folha de partilha do Android
// (Guardar/Abrir com o nome certo, nunca blob UUID).
export function pdfFileName(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `space-memory-resposta-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}.pdf`;
}
async function savePdf(blob: Blob) {
  const name = pdfFileName();
  const file = new File([blob], name, { type: 'application/pdf' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] }) && navigator.share) {
    try { await navigator.share({ files: [file], title: name }); return; } catch { /* cancelado: cai para download */ }
  }
  downloadBlob(blob, name);
}

export const ProductivityPanel: React.FC<{ msg: ChatMessage }> = ({ msg }) => {
  const q = msg.quality;
  const tasks = q?.tasks || [];
  const [checks, setChecks] = useState<Record<string, boolean>>(loadChecks);
  const [when, setWhen] = useState(() => {
    const due = tasks.find((t) => t.due && isValidLocalDateTime(t.due))?.due;
    if (due) return due;
    const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0);
    return toLocalDateTimeValue(d); // hora local, nunca UTC disfarçada
  });
  const [checkWarning, setCheckWarning] = useState('');
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const [researchPdfOpen, setResearchPdfOpen] = useState(false); // pdf-pesquisa-fontes-v410

  const pdfBlobRef = useRef<Blob | null>(null);
  const getPdfBlob = () => {
    if (!pdfBlobRef.current) pdfBlobRef.current = createAnswerPdfBlob({
      title: `Space Memory — ${msg.content.replace(/\s+/g, ' ').slice(0, 80)}`,
      content: msg.content, sources: msg.sources, tasks,
    });
    return pdfBlobRef.current;
  };
  const max = Math.max(1, ...(q?.chart?.points.map((p) => Math.abs(p.value)) || [1]));
  const done = tasks.filter((t, i) => checks[taskCheckKey(msg.id, i, t.text)]).length;
  const whenValid = isValidLocalDateTime(when);
  const calStart = whenValid ? new Date(when) : new Date();
  const calEnd = new Date(calStart.getTime() + 60 * 60 * 1000);
  const calFmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const googleCal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Space Memory — tarefas')}&dates=${calFmt(calStart)}/${calFmt(calEnd)}&details=${encodeURIComponent(tasks.map((t) => `- ${t.text}`).join('\n'))}`;

  return (
    <div className="mt-2.5 space-y-2.5" aria-label="Ferramentas da resposta">
      {!!q?.tutorials?.length && (
        <div>
          <p className="text-xs font-semibold text-red-300 mb-1.5">Tutoriais sugeridos · pesquisa pública</p>
          <div className="flex flex-wrap gap-1.5">
            {q.tutorials.map((t) => (
              <a key={t.kind} href={t.url} target="_blank" rel="noopener noreferrer" className="min-h-[40px] px-3 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-200 flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5 text-red-400" />{t.label}<ExternalLink className="w-3 h-3 text-zinc-500" />
              </a>
            ))}
          </div>
        </div>
      )}

      {!!tasks.length && (
        <div className="rounded-xl bg-black/35 border border-white/8 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2"><p className="text-xs font-bold text-emerald-300 flex items-center gap-1.5"><CheckSquare className="w-4 h-4" /> Checklist</p><span className="text-[11px] font-bold text-zinc-400">{done}/{tasks.length} feitas</span></div>
          <div className="h-1.5 rounded-full bg-white/8 overflow-hidden" role="progressbar" aria-valuenow={done} aria-valuemax={tasks.length}><div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${tasks.length ? (done / tasks.length) * 100 : 0}%` }} /></div>
          {tasks.map((task, i) => {
            const key = taskCheckKey(msg.id, i, task.text);
            return (
              <label key={key} className="flex items-start gap-2.5 min-h-[40px] text-sm text-zinc-200 cursor-pointer">
                <input type="checkbox" checked={!!checks[key]} onChange={(e) => {
                  const entries = Object.entries({ ...checks, [key]: e.target.checked }).slice(-500);
                  const next = Object.fromEntries(entries) as Record<string, boolean>;
                  setChecks(next);
                  try { localStorage.setItem(CHECK_KEY, JSON.stringify(next)); setCheckWarning(''); }
                  catch { setCheckWarning('Não consegui guardar o visto (armazenamento cheio).'); }
                }} className="mt-1 w-5 h-5 accent-emerald-500 shrink-0" />
                <span className={`min-w-0 ${checks[key] ? 'line-through text-zinc-500' : ''}`}>{task.text}{task.due && isValidLocalDateTime(task.due) && <span className="ml-2 px-1.5 py-0.5 rounded-md bg-sky-500/15 text-sky-300 text-[10px] font-bold whitespace-nowrap">{task.due}</span>}</span>
              </label>
            );
          })}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <input aria-label="Data e hora" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="max-w-full min-h-[44px] px-2 rounded-xl bg-[#090d0b] border border-white/10 text-xs text-zinc-100" />
            <button type="button" disabled={!whenValid} onClick={() => { try { downloadBlob(createTasksIcs('Space Memory — tarefas', tasks, when), 'space-memory-tarefas.ics'); } catch { setCheckWarning('Data/hora inválida: escolhe uma data real.'); } }} className="min-h-[44px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"><CalendarPlus className="w-4 h-4" /> Agendar .ics</button>
            {whenValid
              ? <a href={googleCal} target="_blank" rel="noopener noreferrer" className="min-h-[44px] px-3 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-200 flex items-center">Google Calendar</a>
              : <span className="min-h-[44px] px-3 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-500 flex items-center" aria-disabled="true">Google Calendar</span>}
            {!whenValid && <span className="text-xs text-amber-300">Data/hora inválida — escolhe uma data real.</span>}
            {checkWarning && <span className="text-xs text-amber-300">{checkWarning}</span>}
          </div>
        </div>
      )}

      {!!q?.chart?.points.length && (
        <figure className="rounded-2xl bg-gradient-to-b from-sky-500/8 to-black/35 border border-sky-400/20 p-3" aria-label={q.chart.title}>
          <figcaption className="flex items-center justify-between gap-2 mb-2"><span className="text-xs font-bold text-sky-200">📊 {q.chart.title}</span><span className="text-[10px] text-zinc-500">máx. {max}</span></figcaption>
          <svg viewBox={`0 0 360 ${q.chart.points.length * 34 + 8}`} className="w-full h-auto" role="img" aria-label={q.chart.title}>
            <defs><linearGradient id={`smbar-${msg.id}`} x1="0" x2="1"><stop offset="0%" stopColor="#059669" /><stop offset="100%" stopColor="#38bdf8" /></linearGradient></defs>
            {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1={118 + f * 170} x2={118 + f * 170} y1="2" y2={q.chart!.points.length * 34} stroke="rgba(255,255,255,0.07)" strokeDasharray="3 4" />)}
            {q.chart.points.map((p, i) => (
              <g key={`${p.label}-${i}`}>
                <text x="0" y={i * 34 + 15} fill="#d4d4d8" fontSize="11">{p.label.slice(0, 22)}</text>
                <rect x="118" y={i * 34 + 4} width={Math.max(3, Math.abs(p.value) / max * 170)} height="16" rx="5" fill={p.value < 0 ? "#f59e0b" : `url(#smbar-${msg.id})`} />
                <text x="294" y={i * 34 + 16} fill="#f4f4f5" fontSize="11" fontWeight="700">{Number.isInteger(p.value) ? p.value : p.value.toFixed(1)}</text>
              </g>
            ))}
          </svg>
          <details className="mt-1.5"><summary className="min-h-[36px] flex items-center cursor-pointer text-[11px] font-semibold text-zinc-400">Ver dados em tabela</summary>
            <table className="w-full text-[11px] tabular-nums"><tbody>{q.chart.points.map((p, i) => <tr key={i} className="border-t border-white/5"><td className="py-1.5 text-zinc-300">{p.label}</td><td className="py-1.5 text-right font-bold text-zinc-50">{p.value}</td></tr>)}</tbody></table>
          </details>
        </figure>
      )}

      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setPdfPreviewOpen(true)} className="min-h-[44px] px-3 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-zinc-200 flex items-center gap-1.5"><FileText className="w-4 h-4 text-red-400" /> Pré-visualizar PDF</button>
        <button type="button" onClick={() => void savePdf(getPdfBlob())} className="min-h-[44px] px-3 rounded-xl bg-red-500 text-white text-xs font-bold flex items-center gap-1.5"><Download className="w-4 h-4" /> Descarregar PDF</button>
        <button type="button" data-pdf-research="pdf-pesquisa-fontes-v410" onClick={() => setResearchPdfOpen(true)} className="min-h-[48px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold flex items-center gap-1.5"><FileText className="w-4 h-4" /> 📄 PDF de pesquisa com fontes</button>
      </div>
      <ResearchPdfModal open={researchPdfOpen} initialTopic={(msg.content.match(/^#{1,3}\s+(.+)$/m)?.[1] || msg.sources?.[0]?.title || '').replace(/\*\*/g, '').slice(0, 90)} onClose={() => setResearchPdfOpen(false)} />

      {pdfPreviewOpen && (
        <div className="fixed inset-0 z-[70] bg-black/85 p-3 pt-safe pb-safe flex flex-col" role="dialog" aria-label="Pré-visualização PDF">
          <div className="flex items-center justify-between gap-2 pb-2">
            <p className="text-sm font-bold text-white truncate">Pré-visualização · {pdfFileName()}</p>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => void savePdf(getPdfBlob())} className="min-h-[44px] px-3 rounded-xl bg-red-500 text-white text-xs font-bold">Guardar PDF</button>
              <button type="button" aria-label="Fechar PDF" onClick={() => setPdfPreviewOpen(false)} className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 text-white flex items-center justify-center"><X className="w-5 h-5" /></button>
            </div>
          </div>
          <div className="flex-1 w-full overflow-y-auto rounded-xl bg-white text-zinc-900 p-5 space-y-3" aria-label="Pré-visualização HTML do PDF">
            <h2 className="text-lg font-bold leading-snug">Space Memory</h2>
            {msg.content.split(/\n{2,}/).map((block, i) => {
              const lines = block.split('\n').filter((l) => l.trim());
              if (lines.length > 1 && lines.every((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l))) {
                return (<ul key={i} className="list-disc pl-5 space-y-1 text-sm leading-relaxed">{lines.map((l, j) => <li key={j}>{l.replace(/^\s*([-*•]|\d+[.)])\s+/, '').replace(/\*\*/g, '')}</li>)}</ul>);
              }
              const heading = block.match(/^#{1,3}\s+(.+)$/m);
              return (<div key={i} className="space-y-1">{heading && <h3 className="font-bold">{heading[1].replace(/\*\*/g, '')}</h3>}<p className="text-sm leading-relaxed whitespace-pre-wrap">{block.replace(/^#{1,3}\s+.+$/m, '').replace(/\*\*/g, '').replace(/`/g, '').trim()}</p></div>);
            })}
            {!!tasks.length && (<div><h3 className="font-bold mb-1">Tarefas</h3><ul className="list-disc pl-5 text-sm space-y-1">{tasks.map((t, i) => <li key={i}>{t.text}</li>)}</ul></div>)}
            {!!msg.sources?.length && (<div><h3 className="font-bold mb-1">Fontes</h3><ol className="list-decimal pl-5 text-xs space-y-1 break-words">{msg.sources.map((src, i) => <li key={i}>{src.title} — {src.url}</li>)}</ol></div>)}
            <p className="text-[11px] text-zinc-500 pt-2">Toca em Guardar PDF para descarregar/partilhar o ficheiro com este nome.</p>
          </div>
        </div>
      )}
    </div>
  );
};
