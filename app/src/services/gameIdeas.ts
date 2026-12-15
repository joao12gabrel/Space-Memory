// ideias-jogo-sprites-assets-chat-v199: sugestões de ideias para o jogo
// que está a ser criado — contextuais (género/referência, o que falta na
// cena, mundo, animação) e acionáveis: cada ideia traz o comando de chat
// que a executa (sprites/assets licenciados, câmara, mundo, sandbox…).
// Sem inventar assets: pesquisa continua só em fontes licenciadas.
import { normText } from './chatGalleryTasks';
import { findGameReference, GAME_REFERENCES, type GameReference } from './gameSkill3d';
import type { Studio3DProject } from './studio3d';

export const gameIdeasVersion = 'ideias-jogo-sprites-assets-chat-v199';

export interface GameIdea {
  title: string;
  why: string;
  /** Comando de chat executável ao tocar na sugestão. */
  command: string;
}

export interface GameIdeasCommand {
  theme?: string;
  instruction: string;
}

export const GAME_IDEAS_HELP = [
  '💡 **Ideias para o teu jogo** — sugestões a partir do jogo atual, cada uma executável com um toque:',
  '• `/ideias` ou “dá ideias para este jogo” · `/ideias corrida` · “o que posso adicionar ao jogo?”',
  '• Sprites pelo chat: `/sprites robô` · “cria um sprite de gato” · “game sprites inimigo” (fontes licenciadas, entra na cena)',
  '• Assets pelo chat: `game assets castelo` · `/game-assets fundo floresta` · “procura game assets de ambiente praia” · `/assets personagem gato`',
  '• Depois diz “pré-visualizar jogo” e conta-me o que está bem/mal — ajusto e dou novas ideias.',
].join('\n');

/** Só pedidos claros de ideias/sugestões de jogo; conversa normal não é roubada. */
export function parseGameIdeasCommand(raw: string): GameIdeasCommand | null {
  const text = raw.trim();
  const t = normText(text);
  if (!t) return null;
  const slash = t.match(/^\/(ideias|ideias-jogo|sugestoes|sugestoes-jogo|game-ideas)\b\s*(.*)$/);
  if (slash) {
    const theme = text.replace(/^\/(ideias-jogo|sugestoes-jogo|game-ideas|ideias|sugestoes)\s*/i, '').trim() || undefined;
    return { theme, instruction: text };
  }
  const wantsIdeas = /\b(ideias|sugestoes|inspiracao)\b/.test(t)
    && /\b(jogo|game|3d|nivel|fase|personagem|inimigo|sprite|asset|ambiente|mundo)\b/.test(t)
    && /\b(da|das|mostra|mostrar|sugere|sugerir|quero|preciso|tens|algumas|novas|mais)\b/.test(t);
  const whatToAdd = /\b(o que|que)\b.{0,24}\b(posso|podemos|devia|devo)\b.{0,24}\b(adicionar|meter|por|colocar|criar|fazer|melhorar)\b.{0,24}\b(jogo|game|3d)\b/.test(t)
    || /\bcomo\b.{0,20}\b(melhorar|evoluir|deixar melhor)\b.{0,20}\b(este jogo|o jogo|game)\b/.test(t);
  if (!wantsIdeas && !whatToAdd) return null;
  const ref = findGameReference(text);
  return { theme: ref?.name, instruction: text };
}

interface GenrePack {
  sprite: string; enemy: string; background: string; texture: string;
  animation: string; twist: string; twistCommand: string;
}

const GENRE_PACKS: Record<string, GenrePack> = {
  'voxel-sandbox': { sprite: 'mineiro', enemy: 'zombie bloco', background: 'floresta', texture: 'madeira', animation: 'walk', twist: 'Mundo infinito em loop para explorar sem fim', twistCommand: 'mundo infinito' },
  platformer: { sprite: 'herói', enemy: 'robô inimigo', background: 'céu nuvens', texture: 'tijolo', animation: 'run', twist: 'Câmara lateral suave a seguir os saltos', twistCommand: 'câmara segue suave' },
  racing: { sprite: 'carro corrida', enemy: 'carro rival', background: 'cidade rua', texture: 'asfalto', animation: 'run', twist: 'Endless runner: pista que nunca acaba', twistCommand: 'mundo infinito' },
  'fps-arena': { sprite: 'soldado', enemy: 'robô inimigo', background: 'cidade', texture: 'metal', animation: 'attack', twist: 'Câmara perto para mira e tensão', twistCommand: 'câmara perto' },
  'rpg-adventure': { sprite: 'cavaleiro', enemy: 'goblin', background: 'castelo', texture: 'pedra', animation: 'walk', twist: 'Mapa de floresta com rio e montanhas', twistCommand: 'cria um mapa de floresta com rio e montanhas' },
  puzzle: { sprite: 'mago', enemy: 'guardião pedra', background: 'caverna', texture: 'mármore', animation: 'idle', twist: 'Câmara isométrica 45° para ler a sala toda', twistCommand: 'câmara 45 graus' },
  'tower-defense': { sprite: 'arqueiro', enemy: 'orc', background: 'castelo', texture: 'pedra', animation: 'attack', twist: 'Câmara de topo para ver as ondas a chegar', twistCommand: 'câmara de topo' },
};

const DEFAULT_PACK: GenrePack = { sprite: 'herói', enemy: 'robô inimigo', background: 'floresta', texture: 'madeira', animation: 'run', twist: 'Mundo infinito em loop (endless runner)', twistCommand: 'mundo infinito' };

const ANIM_PT: Record<string, string> = { walk: 'andar', run: 'correr', attack: 'atacar', idle: 'respirar', bounce: 'saltitar', dance: 'dançar', jump: 'saltar alto', swim: 'nadar', crouch: 'agachar', wave: 'acenar' };

/**
 * Ideias a partir do estado real do jogo: primeiro o que falta (jogador,
 * inimigo, itens, textura, animação, mundo), depois ideias do género.
 * Cada ideia é um comando de chat já suportado — tocar executa.
 */
export function buildGameIdeas(project: Studio3DProject, theme?: string, limit = 6): { reference: GameReference | null; ideas: GameIdea[] } {
  const reference = (theme ? findGameReference(theme) : null)
    || GAME_REFERENCES.find((r) => r.id === project.game?.referenceId)
    || findGameReference(`${project.name} ${project.game?.referenceName || ''} ${project.game?.objective || ''}`);
  const pack = (reference && GENRE_PACKS[reference.id]) || DEFAULT_PACK;
  const objects = project.objects.filter((o) => o.visible);
  const player = objects.find((o) => o.role === 'player');
  const hasEnemy = objects.some((o) => o.role === 'enemy');
  const hasItem = objects.some((o) => o.role === 'item');
  const hasNpc = objects.some((o) => o.role === 'npc');
  const hasTexture = objects.some((o) => o.textureGalleryId || o.textureImageUrl);
  const world = project.world;
  const ideas: GameIdea[] = [];
  const add = (idea: GameIdea) => { if (!ideas.some((i) => i.command === idea.command)) ideas.push(idea); };

  if (!player) {
    add({ title: `Personagem principal: sprite de ${pack.sprite}`, why: 'Ainda não há jogador — um sprite licenciado entra logo na cena como personagem.', command: `/sprites ${pack.sprite}` });
  } else if (player.kind === 'character' && !player.galleryId && !player.glb) {
    add({ title: `Trocar o boneco por sprite de ${pack.sprite}`, why: 'Personagem com cara própria dá vida ao jogo; pesquisa licenciada pelo chat.', command: `/sprites ${pack.sprite}` });
  }
  if (!hasEnemy) {
    add({ title: `Inimigo novo: ${pack.enemy}`, why: 'Sem inimigo não há desafio nem vidas em risco.', command: `/assets personagem ${pack.enemy}` });
  }
  if (!hasItem) {
    add({ title: 'Itens/estrelas para apanhar', why: 'Pontos e objetivo claro prendem o jogador.', command: 'programa o jogo: 50 pontos para ganhar' });
  }
  if (!hasNpc && reference?.id === 'rpg-adventure') {
    add({ title: 'NPC que dá a missão', why: 'Um NPC transforma exploração em história com objetivo.', command: '/assets personagem aldeão' });
  }
  if (!hasTexture) {
    add({ title: `Textura real de ${pack.texture}`, why: 'Sai do quadrado liso: textura licenciada aplicada ao objeto.', command: `game assets textura ${pack.texture}` });
  }
  add({ title: `Ambiente/fundo de ${pack.background}`, why: 'Cenário com identidade em vez de fundo vazio.', command: `/assets fundo ${pack.background}` });
  if (player && (player.animation === 'none' || player.animation === 'idle') && pack.animation !== 'idle') {
    add({ title: `Animação de ${ANIM_PT[pack.animation] || pack.animation} no jogador`, why: 'Movimento realista vende a personagem; depois dizes se está artificial.', command: `quero ver a animação a ${ANIM_PT[pack.animation] || 'correr'}` });
  }
  if (!world?.enabled) {
    add({ title: 'Terreno/mundo grande explorável', why: 'Sai da salinha: terreno procedural com colinas, árvores e água.', command: reference?.id === 'voxel-sandbox' ? 'mundo Minecraft 64' : 'ambiente floresta' });
  } else if (world.mode !== 'endless') {
    add({ title: pack.twist, why: 'Segmento que repete sem costura — parece infinito, leve no telemóvel.', command: pack.twistCommand });
  }
  add({ title: 'Testar na sandbox da IA', why: 'Compila, simula andar/saltar e só atualiza o jogo se passar.', command: 'compila e testa o jogo na sandbox' });
  add({ title: 'Evoluir com as 3 IAs', why: 'Gemini cria, OpenRouter critica realismo/regras, Groq/NVIDIA verifica.', command: 'evolui o jogo com as 3 IAs' });
  add({ title: 'Guardar este jogo na biblioteca', why: 'Fica na pasta Favoritos com regras, câmara e referências.', command: `guarda o jogo chamado ${project.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'O meu jogo'} na pasta Favoritos` });
  add({ title: 'Pré-visualizar em tela cheia', why: 'Joga já e diz-me o que está bem/mal para eu corrigir.', command: 'pré-visualizar jogo' });

  return { reference, ideas: ideas.slice(0, Math.max(3, limit)) };
}

export function gameIdeasMessage(project: Studio3DProject, theme?: string): { content: string; suggestions: string[] } {
  const { reference, ideas } = buildGameIdeas(project, theme);
  const lines = [
    `💡 **Ideias para ${reference ? `o teu jogo ${reference.genre}` : `“${project.name}”`}** — já que estás a criar isto, o que eu fazia a seguir:`,
    ...ideas.map((idea, i) => `${i + 1}. **${idea.title}** — ${idea.why}\n   Toca: \`${idea.command}\``),
    'Toca numa sugestão abaixo e eu executo já (sprites/assets só de fontes licenciadas, com licença guardada). Ou pede outras: `/ideias corrida`, `/ideias minecraft`…',
  ];
  return { content: lines.join('\n'), suggestions: ideas.map((i) => i.command) };
}

/** Chips curtas para juntar depois de criar/programar um jogo pelo chat. */
export function gameIdeaChips(project: Studio3DProject, limit = 3): string[] {
  return buildGameIdeas(project, undefined, limit).ideas.map((i) => i.command);
}
