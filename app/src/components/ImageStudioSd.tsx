import React, { useEffect, useRef, useState } from 'react';
import type { AppSettings, GalleryItem } from '../types/spaceMemory';
import { generateRealImageFree } from '../services/aiRouter'; // v392 rota direta aberta sem Kaggle/token
import { SD_FORMATS, SD_MODELS, sdModel, SD_AUXILIARIES, autoNegativeFor, parseSdImproved, SD_MODEL, SD_NEGATIVE_DEFAULT, clampCfg, clampStrength, validateDirectPrompt, createSdRequest, loadSdRequests, normalizeSeed, saveSdRequests, sdFormat, sdImageNotebook, sdBatchNotebook, type SdFormatId, type SdImageRequest } from '../services/imageStudioSd'; // estudio-imagem-sd-v385
import { LOCAL_LIGHT_MODEL, generateLocalLightImage, loadLightLessons, saveLightLesson, lightLessonsJsonl, ownImageDatasetJsonl, learnedPromptRules, probeLocalLight, confirmLocalLightDownload, isLocalLightDownloadCancelled } from '../services/localLightImage'; // imagem-leve-telemovel-v398
import { blobToDataUrl, videoInboxConfigured, type VideoInboxConfig } from '../services/videoInbox';
import { generateZImageTurbo, Z_IMAGE_TURBO_V403 } from '../services/zImageTurbo'; // z-image-turbo-hf-space-v403

interface InboxImage { id: string; request_id?: string; title?: string; prompt?: string; format?: string; seed?: string; size?: number; created_at?: number }

/** v385 SD integrado nas Imagens/Galeria existentes (sem área nova): ideia adaptada (prompt EN, negativo,
 *  formatos, CFG, seed, SD1.5 20 passos Euler a) sem copiar o site.
 *  v395: timestep Float32 + fallback direto; v394 sem Kaggle na imagem — só local leve ou serviço direto fácil. Base baixa, sobe com certo/errado. */
export function ImageStudioSd({ settings, inbox, projectId, onImport, prompt, onPromptChange, onImprove, reference, onClearReference, submitSignal = 0, onCreated, onSendToChat }: {
  settings: AppSettings; inbox?: VideoInboxConfig; projectId: string; prompt: string;
  reference?: { name: string; dataUrl: string } | null; onClearReference?: () => void;
  onPromptChange?: (p: string) => void;
  onImprove?: (pt: string) => Promise<{ text: string; label: string } | null>;
  onImport?: (items: GalleryItem[]) => void;
  /** v388: Enter/seta do compositor único cria o pedido SD. */
  submitSignal?: number; onCreated?: () => void;
  onSendToChat?: (item: GalleryItem) => void; // v393 enviar imagem para o chat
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
  const lastPromptRef = useRef('');
  useEffect(() => { // v393: imagem antiga nunca fica sob prompt novo
    if (lastResult && prompt.trim() && prompt.trim() !== lastPromptRef.current) setLastResult(null);
  }, [prompt]); // eslint-disable-line
  const busyRef = useRef(false);
  const ready = !!inbox && videoInboxConfigured(inbox);
  const persist = (r: SdImageRequest[]) => { setRequests(r); saveSdRequests(r); };


  const [directBusy, setDirectBusy] = useState(false);
  const [route, setRoute] = useState<'leve'|'direto'|'zimage'>('leve'); // v395 leve telemóvel defeito, sem limite API
  const [lessons, setLessons] = useState(loadLightLessons());
  const [verdict, setVerdict] = useState('');
  const queueRef = useRef<Array<{prompt:string;route:'leve'|'direto'|'zimage';seed:number}>>([]); const [queueCount, setQueueCount] = useState(0); const [failedPrompt,setFailedPrompt]=useState(''); const cancelRef=useRef(false); // v398 fila sem loop, rota capturada no Enter
  const processQueue = async () => {
    if (directBusyRef.current) return;
    const job = queueRef.current.shift(); setQueueCount(queueRef.current.length);
    if (!job) return; const asked=job.prompt; const jobRoute=job.route; cancelRef.current=false;
    directBusyRef.current = true; setDirectBusy(true); setLastResult(null);
    setMsg(`🎨 A gerar já (${queueRef.current.length} em espera) — rota ${jobRoute==='leve'?'📱 Leve no telemóvel':jobRoute==='zimage'?'✨ Z-Image qualidade (quota curta)':'⚡ Direto reserva'}, sem Kaggle nem token…`);
    try {
      const ai = onImprove ? await onImprove(asked).catch(() => null) : null;
      const out = parseSdImproved(ai?.text || '', asked);
      const checked = validateDirectPrompt(asked, out.prompt); // v393 sujeito validado
      const rules = learnedPromptRules(); const finalPrompt = checked.prompt + rules.suffix; // sistema próprio aprende certo/errado
      lastPromptRef.current = asked;
      setMsg(`🎨 A gerar: “${finalPrompt.slice(0, 110)}”${checked.corrected ? ' (sujeito corrigido na tradução)' : ''}`);
      let res: any; let usedRoute: 'leve'|'direto'|'zimage' = jobRoute;
      if (jobRoute === 'leve') {
        try {
          const caps = await probeLocalLight();
          await confirmLocalLightDownload(caps); // v401 cartão inline Aceitar/Cancelar, sem window.confirm
          const local = await generateLocalLightImage(finalPrompt, job.seed, (st) => setMsg(st));
          res = { imageUrl: local.dataUrl, provider: `Leve no telemóvel · ${LOCAL_LIGHT_MODEL.name} · ${local.seconds}s · seed ${local.seed}`, width: 512, height: 512, promptUsed: finalPrompt };
        } catch (localError) {
          if (isLocalLightDownloadCancelled(localError)) throw localError;
          if (cancelRef.current) throw new Error('Cancelado por ti');
          // v399 Leve local NUNCA cai para OVH/Horde: rota escolhida é
          // respeitada; erro honesto e a pessoa decide tocar Direto.
          throw new Error(`Modelo leve local falhou (${localError instanceof Error ? localError.message : 'erro local'}). Não fui para OVH/Horde — repete Leve ou escolhe ⚡ Direto reserva.`);
        }
      } else if (jobRoute === 'zimage') {
        // v403 explícito: Space público de outra pessoa, ZeroGPU sem
        // login, quota ~2min/dia — qualidade, poucas/dia, sem fingir.
        res = await generateZImageTurbo(finalPrompt, (st) => setMsg(st));
      } else {
        res = await generateRealImageFree(finalPrompt, settings, (st) => setMsg(st), undefined, undefined, { skipEnhance: true });
      }
      if (cancelRef.current) throw new Error('Cancelado por ti');
      const item: GalleryItem = { id: `img_direta_${Date.now()}_${Math.random().toString(36).slice(2,8)}`, projectId, prompt: res.promptUsed || finalPrompt, name: asked.slice(0, 60),
        mode: 'real', provider: res.provider, imageUrl: res.imageUrl, createdAt: Date.now(), width: res.width, height: res.height,
        sourceKind: 'generated', tags: usedRoute === 'leve' ? ['leve-v398','nanodiffuser','telemovel'] : usedRoute === 'zimage' ? ['zimage-v403','hf-space','apache-2.0'] : ['direta-v398-fallback','sdxl-aberto'], description: `Gerada direto: ${res.provider} · prompt: ${res.promptUsed || finalPrompt}`,
        license: usedRoute === 'leve' ? LOCAL_LIGHT_MODEL.licence : usedRoute === 'zimage' ? 'Z-Image Turbo Apache 2.0 (via HF Space público)' : 'SDXL CreativeML OpenRAIL++-M (modelo aberto)', learningStatus: 'pending' };
      setFailedPrompt(''); setLastResult(item); onImport?.([item]);
      setMsg(queueRef.current.length ? `✅ Imagem na Galeria. A gerar a próxima da fila (${queueRef.current.length})…` : '✅ Imagem nova gerada e guardada na Galeria. Podes pedir outra já.');
    } catch (e) { const dlCancel=isLocalLightDownloadCancelled(e); const cancelled=cancelRef.current||dlCancel; setFailedPrompt(asked); setMsg(dlCancel?'⏹️ Download cancelado por ti — não descarreguei agora e o prompt ficou guardado. Toca Repetir quando quiseres (Wi-Fi recomendado) ou escolhe ⚡ Direto reserva.':cancelled?'⏹️ Cancelado — prompt guardado para repetires quando quiseres.':`❌ Não gerou: ${e instanceof Error ? e.message : 'erro'} — toca Repetir prompt ou escreve outro.`); }
    finally { directBusyRef.current = false; setDirectBusy(false); if (queueRef.current.length) void processQueue(); }
  };
  const directBusyRef = useRef(false);
  const generateDirect = (retryPrompt?: string) => {
    const asked = (retryPrompt ?? prompt).trim();
    if (!asked) return;
    // v398 sem loop/duplicados: mesmo prompt+rota já em espera não entra outra vez.
    if (queueRef.current.some((j)=>j.prompt===asked&&j.route===route)) { setMsg('⏳ Esse prompt já está na fila — não dupliquei.'); return; }
    if (reference) setMsg('Foto de referência guardada p/ aprender; modelo leve gera do texto (img2img local ainda não).');
    queueRef.current.push({prompt:asked,route,seed}); setQueueCount(queueRef.current.length); setFailedPrompt('');
    onCreated?.(); // limpa compositor já: podes escrever a próxima imagem
    setMsg(queueRef.current.length > 1 || directBusyRef.current ? `⏳ Na fila (${queueRef.current.length}) — gera uma a uma, sem bloquear. Escreve já a próxima.` : '🎨 Pedido aceite — a gerar…');
    void processQueue();
  };
  const create = () => { setMsg('Imagem sem Kaggle: usa Leve telemóvel ou Direto reserva.'); };

  const submitRef = useRef(0);
  useEffect(() => { if (submitSignal && submitSignal !== submitRef.current) { submitRef.current = submitSignal; generateDirect(); } }, [submitSignal]); // v388 Enter cria pedido SD

  return (
    <section aria-label="SD open source nas Imagens" className="sm-sd-v391 rounded-3xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
      <div className="min-h-[48px] flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-base font-black text-zinc-50 whitespace-nowrap">🎨 Criar imagem</span>
        <span className="text-[11px] font-bold text-emerald-300">📱 Leve no telemóvel · sem limite API</span>
      </div>
        <div className="mt-3 space-y-3">
          {lastResult && <figure className="rounded-2xl overflow-hidden border border-emerald-400/40 bg-black/50">
            <img src={lastResult.imageUrl} alt={lastResult.prompt} className="w-full aspect-square object-cover" />
            <figcaption className="px-3 py-2 text-xs text-emerald-200"><b>✅ Imagem nova</b> — já está na Galeria, em destaque.<br /><span className="text-zinc-300">Prompt usado: “{lastResult.prompt.slice(0, 140)}”</span></figcaption>
            {onSendToChat && <button type="button" onClick={() => onSendToChat(lastResult)} className="w-full min-h-[52px] bg-emerald-400 text-zinc-950 text-sm font-black">💬 Enviar para o chat</button>}
            <div className="grid grid-cols-2 gap-2 p-2">
              <button type="button" onClick={()=>{setLessons(saveLightLesson({prompt:lastResult.prompt,seed,verdict:'fixe'}));setVerdict('✅ Fixe guardado — exemplo bom p/ aprender/destilar.');}} className="min-h-[52px] rounded-xl bg-emerald-500 text-zinc-950 text-sm font-black">👍 Fixe</button>
              <button type="button" onClick={()=>{setLessons(saveLightLesson({prompt:lastResult.prompt,seed,verdict:'nao-fixe'}));setVerdict('📝 Não fixe guardado — correção p/ aprender.');}} className="min-h-[52px] rounded-xl bg-red-500 text-white text-sm font-black">👎 Não fixe</button>
            </div>{verdict && <p className="px-3 pb-2 text-xs text-emerald-200">{verdict}</p>}
          </figure>}
          {directBusy && !lastResult && <div className="rounded-2xl border border-white/10 bg-black/40 aspect-square flex items-center justify-center text-sm font-bold text-zinc-300 animate-pulse">🎨 A gerar imagem nova…<span className="block px-4 text-xs font-semibold text-zinc-400">Skeleton enquanto o modelo trabalha; podes escrever o próximo prompt.</span></div>}
          {reference && <div className="flex items-center gap-2 rounded-xl bg-black/40 border border-white/12 p-2">
            <img src={reference.dataUrl} alt={reference.name} className="w-14 h-14 rounded-lg object-cover shrink-0" />
            <div className="flex-1 min-w-0"><p className="text-xs font-black text-fuchsia-100">Imagem → imagem: recriar igual ou mudar</p>
            <p className="text-[11px] text-zinc-400 truncate">{reference.name} · escreve o que muda (ou «igual») no compositor</p>
            <label className="text-[11px] font-bold text-zinc-300">Força da mudança {clampStrength(strength)} (baixo = mais igual)
              <input type="range" min={0.3} max={0.9} step={0.05} value={strength} onChange={(e) => setStrength(Number(e.target.value))} className="w-full min-h-[44px]" /></label></div>
            <button type="button" onClick={onClearReference} aria-label="Tirar foto de referência" className="min-h-[48px] min-w-[48px] rounded-xl bg-white/8 text-zinc-200 font-black shrink-0">✕</button>
          </div>}
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Modelo de imagem">{SD_MODELS.map((m)=>(<button key={m.id} type="button" aria-pressed={model===m.id} onClick={()=>{setModel(m.id);setCfg(m.cfg);}} className={`min-h-[52px] rounded-2xl px-2 text-xs font-black ${model===m.id?'bg-emerald-400 text-zinc-950':'bg-white/6 border border-white/10 text-zinc-200'}`}>{m.label}</button>))}</div>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Rota imagem">
            <button type="button" aria-pressed={route==='leve'} onClick={()=>setRoute('leve')} className={`min-h-[52px] rounded-2xl px-2 text-xs font-black ${route==='leve'?'bg-emerald-400 text-zinc-950':'bg-white/6 border border-white/10 text-zinc-200'}`}>📱 Leve telemóvel<br/><span className="font-bold">~382MiB 1x · sem limite</span></button>
            <button type="button" aria-pressed={route==='direto'} onClick={()=>setRoute('direto')} className={`min-h-[52px] rounded-2xl px-2 text-xs font-black ${route==='direto'?'bg-emerald-400 text-zinc-950':'bg-white/6 border border-white/10 text-zinc-200'}`}>⚡ Direto reserva<br/><span className="font-bold">SDXL · limite/minuto</span></button>
            <button type="button" aria-pressed={route==='zimage'} onClick={()=>setRoute('zimage')} className={`min-h-[52px] rounded-2xl px-2 text-xs font-black ${route==='zimage'?'bg-emerald-400 text-zinc-950':'bg-white/6 border border-white/10 text-zinc-200'}`}>✨ Z-Image qualidade<br/><span className="font-bold">sem login · poucas/dia</span></button>
          </div>
          <p className="text-xs leading-relaxed text-zinc-400">Português + <b className="text-zinc-200">Enter gera</b>. Leve = NanoDiffuser 512px 1 passo no processador (base baixa p/ subir: qualidade modesta assumida, reutilizável, ensina certo/errado Fixe/Não fixe: {lessons.filter(l=>l.verdict==='fixe').length} Fixe / {lessons.filter(l=>l.verdict==='nao-fixe').length} Não fixe). Cai na Galeria. Z-Image = Space público HF (Apache 2.0) sem login, mas {Z_IMAGE_TURBO_V403.quotaNote}.</p>
          <button type="button" disabled={!prompt.trim() || improving} onClick={async () => { setImproving(true); try { const ai = onImprove ? await onImprove(prompt.trim()).catch(() => null) : null; const out = parseSdImproved(ai?.text || '', prompt.trim()); onPromptChange?.(out.prompt); setNegative(out.negative); setMsg(ai ? `✨ Prompt traduzido/melhorado para EN por ${ai.label} + negativo automático criado. Podes editar os dois.` : '✨ Negativo automático criado; sem modelo disponível o prompt ficou como escreveste (edita à mão se quiseres EN).'); } finally { setImproving(false); } }} className="w-full min-h-[52px] rounded-xl bg-white/10 border border-white/12 text-zinc-100 text-sm font-black disabled:opacity-40">{improving ? 'A traduzir/melhorar…' : '✨ Escrevi em português — traduzir/melhorar + negativo automático'}</button>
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
            <button type="button" disabled={!prompt.trim()} onClick={()=>generateDirect()} className="min-h-[52px] rounded-xl bg-emerald-400 text-zinc-950 text-sm font-black disabled:opacity-40">{directBusy ? `▶ Pedir outra (fila ${queueCount})` : route==='leve' ? '▶ Gerar imagem já (Leve)' : route==='zimage' ? '▶ Gerar imagem já (Z-Image)' : '▶ Gerar imagem já (Direto)'}</button>
            <button type="button" onClick={() => { const b=new Blob([ownImageDatasetJsonl()],{type:'application/jsonl'}); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download='imagem-leve-licoes.jsonl'; a.click(); }} className="min-h-[52px] rounded-xl bg-white/10 border border-white/12 text-zinc-100 text-sm font-black">⬇ Dataset próprio certo/errado ({lessons.length})</button>
          </div>
          {msg && <p role="status" className="text-xs text-emerald-200">{msg}</p>}
          {(directBusy || queueCount>0 || failedPrompt) && <div className="grid grid-cols-2 gap-2">
            {failedPrompt && <button type="button" onClick={()=>generateDirect(failedPrompt)} className="min-h-[52px] rounded-xl bg-emerald-400 text-zinc-950 text-sm font-black">↻ Repetir prompt</button>}
            {(directBusy || queueCount>0) && <button type="button" onClick={()=>{cancelRef.current=true;queueRef.current=[];setQueueCount(0);setMsg('⏹️ A cancelar — a fila foi limpa; o resultado atual é descartado.');}} className="min-h-[52px] rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-sm font-black">⏹️ Cancelar fila</button>}
          </div>}
          <details className="rounded-xl bg-black/30 border border-white/8 px-2.5 py-1.5">
            <summary className="min-h-[44px] flex items-center cursor-pointer text-[11px] font-bold text-zinc-300">Auxiliares open source e licenças</summary>
            <ul className="pb-2 space-y-1">{SD_AUXILIARIES.map((a) => <li key={a.name} className="text-[11px] text-zinc-400"><b className="text-zinc-200">{a.name}</b> — {a.role} · <span className="text-emerald-300">{a.licence}</span></li>)}</ul>
          </details>
        </div>
    </section>
  );
}
