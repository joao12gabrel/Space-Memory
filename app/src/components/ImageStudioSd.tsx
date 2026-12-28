import React, { useEffect, useRef, useState } from 'react';
import type { AppSettings, GalleryItem } from '../types/spaceMemory';
import { generateRealImageFree } from '../services/aiRouter'; // v392 rota direta aberta sem Kaggle/token
import { SD_FORMATS, SD_MODELS, sdModel, SD_AUXILIARIES, autoNegativeFor, parseSdImproved, SD_MODEL, SD_NEGATIVE_DEFAULT, clampCfg, clampStrength, validateDirectPrompt, createSdRequest, loadSdRequests, normalizeSeed, saveSdRequests, sdFormat, sdImageNotebook, sdBatchNotebook, type SdFormatId, type SdImageRequest } from '../services/imageStudioSd'; // estudio-imagem-sd-v385
import { loadLightLessons, saveLightLesson, ownImageDatasetJsonl, learnedPromptRules } from '../services/localLightImage'; // v404 só lições/regras; sem Leve
import { blobToDataUrl, videoInboxConfigured, type VideoInboxConfig } from '../services/videoInbox';
import { generateCloudflareImage, CLOUDFLARE_IMAGE_V406, getFluxQuota, fetchBridgeQuota, FLUX_QUOTA_EVENT, type FluxQuota } from '../services/cloudflareImage'; // contador-flux-restantes-v425 // ponte-cloudflare-v406
import { loadComparisons, saveComparison, updateComparison, comparisonDatasetJsonl, type ImageComparison, type CompareWinner } from '../services/imageCompare'; // comparacao-flux-kaggle-v407
import { getChatImageEngine, setChatImageEngine, type ChatImageEngine } from '../services/chatImageEngine'; // tres-modos-imagem-v417
import { enqueueImageRequest, queueHonestNote } from '../services/imageQueue'; // fila-kaggle-v417 fila-honesta-config-v420 sdxl-aluno-flux-v426
import { inboxMetaToGalleryItem, type InboxImageMeta } from '../services/imageInbox';
import { composeTextDesign, type TextDesignStyle } from '../services/textDesign'; // texto-design-v441 campo dedicado Imagens
import { imageGenerationOn, IMAGE_GENERATION_OFF_NOTE } from '../services/imageReferenceMode'; // interruptor-imagem-v444
import { expandCharacterMentions, applyCharacterFragment, loadCharacterPhotos, referenceImageUrl } from '../services/charactersV475'; // personagens-opsis-leve-v475 + biblioteca-personagens-fotos-v475

interface InboxImage { id: string; request_id?: string; title?: string; prompt?: string; model?: string; format?: string; seed?: string; size?: number; created_at?: number }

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
  const [route] = useState<'cloudflare'>('cloudflare'); // ponte-cloudflare-v406 só Cloudflare
  const [lessons, setLessons] = useState(loadLightLessons());
  const [verdict, setVerdict] = useState('');
  const [mode, setMode] = useState<ChatImageEngine>(() => getChatImageEngine());
  const [fluxQuota, setFluxQuota] = useState<FluxQuota>(() => getFluxQuota()); // contador-flux-restantes-v425
  useEffect(() => { const h = () => setFluxQuota(getFluxQuota()); h(); window.addEventListener(FLUX_QUOTA_EVENT, h); window.addEventListener('storage', h); window.addEventListener('focus', h); document.addEventListener('visibilitychange', h); void fetchBridgeQuota(settings.cloudflareWorkerUrl).then((q) => { if (q) setFluxQuota(q); }); const t = setInterval(h, 60000); return () => { window.removeEventListener(FLUX_QUOTA_EVENT, h); window.removeEventListener('storage', h); window.removeEventListener('focus', h); document.removeEventListener('visibilitychange', h); clearInterval(t); }; }, []); // contador-flux-real-v472 atualiza ao carregar/gerar/outro separador // tres-modos-imagem-v417 FLUX só / a nossa só / Ambas
  const [textTitle, setTextTitle] = useState(''); const [textStyle, setTextStyle] = useState<TextDesignStyle>('editorial'); // texto-design-v441
  const [comparisons, setComparisons] = useState<ImageComparison[]>(() => loadComparisons());
  const [kaggleItem, setKaggleItem] = useState<GalleryItem | null>(null);
  const [compareNote, setCompareNote] = useState('');
  const activeCmp = comparisons[0] || null;
  const activeCmpRef = useRef<ImageComparison | null>(null); activeCmpRef.current = activeCmp;
  const queueRef = useRef<Array<{prompt:string;route:'cloudflare';seed:number;mode:ChatImageEngine;textTitle?:string;textStyle?:TextDesignStyle}>>([]); const [queueCount, setQueueCount] = useState(0); const [failedPrompt,setFailedPrompt]=useState(''); const cancelRef=useRef(false); // v398 fila sem loop, rota capturada no Enter
  const processQueue = async () => {
    if (directBusyRef.current) return;
    const job = queueRef.current.shift(); setQueueCount(queueRef.current.length);
    if (!job) return;
    if (!imageGenerationOn(settings)) { setMsg(IMAGE_GENERATION_OFF_NOTE); return; } // interruptor-imagem-v444: fila antiga não gera com o interruptor desligado
    const asked=job.prompt; const jobRoute=job.route; cancelRef.current=false;
    directBusyRef.current = true; setDirectBusy(true); setLastResult(null);
    setMsg('🎨 A gerar já — ponte ☁️ Cloudflare Workers AI…');
    try {
      await loadCharacterPhotos(); // biblioteca-personagens-fotos-v475
      const charExp = expandCharacterMentions(asked); // personagens-opsis-leve-v475
      const charPrimary = charExp.mentions.map((m) => m.references[0]).find(Boolean);
      const charRefUrl = charPrimary ? referenceImageUrl(charPrimary, []) : undefined;
      const sceneAsked = charExp.mentions.length ? charExp.sceneText : asked;
      const ai = onImprove ? await onImprove(sceneAsked).catch(() => null) : null;
      const out = parseSdImproved(ai?.text || '', sceneAsked);
      const checkedBase = validateDirectPrompt(sceneAsked, out.prompt); // v393 sujeito validado
      const checked = { ...checkedBase, prompt: applyCharacterFragment(checkedBase.prompt, charExp) };
      const rules = learnedPromptRules(); const finalPrompt = checked.prompt + rules.suffix + (job.textTitle ? ', clean composition with calm empty space in the lower third for typography, absolutely no text, no letters, no words, no watermark, no logo' : ''); // texto-design-v441 // sistema próprio aprende certo/errado
      lastPromptRef.current = asked;
      // fila-kaggle-v417: a nossa/Ambas enfileira DE VERDADE no Render
      let queueNote = '';
      if (job.mode === 'kaggle' || job.mode === 'ambas') {
        const req = createSdRequest({ prompt: finalPrompt, negative, format, cfg, seed, model: 'sd15', reference: charRefUrl?.startsWith('data:') ? { name: `Personagem @${charExp.mentions[0].character.handle}`, dataUrl: charRefUrl } : undefined }); // registo local; fila vai SDXL v426 + biblioteca-personagens-fotos-v475 foto principal anexada no pedido local (fila Render sem campo de referencia)
        persist([req, ...loadSdRequests()].slice(0, 40)); setKaggleItem(null);
        let queuedId = ''; let queueError = '';
        try {
          const queued = await enqueueImageRequest(inbox,
            { prompt: finalPrompt, negative, format, cfg, seed, model: 'sdxl', title: asked });
          queuedId = queued?.id || '';
        } catch (e) { queueError = e instanceof Error ? e.message : 'erro'; }
        const cmp: ImageComparison = { id: `cmp_${Date.now()}`, promptPt: asked, promptEn: finalPrompt, seed, kaggleRequestId: queuedId || req.id, createdAt: Date.now() };
        setComparisons(saveComparison(cmp));
        queueNote = queueHonestNote(queuedId ? 'queued' : queueError ? 'error' : 'not-configured', queueError).replace(/\*\*/g, '');
        if (job.mode === 'kaggle') {
          setMsg(`✅ Só a nossa, sem gastar quota FLUX. ${queueNote}`);
          return;
        }
      }
      setMsg(`🎨 A gerar: “${finalPrompt.slice(0, 110)}”${checked.corrected ? ' (sujeito corrigido na tradução)' : ''}${charExp.notes.length ? ` ${charExp.notes.join(' ')}` : ''}`); // personagens-opsis-leve-v475 prompt final visível/copiável na Galeria
      const res: any = await generateCloudflareImage(finalPrompt, settings.cloudflareWorkerUrl, (st) => setMsg(st)); const usedRoute='cloudflare' as const;
      if (cancelRef.current) throw new Error('Cancelado por ti');
      const item: GalleryItem = { id: `img_direta_${Date.now()}_${Math.random().toString(36).slice(2,8)}`, projectId, prompt: res.promptUsed || finalPrompt, name: asked.slice(0, 60),
        mode: 'real', provider: job.textTitle ? `${res.provider} + design de texto` : res.provider, imageUrl: job.textTitle ? await composeTextDesign(res.imageUrl, { title: job.textTitle, style: job.textStyle || 'editorial', cleanPromptSuffix: '' }).catch(() => res.imageUrl) : res.imageUrl, createdAt: Date.now(), width: res.width, height: res.height,
        sourceKind: 'generated', tags: job.textTitle ? ['cloudflare-v406','workers-ai','apache-2.0','texto-design-v441'] : ['cloudflare-v406','workers-ai','apache-2.0'], description: `Gerada direto: ${res.provider} · prompt: ${res.promptUsed || finalPrompt}`,
        license: 'FLUX.1 schnell Apache 2.0 (via Cloudflare Workers AI)', learningStatus: 'pending' };
      setFailedPrompt(''); setLastResult(item); onImport?.([item]);
      if (job.mode === 'ambas' && activeCmpRef.current) {
        setComparisons(updateComparison(activeCmpRef.current.id, { fluxItemId: item.id }));
      }
      setMsg(queueRef.current.length ? `✅ Imagem na Galeria. A gerar a próxima da fila (${queueRef.current.length})…` : `✅ Imagem nova gerada e guardada na Galeria.${queueNote ? ` ${queueNote}` : ''}`);
    } catch (e) { const cancelled=cancelRef.current; setFailedPrompt(asked); setMsg(cancelled?'⏹️ Cancelado — prompt guardado para repetires quando quiseres.':`❌ Não gerou: ${e instanceof Error ? e.message : 'erro'} — toca Repetir prompt ou escreve outro.`); }
    finally { directBusyRef.current = false; setDirectBusy(false); if (queueRef.current.length) void processQueue(); }
  };
  const directBusyRef = useRef(false);
  const generateDirect = (retryPrompt?: string) => {
    const asked = (retryPrompt ?? prompt).trim();
    if (!asked) return;
    if (!imageGenerationOn(settings)) { setMsg(IMAGE_GENERATION_OFF_NOTE); return; } // interruptor-imagem-v444
    // v398 sem loop/duplicados: mesmo prompt+rota já em espera não entra outra vez.
    if (queueRef.current.some((j)=>j.prompt===asked&&j.mode===mode)) { setMsg('⏳ Esse prompt já está na fila — não dupliquei.'); return; }
    if (queueRef.current.length >= 3) { setMsg('⏳ Fila cheia (máx. 3 pedidos) — espera que termine um. Teto duro para não gastar quota sem perceberes.'); return; } // loop-cap-v441 Google: teto duro visível
    if (reference) setMsg('Foto de referência guardada p/ aprender; Cloudflare gera do texto (img2img ainda não).');
    queueRef.current.push({prompt:asked,route,seed,mode,textTitle:textTitle.trim().slice(0,90)||undefined,textStyle}); setQueueCount(queueRef.current.length); setFailedPrompt('');
    onCreated?.(); // limpa compositor já: podes escrever a próxima imagem
    setMsg(queueRef.current.length > 1 || directBusyRef.current ? `⏳ Na fila (${queueRef.current.length}) — gera uma a uma, sem bloquear. Escreve já a próxima.` : '🎨 Pedido aceite — a gerar…');
    void processQueue();
  };
  const downloadKaggleNotebook = () => {
    const req = requests.find((r) => r.id === activeCmp?.kaggleRequestId) || requests[0];
    if (!req) { setMsg('Sem pedido Kaggle ainda — gera uma imagem com a comparação ligada.'); return; }
    const b = new Blob([sdImageNotebook(req, inbox?.serverUrl || '')], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'space-memory-kaggle-sd.ipynb'; a.click();
    setMsg('📓 Notebook Kaggle descarregado: abre no Kaggle, GPU grátis + Internet on, Run All. Token uma vez por sessão (Secrets/getpass), nunca no chat.');
  };
  const fetchKaggleImage = async (silent = false) => {
    if (!inbox || !videoInboxConfigured(inbox)) { if (!silent) setMsg('Recetor Render sem URL/token nas Definições — a imagem Kaggle não consegue voltar sozinha.'); return; }
    try {
      if (!silent) setMsg('📥 A procurar a imagem Kaggle na caixa do recetor…');
      const base = inbox.serverUrl.trim().replace(/\/$/, '');
      const res = await fetch(`${base}/image/inbox`, { headers: { 'X-Space-Token': inbox.token.trim() }, cache: 'no-store' });
      if (!res.ok) throw new Error(`Recetor HTTP ${res.status} (token/servidor a dormir?)`);
      const data = await res.json().catch(() => ({}));
      const images: InboxImage[] = Array.isArray(data.images) ? data.images : [];
      const found = images.find((x) => x.request_id === activeCmp?.kaggleRequestId) || images[0];
      if (!found) { if (!silent) setMsg('Ainda nada na caixa — o Kaggle ainda não enviou. Com a sessão ligada ela chega sozinha.'); return; }
      const blobRes = await fetch(`${base}/image/inbox/${encodeURIComponent(found.id)}`, { headers: { 'X-Space-Token': inbox.token.trim() }, cache: 'no-store' });
      if (!blobRes.ok) throw new Error(`Recetor HTTP ${blobRes.status} ao baixar a imagem`);
      const dataUrl = await blobToDataUrl(await blobRes.blob());
      const item: GalleryItem = inboxMetaToGalleryItem({ ...found, prompt: found.prompt || activeCmp?.promptEn || '', title: found.title || activeCmp?.promptPt || found.prompt || 'Kaggle SDXL' }, dataUrl, projectId);
      setKaggleItem(item); onImport?.([item]);
      if (activeCmp) setComparisons(updateComparison(activeCmp.id, { kaggleItemId: item.id }));
      await fetch(`${base}/image/inbox/delete`, { method: 'POST', headers: { 'X-Space-Token': inbox.token.trim(), 'Content-Type': 'application/json' }, body: JSON.stringify({ id: found.id }) }).catch(() => null);
      setMsg('✅ Imagem Kaggle SDXL chegou e entrou na Galeria. Compara lado a lado e julga: quem ganhou?');
    } catch (e) { if (!silent) setMsg(`❌ Não consegui buscar ao recetor: ${e instanceof Error ? e.message : 'erro'}`); }
  };
  const judge = (winner: CompareWinner) => {
    if (!activeCmp) return;
    setComparisons(updateComparison(activeCmp.id, { winner, note: compareNote.trim(), judgedAt: Date.now() }));
    if (lastResult) setLessons(saveLightLesson({ prompt: activeCmp.promptEn, seed: activeCmp.seed, verdict: winner === 'kaggle' ? 'fixe' : 'nao-fixe', note: `comparacao v407 vencedor=${winner} ${compareNote.trim()}` }));
    setVerdict(`⚖️ Julgamento guardado: ${winner === 'flux' ? 'FLUX ganhou — aluno tem de corrigir para este nível' : winner === 'kaggle' ? 'Kaggle ganhou — exemplo certo do aluno' : winner}. Vira dataset de destilação (ainda não é treino feito).`);
  };
  const create = () => { setMsg('Imagem só ponte Cloudflare.'); };

  const submitRef = useRef(0);
  useEffect(() => { if (submitSignal && submitSignal !== submitRef.current) { submitRef.current = submitSignal; generateDirect(); } }, [submitSignal]); // v388 Enter cria pedido SD
  // fila-kaggle-v417: sem botão manual — procura sozinho enquanto espera
  useEffect(() => {
    if (mode === 'flux' || !activeCmp || kaggleItem) return;
    const t = setInterval(() => { if (!document.hidden) void fetchKaggleImage(true); }, 20000);
    return () => clearInterval(t);
  }, [mode, activeCmp?.id, !!kaggleItem]); // eslint-disable-line

  return (
    <section aria-label="SD open source nas Imagens" className="sm-sd-v391 rounded-3xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
      <div className="min-h-[48px] flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-base font-black text-zinc-50 whitespace-nowrap">🎨 Criar imagem</span>
        <span className="text-[11px] font-bold text-emerald-300" data-flux-quota="contador-flux-restantes-v425">☁️ {fluxQuota.remainingLabel} · a nossa sem quota</span>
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
          {!imageGenerationOn(settings) && <p role="status" className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100" data-geracao-desligada="interruptor-imagem-v444">{IMAGE_GENERATION_OFF_NOTE}</p>}
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Quem faz a imagem" data-modos="tres-modos-imagem-v417">
            {([['flux','🎨 FLUX','só professor · rápido'],['kaggle','🎨 A nossa','SDXL · sem quota FLUX'],['ambas','🎨 Ambas','FLUX vs SDXL']] as Array<[ChatImageEngine,string,string]>).map(([m,label,sub]) => (
              <button key={m} type="button" aria-pressed={mode===m} onClick={() => { setMode(m); setChatImageEngine(m); }}
                className={`min-h-[56px] rounded-2xl px-1 text-xs font-black leading-tight ${mode===m ? 'bg-emerald-400 text-zinc-950' : 'bg-white/6 border border-white/10 text-zinc-200'}`}>{label}<br/><span className="text-[10px] font-bold opacity-80">{sub}</span></button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Formato da imagem" data-formato="formato-junto-prompt-v473">
            {SD_FORMATS.map((f) => (
              <button key={f.id} type="button" aria-pressed={format === f.id} onClick={() => setFormat(f.id)}
                className={`min-h-[48px] rounded-xl text-[11px] font-black px-1 ${format === f.id ? 'bg-sky-400 text-zinc-950' : 'bg-white/6 text-zinc-200 border border-white/10'}`}>{f.label}</button>
            ))}
          </div>
          <details className="rounded-2xl border border-sky-400/30 bg-sky-500/10 px-3 py-1.5" data-flux-quota-card="contador-flux-restantes-v425 galeria-imagens-primeiro-v473">
            <summary className="min-h-[48px] flex items-center justify-between gap-2 cursor-pointer text-xs font-black text-sky-100"><span>☁️ FLUX restantes hoje</span><span>{fluxQuota.remainingImages}/{fluxQuota.totalImages} · detalhes</span></summary>
            <div className="space-y-1.5 pb-2">
            <div className="flex items-center justify-between gap-2 text-xs font-black text-sky-100"><span>☁️ FLUX restantes hoje</span><span>{fluxQuota.remainingImages}/{fluxQuota.totalImages}</span></div>
            <div className="h-2.5 rounded-full bg-black/50 overflow-hidden" role="progressbar" aria-valuenow={fluxQuota.remainingImages} aria-valuemin={0} aria-valuemax={fluxQuota.totalImages} aria-label="Imagens FLUX restantes hoje"><div className="h-full bg-sky-400 rounded-full" style={{width: `${Math.round(fluxQuota.remainingImages/fluxQuota.totalImages*100)}%`}} /></div>
            <p className="text-[11px] leading-relaxed text-zinc-300">Usadas nesta app hoje: <b>{fluxQuota.usedImages}</b> ({fluxQuota.usedNeurons.toLocaleString('pt-PT')} Neurons) · restam ≈{fluxQuota.remainingNeurons.toLocaleString('pt-PT')} Neurons. Grátis: 10.000 Neurons/dia, repõe 00:00 UTC. Se pagares (Workers Paid, US$5/mês): {fluxQuota.costLabel}. Fonte: {fluxQuota.sourceLabel}. Sem dado da ponte é estimativa local e uso fora desta app não entra — a conta Cloudflare manda.</p>
            </div>
          </details>
          {mode !== 'flux' && activeCmp && <div className="rounded-2xl border border-violet-400/40 bg-black/40 p-2 space-y-2" data-compare="comparacao-flux-kaggle-v407">
            <p className="text-xs font-black text-violet-200">⚖️ Comparação: “{activeCmp.promptPt.slice(0, 80)}”</p>
            <div className="grid grid-cols-2 gap-2">
              <figure>{lastResult ? <img src={lastResult.imageUrl} alt="FLUX" className="w-full aspect-square object-cover rounded-xl" /> : <div className="aspect-square rounded-xl bg-white/6 flex items-center justify-center text-[11px] text-zinc-400 p-2 text-center">FLUX sem imagem neste pedido</div>}<figcaption className="text-[11px] font-bold text-emerald-300 pt-1">☁️ FLUX · professor</figcaption></figure>
              <figure>{kaggleItem ? <img src={kaggleItem.imageUrl} alt={kaggleItem.prompt || "Kaggle SDXL"} className="w-full aspect-square object-cover rounded-xl" /> : <div className="aspect-square rounded-xl bg-white/6 flex items-center justify-center text-[11px] text-zinc-400 p-2 text-center">⏳ A nossa por gerar — está na fila; com a sessão Kaggle ligada chega sozinha</div>}<figcaption className="text-[11px] font-bold text-violet-300 pt-1">🎓 A nossa · SDXL Kaggle</figcaption></figure>
            </div>
            <p className="text-[11px] text-zinc-400">Sem botões manuais: com a sessão Kaggle ligada, a imagem do aluno chega sozinha à Galeria.</p>
            <input value={compareNote} onChange={(e) => setCompareNote(e.target.value)} placeholder="O que está certo/errado? Ex.: aluno fez 6 dedos, professor acertou no gato" className="w-full min-h-[48px] px-3 rounded-xl bg-black/50 border border-white/10 text-sm text-zinc-100" />
            <div className="grid grid-cols-4 gap-1.5">
              <button type="button" onClick={() => judge('flux')} className="min-h-[52px] rounded-xl bg-emerald-500 text-zinc-950 text-[11px] font-black">👍 FLUX</button>
              <button type="button" onClick={() => judge('kaggle')} className="min-h-[52px] rounded-xl bg-violet-400 text-zinc-950 text-[11px] font-black">👍 SDXL</button>
              <button type="button" onClick={() => judge('empate')} className="min-h-[52px] rounded-xl bg-white/10 text-zinc-100 text-[11px] font-black">🤝 Empate</button>
              <button type="button" onClick={() => judge('nenhum')} className="min-h-[52px] rounded-xl bg-red-500 text-white text-[11px] font-black">👎 Nenhum</button>
            </div>
            {activeCmp.winner && <p className="text-[11px] text-emerald-200">Julgado: <b>{activeCmp.winner}</b>{activeCmp.note ? ` — ${activeCmp.note}` : ''} · {comparisons.filter((c) => c.winner).length} comparação(ões) no dataset</p>}
            <button type="button" onClick={() => { const b = new Blob([comparisonDatasetJsonl()], { type: 'application/jsonl' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'comparacao-flux-kaggle.jsonl'; a.click(); }} className="w-full min-h-[52px] rounded-xl bg-white/10 border border-white/12 text-zinc-100 text-xs font-black">⬇ Dataset comparação p/ Kaggle ({comparisons.filter((c) => c.winner).length})</button>
          </div>}
          <p className="text-xs leading-relaxed text-zinc-400">Português + <b className="text-zinc-200">Enter gera</b>. Imagem só ponte ☁️ Cloudflare Workers AI (FLUX.1 schnell Apache 2.0, {CLOUDFLARE_IMAGE_V406.quotaNote}). URL do Worker em Definições. Cai na Galeria; ensina Fixe/Não fixe ({lessons.filter(l=>l.verdict==='fixe').length} Fixe / {lessons.filter(l=>l.verdict==='nao-fixe').length} Não fixe).</p>
          <div className="rounded-2xl border border-amber-400/25 bg-amber-500/8 p-3 space-y-2" data-texto-design="texto-design-v441">
            <label className="block text-[11px] font-black text-amber-100">✍️ Texto na imagem (opcional) — ortografia garantida por código
              <input value={textTitle} onChange={(e)=>setTextTitle(e.target.value)} maxLength={90} placeholder="Ex.: Lisboa ao entardecer" aria-label="Texto exato a compor na imagem" className="mt-1 w-full min-h-[48px] px-3 rounded-xl bg-black/50 border border-white/10 text-sm text-zinc-100 placeholder:text-zinc-500" /></label>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Estilo do texto">
              {([['editorial','Editorial'],['elegante','Elegante'],['moderno','Moderno']] as Array<[TextDesignStyle,string]>).map(([st,label])=>(
                <button key={st} type="button" aria-pressed={textStyle===st} onClick={()=>setTextStyle(st)} className={`min-h-[44px] rounded-xl text-[11px] font-black ${textStyle===st?'bg-amber-300 text-zinc-950':'bg-white/6 border border-white/10 text-zinc-200'}`}>{label}</button>))}
            </div>
            <p className="text-[11px] leading-relaxed text-zinc-400">O modelo gera a imagem limpa sem letras e a ferramenta escreve o teu texto por cima. Na rota «A nossa» (SDXL) o texto ainda não é composto à chegada — usa FLUX ou Ambas.</p>
          </div>
          <details className="rounded-xl bg-black/30 border border-white/8 px-2.5 py-1.5">
            <summary className="min-h-[48px] flex items-center cursor-pointer text-xs font-black text-zinc-300">⚙️ Avançado/detalhes (melhorar prompt, negativo, CFG, seed)</summary>
            <div className="space-y-3 pb-2">
          <button type="button" disabled={!prompt.trim() || improving} onClick={async () => { setImproving(true); try { const ai = onImprove ? await onImprove(prompt.trim()).catch(() => null) : null; const out = parseSdImproved(ai?.text || '', prompt.trim()); onPromptChange?.(out.prompt); setNegative(out.negative); setMsg(ai ? `✨ Prompt traduzido/melhorado para EN por ${ai.label} + negativo automático criado. Podes editar os dois.` : '✨ Negativo automático criado; sem modelo disponível o prompt ficou como escreveste (edita à mão se quiseres EN).'); } finally { setImproving(false); } }} className="w-full min-h-[52px] rounded-xl bg-white/10 border border-white/12 text-zinc-100 text-sm font-black disabled:opacity-40">{improving ? 'A traduzir/melhorar…' : '✨ Escrevi em português — traduzir/melhorar + negativo automático'}</button>
          <label className="block text-[11px] font-bold text-zinc-300">Negativo automático — editável (evitar)
            <input value={negative} onChange={(e) => setNegative(e.target.value)} className="mt-1 w-full min-h-[48px] px-3 rounded-xl bg-black/50 border border-white/10 text-sm text-zinc-100" /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] font-bold text-zinc-300">CFG {clampCfg(cfg)} (fidelidade ao prompt)
              <input type="range" min={1} max={15} step={0.5} value={cfg} onChange={(e) => setCfg(Number(e.target.value))} className="w-full min-h-[48px]" /></label>
            <label className="text-[11px] font-bold text-zinc-300">Seed (-1 = aleatória)
              <input type="number" value={seed} onChange={(e) => setSeed(normalizeSeed(Number(e.target.value)))} className="mt-1 w-full min-h-[48px] px-3 rounded-xl bg-black/50 border border-white/10 text-sm text-zinc-100" /></label>
          </div>
            </div>
          </details>
          <button type="button" disabled={!prompt.trim()} onClick={()=>generateDirect()} className="w-full min-h-[56px] rounded-xl bg-emerald-400 text-zinc-950 text-sm font-black disabled:opacity-40">{directBusy ? `▶ Pedir outra (fila ${queueCount})` : mode === 'flux' ? '▶ Gerar com FLUX' : mode === 'kaggle' ? '▶ Gerar só com a nossa SDXL (fila Kaggle)' : '▶ Gerar com Ambas'}</button>
          {msg && <p role="status" className="text-xs text-emerald-200">{msg}</p>}
          {(directBusy || queueCount>0 || failedPrompt) && <div className="grid grid-cols-2 gap-2">
            {failedPrompt && <button type="button" onClick={()=>generateDirect(failedPrompt)} className="min-h-[52px] rounded-xl bg-emerald-400 text-zinc-950 text-sm font-black">↻ Repetir prompt</button>}
            {(directBusy || queueCount>0) && <button type="button" onClick={()=>{cancelRef.current=true;queueRef.current=[];setQueueCount(0);setMsg('⏹️ A cancelar — a fila foi limpa; o resultado atual é descartado.');}} className="min-h-[52px] rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-sm font-black">⏹️ Cancelar fila</button>}
          </div>}
          <details className="rounded-xl bg-black/30 border border-white/8 px-2.5 py-1.5">
            <summary className="min-h-[48px] flex items-center cursor-pointer text-[11px] font-bold text-zinc-300">Auxiliares, licenças e datasets</summary>
            <ul className="pb-2 space-y-1">{SD_AUXILIARIES.map((a) => <li key={a.name} className="text-[11px] text-zinc-400"><b className="text-zinc-200">{a.name}</b> — {a.role} · <span className="text-emerald-300">{a.licence}</span></li>)}</ul>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-2">
              <button type="button" onClick={() => { const b=new Blob([ownImageDatasetJsonl()],{type:'application/jsonl'}); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download='imagem-licoes.jsonl'; a.click(); }} className="min-h-[52px] rounded-xl bg-white/10 border border-white/12 text-zinc-100 text-xs font-black">⬇ Dataset certo/errado ({lessons.length})</button>
              <button type="button" onClick={downloadKaggleNotebook} className="min-h-[52px] rounded-xl bg-white/10 border border-white/12 text-zinc-100 text-xs font-black">📓 Notebook aluno (ligar sessão)</button>
            </div>
          </details>
        </div>
    </section>
  );
}
