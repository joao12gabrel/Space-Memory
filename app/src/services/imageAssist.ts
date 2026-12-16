// v326: APIs de texto/visão a ajudar nas imagens — melhorar o prompt antes
// de gerar e avaliar o resultado depois. Honesto: texto/visão não gera imagem;
// a geração continua OVH/Kavel/AI Horde. Sem modelo, prompt original intacto.
export interface ImageQaVerdict { matches: boolean; score: number; missing: string[]; note: string }
export function parseImageQa(text: string): ImageQaVerdict | null {
  const s = text.indexOf('{'); const e = text.lastIndexOf('}');
  if (s < 0 || e <= s) return null;
  try {
    const p = JSON.parse(text.slice(s, e + 1)) as Record<string, unknown>;
    const score = Math.max(0, Math.min(100, Number(p.score) || 0));
    return { matches: p.matches === true || score >= 70, score,
      missing: Array.isArray(p.missing) ? p.missing.map(String).slice(0, 6) : [],
      note: typeof p.note === 'string' ? p.note.slice(0, 240) : '' };
  } catch { return null; }
}
export const IMAGE_ENHANCE_SYSTEM = 'Melhoras prompts de imagem. Devolve SÓ o prompt melhorado em inglês, curto, com sujeito, estilo, luz e composição. Mantém exatamente o que a pessoa pediu; não acrescentes pessoas, texto nem marcas.';
export const imageQaPrompt = (prompt: string) =>
  `Compara esta imagem com o pedido: «${prompt.slice(0, 300)}». Devolve JSON {"matches":bool,"score":0-100,"missing":["..."],"note":"curto pt-PT"}.`;
export function validateImageAssist(): string[] {
  const errors: string[] = [];
  const ok = parseImageQa('{"matches":true,"score":88,"missing":[],"note":"bate certo"}');
  if (!ok?.matches || ok.score !== 88) errors.push('QA parse falhou');
  if (parseImageQa('sem json') !== null) errors.push('QA devia recusar sem JSON');
  if (!IMAGE_ENHANCE_SYSTEM.includes('Mantém exatamente')) errors.push('enhance sem regra de fidelidade');
  return errors;
}
