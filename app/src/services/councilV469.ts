// modo-validar-v469: conselho leve de 3 olhares (céptico, prático,
// especialista) + simulação leve de perfis (termómetro, não oráculo),
// inspirado em enxames de agentes mas na nossa versão leve e gratuita.
// Só em «valida isto»/pedidos complexos — conversa simples continua
// rápida, sem conselho. Sem modelo disponível: checklist local rotulada,
// nunca fingir que três IAs falaram.

export const COUNCIL_V469 = 'modo-validar-v469';

export interface CouncilRequest {
  idea: string;
  simulate: boolean;
  profiles: number;
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const TRIGGER = /\b(valida isto|validar isto|valida(r)? (esta |a )?ideia|modo validar|avalia(r)? (esta |a )?ideia|o que achas (desta|da) ideia|conselho|simula|simulacao de perfis|testa (esta |a )?(ideia|preco|titulo)|testa isto|o que acham|critica (esta|a) (ideia|resposta)|passa (esta|a) ideia pelo validar|poe (esta|a) ideia a prova|por (esta|a) ideia a prova|(tres|3) olhares (sobre|para)|olhares sobre (esta|a) ideia|opiniao de (varios|varias|diferentes) (lados|angulos|perspetivas)|varios lados sobre|mete (esta|a) ideia a prova|(varios|diferentes) pontos de vista (sobre|de)|pontos de vista sobre (esta|a) ideia|(varias|diferentes) (perspetivas|perspectivas|vozes)|perspetivas em cima da mesa|pros e contras de (varias|diferentes) vozes|debate de ideias( sobre)?|(varias|diferentes) cabecas( pensantes)?|opiniao (a|de) (varias|diferentes) cabecas)\b/;

export function parseCouncilRequest(text: string): CouncilRequest | null {
  const t = norm(text || '');
  if (!TRIGGER.test(t)) return null;
  const after = text.split(/[:\-–]\s+/).slice(1).join(': ').trim();
  const idea = (after.length >= 8 ? after : text).slice(0, 600);
  const pm = t.match(/(\d{2})\s*perfis/);
  const profiles = pm ? Math.max(20, Math.min(50, Number(pm[1]))) : 30;
  return { idea, simulate: /simula|perfis|testa/.test(t), profiles };
}

export interface CouncilVoice { role: string; text: string }

export function formatCouncilReply(idea: string, voices: CouncilVoice[], simulation?: string): string {
  const lines = voices.map((v) => `**${v.role}:** ${v.text.trim()}`);
  return `🧭 **Modo Validar** — conselho de ${voices.length} olhares sobre: «${idea.slice(0, 160)}»\n\n${lines.join('\n\n')}${simulation ? `\n\n${simulation}` : ''}\n\nIsto é crítica para melhorar, não uma garantia — a decisão final é tua.`;
}

/** Termómetro local de perfis: segmentos com motivos típicos a reagir a
 *  sinais da ideia (preço, clareza, novidade). Estimativa rotulada —
 *  não é inquérito real nem oráculo. */
export function simulateProfiles(idea: string, profiles: number): string {
  const t = norm(idea);
  const price = t.match(/(\d+(?:[.,]\d+)?)\s*(€|euros)/);
  const priceVal = price ? Number(price[1].replace(',', '.')) : null;
  const segments = [
    { name: 'Poupador', weight: 0.3, react: () => priceVal === null ? 'sem preço claro, hesito' : priceVal > 20 ? `€${priceVal} é muito para testar` : `€${priceVal} dá para experimentar` },
    { name: 'Curioso', weight: 0.25, react: () => /novo|diferente|primeiro/.test(t) ? 'a novidade chama-me' : 'preciso de ver o que tem de diferente' },
    { name: 'Prático', weight: 0.25, react: () => idea.length > 180 ? 'explicação longa, perdi-me' : 'percebi rápido para que serve' },
    { name: 'Céptico', weight: 0.2, react: () => /garantido|certeza|melhor do mundo/.test(t) ? 'promessas grandes afastam-me' : 'quero prova antes de pagar' },
  ];
  let score = 50;
  if (priceVal !== null) score += priceVal <= 6 ? 14 : priceVal <= 15 ? 6 : priceVal > 30 ? -14 : -6;
  if (/novo|diferente|primeiro|gratis|grátis/.test(t)) score += 8;
  if (/garantido|certeza/.test(t)) score -= 10;
  if (idea.length < 40) score -= 6;
  score = Math.max(5, Math.min(95, score));
  const rows = segments.map((s) => {
    const n = Math.round(profiles * s.weight);
    return `• **${s.name}** (≈${n} perfis): «${s.react()}»`;
  });
  return `🌡️ **Termómetro de ${profiles} perfis simulados** (estimativa local, não inquérito real nem oráculo): interesse ≈ **${score}/100**\n${rows.join('\n')}\nLê os motivos, não só o número: é aí que está o que melhorar.`;
}

export const LOCAL_CHECKLIST: CouncilVoice[] = [
  { role: '🔍 Céptico (checklist local)', text: 'Sem modelo disponível agora, deixo as perguntas: que prova tens? O que pode correr mal? Quem já faz isto?' },
  { role: '🛠️ Prático (checklist local)', text: 'Qual é o próximo passo mais pequeno e barato para testar esta semana, no telemóvel?' },
  { role: '🎓 Especialista (checklist local)', text: 'Compara com 2-3 referências reais com fonte antes de decidir preço/formato.' },
];

export function validateCouncilV469(): boolean {
  const valida = parseCouncilRequest('valida isto: app de imagens a 6€/mês para criadores');
  const simula = parseCouncilRequest('simula 40 perfis para testar o preço: 6€ por mês, novo e simples');
  const simples = parseCouncilRequest('Oii, tudo bem?');
  const ideiaNatural = parseCouncilRequest('valida esta ideia: vender fotos impressas na feira');
  const modoValidar = parseCouncilRequest('modo validar: vender fotos impressas');
  const avalia = parseCouncilRequest('avalia esta ideia: vender fotos impressas');
  const bilhete = parseCouncilRequest('valida o meu bilhete de identidade');
  const peloValidar = parseCouncilRequest('passa esta ideia pelo validar: app de fotos a 3 euros');
  const aProva = parseCouncilRequest('põe esta ideia à prova: vender postais');
  const passe = parseCouncilRequest('valida o meu passe de autocarro');
  const tresOlhares = parseCouncilRequest('quero três olhares sobre esta ideia: app de postais');
  const metro = parseCouncilRequest('valida o bilhete do metro');
  const variosLados = parseCouncilRequest('quero a opinião de vários lados sobre abrir uma loja de bicicletas');
  const meteProva = parseCouncilRequest('mete esta ideia à prova com vários pontos de vista: abrir uma banca no mercado');
  const perspetivas = parseCouncilRequest('põe várias perspetivas em cima da mesa sobre eu abrir um canal de culinária');
  const variasVozes = parseCouncilRequest('quero ouvir prós e contras de várias vozes antes de decidir');
  const senha = parseCouncilRequest('podes validar a minha senha do autocarro?');
  const debate = parseCouncilRequest('quero um debate de ideias sobre trocar de emprego');
  const cabecas = parseCouncilRequest('pede opinião a várias cabeças pensantes sobre o meu plano');
  const bilheteValido = parseCouncilRequest('confirma se o meu bilhete de autocarro está válido');
  const sim = simulateProfiles('app nova a 6€ por mês', 30);
  const reply = formatCouncilReply('ideia', LOCAL_CHECKLIST, sim);
  return !!valida && valida.idea.includes('6€')
    && !!simula && simula.simulate && simula.profiles === 40
    && simples === null
    && !!ideiaNatural && ideiaNatural.idea.includes('fotos impressas')
    && !!modoValidar && !!avalia && bilhete === null && passe === null
    && !!peloValidar && peloValidar.idea.includes('app de fotos') && !!aProva
    && !!tresOlhares && tresOlhares.idea.includes('postais') && metro === null
    && !!variosLados && variosLados.idea.includes('bicicletas')
    && !!meteProva && meteProva.idea.includes('banca no mercado')
    && !!perspetivas && !!variasVozes && senha === null && !!debate && !!cabecas && bilheteValido === null
    && sim.includes('Termómetro')
    && sim.includes('não inquérito real')
    && reply.includes('Céptico') && reply.includes('decisão final é tua');
}
