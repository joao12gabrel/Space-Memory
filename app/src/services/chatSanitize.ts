import { redactSecrets } from './securityAudit'; // fluxo-mensagem-formatacao-sem-fugas-v240
// v136: saneamento do chat. Modelos por vezes devolvem a chamada interna
// de ferramenta como texto ({"tool":"search",...}), mensagens de erro
// antigas poluíam o histórico/contexto e o wrapper de citação fazia a
// qualidade pedir esclarecimento sobre o próprio erro. Nada disto pode
// voltar a aparecer nem a alimentar o próximo pedido.

const TOOL_JSON_RE = /\{\s*"(?:tool|function|name)"\s*:\s*"(?:search|web_search|pesquisa|browser_search)"[\s\S]*?\}\s*\}?/gi;

export function extractToolSearchQuery(text: string): string | null {
  const raw = text || '';
  // JSON completo ou quase: procura "query": "..." dentro de um objeto tool.
  if (!/"(?:tool|function|name)"\s*:\s*"(?:search|web_search|pesquisa|browser_search)"/i.test(raw)) return null;
  const m = raw.match(/"query"\s*:\s*"((?:\\.|[^"\\])*)"/i);
  if (!m) return '';
  try { return JSON.parse(`"${m[1]}"`); } catch { return m[1]; }
}

export function stripBrokenImageMarkdown(text: string): string {
  // chat-imagem-obrigatoria-v428: modelo a fingir imagem devolvia
  // «!Homem simples» / ![alt] sem URL — nunca mostrar markdown quebrado.
  return (text || '')
    .replace(/!\[[^\]]*\]\(\s*\)/g, ' ')
    .replace(/!\[([^\]]*)\](?!\()/g, ' ')
    .replace(/^![A-ZÀ-Ú][^\n.!?]{0,80}$/gm, ' ');
}
export function validateStripBrokenImageMarkdownV428(): boolean {
  const out = stripBrokenImageMarkdown('Aqui está.\n!Homem simples\n![gato]\n![ok](https://x/y.png)');
  return !out.includes('!Homem') && !out.includes('![gato]') && out.includes('![ok](https://x/y.png)');
}
export function stripToolCallLeaks(text: string): string {
  return stripBrokenImageMarkdown(redactSecrets(text || ''))
    .replace(/```(?:json)?\s*\{\s*"(?:tool|function|name)"[\s\S]*?```/gi, ' ')
    .replace(TOOL_JSON_RE, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function isToolCallOnly(text: string): boolean {
  const raw = (text || '').trim();
  if (!raw) return false;
  return extractToolSearchQuery(raw) !== null && stripToolCallLeaks(raw).length < 24;
}

export function isChatErrorContent(content: string, providerLabel?: string): boolean {
  if (/^erro\b/i.test((providerLabel || '').trim())) return true;
  const c = (content || '').trim();
  return /^não consegui obter resposta de um modelo real/i.test(c)
    || /^resposta interrompida a teu pedido/i.test(c)
    || /^nenhum modelo real respondeu agora/i.test(c);
}

/** Extrai só o texto real do utilizador de um wrapper de citação antigo. */
export function cleanQuotedPrompt(prompt: string): string {
  const raw = (prompt || '').trim();
  const m = raw.match(/^\[O utilizador está a responder\/citar esta mensagem anterior[^\]]*\][\s\S]*?\n\n([\s\S]*)$/i);
  return (m ? m[1] : raw).trim();
}

export function isFollowUpPrompt(prompt: string): boolean {
  const p = cleanQuotedPrompt(prompt).toLowerCase();
  return /^(podes?|consegues?|quero|d[áa]-me|mostra|explica|continua|segue|e\b|mais\b)/.test(p)
    && /(mais detalhes|detalhe|continua|continuar|explica melhor|desenvolve|aprofunda|e depois|e o resto|resume|exemplo)/.test(p)
    || /^(continua|mais detalhes|explica melhor|desenvolve|aprofunda)[.!? ]*$/i.test(p);
}

/** Limpa uma mensagem do histórico antes de a enviar a qualquer modelo. */
export function cleanHistoryContent(content: string): string {
  let c = redactSecrets(stripToolCallLeaks(content || '')); // v240 segredos nunca voltam ao modelo
  // Notas internas Dual/sandbox no fim não são contexto útil e faziam o
  // modelo repetir o formato/notas da resposta anterior.
  c = c.split(/\n---\n(?=.*(?:Dual|sandbox|Código testado|Versão fundida))/i)[0];
  c = c.replace(/\n*🤝 Dual:[\s\S]*$/i, '').trim();
  return c;
}

function tokenSet(text: string): Set<string> {
  return new Set((text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]{3,}/g) || []));
}

/** Similaridade Jaccard 0..1 para detetar resposta repetida em follow-ups. */
export function answerSimilarity(a: string, b: string): number {
  const A = tokenSet(cleanHistoryContent(a));
  const B = tokenSet(cleanHistoryContent(b));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  return inter / (A.size + B.size - inter);
}

// coerencia-chat-v408 v408 coerência: resposta que não tem nada a ver com o pedido, resíduo
// de jogo fora de contexto ou repetição da anterior nunca passa sem
// reescrita por modelo real (nunca resposta enlatada local).
const STOP = new Set('para como qual quais quando onde porque por que quem isso isto aquilo esse essa este esta aquele aquela mais menos muito pouco pode podes consegue consegues quero fazer faz diz explica mostra conta sobre entre depois antes agora hoje aqui ali tambem nao sim uma uns umas dos das pelo pela pelos pelas com sem que os as ao aos na no nas nos de do da em e o a'.split(' '));
const GAME_LEAK = /\b(hud|spawn|npc|voxel|minecraft|boss final|barra de vida|estúdio 3d|jogo 3d)\b/i;
export function coherenceIssues(prompt: string, answer: string, previous = ''): string[] {
  const p = cleanQuotedPrompt(prompt || '');
  const a = stripToolCallLeaks(answer || '');
  const issues: string[] = [];
  if (!a) return ['resposta vazia'];
  if (isChatErrorContent(a)) return issues;
  if (GAME_LEAK.test(a) && !/\b(jogo|game|snake|cobra|minecraft|voxel|hud|npc)\b/i.test(p)) issues.push('resíduo de jogo fora do tema pedido');
  const pTokens = [...tokenSet(p)].filter((t) => !STOP.has(t) && t.length >= 4);
  const aTokens = tokenSet(a);
  const isShortOrFollow = pTokens.length < 3 || isFollowUpPrompt(p) || /^(olá|ola|oi|bom dia|boa tarde|boa noite|obrigado|ok|sim|não|nao)\b/i.test(p.trim());
  const isCode = /```/.test(a);
  if (!isShortOrFollow && !isCode && a.length > 120) {
    const hit = pTokens.filter((t) => aTokens.has(t) || [...aTokens].some((x) => x.startsWith(t.slice(0, 5)))).length;
    if (hit === 0) issues.push('resposta sem relação com o tema do pedido');
  }
  if (previous && answerSimilarity(previous, a) > 0.85 && !isFollowUpPrompt(p)) issues.push('resposta repetida da anterior');
  if (/\b(como modelo de linguagem|não tenho acesso a|não consigo navegar|conhecimento cortado)\b/i.test(a)) issues.push('negação de capacidade/internet');
  return issues;
}
export function validateChatCoherence(): boolean {
  return coherenceIssues('como faço pão caseiro', 'O HUD do jogo voxel tem spawn de NPC e barra de vida para o boss final, com muitos detalhes sobre o mapa e os inimigos do nível.').length > 0
    && coherenceIssues('como faço pão caseiro', 'Para pão caseiro mistura farinha, água, fermento e sal, amassa, deixa levedar uma hora e coze a 220 graus.').length === 0
    && coherenceIssues('olá', 'Olá! Como posso ajudar?').length === 0;
}
