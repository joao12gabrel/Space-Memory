// v372 recetor automático de vídeo (Joao 2026-12-17 00:29: forma
// gratuita com servidor/token para o clipe voltar sozinho à app).
// O notebook Kaggle/Colab envia clipe.mp4 para a caixa do servidor
// Render existente (space-memory-api) com o token dele; a app procura,
// importa para a Biblioteca e apaga da caixa. Token só nas Definições
// e no cabeçalho do pedido — nunca no notebook nem no chat. Caixa
// temporária (10 clipes / 7 dias, Render free efémero), não arquivo.
import type { VideoClip, VideoModelId, VideoRequest } from './videoStudio';
import { clampSeconds } from './videoStudio';

export const videoInboxVersion = 'video-recetor-automatico-v372';
export interface VideoInboxConfig { serverUrl: string; token: string }
export interface VideoInboxItem {
  id: string; request_id?: string; title?: string; prompt?: string;
  model?: string; seconds?: string; size?: number; content_type?: string; created_at?: number;
}
export const VIDEO_INBOX_MAX_LOCAL = 6 * 1024 * 1024;
export const videoInboxConfigured = (c: VideoInboxConfig) =>
  /^https:\/\//.test(c.serverUrl.trim()) && c.token.trim().length >= 8;
export const VIDEO_INBOX_SETUP = [
  '1) No Render (space-memory-api, já existe e é grátis): Environment → SPACE_MEMORY_TOKEN = uma palavra-passe longa inventada por ti. Sem isto o recetor recusa (caixa fechada).',
  '2) Na app: Definições → primeira secção «📥 Recetor de Vídeo / Render» → URL https://space-memory-api.onrender.com + token = o mesmo código que inventaste. Cola só aí, nunca no chat.',
  '3) Gera como antes: o notebook pede o token no fim (getpass, escondido) e envia o clipe sozinho para a caixa.',
  '4) Abre Vídeos na app: ela procura, importa para a Biblioteca e apaga da caixa. Se o servidor estiver a dormir (grátis), espera ~1 min e toca «Procurar vídeos novos».',
] as const;
export const VIDEO_INBOX_NOTE = 'Caixa temporária no teu servidor grátis: guarda até 10 clipes por 7 dias até a app importar. Não é arquivo nem geração dentro da app — gerar continua no Kaggle/Colab.';

const base = (c: VideoInboxConfig) => c.serverUrl.trim().replace(/\/$/, '');
const headers = (c: VideoInboxConfig) => ({ 'X-Render-Token': c.token.trim(), 'X-Space-Token': c.token.trim() });
async function inboxError(res: Response): Promise<Error> {
  const data = await res.json().catch(() => ({} as { error?: string }));
  if (res.status === 503) return new Error('O servidor ainda não tem token definido (RENDER_TOKEN no Render) — segue os passos do cartão do recetor.');
  if (res.status === 401) return new Error('Token recusado pelo servidor — confirma que o token das Definições é igual ao do Render (e tem permissão video, se for token por pessoa).');
  return new Error(data.error || `Servidor HTTP ${res.status}`);
}
export async function listVideoInbox(c: VideoInboxConfig): Promise<VideoInboxItem[]> {
  const res = await fetch(`${base(c)}/video/inbox`, { headers: headers(c), cache: 'no-store' });
  if (!res.ok) throw await inboxError(res);
  const data = await res.json().catch(() => ({}));
  return Array.isArray(data.clips) ? data.clips.filter((x: VideoInboxItem) => x && x.id) : [];
}
export async function fetchVideoInboxClip(c: VideoInboxConfig, id: string): Promise<Blob> {
  const res = await fetch(`${base(c)}/video/inbox/${encodeURIComponent(id)}`, { headers: headers(c), cache: 'no-store' });
  if (!res.ok) throw await inboxError(res);
  return res.blob();
}
export async function deleteVideoInboxClip(c: VideoInboxConfig, id: string): Promise<void> {
  const res = await fetch(`${base(c)}/video/inbox/delete`, {
    method: 'POST', headers: { ...headers(c), 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  });
  if (!res.ok) throw await inboxError(res);
}
export const blobToDataUrl = (blob: Blob): Promise<string> => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result || ''));
  r.onerror = () => reject(new Error('não consegui ler o clipe'));
  r.readAsDataURL(blob);
});
const MODEL_IDS: VideoModelId[] = ['ecto-wan', 'cogvideox-2b', 'ltx-video'];
/** Clipe da caixa → clipe da Biblioteca, ligado ao pedido original. */
export function inboxItemToClip(item: VideoInboxItem, dataUrl: string, requests: VideoRequest[]): VideoClip {
  const req = requests.find((r) => r.id === item.request_id);
  const modelId = req?.modelId || MODEL_IDS.find((m) => m === item.model) || 'ecto-wan';
  return {
    id: `clip_${item.id}`, inboxId: item.id, requestId: item.request_id || req?.id,
    title: (item.title || req?.prompt || 'Clipe gerado').slice(0, 80),
    modelId, mode: req?.mode, prompt: item.prompt || req?.prompt || '',
    url: dataUrl, seconds: clampSeconds(modelId, Number(item.seconds) || req?.seconds || 5),
    createdAt: item.created_at ? Math.round(item.created_at * 1000) : Date.now(),
    preset: req?.preset, aspect: req?.aspect, extendsClipId: req?.extendsClipId, sceneNumber: req?.sceneNumber, extendFromTitle: req?.extendFromTitle, referenceId: req?.referenceId, referenceName: req?.referenceName, referenceThumb: req?.referenceThumb, characterRefs: req?.characterRefs, // biblioteca-personagens-fotos-v475
    sizeBytes: Number(item.size) || 0,
  };
}
/** O que importar: só o que ainda não está na Biblioteca e cabe no
 *  telemóvel; o resto fica na caixa com estado honesto. */
export function planInboxImport(items: VideoInboxItem[], clips: VideoClip[]) {
  const have = new Set(clips.map((c) => c.inboxId).filter(Boolean));
  return {
    importar: items.filter((x) => !have.has(x.id) && (Number(x.size) || 0) <= VIDEO_INBOX_MAX_LOCAL),
    grandes: items.filter((x) => !have.has(x.id) && (Number(x.size) || 0) > VIDEO_INBOX_MAX_LOCAL),
    jaTem: items.filter((x) => have.has(x.id)),
  };
}
export function validateVideoInbox(): boolean {
  const req: VideoRequest = { id: 'vid_1', modelId: 'cogvideox-2b', mode: 'texto', prompt: 'gato a dançar', seconds: 6, resolution: '480p', status: 'enviado', createdAt: 0 };
  const item: VideoInboxItem = { id: 'abc', request_id: 'vid_1', title: 'gato', prompt: 'gato a dançar', model: 'cogvideox-2b', seconds: '6', size: 300000, created_at: 1700000000 };
  const clip = inboxItemToClip(item, 'data:video/mp4;base64,AAAA', [req]);
  const plan = planInboxImport([item, { id: 'big', size: VIDEO_INBOX_MAX_LOCAL + 1 }], [clip]);
  return videoInboxVersion.includes('v372')
    && videoInboxConfigured({ serverUrl: 'https://space-memory-api.onrender.com', token: 'token-longo-123' })
    && !videoInboxConfigured({ serverUrl: '', token: '' })
    && !videoInboxConfigured({ serverUrl: 'http://inseguro', token: 'token-longo-123' })
    && clip.inboxId === 'abc' && clip.modelId === 'cogvideox-2b' && clip.seconds === 6
    && plan.importar.length === 0 && plan.grandes.length === 1 && plan.jaTem.length === 1
    && VIDEO_INBOX_SETUP.length === 4 && VIDEO_INBOX_NOTE.includes('temporária');
}
