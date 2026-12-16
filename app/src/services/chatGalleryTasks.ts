// chat-galeria-tarefas-v175: camada de tarefa que liga o chat principal à
// galeria. O João fala em linguagem natural (ou com atalhos -fotos, -buscar,
// @foto) e a app executa com as MESMAS ferramentas do editor/galeria:
// listar fotos, pesquisar nas bibliotecas licenciadas, criar pasta, mover,
// renomear, fixar, feedback, aprender, abrir no editor e editar (efeitos da
// galeria Meta + ajustes naturais + remover fundo por cor + texto).
// Parser puro e testável; a execução vive no App (estado real da galeria).
import type { GalleryItem, Project } from '../types/spaceMemory';

export type ChatGalleryStepKind =
  | 'help' | 'list' | 'web-search' | 'create-folder' | 'move' | 'rename'
  | 'pin' | 'feedback' | 'learn' | 'open-editor' | 'edit' | 'layer-name' | 'environment'
  | 'favorite-list' | 'favorite-apply' | 'favorite-save' | 'custom-effect'; // v254 // estilos-favoritos-v181

export interface ChatGalleryStep {
  kind: ChatGalleryStepKind;
  query?: string;
  folderName?: string;
  newName?: string;
  pinned?: boolean;
  feedback?: 'ok' | 'nok';
  effectId?: string;
  removeBackground?: boolean;
  textOverlay?: string;
  layerName?: string; // slash-aliases-camada-v176: nome da camada dado pelo chat
  envQuery?: string; // fundo-ambiente-v177: ambiente/fundo novo pedido (-fundo noite)
  favoriteQuery?: string; // estilos-favoritos-v181: nome do favorito a aplicar
  favoriteName?: string; // estilos-favoritos-v181: nome ao guardar favorito
  customEffectName?: string; // v254
}

export interface ChatGalleryTask {
  steps: ChatGalleryStep[];
  /** Nome referido com @ (sem o @), se houver. */
  mention?: string;
  /** "esta foto" / "última foto" / anexo: alvo é a foto mais recente/anexada. */
  useLatest?: boolean;
  instruction: string;
}

export const chatGalleryTasksVersion = 'chat-galeria-tarefas-v175';
export const slashAliasesVersion = 'slash-aliases-camada-v176'; // /search /myphotos + nome de camada pelo chat
export const environmentChatVersion = 'fundo-ambiente-v177'; // -fundo/-ambiente//background + explicação no chat
export const favoriteStylesChatVersion = 'estilos-favoritos-v181'; // ⭐ favoritos/receitas pelo chat
export const imageRoutePrecedenceVersion = 'imagem-chat-intencao-pasta-v260';
export const negationRouteVersion = 'minecraft-futebol-negacoes-v288 hud-limpo-controlos-genero-negacoes-v273 mapa-subway-fechado-combinado-negacoes-v266';

export const normText = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

/** v266: remove termos NEGADOS («sem pistola», «não quero tiros», «sem mapa
 * aberto», «nem comboios») antes de detetar género/sistemas — antes a palavra
 * negada ativava exatamente o que a pessoa tinha recusado. */
const NEGATED_TERMS = 'mapa aberto|mundo aberto|mapa fechado|mundo fechado|armas de fogo|guarda-redes|jogo de futebol|futebol|penaltis?|balizas?|golos?|equipas?|adversarios?|companheiros?|jogadores?|minecraft|voxel|sandbox|blocos?|monstros?|zombies?|zumbis?|creepers?|construcao|crafting|sobrevivencia|aventura|rpg|plataformas?|karts?|armas?|tiros?|dispar\\w*|shooter|fps|pistola|municoes|inimigos?(?: armados?)?|metro|subway|surfers?|comboios?|trem|tuneis|tunel|faixas?|endless|runner|imagem|foto|capa|poster|cartaz|moedas?|casas?|aldeia|floresta|rio|escadas?|subterraneo|caverna|semaforos?|muros?|paredes?|ponte|minimapa|mapa|gps|inventario|espectador|noite|aberto|fechado|infinito|pesca|peixes?|portais?|magia|mana|oxigenio|chuva|neve|lava|vulcao|ilha|praia|deserto|montanhas?|cidade|predios?|arvores?|barco|cais|hud|placar|kill feed|loja|chat|cheats|feedback|alvos?|bola|corrida|carros?|terror|horror|tower defense|torres?';
export function stripNegatedTerms(text: string): string {
  // v288: negações encadeadas e com género nomeado — «sem futebol nem
  // Minecraft», «não é futebol, é Minecraft», «nada de monstros»,
  // «futebol sem Minecraft nem tiros». O termo negado nunca ativa o
  // género/sistema que a pessoa recusou; o positivo a seguir fica.
  let t = normText(String(text || ''));
  const term = `(?:${NEGATED_TERMS})`;
  const article = `(?:(?:um|uma|o|a|os|as|de|do|da|dos|das)\\s+)?(?:jogo\\s+(?:de\\s+)?)?`;
  // «futebol não, Minecraft sim» / «Minecraft não quero» — termo antes do não
  t = t.replace(new RegExp(`\\b${term}\\s+nao\\b(?=\\s*(?:,|;|quero|prefiro|sim\\b|$))`, 'g'), ' ');
  const neg = new RegExp(`\\b(?:sem|nao|nunca|nem|nada de|tira(?:r)?|remove(?:r)?|desliga(?:r)?|evita(?:r)?|dispensa(?:r)?)\\s+(?:(?:quero|metas?|coloques?|ponhas?|mostres?|cries?|geres?|seja|ser|ter|haja|quero ver|e|eh|era|vai ser)\\s+)?${article}${term}\\b(?:\\s+(?:nem|e|ou)\\s+${article}${term}\\b)*`, 'g');
  t = t.replace(neg, ' ');
  return t.replace(/\s+/g, ' ').trim();
}
/** v311 género PURO explícito («futebol puro», «só luta», «sem híbrido»):
 * nasce limpo à primeira, sem herdar híbrido/projeto anterior. Devolve o
 * género pedido ou null. «Não fixe» a dizer puro também conta na correção. */
export function pureGenreAsk(raw: string): string | null {
  const t = normText(String(raw || ''));
  if (!/\b(puro|pura|so|apenas|somente)\b|sem hibrido|nada de hibrido|nao e hibrido/.test(t)) return null;
  const pos = stripNegatedTerms(t);
  if (/futebol|penaltis?|baliza|golo/.test(pos)) return 'sports';
  if (/luta|fighting|ringue|boxe/.test(pos)) return 'fighting';
  if (/pesca|peixe|anzol/.test(pos)) return 'fishing';
  if (/subway|endless|metro|comboio/.test(pos)) return 'endless';
  if (/minecraft|voxel|sandbox|blocos/.test(pos)) return 'sandbox';
  if (/shooter|fps|tiros/.test(pos)) return 'fps';
  if (/kart|corrida|racing/.test(pos)) return 'racing';
  if (/plataforma/.test(pos)) return 'platform';
  if (/puzzle|labirinto/.test(pos)) return 'puzzle';
  if (/esconde[- ]?esconde|prop hunt/.test(pos)) return 'hide'; // v317
  if (/terror|horror|assombrad|lanterna/.test(pos)) return 'horror'; // v316
  if (/tower defense|defesa da torre|defender a base|torres/.test(pos)) return 'tower'; // v316
  if (/cidade|mundo aberto/.test(pos)) return 'city';
  return null;
}
export function validateNegationRouting(): boolean {
  const pos = (x: string) => stripNegatedTerms(x);
  return !/futebol/.test(pos('cria jogo estilo Minecraft sem futebol'))
    && /minecraft/.test(pos('cria jogo estilo Minecraft sem futebol'))
    && !/minecraft/.test(pos('cria futebol sem Minecraft nem monstros'))
    && /futebol/.test(pos('cria futebol sem Minecraft nem monstros'))
    && !/minecraft|futebol/.test(pos('quero pesca, sem futebol nem Minecraft'))
    && /pesca/.test(pos('quero pesca, sem futebol nem Minecraft'))
    && !/futebol/.test(pos('não é futebol, é Minecraft sem monstros nem zombies'))
    && /minecraft/.test(pos('não é futebol, é Minecraft sem monstros nem zombies'))
    && !/monstro|zombie/.test(pos('não é futebol, é Minecraft sem monstros nem zombies'))
    && !/minecraft/.test(pos('não quero um jogo de Minecraft, quero futebol 11 contra 11'))
    && /futebol/.test(pos('não quero um jogo de Minecraft, quero futebol 11 contra 11'))
    && !/futebol/.test(pos('futebol não, Minecraft sim'))
    && /minecraft/.test(pos('futebol não, Minecraft sim'))
    && !/tiro|arma/.test(pos('futebol sem tiros e sem armas'))
    && !/comboio|metro/.test(pos('pesca sem comboios nem metro'))
    && pureGenreAsk('cria já, sem perguntas, um jogo de futebol puro') === 'sports' // v311
    && pureGenreAsk('não fixe: quero só futebol, sem híbrido') === 'sports'
    && pureGenreAsk('cria Minecraft + futebol + shooter') === null
    && pureGenreAsk('cria um jogo de luta puro') === 'fighting'
    && pureGenreAsk('cria um jogo de terror puro') === 'horror' // v316
    && pureGenreAsk('quero só tower defense, sem híbrido') === 'tower'
    && pureGenreAsk('cria um jogo de esconde-esconde puro') === 'hide'; // v317
}
export function hasPositiveTerm(text: string, re: RegExp): boolean { return re.test(stripNegatedTerms(text)); }

export function galleryItemLabel(item: GalleryItem): string {
  return (item.name || item.visionTitle || item.prompt || 'foto').trim().slice(0, 60) || 'foto';
}

const STOP_TAIL = new Set([
  'para', 'com', 'e', 'na', 'no', 'nas', 'nos', 'a', 'o', 'aplica', 'aplicar',
  'efeito', 'mete', 'move', 'guarda', 'poe', 'coloca', 'cria', 'depois',
  'ficou', 'como', 'de', 'em', 'por', 'favor', 'agora', 'tambem', 'la', 'aqui', 'ai',
  'nome', 'camada', 'remove', 'remover', 'tira', 'tirar', 'quero', 'colocar', 'coloca',
  'num', 'numa', 'ambiente', 'fundo', 'troca', 'muda', 'com', 'sem',
]);

/** Extrai @nome ou @"nome com espaços" do pedido. */
export function extractMention(text: string): string | undefined {
  const quoted = text.match(/@"([^"]{1,60})"|@«([^»]{1,60})»/);
  if (quoted) return (quoted[1] || quoted[2]).trim();
  const m = text.match(/@([\p{L}\p{N}_][\p{L}\p{N}_-]*(?: [\p{L}\p{N}_][\p{L}\p{N}_-]*){0,3})/u);
  if (!m) return undefined;
  const words = m[1].trim().split(/\s+/);
  while (words.length > 1 && STOP_TAIL.has(normText(words[words.length - 1]))) words.pop();
  // "@carro aplica anime": a 2ª palavra já é verbo da tarefa.
  const cut = words.findIndex((w, i) => i > 0 && STOP_TAIL.has(normText(w)));
  const kept = cut > 0 ? words.slice(0, cut) : words;
  return kept.join(' ').trim() || undefined;
}

/** Efeitos da galeria (v173/v174) reconhecidos em linguagem natural. */
const EFFECT_ALIASES: Array<[RegExp, string]> = [
  [/\banime ia\b/, 'anime-ia'],
  [/\bfilme 3d( ia)?\b|\b3d ia\b/, 'cartoon3d-ia'],
  [/\bmarcador ia\b/, 'marcador-ia'],
  [/\bnoite ia\b/, 'noite-ia'],
  [/\bsuper hd\b|\bhd\b/, 'super-hd'],
  [/\bflash\b/, 'flash'],
  [/\bfoco suave\b/, 'foco-suave'],
  [/\bmetade\b.*\b(preto|pb|p&b)\b|\bmetade pb\b/, 'metade-pb'],
  [/\bcor seletiva\b/, 'cor-seletiva'],
  [/\btilt.?shift\b|\bminiatura\b/, 'tilt-shift'],
  [/\bhora dourada\b/, 'hora-dourada'],
  [/\binverno\b/, 'inverno'],
  [/\bneon\s*glow\b|\bglow\s*neon\b|\bbrilho neon\b|\bneon com brilho\b/, 'neon-glow'],
  [/\bneon\b/, 'neon-linhas'],
  [/\bmosaico\b|\bpixel\b/, 'mosaico'],
  [/\baguarela\b|\baquarela\b/, 'aquarela'],
  [/\besboco com marcador\b|\bmarcador\b/, 'esboco-marcador'],
  [/\besboco\b|\blapis\b/, 'esboco'],
  [/\banime\b/, 'anime'],
  [/\bdesenho animado\b|\bcartoon\b/, 'cartoon'],
  [/\bpelicula a preto\b|\bfilme a preto\b/, 'filme-pb'],
  [/\bpelicula\b|\bfilme a cores\b/, 'filme-cor'],
  [/\btransforma.*noite\b|\befet?o noite\b|\bmodo noite\b/, 'noite'],
  [/\bfundo de estudio\b|\bestudio\b/, 'estudio'],
  [/\bcromo\b/, 'cromo'],
  [/\bduotone\b|\bduas cores\b/, 'duotone'],
  [/\bvintage\b/, 'vintage'],
  [/\brealcar\b|\bspotlight\b/, 'realcar'],
  [/\bauto.?ajuste\b|\bajusta automaticamente\b|\bmelhora automaticamente\b/, 'auto-ajuste'],
];

export function detectEffectId(text: string): string | undefined {
  const t = normText(text);
  for (const [re, id] of EFFECT_ALIASES) if (re.test(t)) return id;
  return undefined;
}

const cleanName = (raw?: string) =>
  (raw || '').replace(/^["'«]|["'».,!?]+$/g, '').replace(/\s+/g, ' ').trim().slice(0, 48);

export function folderNameFrom(text: string): string | undefined {
  const m =
    text.match(/(?:cria|criar|faz|fazer|nova|novo|add|adiciona|adicionar)\s+(?:uma\s+)?(?:pasta|folder)\s+(?:chamada\s+|com\s+(?:o\s+)?nome\s+|de\s+nome\s+)?["'«]?([^"'».,;!?]{1,48})/i) ||
    text.match(/^["'«]?(?:add\s+folder|add\s+pasta|nova\s+pasta|pasta)\s*[:\-]?\s*["'«]?([^"'».,;!?]{1,48})/i) ||
    text.match(/(?:cria|criar|faz|fazer|nova|novo)\s+(?:uma\s+)?pasta\s+(?:chamada\s+|com\s+(?:o\s+)?nome\s+|de\s+nome\s+)?["'«]?([^"'».,;!?]{1,48})/i) ||
    text.match(/(?:na|para\s+a|para|à|a)\s+pasta\s+["'«]?([^"'».,;!?]{1,48})/i) ||
    text.match(/pasta\s*:\s*["'«]?([^"'».,;!?]{1,48})/i);
  if (!m) return undefined;
  let name = cleanName(m[1]);
  name = name
    .split(/\s+(?:e\s+(?:mete|move|guarda|poe|coloca|aplica|edita|melhora|remove|tira|abre|renomeia|fixa)|depois|para\s+(?:meter|guardar|por|editar|melhorar))\b/i)[0]
    .replace(/\s+(?:por favor|agora|tambem|também)$/i, '')
    .trim();
  return name || undefined;
}

/**
 * Reconhece uma tarefa de galeria no chat. Devolve null para conversa
 * normal — nunca rouba pedidos que não são claramente de imagem/galeria.
 */
export function parseChatGalleryTask(
  text: string,
  opts: { hasAttachment?: boolean } = {},
): ChatGalleryTask | null {
  const raw = text.trim();
  if (!raw) return null;
  const t = normText(raw);
  const mention = extractMention(raw);
  const useLatest = /\b(esta|essa|nesta|nessa|ultima|ultimo)\s+(foto|imagem)\b/.test(t) || (!!opts.hasAttachment && !mention);
  const hasTarget = !!mention || useLatest;
  const steps: ChatGalleryStep[] = [];

  if (/^[-*]?(ajuda|comandos)\s+(galeria|fotos?|imagens?)\b/.test(t) || t === '-galeria' || t === '*galeria' ||
      /^[-*/](ajuda|help|comandos)(\s+(galeria|fotos?|imagens?|editor|efeitos?))?$/.test(t) || t === '/search' || t === '/buscar' || /^[-*/](fundo|ambiente|background)$/.test(t) || /\b(como (uso|usar|funciona)|explica)\b[^.?!]{0,40}\b(chat|galeria|@foto|fotos)\b/.test(t)) {
    return { steps: [{ kind: 'help' }], mention, useLatest, instruction: raw };
  }


  // v254 chat cria efeito NOVO (não só os prontos do editor)
  const customMatch = raw.match(/\b(?:cria|criar|inventa|inventar|faz|fazer|gera|gerar)\b[^.?!]{0,24}?\b(?:um\s+)?efeito\s+(?:novo\s+)?(?:chamado\s+["'«]?([^"'».,;!?]{2,48})["'»]?)?/i)
    || raw.match(/\bnovo efeito\b\s*(?:chamado\s+["'«]?([^"'».,;!?]{2,48})["'»]?)?/i);
  if (customMatch) {
    const nm=(customMatch[1]||'').replace(/\s+(?:com|para|nesta|na|em)\b.*$/i,'').trim();
    const fn=folderNameFrom(raw); const mv=fn&&/\b(mete|move|guarda|guardar|poe|coloca|organiza)\b/.test(t)&&/\bpasta\b/.test(t);
    return { steps:[{kind:'custom-effect',customEffectName:nm||undefined},...(mv?[{kind:'move' as const,folderName:fn}]:[])], mention, useLatest: useLatest||!mention, instruction:raw };
  }
  // estilos-favoritos-v181: /favoritos · aplica o meu favorito X a @foto ·
  // guarda este estilo como favorito chamado X
  if (/^[-*/](favoritos?|estilos?|myfavorites?|favorites?)\b/.test(t) ||
      /\b(mostra|lista|quais|ver)\b[^.?!]{0,24}\b(meus\s+)?(favoritos|estilos guardados)\b/.test(t) ||
      /\bmeus favoritos\b/.test(t) && /\b(mostra|lista|quais|ver)\b/.test(t)) {
    return { steps: [{ kind: 'favorite-list' }], mention, useLatest, instruction: raw };
  }
  const favApplyMatch =
    raw.match(/\b(?:aplica|aplicar|usa|usar|poe|põe|mete|coloca)\b[^.?!]{0,24}?\b(?:meu\s+)?(?:estilo\s+)?favorito\b\s*["'«]?([^"'».,;!?]{0,48})/i) ||
    raw.match(/\b(?:aplica|usa)\b[^.?!]{0,16}?\bo meu estilo\b\s*["'«]?([^"'».,;!?]{0,48})/i);
  if (favApplyMatch) {
    let q = cleanName((favApplyMatch[1] || '')
      .replace(/@[\S]+(?:\s+\S+){0,3}/, ' ')
      .replace(/\b(?:a|na|no|em|para)\s+(?:esta|essa|ultima|foto|imagem)\b.*$/i, '')
      .replace(/\s+(?:a|na|no|em)\s*$/i, ''));
    if (/^(a|na|no|em|esta|essa|foto|imagem)$/i.test(q)) q = '';
    const fn=folderNameFrom(raw); const mv=fn&&/\b(mete|move|guarda|guardar|poe|coloca|organiza)\b/.test(t)&&/\bpasta\b/.test(t);
    return { steps: [{ kind: 'favorite-apply', favoriteQuery: q || undefined }, ...(mv?[{kind:'move' as const,folderName:fn}]:[])], mention, useLatest: useLatest || !mention, instruction: raw };
  }
  const favSaveMatch =
    raw.match(/\b(?:guarda|guardar|salva|salvar|mete|coloca)\b[^.?!]{0,32}?\b(?:favoritos?|meus estilos)\b(?:\s+(?:chamado|com o nome|nome))?\s*["'«]?([^"'».,;!?]{0,48})/i) ||
    raw.match(/\bficou (?:muito )?bom\b[^.?!]{0,32}?\b(?:guarda|guardar)\b[^.?!]{0,24}?\b(?:estilo|favorito)\b\s*["'«]?([^"'».,;!?]{0,48})/i);
  if (favSaveMatch) {
    const name = cleanName((favSaveMatch[1] || '').replace(/^chamado\s+/i, ''));
    return { steps: [{ kind: 'favorite-save', favoriteName: name || undefined, effectId: detectEffectId(raw) }], mention, useLatest, instruction: raw };
  }

  // -fotos / *fotos / mostra as minhas fotos da galeria
  if (/^\/(myphotos|minhasfotos|fotos?|galeria|gallery)\b/.test(t) ||
      /(^|\s)[-*]fotos?\b/.test(t) || /(^|\s)[-*]galeria\b/.test(t) ||
      /\b(mostra|lista|quais|ver)\b[^.?!]{0,30}\b(minhas\s+)?(fotos|imagens)\b[^.?!]{0,20}\b(galeria|tenho|guardadas?)\b/.test(t) ||
      /\bfotos da galeria\b/.test(t)) {
    steps.push({ kind: 'list' });
  }

  // -buscar gato / procura imagens de gato na internet/bibliotecas
  const webMatch =
    raw.match(/^[-*/](?:buscar|search|web|internet|biblioteca)\s+(.+)$/i) ||
    raw.match(/\b(?:procura|busca|pesquisa|importa|traz)\s+(?:imagens?|fotos?)?\s*(?:de\s+|sobre\s+)?(.+?)\s+(?:na\s+internet|na\s+web|nas\s+bibliotecas?|nas\s+fontes|de\s+fontes\s+gratuitas?)\b/i) ||
    raw.match(/\b(?:procura|busca|pesquisa)\s+(?:na\s+internet|na\s+web|nas\s+bibliotecas?)\s+(?:imagens?\s+|fotos?\s+)?(?:de\s+)?(.+)$/i);
  if (webMatch?.[1]) {
    const query = webMatch[1]
      .replace(/\s+(?:e\s+)?(?:mete|guarda|poe|coloca)\b.*$/i, '')
      .replace(/[.,;!?]+$/, '').trim();
    if (query) steps.push({ kind: 'web-search', query });
  }

  // fundo-ambiente-v177: -fundo noite · /background praia · -ambiente cidade
  // "troca o fundo de @carro para noite" · "mete @carro num ambiente de praia"
  const envMatch =
    raw.match(/^[-*/](?:fundo|ambiente|background|env)\s+(.+)$/i) ||
    raw.match(/\b(?:troca|trocar|muda|mudar|substitui|substituir|coloca|colocar|mete|por|põe|poe)\b[^.?!]{0,40}?\b(?:fundo|ambiente|cenario|cenário)\b\s*(?:de|para|por|em|num|numa)?\s*["'«]?([^"'».,;!?]{2,60})/i) ||
    raw.match(/\b(?:mete|coloca|poe|põe|por)\b[^.?!]{0,40}?\b(?:num|numa|em|no|na)\s+(?:ambiente|fundo|cenario|cenário)\s+(?:de\s+)?["'«]?([^"'».,;!?]{2,60})/i) ||
    raw.match(/\bquero\b[^.?!]{0,40}?\b(?:com\s+)?(?:fundo|ambiente)\s+(?:de\s+)?["'«]?([^"'».,;!?]{2,60})/i);
  let envQuery: string | undefined;
  if (envMatch?.[1]) {
    envQuery = envMatch[1]
      .replace(mention ? new RegExp('@["«]?' + mention.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '["»]?', 'i') : /@\S+/, ' ')
      .replace(/^\s*(?:para|de|em)\s+/i, ' ')
      .replace(/\s+(?:e\s+)?(?:mete|guarda|poe|coloca|cria)\b.*$/i, '')
      .replace(/\s+(?:na|para a|para)\s+pasta\b.*$/i, '')
      .replace(/\s+(?:e\s+)?(?:nome da camada|coloca nome)\b.*$/i, '')
      .replace(/^(?:de|para|em|num|numa)\s+/i, '')
      .replace(/[.,;!?]+$/, '').replace(/\s+/g, ' ').trim();
    if (envQuery && !/^(fundo|ambiente)$/i.test(envQuery)) {
      steps.push({ kind: 'environment', envQuery });
    } else envQuery = undefined;
  }

  const folderName = folderNameFrom(raw);
  const wantsCreateFolder = /\b(cria|criar|faz|fazer|nova|add|adiciona|adicionar)\b[^.?!]{0,20}\b(pasta|folder)\b/.test(t) || /^pasta\s*[:\-]/.test(t); // ai-sandbox-compilar-testar-v198: add folder/pasta pelo chat
  const wantsMove = /\b(mete|move|mover|guarda|guardar|poe|coloca|colocar|organiza)\b/.test(t) && /\bpasta\b/.test(t);
  if (folderName && wantsCreateFolder) steps.push({ kind: 'create-folder', folderName });
  if (folderName && wantsMove && (hasTarget || steps.some((s) => s.kind === 'web-search'))) {
    steps.push({ kind: 'move', folderName });
  } else if (folderName && wantsCreateFolder && hasTarget && /\b(mete|guarda|poe|coloca)\b/.test(t)) {
    steps.push({ kind: 'move', folderName });
  }

  const renameMatch =
    raw.match(/\b(?:renomeia|renomear)\s+@(?:"[^"]+"|\S+(?:\s+\S+){0,3}?)\s+para\s+["'«]?([^"'».,;!?]{1,48})/i) ||
    raw.match(/\bmuda\s+o\s+nome\s+d[ae]\s+@(?:"[^"]+"|\S+(?:\s+\S+){0,3}?)\s+para\s+["'«]?([^"'».,;!?]{1,48})/i);
  if (renameMatch?.[1] && mention) steps.push({ kind: 'rename', newName: cleanName(renameMatch[1]) });

  if (hasTarget && /\b(desafixa|desfixa|tira o fixo)\b/.test(t)) steps.push({ kind: 'pin', pinned: false });
  else if (hasTarget && /\bfixa(r)?\b/.test(t) && !/\bfix[ao]\b/.test(t.replace(/\bfixar?\b/, ''))) steps.push({ kind: 'pin', pinned: true });

  if (hasTarget && /\bmarca\b/.test(t) && /\b(boa|bom|aprovada?)\b/.test(t)) steps.push({ kind: 'feedback', feedback: 'ok' });
  else if (hasTarget && /\bmarca\b/.test(t) && /\b(ma|mau|rejeitada?)\b/.test(t)) steps.push({ kind: 'feedback', feedback: 'nok' });

  if (hasTarget && /\baprende\b/.test(t)) steps.push({ kind: 'learn' });

  // slash-aliases-camada-v176: "coloca nome carro na camada" / "nome da camada: carro"
  const layerNameMatch =
    raw.match(/\bnome\s+d[ae]\s+camada\s*(?:e|é|:|=)?\s*["'«]?([^"'».,;!?]{1,48})/i) ||
    raw.match(/\bcamada\s+(?:chamada|com\s+(?:o\s+)?nome)\s*["'«]?([^"'».,;!?]{1,48})/i) ||
    raw.match(/\b(?:coloca|colocar|poe|põe|por|mete|da|dá|dar)\s+(?:o\s+)?nome\s+["'«]?([^"'».,;!?]{1,48}?)\s+(?:na|à|a)\s+camada\b/i) ||
    raw.match(/\bnomeia\s+(?:a\s+)?camada\s+(?:de\s+)?["'«]?([^"'».,;!?]{1,48})/i);
  const layerName = layerNameMatch?.[1]
    ? cleanName(layerNameMatch[1].split(/\s+(?:e\s+(?:remove|tira|apaga|aplica|mete|guarda)|depois)\b/i)[0])
    : undefined;
  const effectId = detectEffectId(raw);
  const removeBackground = /\b(remove|remover|tira|tirar|apaga|apagar)\b[^.?!]{0,16}\bfundo\b/.test(t);
  const textOverlayMatch = raw.match(/\bescreve\s+["'«]([^"'»]{1,60})["'»]/i)
    || raw.match(/\b(?:mete|coloca|poe|põe|adiciona)\s+(?:o\s+)?texto\s*[:\-]?\s*["'«]?([^"'».,;!?]{1,60})/i)
    || raw.match(/\btexto\s+(?:na|nesta|nessa)\s+(?:foto|imagem)\s*[:\-]?\s*["'«]?([^"'».,;!?]{1,60})/i);
  const tNoLayer = layerName ? t.replace(normText(layerName), ' ') : t;
  const naturalEditIntent =
    /\b(mais luz|mais clar|clarear|escurecer|mais escur|contraste|cores vivas|mais cor|menos cor|preto e branco|sepia|vintage|mais quente|mais frio|desfoc|vinheta|roda|rodar|gira|espelha|nitid|suave|pastel|satur|melhora|melhorar|ajusta|ajustar|edita|editar|aplica|aplicar|efeito)\b/.test(tNoLayer);
  const wantsEdit = !!effectId || removeBackground || !!textOverlayMatch || naturalEditIntent;
  const editTarget = hasTarget || !!layerName || /\b(na|a|esta|essa|nesta|nessa)\s+(foto|imagem)\b/.test(t);
  if (wantsEdit && editTarget && !envQuery && !steps.some((s) => s.kind === 'web-search')) {
    // "melhora esta foto" sem efeito nomeado = auto-ajuste inteligente.
    const autoImprove = !effectId && !removeBackground && !textOverlayMatch &&
      /\b(melhora|melhorar|ajusta|ajustar|profissional|perfeita)\b/.test(t) &&
      !/\b(mais luz|mais clar|escurecer|contraste|cores|preto e branco|sepia|quente|frio|desfoc|vinheta|roda|espelha|suave|pastel|satur|nitid)\b/.test(t);
    steps.push({
      kind: 'edit',
      effectId: effectId || (autoImprove ? 'auto-ajuste' : undefined),
      removeBackground: removeBackground || undefined,
      textOverlay: textOverlayMatch?.[1]?.split(/\s+(?:nesta|nessa|na|esta|essa)\s+(?:foto|imagem)\b/i)[0].split(/\s+e\s+(?:guarda|mete|aplica|move|coloca)\b/i)[0].trim() || undefined,
    });
  } else if (hasTarget && /\babre\b/.test(t) && /\beditor\b/.test(t)) {
    steps.push({ kind: 'open-editor' });
  }

  if (layerName && (hasTarget || steps.some((s) => s.kind === 'edit'))) {
    steps.push({ kind: 'layer-name', layerName });
  } else if (layerName && !steps.length) {
    steps.push({ kind: 'layer-name', layerName });
  }

  if (!steps.length) return null;
  return { steps, mention, useLatest: useLatest || (!mention && steps.some((s) => s.kind === 'layer-name' || s.kind === 'edit' || s.kind === 'environment')) || undefined, instruction: raw };
}

/** v255: imagem/efeito explícito vence rotas 3D/jogo. Só perde quando o
 * pedido é claramente criar/alterar um jogo/cena/personagem 3D. */
export function isExplicitImageGalleryPrompt(text: string, task: ChatGalleryTask | null): boolean {
  if (!task?.steps.length) return false;
  const t = normText(text);
  const gameTarget = /\b(jogo|game|estudio 3d|jogo 3d|cena 3d|mapa do jogo|personagem do jogo|no jogo|ao jogo|para o jogo)\b/.test(t);
  const imageTarget = !!task.mention || /\b(foto|imagem|galeria|editor de imagem|nesta foto|nesta imagem)\b/.test(t) || /^[-*/](help|ajuda|myphotos|minhasfotos|fotos?|galeria|search|buscar|fundo|ambiente|background|favoritos?)\b/.test(t);
  const effectTarget = task.steps.some((x) => ['custom-effect','favorite-apply','favorite-save','create-folder','move','list','web-search'].includes(x.kind));
  if (gameTarget && !/\b(nesta|esta|essa|ultima)\s+(foto|imagem)\b/.test(t)) return false;
  return imageTarget || effectTarget;
}
/** v263+v266: pedido COMBINADO jogo+imagem («cria um jogo … e uma
 * imagem/capa …», «mostra imagem», «mapa fechado tipo Subway + imagem»).
 * «sem imagem»/«não mostres imagem» NÃO gera imagem. */
export function parseCombinedGameImage(text: string): ImageGenerationIntent | null {
  const raw = String(text || '').trim(); const t = normText(raw);
  const gameTarget = /\b(jogo|game)\b/.test(t)
    || (/\b(mapa|mundo|cenario)\b/.test(t) && /\b(subway|endless|metro|comboios?|tunel|3 faixas|tres faixas)\b/.test(stripNegatedTerms(t)));
  if (!gameTarget) return null;
  // imagem negada e sem pedido positivo depois de «mas» = só jogo
  const positive = stripNegatedTerms(t);
  if (!/\b(imagem|foto|capa|poster|cartaz|ilustracao)\b/.test(positive)) return null;
  const m = raw.match(/(?:\b(?:e|com|mais|tambem|quero|queria)\s+(?:tambem\s+)?(?:(?:cria|gera|faz|desenha|mostra(?:-me)?|mete|poe|coloca|quero|queria)\s+)?(?:uma\s+|a\s+)?(?:imagem|foto|capa|poster|cartaz|ilustra[çc][ãa]o)|\+\s*(?:uma\s+)?(?:imagem|foto|capa|poster|cartaz)|[,;]\s*(?:uma\s+)?(?:imagem|foto|capa|poster|cartaz)|mostra\s+(?:uma\s+)?imagem)\b[\s:,]*(?:de\s+|com\s+|sobre\s+|para\s+)?(.*)$/i)
    || raw.match(/\b(?:imagem|foto|capa|poster|cartaz)\b[\s:,]*(?:de\s+|com\s+|sobre\s+|para\s+)?(.*)$/i);
  if (!m) return null;
  let prompt = (m[1] || '').trim().replace(/[.!?]+$/, '').trim();
  prompt = prompt.replace(/[,;]?\s*(feedback|fontes|e fontes)\b.*$/i, '').trim();
  prompt = prompt.replace(/\s+e\s+(?:cria|faz|gera)\s+(?:um\s+)?(?:jogo|mapa)\b.*$/i, '').trim();
  prompt = prompt.replace(/^(?:capa\s+)?(?:do|da|de)\s+/i, '').trim(); // v266 «capa do túnel» -> «túnel»
  if (!prompt || prompt.length < 3 || /^(feedback|fontes)\b/i.test(prompt)) prompt = `Capa do jogo: ${raw}`;
  else if (/^(do|da|deste|desse)\s+jogo\b/i.test(prompt)) prompt = `Capa do jogo: ${raw}`;
  return { prompt, folderName: folderNameFrom(raw) || 'Capas de jogos' };
}
export function validateCombinedGameImage(): boolean {
  return parseCombinedGameImage('Cria um jogo tipo Subway com tiros e cria uma imagem de capa do metro à noite')?.folderName === 'Capas de jogos'
    && /metro/.test(parseCombinedGameImage('Cria um jogo tipo Subway com tiros e cria uma imagem de capa do metro à noite')?.prompt || '')
    && parseCombinedGameImage('Cria um jogo shooter no metro, mostra uma imagem aleatória, dá feedback e fontes') !== null
    && parseCombinedGameImage('cria um jogo de tiros') === null
    && parseCombinedGameImage('cria uma imagem de um gato') === null
    && parseCombinedGameImage('cria um mapa fechado tipo Subway sem tiros e com uma imagem de capa do túnel') !== null
    && parseCombinedGameImage('cria um jogo Subway + imagem do túnel neon') !== null
    && parseCombinedGameImage('cria um jogo Subway sem imagem') === null
    && parseCombinedGameImage('cria um jogo Subway e não mostres imagem') === null
    && parseCombinedGameImage('cria um mapa de aldeia e uma imagem da aldeia') === null;
}
export function validateImageRoutePrecedence(): boolean {
  const cases: Array<[string, boolean]> = [
    ['cria um efeito novo chamado Noite Neon nesta foto', true],
    ['aplica neon a @carro', true],
    ['aplica neon glow nesta foto', true],
    ['/help', true],
    ['cria um jogo de tiros com efeito neon', false],
    ['mete um efeito neon no jogo', false],
  ];
  const folderOk = folderNameFrom('mete @carro na pasta Editadas e aplica neon') === 'Editadas'
    && folderNameFrom('cria a pasta Viagens e mete @praia lá') === 'Viagens';
  const projects = [{id:'a',name:'Arte Final'},{id:'b',name:'Arte Antiga'},{id:'c',name:'Editadas'}] as Project[];
  const folderMatchOk = findProjectByName(projects,'Editadas')?.id==='c' && findProjectByName(projects,'Arte')===undefined;
  const genOk = parseImageGenerationIntent('Podes criar uma imagem de um robô azul e guarda na pasta Robôs?')?.folderName==='Robôs' && !/pasta/.test(parseImageGenerationIntent('Podes criar uma imagem de um robô azul e guarda na pasta Robôs?')?.prompt||'') && parseChatGalleryTask('mete o texto Olá nesta foto')?.steps.some((x)=>x.kind==='edit')===true
    && parseImageGenerationIntent('faz-me uma foto de Lisboa à noite')?.prompt.includes('Lisboa') === true
    && parseImageGenerationIntent('cria um jogo de tiros')===null
    && parseImageGenerationIntent('melhora esta foto')===null
    && parseImageGenerationIntent('/search gato')===null;
  const moveOk = parseChatGalleryTask('cria um efeito novo chamado Neon nesta foto e guarda na pasta Editadas')?.steps.some((x)=>x.kind==='move'&&x.folderName==='Editadas')===true;
  return cases.every(([text, expected]) => isExplicitImageGalleryPrompt(text, parseChatGalleryTask(text)) === expected) && folderOk && folderMatchOk && genOk && moveOk;
}

/** Pontua uma foto da galeria contra a @menção (nome/título/tags/objetos). */
export function scoreGalleryMatch(item: GalleryItem, mention: string): number {
  const q = normText(mention);
  if (!q) return 0;
  const fields: Array<[string, number]> = [
    [item.name || '', 100],
    [item.visionTitle || '', 90],
    [item.prompt || '', 60],
    [(item.tags || []).join(' '), 55],
    [(item.objects || []).join(' '), 55],
    [item.description || '', 35],
    [item.meaning || '', 35],
  ];
  let best = 0;
  for (const [rawField, weight] of fields) {
    const field = normText(rawField);
    if (!field) continue;
    if (field === q) best = Math.max(best, weight + 40);
    else if (field.startsWith(q)) best = Math.max(best, weight + 20);
    else if (field.includes(q)) best = Math.max(best, weight);
    else {
      const words = q.split(' ').filter((w) => w.length > 2);
      const hits = words.filter((w) => field.includes(w)).length;
      if (words.length && hits) best = Math.max(best, Math.round(weight * (hits / words.length) * 0.8));
    }
  }
  if (item.pinned) best += 3;
  return best;
}

export function findGalleryItem(
  gallery: GalleryItem[],
  mention: string,
): { item: GalleryItem; score: number; alternatives: GalleryItem[] } | null {
  const scored = gallery
    .map((item) => ({ item, score: scoreGalleryMatch(item, mention) }))
    .filter((x) => x.score >= 30)
    .sort((a, b) => b.score - a.score || b.item.createdAt - a.item.createdAt);
  if (!scored.length) return null;
  return {
    item: scored[0].item,
    score: scored[0].score,
    alternatives: scored.slice(1, 4).map((x) => x.item),
  };
}

export function findProjectByName(projects: Project[], name: string): Project | undefined {
  const q = normText(name);
  if (!q) return undefined;
  const exact = projects.filter((p) => normText(p.name) === q);
  if (exact.length) return exact[0];
  if (q.length < 3) return undefined;
  // v260: substring só quando inequívoca; "Arte" não escolhe "Arte Final"
  // se também existir "Arte Antiga" — nesse caso cria/usa a pasta exata pedida.
  const fuzzy = projects.filter((p) => {
    const n = normText(p.name);
    return n.startsWith(q) || q.startsWith(n) || (q.length >= 5 && n.includes(q));
  });
  return fuzzy.length === 1 ? fuzzy[0] : undefined;
}

export interface ImageGenerationIntent { prompt: string; folderName?: string; count?: number } // v339 count: candidatas pedidas (2-4)
/** v260: intenção de gerar imagem em linguagem natural, sem roubar jogo,
 * edição de foto existente, pesquisa ou pergunta informativa. */
export function parseImageGenerationIntent(text: string): ImageGenerationIntent | null {
  const raw = text.trim();
  if (!raw) return null;
  const t = normText(raw);
  if (/^(como|o que|qual|quais|quando|onde|porque|porquê)\b/.test(t) && !/\b(cria|gera|faz|desenha)\b/.test(t)) return null;
  if (/\b(jogo|game|estudio 3d|jogo 3d|cena 3d|personagem 3d|mapa do jogo)\b/.test(t)) return null;
  if (/^[-*/](search|buscar|myphotos|fotos|galeria|help|ajuda)\b/.test(t)) return null;
  if (/\b(nesta|esta|essa|ultima)\s+(foto|imagem)\b/.test(t) && /\b(edita|melhora|aplica|remove|tira|troca|escreve|mete texto|coloca texto)\b/.test(t)) return null;
  const countWord = t.match(/\b(2|3|4|duas|dois|tres|quatro|varias|varios|opcoes|opções)\b/);
  const count = countWord ? ({'2':2,'duas':2,'dois':2,'3':3,'tres':3,'4':4,'quatro':4,'varias':3,'varios':3,'opcoes':3,'opções':3} as Record<string,number>)[countWord[1]] : undefined;
  const m = raw.match(/^(?:por favor[, ]*)?(?:podes\s+|consegues\s+|quero que\s+|queria que\s+)?(?:gera|gerar|cria|criar|faz|fazer|desenha|desenhar|produz|produzir|mostra-me|mostra|quero|queria)\s*(?:-me\s+)?(?:uma|um|a|o|2|3|4|duas|dois|tr[êe]s|quatro|v[áa]rias|v[áa]rios)?\s*(imagens|fotos|ilustra[çc][õo]es|desenhos|op[çc][õo]es|imagem|foto|ilustra[çc][ãa]o|desenho|avatar|log[óo]tipo|poster|cartaz|wallpaper)\b[\s:,]*(?:de\s+|com\s+|sobre\s+)?(.*)$/i)
    || raw.match(/^(imagens|fotos|imagem|foto|ilustra[çc][ãa]o|desenho|avatar|log[óo]tipo|poster|cartaz|wallpaper)\s+(?:de|com|sobre)\s+(.+)$/i);
  if (!m) return null;
  const folderName = folderNameFrom(raw);
  let prompt = (m[2] || '').trim();
  prompt = prompt
    .replace(/\s+(?:e\s+)?(?:mete|guarda|poe|coloca|organiza)\b[^.?!]*\bpasta\b[^.?!]*[.!?]?$/i, '')
    .replace(/\s+na pasta\b[^.?!]*[.!?]?$/i, '')
    .replace(/[.!?]+$/, '').trim();
  if (!prompt || /^(nova|novo|bonita|bonito|fixe)$/i.test(prompt)) prompt = raw;
  return { prompt, folderName, count }; // v339
}

/** Sugestões seguintes clicáveis depois de uma tarefa (gestão de ideias). */
export function buildTaskSuggestions(label: string, folderName?: string): string[] {
  const ref = `@"${label}"`;
  const out = [
    `Aplica o meu favorito a ${ref}`,
    `Aplica Super HD a ${ref}`,
    `Aplica Animé a ${ref}`,
    `Troca o fundo de ${ref} para noite`,
    `Melhora ${ref} e guarda na pasta ${folderName || 'Editadas'}`,
    '/myphotos',
  ];
  return Array.from(new Set(out)).slice(0, 4);
}

export const CHAT_GALLERY_HELP = [
  '🆘 **Help imagem** — `/help` ou `-help`.\n📸 **Chat ligado à galeria** — a mesma edição do editor, mas a falar aqui. Como funciona:',
  '1️⃣ Escolhe a foto: `/myphotos` (ou `-fotos`) lista a galeria aqui no chat; escreve `@` e toca na miniatura, ou diz `@nome da foto`. Também podes anexar uma foto e dizer o que queres.',
  '2️⃣ Diz a tarefa em linguagem simples e eu executo passo a passo, mostro o resultado aqui no chat e guardo uma cópia nova na galeria (o original fica intacto).',
  '• `/search gato` (ou `-buscar gato`) — pesquisar nas bibliotecas licenciadas (Openverse/Wikimedia sem chave; Pexels/Pixabay/Unsplash com a tua chave) e importar com atribuição guardada',
  '• `-fundo noite` · `-ambiente praia` · `/background cidade` — trocar o ambiente da foto (@carro ou a última): recorto o sujeito, busco um fundo real licenciado, adapto luz/sombra/cor para parecer que esteve lá e guardo no chat + galeria, com camadas “Fundo ambiente” e sujeito nomeadas',
  '• “Troca o fundo de @carro para um ambiente de noite e guarda na pasta Editadas” — o mesmo, a falar normal',
  '• “Remove o fundo de @carro e coloca nome carro na camada” — editar + nomear a camada',
  '• “Aplica Animé a @carro” / “Melhora esta foto” / “aplica flash” (com anexo) — efeitos e ajustes pelo chat',
  '• ⭐ Favoritos: “guarda este estilo como favorito chamado Noite neon” guarda a receita (efeito+opções); `/favoritos` lista os teus estilos; “aplica o meu favorito Noite neon a @carro” reutiliza — a IA aprende como gostas de editar',
  '• “Cria a pasta Viagens e mete @praia lá” — organizar por pastas',
  '• “Renomeia @carro para Audi”, “Fixa @gato”, “Aprende @gato”, “Abre @gato no editor”',
  '✨ **Efeito novo inventado pelo chat:** “cria um efeito novo chamado Noite Neon com neon quente e cores vivas nesta foto” — crio a receita, aplico e guardo como favorito reutilizável.',
  'Exemplo completo: escreve `/myphotos`, toca numa foto para ficar `@carro` e depois escreve `-fundo noite`.',
].join('\n');
