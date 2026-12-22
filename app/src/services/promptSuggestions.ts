// v109: lâmpada de sugestões contextuais enquanto escreve.
// Local e instantâneo (sem gastar quota): usa o rascunho, o projeto e os
// temas recentes da conversa. Não é uma resposta da IA — só ajuda a escrever
// um pedido melhor e mais rápido. O utilizador decide sempre o que envia.
import type { ChatMessage } from '../types/spaceMemory';
import { isGreetingOnly } from './coherenceV462'; // sugestoes-limpas-v473

export type PromptIntent = 'code' | 'image' | 'research' | 'plan' | 'fix' | 'general';

// v468 sugestoes-chips-v468: chip curto e discreto (rótulo) + frase natural
// que entra no rascunho ao tocar. Nada de caixas amarelas empilhadas.
export interface CompletionChip { label: string; append: string }

export interface PromptSuggestionSet {
  intent: PromptIntent;
  improved: string;
  completions: CompletionChip[];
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
    // sugestoes-limpas-v473: erros/sem-chave nunca viram tema de sugestão
    if (m.providerLabel?.startsWith('Erro') || /ainda não consigo conversar|modelos das tuas chaves estão ocupados|não consegui obter resposta/i.test(m.content || '')) continue;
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
  if (isGreetingOnly(draft)) return { intent: 'general', improved: draft.trim(), completions: [], nextPrompts: [] }; // sugestoes-limpas-v473 saudação sem chips
  const topics = recentTopics(input.messages);
  const intent = detectPromptIntent(draft);
  const tema = topics[0] || input.projectName || 'este tema';

  // v468: só quando faz sentido — rascunho já com uma ideia (≥3 palavras),
  // frase ainda aberta. «Como posso» sozinho não mostra nada: os fragmentos
  // antigos não completavam a frase e roubavam o ecrã (foto do Joao).
  const completions: CompletionChip[] = [];
  const d = draft.trim();
  const words = d.split(/\s+/).filter(Boolean).length;
  if (words >= 3 && d.length >= 12 && !/[.!?…]$/.test(d)) {
    if (intent === 'code') completions.push(
      { label: 'Para telemóvel', append: 'Funciona no telemóvel, com botões grandes, e testa em sandbox antes de mostrar.' },
      { label: 'Sem repetir o anterior', append: 'Não repitas a versão anterior.' });
    else if (intent === 'image') completions.push(
      { label: 'Vertical · realista', append: 'Formato vertical, estilo realista e luz natural.' },
      { label: 'Guardar na galeria', append: 'Guarda na galeria para eu editar depois.' });
    else if (intent === 'research') completions.push(
      { label: 'Com fontes', append: 'Cita as fontes com data de consulta.' },
      { label: 'Factos vs suposições', append: 'Separa factos de suposições.' });
    else if (intent === 'plan') completions.push(
      { label: 'Passos numerados', append: 'Entrega em passos numerados com checklist.' },
      { label: 'Próximo passo hoje', append: 'Diz o próximo passo concreto para hoje.' });
    else if (intent === 'fix') completions.push(
      { label: 'Explica a causa', append: 'Explica a causa exata e não repitas o erro anterior.' },
      { label: 'Confirma o teste', append: 'Confirma como testaste a correção no telemóvel.' });
    else completions.push(
      { label: 'Passo a passo', append: 'Responde passo a passo, de forma simples.' },
      { label: 'Resposta direta', append: 'Responde direto, sem repetir a pergunta.' },
      { label: 'Com um exemplo', append: 'Dá um exemplo prático que eu possa usar já.' });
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
    completions: completions.filter((c, i) => completions.findIndex((x) => x.label === c.label) === i).slice(0, 3),
    nextPrompts,
  };
}
export const PROMPT_SUGGESTIONS_MARKER = 'prompt-suggestions-v109 lâmpada contextual';

// v468: prova por código — rascunho curto não mostra chips; ideia completa
// mostra chips curtos sem reticências nem fragmentos a meio da frase.
export function validatePromptSuggestionsV473(): boolean {
  const erro = [{ id: '1', role: 'assistant', content: 'Ainda não consigo conversar: neste aparelho não há nenhuma chave de IA guardada', providerLabel: 'Erro — tentar outra vez', createdAt: 1 } as unknown as ChatMessage];
  const s = buildPromptSuggestions({ draft: 'como posso organizar as minhas notas', messages: erro });
  const g = buildPromptSuggestions({ draft: 'Oii, tudo bem?', messages: erro });
  return g.completions.length === 0 && g.nextPrompts.length === 0
    && !/chave|conversar|aparelho/.test(s.nextPrompts.join(' ')) && validatePromptSuggestionsV468();
}
export function validatePromptSuggestionsV468(): boolean {
  const curto = buildPromptSuggestions({ draft: 'Como posso', messages: [] });
  const ideia = buildPromptSuggestions({ draft: 'como posso organizar as minhas notas', messages: [] });
  const imagem = buildPromptSuggestions({ draft: 'cria um gato', messages: [] });
  const fechada = buildPromptSuggestions({ draft: 'Explica-me isto por favor.', messages: [] });
  return curto.completions.length === 0
    && fechada.completions.length === 0
    && ideia.completions.length >= 2
    && ideia.completions.every((c) => c.label.length <= 24 && !c.label.includes('…') && /[.!?]$/.test(c.append))
    && imagem.completions.some((c) => c.label.includes('Vertical'));
}
