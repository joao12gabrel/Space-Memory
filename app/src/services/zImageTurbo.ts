// z-image-turbo-hf-space-v403 — reserva de QUALIDADE, honesta.
//
// Ideia do Joao (2026-12-17): o Space público mrfakename/Z-Image-Turbo
// não pede login para abrir; será que dá para mandar o prompt e receber
// a imagem de volta na nossa app? Dá: a API Gradio é pública
// (POST /gradio_api/call/v2/generate_image -> event_id -> GET SSE
// /gradio_api/call/generate_image/<id>), CORS aberto p/ a origem da app
// (verificado 2026-12-17: access-control-allow-origin devolve a origem).
//
// MAS não é ilimitado nem é "o nosso sistema": é o Space de outra
// pessoa, em ZeroGPU partilhado. Sem login a quota é ~2 min de GPU/dia
// por IP (prioridade baixa/fila); conta grátis HF ~5 min/dia. No teste
// daqui (IP partilhado) respondeu logo "ZeroGPU quota exceeded". Por
// isso entra só como reserva/explícito de qualidade — nunca como base,
// nunca escondido atrás do Leve. O modelo Tongyi-MAI/Z-Image-Turbo é
// Apache 2.0 (6B, 8-9 passos); usar o Space não transfere o modelo
// para o telemóvel nem garante disponibilidade (o dono pode fechar).
export const Z_IMAGE_TURBO_V403 = {
  space: 'mrfakename/Z-Image-Turbo',
  base: 'https://mrfakename-z-image-turbo.hf.space',
  model: 'Tongyi-MAI/Z-Image-Turbo',
  licence: 'Apache 2.0',
  steps: 9,
  size: 1024,
  quotaNote: 'ZeroGPU sem login: ~2 min GPU/dia por IP, fila/prioridade baixa — poucas imagens/dia, não é ilimitado',
  providerLabel: 'Z-Image Turbo (Apache 2.0) via HF Space público · ZeroGPU sem login, quota diária curta',
} as const;

export function zImageQuotaMessageV403(raw: string): string {
  if (/quota|exceeded|limit/i.test(raw)) {
    return 'Z-Image: quota ZeroGPU de hoje esgotada neste IP (sem login são ~2 min GPU/dia). Não é erro teu — usa a ponte 🌉 StableDiffusion.fr em Imagens ou tenta amanhã.';
  }
  return `Z-Image indisponível agora (${raw.slice(0, 140)})`;
}

/** Extrai a imagem do SSE do Gradio: event: complete / error. */
export function parseZImageSseV403(text: string): { imageUrl?: string; seed?: number; error?: string } {
  let event = '';
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    if (!line.startsWith('data:')) continue;
    const raw = line.slice(5).trim();
    if (!raw || raw === 'null') continue;
    let data: any;
    try { data = JSON.parse(raw); } catch { continue; }
    if (event === 'error') return { error: zImageQuotaMessageV403(String(data?.error || 'erro no Space')) };
    if (event === 'complete' && Array.isArray(data)) {
      const img = data[0] || {};
      const url = typeof img === 'string' ? img : (img.url || (img.path ? `${Z_IMAGE_TURBO_V403.base}/gradio_api/file=${img.path}` : ''));
      if (url) return { imageUrl: url, seed: Number(data[1]) || undefined };
      return { error: 'Z-Image terminou sem imagem utilizável.' };
    }
  }
  return { error: 'Z-Image não devolveu resultado (fila/timeout do Space).' };
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(new Error('Não consegui guardar a imagem Z-Image.'));
    r.readAsDataURL(blob);
  });
}

export async function generateZImageTurbo(
  prompt: string,
  onProgress?: (s: string) => void,
  signal?: AbortSignal,
): Promise<{ imageUrl: string; provider: string; width: number; height: number; promptUsed: string }> {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 150000);
  const sig = signal ? AbortSignal.any([signal, timeout.signal]) : timeout.signal;
  try {
    onProgress?.('✨ Z-Image Turbo (qualidade, HF Space público sem login) — a enviar prompt, pode ir para fila ZeroGPU…');
    const post = await fetch(`${Z_IMAGE_TURBO_V403.base}/gradio_api/call/v2/generate_image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: prompt.slice(0, 900),
        height: Z_IMAGE_TURBO_V403.size,
        width: Z_IMAGE_TURBO_V403.size,
        num_inference_steps: Z_IMAGE_TURBO_V403.steps,
        seed: 42,
        randomize_seed: true,
      }),
      signal: sig,
    });
    const started = await post.json().catch(() => ({} as any)) as any;
    if (!post.ok || !started?.event_id) throw new Error(zImageQuotaMessageV403(String(started?.detail || started?.error || `HTTP ${post.status}`)));
    const stream = await fetch(`${Z_IMAGE_TURBO_V403.base}/gradio_api/call/generate_image/${started.event_id}`, { signal: sig });
    if (!stream.ok) throw new Error(zImageQuotaMessageV403(`HTTP ${stream.status}`));
    const parsed = parseZImageSseV403(await stream.text());
    if (parsed.error || !parsed.imageUrl) throw new Error(parsed.error || 'Z-Image sem imagem.');
    // O URL do ficheiro no Space é temporário: guardar cópia na Galeria.
    let imageUrl = parsed.imageUrl;
    try {
      const file = await fetch(parsed.imageUrl, { signal: sig });
      if (file.ok) imageUrl = await blobToDataUrl(await file.blob());
    } catch { /* fica o URL remoto; a Galeria mostra enquanto existir */ }
    return { imageUrl, provider: Z_IMAGE_TURBO_V403.providerLabel, width: Z_IMAGE_TURBO_V403.size, height: Z_IMAGE_TURBO_V403.size, promptUsed: prompt };
  } catch (err) {
    if (signal?.aborted) throw err;
    if (timeout.signal.aborted) throw new Error('Z-Image demorou demais (fila ZeroGPU) — usa a ponte 🌉 StableDiffusion.fr em Imagens ou tenta amanhã.');
    throw err instanceof Error ? err : new Error('Z-Image indisponível agora.');
  } finally {
    clearTimeout(timer);
  }
}

export function validateZImageV403(): boolean {
  const ok = parseZImageSseV403('event: complete\ndata: [{"url":"https://x/y.png"},7]\n');
  const quota = parseZImageSseV403('event: error\ndata: {"error":"You have exceeded your ZeroGPU runs limit"}\n');
  return ok.imageUrl === 'https://x/y.png' && ok.seed === 7
    && /2 min GPU\/dia/.test(quota.error || '')
    && Z_IMAGE_TURBO_V403.licence === 'Apache 2.0'
    && /não é ilimitado/.test(Z_IMAGE_TURBO_V403.quotaNote);
}
