// camadas-imagem-multiplas-v154: importar imagens como camadas sem rebentar
// o armazenamento do telemóvel (reduz para 1024px, WebP com alfa se der).
import { inspectUpload } from './uploadGuard'; // bloqueio-apk-executaveis-uploads-sandbox-v244
export interface ImportedImageLayer { dataUrl: string; width: number; height: number; name: string }

export async function fileToImageLayer(file: File, maxSide = 1024): Promise<ImportedImageLayer | null> {
  if (!file.type.startsWith('image/')) return null;
  if (!(await inspectUpload(file, 'image')).ok) return null; // v244 assinatura real
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = url;
    });
    const scale = Math.min(1, maxSide / Math.max(1, img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d'); if (!ctx) return null;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);
    let dataUrl = canvas.toDataURL('image/webp', 0.88);
    if (!dataUrl.startsWith('data:image/webp')) dataUrl = canvas.toDataURL('image/png');
    const name = file.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Imagem';
    return { dataUrl, width, height, name };
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}

export async function filesToImageLayers(files: FileList | File[]): Promise<ImportedImageLayer[]> {
  const out: ImportedImageLayer[] = [];
  for (const file of Array.from(files).slice(0, 12)) {
    const layer = await fileToImageLayer(file);
    if (layer) out.push(layer);
  }
  return out;
}
