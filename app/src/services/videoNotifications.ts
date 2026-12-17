// v384 notificações de vídeo (pedido do Joao): avisar quando o clipe
// chega à Biblioteca e mostrar estados fila → gerando Kaggle/Colab →
// importado, com tempo estimado honesto. Sem servidor push: a app
// procura na caixa de minuto a minuto (v372) e avisa neste browser.
// Honesto: com a app totalmente fechada há muito tempo, o aviso só
// aparece quando ela voltar a abrir/procurar — não fingimos push 24h.
import type { VideoModelId, VideoRequestStatus } from './videoStudio';

export const VIDEO_NOTIFICATIONS = {
  id: 'video-notificacoes-v384',
  titulo: '🔔 Notificações de vídeo',
  detalhe: 'Ativa para seres avisado neste telemóvel quando o clipe chegar à Biblioteca. A app procura na caixa do servidor ao abrir e de minuto a minuto.',
  honesto: 'Sem servidor push: se fechares a app de vez, o aviso aparece quando voltares a abrir e ela procurar — o clipe fica guardado na caixa até 7 dias.',
  estados: ['⏳ Na fila', '🎬 Gerando no Kaggle/Colab', '✅ Importado na Biblioteca'],
} as const;

export type VideoNotifyPermission = 'granted' | 'denied' | 'default' | 'unsupported';
export function videoNotifyPermission(): VideoNotifyPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}
export async function requestVideoNotifyPermission(): Promise<VideoNotifyPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try { return await Notification.requestPermission(); } catch { return Notification.permission; }
}

/** Tempo estimado honesto por modelo/segundos/resolução.
 *  Referência provada: CogVideoX-2B 6s 480p gerou em 6m37s no T4. */
export function estimateVideoMinutes(modelId: VideoModelId, seconds: number, resolution: string): { min: number; max: number; label: string } {
  const s = Math.max(2, seconds || 3);
  const hi = /720|1080/.test(resolution);
  let min: number; let max: number;
  if (modelId === 'ltx-video') { min = Math.round(1 + s * 0.5); max = Math.round(3 + s * 1.2); }
  else if (modelId === 'cogvideox-2b') { min = Math.round(2 + s * 0.8); max = Math.round(4 + s * 1.1); }
  else { min = Math.round(3 + s * 0.9); max = Math.round(6 + s * 1.8); } // ecto-wan
  if (hi) { min = Math.round(min * 1.8); max = Math.round(max * 1.8); }
  return { min, max, label: `≈${min}–${max} min de geração na GPU grátis (+ envio)` };
}

/** Estado legível do pedido para cartão/notificação. */
export function videoStateLabel(status: VideoRequestStatus): string {
  if (status === 'fila') return VIDEO_NOTIFICATIONS.estados[0];
  if (status === 'enviado') return VIDEO_NOTIFICATIONS.estados[1];
  if (status === 'pronto') return VIDEO_NOTIFICATIONS.estados[2];
  return '⚠️ Falhou — tenta outra vez';
}

/** Mostra notificação do sistema (service worker se houver, senão
 *  Notification direta). Silencioso sem permissão — nunca lança. */
export async function notifyVideo(title: string, body: string, tag = 'space-memory-video'): Promise<boolean> {
  if (videoNotifyPermission() !== 'granted') return false;
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.().catch(() => undefined);
    if (reg?.showNotification) { await reg.showNotification(title, { body, tag, icon: './icon.svg' }); return true; }
    new Notification(title, { body, tag });
    return true;
  } catch { return false; }
}

export function validateVideoNotifications(): boolean {
  const cog6 = estimateVideoMinutes('cogvideox-2b', 6, '480p');
  const wan720 = estimateVideoMinutes('ecto-wan', 5, '720p');
  const ltx3 = estimateVideoMinutes('ltx-video', 3, '480p');
  return VIDEO_NOTIFICATIONS.id === 'video-notificacoes-v384'
    && VIDEO_NOTIFICATIONS.estados.length === 3
    && VIDEO_NOTIFICATIONS.honesto.includes('Sem servidor push')
    && cog6.min >= 5 && cog6.max <= 12 && cog6.label.includes('min')
    && wan720.min > cog6.min && ltx3.max < cog6.max
    && videoStateLabel('fila').includes('fila')
    && videoStateLabel('enviado').includes('Kaggle')
    && videoStateLabel('pronto').includes('Biblioteca');
}
