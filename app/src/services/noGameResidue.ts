// sem-residuos-jogo-v364 (Joao 2026-12-16 23:44 WET, captura v362):
// o chat ainda mostrava atalhos de jogo (Criar jogo 3D, Pré-visualizar
// jogo, Game Studio AI, Datasets jogos). A aba saiu na v358 e o backup
// ficou fora da app (backup/jogo-3d-v357); esta guarda impede que os
// comandos/atalhos antigos de jogo voltem a executar ou a ser sugeridos
// na UI/chat. Foco: Conversa · Imagens · Vídeos. Perguntas informativas
// e ajuda de código/ideias em texto continuam para o modelo real.
export const NO_GAME_RESIDUE_VERSION = 'sem-residuos-jogo-v364';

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
export function isGameResidueRequest(text: string): boolean {
  const t = norm(text);
  if (!t) return false;
  if (/^\/(gamestudio|datasets\s+jogos|jogo|jogo-zero|ideias|modela|assets|projetos|snapshot|snapshots|creditos)\b/.test(t)) return true;
  if (/\b(game studio ai|datasets? de jogos|estudio (de )?jogo|jogo 3d)\b/.test(t)) return true;
  if (/^(pre[- ]?visualizar|visualizar|abrir|abre|jogar|joga|testar|corrige|corrigir|programa|programar|cria|criar|faz|fazer|gera|gerar|mete|coloca|adiciona|apaga|apagar|remix|repor mapa limpo)\b[^.!?\n]{0,80}\bjogo\b/.test(t)) return true;
  if (/\b(cria|faz|gera|programa)\b[^.!?\n]{0,40}\b(subway|metro infinito|shooter|fps|minecraft|voxel|futebol puro|jogo de (luta|pesca|corrida|terror|plataformas))\b/.test(t)) return true;
  if (/^(repor mapa limpo|pre[- ]?visualizar jogo|ver animacao( a correr)?)$/.test(t)) return true;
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
  return NO_GAME_RESIDUE_VERSION === 'sem-residuos-jogo-v364'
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
    && NO_GAME_RESIDUE_SUGGESTIONS.every((s) => !/jogo/i.test(s));
}
