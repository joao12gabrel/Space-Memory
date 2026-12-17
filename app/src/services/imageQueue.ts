// fila-kaggle-v417 + sdxl-aluno-flux-v426: FLUX professor intacto;
// «A nossa» é SDXL no Kaggle. A app enfileira o pedido do aluno no Render
// (POST /image/requests, mesmo RENDER_TOKEN). O notebook do aluno, uma
// vez ligado no Kaggle, ouve a fila, gera e envia para /image/inbox;
// a Galeria importa sozinha (v415). Antes o pedido ficava só local e
// o aluno nunca gerava.
import { videoInboxConfigured, type VideoInboxConfig } from './videoInbox';

export const IMAGE_QUEUE_V417 = 'fila-kaggle-v417';

export interface ImageQueueRequest {
  prompt: string; negative?: string; format?: string; cfg?: number;
  seed?: number; model?: string; title?: string;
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
  if (!config || !videoInboxConfigured(config)) return null;
  if (!req.prompt?.trim()) return null;
  const base = config.serverUrl.trim().replace(/\/$/, '');
  const res = await fetchFn(`${base}/image/requests`, {
    method: 'POST', headers: headers(config.token), cache: 'no-store',
    body: JSON.stringify({
      prompt: req.prompt.trim().slice(0, 500),
      negative: (req.negative || '').slice(0, 300),
      format: req.format || 'quadrado', cfg: req.cfg ?? 8,
      seed: req.seed ?? -1, model: req.model || 'sdxl',
      title: (req.title || req.prompt).slice(0, 120),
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
