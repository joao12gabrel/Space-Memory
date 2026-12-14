import React, { useEffect, useRef, useState } from 'react';
import { CalendarPlus, CheckSquare, Download, ExternalLink, FileText, Play, X } from 'lucide-react';
import type { ChatMessage } from '../types/spaceMemory';
import { createAnswerPdfBlob, createTasksIcs } from '../services/productivityTools';

const CHECK_KEY = 'sm_task_checks_v105';
function loadChecks(): Record<string, boolean> {
  try { return JSON.parse(localStorage.getItem(CHECK_KEY) || '{}'); } catch { return {}; }
}
function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export const ProductivityPanel: React.FC<{ msg: ChatMessage }> = ({ msg }) => {
  const q = msg.quality;
  const tasks = q?.tasks || [];
  const [checks, setChecks] = useState<Record<string, boolean>>(loadChecks);
  const [when, setWhen] = useState(() => tasks.find((t) => t.due)?.due || (() => {
    const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  })());
  const [pdfUrl, setPdfUrl] = useState('');
  useEffect(() => () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl); }, [pdfUrl]);

  const pdfBlobRef = useRef<Blob | null>(null);
  const getPdfBlob = () => {
    if (!pdfBlobRef.current) pdfBlobRef.current = createAnswerPdfBlob({
      title: `Space Memory — ${msg.content.replace(/\s+/g, ' ').slice(0, 80)}`,
      content: msg.content, sources: msg.sources, tasks,
    });
    return pdfBlobRef.current;
  };
  const max = Math.max(1, ...(q?.chart?.points.map((p) => Math.abs(p.value)) || [1]));
  const done = tasks.filter((_, i) => checks[`${msg.id}:${i}`]).length;
  const calStart = new Date(when); const calEnd = new Date(calStart.getTime() + 60 * 60 * 1000); const calFmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); const googleCal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Space Memory — tarefas')}&dates=${calFmt(calStart)}/${calFmt(calEnd)}&details=${encodeURIComponent(tasks.map((t) => `- ${t.text}`).join('\n'))}`;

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
          <p className="text-xs font-bold text-emerald-300 flex items-center gap-1.5"><CheckSquare className="w-4 h-4" /> Checklist · {done}/{tasks.length}</p>
          {tasks.map((task, i) => {
            const key = `${msg.id}:${i}`;
            return (
              <label key={key} className="flex items-start gap-2.5 min-h-[40px] text-sm text-zinc-200 cursor-pointer">
                <input type="checkbox" checked={!!checks[key]} onChange={(e) => {
                  const next = { ...checks, [key]: e.target.checked };
                  setChecks(next); localStorage.setItem(CHECK_KEY, JSON.stringify(next));
                }} className="mt-1 w-5 h-5 accent-emerald-500 shrink-0" />
                <span className={checks[key] ? 'line-through text-zinc-500' : ''}>{task.text}</span>
              </label>
            );
          })}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <input aria-label="Data e hora" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="max-w-full min-h-[44px] px-2 rounded-xl bg-[#090d0b] border border-white/10 text-xs text-zinc-100" />
            <button type="button" onClick={() => downloadBlob(createTasksIcs('Space Memory — tarefas', tasks, when), 'space-memory-tarefas.ics')} className="min-h-[44px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold flex items-center gap-1.5"><CalendarPlus className="w-4 h-4" /> Agendar .ics</button>
            <a href={googleCal} target="_blank" rel="noopener noreferrer" className="min-h-[44px] px-3 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-200 flex items-center">Google Calendar</a>
          </div>
        </div>
      )}

      {!!q?.chart?.points.length && (
        <div className="rounded-xl bg-black/35 border border-white/8 p-3">
          <p className="text-xs font-bold text-sky-300 mb-2">{q.chart.title}</p>
          <svg viewBox={`0 0 360 ${q.chart.points.length * 34 + 8}`} className="w-full h-auto" role="img" aria-label={q.chart.title}>
            {q.chart.points.map((p, i) => (
              <g key={`${p.label}-${i}`}>
                <text x="0" y={i * 34 + 15} fill="#d4d4d8" fontSize="11">{p.label.slice(0, 22)}</text>
                <rect x="118" y={i * 34 + 4} width={Math.max(3, Math.abs(p.value) / max * 170)} height="16" rx="5" fill={p.value < 0 ? "#f59e0b" : "#10b981"} />
                <text x="294" y={i * 34 + 16} fill="#f4f4f5" fontSize="11" fontWeight="700">{p.value}</text>
              </g>
            ))}
          </svg>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setPdfUrl(URL.createObjectURL(getPdfBlob()))} className="min-h-[44px] px-3 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-zinc-200 flex items-center gap-1.5"><FileText className="w-4 h-4 text-red-400" /> Pré-visualizar PDF</button>
        <button type="button" onClick={() => downloadBlob(getPdfBlob(), 'space-memory-resposta.pdf')} className="min-h-[44px] px-3 rounded-xl bg-red-500 text-white text-xs font-bold flex items-center gap-1.5"><Download className="w-4 h-4" /> Descarregar PDF</button>
      </div>

      {pdfUrl && (
        <div className="fixed inset-0 z-[70] bg-black/85 p-3 pt-safe pb-safe flex flex-col" role="dialog" aria-label="Pré-visualização PDF">
          <div className="flex items-center justify-between gap-2 pb-2">
            <p className="text-sm font-bold text-white">PDF da resposta</p>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => downloadBlob(getPdfBlob(), 'space-memory-resposta.pdf')} className="min-h-[44px] px-3 rounded-xl bg-red-500 text-white text-xs font-bold">Descarregar</button>
              <button type="button" aria-label="Fechar PDF" onClick={() => setPdfUrl('')} className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 text-white flex items-center justify-center"><X className="w-5 h-5" /></button>
            </div>
          </div>
          <iframe title="Pré-visualização PDF" src={pdfUrl} className="flex-1 w-full rounded-xl bg-white border-0" />
        </div>
      )}
    </div>
  );
};
