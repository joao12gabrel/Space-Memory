// scene-document-commandbus-glb-preflight-credits-v203
// Painel SceneDocument + CommandBus no Estúdio 3D: snapshot/restore/undo,
// export/import validado, comandos rápidos auditáveis e estado da guarda
// de créditos. Chat e IA usam os mesmos serviços/comandos.
import React, { useMemo, useRef, useState } from 'react';
import { Camera, Download, History, RotateCcw, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { downloadStudio3D, type Studio3DProject } from '../services/studio3d';
import {
  createSceneDocument, deleteSceneSnapshot, executeSceneCommand, loadCommandReceipts,
  loadSceneSnapshots, parseSceneDocument, restoreSceneSnapshot, serializeSceneDocument,
  undoLastSceneCommand,
} from '../services/sceneDocument';
import { creditsBudgetLabel, getCreditsBudgetStatus } from '../services/creditsBudget';
import { inspectUpload } from '../services/uploadGuard'; // bloqueio-apk-executaveis-uploads-sandbox-v244

export function SceneDocumentPanel({ project, onUpdate, onNotice }: {
  project: Studio3DProject;
  onUpdate: (p: Studio3DProject) => void;
  onNotice: (msg: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [label, setLabel] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState('');
  const doc = useMemo(() => createSceneDocument(project, { source: 'studio' }), [project]);
  const snapshots = useMemo(() => loadSceneSnapshots(), [refresh, project]);
  const receipts = useMemo(() => loadCommandReceipts().slice(0, 5), [refresh, project]);
  const credits = useMemo(() => getCreditsBudgetStatus(), [refresh]);
  const player = project.objects.find((o) => o.role === 'player');

  const bump = () => setRefresh((v) => v + 1);
  const applyResult = (result: ReturnType<typeof executeSceneCommand>) => {
    onUpdate(result.project);
    onNotice(result.message);
    setError(result.receipt.ok ? '' : result.receipt.warnings.join(' '));
    bump();
  };

  const importDocument = async (file: File) => {
    setError('');
    try {
      const scan = await inspectUpload(file, 'json'); if (!scan.ok) throw new Error(scan.reason);
      if (file.size > 8 * 1024 * 1024) throw new Error('SceneDocument demasiado grande (máx. 8 MB).');
      const parsed = parseSceneDocument(await file.text());
      if (!parsed.ok || !parsed.document) throw new Error(parsed.errors.join(' ') || 'SceneDocument inválido.');
      const result = executeSceneCommand(project, {
        type: 'replace-project',
        project: parsed.document.project,
        label: `Importar SceneDocument “${parsed.document.label}”`,
      }, { source: 'import', snapshotBefore: true });
      applyResult(result);
      if (parsed.warnings.length) onNotice(`${result.message} Avisos de validação: ${parsed.warnings.join(' ')}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não consegui importar esse SceneDocument.');
    }
  };

  return (
    <section id="studio3d-scenedocument" aria-label="SceneDocument, snapshots e CommandBus" className="rounded-2xl border border-sky-300/25 bg-gradient-to-br from-sky-400/[.07] to-transparent p-3 space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-black flex-1 flex items-center gap-2">
          <Camera className="w-4 h-4 text-sky-300" /> SceneDocument · snapshots · CommandBus
        </h3>
        <span className="text-[10px] px-2 py-1 rounded-full bg-sky-400/15 text-sky-100 border border-sky-300/25">
          checksum {doc.checksum.slice(0, 8)} · schema v{doc.schemaVersion}
        </span>
      </div>
      <p className="text-[11px] leading-relaxed text-zinc-400">
        Uma cena versionada e restaurável para chat, estúdio e IA falarem a mesma língua:
        {' '}<b className="text-zinc-200">{doc.stats.objects} objetos</b> · {doc.stats.players} jogador · {doc.stats.glbObjects} GLB
        {' '}({doc.stats.glbTriangles.toLocaleString('pt-PT')} triângulos) · {(doc.stats.bytes / 1024).toFixed(1)} KB.
        Comandos estruturais deixam recibo auditável e snapshot prévio para undo seguro.
      </p>
      <p className="text-[11px] leading-relaxed text-zinc-400 flex items-start gap-1.5">
        <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-px" />
        <span><b className="text-zinc-200">Guarda de créditos:</b> {creditsBudgetLabel(credits)}.
        {credits.warning ? ` ${credits.warning}` : ' Reserva antes de chamar IA/imagem e bloqueia loops.'}
        {' '}Ajusta em Definições → Uso hoje ou diz <b className="text-zinc-200">/creditos</b> no chat.</span>
      </p>

      <div className="flex flex-wrap gap-1.5">
        <input aria-label="Nome do snapshot" value={label} onChange={(e) => setLabel(e.target.value.slice(0, 80))}
          placeholder="Nome do snapshot (ex.: antes do boss)"
          className="min-h-[48px] flex-1 min-w-[180px] rounded-xl bg-black/35 border border-white/10 px-3 text-sm" />
        <button type="button" onClick={() => {
          applyResult(executeSceneCommand(project, { type: 'snapshot', label: label.trim() || undefined }, { source: 'studio' }));
          setLabel('');
        }} className="min-h-[48px] px-4 rounded-xl bg-sky-400 text-sky-950 text-sm font-black">📸 Guardar snapshot</button>
        <button type="button" onClick={() => applyResult(undoLastSceneCommand(project, 'studio'))}
          className="min-h-[48px] px-3 rounded-xl bg-white/8 text-xs font-black flex items-center gap-1.5">
          <RotateCcw className="w-4 h-4" /> Desfazer comando
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5" aria-label="Comandos rápidos do CommandBus">
        <button type="button" onClick={() => applyResult(executeSceneCommand(project, { type: 'add-object', kind: 'ball', name: 'Personagem bola', color: '#f59e0b' }, { source: 'studio', snapshotBefore: true }))}
          className="min-h-[44px] px-3 rounded-xl bg-white/7 border border-white/12 text-xs font-black">⚽ CommandBus: + bola</button>
        <button type="button" onClick={() => applyResult(executeSceneCommand(project, { type: 'add-object', kind: 'cube', name: 'Caixa sólida', color: '#38bdf8' }, { source: 'studio', snapshotBefore: true }))}
          className="min-h-[44px] px-3 rounded-xl bg-white/7 border border-white/12 text-xs font-black">🧊 CommandBus: + caixa</button>
        <button type="button" disabled={!player} onClick={() => player && applyResult(executeSceneCommand(project, { type: 'set-animation', objectId: player.id, animation: 'run', speed: 1.05, amp: 0.9 }, { source: 'studio', snapshotBefore: true }))}
          className="min-h-[44px] px-3 rounded-xl bg-white/7 border border-white/12 text-xs font-black disabled:opacity-50">🏃 Jogador a correr</button>
        <button type="button" onClick={() => {
          downloadStudio3D('space-memory-scene-document.json', serializeSceneDocument(createSceneDocument(project, { label: label.trim() || 'Exportação manual', source: 'studio' })), 'application/json');
          onNotice('⬇ SceneDocument JSON exportado (cena + checksum + estatísticas; sem chaves).');
        }} className="min-h-[44px] px-3 rounded-xl bg-white/8 text-xs font-black flex items-center gap-1.5">
          <Download className="w-4 h-4" /> Exportar SceneDocument
        </button>
        <button type="button" onClick={() => fileRef.current?.click()}
          className="min-h-[44px] px-3 rounded-xl bg-white/8 text-xs font-black flex items-center gap-1.5">
          <Upload className="w-4 h-4" /> Importar validado
        </button>
        <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" aria-label="Importar SceneDocument JSON"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void importDocument(f); e.target.value = ''; }} />
      </div>

      {error && <p role="status" className="text-[11px] text-amber-100 bg-amber-400/10 border border-amber-300/25 rounded-xl px-3 py-2">{error}</p>}

      <div className="grid gap-2 lg:grid-cols-2">
        <div className="rounded-xl bg-black/25 border border-white/8 p-2.5">
          <p className="text-[11px] font-black text-sky-100">📸 Snapshots neste telemóvel ({snapshots.length})</p>
          {snapshots.length ? (
            <ul className="mt-1.5 space-y-1.5">
              {snapshots.map((snapshot) => (
                <li key={snapshot.id} className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                  <span className="flex-1 min-w-0">
                    <b className="text-zinc-200">{snapshot.label}</b><br />
                    {new Date(snapshot.createdAt).toLocaleString('pt-PT')} · {snapshot.stats.objects} objetos · {snapshot.checksum.slice(0, 8)}
                  </span>
                  <button type="button" onClick={() => applyResult(restoreSceneSnapshot(project, snapshot.id, 'studio'))}
                    className="min-h-[42px] px-3 rounded-lg bg-sky-400/15 border border-sky-300/30 text-sky-100 font-black">Restaurar</button>
                  <button type="button" aria-label={`Apagar snapshot ${snapshot.label}`} onClick={() => { deleteSceneSnapshot(snapshot.id); onNotice(`🗑 Snapshot “${snapshot.label}” apagado.`); bump(); }}
                    className="min-h-[42px] min-w-[42px] rounded-lg bg-white/6 grid place-items-center"><Trash2 className="w-4 h-4" /></button>
                </li>
              ))}
            </ul>
          ) : <p className="mt-1 text-[11px] text-zinc-500">Ainda nenhum. Guarda antes de uma alteração grande da IA.</p>}
        </div>
        <div className="rounded-xl bg-black/25 border border-white/8 p-2.5">
          <p className="text-[11px] font-black text-sky-100 flex items-center gap-1.5"><History className="w-4 h-4" /> CommandBus — recibos recentes</p>
          {receipts.length ? (
            <ul className="mt-1.5 space-y-1.5 text-[11px] leading-relaxed text-zinc-400">
              {receipts.map((receipt) => (
                <li key={receipt.id}>
                  {receipt.ok ? '✓' : '⚠️'} <b className="text-zinc-200">{receipt.label}</b> · {receipt.source} · {receipt.beforeChecksum.slice(0, 8)} → {receipt.afterChecksum.slice(0, 8)}
                  {receipt.undoneAt ? ' · desfeito' : ''}
                </li>
              ))}
            </ul>
          ) : <p className="mt-1 text-[11px] text-zinc-500">Sem recibos ainda. Usa um comando rápido ou diz no chat “guarda snapshot da cena”.</p>}
          <p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
            Pelo chat: <b>/snapshot nome</b> · <b>/snapshots</b> · “restaura o último snapshot” · “desfaz o último comando” · <b>/scene</b> · <b>/commandbus</b> · <b>/creditos</b>.
          </p>
        </div>
      </div>
    </section>
  );
}
