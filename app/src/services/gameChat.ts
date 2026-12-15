// agua-real-todos-glb-cara-heroi-chat-opcional-v226
// Chat DENTRO do jogo: OPCIONAL e desligado por omissão. Só existe quando a
// pessoa pede para aquele jogo (ex.: jogar com mais pessoas, NPC/polícia a
// avisar). Sem pedido = sem botão, sem painel, sem mensagens.
// Local e honesto: NPC/inimigos respondem por regras de contexto (sem API);
// chat entre amigos reais online precisa de servidor realtime — não fingir.
export const gameChatVersion = 'agua-real-todos-glb-cara-heroi-chat-opcional-v226';

export interface InGameChatMessage {
  id: string; author: string; text: string; at: number;
  kind: 'player' | 'npc' | 'enemy' | 'system';
}
export const cleanChatText = (raw: string): string =>
  String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 180);
export const pushChatMessage = (
  list: InGameChatMessage[], author: string, text: string,
  kind: InGameChatMessage['kind'], nowMs: number, max = 40,
): InGameChatMessage[] => {
  const clean = cleanChatText(text);
  if (!clean) return list;
  return [...list, { id: `gc_${nowMs}_${list.length}`, author: cleanChatText(author).slice(0, 32) || 'Jogador', text: clean, at: nowMs, kind }]
    .slice(-Math.max(1, max));
};

const norm = (s = '') => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export interface ChatActor { name: string; role: string; objective?: string; dialogue?: string; distance?: number; health?: number }

/** Resposta contextual local de NPC/inimigo/polícia ao que o jogador escreve. */
export function npcChatReply(actor: ChatActor, playerText: string, objective = ''): string {
  const t = norm(playerText); const name = actor.name || 'NPC';
  const police = /policia|guarda|agente|patrulha/.test(norm(`${name} ${actor.objective || ''}`));
  if (actor.role === 'enemy' || police) {
    if (/onde|posicao|local/.test(t)) return police
      ? `Central, suspeito localizado perto de ${name}. Todas as unidades, aproximem-se!`
      : `Ele está aqui comigo! Venham depressa, não o deixem fugir!`;
    if (/ajuda|socorro|reforco/.test(t)) return police
      ? 'Reforços a caminho. Mantenham a posição e não percam o suspeito de vista!'
      : 'Preciso de ajuda aqui! Tragam reforços!';
    if (/para|calma|nao atir|rend/.test(t)) return police
      ? 'Para aí! Mãos onde eu as veja e ninguém se magoa.'
      : 'Nem pensar! Esta zona é minha.';
    return police
      ? `Atenção: movimento suspeito detetado. ${objective ? `Objetivo: ${objective}.` : 'Fiquem atentos.'}`
      : `Vi-te! ${actor.objective || 'Não passas daqui.'}`;
  }
  if (/onde|objetivo|missao|que faco|ajuda/.test(t)) {
    return actor.objective
      ? `O objetivo é: ${actor.objective}. ${objective ? `E no jogo: ${objective}.` : 'Segue o GPS no minimapa.'}`
      : (actor.dialogue || 'Segue o GPS no minimapa e apanha as moedas pelo caminho.');
  }
  if (/ola|oi|boas/.test(t)) return actor.dialogue || `Olá! Sou ${name}. Precisas de ajuda com a missão?`;
  if (/obrigad/.test(t)) return 'De nada! Boa sorte — cuidado com os inimigos.';
  if (/perigo|inimigo/.test(t)) return 'Cuidado: há inimigos a patrulhar por aqui. Se te virem, avisam os outros no chat.';
  return actor.dialogue || `Entendido. ${actor.objective ? `Estou a tratar de: ${actor.objective}.` : 'Estou por aqui se precisares.'}`;
}

/** Aviso automático contextual (só com chat ligado): inimigo/polícia vê-te. */
export function chatAlert(actor: ChatActor, event: 'spotted' | 'attack' | 'hurt' | 'death' | 'coin' | 'gps'): string {
  const police = /policia|guarda|agente|patrulha/.test(norm(`${actor.name} ${actor.objective || ''}`));
  if (event === 'spotted') return police
    ? `🚨 Central: suspeito avistado perto de ${actor.name}! Unidades próximas, respondam.`
    : `👀 ${actor.name}: Vi o jogador! Está aqui — venham ajudar-me!`;
  if (event === 'attack') return police ? `🚨 ${actor.name}: Contacto! Preciso de reforços agora!` : `⚔️ ${actor.name}: Está a atacar-me! Ajudem!`;
  if (event === 'hurt') return `💥 ${actor.name}: Acertei nele! Não o deixem escapar.`;
  if (event === 'death') return `💀 ${actor.name} caiu. Os outros que tenham cuidado!`;
  if (event === 'coin') return '🪙 Boa! Moeda apanhada.';
  return '📍 Chegaste ao objetivo do GPS!';
}

export const IN_GAME_CHAT_KNOWLEDGE = [
  `CHAT DENTRO DO JOGO (${gameChatVersion}): OPCIONAL, desligado por omissão. Só se mete quando a pessoa pede para aquele jogo (jogar com mais pessoas, NPC/polícia/inimigos a falar e avisar). Se não pedir, NÃO há chat nenhum no jogo — nunca ligar sozinho.`,
  'Quando pedido: botão 💬 no preview, painel de mensagens, escrever e enviar; NPC responde com objetivo/diálogo, inimigo/polícia avisa os outros («suspeito localizado», «venham ajudar», pede reforços) quando te vê/ataca; avisos contextuais de moeda/GPS/morte.',
  'Chat: «mete chat neste jogo» · «chat com a polícia a avisar» · «jogo para jogar com amigos com chat» liga; «tira o chat do jogo» / «sem chat» desliga. Também há interruptor no painel Jogo 3D (💬 Chat no jogo · só se pedires).',
  'Honesto: nesta versão o chat é local (jogador + NPC/inimigos do próprio jogo). Amigos reais online precisam de servidor realtime/salas — dizer isso, nunca fingir multiplayer online.',
].join('\n');
