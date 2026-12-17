import React, { useEffect, useRef, useState } from 'react';
import { Download, FileText, Search, X } from 'lucide-react';
import {
  RESEARCH_PURPOSES, buildResearchReport, createResearchPdfBlob, fetchResearchSources,
  researchPdfFileName, type ResearchPurpose, type ResearchReport,
} from '../services/researchPdf';

// pdf-pesquisa-fontes-v410: tema -> pesquisa fontes reais -> documento bonito
// com capa/secções/fontes -> pré-visualizar e descarregar/partilhar o PDF.
async function saveResearchPdf(blob: Blob, name: string) {
  const file = new File([blob], name, { type: 'application/pdf' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] }) && navigator.share) {
    try { await navigator.share({ files: [file], title: name }); return; } catch { /* cancelado: cai para download */ }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export const ResearchPdfModal: React.FC<{
  open: boolean;
  initialTopic?: string;
  initialPurpose?: ResearchPurpose;
  onClose: () => void;
}> = ({ open, initialTopic = '', initialPurpose = 'escola', onClose }) => {
  const [topic, setTopic] = useState(initialTopic);
  const [purpose, setPurpose] = useState<ResearchPurpose>(initialPurpose);
  const [step, setStep] = useState('');
  const [error, setError] = useState('');
  const [report, setReport] = useState<ResearchReport | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const startedRef = useRef(0);

  useEffect(() => {
    if (!open) return;
    setTopic(initialTopic);
    setPurpose(initialPurpose);
    setReport(null);
    setError('');
    setStep('');
  }, [open, initialTopic, initialPurpose]);

  if (!open) return null;
  const busy = !!step;

  const generate = async () => {
    const cleanTopic = topic.trim();
    if (cleanTopic.length < 3 || busy) return;
    setError('');
    setReport(null);
    startedRef.current = Date.now();
    const timer = window.setInterval(() => setElapsed(Math.round((Date.now() - startedRef.current) / 1000)), 500);
    try {
      setStep('🔎 A pesquisar fontes (Wikipedia PT/EN)…');
      const sources = await fetchResearchSources(cleanTopic);
      if (!sources.length) {
        setError('Não encontrei fontes públicas para este tema. Tenta um tema mais específico (ex.: «fotossíntese» em vez de «plantas») ou verifica a internet. Não inventei fontes.');
        return;
      }
      setStep(`🧩 A organizar o documento com ${sources.length} fonte(s)…`);
      const built = buildResearchReport({ topic: cleanTopic, purpose, sources });
      setStep('📄 A montar o PDF bonito…');
      setReport(built);
    } catch {
      setError('A pesquisa falhou agora (rede?). Tenta outra vez daqui a pouco.');
    } finally {
      window.clearInterval(timer);
      setStep('');
    }
  };

  const fileName = report ? researchPdfFileName(report.title) : '';

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 p-3 pt-safe pb-safe flex flex-col" role="dialog" aria-label="PDF de pesquisa com fontes">
      <div className="flex items-center justify-between gap-2 pb-2">
        <p className="text-sm font-bold text-white flex items-center gap-2 min-w-0">
          <FileText className="w-5 h-5 text-red-400 shrink-0" />
          <span className="truncate">PDF de pesquisa com fontes</span>
        </p>
        <button type="button" aria-label="Fechar PDF de pesquisa" onClick={onClose} className="min-h-[48px] min-w-[48px] rounded-xl bg-white/10 text-white flex items-center justify-center shrink-0"><X className="w-5 h-5" /></button>
      </div>

      <div className="flex-1 w-full overflow-y-auto rounded-2xl bg-[#0d1310] border border-white/10 p-4 space-y-3">
        <p className="text-xs leading-relaxed text-zinc-400">
          Escreve o tema: pesquiso fontes públicas (Wikipedia PT/EN), organizo capa, resumo, desenvolvimento,
          pontos-chave, conclusão e fontes numeradas — e entregas o PDF pronto a descarregar/partilhar.
        </p>
        <label className="block text-xs font-semibold text-zinc-300">
          Tema
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void generate(); }}
            placeholder="Ex.: fotossíntese, Revolução Francesa, plano de negócio…"
            className="mt-1 w-full min-h-[48px] px-3 rounded-xl bg-black/60 border border-white/12 text-sm text-zinc-100 placeholder:text-zinc-500"
            aria-label="Tema do PDF de pesquisa"
          />
        </label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Para que serve o PDF">
          {RESEARCH_PURPOSES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={purpose === item.id}
              onClick={() => setPurpose(item.id)}
              className={`min-h-[48px] px-3 rounded-full text-xs font-bold border ${purpose === item.id ? 'bg-emerald-400 text-zinc-950 border-emerald-200' : 'bg-white/6 text-zinc-300 border-white/10'}`}
            >
              {item.emoji} {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={busy || topic.trim().length < 3}
          onClick={() => void generate()}
          className="w-full min-h-[52px] rounded-2xl bg-red-500 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-40"
        >
          <Search className="w-4 h-4" /> {busy ? `${step} (${elapsed}s)` : 'Pesquisar e criar PDF'}
        </button>
        {error && <p role="alert" className="text-xs leading-relaxed text-amber-300 bg-amber-400/10 border border-amber-400/25 rounded-xl p-3">{error}</p>}

        {report && (
          <div className="space-y-3">
            <div className="rounded-2xl overflow-hidden border border-emerald-400/25 bg-white text-zinc-900" aria-label="Pré-visualização do PDF de pesquisa">
              <div className="bg-emerald-800 text-white p-5">
                <p className="text-[10px] font-bold tracking-[0.18em]">SPACE MEMORY · PESQUISA COM FONTES</p>
                <h2 className="text-2xl font-bold leading-tight mt-2">{report.title}</h2>
                <p className="text-sm text-emerald-100 mt-1">{report.subtitle}</p>
                <p className="text-xs text-emerald-200 mt-1">{report.dateLabel} · {report.sources.length} fonte(s) consultadas</p>
              </div>
              <div className="p-5 space-y-4">
                {report.sections.map((section) => (
                  <section key={section.heading}>
                    <h3 className="font-bold text-emerald-800">{section.heading}</h3>
                    {section.paragraphs.map((paragraph, i) => (
                      <p key={i} className="text-sm leading-relaxed mt-1">{paragraph}</p>
                    ))}
                    {!!section.bullets.length && (
                      <ul className="list-disc pl-5 text-sm leading-relaxed mt-1 space-y-1">
                        {section.bullets.map((bullet, i) => <li key={i}>{bullet}</li>)}
                      </ul>
                    )}
                  </section>
                ))}
                <section>
                  <h3 className="font-bold text-emerald-800">Fontes</h3>
                  <ol className="list-decimal pl-5 text-xs leading-relaxed mt-1 space-y-1.5 break-words">
                    {report.sources.map((source) => (
                      <li key={source.url}>
                        <span className="font-semibold">{source.title}</span> — {source.origin}, consultado em {source.date}
                        <br />
                        <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-sky-700 underline">{source.url}</a>
                      </li>
                    ))}
                  </ol>
                  <p className="text-[11px] text-zinc-500 mt-2">Texto da Wikipedia sob licença CC BY-SA; verifica sempre a fonte original antes de entregar.</p>
                </section>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void saveResearchPdf(createResearchPdfBlob(report), fileName)}
              className="w-full min-h-[52px] rounded-2xl bg-emerald-500 text-zinc-950 text-sm font-bold flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" /> Descarregar / partilhar {fileName}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
