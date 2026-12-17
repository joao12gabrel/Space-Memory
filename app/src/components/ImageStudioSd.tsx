import React, { useEffect, useRef, useState } from 'react';
import type { AppSettings, GalleryItem } from '../types/spaceMemory';
import { generateRealImageFree } from '../services/aiRouter'; // v392 rota direta aberta sem Kaggle/token
import { SD_FORMATS, SD_MODELS, sdModel, SD_AUXILIARIES, autoNegativeFor, parseSdImproved, SD_MODEL, SD_NEGATIVE_DEFAULT, clampCfg, clampStrength, createSdRequest, loadSdRequests, normalizeSeed, saveSdRequests, sdFormat, sdImageNotebook, sdBatchNotebook, type SdFormatId, type SdImageRequest } from '../services/imageStudioSd'; // estudio-imagem-sd-v385
import { blobToDataUrl, videoInboxConfigured, type VideoInboxConfig } from '../services/videoInbox';

interface InboxImage { id: string; request_id?: string; title?: string; prompt?: string; format?: string; seed?: string; size?: number; created_at?: number }

/** v385 SD integrado nas Imagens/Galeria existentes (sem área nova): ideia adaptada (prompt EN, negativo,
 *  formatos, CFG, seed, SD1.5 20 passos Euler a) sem copiar o site.
 *  Gera no Kaggle/Colab do Joao e volta pelo recetor para a Galeria. */
export function ImageStudioSd({ settings, inbox, projectId, onImport, prompt, onPromptChange, onImprove, reference, onClearReference, submitSignal = 0, onCreated }: {
  settings: AppSettings; inbox?: VideoInboxConfig; projectId: string; prompt: string;
  reference?: { name: string; dataUrl: string } | null; onClearReference?: () => void;
  onPromptChange?: (p: string) => void;
  onImprove?: (pt: string) => Promise<{ text: string; label: string } | null>;
  onImport?: (items: GalleryItem[]) => void;
  /** v388: Enter/seta do compositor único cria o pedido SD. */
  submitSignal?: number; onCreated?: () => void;
}) {
  const [negative, setNegative] = useState(SD_NEGATIVE_DEFAULT);
  const [format, setFormat] = useState<SdFormatId>('quadrado');
  const [cfg, setCfg] = useState(8); const [model, setModel] = useState<'lcm'|'sd15'>('lcm');
  const [seed, setSeed] = useState(-1);
  const [requests, setRequests] = useState<SdImageRequest[]>(() => loadSdRequests());
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [improving, setImproving] = useState(false);
  const [strength, setStrength] = useState(0.55);
  const [lastResult, setLastResult] = useState<GalleryItem | null>(null); // v387 resultado direto para ver
  const busyRef = useRef(false);
  const ready = !!inbox && videoInboxConfigured(inbox);
  const persist = (r: SdImageRequest[]) => { setRequests(r); saveSdRequests(r); };

  const checkInbox = async (manual = false) => {
    if (!inbox || !ready || busyRef.current) return;
    busyRef.current = true; setBusy(true);
    try {
      const base = inbox.serverUrl.trim().replace(/\/$/, '');
      const headers = { 'X-Space-Token': inbox.token.trim() };
      const res = await fetch(`${base}/image/inbox`, { headers, cache: 'no-store' });
      if (!res.ok) throw new Error(res.status === 401 ? 'Token recusado — confirma Definições → Recetor.' : `Servidor HTTP ${res.status}`);
      const data = await res.json().catch(() => ({}));
      const items: InboxImage[] = Array.isArray(data.images) ? data.images : [];
      if (!items.length) { if (manual) setMsg('Nenhuma imagem nova na caixa. Gera no Kaggle/Colab e volta aqui.'); return; }
      const gallery: GalleryItem[] = [];
      for (const it of items.slice(0, 10)) {
        const r = await fetch(`${base}/image/inbox/${encodeURIComponent(it.id)}`, { headers, cache: 'no-store' });
        if (!r.ok) continue;
        const url = await blobToDataUrl(await r.blob());
        const f = sdFormat(it.format || 'quadrado');
        gallery.push({ id: `img_sd_inbox_${it.id}`, projectId, prompt: it.prompt || it.title || 'Imagem SD',
          name: (it.title || 'Imagem SD').slice(0, 60), mode: 'real', provider: 'Space Memory LCM/SD (Kaggle/Colab)',
          imageUrl: url, createdAt: it.created_at ? Math.round(it.created_at * 1000) : Date.now(),
          width: f.width, height: f.height, sourceKind: 'generated', tags: ['lcm-rapido-v391', 'sd'],
          description: `Gerada por nós: LCM/SD · seed ${it.seed || '?'} · ${f.label}`,
          license: SD_MODEL.licence, learningStatus: 'pending' });
        await fetch(`${base}/image/inbox/delete`, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: it.id }) }).catch(() => {});
      }
      if (gallery.length) {
        setLastResult(gallery[0]);
        onImport?.(gallery);
        persist(requests.map((q) => items.some((i) => i.request_id === q.id) ? { ...q, status: 'pronto' as const } : q));
        setMsg(`✅ ${gallery.length} imagem(ns) SD entrou(aram) na Galeria/Biblioteca. Valida Fixe/Não fixe.`);
      }
    } catch (e) { if (manual) setMsg(e instanceof Error ? e.message : 'Falha ao procurar imagens.'); }
    finally { busyRef.current = false; setBusy(false); }
  };
  useEffect(() => { if (ready) void checkInbox(); /* ao abrir */
    const t = setInterval(() => { void checkInbox(); }, 60000); // v387 procura de minuto a minuto
    return () => clearInterval(t); }, [ready]); // eslint-disable-line

  const [directBusy, setDirectBusy] = useState(false);
  const generateDirect = async () => {
    if (!prompt.trim() || directBusy) return;
    if (reference) { create(); return; } // imagem->imagem continua notebook opcional
    setDirectBusy(true); setMsg('🎨 A gerar já — modelo aberto SDXL direto da internet, sem Kaggle nem token…');
    try {
      const ai = onImprove ? await onImprove(prompt.trim()).catch(() => null) : null;
      const out = parseSdImproved(ai?.text || '', prompt.trim());
      const res = await generateRealImageFree(`${out.prompt}. Avoid: ${negative || out.negative}`, settings, (st) => setMsg(st));
      const item: GalleryItem = { id: `img_direta_${Date.now()}`, projectId, prompt: out.prompt, name: prompt.trim().slice(0, 60),
        mode: 'real', provider: res.provider, imageUrl: res.imageUrl, createdAt: Date.now(), width: res.width, height: res.height,
        sourceKind: 'generated', tags: ['direta-v392','sdxl-aberto'], description: `Gerada direto: ${res.provider} · sem Kaggle/token`,
        license: 'SDXL CreativeML OpenRAIL++-M (modelo aberto)', learningStatus: 'pending' };
      setLastResult(item); onImport?.([item]);
      setMsg('✅ Imagem gerada e guardada na Galeria. Valida Fixe/Não fixe no cartão.');
      onCreated?.();
    } catch (e) { setMsg(`❌ Não gerou: ${e instanceof Error ? e.message : 'erro'} — tenta outra vez (rota grátis tem limite por minuto).`); }
    finally { setDirectBusy(false); }
  };
  const create = () => {
    if (!prompt.trim()) return;
    const req = createSdRequest({ prompt, negative, format, cfg, seed, model, reference: reference || undefined, strength });
    persist([req, ...requests]);
    const blob = new Blob([sdImageNotebook(req, inbox?.serverUrl || '')], { type: 'application/x-ipynb+json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `imagem-sd-${req.id}.ipynb`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    persist([{ ...req, status: 'enviado' }, ...requests]);
    setMsg('⏳ Pedido criado e notebook descarregado. Kaggle/Colab (GPU + Internet on), Run All — token um só para todos: colas uma vez por sessão (ou Secrets) e a imagem volta sozinha para a Galeria.');
    onCreated?.();
  };

  const submitRef = useRef(0);
  useEffect(() => { if (submitSignal && submitSignal !== submitRef.current) { submitRef.current = submitSignal; void generateDirect(); } }, [submitSignal]); // v388 Enter cria pedido SD

  const pending = requests.filter((r) => r.status !== 'pronto');
  const downloadBatch = () => {
    if (!pending.length) return;
    const blob = new Blob([sdBatchNotebook(pending, inbox?.serverUrl || '')], { type: 'application/x-ipynb+json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `imagens-sd-lote-${pending.length}-pedidos.ipynb`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    persist(requests.map((r) => r.status !== 'pronto' ? { ...r, status: 'enviado' as const } : r));
    setMsg(`📓 Lote de ${pending.length} imagem(ns) descarregado: Kaggle/Colab, GPU on, Run All. Token um só — colas uma vez e serve para todas (ou Kaggle Secrets SPACE_MEMORY_TOKEN e nunca mais colas).`);
  };
  const downloadNotebook = (req: SdImageRequest) => {
    const blob = new Blob([sdImageNotebook(req, inbox?.serverUrl || '')], { type: 'application/x-ipynb+json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `imagem-sd-${req.id}.ipynb`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  return (
    <section aria-label="SD open source nas Imagens" className="sm-sd-v391 rounded-3xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
      <div className="min-h-[48px] flex items-center justify-between gap-2">
        <span className="text-base font-black text-zinc-50">🎨 Criar imagem</span>
        <span className="text-[11px] font-bold text-emerald-300 text-right">⚡ Direto · SDXL aberto · sem token</span>
      </div>
        <div className="mt-3 space-y-3">
          {lastResult && <figure className="rounded-2xl overflow-hidden border border-emerald-400/40 bg-black/50">
            <img src={lastResult.imageUrl} alt={lastResult.prompt} className="w-full max-h-[52dvh] object-contain" />
            <figcaption className="px-3 py-2 text-xs font-bold text-emerald-200">✅ Imagem nova — já está na Galeria, em destaque. Valida Fixe/Não fixe no cartão.</figcaption>
          </figure>}
          {reference && <div className="flex items-center gap-2 rounded-xl bg-black/40 border border-white/12 p-2">
            <img src={reference.dataUrl} alt={reference.name} className="w-14 h-14 rounded-lg object-cover shrink-0" />
            <div className="flex-1 min-w-0"><p className="text-xs font-black text-fuchsia-100">Imagem → imagem: recriar igual ou mudar</p>
            <p className="text-[11px] text-zinc-400 truncate">{reference.name} · escreve o que muda (ou «igual») no compositor</p>
            <label className="text-[11px] font-bold text-zinc-300">Força da mudança {clampStrength(strength)} (baixo = mais igual)
              <input type="range" min={0.3} max={0.9} step={0.05} value={strength} onChange={(e) => setStrength(Number(e.target.value))} className="w-full min-h-[44px]" /></label></div>
            <button type="button" onClick={onClearReference} aria-label="Tirar foto de referência" className="min-h-[48px] min-w-[48px] rounded-xl bg-white/8 text-zinc-200 font-black shrink-0">✕</button>
          </div>}
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Modelo de imagem">{SD_MODELS.map((m)=>(<button key={m.id} type="button" aria-pressed={model===m.id} onClick={()=>{setModel(m.id);setCfg(m.cfg);}} className={`min-h-[52px] rounded-2xl px-2 text-xs font-black ${model===m.id?'bg-emerald-400 text-zinc-950':'bg-white/6 border border-white/10 text-zinc-200'}`}>{m.label}</button>))}</div>
          <p className="text-xs leading-relaxed text-zinc-400">Português no compositor + <b className="text-zinc-200">Enter gera já</b> (segundos, modelo aberto SDXL/AI Horde, sem Kaggle nem token). Cai direto na Galeria.</p>
          <button type="button" disabled={!prompt.trim() || improving} onClick={async () => { setImproving(true); try { const ai = onImprove ? await onImprove(prompt.trim()).catch(() => null) : null; const out = parseSdImproved(ai?.text || '', prompt.trim()); onPromptChange?.(out.prompt); setNegative(out.negative); setMsg(ai ? `✨ Prompt traduzido/melhorado para EN por ${ai.label} + negativo automático criado. Podes editar os dois.` : '✨ Negativo automático criado; sem modelo disponível o prompt ficou como escreveste (edita à mão se quiseres EN).'); } finally { setImproving(false); } }} className="w-full min-h-[52px] rounded-xl bg-white/10 border border-white/12 text-zinc-100 text-zinc-950 text-sm font-black disabled:opacity-40">{improving ? 'A traduzir/melhorar…' : '✨ Escrevi em português — traduzir/melhorar + negativo automático'}</button>
          <label className="block text-[11px] font-bold text-zinc-300">Negativo automático — editável (evitar)
            <input value={negative} onChange={(e) => setNegative(e.target.value)} className="mt-1 w-full min-h-[48px] px-3 rounded-xl bg-black/50 border border-white/10 text-sm text-zinc-100" /></label>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Formato">
            {SD_FORMATS.map((f) => (
              <button key={f.id} type="button" aria-pressed={format === f.id} onClick={() => setFormat(f.id)}
                className={`min-h-[48px] rounded-xl text-[11px] font-black px-1 ${format === f.id ? 'bg-emerald-400 text-zinc-950' : 'bg-white/6 text-zinc-200 border border-white/10'}`}>{f.label}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] font-bold text-zinc-300">CFG {clampCfg(cfg)} (fidelidade ao prompt)
              <input type="range" min={1} max={15} step={0.5} value={cfg} onChange={(e) => setCfg(Number(e.target.value))} className="w-full min-h-[48px]" /></label>
            <label className="text-[11px] font-bold text-zinc-300">Seed (-1 = aleatória)
              <input type="number" value={seed} onChange={(e) => setSeed(normalizeSeed(Number(e.target.value)))} className="mt-1 w-full min-h-[48px] px-3 rounded-xl bg-black/50 border border-white/10 text-sm text-zinc-100" /></label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button type="button" disabled={!prompt.trim() || directBusy} onClick={() => void generateDirect()} className="min-h-[52px] rounded-xl bg-emerald-400 text-zinc-950 text-sm font-black disabled:opacity-40">{directBusy ? 'A gerar…' : '▶ Gerar imagem já (direto)'}</button>
            <button type="button" disabled={!ready || busy} onClick={() => void checkInbox(true)} className="min-h-[52px] rounded-xl bg-emerald-500 text-zinc-950 text-sm font-black disabled:opacity-40">{busy ? 'A procurar…' : 'Procurar imagens novas'}</button>
          </div>
          {!ready && <p className="text-[11px] text-amber-200">Recetor por configurar (Definições → Recetor): sem ele, importa imagem.png à mão na Galeria.</p>}
          {msg && <p role="status" className="text-xs text-emerald-200">{msg}</p>}
          {pending.length > 1 && <button type="button" onClick={downloadBatch} className="w-full min-h-[52px] rounded-xl bg-emerald-500 text-zinc-950 text-sm font-black">▶ Gerar todas ({pending.length}) numa sessão — token uma vez</button>}
          {!!requests.length && <ul className="space-y-1">{requests.slice(0, 5).map((r) => (
            <li key={r.id} className="rounded-lg bg-black/35 border border-white/8 px-2.5 py-2 text-[11px] text-zinc-300">
              {r.status === 'pronto' ? '✅ Na Galeria' : r.status === 'enviado' ? '🎬 Notebook descarregado — gera no Kaggle/Colab' : '⏳ Na fila'}{r.reference ? ' · imagem→imagem' : ''} · {sdFormat(r.format).label} · CFG {r.cfg} · seed {r.seed}<br /><span className="text-zinc-100">{r.prompt}</span>
              {r.status !== 'pronto' && <button type="button" onClick={() => downloadNotebook(r)} className="mt-1.5 w-full min-h-[48px] rounded-lg bg-emerald-400 text-zinc-950 text-xs font-black">▶ Notebook pronto — gerar no Kaggle/Colab</button>}
            </li>))}</ul>}
          <details className="rounded-xl bg-black/30 border border-white/8 px-2.5 py-1.5">
            <summary className="min-h-[44px] flex items-center cursor-pointer text-[11px] font-bold text-zinc-300">Auxiliares open source e licenças</summary>
            <ul className="pb-2 space-y-1">{SD_AUXILIARIES.map((a) => <li key={a.name} className="text-[11px] text-zinc-400"><b className="text-zinc-200">{a.name}</b> — {a.role} · <span className="text-emerald-300">{a.licence}</span></li>)}</ul>
          </details>
        </div>
    </section>
  );
}
