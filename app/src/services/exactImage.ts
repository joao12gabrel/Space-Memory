// antes-depois-download-exato-v182: download exatamente como guardado.
// Sem redimensionar, sem esticar: se o formato pedido é o da imagem, os
// bytes originais vão tal e qual; se muda (PNG<->JPG), converte no tamanho
// natural da imagem, proporção intacta.
export const exactImageVersion = 'antes-depois-download-exato-v182';

export type ExactFormat = 'png' | 'jpg';

export function sanitizeFileName(name: string): string {
  const clean = (name || 'imagem').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9-_ ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60);
  return clean || 'imagem';
}

export function mimeOfUrl(url: string): string {
  const m = /^data:([^;,]+)/i.exec(url || '');
  if (m) return m[1].toLowerCase();
  if (/\.png(\?|$)/i.test(url)) return 'image/png';
  if (/\.jpe?g(\?|$)/i.test(url)) return 'image/jpeg';
  if (/\.webp(\?|$)/i.test(url)) return 'image/webp';
  if (/\.svg(\?|$)/i.test(url)) return 'image/svg+xml';
  return '';
}

export function formatMatchesMime(format: ExactFormat, mime: string): boolean {
  return format === 'png' ? mime === 'image/png' : mime === 'image/jpeg';
}

// Proporção preservada: nunca estica; devolve o tamanho natural.
export function naturalSize(width: number, height: number): { width: number; height: number } {
  return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) };
}

async function urlToBlob(url: string): Promise<Blob> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Não consegui ler a imagem (${res.status}).`);
  const blob = await res.blob();
  if (!blob.size) throw new Error('A imagem guardada está vazia — não descarreguei nada.');
  return blob;
}

async function convertExact(url: string, format: ExactFormat): Promise<Blob> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Não consegui abrir a imagem para converter (CORS?). Abre na galeria e tenta outra vez.'));
    el.src = url;
  });
  const { width, height } = naturalSize(img.naturalWidth, img.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height; // tamanho natural: sem esticar
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível neste navegador.');
  if (format === 'jpg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, width, height); }
  ctx.drawImage(img, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, format === 'png' ? 'image/png' : 'image/jpeg', 0.95));
  if (!blob || !blob.size) throw new Error('A conversão falhou — não descarreguei imagem vazia.');
  return blob;
}

export async function downloadExactImage(url: string, name: string, format: ExactFormat): Promise<string> {
  if (!url) throw new Error('Sem imagem para descarregar.');
  const mime = mimeOfUrl(url);
  const blob = formatMatchesMime(format, mime) ? await urlToBlob(url) : await convertExact(url, format);
  const fileName = `space-memory-${sanitizeFileName(name)}.${format}`;
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl; a.download = fileName; a.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
  return fileName;
}
