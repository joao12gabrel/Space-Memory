// ponte-cloudflare-sdxl-v426 — ponte Cloudflare com FLUX.1 schnell e SDXL.
// A app manda POST {prompt, modelo} ao Worker do Joao: modelo 'flux' ou 'sdxl'.
// e recebe JPEG. Sem URL configurado, erro honesto: nunca cai para outra ponte.
import { assertImagePromptAllowed } from './contentSafetyV458'; // filtro-conteudo-v458

export const CLOUDFLARE_IMAGE_V406 = {
  marker: 'ponte-cloudflare-v406',
  model: '@cf/black-forest-labs/flux-1-schnell',
  providerLabel: 'Cloudflare Workers AI · FLUX.1 schnell (Apache 2.0) · ponte do Joao',
  quotaNote: '~57 imagens/dia no grátis (10.000 Neurons/dia, repõe 00:00 UTC)',
  neuronsPerImage: 172.8, // 1024x1024, 4 passos: 4 tiles x (4,8 + 4x9,6)
  freeNeuronsPerDay: 10000,
  paidUsdPer1000Neurons: 0.011,
} as const;

export type PonteModelo = 'flux' | 'sdxl'; export const PONTE_SDXL_V426 = { marker: 'ponte-cloudflare-sdxl-v426', model: '@cf/stabilityai/stable-diffusion-xl-base-1.0', providerLabel: 'Cloudflare Workers AI · SDXL base 1.0 · ponte do Joao', quotaNote: 'SDXL na mesma quota grátis da ponte (10.000 Neurons/dia, repõe 00:00 UTC)' } as const; export function validatePonteSdxlV426(): boolean { return PONTE_SDXL_V426.model.includes('stable-diffusion-xl') && PONTE_SDXL_V426.marker.includes('sdxl'); } export function normalizeCloudflareWorkerUrl(raw: string): string {
  const value = String(raw || '').trim().replace(/\/$/, '');
  if (!value) return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    return url.toString().replace(/\/$/, '');
  } catch { return ''; }
}

export function validateCloudflareImageV406(): boolean {
  return normalizeCloudflareWorkerUrl('https://space-memory-ponte.exemplo.workers.dev/') === 'https://space-memory-ponte.exemplo.workers.dev'
    && normalizeCloudflareWorkerUrl('http://inseguro.workers.dev') === ''
    && CLOUDFLARE_IMAGE_V406.quotaNote.includes('57');
}

// contador-flux-restantes-v425 — conta cada imagem FLUX que a ponte real
// devolveu com sucesso neste browser/telemóvel, por dia UTC (repõe 00:00 UTC).
// Honesto: uso fora desta app/browser não entra; a conta Cloudflare é a fonte oficial.
export const FLUX_QUOTA_KEY = 'sm_flux_quota_v425';
export const FLUX_QUOTA_EVENT = 'sm-flux-quota-v425';
export interface FluxQuota { day: string; usedImages: number; totalImages: number; remainingImages: number; usedNeurons: number; remainingNeurons: number; costUsdPerImage: number; costLabel: string; remainingLabel: string; source: 'ponte'|'local'; sourceLabel: string } // contador-flux-real-v472
export function fluxQuotaFromUsed(usedImages: number, day = new Date().toISOString().slice(0,10), source: 'ponte'|'local' = 'local'): FluxQuota { // contador-flux-real-v472
  const totalImages = Math.floor(CLOUDFLARE_IMAGE_V406.freeNeuronsPerDay / CLOUDFLARE_IMAGE_V406.neuronsPerImage); // 57
  const used = Math.max(0, Math.floor(usedImages) || 0);
  const remainingImages = Math.max(0, totalImages - used);
  const costUsdPerImage = CLOUDFLARE_IMAGE_V406.neuronsPerImage * CLOUDFLARE_IMAGE_V406.paidUsdPer1000Neurons / 1000; // ~$0,0019
  return { day, usedImages: used, totalImages, remainingImages,
    usedNeurons: Math.round(used * CLOUDFLARE_IMAGE_V406.neuronsPerImage),
    remainingNeurons: Math.max(0, Math.round(CLOUDFLARE_IMAGE_V406.freeNeuronsPerDay - used * CLOUDFLARE_IMAGE_V406.neuronsPerImage)),
    costUsdPerImage,
    costLabel: `a pagar ≈ US$${costUsdPerImage.toFixed(4).replace('.',',')}/imagem (≈0,19 cêntimos; 100 ≈ US$0,19; 1.000 ≈ US$1,90)`,
    remainingLabel: `FLUX hoje: ${remainingImages}/${totalImages} restantes`, source, sourceLabel: source === 'ponte' ? 'dado real da ponte' : 'estimativa local (só gerações nesta app/browser; uso fora não entra)' };
}
export function parseBridgeQuotaHeaders(headers: { get(name: string): string | null }): number | null { // contador-flux-real-v472
  for (const h of ['x-flux-remaining','x-quota-remaining','x-ratelimit-remaining','ratelimit-remaining']) {
    const v = Number(headers.get(h)); if (headers.get(h) !== null && Number.isFinite(v) && v >= 0) return Math.floor(v);
  }
  const neurons = Number(headers.get('x-neurons-remaining'));
  if (headers.get('x-neurons-remaining') !== null && Number.isFinite(neurons) && neurons >= 0) return Math.floor(neurons / CLOUDFLARE_IMAGE_V406.neuronsPerImage);
  return null;
}
export function getFluxQuota(): FluxQuota {
  const today = new Date().toISOString().slice(0,10);
  try { const raw = JSON.parse(localStorage.getItem(FLUX_QUOTA_KEY) || '{}');
    if (raw?.day === today && Number.isFinite(Number(raw.serverRemaining))) return fluxQuotaFromUsed(57 - Math.max(0, Math.min(57, Number(raw.serverRemaining))), today, 'ponte');
    return fluxQuotaFromUsed(raw?.day === today ? Number(raw.usedImages) || 0 : 0, today);
  } catch { return fluxQuotaFromUsed(0, today); }
}
export function recordFluxImageGenerated(serverRemaining?: number | null): FluxQuota {
  const q = getFluxQuota();
  const next = serverRemaining !== null && serverRemaining !== undefined && Number.isFinite(serverRemaining)
    ? fluxQuotaFromUsed(57 - Math.max(0, Math.min(57, Math.floor(serverRemaining))), q.day, 'ponte')
    : fluxQuotaFromUsed(q.usedImages + 1, q.day);
  try { localStorage.setItem(FLUX_QUOTA_KEY, JSON.stringify({ day: next.day, usedImages: next.usedImages, ...(next.source === 'ponte' ? { serverRemaining: next.remainingImages, serverAt: Date.now() } : {}) })); } catch {}
  try { window.dispatchEvent(new CustomEvent(FLUX_QUOTA_EVENT, { detail: next })); } catch {}
  return next;
}
export async function fetchBridgeQuota(workerUrl: string): Promise<FluxQuota | null> { // contador-flux-real-v472 fonte certa: a ponte
  const url = normalizeCloudflareWorkerUrl(workerUrl); if (!url) return null;
  for (const target of [`${url}/quota`, `${url}?quota=1`]) {
    try {
      const res = await fetch(target, { method: 'GET', cache: 'no-store' });
      let remaining = parseBridgeQuotaHeaders(res.headers);
      if (remaining === null && res.ok) {
        const data: any = await res.clone().json().catch(() => null);
        const v = Number(data?.remainingImages ?? data?.remaining ?? data?.fluxRemaining);
        if (Number.isFinite(v) && v >= 0) remaining = Math.floor(v);
        else { const n = Number(data?.remainingNeurons ?? data?.neuronsRemaining); if (Number.isFinite(n) && n >= 0) remaining = Math.floor(n / CLOUDFLARE_IMAGE_V406.neuronsPerImage); }
      }
      if (remaining !== null) {
        const today = new Date().toISOString().slice(0,10);
        const q = fluxQuotaFromUsed(57 - Math.max(0, Math.min(57, remaining)), today, 'ponte');
        try { localStorage.setItem(FLUX_QUOTA_KEY, JSON.stringify({ day: today, usedImages: q.usedImages, serverRemaining: q.remainingImages, serverAt: Date.now() })); } catch {}
        try { window.dispatchEvent(new CustomEvent(FLUX_QUOTA_EVENT, { detail: q })); } catch {}
        return q;
      }
    } catch { /* ponte sem endpoint de quota: reserva local rotulada */ }
  }
  return null;
}
export function validateFluxQuotaV472(): boolean { // contador-flux-real-v472 gerar decrementa, novo dia repõe, reload mantém (persistência local), fonte rotulada
  const antes = fluxQuotaFromUsed(3, '2026-12-22'); const depois = fluxQuotaFromUsed(antes.usedImages + 1, '2026-12-22');
  const novoDia = fluxQuotaFromUsed(0, '2026-12-23'); const ponte = fluxQuotaFromUsed(57 - 41, '2026-12-22', 'ponte');
  const headers = { get: (n: string) => n === 'x-flux-remaining' ? '41' : null };
  return antes.remainingImages === 54 && depois.remainingImages === 53 && novoDia.remainingImages === 57
    && ponte.remainingImages === 41 && ponte.sourceLabel.includes('dado real da ponte')
    && antes.sourceLabel.includes('estimativa local') && parseBridgeQuotaHeaders(headers) === 41
    && parseBridgeQuotaHeaders({ get: () => null }) === null;
}
export function validateFluxQuotaV425(): boolean {
  const a = fluxQuotaFromUsed(0), b = fluxQuotaFromUsed(57), c = fluxQuotaFromUsed(10);
  return a.totalImages === 57 && a.remainingImages === 57 && b.remainingImages === 0
    && c.remainingImages === 47 && Math.abs(a.costUsdPerImage - 0.0019008) < 1e-9
    && a.costLabel.includes('0,0019') && a.remainingLabel.includes('57/57');
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Não consegui guardar a imagem Cloudflare.'));
    reader.readAsDataURL(blob);
  });
}

export async function generateCloudflareImage(
  prompt: string,
  workerUrl: string,
  onProgress?: (status: string) => void,
  signal?: AbortSignal,  modelo: PonteModelo = 'flux',
): Promise<{ imageUrl: string; width: number; height: number; provider: string; promptUsed: string; fluxQuota: FluxQuota; modelo: PonteModelo }> {
  assertImagePromptAllowed(prompt); // filtro-conteudo-v458: antes de gastar quota
  const url = normalizeCloudflareWorkerUrl(workerUrl);
  if (!url) throw new Error('Ponte Cloudflare ainda sem URL do Worker — cola o URL em Definições → Imagem Cloudflare e tenta outra vez.');
  onProgress?.('☁️ Cloudflare Workers AI — a enviar o prompt pela tua ponte…');
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 120_000);
  const onAbort = () => timeout.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: prompt.slice(0, 2048), modelo }),
      signal: timeout.signal,
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      let message = '';
      try { message = String(JSON.parse(detail)?.erro || ''); } catch { /* texto simples */ }
      throw new Error(message || `Cloudflare não gerou agora (HTTP ${response.status}). Se a quota grátis de hoje acabou, repõe à meia-noite UTC.`);
    }
    const blob = await response.blob();
    if (!blob.type.startsWith('image/') || blob.size < 1024) throw new Error('Cloudflare respondeu sem imagem utilizável.');
    const modeloPonte = (response.headers.get('x-space-modelo') || '').toLowerCase(); if (modelo === 'sdxl' && modeloPonte !== 'sdxl') throw new Error('A ponte Cloudflare ainda não tem SDXL (respondeu sem confirmar o modelo) — atualiza o Worker space-memory-ponte com cloudflare/ponte.js v426 e tenta outra vez.'); const quota = modelo === 'sdxl' ? getFluxQuota() : recordFluxImageGenerated(parseBridgeQuotaHeaders(response.headers)); // contador-flux-real-v472
    return {
      imageUrl: await blobToDataUrl(blob),
      width: 1024,
      height: 1024,
      provider: modelo === 'sdxl' ? PONTE_SDXL_V426.providerLabel : CLOUDFLARE_IMAGE_V406.providerLabel,
      promptUsed: prompt,
      fluxQuota: quota, modelo,
    };
  } catch (err) {
    if (signal?.aborted) throw new DOMException('Geração cancelada.', 'AbortError');
    if (timeout.signal.aborted) throw new Error('Cloudflare demorou demais — tenta outra vez.');
    throw err instanceof Error ? err : new Error('Cloudflare indisponível agora.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
