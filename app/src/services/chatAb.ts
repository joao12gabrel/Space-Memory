// chat-ab-dual-v409 — protótipo A/B: A = uma IA (rápida), B = Dual
// (principal + crítico/fusão). A pessoa escolhe a melhor resposta; a
// escolha treina a PREFERÊNCIA de rota por tipo de pergunta (simples/
// média/complexa) e vira dataset JSONL de preferência (chosen/rejected)
// para destilação futura. Honesto: registar preferência não é treinar
// pesos de modelo nenhum — é o sinal que um treino futuro usaria, e já
// muda o comportamento: com escolhas suficientes, a rota preferida
// passa a ser a usada por defeito nesse tipo de pergunta.
export const chatAbVersion = 'chat-ab-dual-v409';
export type AbMode = 'single' | 'dual';
export type AbTier = 'simple' | 'medium' | 'complex';
export interface AbChoice {
  id: string; prompt: string; tier: AbTier;
  aContent: string; aProvider: string;
  bContent: string; bProvider: string;
  winner: AbMode; createdAt: number;
}
const CHOICES_KEY = 'space-memory-chat-ab-escolhas-v409';
const ON_KEY = 'space-memory-chat-ab-ligado-v409';
/** Mínimo de escolhas no mesmo tipo antes de a preferência mandar. */
export const AB_MIN_CHOICES = 3;

export function isChatAbOn(): boolean {
  try { return localStorage.getItem(ON_KEY) === '1'; } catch { return false; }
}
export function setChatAbOn(on: boolean): void {
  try { localStorage.setItem(ON_KEY, on ? '1' : '0'); } catch {}
}
export function loadAbChoices(): AbChoice[] {
  try { const v = JSON.parse(localStorage.getItem(CHOICES_KEY) || '[]'); return Array.isArray(v) ? v.slice(0, 300) : []; } catch { return []; }
}
/** Regista (ou corrige) a escolha de uma mensagem A/B. */
export function recordAbChoice(choice: AbChoice): AbChoice[] {
  const all = [choice, ...loadAbChoices().filter((c) => c.id !== choice.id)].slice(0, 300);
  try { localStorage.setItem(CHOICES_KEY, JSON.stringify(all)); } catch {}
  return all;
}
export function abScore(tier: AbTier, choices = loadAbChoices()): { single: number; dual: number; total: number } {
  const inTier = choices.filter((c) => c.tier === tier);
  const dual = inTier.filter((c) => c.winner === 'dual').length;
  return { single: inTier.length - dual, dual, total: inTier.length };
}
/**
 * Rota preferida aprendida para este tipo de pergunta, ou null se ainda
 * não há escolhas suficientes / empate (aí manda a regra atual:
 * simples = uma IA, complexa = Dual).
 */
export function preferredAbMode(tier: AbTier, choices = loadAbChoices()): AbMode | null {
  const s = abScore(tier, choices);
  if (s.total < AB_MIN_CHOICES || s.single === s.dual) return null;
  return s.dual > s.single ? 'dual' : 'single';
}
export function abPreferenceNote(tier: AbTier, choices = loadAbChoices()): string {
  const s = abScore(tier, choices);
  const pref = preferredAbMode(tier, choices);
  const label = tier === 'simple' ? 'perguntas simples' : tier === 'medium' ? 'perguntas médias' : 'perguntas complexas';
  if (!s.total) return `Ainda sem escolhas A/B em ${label}.`;
  return pref
    ? `Em ${label} escolheste Dual ${s.dual}× e uma IA ${s.single}× — por defeito uso ${pref === 'dual' ? 'Dual' : 'uma IA'}.`
    : `Em ${label}: Dual ${s.dual}× · uma IA ${s.single}× — faltam escolhas para a preferência mandar (mínimo ${AB_MIN_CHOICES}, sem empate).`;
}
/** Dataset de preferência (chosen/rejected) p/ destilação/treino futuro. */
export function abDatasetJsonl(choices = loadAbChoices()): string {
  return choices.map((c) => JSON.stringify({
    type: 'preferencia_chat_ab_dual', prompt: c.prompt, tier: c.tier,
    chosen_mode: c.winner,
    chosen: c.winner === 'dual' ? c.bContent : c.aContent,
    rejected: c.winner === 'dual' ? c.aContent : c.bContent,
    chosen_provider: c.winner === 'dual' ? c.bProvider : c.aProvider,
    rejected_provider: c.winner === 'dual' ? c.aProvider : c.bProvider,
    source: 'space-memory-validado', licence: 'dados do utilizador, uso proprio',
  })).join('\n');
}
// ab-automatico-v417 + segunda-opiniao-ab-v418: sem botão A/B no chat —
// só quando a pessoa pede («compara duas respostas», «segunda opinião»,
// «A/B»). Pergunta informativa ou negação não dispara (não gasta o dobro).
export function wantsAbFromPrompt(text: string): boolean {
  const t = ` ${text.toLowerCase().trim()} `;
  if (/^\s*(o que é|o que e|como funciona|explica|define)\b/.test(t)) return false;
  if (/\b(não|nao|sem)\s+(quero\s+)?(uma\s+)?(segunda opinião|segunda opiniao|a\/b)\b/.test(t)) return false;
  return /\b(a\/b|compara(r)? (duas |2 )?respostas|duas respostas|duas vers(ões|oes) da resposta|responde de duas maneiras|segunda opinião|segunda opiniao|outra opinião|outra opiniao|duas opiniões|duas opinioes)\b/.test(t);
}
/** Tira o gatilho («segunda opinião:») e deixa a pergunta limpa p/ A e B. */
export function cleanAbPrompt(text: string): string {
  const cleaned = text.trim()
    .replace(/^(por favor[, ]*)?(dá-me|da-me|quero|queria|faz|fazer|compara|comparar)?\s*(uma\s+)?(segunda opinião|segunda opiniao|outra opinião|outra opiniao|duas opiniões|duas opinioes|a\/b|duas respostas)\s*(sobre|de|:|—|-)?\s*/i, '')
    .replace(/^compara(r)?\s+(duas\s+|2\s+)?respostas\s*[:—-]?\s*/i, '')
    .trim();
  return cleaned.length >= 8 && !/^(isto|isso|esse|essa)\b/i.test(cleaned) ? cleaned : text.trim();
}
export function validateChatAbV418(): boolean {
  return wantsAbFromPrompt('segunda opinião: vale a pena comprar isto?')
    && wantsAbFromPrompt('dá-me outra opinião sobre o plano')
    && wantsAbFromPrompt('compara respostas: o que é fotossíntese?')
    && !wantsAbFromPrompt('o que é uma segunda opinião médica?')
    && !wantsAbFromPrompt('não quero segunda opinião, responde direto')
    && !wantsAbFromPrompt('compara gatos e cães')
    && cleanAbPrompt('segunda opinião: vale a pena comprar isto?') === 'vale a pena comprar isto?'
    && cleanAbPrompt('compara duas respostas: o que é fotossíntese?') === 'o que é fotossíntese?';
}
export function validateChatAbV417(): boolean {
  return validateChatAbV418()
    && wantsAbFromPrompt('faz A/B sobre isto')
    && !wantsAbFromPrompt('o que é fotossíntese?');
}
export function validateChatAbV409(): boolean {
  const mk = (id: string, winner: AbMode): AbChoice => ({
    id, prompt: 'o que é fotossíntese?', tier: 'simple',
    aContent: 'resposta uma IA', aProvider: 'A', bContent: 'resposta Dual', bProvider: 'B',
    winner, createdAt: 0,
  });
  const few = [mk('1', 'dual'), mk('2', 'dual')];
  const enough = [...few, mk('3', 'single'), mk('4', 'dual')];
  const jsonl = abDatasetJsonl([mk('9', 'single')]);
  return chatAbVersion.includes('v409')
    && preferredAbMode('simple', few) === null
    && preferredAbMode('simple', enough) === 'dual'
    && preferredAbMode('complex', enough) === null
    && jsonl.includes('"chosen_mode":"single"')
    && jsonl.includes('"chosen":"resposta uma IA"')
    && jsonl.includes('"rejected":"resposta Dual"');
}
