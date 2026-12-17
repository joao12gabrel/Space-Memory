// galeria-selecionar-autoimport-v415
// Recetor de imagens Kaggle/Colab -> Render /image/inbox -> Galeria.
// Antes (v407) só importava com o botão manual dentro da comparação
// FLUX vs Kaggle; abrir a Galeria não trazia nada. Agora a Galeria
// importa sozinha ao abrir, ao voltar ao separador e a cada 30s.
import type { GalleryItem } from '../types/spaceMemory';
import { blobToDataUrl, videoInboxConfigured, type VideoInboxConfig } from './videoInbox';

export interface InboxImageMeta {
  id: string; request_id?: string; title?: string; prompt?: string;
  model?: string; format?: string; seed?: string; size?: number; created_at?: number;
}

export const IMAGE_INBOX_AUTOIMPORT_V415 = 'galeria-selecionar-autoimport-v415';

const headers = (token: string) => ({ 'X-Render-Token': token.trim(), 'X-Space-Token': token.trim() });

/** IDs estáveis: a mesma imagem da caixa nunca entra duas vezes. */
export const inboxGalleryId = (inboxId: string) => `img_kaggle_${inboxId}`;

export function planImageInboxImport(metas: InboxImageMeta[], existingIds: Iterable<string>): InboxImageMeta[] {
  const have = new Set(existingIds);
  const seen = new Set<string>();
  return metas.filter((m) => {
    if (!m?.id || have.has(inboxGalleryId(m.id)) || seen.has(m.id)) return false;
    seen.add(m.id);
    return true;
  });
}

export function inboxMetaToGalleryItem(meta: InboxImageMeta, dataUrl: string, projectId: string): GalleryItem {
  // sdxl-aluno-flux-v426: título/alt vêm do prompt DESTE pedido (nunca
  // de um teste antigo) e o modelo real vem nos metadados do notebook.
  const isSdxl = /sdxl/i.test(meta.model || '');
  const dims = meta.format === 'retrato' ? [768, 1024] : meta.format === 'paisagem' ? [1024, 768] : isSdxl ? [1024, 1024] : [512, 512];
  const prompt = meta.prompt || meta.title || 'Imagem Kaggle';
  return {
    id: inboxGalleryId(meta.id), projectId,
    prompt,
    name: (meta.title || prompt).slice(0, 60),
    mode: 'real', provider: isSdxl ? 'Kaggle · SDXL aberto (aluno)' : 'Kaggle · Stable Diffusion aberto (aluno)',
    imageUrl: dataUrl, createdAt: Date.now(), width: dims[0], height: dims[1],
    sourceKind: 'generated', tags: [isSdxl ? 'kaggle-sdxl' : 'kaggle-sd', 'recetor-render', IMAGE_INBOX_AUTOIMPORT_V415],
    description: `Chegou sozinha pelo recetor Render (/image/inbox)${meta.seed ? ` · seed ${meta.seed}` : ''}`,
    license: isSdxl ? 'CreativeML OpenRAIL++-M (SDXL base 1.0)' : 'CreativeML OpenRAIL-M (SD1.5)', learningStatus: 'pending',
  };
}

/**
 * Vai à caixa do recetor, descarrega as imagens novas e apaga-as da caixa
 * só depois de descarregadas. Devolve os itens prontos p/ a Galeria.
 * Sem URL/token configurados devolve [] sem erro (nada a fazer).
 */
export async function importImageInbox(
  config: VideoInboxConfig | undefined,
  projectId: string,
  existingIds: Iterable<string>,
  fetchFn: typeof fetch = fetch,
): Promise<GalleryItem[]> {
  if (!config || !videoInboxConfigured(config)) return [];
  const base = config.serverUrl.trim().replace(/\/$/, '');
  const res = await fetchFn(`${base}/image/inbox`, { headers: headers(config.token), cache: 'no-store' });
  if (!res.ok) throw new Error(`Recetor HTTP ${res.status}`);
  const data = await res.json().catch(() => ({}));
  const metas: InboxImageMeta[] = Array.isArray(data?.images) ? data.images : [];
  const fresh = planImageInboxImport(metas, existingIds);
  const items: GalleryItem[] = [];
  for (const meta of fresh) {
    const blobRes = await fetchFn(`${base}/image/inbox/${encodeURIComponent(meta.id)}`, { headers: headers(config.token), cache: 'no-store' });
    if (!blobRes.ok) continue; // fica na caixa p/ tentar outra vez
    const dataUrl = await blobToDataUrl(await blobRes.blob());
    items.push(inboxMetaToGalleryItem(meta, dataUrl, projectId));
    await fetchFn(`${base}/image/inbox/delete`, {
      method: 'POST', headers: { ...headers(config.token), 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: meta.id }),
    }).catch(() => null);
  }
  return items;
}

export function validateImageInboxAutoImportV415(): boolean {
  const metas = [{ id: 'a' }, { id: 'b' }, { id: 'a' }, { id: '' }] as InboxImageMeta[];
  const plan = planImageInboxImport(metas, ['img_kaggle_b']);
  return plan.length === 1 && plan[0].id === 'a'
    && inboxGalleryId('x') === 'img_kaggle_x'
    && IMAGE_INBOX_AUTOIMPORT_V415.includes('v415');
}

export function validateInboxSdxlMetaV426(): boolean {
  const item = inboxMetaToGalleryItem(
    { id: 'x1', title: 'uma banana numa mesa', prompt: 'a banana on a table', model: 'sdxl-kaggle-aluno', format: 'quadrado', seed: '42' },
    'data:image/png;base64,AA', 'p1');
  return item.provider.includes('SDXL') && item.width === 1024
    && (item.name||'').includes('banana') && item.prompt.includes('banana')
    && (item.license||'').includes('OpenRAIL++');
}
