// pesquisa-focada-v469: bibliotecas de pesquisa por assunto. A app
// identifica o domínio (futebol, produto/preço PT, comida, tecnologia,
// viagem) e pesquisa focada nesse domínio com fontes visíveis, em vez
// de pesquisa geral vaga. Foto anexada entra na identificação (visão
// com a chave da pessoa); sem identificação não inventa produto/preço.
import type { WebSource } from '../types/spaceMemory';

export const FOCUSED_V469 = 'pesquisa-focada-v469';

export type TopicDomain = 'futebol' | 'produto-preco' | 'comida' | 'tecnologia' | 'viagem';

export interface FocusedRequest {
  domain: TopicDomain;
  text: string;
  hasImage: boolean;
  needsIdentification: boolean;
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const DOMAIN_WORDS: Record<TopicDomain, RegExp> = {
  futebol: /\b(futebol|equipa|equipas|jogo|jogos|golos|liga|benfica|porto|sporting|braga|resultados?|classificacao)\b/,
  'produto-preco': /\b(preco|quanto custa|custa quanto|comprar|loja|produto|promocao|desconto|mais barato|comparar precos)\b/,
  comida: /\b(receita|ingredientes|comida|cozinhar|prato|menu|restaurante|bolo|sopa|frango|bacalhau)\b/,
  tecnologia: /\b(telemovel|smartphone|computador|portatil|tablet|aplicacao|app|software|gadget|auriculares|consola)\b/,
  viagem: /\b(viagem|voo|voos|hotel|hoteis|comboio|autocarro|ferias|destino|bilhete|bilhetes)\b/,
};

const RESEARCH_INTENT = /\b(pesquisa|procura|quanto custa|preco|onde comprar|compara|comparar|receita|melhor|identifica|o que e isto|que produto|onde fica|horarios?)\b/;

export function classifyTopic(text: string): TopicDomain | null {
  const t = norm(text || '');
  let best: TopicDomain | null = null;
  let bestScore = 0;
  (Object.keys(DOMAIN_WORDS) as TopicDomain[]).forEach((d) => {
    const hits = (t.match(new RegExp(DOMAIN_WORDS[d].source, 'g')) || []).length;
    if (hits > bestScore) { bestScore = hits; best = d; }
  });
  return bestScore > 0 ? best : null;
}

export function parseFocusedRequest(text: string, hasImage: boolean): FocusedRequest | null {
  const t = norm(text || '');
  const domain = classifyTopic(text);
  const vaguePhoto = hasImage && /\b(isto|esta foto|esta imagem|que e|identifica|quanto custa|preco)\b/.test(t);
  if (!RESEARCH_INTENT.test(t) && !vaguePhoto) return null;
  if (!domain && !vaguePhoto) return null;
  return {
    domain: domain ?? 'produto-preco',
    text: text.trim().slice(0, 200),
    hasImage,
    needsIdentification: hasImage,
  };
}

const DOMAIN_QUERY: Record<TopicDomain, string> = {
  futebol: 'resultados recentes estatísticas forma',
  'produto-preco': 'preço Portugal comprar loja €',
  comida: 'receita ingredientes preparação',
  tecnologia: 'especificações preço Portugal comprar',
  viagem: 'preços horários Portugal',
};

export function focusedQuery(req: FocusedRequest, identified?: string): string {
  const base = (identified?.trim() || req.text).slice(0, 140);
  return `${base} ${DOMAIN_QUERY[req.domain]}`;
}

const DOMAIN_LABEL: Record<TopicDomain, string> = {
  futebol: '⚽ Futebol/resultados',
  'produto-preco': '🛒 Produto/preço em Portugal',
  comida: '🍳 Comida/receita',
  tecnologia: '📱 Tecnologia',
  viagem: '✈️ Viagem',
};

export function formatFocusedReply(
  req: FocusedRequest,
  sources: WebSource[],
  identified?: string,
  note?: string,
): string {
  const head = `${DOMAIN_LABEL[req.domain]} — pesquisa focada${identified ? ` sobre **${identified}**` : ''}:`;
  if (!sources.length) {
    return `${head}\n\nNão encontrei fontes fiáveis agora${note ? ` (${note})` : ''} — **não invento preços nem resultados**. Tenta com o nome exato do produto/equipa/prato, ou cola um link e eu leio a fonte contigo.`;
  }
  const lines = sources.slice(0, 5).map((s, i) =>
    `${i + 1}. **${s.title}**${s.snippet ? `\n   ${s.snippet.slice(0, 280)}` : ''}\n   Fonte: ${s.url}${s.date ? ` · ${s.date}` : ''}`);
  const caution = req.domain === 'produto-preco' || req.domain === 'tecnologia'
    ? '\n\nPreço só vale o que a fonte mostra, na data dela — confirma na loja antes de comprar, porque promoções mudam.'
    : '';
  return `${head}\n\n${lines.join('\n\n')}${caution}`;
}

export function validateFocusedV469(): boolean {
  const preco = parseFocusedRequest('quanto custa um telemóvel destes em Portugal?', false);
  const foto = parseFocusedRequest('o que é isto? quanto custa?', true);
  const receita = parseFocusedRequest('pesquisa receita de bacalhau com ingredientes', false);
  const conversa = parseFocusedRequest('Oii, está tudo bem?', false);
  const semFonte = formatFocusedReply(
    { domain: 'produto-preco', text: 'x', hasImage: false, needsIdentification: false }, []);
  return preco?.domain === 'tecnologia' || preco?.domain === 'produto-preco'
    ? receita?.domain === 'comida' && foto?.needsIdentification === true
      && conversa === null
      && semFonte.includes('não invento preços')
      && focusedQuery({ domain: 'produto-preco', text: 'sapatilhas', hasImage: false, needsIdentification: false }).includes('Portugal')
    : false;
}
