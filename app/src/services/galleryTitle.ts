// galeria-titulo-pt-editor-nao-preto-v253: titulos importados em arabe/
// outro alfabeto nao-latino nao viram o nome visivel na galeria; mostra
// rotulo portugues e guarda o original nos metadados (prompt/atribuicao).
export const galleryTitleVersion = 'galeria-titulo-pt-editor-nao-preto-v253 titulos-limpos-v473';
export function isMostlyNonLatin(text: string): boolean {
  const letters = String(text || '').replace(/[^A-Za-zÀ-ÖØ-öø-ÿ\u0600-\u06FF\u0750-\u077F\u0400-\u04FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/g, '');
  if (letters.length < 3) return false;
  const latin = (letters.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) || []).length;
  return latin / letters.length < 0.35;
}
export function displayGalleryTitle(raw: string | undefined | null, source?: string): string {
  // titulos-limpos-v473: nome de ficheiro cru nunca é título visível.
  let title = String(raw || '').trim()
    .replace(/\.(jpe?g|png|webp|gif|avif|heic|mp4|mov)$/i, '')
    .replace(/^(IMG|DSC|PXL|Screenshot|Captura)[-_ ]?\d{4,}.*$/i, 'Imagem da galeria')
    .replace(/[_-]+/g, ' ')
    .replace(/\b[0-9a-f]{16,}\b/gi, '')
    .replace(/\s+/g, ' ').trim();
  if (!title) return 'Imagem da galeria';
  if (isMostlyNonLatin(title)) return source ? `Imagem importada · ${source}` : 'Imagem importada';
  return title;
}
export function validateGalleryTitle(): boolean {
  return displayGalleryTitle('صورة جميلة من الطبيعة') === 'Imagem importada'
    && displayGalleryTitle('صورة جميلة', 'Openverse') === 'Imagem importada · Openverse'
    && displayGalleryTitle('Praia ao por do sol') === 'Praia ao por do sol'
    && displayGalleryTitle('IMG_20261222_123456.jpg') === 'Imagem da galeria'
    && displayGalleryTitle('gato_laranja-janela.png') === 'gato laranja janela'
    && displayGalleryTitle('') === 'Imagem da galeria';
}
