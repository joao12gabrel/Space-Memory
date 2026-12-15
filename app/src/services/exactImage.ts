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

// SVG sem width/height pode ter naturalWidth=0: usar o viewBox (ou 1024)
// para a conversão PNG/JPG não sair 1x1 nem esticada.
export function svgViewBoxSize(svgText: string): { width: number; height: number } | null {
  const vb = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(svgText || '');
  if (vb) return naturalSize(Number(vb[1]), Number(vb[2]));
  const w = /<svg[^>]*\swidth\s*=\s*["']([\d.]+)/i.exec(svgText || '');
  const h = /<svg[^>]*\sheight\s*=\s*["']([\d.]+)/i.exec(svgText || '');
  return w && h ? naturalSize(Number(w[1]), Number(h[1])) : null;
}

async function convertExact(url: string, format: ExactFormat): Promise<Blob> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Não consegui abrir a imagem para converter (CORS?). Abre na galeria e tenta outra vez.'));
    el.src = url;
  });
  let { width, height } = naturalSize(img.naturalWidth, img.naturalHeight);
  if (mimeOfUrl(url) === 'image/svg+xml' && (img.naturalWidth <= 1 || img.naturalHeight <= 1)) {
    try {
      let text: string;
      if (url.startsWith('data:')) {
        const payload = url.slice(url.indexOf(',') + 1);
        text = /;base64,/i.test(url) ? atob(payload) : decodeURIComponent(payload);
      } else text = await (await fetch(url)).text();
      const fromSvg = svgViewBoxSize(text);
      if (fromSvg) ({ width, height } = fromSvg);
    } catch { width = 1024; height = 1024; }
  }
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

// Download por Blob com âncora no DOM e revogação só aos 60s: no Android,
// data URLs grandes e revogar aos 4s faziam o download falhar em silêncio.
export function downloadBlobExact(blob: Blob, fileName: string): string {
  if (!blob.size) throw new Error('Ficheiro vazio — não descarreguei nada.');
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl; a.download = fileName; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
  return fileName;
}

export function downloadSvgExact(svgText: string, name: string): string {
  const text = (svgText || '').trim();
  if (!text.includes('<svg')) throw new Error('SVG vazio/inválido — não descarreguei nada.');
  return downloadBlobExact(
    new Blob([text], { type: 'image/svg+xml;charset=utf-8' }),
    `space-memory-${sanitizeFileName(name)}.svg`,
  );
}

export async function downloadExactImage(url: string, name: string, format: ExactFormat): Promise<string> {
  if (!url) throw new Error('Sem imagem para descarregar.');
  const mime = mimeOfUrl(url);
  let blob: Blob;
  if (formatMatchesMime(format, mime)) {
    try { blob = await urlToBlob(url); }
    catch { blob = await convertExact(url, format); } // CORS no fetch: tenta via <img>
  } else {
    blob = await convertExact(url, format);
  }
  return downloadBlobExact(blob, `space-memory-${sanitizeFileName(name)}.${format}`);
}
