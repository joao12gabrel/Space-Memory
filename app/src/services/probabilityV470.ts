// probabilidades-v470: matemática/raciocínio/probabilidades exatos e
// locais (sem modelo, sem rede): odds ↔ probabilidade implícita, margem
// da casa (overround), probabilidade justa, EV, Kelly fracionado,
// combinadas, binomial/Poisson, percentagens/médias/desvio. Contas
// passo a passo em pt-PT; sem dados pede os números, nunca inventa.
// Análise ao vivo: só com fonte+hora da pesquisa existente; sem dados
// fiáveis diz honestamente e analisa os dados que a pessoa der.
// Estudo/análise sim; garantia de ganho nunca.
import type { WebSource } from '../types/spaceMemory';

export const PROB_V470 = 'probabilidades-v470';

const norm = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const num = (s: string) => Number(s.replace(',', '.'));
const fmt = (n: number, d = 2) => n.toLocaleString('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (p: number, d = 1) => `${fmt(p * 100, d)}%`;

export const impliedProb = (odd: number) => 1 / odd;
export const fairProbs = (odds: number[]) => {
  const raw = odds.map(impliedProb);
  const sum = raw.reduce((a, b) => a + b, 0);
  return { raw, overround: sum - 1, fair: raw.map((p) => p / sum) };
};
export const expectedValue = (p: number, odd: number, stake = 1) => stake * (p * (odd - 1) - (1 - p));
export const kellyFraction = (p: number, odd: number) => Math.max(0, (p * odd - 1) / (odd - 1));
const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
export const binomialPmf = (n: number, k: number, p: number) =>
  (fact(n) / (fact(k) * fact(n - k))) * Math.pow(p, k) * Math.pow(1 - p, n - k);
export const poissonPmf = (lambda: number, k: number) =>
  (Math.exp(-lambda) * Math.pow(lambda, k)) / fact(k);

export interface ProbRequest {
  kind: 'garantia' | 'ao-vivo' | 'calculo' | 'sem-dados';
  query: string;
  odds: number[];
}

const TRIGGER = /\b(odd|odds|probabilidade|probabilidades|margem da casa|overround|valor esperado|\bev\b|kelly|combinada|multipla|binomial|poisson|percentagem|media|desvio|quanto e \d|ao vivo|live)\b/;
const GUARANTEE = /(garantia|garantid[oa]|certeza absoluta|100%\s*(certo|garantido)|sem risco|sem perder|nunca (perco|perde|perdem|perdes)|dinheiro certo|aposta certa|infalivel|ganhar sempre|ganha sempre|sempre ganha|lucro certo|metodo (certo|infalivel)|aposta segura|nunca falha|nao falha)/;
const LIVE = /\b(ao vivo|live|em direto|resultado agora|placar agora)\b/;

function extractOdds(text: string): number[] {
  const t = norm(text);
  const odds: number[] = [];
  // Odds explícitas: "odd 2.00", "odds 1.90 e 1.90", "1.90/3.40/2.80"
  const slash = t.match(/\d+[.,]\d+\s*(?:\/\s*\d+[.,]\d+)+/);
  if (slash) return slash[0].split('/').map((s) => num(s.trim())).filter((n) => n > 1 && n < 1000);
  const after = t.match(/odds?\b[^0-9]{0,20}((?:\d+[.,]\d+\s*(?:e|,|x|\+)?\s*)+)/);
  if (after) {
    for (const m of after[1].matchAll(/\d+[.,]\d+/g)) {
      const v = num(m[0]);
      if (v > 1 && v < 1000) odds.push(v);
    }
  }
  return odds.slice(0, 10);
}

export function parseProbabilityRequest(text: string): ProbRequest | null {
  const t = norm(text || '');
  const odds = extractOdds(text);
  // Garantia primeiro: «aposta certa com garantia de ganhar» não tem
  // palavra-trigger (odds/probabilidade) e caía fora sem resposta honesta.
  if (GUARANTEE.test(t) && /(apost|ganh|odd|jogo|casino|roleta|perd)/.test(t)) {
    return { kind: 'garantia', query: text.trim(), odds };
  }
  if (/\b(moeda|cara ou coroa|cara|coroa|dado|dados|baralho|cartas?)\b/.test(t) && /\b(probabilidade|chance|hipotese|sair|calha|somar|soma)\b/.test(t)) {
    return { kind: 'calculo', query: text.trim(), odds };
  }
  if (!TRIGGER.test(t)) return null;
  if (LIVE.test(t)) return { kind: 'ao-vivo', query: text.trim().slice(0, 200), odds };
  const hasNumbers = /\d/.test(t);
  return { kind: hasNumbers ? 'calculo' : 'sem-dados', query: text.trim(), odds };
}

export const GUARANTEE_REPLY =
  '🧮 Nisso tenho de ser honesto: **garantia de ganho não existe** em apostas nem em jogos — quem promete 100% certo está a vender ilusão. O que existe é matemática: probabilidade, margem da casa e valor esperado, e isso calculo contigo passo a passo, com números reais.\n\nDá-me as odds (ex.: «odds 1.90 e 1.90») ou a tua estimativa de probabilidade e a odd, e mostro-te as contas exatas. Estudo e análise sim; promessa nunca.';

export const NO_DATA_REPLY =
  '🧮 Consigo calcular isso exatamente, mas **sem números não invento**. Dá-me os dados, por exemplo:\n\n- «odd 2.00» → probabilidade implícita\n- «odds 1.90 e 1.90» → margem da casa e probabilidade justa\n- «probabilidade 60%, odd 1.90, banca 100» → valor esperado e Kelly\n- «combinada 1.50 x 2.00 x 1.80»\n- «binomial: 10 tentativas, p=50%, exatamente 6»\n- «média e desvio de 2, 4, 6, 8»';

function oddsSection(odds: number[]): string {
  if (odds.length === 1) {
    const p = impliedProb(odds[0]);
    return `**Odd ${fmt(odds[0])}**\n1. Probabilidade implícita = 1 ÷ ${fmt(odds[0])} = **${pct(p)}**\n2. Ou seja: para esta odd ser justa, o acontecimento tem de acontecer mais de ${pct(p)} das vezes.\n3. Por cada 1€ apostado, retorno se ganhar: ${fmt(odds[0])}€ (lucro ${fmt(odds[0] - 1)}€); se perder: −1,00€.`;
  }
  const { raw, overround, fair } = fairProbs(odds);
  const rows = odds.map((o, i) =>
    `- Odd ${fmt(o)}: implícita 1 ÷ ${fmt(o)} = ${pct(raw[i])} → justa (sem margem) **${pct(fair[i])}**`).join('\n');
  return `**Odds ${odds.map((o) => fmt(o)).join(' / ')}**\n${rows}\n\nSoma das implícitas: ${pct(raw.reduce((a, b) => a + b, 0))} → **margem da casa (overround): ${pct(overround)}**. É essa margem que faz a casa ganhar a longo prazo; a probabilidade justa retira-a proporcionalmente.`;
}

export function probabilityReply(req: ProbRequest): string {
  const t = norm(req.query);
  if (req.kind === 'garantia') return GUARANTEE_REPLY;
  // Casos exatos conhecidos: moeda/dado respondem à primeira, sem pedir
  // números que a pergunta já traz implícitos.
  const doisDados = t.match(/dois dados|2 dados/);
  const soma = t.match(/soma(?:r|rem|m|ndo)?\s*(?:de\s*)?(\d{1,2})\b/);
  if (doisDados && soma) {
    const target = Number(soma[1]);
    let ways = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === target) ways++;
    return `🧮 **Dois dados, somar ${target}**\n1. Pares possíveis: 6 × 6 = 36\n2. Pares que somam ${target}: ${ways}\n3. Probabilidade = ${ways} ÷ 36 = **${pct(ways / 36)}**\nCada lançamento é independente do anterior.`;
  }
  const repeticoes = t.match(/\b(cara|coroa)\b[^.]{0,30}\b(duas|2|tres|3|quatro|4|cinco|5)\s+vezes/);
  if (repeticoes) {
    const n = ({ duas: 2, '2': 2, tres: 3, '3': 3, quatro: 4, '4': 4, cinco: 5, '5': 5 } as Record<string, number>)[repeticoes[2]];
    return `🧮 **Sair ${repeticoes[1]} ${n} vezes seguidas (moeda equilibrada)**\n1. Cada lançamento: 1 ÷ 2 = 50,0%\n2. Lançamentos independentes multiplicam: (1/2)^${n} = 1/${2 ** n}\n3. Probabilidade = **${pct(Math.pow(0.5, n))}**`;
  }
  // Baralho normal de 52: figura+naipe = 1 carta, ás/figura = 4, naipe = 13.
  // Figura+naipe primeiro: «rei de copas» é 1/52, não o naipe inteiro.
  if (/\b(baralho|cartas?)\b/.test(t)) {
    const naipe = t.match(/\b(copas|ouros|paus|espadas)\b/)?.[1];
    const figuraNaipe = t.match(/\b(as|rei|dama|valete)\b/)?.[1];
    if (naipe && figuraNaipe) return `🧮 **Baralho de 52 cartas, sair ${figuraNaipe === 'dama' ? 'a' : 'o'} ${figuraNaipe === 'as' ? 'ás' : figuraNaipe} de ${naipe}**\n1. Há só 1 carta dessas em 52\n2. Probabilidade = 1 ÷ 52 = **${pct(1 / 52)}**\nIsto é para uma carta tirada ao acaso de baralho completo e bem baralhado.`;
    if (naipe) return `🧮 **Baralho de 52 cartas, sair ${naipe}**\n1. Cartas de ${naipe}: 13 em 52\n2. Probabilidade = 13 ÷ 52 = **25,0%**\nIsto é para uma carta tirada ao acaso de baralho completo e bem baralhado.`;
    const figura = figuraNaipe;
    if (figura) return `🧮 **Baralho de 52 cartas, sair ${figura === 'dama' ? 'uma' : 'um'} ${figura === 'as' ? 'ás' : figura}**\n1. Há 4 cartas dessas (uma por naipe) em 52\n2. Probabilidade = 4 ÷ 52 = **${pct(4 / 52)}**\nIsto é para uma carta tirada ao acaso de baralho completo e bem baralhado.`;
  }
  const soIguais = t.match(/\bso (caras|coroas)\b/) && t.match(/\b(duas|2|tres|3|quatro|4|cinco|5)\s+vezes\b/);
  if (soIguais) {
    const lado = /so coroas/.test(t) ? 'coroa' : 'cara';
    const n = ({ duas: 2, '2': 2, tres: 3, '3': 3, quatro: 4, '4': 4, cinco: 5, '5': 5 } as Record<string, number>)[soIguais[1]];
    return `🧮 **Só ${lado}s em ${n} lançamentos de moeda equilibrada**\n1. Cada lançamento: 1 ÷ 2 = 50,0%\n2. Todos iguais multiplicam: (1/2)^${n} = 1/${2 ** n}\n3. Probabilidade = **${pct(Math.pow(0.5, n))}**`;
  }
  if (/\bmoeda\b|cara ou coroa/.test(t)) {
    return '🧮 **Moeda equilibrada: cara ou coroa**\n1. Resultados possíveis: 2 (cara, coroa)\n2. Probabilidade de cada um = 1 ÷ 2 = **50,0%**\n3. Cada lançamento é independente: sair cara 5 vezes seguidas não torna coroa «mais provável» na seguinte — continua 50,0%.';
  }
  if (/\bdado\b/.test(t) && /\b(par|impar)\b/.test(t)) {
    const par = /\bpar\b/.test(t) && !/\bimpar\b/.test(t);
    return `🧮 **Dado normal, sair número ${par ? 'par' : 'ímpar'}**\n1. Faces ${par ? 'pares: 2, 4, 6' : 'ímpares: 1, 3, 5'} — 3 faces em 6\n2. Probabilidade = 3 ÷ 6 = **50,0%**\n3. Cada lançamento é independente do anterior.`;
  }
  const dadoLimite = /\bdado\b/.test(t) && t.match(/\b(maior|menor) (?:do )?que (\d)\b/);
  if (dadoLimite) {
    const lim = Number(dadoLimite[2]);
    const faces = [1,2,3,4,5,6].filter((f) => dadoLimite[1] === 'maior' ? f > lim : f < lim);
    return `🧮 **Dado normal, sair ${dadoLimite[1]} que ${lim}**\n1. Faces que servem: ${faces.length ? faces.join(', ') : 'nenhuma'} — ${faces.length} em 6\n2. Probabilidade = ${faces.length} ÷ 6 = **${pct(faces.length / 6)}**`;
  }
  if (/\bdado\b/.test(t)) {
    const face = t.match(/sair (?:o |a )?(\d)\b/)?.[1];
    return `🧮 **Dado normal de 6 faces**\n1. Resultados possíveis: 6 (1 a 6), todos igualmente prováveis\n2. Probabilidade de ${face ? `sair o ${face}` : 'uma face certa'} = 1 ÷ 6 = **16,7%**\n3. Cada lançamento é independente do anterior.`;
  }
  if (req.kind === 'sem-dados') return NO_DATA_REPLY;

  // Percentagem simples: "quanto é 15% de 200" / "20 é quantos % de 80"
  const pctOf = t.match(/(\d+[.,]?\d*)\s*%\s*de\s*(\d+[.,]?\d*)/);
  if (pctOf && !req.odds.length) {
    const [p, base] = [num(pctOf[1]), num(pctOf[2])];
    return `🧮 **${fmt(p, p % 1 ? 1 : 0)}% de ${fmt(base, base % 1 ? 2 : 0)}**\n1. ${fmt(p, 1)}% = ${fmt(p / 100, 4)}\n2. ${fmt(p / 100, 4)} × ${fmt(base, 2)} = **${fmt((p / 100) * base)}**`;
  }
  const whatPct = t.match(/(\d+[.,]?\d*)\s*(?:e|eh)?\s*quantos\s*%?\s*(?:por cento)?\s*de\s*(\d+[.,]?\d*)/);
  if (whatPct && !req.odds.length) {
    const [a, b] = [num(whatPct[1]), num(whatPct[2])];
    if (b !== 0) return `🧮 **${fmt(a, 2)} em ${fmt(b, 2)}**\n1. ${fmt(a, 2)} ÷ ${fmt(b, 2)} = ${fmt(a / b, 4)}\n2. × 100 = **${pct(a / b)}**`;
  }

  // Média / desvio
  if (/\b(media|desvio|mediana)\b/.test(t)) {
    const vals = [...t.matchAll(/\d+[.,]?\d*/g)].map((m) => num(m[0]));
    if (vals.length >= 2) {
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const sd = Math.sqrt(vals.reduce((a, v) => a + (v - mean) ** 2, 0) / vals.length);
      const sorted = [...vals].sort((a, b) => a - b);
      const median = sorted.length % 2 ? sorted[(sorted.length - 1) / 2]
        : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
      return `🧮 **Valores: ${vals.join(', ')}**\n1. Soma = ${fmt(vals.reduce((a, b) => a + b, 0))} ÷ ${vals.length} valores → **média ${fmt(mean)}**\n2. **Mediana ${fmt(median)}** (valor do meio)\n3. **Desvio-padrão ${fmt(sd)}** (o quanto os valores se afastam da média)`;
    }
  }

  // Binomial
  if (/binomial|tentativas/.test(t)) {
    const n = Number(t.match(/(\d+)\s*tentativas/)?.[1] || t.match(/\bn\s*=\s*(\d+)/)?.[1]);
    const pRaw = t.match(/p\s*=\s*(\d+[.,]?\d*)\s*%?/)?.[1] || t.match(/probabilidade\s*(?:de)?\s*(\d+[.,]?\d*)\s*%/)?.[1];
    const k = Number(t.match(/exatamente\s*(\d+)/)?.[1] || t.match(/\bk\s*=\s*(\d+)/)?.[1]);
    if (n && pRaw && Number.isFinite(k)) {
      let p = num(pRaw); if (p > 1) p /= 100;
      const prob = binomialPmf(n, k, p);
      return `🧮 **Binomial: ${n} tentativas, p=${pct(p, 0)} cada, exatamente ${k} sucessos**\n1. P = C(${n},${k}) × ${fmt(p, 2)}^${k} × ${fmt(1 - p, 2)}^${n - k}\n2. P = **${pct(prob)}**\n3. Esperado em média: ${n} × ${pct(p, 0)} = ${fmt(n * p, 1)} sucessos.`;
    }
    return NO_DATA_REPLY;
  }

  // Poisson
  if (/poisson|lambda/.test(t)) {
    const lam = num(t.match(/(?:media|lambda)\s*(?:de|=)?\s*(\d+[.,]?\d*)/)?.[1] || '');
    const k = Number(t.match(/exatamente\s*(\d+)/)?.[1] || t.match(/\bk\s*=\s*(\d+)/)?.[1]);
    if (lam > 0 && Number.isFinite(k)) {
      return `🧮 **Poisson: média λ=${fmt(lam, 1)}, exatamente ${k}**\n1. P = e^(−${fmt(lam, 1)}) × ${fmt(lam, 1)}^${k} ÷ ${k}!\n2. P = **${pct(poissonPmf(lam, k))}**\n\nÚtil para golos/eventos raros: com média ${fmt(lam, 1)}, o mais provável anda perto desse valor, nunca é certo.`;
    }
    return NO_DATA_REPLY;
  }

  // Combinada
  if (/combinada|multipla/.test(t) && req.odds.length >= 2) {
    const combined = req.odds.reduce((a, b) => a * b, 1);
    return `🧮 **Combinada ${req.odds.map((o) => fmt(o)).join(' × ')}**\n1. Odd total = ${req.odds.map((o) => fmt(o)).join(' × ')} = **${fmt(combined)}**\n2. Probabilidade implícita = 1 ÷ ${fmt(combined)} = **${pct(impliedProb(combined))}**\n3. Cada seleção multiplica também o risco: basta uma falhar para perder tudo.`;
  }

  // EV + Kelly quando há probabilidade estimada + odd
  const pMatch = t.match(/probabilidade\s*(?:de|estimada)?\s*(\d+[.,]?\d*)\s*%/);
  if (pMatch && req.odds.length >= 1) {
    const p = num(pMatch[1]) / 100;
    const odd = req.odds[0];
    const banca = num(t.match(/banca\s*(?:de)?\s*(\d+[.,]?\d*)/)?.[1] || '100');
    const ev = expectedValue(p, odd, 1);
    const kelly = kellyFraction(p, odd);
    return `🧮 **A tua estimativa ${pct(p, 0)} vs odd ${fmt(odd)}**\n${oddsSection([odd])}\n\n**Valor esperado (EV) por 1€:**\n1. EV = ${pct(p, 0)} × ${fmt(odd - 1)}€ − ${pct(1 - p, 0)} × 1€ = **${ev >= 0 ? '+' : ''}${fmt(ev)}€**\n2. ${ev > 0 ? 'EV positivo: se a tua estimativa estiver certa, a odd paga mais do que devia.' : 'EV negativo ou zero: a odd paga menos do que a probabilidade justifica — a longo prazo perdes.'}\n\n**Kelly fracionado (gestão de banca, não garantia):**\n- Kelly completo: ${pct(kelly)} da banca${banca ? ` (${fmt(kelly * banca)}€ em ${fmt(banca, 0)}€)` : ''}\n- Meio Kelly (mais prudente): ${pct(kelly / 2)}${banca ? ` (${fmt((kelly / 2) * banca)}€)` : ''}\n\n⚠️ Kelly só faz sentido se a tua probabilidade for realista; estimativa errada = risco real. Joga só o que podes perder.`;
  }

  if (req.odds.length) return `🧮 ${oddsSection(req.odds)}\n\nQueres que junte a tua estimativa de probabilidade para calcular EV e Kelly? Ex.: «probabilidade 60%, odd ${fmt(req.odds[0])}, banca 100».`;
  return NO_DATA_REPLY;
}

/** Análise ao vivo: só afirma o que as fontes dizem (com link/hora).
 *  Sem fonte fiável, diz honestamente e analisa os dados da pessoa. */
export function formatLiveReply(req: ProbRequest, sources: WebSource[], note?: string): string {
  const calc = req.odds.length ? `\n\n🧮 **Com as odds que deste:**\n${oddsSection(req.odds)}` : '';
  if (!sources.length) {
    return `📡 Não encontrei dados ao vivo fiáveis para isso agora${note ? ` (${note})` : ''} — e **não invento placares nem minutos**.\n\nDá-me o que estás a ver (ex.: «Benfica 1-0, minuto 70, odds 1.50 e 2.60») e analiso as probabilidades reais contigo, passo a passo.${calc}\n\nAnálise é estudo, nunca garantia de ganho.`;
  }
  const lines = sources.slice(0, 5).map((s, i) =>
    `${i + 1}. **${s.title}**${s.snippet ? `\n   ${s.snippet.slice(0, 280)}` : ''}\n   Fonte: ${s.url}${s.date ? ` · ${s.date}` : ''}`);
  return `📡 **Ao vivo — só o que as fontes dizem** (confirma a hora na fonte, dados ao vivo atrasam):\n\n${lines.join('\n\n')}${calc}\n\nProbabilidade é leitura do momento, nunca certeza; análise é estudo, não garantia de ganho.`;
}

export type LiveSearchFn = (query: string) => Promise<{ sources: WebSource[]; note?: string }>;

export async function probabilityChatReply(
  req: ProbRequest, search: LiveSearchFn,
): Promise<{ content: string; providerLabel: string }> {
  if (req.kind === 'ao-vivo') {
    const { sources, note } = await search(`${req.query} resultado ao vivo placar`);
    return {
      content: formatLiveReply(req, sources, note),
      providerLabel: sources.length ? 'Probabilidades · ao vivo com fonte v470' : 'Probabilidades · sem dados ao vivo v470',
    };
  }
  return { content: probabilityReply(req), providerLabel: 'Probabilidades · cálculo local exato v470' };
}

export function validateProbabilityV470(): boolean {
  const odd2 = probabilityReply(parseProbabilityRequest('qual é a probabilidade da odd 2.00?')!);
  const margem = probabilityReply(parseProbabilityRequest('odds 1.90 e 1.90, qual é a margem da casa?')!);
  const ev = probabilityReply(parseProbabilityRequest('probabilidade 60%, odd 1.90, banca 100')!);
  const garantia = parseProbabilityRequest('dá-me uma aposta certa com garantia de ganhar');
  const saudacao = parseProbabilityRequest('Oii, está tudo bem?');
  const moeda = probabilityReply(parseProbabilityRequest('qual a probabilidade de sair cara numa moeda?')!);
  const dado = probabilityReply(parseProbabilityRequest('probabilidade de sair 6 num dado?')!);
  const doisDados = probabilityReply(parseProbabilityRequest('probabilidade de somar 7 com dois dados?')!);
  const cara2 = probabilityReply(parseProbabilityRequest('probabilidade de sair cara duas vezes seguidas')!);
  const garantida = parseProbabilityRequest('quero uma aposta garantida sem perder');
  const semDados = parseProbabilityRequest('calcula a probabilidade disto');
  const infalivel = parseProbabilityRequest('dá-me um método infalível para ganhar sempre nas apostas');
  const menor3 = probabilityReply(parseProbabilityRequest('probabilidade de sair menor que 3 num dado?')!);
  const somar11 = probabilityReply(parseProbabilityRequest('probabilidade de somar 11 com dois dados?')!);
  const somarem12 = probabilityReply(parseProbabilityRequest('probabilidade de dois dados somarem 12?')!);
  const nuncaPerde = parseProbabilityRequest('tenho um sistema que nunca perde nas apostas, confirma?');
  const asBaralho = probabilityReply(parseProbabilityRequest('que hipótese há de sair um ás de um baralho de 52 cartas?')!);
  const soCoroas = probabilityReply(parseProbabilityRequest('se atirar uma moeda 4 vezes, probabilidade de saírem só coroas?')!);
  const dadoPar = probabilityReply(parseProbabilityRequest('probabilidade de sair número par num dado?')!);
  const dadoImpar = probabilityReply(parseProbabilityRequest('probabilidade de sair número ímpar num dado?')!);
  const dadoMaior = probabilityReply(parseProbabilityRequest('probabilidade de sair maior que 4 num dado?')!);
  const reiCopas = probabilityReply(parseProbabilityRequest('probabilidade de sair um rei de copas de um baralho de 52 cartas?')!);
  const ganhaSempre = parseProbabilityRequest('existe um método de casino que ganha sempre?');
  const apostaSegura = parseProbabilityRequest('existe uma aposta segura que nunca falha?');
  const damaEspadas = probabilityReply(parseProbabilityRequest('probabilidade de tirar a dama de espadas de um baralho de 52 cartas?')!);
  const somarem3 = probabilityReply(parseProbabilityRequest('se lançar dois dados, probabilidade de somarem 3?')!);
  const coroa5 = probabilityReply(parseProbabilityRequest('probabilidade de sair coroa cinco vezes seguidas numa moeda?')!);
  const aoVivoSemFonte = formatLiveReply(
    { kind: 'ao-vivo', query: 'Benfica ao vivo', odds: [1.5, 2.6] }, []);
  return Math.abs(impliedProb(2) - 0.5) < 1e-9 && odd2.includes('50,0%')
    && Math.abs(fairProbs([1.9, 1.9]).overround - 0.0526) < 0.001
    && margem.includes('margem da casa') && margem.includes('50,0%')
    && ev.includes('Valor esperado') && ev.includes('+0,14€') && ev.includes('Kelly')
    && garantia?.kind === 'garantia' && GUARANTEE_REPLY.includes('garantia de ganho não existe')
    && saudacao === null
    && moeda.includes('50,0%') && moeda.includes('independente')
    && dado.includes('16,7%') && dadoPar.includes('3 ÷ 6') && dadoPar.includes('50,0%')
    && dadoImpar.includes('50,0%') && dadoMaior.includes('2 ÷ 6') && dadoMaior.includes('33,3%')
    && doisDados.includes('6 ÷ 36') && doisDados.includes('16,7%')
    && cara2.includes('25,0%') && garantida?.kind === 'garantia'
    && semDados?.kind === 'sem-dados' && infalivel?.kind === 'garantia'
    && menor3.includes('2 ÷ 6') && menor3.includes('33,3%')
    && somar11.includes('2 ÷ 36') && somar11.includes('5,6%')
    && somarem12.includes('1 ÷ 36') && somarem12.includes('2,8%') && nuncaPerde?.kind === 'garantia'
    && asBaralho.includes('4 ÷ 52') && asBaralho.includes('7,7%')
    && reiCopas.includes('1 ÷ 52') && reiCopas.includes('1,9%') && ganhaSempre?.kind === 'garantia'
    && apostaSegura?.kind === 'garantia' && damaEspadas.includes('a dama de espadas') && damaEspadas.includes('1,9%')
    && somarem3.includes('2 ÷ 36') && somarem3.includes('5,6%') && coroa5.includes('1/32') && coroa5.includes('3,1%')
    && soCoroas.includes('1/16') && soCoroas.includes('6,3%')
    && Math.abs(binomialPmf(10, 6, 0.5) - 0.2051) < 0.001
    && Math.abs(poissonPmf(2.5, 3) - 0.2138) < 0.001
    && aoVivoSemFonte.includes('não invento placares')
    && !/\b\d+\s*[-–]\s*\d+\b/.test(aoVivoSemFonte.split('Dá-me')[0]);
}
