import React, { useState } from 'react';
import { sendChatMessage } from '../services/aiRouter';
import { APP_VERSION } from '../services/appVersion';
import {
  EVAL_CASES, PILAR_LABEL, clearFailureRecords, compareEvalRuns, failuresToJsonl,
  getEvalRuns, getFailureRecords, judgeEvalAnswer, recordFailure, saveEvalRun,
  summarizeRun, type EvalRun, type FailureRecord, type Pilar,
} from '../services/evalToolV459'; // avaliacao-nossa-v459
import type { AppSettings, ChatMessage } from '../types/spaceMemory';

// avaliacao-nossa-v459 — painel simples: correr a bateria, nota por pilar,
// falhas registadas e exportar pares para a próxima ronda de treino.
// Sem API externa de avaliação: as perguntas vão pela rota normal do chat
// (as tuas chaves, como numa conversa) e quem julga é código nosso.
export const EvalPanel: React.FC<{ settings: AppSettings }> = ({ settings }) => {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState('');
  const [run, setRun] = useState<EvalRun | null>(() => getEvalRuns().slice(-1)[0] || null);
  const [prevRun, setPrevRun] = useState<EvalRun | null>(() => getEvalRuns().slice(-2)[0] || null);
  const [failures, setFailures] = useState<FailureRecord[]>(() => getFailureRecords());
  const [notice, setNotice] = useState('');

  const runEval = async () => {
    if (running) return;
    setRunning(true); setNotice('');
    const results = [];
    for (let i = 0; i < EVAL_CASES.length; i++) {
      const c = EVAL_CASES[i];
      setProgress(`Caso ${i + 1} de ${EVAL_CASES.length}…`);
      let answer = '';
      try {
        const history = c.context.map((m, j) => ({
          id: `eval_ctx_${c.id}_${j}`, role: m.role, content: m.content, createdAt: Date.now(),
        })) as ChatMessage[];
        const res = await sendChatMessage({
          prompt: c.question, history, attachments: [], rules: [], lessons: [], settings,
        });
        answer = res.content || '';
      } catch (e) {
        answer = '';
        setNotice(`Sem rota de chat para avaliar agora (${e instanceof Error ? e.message.slice(0, 90) : 'erro'}). Liga uma chave e tenta outra vez — não invento resultados.`);
      }
      const judged = judgeEvalAnswer(c, answer, 1);
      results.push(judged);
      if (!judged.passed && answer) {
        recordFailure({
          source: 'avaliacao', question: c.question, answer, kind: c.kind,
          reason: judged.reason, expected: c.expected,
        });
      }
      if (!answer) break;
    }
    if (results.length) {
      const before = getEvalRuns().slice(-1)[0] || null;
      const next = summarizeRun(results, APP_VERSION);
      saveEvalRun(next);
      setPrevRun(before); setRun(next); setFailures(getFailureRecords());
    }
    setProgress(''); setRunning(false);
  };

  const exportPairs = () => {
    const jsonl = failuresToJsonl(failures);
    if (!jsonl) { setNotice('Ainda não há falhas registadas para exportar.'); return; }
    const blob = new Blob([jsonl], { type: 'application/jsonl' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'space-memory-pares-falhas-v459.jsonl'; a.click();
    URL.revokeObjectURL(url);
    setNotice(`${failures.length} par(es) exportado(s) para a próxima ronda de treino.`);
  };

  const cmp = run ? compareEvalRuns(prevRun, run) : null;

  return (
    <div className="px-4 pb-4 pt-2 border-t border-white/8 space-y-3" data-eval-panel="avaliacao-nossa-v459">
      <p className="text-xs leading-relaxed text-zinc-300">
        A nossa avaliação, sem serviços de fora: {EVAL_CASES.length} casos fixos nos três pilares.
        Cada falha fica registada e vira um par de treino focado para a ronda seguinte.
      </p>
      <button type="button" onClick={runEval} disabled={running}
        className="w-full min-h-[48px] px-3 rounded-xl bg-emerald-500 text-zinc-950 text-sm font-bold disabled:opacity-50">
        {running ? `A avaliar… ${progress}` : '▶ Correr avaliação'}
      </button>
      {notice && <p className="text-[11px] leading-relaxed text-amber-200">{notice}</p>}

      {run && (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-1.5">
            {(Object.keys(PILAR_LABEL) as Pilar[]).map((p) => (
              <div key={p} className="rounded-xl bg-black/40 border border-white/8 p-2 text-center">
                <p className="text-[11px] font-bold text-zinc-200">{PILAR_LABEL[p]}</p>
                <p className="text-base font-black text-emerald-300">
                  {run.byPilar[p].pass}/{run.byPilar[p].total}
                </p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-zinc-400">
            Última corrida: {new Date(run.at).toLocaleString('pt-PT')} · v{run.appVersion}
            {cmp && prevRun ? ` · vs anterior: ${cmp.melhorou.length} melhorou, ${cmp.piorou.length} piorou${cmp.piorou.length ? ` (${cmp.piorou.join(', ')})` : ''}` : ' · sem corrida anterior para comparar'}
          </p>
          <div className="space-y-1.5">
            {run.results.map((r) => (
              <div key={r.caseId} className="p-2.5 rounded-xl bg-black/40 border border-white/8">
                <p className="text-xs font-semibold text-zinc-100">
                  {r.passed ? '✅' : '❌'} {r.question.slice(0, 90)}
                </p>
                {!r.passed && (
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    {r.reason} · respondeu: «{r.answer.slice(0, 140)}»
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <p className="text-xs font-bold text-zinc-200">Falhas registadas: {failures.length}</p>
        {failures.slice(-5).reverse().map((f) => (
          <p key={f.id} className="text-[11px] text-zinc-400">
            • [{f.kind}] {f.question.slice(0, 80)} — {f.reason.slice(0, 80)}
          </p>
        ))}
        <div className="flex gap-1.5">
          <button type="button" onClick={exportPairs}
            className="flex-1 min-h-[44px] px-3 rounded-xl bg-white/10 text-xs font-bold text-zinc-100">
            Exportar pares de treino
          </button>
          <button type="button" onClick={() => { clearFailureRecords(); setFailures([]); }}
            className="min-h-[44px] px-3 rounded-xl bg-white/5 text-xs font-bold text-zinc-400">
            Limpar
          </button>
        </div>
        <p className="text-[11px] leading-relaxed text-zinc-500">
          Limite honesto: quem julga é código com critérios simples (contém/não contém,
          admite «não sei», lembra o contexto). Não apanha tudo — mas nunca inventa uma nota.
        </p>
      </div>
    </div>
  );
};
