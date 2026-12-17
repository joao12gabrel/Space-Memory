// ponte-cloudflare-v406 — única rota de geração de imagem.
// A app manda POST {prompt} ao Worker do Joao (Workers AI FLUX.1 schnell)
// e recebe JPEG. Sem URL configurado, erro honesto: nunca cai para outra ponte.
export const CLOUDFLARE_IMAGE_V406 = {
  marker: 'ponte-cloudflare-v406',
  model: '@cf/black-forest-labs/flux-1-schnell',
  providerLabel: 'Cloudflare Workers AI · FLUX.1 schnell (Apache 2.0) · ponte do Joao',
  quotaNote: '~57 imagens/dia no grátis (10.000 Neurons/dia, repõe 00:00 UTC)',
} as const;

export function normalizeCloudflareWorkerUrl(raw: string): string {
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
  signal?: AbortSignal,
): Promise<{ imageUrl: string; width: number; height: number; provider: string; promptUsed: string }> {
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
      body: JSON.stringify({ prompt: prompt.slice(0, 2048) }),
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
    return {
      imageUrl: await blobToDataUrl(blob),
      width: 1024,
      height: 1024,
      provider: CLOUDFLARE_IMAGE_V406.providerLabel,
      promptUsed: prompt,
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
