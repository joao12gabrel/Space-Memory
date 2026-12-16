// v340 memória de imagens no chat (ideia do Joao): o chat guarda o que foi
// pedido/mostrado como uma galeria de referências — pedido, etiquetas do que
// é (ex.: gato, cão deitado), origem/licença e validação condiz/não condiz.
// Feedback Fixe/Não fixe alimenta a aprendizagem; referências validadas são
// reutilizáveis em pedidos parecidos só como lógica (sujeito/pose/etiquetas),
// nunca copiando o asset. Galeria continua fonte de verdade do ficheiro.
// Sem scraping Google/Bing; imagem licenciada/stock nunca entra em treino.
export type ImageValidationStatus = 'matches' | 'mismatch' | 'unverified';
export interface ImageMemoryRecord {
  id: string;
  prompt: string;
  tags: string[];
  provider: string;
  origin: 'generated' | 'licensed' | 'reference'; // v341 referência SerpApi: nunca treino
  license?: string;
  attribution?: string;
  sourceUrl?: string; // v341 página de origem da referência
  validation: { status: ImageValidationStatus; score?: number; missing: string[]; note: string; at: number };
  feedback?: 'up' | 'down';
  feedbackNote?: string;
  galleryId?: string;
  trainingExcluded: boolean;
  createdAt: number;
}
const KEY = 'space-memory-image-memory-v340';
const MAX = 120;
const STOP = new Set('uma um uns umas de do da dos das em no na nos nas com sem para por pelo pela ao aos à às e ou que se imagem foto desenho gera gerar cria criar quero faz mostra deitado deitada sentado sentada'.split(' '));
export function tagsFromPrompt(prompt: string): string[] {
  const words = prompt.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
  // pose conta como etiqueta própria: «cão deitado» ≠ «cão» a correr
  const pose = /\b(deitad|sentad|a correr|correndo|a saltar|saltando|a dormir|dormindo)/i.test(prompt)
    ? [prompt.toLowerCase().match(/deitad\w*|sentad\w*|a correr|correndo|a saltar|saltando|a dormir|dormindo/)![0]] : [];
  return Array.from(new Set([...words, ...pose])).slice(0, 8);
}
export function loadImageMemory(): ImageMemoryRecord[] {
  try { const raw = localStorage.getItem(KEY); const list = raw ? JSON.parse(raw) : []; return Array.isArray(list) ? list.slice(0, MAX) : []; }
  catch { return []; }
}
function save(list: ImageMemoryRecord[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX))); } catch { /* cheio: memória é bónus, nunca parte o chat */ }
}
export function recordChatImage(input: Omit<ImageMemoryRecord, 'tags' | 'trainingExcluded' | 'createdAt' | 'validation'> & {
  validation?: ImageMemoryRecord['validation'];
}): ImageMemoryRecord {
  const rec: ImageMemoryRecord = {
    ...input,
    tags: tagsFromPrompt(input.prompt),
    // licenciada/stock: referência visual sim, treino nunca
    trainingExcluded: input.origin !== 'generated',
    validation: input.validation || { status: 'unverified', missing: [], note: 'Sem modelo de visão a validar — não afirmo que condiz.', at: Date.now() },
    createdAt: Date.now(),
  };
  save([rec, ...loadImageMemory().filter((r) => r.id !== rec.id)]);
  return rec;
}
export function updateImageMemory(id: string, patch: Partial<ImageMemoryRecord>): void {
  save(loadImageMemory().map((r) => (r.id === id ? { ...r, ...patch } : r)));
}
/** Feedback da pessoa manda: Fixe valida como referência, Não fixe retira. */
export function applyImageFeedback(id: string, vote: 'up' | 'down', note?: string): void {
  updateImageMemory(id, { feedback: vote, feedbackNote: note?.slice(0, 240) });
}
export function isReusableReference(r: ImageMemoryRecord): boolean {
  return r.feedback === 'up' || (r.feedback !== 'down' && r.validation.status === 'matches');
}
/** Referências validadas parecidas com o pedido novo (só lógica/etiquetas). */
export function similarValidatedReferences(prompt: string, limit = 3): ImageMemoryRecord[] {
  const want = new Set(tagsFromPrompt(prompt));
  if (!want.size) return [];
  return loadImageMemory()
    .filter(isReusableReference)
    .map((r) => ({ r, overlap: r.tags.filter((t) => want.has(t)).length }))
    .filter((x) => x.overlap > 0)
    .sort((a, b) => b.overlap - a.overlap || b.r.createdAt - a.r.createdAt)
    .slice(0, limit).map((x) => x.r);
}
export function referenceHintForPrompt(prompt: string): string {
  const refs = similarValidatedReferences(prompt);
  if (!refs.length) return '';
  const logic = refs.map((r) => `«${r.prompt.slice(0, 120)}» (${r.tags.join(', ')})`).join('; ');
  return ` Referência validada anterior parecida: ${logic}. Mantém sujeito/pose/composição que já condisseram; gera imagem nova, não copies a anterior.`;
}
export function validationLabel(v: ImageMemoryRecord['validation']): string {
  return v.status === 'matches' ? `✅ Condiz com o pedido${v.score != null ? ` · ${v.score}/100` : ''}`
    : v.status === 'mismatch' ? `⚠️ Não condiz bem${v.missing.length ? ` · falta: ${v.missing.join(', ')}` : ''}`
    : '◐ Por validar (sem visão agora)';
}
export function validateImageMemory(): boolean {
  const tags = tagsFromPrompt('gera uma imagem de um cão deitado no chão');
  const ok: ImageMemoryRecord = { id: 'a', prompt: 'cão deitado', tags: ['cao', 'deitado'], provider: 'OVH', origin: 'generated', trainingExcluded: false, createdAt: 1, validation: { status: 'matches', score: 90, missing: [], note: '', at: 1 } };
  const bad: ImageMemoryRecord = { ...ok, id: 'b', feedback: 'down' };
  const lic: ImageMemoryRecord = { ...ok, id: 'c', origin: 'licensed', trainingExcluded: true };
  return tags.includes('cao') && tags.includes('deitado') && !tags.includes('imagem')
    && isReusableReference(ok) && !isReusableReference(bad)
    && lic.trainingExcluded === true
    && validationLabel(ok.validation).includes('Condiz')
    && validationLabel({ status: 'unverified', missing: [], note: '', at: 1 }).includes('Por validar');
}
