// comparacao-flux-kaggle-v407 — professor FLUX (Cloudflare) vs aluno
// Kaggle SDXL v426 (modelo aberto, ainda NÃO treinado nosso). Mesmo prompt dos
// dois lados; feedback Fixe/Não fixe + vencedor viram dataset JSONL para
// destilação futura. Registar feedback não é treinar o modelo.
export const imageCompareVersion = 'comparacao-flux-kaggle-v407';
export type CompareWinner = 'flux' | 'kaggle' | 'empate' | 'nenhum';
export interface ImageComparison {
  id: string; promptPt: string; promptEn: string; seed: number;
  fluxItemId?: string; kaggleRequestId: string; kaggleItemId?: string;
  winner?: CompareWinner; note?: string; createdAt: number; judgedAt?: number;
}
const KEY = 'space-memory-comparacoes-imagem-v407';
export function loadComparisons(): ImageComparison[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.slice(0, 200) : []; } catch { return []; }
}
export function saveComparison(c: ImageComparison): ImageComparison[] {
  const all = [c, ...loadComparisons().filter((x) => x.id !== c.id)].slice(0, 200);
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {}
  return all;
}
export function updateComparison(id: string, patch: Partial<ImageComparison>): ImageComparison[] {
  const all = loadComparisons().map((c) => (c.id === id ? { ...c, ...patch } : c));
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {}
  return all;
}
/** Dataset de destilação: par professor/aluno + julgamento humano. */
export function comparisonDatasetJsonl(list = loadComparisons()): string {
  return list.filter((c) => c.winner).map((c) => JSON.stringify({
    type: 'comparacao_flux_kaggle', prompt_pt: c.promptPt, prompt_en: c.promptEn, seed: c.seed,
    professor: 'FLUX.1 schnell (Cloudflare Workers AI, Apache-2.0)',
    aluno: 'SDXL aberto no Kaggle (stabilityai/stable-diffusion-xl-base-1.0, ainda nao treinado nosso)',
    vencedor: c.winner, nota: c.note || '', label: c.winner === 'kaggle' ? 'certo' : c.winner === 'flux' ? 'corrigir-para-flux' : c.winner,
    source: 'space-memory-validado', licence: 'dados do utilizador, uso proprio',
  })).join('\n');
}
export function validateImageCompareV407(): boolean {
  const sample: ImageComparison = { id: 'cmp_teste', promptPt: 'um gato', promptEn: 'a cat', seed: 42, kaggleRequestId: 'img_sd_teste', winner: 'flux', createdAt: 0 };
  const jsonl = comparisonDatasetJsonl([sample]);
  return imageCompareVersion.includes('v407') && jsonl.includes('corrigir-para-flux')
    && jsonl.includes('ainda nao treinado') && comparisonDatasetJsonl([{ ...sample, winner: undefined }]) === '';
}
