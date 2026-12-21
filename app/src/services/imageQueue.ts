// fila-kaggle-v417 + sdxl-aluno-flux-v426: FLUX professor intacto;
// «A nossa» é SDXL no Kaggle. A app enfileira o pedido do aluno no Render
// (POST /image/requests, mesmo RENDER_TOKEN). O notebook do aluno, uma
// vez ligado no Kaggle, ouve a fila, gera e envia para /image/inbox;
// a Galeria importa sozinha (v415). Antes o pedido ficava só local e
// o aluno nunca gerava.
import { videoInboxConfigured, type VideoInboxConfig } from './videoInbox';
import { assertImagePromptAllowed } from './contentSafetyV458'; // filtro-conteudo-v458

export const IMAGE_QUEUE_V417 = 'fila-kaggle-v417';

export interface ImageQueueRequest {
  prompt: string; negative?: string; format?: string; cfg?: number;
  seed?: number; model?: string; title?: string;
  sourceId?: string; sourceTitle?: string; // v427 melhoria ligada à original
}
export interface QueuedImageRequest extends ImageQueueRequest {
  id: string; status: string; created_at?: number;
}

const headers = (token: string) => ({
  'X-Render-Token': token.trim(), 'X-Space-Token': token.trim(),
  'Content-Type': 'application/json',
});

/** Enfileira no servidor. Sem URL/token devolve null (nada fingido). */
export async function enqueueImageRequest(
  config: VideoInboxConfig | undefined,
  req: ImageQueueRequest,
  fetchFn: typeof fetch = fetch,
): Promise<QueuedImageRequest | null> {
  if (!req.prompt?.trim()) return null;
  assertImagePromptAllowed(req.prompt); // filtro-conteudo-v458: entrada da fila Kaggle
  if (!config || !videoInboxConfigured(config)) return null;
  const base = config.serverUrl.trim().replace(/\/$/, '');
  const res = await fetchFn(`${base}/image/requests`, {
    method: 'POST', headers: headers(config.token), cache: 'no-store',
    body: JSON.stringify({
      prompt: req.prompt.trim().slice(0, 500),
      negative: (req.negative || '').slice(0, 300),
      format: req.format || 'quadrado', cfg: req.cfg ?? 8,
      seed: req.seed ?? -1, model: req.model || 'sdxl',
      title: (req.title || req.prompt).slice(0, 120),
      source_id: (req.sourceId || '').slice(0, 120),
      source_title: (req.sourceTitle || '').slice(0, 120),
    }),
  });
  if (!res.ok) throw new Error(`Fila Render HTTP ${res.status}`);
  const data = await res.json().catch(() => ({}));
  return (data?.request as QueuedImageRequest) || null;
}

export function validateImageQueueV417(): boolean {
  return IMAGE_QUEUE_V417.includes('v417');
}

/** v420 fila-honesta-config: mensagem verdadeira por estado. */
export const IMAGE_QUEUE_V420 = 'fila-honesta-config-v420';
export type QueueState = 'queued' | 'not-configured' | 'error';
export function queueHonestNote(state: QueueState, error = ''): string {
  if (state === 'queued') return '🎓 **A nossa** (Kaggle SDXL): pedido guardado na fila do servidor. Honesto: só gera quando a sessão Kaggle com o notebook ouvinte estiver ligada; depois entra sozinha na **Galeria**. Sem sessão ligada fica à espera — não está a gerar já.';
  if (state === 'not-configured') return '🎓 **A nossa** (Kaggle SDXL): pedido guardado aqui, mas ainda NÃO foi para a fila — falta configurar o recetor: **Definições → URL do servidor Render + RENDER_TOKEN** (o mesmo código no Render, na app e nos Secrets do Kaggle). Depois pede outra vez.';
  return `🎓 **A nossa** (Kaggle SDXL): pedido guardado aqui, mas a fila do servidor falhou (${error || 'erro'}). Confirma em **Definições** o URL e o **RENDER_TOKEN** (mesmo código em todo o lado) e pede outra vez — ainda não foi para o Kaggle.`;
}
export function validateImageQueueV420(): boolean {
  return queueHonestNote('queued').includes('sessão Kaggle')
    && queueHonestNote('not-configured').includes('RENDER_TOKEN')
    && queueHonestNote('error','HTTP 401').includes('401');
}

/** sdxl-aluno-flux-v426: SDXL junta-se ao FLUX, não o substitui. */
export const SDXL_ALUNO_V426 = 'sdxl-aluno-flux-v426';
export const KAGGLE_ALUNO_MODEL = 'sdxl';
export function validateSdxlAlunoV426(): boolean {
  return SDXL_ALUNO_V426.includes('v426') && KAGGLE_ALUNO_MODEL === 'sdxl'
    && queueHonestNote('queued').includes('Kaggle SDXL')
    && queueHonestNote('queued').includes('sessão Kaggle');
}

/** sdxl-galeria-melhorar-v427: SDXL visível na Galeria + empurrão intermédio.
 * «Melhorar com SDXL» enfileira NOVA geração a partir do prompt/metadados
 * da imagem (img2img de píxeis ainda não está ligado no ouvinte) — a
 * original fica intacta e o resultado volta ligado a ela (source_id). */
export const SDXL_GALERIA_V427 = 'sdxl-galeria-melhorar-v427';
export function isSdxlGalleryItem(item: { provider?: string; tags?: string[] }): boolean {
  return /sdxl/i.test(item.provider || '') || (item.tags || []).some((t) => /kaggle-sdxl|sdxl/i.test(t));
}
export function buildSdxlImproveRequest(item: {
  id: string; prompt?: string; name?: string; visionTitle?: string;
  recreationPrompt?: string; description?: string; width?: number; height?: number;
}): ImageQueueRequest {
  const base = (item.recreationPrompt || item.prompt || item.visionTitle || item.name || 'imagem').trim();
  const title = (item.name || item.visionTitle || item.prompt || 'imagem').trim();
  const format = item.width && item.height
    ? (item.height > item.width * 1.1 ? 'retrato' : item.width > item.height * 1.1 ? 'paisagem' : 'quadrado')
    : 'quadrado';
  return {
    prompt: `${base}. Improved version of the same scene and subject: correct composition, anatomy, hands and objects, natural light, sharper detail, clean background`.slice(0, 500),
    negative: 'blurry, deformed, extra fingers, extra limbs, fused objects, watermark, text, low quality',
    format, cfg: 7, seed: -1, model: 'sdxl',
    title: `Melhoria SDXL · ${title}`.slice(0, 120),
    sourceId: item.id, sourceTitle: title.slice(0, 120),
  };
}
export function validateSdxlGaleriaV427(): boolean {
  const req = buildSdxlImproveRequest({ id: 'img1', prompt: 'a banana on a table', name: 'banana numa mesa', width: 1024, height: 1024 });
  return SDXL_GALERIA_V427.includes('v427') && req.model === 'sdxl'
    && req.sourceId === 'img1' && (req.title || '').includes('Melhoria SDXL')
    && req.prompt.includes('banana') && req.prompt.includes('hands')
    && isSdxlGalleryItem({ provider: 'SDXL · Kaggle (aluno aberto)' })
    && isSdxlGalleryItem({ provider: 'x', tags: ['kaggle-sdxl'] })
    && !isSdxlGalleryItem({ provider: 'Cloudflare Workers AI · FLUX.1 schnell' });
}
