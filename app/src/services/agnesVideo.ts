// agnes-video-nuvem-v475 — motor Agnes (nuvem, grátis) fase 1+2.
// Texto→vídeo via API direta com a chave gratuita do utilizador (Settings,
// cofre do telemóvel). Sem chave nunca finge geração. Primeiro frame @mia
// via ponte Render é fase 3 — aqui só traços de texto das personagens.
export const AGNES_VIDEO_ID = 'agnes-video-nuvem-v475';
export const AGNES_MODEL = 'agnes-video-2.5-flash';
export const AGNES_CREATE_URL = 'https://apihub.agnes-ai.com/v1/videos';
export const AGNES_ASPECTS = ['9:16', '3:4', '1:1', '16:9'] as const; // formato-todos-modelos-v477 mesma ordem dos outros modelos
export type AgnesAspect = typeof AGNES_ASPECTS[number];
export const AGNES_DEFAULT_ASPECT: AgnesAspect = '3:4'; // vertical seguro (9:16 tem defeito de rotação)
export const AGNES_QUEUE_BUDGET_MS = 15 * 60 * 1000; // retry fila ~15 min
export const AGNES_POLL_MS = 3000;

export function clampAgnesSeconds(seconds: number): number {
  return Math.max(4, Math.min(12, Math.round(seconds) || 5));
}
export interface AgnesPayload {
  model: string; prompt: string; mode: 'text' | 'keyframe'; seconds: string;
  size: '720P'; aspect_ratio?: AgnesAspect;
  first_frame?: string; last_frame?: string; // videos-flow-frame-frame-v475
}
/** Frame inicial/final so entram com URL publica http(s) — fotos do
 *  telemovel precisam da ponte (fase seguinte), nunca se finge. */
export const agnesFrameUrlOk = (url?: string): boolean => !!url && /^https:\/\//.test(url);
export function buildAgnesPayload(prompt: string, seconds: number, aspect: AgnesAspect = AGNES_DEFAULT_ASPECT,
  frames?: { firstFrameUrl?: string; lastFrameUrl?: string }): AgnesPayload {
  const first = agnesFrameUrlOk(frames?.firstFrameUrl) ? frames!.firstFrameUrl : undefined;
  const last = agnesFrameUrlOk(frames?.lastFrameUrl) ? frames!.lastFrameUrl : undefined;
  if (first || last) {
    // keyframe: aspect_ratio omitido (a Agnes usa o do frame)
    return { model: AGNES_MODEL, prompt: prompt.trim(), mode: 'keyframe',
      seconds: String(clampAgnesSeconds(seconds)), size: '720P',
      ...(first ? { first_frame: first } : {}), ...(last ? { last_frame: last } : {}) };
  }
  return {
    model: AGNES_MODEL, prompt: prompt.trim(), mode: 'text',
    seconds: String(clampAgnesSeconds(seconds)), size: '720P',
    aspect_ratio: AGNES_ASPECTS.includes(aspect) ? aspect : AGNES_DEFAULT_ASPECT,
  };
}
export type AgnesErrorKind = 'sem-chave' | 'fila-cheia' | 'fatal' | 'rede';
export function classifyAgnesError(status: number, bodyText = ''): AgnesErrorKind {
  if (status === 503 && /video_queue_full|queue/i.test(bodyText)) return 'fila-cheia';
  if (status === 400 || status === 401 || status === 403) return 'fatal';
  if (status === 503) return 'fila-cheia';
  return status ? 'fatal' : 'rede';
}
export function agnesErrorLabel(kind: AgnesErrorKind, status: number, bodyText = ''): string {
  if (kind === 'sem-chave') return 'Sem chave Agnes AI — cola a tua chave gratuita em Definições (☰) → Chaves API. Nada foi gerado.';
  if (kind === 'fila-cheia') return 'Na fila da Agnes (fila gratuita cheia) — a tentar outra vez…';
  if (status === 403) return 'A Agnes recusou (403): chave inválida ou saldo/quota do modelo pago. Confirma a chave nas Definições. Nada foi gerado.';
  if (status === 400) return `A Agnes recusou o pedido (400)${bodyText ? `: ${bodyText.slice(0, 160)}` : ''}. Nada foi gerado.`;
  if (kind === 'rede') return 'Sem ligação à Agnes agora — verifica a internet e tenta outra vez. Nada foi gerado.';
  return `A Agnes falhou (${status})${bodyText ? `: ${bodyText.slice(0, 160)}` : ''}. Nada foi gerado.`;
}
export type AgnesPollState = 'a-gerar' | 'pronto' | 'falhou';
export function agnesPollState(data: Record<string, unknown>): { state: AgnesPollState; url?: string; reason?: string } {
  const status = String(data.status || data.state || '').toLowerCase();
  const meta = (data.metadata && typeof data.metadata === 'object') ? data.metadata as Record<string, unknown> : {};
  const url = [data.url, meta.url, data.video_url, meta.video_url].find((x) => typeof x === 'string' && x) as string | undefined;
  if (status === 'completed' || status === 'succeeded' || status === 'success' || (url && status !== 'failed')) {
    return url ? { state: 'pronto', url } : { state: 'a-gerar' };
  }
  if (status === 'failed' || status === 'error' || status === 'cancelled') {
    const err = data.error;
    const reason = typeof err === 'string' ? err
      : (err && typeof err === 'object' && typeof (err as Record<string, unknown>).message === 'string')
        ? String((err as Record<string, unknown>).message) : 'razão não indicada pela Agnes';
    return { state: 'falhou', reason };
  }
  return { state: 'a-gerar' };
}
export function agnesQueueRetryAllowed(elapsedMs: number, budgetMs = AGNES_QUEUE_BUDGET_MS): boolean {
  return elapsedMs < budgetMs;
}
export interface AgnesProgress { label: string; attempt: number; elapsedMs: number }
export interface AgnesDeps {
  fetchFn?: typeof fetch;
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  now?: () => number;
  pollMs?: number;
  queueBudgetMs?: number;
}
const defaultSleep = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); reject(new Error('cancelado')); }, { once: true });
});
export async function generateAgnesVideo(opts: {
  apiKey: string; prompt: string; seconds: number; aspect?: AgnesAspect;
  signal?: AbortSignal; onProgress?: (p: AgnesProgress) => void;
  firstFrameUrl?: string; lastFrameUrl?: string; // videos-flow-frame-frame-v475
}, deps: AgnesDeps = {}): Promise<{ url: string; videoId: string }> {
  const key = (opts.apiKey || '').trim();
  if (!key) throw new Error(agnesErrorLabel('sem-chave', 0));
  if (!opts.prompt.trim()) throw new Error('Escreve primeiro o que queres ver no vídeo.');
  const fetchFn = deps.fetchFn || fetch;
  const sleep = deps.sleep || defaultSleep;
  const now = deps.now || Date.now;
  const pollMs = deps.pollMs ?? AGNES_POLL_MS;
  const budget = deps.queueBudgetMs ?? AGNES_QUEUE_BUDGET_MS;
  const started = now();
  const payload = buildAgnesPayload(opts.prompt, opts.seconds, opts.aspect, { firstFrameUrl: opts.firstFrameUrl, lastFrameUrl: opts.lastFrameUrl });
  let attempt = 0;
  let videoId = '';
  // Criar tarefa: 503 fila cheia → retry com orçamento; 400/403 fatal logo.
  for (;;) {
    if (opts.signal?.aborted) throw new Error('Cancelado por ti — nada foi gerado na Agnes.');
    attempt += 1;
    let res: Response;
    try {
      res = await fetchFn(AGNES_CREATE_URL, {
        method: 'POST', signal: opts.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify(payload),
      });
    } catch (e) {
      if (opts.signal?.aborted) throw new Error('Cancelado por ti — nada foi gerado na Agnes.');
      throw new Error(agnesErrorLabel('rede', 0));
    }
    const text = await res.text().catch(() => '');
    if (res.ok) {
      let data: Record<string, unknown> = {};
      try { data = JSON.parse(text) as Record<string, unknown>; } catch { /* id em falta tratado abaixo */ }
      videoId = String(data.id || data.video_id || '');
      if (!videoId) throw new Error('A Agnes aceitou mas não devolveu o id do vídeo — nada guardado. Tenta outra vez.');
      break;
    }
    const kind = classifyAgnesError(res.status, text);
    if (kind !== 'fila-cheia') throw new Error(agnesErrorLabel(kind, res.status, text));
    const elapsed = now() - started;
    opts.onProgress?.({ label: `Na fila da Agnes — tentativa ${attempt}, há ${Math.max(1, Math.round(elapsed / 60000))} min (fila gratuita cheia)`, attempt, elapsedMs: elapsed });
    if (!agnesQueueRetryAllowed(elapsed, budget)) {
      throw new Error('Fila da Agnes cheia há ~15 min — desisti por agora, nada foi gerado nem consumido. Tenta fora da hora de pico ou usa LTX/Wan no Kaggle.');
    }
    await sleep(pollMs, opts.signal).catch(() => { throw new Error('Cancelado por ti — nada foi gerado na Agnes.'); });
  }
  // Polling de estado a cada ~3s.
  opts.onProgress?.({ label: 'A gerar na Agnes (nuvem)…', attempt, elapsedMs: now() - started });
  for (;;) {
    if (opts.signal?.aborted) throw new Error('Cancelado por ti — o pedido na Agnes pode continuar lá, mas nada foi guardado aqui.');
    await sleep(pollMs, opts.signal).catch(() => { throw new Error('Cancelado por ti — nada foi guardado aqui.'); });
    let res: Response;
    try {
      res = await fetchFn(`https://apihub.agnes-ai.com/agnesapi?video_id=${encodeURIComponent(videoId)}&model_name=${AGNES_MODEL}`, {
        headers: { Authorization: `Bearer ${key}` }, signal: opts.signal,
      });
    } catch {
      if (opts.signal?.aborted) throw new Error('Cancelado por ti — nada foi guardado aqui.');
      opts.onProgress?.({ label: 'A gerar na Agnes — ligação falhou um instante, a verificar outra vez…', attempt, elapsedMs: now() - started });
      continue;
    }
    const text = await res.text().catch(() => '');
    if (!res.ok) {
      const kind = classifyAgnesError(res.status, text);
      if (kind === 'fatal') throw new Error(agnesErrorLabel(kind, res.status, text));
      continue;
    }
    let data: Record<string, unknown> = {};
    try { data = JSON.parse(text) as Record<string, unknown>; } catch { continue; }
    const poll = agnesPollState(data);
    if (poll.state === 'pronto' && poll.url) return { url: poll.url, videoId };
    if (poll.state === 'falhou') throw new Error(`A Agnes falhou: ${poll.reason}. Nada foi guardado.`);
    opts.onProgress?.({ label: `A gerar na Agnes (nuvem)… há ${Math.max(1, Math.round((now() - started) / 60000))} min`, attempt, elapsedMs: now() - started });
    if (now() - started > budget + 15 * 60 * 1000) {
      throw new Error('A Agnes demorou demais (>30 min) — nada foi guardado aqui. Tenta outra vez ou usa LTX/Wan.');
    }
  }
}
/** Autoteste síncrono p/ tester: sem chave, payload, polling, 503, fatal. */
export function validateAgnesVideo(): boolean {
  const p = buildAgnesPayload(' gato na rua ', 99, '9:16');
  const d = buildAgnesPayload('gato', 1);
  return AGNES_VIDEO_ID === 'agnes-video-nuvem-v475'
    && p.model === 'agnes-video-2.5-flash' && p.mode === 'text' && p.seconds === '12'
    && p.size === '720P' && p.aspect_ratio === '9:16' && p.prompt === 'gato na rua'
    && d.seconds === '4' && d.aspect_ratio === '3:4'
    && agnesErrorLabel('sem-chave', 0).includes('Sem chave Agnes AI')
    && classifyAgnesError(503, 'video_queue_full') === 'fila-cheia'
    && classifyAgnesError(400, 'bad') === 'fatal' && classifyAgnesError(403, '') === 'fatal'
    && agnesQueueRetryAllowed(14 * 60 * 1000) && !agnesQueueRetryAllowed(15 * 60 * 1000)
    && agnesPollState({ status: 'processing' }).state === 'a-gerar'
    && agnesPollState({ status: 'completed', metadata: { url: 'https://x/v.mp4' } }).url === 'https://x/v.mp4'
    && agnesPollState({ status: 'failed', error: { message: 'moderação' } }).reason === 'moderação'
    && AGNES_CREATE_URL === 'https://apihub.agnes-ai.com/v1/videos';
}
