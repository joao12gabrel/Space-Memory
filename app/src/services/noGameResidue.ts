// sem-residuos-jogo-v364 (Joao 2026-12-16 23:44 WET, captura v362):
// o chat ainda mostrava atalhos de jogo (Criar jogo 3D, Pré-visualizar
// jogo, Game Studio AI, Datasets jogos). A aba saiu na v358 e o backup
// ficou fora da app (backup/jogo-3d-v357); esta guarda impede que os
// comandos/atalhos antigos de jogo voltem a executar ou a ser sugeridos
// na UI/chat. Foco: Conversa · Imagens · Vídeos. Perguntas informativas
// e ajuda de código/ideias em texto continuam para o modelo real.
export const NO_GAME_RESIDUE_VERSION = 'sem-residuos-jogo-v364';
/** v388: rotas locais de jogo/Build Game desligadas no chat — nunca
 *  executam, mesmo que um parser antigo reconheça o texto. Código/ideias
 *  em texto continuam para o modelo real; imagem/vídeo têm rotas próprias. */
export const GAME_CHAT_ROUTES_ENABLED = false;
export const chatImagesV388Version = 'chat-sem-jogo-imagens-sd-unico-v388';

const norm = (t: string) => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

/** Atalhos/comandos antigos de jogo que nunca devem aparecer na UI. */
export const GAME_RESIDUE_LABELS = [
  'Criar jogo 3D',
  'Pré-visualizar jogo',
  'Game Studio AI',
  'Datasets jogos',
  'Ver animação',
] as const;

/**
 * Pedido imperativo/comando de jogo antigo (criar/abrir/corrigir/
 * pré-visualizar, slash commands do estúdio). Não apanha perguntas
 * informativas («o que é um jogo?») nem pedidos de imagem/vídeo —
 * essas rotas correm antes desta guarda no chat.
 */
export function isHtmlMiniGameRequest(text: string): boolean { const t=norm(text); return /\b(snake|cobra|joguinho|mini[- ]?jogo|jogo simples)\b/.test(t) || (/\bjogo\b/.test(t) && /\b(html|css|javascript|browser|navegador)\b/.test(t)); } // v402 snake HTML é código normal
export function isGameResidueRequest(text: string): boolean {
  const t = norm(text);
  if (isHtmlMiniGameRequest(text) && !/\b(3d|game studio|build game|blueprint|hud|glb|voxel|fps|minecraft)\b/.test(t)) return false;
  if (!t) return false;
  if (/^\/(gamestudio|gamechat|buildgame|build-game|logica-jogo|datasets\s+jogos|jogo|jogo-zero|ideias|modela|assets|sprites|sons|fontes-musica|projetos|snapshot|snapshots|creditos)\b/.test(t)) return true;
  if (/\b(game studio ai|build game( chat)?|datasets? de jogos|estudio (de )?jogo|estudio 3d|jogo 3d|cena 3d|blueprint do jogo|hud do jogo)\b/.test(t)) return true;
  if (/^(pre[- ]?visualizar|visualizar|abrir|abre|jogar|joga|testar|corrige|corrigir|programa|programar|cria|criar|faz|fazer|gera|gerar|mete|coloca|adiciona|apaga|apagar|remix|repor mapa limpo)\b[^.!?\n]{0,80}\bjogo\b/.test(t)) return true;
  if (/\b(cria|faz|gera|programa)\b[^.!?\n]{0,40}\b(subway|metro infinito|shooter|fps|minecraft|voxel|futebol puro|jogo de (luta|pesca|corrida|terror|plataformas))\b/.test(t)) return true;
  if (/^(repor mapa limpo|pre[- ]?visualizar jogo|ver animacao( a correr)?)$/.test(t)) return true;
  if (/^(cria|criar|faz|fazer|gera|gerar|mete|coloca|adiciona|muda|troca|corrige|programa|modela|abre|abrir|liga|desliga)\b[^.!?\n]{0,80}\b(mapa do jogo|cena 3d|personagem 3d|sprite|glb|hud|blueprint|moedas do jogo|vida do jogador|inimigos|npc|respawn|checkpoint|inventario|municoes)\b/.test(t)) return true;
  return false;
}

export function noGameResidueReply(): string {
  return '🎬 A parte de jogos saiu da app por decisão tua — ficou guardada em backup fora da Space Memory e já não há atalhos nem comandos de jogo aqui.\n\nO foco agora é **Conversa · Imagens · Vídeos**: pede um vídeo («faz um vídeo de…»), anima uma foto, ou trabalha imagens na Galeria/editor.';
}

export const NO_GAME_RESIDUE_SUGGESTIONS = [
  'faz um vídeo de um gato a dançar na rua',
  '/myphotos',
  '/search praia',
];

export function validateNoGameResidue(): boolean {
  return NO_GAME_RESIDUE_VERSION === 'sem-residuos-jogo-v364' && GAME_CHAT_ROUTES_ENABLED === false && chatImagesV388Version.includes('v388')
    && isGameResidueRequest('/gamechat mete moedas') && isGameResidueRequest('cria uma cena 3D com inimigos')
    && !isGameResidueRequest('cria uma imagem de um gato') && !isGameResidueRequest('faz um vídeo de um gato')
    && isGameResidueRequest('Cria um jogo 3D com @personagem')
    && isGameResidueRequest('Pré-visualizar jogo')
    && isGameResidueRequest('/gamestudio')
    && isGameResidueRequest('/datasets jogos')
    && isGameResidueRequest('corrige o jogo')
    && isGameResidueRequest('repor mapa limpo')
    && !isGameResidueRequest('faz um vídeo de um gato a dançar na rua')
    && !isGameResidueRequest('o que é um jogo de vídeo?')
    && !isGameResidueRequest('/myphotos')
    && /backup/.test(noGameResidueReply())
    && /Conversa · Imagens · Vídeos/.test(noGameResidueReply())
    && NO_GAME_RESIDUE_SUGGESTIONS.every((s) => !/jogo/i.test(s))
    && isHtmlMiniGameRequest('faz o joguinho da cobra em HTML') && !isGameResidueRequest('faz o joguinho da cobra em HTML') && isGameResidueRequest('cria um jogo 3D');
}
