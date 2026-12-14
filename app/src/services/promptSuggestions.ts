// v109: lâmpada de sugestões contextuais enquanto escreve.
// Local e instantâneo (sem gastar quota): usa o rascunho, o projeto e os
// temas recentes da conversa. Não é uma resposta da IA — só ajuda a escrever
// um pedido melhor e mais rápido. O utilizador decide sempre o que envia.
import type { ChatMessage } from '../types/spaceMemory';

export type PromptIntent = 'code' | 'image' | 'research' | 'plan' | 'fix' | 'general';

export interface PromptSuggestionSet {
  intent: PromptIntent;
  improved: string;
  completions: string[];
  nextPrompts: string[];
}

const STOP = new Set('para com uma uns das dos que não nao como mais muito sobre isto isso este esta esse essa pelo pela pelos pelas quando onde quem qual quais quero faz fazer cria criar diz dizer tenho tens pode podes será sera está esta estão estao foi são sao era meu minha teu tua nosso nossa dele dela deles delas aqui ali agora depois antes também tambem só so já ja ainda sempre nunca cada todo toda todos todas outro outra outros outras mesmo mesma bem mal bom boa coisa coisas tipo assim então entao porque porquê onde'.split(' '));

export function detectPromptIntent(draft: string): PromptIntent {
  const t = draft.toLowerCase();
  if (/corrig|arranja|não funciona|nao funciona|erro|bug|falha|partiu|estrag/.test(t)) return 'fix';
  if (/c[óo]digo|html|css|javascript|typescript|python|script|jogo|app|site|programa|fun[çc][ãa]o|bot[ãa]o/.test(t)) return 'code';
  if (/imagem|foto|desenha|desenho|ilustra|cartaz|logo|personagem|gato|c[ãa]o/.test(t)) return 'image';
  if (/pesquisa|fontes|not[íi]cia|atual|pre[çc]o|compar|qual [ée] melhor|verdade/.test(t)) return 'research';
  if (/plano|passos|tarefas|organiza|estrat[ée]gia|roteiro|calend[áa]rio|agenda/.test(t)) return 'plan';
  return 'general';
}

export function recentTopics(messages: ChatMessage[], max = 4): string[] {
  const freq = new Map<string, number>();
  for (const m of messages.slice(-14)) {
    const words = (m.content || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z]{4,}/g) || [];
    for (const w of words) if (!STOP.has(w)) freq.set(w, (freq.get(w) || 0) + 1);
  }
  return [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([w]) => w);
}

const INTENT_TAIL: Record<PromptIntent, string> = {
  code: 'Funciona no telemóvel (botões ≥44px, toque e teclado), sem repetir a versão anterior, com cartão de código Copiar/Editar/Testar e teste em sandbox antes de mostrar.',
  image: 'Descreve sujeito, ação, cenário, luz, estilo e formato vertical; mantém consistência com o que já falámos neste projeto.',
  research: 'Pesquisa na internet com fontes citadas [1], [2], separa factos de suposições e diz a confiança.',
  plan: 'Entrega em passos numerados com checklist, prazos e o próximo passo concreto primeiro.',
  fix: 'Identifica a causa exata, corrige sem repetir o erro anterior e confirma como testaste a correção.',
  general: 'Responde direto em português de Portugal, primeira frase com a resposta, sem repetir a minha pergunta.',
};

export function improvePrompt(draft: string, projectName = '', topics: string[] = []): string {
  const clean = draft.trim().replace(/\s+/g, ' ');
  if (!clean) {
    const tema = topics.length ? ` sobre ${topics.slice(0, 2).join(' e ')}` : '';
    return `Continua${tema} a partir do que falámos${projectName ? ` no projeto ${projectName}` : ''}: resume onde estamos e propõe o próximo passo concreto. ${INTENT_TAIL.general}`;
  }
  const intent = detectPromptIntent(clean);
  const base = /[.!?…]$/.test(clean) ? clean : `${clean}.`;
  const contexto = topics.length && !topics.some((t) => clean.toLowerCase().includes(t))
    ? ` Contexto desta conversa: ${topics.slice(0, 3).join(', ')}.`
    : '';
  return `${base}${contexto} ${INTENT_TAIL[intent]}`;
}

export function buildPromptSuggestions(input: {
  draft: string;
  projectName?: string;
  messages: ChatMessage[];
}): PromptSuggestionSet {
  const draft = input.draft || '';
  const topics = recentTopics(input.messages);
  const intent = detectPromptIntent(draft);
  const tema = topics[0] || input.projectName || 'este tema';

  const completions: string[] = [];
  const d = draft.trim();
  if (d.length >= 3) {
    if (intent === 'code') completions.push('…para telemóvel, com botões grandes e teste em sandbox', '…sem repetir a versão anterior');
    else if (intent === 'image') completions.push('…em formato vertical, estilo realista e luz natural', '…e guarda na galeria para editar por camadas');
    else if (intent === 'research') completions.push('…com fontes citadas e data de consulta', '…e separa factos de suposições');
    else if (intent === 'plan') completions.push('…em passos numerados com checklist', '…com o próximo passo para hoje');
    else if (intent === 'fix') completions.push('…sem repetir o erro anterior, explica a causa', '…e confirma o teste no telemóvel');
    else completions.push(`…tendo em conta o que falámos sobre ${tema}`, '…responde direto, sem repetir a pergunta');
    if (!/[.!?…]$/.test(d)) completions.push('…passo a passo, de forma simples');
  }

  const lastAssistant = [...input.messages].reverse().find((m) => m.role === 'assistant');
  const nextPrompts = [
    `Resume onde estamos em ${tema} e diz o próximo passo concreto.`,
    intent === 'code' || /c[óo]digo|jogo|app/.test(lastAssistant?.content || '')
      ? 'Testa isso no telemóvel e corrige o que falhar, sem repetir a versão anterior.'
      : `Dá um exemplo prático sobre ${tema} que eu possa usar já.`,
    `Pesquisa fontes atuais sobre ${tema} e cita [1], [2].`,
  ];

  return {
    intent,
    improved: improvePrompt(draft, input.projectName || '', topics),
    completions: Array.from(new Set(completions)).slice(0, 3),
    nextPrompts,
  };
}
export const PROMPT_SUGGESTIONS_MARKER = 'prompt-suggestions-v109 lâmpada contextual';
