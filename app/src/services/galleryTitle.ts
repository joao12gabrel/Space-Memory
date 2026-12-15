// galeria-titulo-pt-editor-nao-preto-v253: titulos importados em arabe/
// outro alfabeto nao-latino nao viram o nome visivel na galeria; mostra
// rotulo portugues e guarda o original nos metadados (prompt/atribuicao).
export const galleryTitleVersion = 'galeria-titulo-pt-editor-nao-preto-v253';
export function isMostlyNonLatin(text: string): boolean {
  const letters = String(text || '').replace(/[^A-Za-zÀ-ÖØ-öø-ÿ\u0600-\u06FF\u0750-\u077F\u0400-\u04FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/g, '');
  if (letters.length < 3) return false;
  const latin = (letters.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) || []).length;
  return latin / letters.length < 0.35;
}
export function displayGalleryTitle(raw: string | undefined | null, source?: string): string {
  const title = String(raw || '').trim();
  if (!title) return 'Imagem da galeria';
  if (isMostlyNonLatin(title)) return source ? `Imagem importada · ${source}` : 'Imagem importada';
  return title;
}
export function validateGalleryTitle(): boolean {
  return displayGalleryTitle('صورة جميلة من الطبيعة') === 'Imagem importada'
    && displayGalleryTitle('صورة جميلة', 'Openverse') === 'Imagem importada · Openverse'
    && displayGalleryTitle('Praia ao por do sol') === 'Praia ao por do sol'
    && displayGalleryTitle('') === 'Imagem da galeria';
}
