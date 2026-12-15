// jogo-3d-chat-preview-v187: o chat principal programa o jogo 3D.
// Sem aba 2D: criar personagem/sprite, papéis jogáveis, física, pontos,
// vidas, câmara, animações, auto-correção e pré-visualização separada —
// tudo em linguagem natural ou comandos /jogo, /preview.
import type { GalleryItem } from '../types/spaceMemory';
import { galleryItemLabel, normText } from './chatGalleryTasks';
import {
  addGalleryCharacter3D, animationFromText, DEFAULT_GAME3D, makeObject3D, sanitizeGame3DConfig, sanitizeStudio3DProject,
  type Animation3DKind, type Game3DRole, type Object3D, type Studio3DProject,
} from './studio3d';
import { applyGameReference, cameraFromText, findGameReference, GAME_SKILL_HELP, referenceMessage } from './gameSkill3d'; // skill-3d-inteligente-v188
import { controlProfile, controlProfileFromText, controlsSummary } from './gameControls'; // preview-fullscreen-controlos-v190
import { applyWorldFromText, normalizeWorld3D, worldLabel } from './terrain3d'; // mundo-grande-terreno-ambientes-v194

export const game3dVersion = 'jogo-3d-chat-preview-v187';

export const GAME3D_ROLE_LABEL: Record<Game3DRole, string> = {
  player: 'Jogador', enemy: 'Inimigo', npc: 'NPC', item: 'Item/estrela',
  background: 'Fundo/chão', prop: 'Objeto/cenário',
};

export interface Game3DChatCommand {
  kind: 'open' | 'help' | 'preview' | 'create' | 'program' | 'repair' | 'add-gallery' | 'reference' | 'camera' | 'rule' | 'skill' | 'save-game' | 'list-games' | 'open-game' | 'save-reference' | 'world' | 'remix-game' | 'delete-game' | 'reuse-game';
  folder?: string;
  role: Game3DRole;
  mention?: string;
  name?: string;
  animation: Animation3DKind;
  instruction: string;
}

const roleFromText = (t: string): Game3DRole =>
  /\binimigo\b/.test(t) ? 'enemy'
    : /\bnpc\b/.test(t) ? 'npc'
      : /\b(item|estrela|moeda|power ?up)\b/.test(t) ? 'item'
        : /\b(fundo|cenario|chao)\b/.test(t) ? 'background' : 'player';

export function parseGame3DChatCommand(text: string): Game3DChatCommand | null {
  const raw = text.trim();
  const t = normText(raw);
  const mention = raw.match(/@"([^"]+)"|@([\p{L}\p{N}_-]+)/u)?.slice(1).find(Boolean);
  const animation = animationFromText(t);
  const role = roleFromText(t);
  const name = raw.match(/chamad[oa]\s+["“]?([\p{L}\p{N} _-]{1,28}?)[”"]?(?=\s+(?:a\s|e\s|com\s)|$)/iu)?.[1]?.trim();

  if (/^\/(jogo|jogo3d|game|game3d)\s+(ajuda|help)\b/.test(t) || /como (crio|faco|programo|uso).{0,36}jogo/.test(t)) {
    return { kind: 'help', role, mention, name, animation, instruction: raw };
  }
  // v254 intent: destrutivo vence preview na mesma frase (nunca abrir popup/jogo por engano)
  if (/\b(apaga|apagar|elimina|eliminar|remove|remover|destroi|destruir)\b.{0,32}\bjogo\b/.test(t) && !/\b(nao|não)\s+(apaga|elimina|remove)/.test(t)) {
    const gameName = raw.match(/jogo\s+(?:chamado\s+)?["“]?([\p{L}\p{N} _-]{1,32}?)(?:["”]|\s+e\s+(?:pre|pré|jogar|testar)|$)/iu)?.[1]?.trim();
    return { kind:'delete-game', role, mention, name: gameName || name, animation, instruction: raw };
  }
  if (/^\/(preview|previsualizar|jogar|testar-jogo)\b/.test(t)
    || /\b(pre[- ]?visualizar|previsualizacao|testar|jogar|abrir)\b.{0,28}\bjogo\b/.test(t)
    || /\bjogo\b.{0,28}\b(pre[- ]?visualizar|testar|jogar)\b/.test(t)) {
    return { kind: 'preview', role, mention, name, animation, instruction: raw };
  }
  if (/^\/(jogo|jogo3d|game|game3d)\b/.test(t) || /^(abre|mostra) (o )?(estudio )?(do )?jogo( 3d)?\b/.test(t)) {
    return { kind: 'open', role, mention, name, animation, instruction: raw };
  }

  // v245 projetos de jogos: remix/versoes, apagar sincronizado, reutilizar
  if (/\b(remix|versao (dois|2|nova)|cria(r)? (a )?v\d+)\b/.test(t) && /\bjogo\b/.test(t)) {
    const gameName = raw.match(/jogo\s+(?:chamado\s+)?["“]?([\p{L}\p{N} _-]{1,32}?)(?:["”]|\s+(?:para|com|e)\b|$)/iu)?.[1]?.trim();
    return { kind:'remix-game', role, mention, name: gameName || name, animation, instruction: raw };
  }
  if (/\b(apaga|apagar|elimina|eliminar|remove|remover)\b.{0,24}\bjogo\b/.test(t)) {
    const gameName = raw.match(/jogo\s+(?:chamado\s+)?["“]?([\p{L}\p{N} _-]{1,32}?)(?:["”]|$)/iu)?.[1]?.trim();
    return { kind:'delete-game', role, mention, name: gameName || name, animation, instruction: raw };
  }
  if (/\b(reutiliza|reutilizar|replica|replicar|aproveita)\b/.test(t) && /\b(jogo|tiro|arma|mapa|musica|cheats?)\b/.test(t)) {
    const gameName = raw.match(/jogo\s+(?:chamado\s+)?["“]?([\p{L}\p{N} _-]{1,32}?)(?:["”]|\s+(?:para|neste|no)\b|$)/iu)?.[1]?.trim();
    return { kind:'reuse-game', role, mention, name: gameName || name, animation, instruction: raw };
  }
  // biblioteca-jogos-guardados-v189
  if (/^\/(jogos|biblioteca|meus-jogos|projetos-de-jogos|projetos-jogos)\b/.test(t) || /\b(mostra|lista|ver)\b.{0,24}\b(jogos guardados|meus jogos|biblioteca de jogos)\b/.test(t)) return { kind:'list-games', role, mention, name, animation, instruction: raw };
  if (/\bguarda(r)?\b.{0,30}\breferencia\b/.test(t) || /^referencia\s*:/.test(t)) return { kind:'save-reference', role, mention, name, animation, instruction: raw };
  if (/\bguarda(r)?\b.{0,36}\bjogo\b/.test(t) || /^\/guardar-jogo\b/.test(t)) {
    const folder = raw.match(/pasta\s+["“]?([\p{L}\p{N} _-]{1,30}?)["”]?(?=\s+(?:com|e\s)|$)/iu)?.[1]?.trim();
    return { kind:'save-game', role, mention, name, folder, animation, instruction: raw };
  }
  if (/\b(abre|abrir|carrega|carregar|continua|continuar)\b.{0,20}\bjogo\b/.test(t) && !/estudio/.test(t)) {
    const gameName = raw.match(/jogo\s+(?:chamado\s+)?["“]?([\p{L}\p{N} _-]{1,32}?)["”]?$/iu)?.[1]?.trim();
    return { kind:'open-game', role, mention, name: gameName || name, animation, instruction: raw };
  }
  if (/^\/(skill3d|skill-3d|referencias|referencias-jogo)\b/.test(t) || /skill (3d|do jogo|inteligente)/.test(t)) return { kind:'skill', role, mention, name, animation, instruction: raw };
  if (/\bregra (do jogo|nova|minha regra)\b\s*[:\-]?/.test(t) || /^regra\s*:/.test(t)) return { kind:'rule', role, mention, name, animation, instruction: raw };
  if (cameraFromText(raw) && /\b(camera|camara|vista|angulo)\b/.test(t)) return { kind:'camera', role, mention, name, animation, instruction: raw };
  if (/\b(mundo|terreno|ambiente|mapa|bioma|infinito|endless|runner|subway)\b/.test(t) && /\b(cria|faz|gera|muda|troca|poe|coloca|quero|grande|maior|enorme|novo|infinito|endless|runner|subway|loop|finito|montanhas?|deserto|floresta|ilha|cidade|neve|canion|planicie|64|96)\b/.test(t) && !/\bjogo tipo\b/.test(t)) return { kind:'world', role, mention, name, animation, instruction: raw };
  const ref = findGameReference(raw);
  const youtubeRef = /(youtube\.com|youtu\.be)/.test(t) && /\b(jogo|parecido|referencia|gostei|tipo)\b/.test(t);
  if ((ref && /\b(jogo|tipo|estilo|parecido|referencia|cria|faz|quero)\b/.test(t)) || youtubeRef) return { kind:'reference', role, mention, name, animation, instruction: raw };
  const wantsFix = /\b(corrige|corrigir|conserta|repara|arranja|nao (anda|mexe|salta|funciona)|esta (parado|travado|bugado))\b/.test(t);
  if (wantsFix && /\b(jogo|personagem|boneco|jogador|3d)\b/.test(t)) {
    return { kind: 'repair', role, mention, name, animation, instruction: raw };
  }
  const wantsProgram = /\b(programa|programar|faz|fazer|poe|coloca|ativa|ativar|configura|muda|aumenta|diminui)\b/.test(t)
    && /\b(jogo|jogador|personagem|inimigo|gravidade|pontos|vidas|camera|controlos|controles|gamepad|teclado|salto|saltar|andar|correr|patrulha|estrelas|moedas|objetivo|nivel)\b/.test(t)
    && (/\bjogo\b/.test(t) || /\b(gravidade|pontos|vidas|camera|controlos|controles|patrulha|objetivo)\b/.test(t));
  if (wantsProgram) return { kind: 'program', role, mention, name, animation, instruction: raw };

  const wantsCreate = /\b(cria|criar|faz|fazer|adiciona|adicionar|mete|meter|coloca|usa|usar|transforma|quero)\b/.test(t);
  if (wantsCreate && /\bjogo\b/.test(t)) {
    return { kind: mention ? 'add-gallery' : 'create', role, mention, name, animation, instruction: raw };
  }
  if (mention && wantsCreate && /\b(inimigo|npc|jogador)\b/.test(t)) {
    return { kind: 'add-gallery', role, mention, name, animation, instruction: raw };
  }
  return null;
}

function ensurePlayable(pIn: Studio3DProject, steps: string[]): Studio3DProject {
  const p = sanitizeStudio3DProject(pIn); // v207 game sanitize: NaN/índices/config
  let objects = p.objects.map((o) => ({ ...o }));
  if (!objects.some((o) => o.kind === 'plane')) {
    const floor = makeObject3D('plane', 'Chão', '#14532d');
    floor.locked = true; floor.collection = 'Cena'; floor.role = 'background';
    objects = [floor, ...objects];
    steps.push('chão/cenário criado');
  }
  let player = objects.find((o) => o.role === 'player')
    || objects.find((o) => (o.kind === 'character' || o.kind === 'ball' || o.kind === 'sprite' || o.kind === 'glb') && o.visible); // v280 GLB jogador
  if (!player) {
    player = makeObject3D('glb', 'Jogador', '#10b981'); // v280 (ensureAnimatedPlayer mete GLB default)
    objects.push(player);
    steps.push('jogador criado');
  }
  objects = objects.map((o) => o.id === player!.id
    ? { ...o, role: 'player' as const, visible: true, locked: false, collection: 'Jogo · Jogador', animation: o.animation === 'none' ? 'walk' as const : o.animation }
    : o.role === 'player' ? { ...o, role: 'npc' as const } : o);
  if (!objects.some((o) => o.role === 'item')) {
    const star = makeObject3D('sphere', 'Estrela', '#f59e0b');
    star.role = 'item'; star.collection = 'Jogo · Itens';
    star.x = 1.8; star.y = -0.2; star.sx = star.sy = star.sz = 0.55; star.animation = 'bounce';
    objects.push(star);
    steps.push('estrela de pontos adicionada');
  }
  if (!objects.some((o) => o.role === 'enemy')) {
    const enemy = makeObject3D('capsule', 'Inimigo', '#a855f7');
    enemy.role = 'enemy'; enemy.collection = 'Jogo · Inimigos';
    enemy.x = 3.1; enemy.y = -0.25; enemy.animation = 'walk';
    objects.push(enemy);
    steps.push('inimigo em patrulha adicionado');
  }
  // Teto 40 sem deitar fora jogador/chão/item/inimigo recém-criados.
  if (objects.length > 40) {
    const keep = new Set(objects.filter((o) => o.role === 'player' || o.kind === 'plane' || o.role === 'item' || o.role === 'enemy').map((o) => o.id));
    const rest = objects.filter((o) => !keep.has(o.id));
    objects = [...objects.filter((o) => keep.has(o.id)), ...rest].slice(0, 40);
    steps.push('cena limitada a 40 objetos (essenciais preservados)');
  }
  return {
    ...p,
    objects,
    game: { ...sanitizeGame3DConfig(p.game), enabled: true },
    updatedAt: Date.now(),
  };
}

export function repairGame3D(p: Studio3DProject): { project: Studio3DProject; steps: string[] } {
  const steps: string[] = [];
  let project = ensurePlayable(p, steps);
  const rawGame = project.game || ({} as typeof DEFAULT_GAME3D);
  const game = sanitizeGame3DConfig(rawGame);
  if (game.gravity !== rawGame.gravity) steps.push('gravidade saneada');
  if (game.moveSpeed !== rawGame.moveSpeed) steps.push('velocidade do jogador saneada');
  if (game.jumpPower !== rawGame.jumpPower) steps.push('salto saneado');
  if (game.enemySpeed !== rawGame.enemySpeed || game.lives !== rawGame.lives || game.scoreTarget !== rawGame.scoreTarget) steps.push('inimigo/vidas/objetivo saneados');
  if (!game.cameraFollow) { game.cameraFollow = true; steps.push('câmara a seguir o jogador ligada'); }
  project = {
    ...project, game,
    objects: project.objects.map((o) => o.role === 'player'
      ? { ...o, visible: true, locked: false, y: Math.max(Number.isFinite(o.y) ? o.y : 0, -0.1), animation: o.animation === 'none' ? 'walk' as const : o.animation }
      : o),
  };
  if (!steps.length) steps.push('jogador visível, controlos, gravidade, salto e câmara verificados');
  return { project, steps };
}

export function applyGame3DChatCommand(
  p: Studio3DProject,
  cmd: Game3DChatCommand,
  galleryItem?: GalleryItem | null,
): { project: Studio3DProject; message: string; steps: string[]; preview: boolean } {
  const t = normText(cmd.instruction);
  const steps: string[] = [];
  let project: Studio3DProject = { ...p, game: { ...DEFAULT_GAME3D, ...(p.game || {}), enabled: true }, world: normalizeWorld3D(p.world) };

  if (cmd.kind === 'world') {
    const applied = applyWorldFromText(project.world, cmd.instruction);
    if (!applied) return { project:p, steps:[], preview:false, message:'🌍 Diz por exemplo: “mundo Minecraft 64”, “mundo infinito”, “jogo endless runner tipo Subway”, “cria um mapa de floresta com rio” ou “novo terreno”.' };
    project = ensurePlayable({ ...project, world: applied.world }, steps);
    return { project, steps:applied.steps, preview:/pre[- ]?visualizar|testar|jogar/.test(t),
      message:`🌍 **Mundo maior criado: ${worldLabel(applied.world)}**\n${applied.steps.map((x)=>`✓ ${x}`).join('\n')}\nTerreno voxel com colinas, água, árvores/rochas e spawn plano no centro. No Estúdio → 🌍 Mundo ajustas tamanho/ambiente/seed e testas código JS em sandbox. Diz “pré-visualizar jogo” para andar nele em tela cheia.` };
  }
  if (cmd.kind === 'skill') return { project:p, steps:[], preview:false, message:GAME_SKILL_HELP };
  if (cmd.kind === 'rule') {
    const rule = cmd.instruction.replace(/^.*?regra(?: do jogo| nova)?\s*[:\-]\s*/i,'').trim().slice(0,140) || cmd.instruction;
    const customRules = Array.from(new Set([...(project.game?.customRules || []), rule])).slice(-12);
    project = { ...project, game:{ ...DEFAULT_GAME3D, ...(project.game||{}), enabled:true, customRules } };
    project = ensurePlayable(project, steps);
    return { project, steps:[`regra guardada: ${rule}`], preview:false, message:`🧠 **Regra tua guardada na skill do jogo:** “${rule}”\n✓ Fica neste projeto e entra nas próximas correções. Diz “pré-visualizar jogo” para testar.` };
  }
  if (cmd.kind === 'camera') {
    const cam = cameraFromText(cmd.instruction) || { yaw:0, pitch:24, zoom:1.38, mode:'segue atrás do jogador', followMode:'behind' as const }; // v215
    project = { ...project, game:{ ...DEFAULT_GAME3D, ...(project.game||{}), enabled:true, cameraFollow:true, cameraYaw:cam.yaw, cameraPitch:cam.pitch, cameraZoom:cam.zoom, cameraMode:cam.mode, cameraFollowMode:cam.followMode } }; // v215
    project = ensurePlayable(project, steps);
    return { project, steps:[`câmara ${cam.mode}`], preview:/pre[- ]?visualizar|testar|jogar/.test(t), message:`🎥 **Câmara do jogo: ${cam.mode}** (yaw ${cam.yaw}°, pitch ${cam.pitch}°, zoom ${cam.zoom}).\n✓ Guardada no projeto e usada na pré-visualização. Diz “pré-visualizar jogo” para testar; no jogo, 📷/Q/RB alterna atrás → frente → lado → topo.` };
  }
  if (cmd.kind === 'reference') {
    const ref = findGameReference(cmd.instruction);
    if (!ref) return { project:p, steps:[], preview:false, message:'🎬 Guardei o vídeo como referência de contexto. Diz-me o género para eu construir já: “tipo Minecraft”, “plataformas”, “corrida”, “FPS”, “RPG”, “puzzle” ou “tower defense” — sem copiar assets do vídeo.' };
    const appliedRef = applyGameReference(project, ref);
    project = ensurePlayable(appliedRef.project, steps);
    return { project, steps:appliedRef.steps, preview:/pre[- ]?visualizar|testar|jogar agora/.test(t), message:referenceMessage(ref, appliedRef.steps, project.game?.customRules || []) };
  }
  if (cmd.kind === 'add-gallery') {
    if (!galleryItem) {
      return { project: p, steps, preview: false, message: `Não encontrei ${cmd.mention ? `@${cmd.mention}` : 'a imagem'} na galeria. Escreve \`/myphotos\`, escolhe com @nome e diz “cria um jogo 3D com @nome”.` };
    }
    const added = addGalleryCharacter3D(project, galleryItem, cmd.animation === 'none' ? 'walk' : cmd.animation, cmd.role);
    project = added.project;
    steps.push(`“${galleryItemLabel(galleryItem)}” entrou como ${GAME3D_ROLE_LABEL[cmd.role]}`);
  }
  if (cmd.kind === 'create' && !project.objects.some((o) => o.role === 'player')) {
    const hero = makeObject3D('character', cmd.name || 'Jogador', '#10b981');
    hero.role = 'player'; hero.collection = 'Jogo · Jogador'; hero.animation = cmd.animation === 'none' ? 'walk' : cmd.animation;
    project = { ...project, objects: [...project.objects, hero].slice(0, 40) };
    steps.push(`jogador “${hero.name}” criado`);
  }
  if (cmd.name && (cmd.kind === 'create' || cmd.kind === 'program')) {
    project = { ...project, name: cmd.name.slice(0, 44) };
    steps.push(`jogo chamado “${project.name}”`);
  }

  // Programação por linguagem natural: regras reais da pré-visualização.
  const game = { ...DEFAULT_GAME3D, ...(project.game || {}), enabled: true };
  if (/\b(sem gravidade|gravidade baixa|flutuar)\b/.test(t)) { game.gravity = 7; steps.push('gravidade baixa'); }
  else if (/\b(gravidade alta|mais gravidade|pesado)\b/.test(t)) { game.gravity = 22; steps.push('gravidade alta'); }
  if (/\b(mais rapido|correr|velocidade alta)\b/.test(t)) { game.moveSpeed = 4.6; steps.push('jogador mais rápido'); }
  else if (/\b(mais lento|devagar)\b/.test(t)) { game.moveSpeed = 2.1; steps.push('jogador mais lento'); }
  if (/\b(salto alto|saltar alto|pular alto)\b/.test(t)) { game.jumpPower = 8.2; steps.push('salto alto'); }
  if (/\b(inimigo rapido|inimigos rapidos)\b/.test(t)) { game.enemySpeed = 1.9; steps.push('inimigo mais rápido'); }
  if (/\b(camera segue|camara segue|seguir o jogador)\b/.test(t)) { game.cameraFollow = true; steps.push('câmara a seguir o jogador'); }
  const lives = t.match(/\b(\d{1,2})\s+vidas?\b/);
  if (lives) { game.lives = Math.max(1, Math.min(9, Number(lives[1]))); steps.push(`${game.lives} vidas`); }
  const target = t.match(/\b(\d{1,3})\s+pontos\b/);
  if (target) { game.scoreTarget = Math.max(10, Math.min(500, Number(target[1]))); steps.push(`objetivo de ${game.scoreTarget} pontos`); }
  const wantedProfile = controlProfileFromText(cmd.instruction);
  if (wantedProfile && (/\b(controlos|controles|gamepad|teclado|perfil)\b/.test(t) || cmd.kind === 'create' || cmd.kind === 'program')) {
    game.controlProfile = wantedProfile;
    steps.push(`controlos ${controlProfile(wantedProfile).name} pré-definidos (teclado+toque+gamepad)`);
  }
  project = { ...project, game };

  if (cmd.kind === 'repair') {
    const repaired = repairGame3D(project);
    project = repaired.project;
    steps.push(...repaired.steps);
  } else {
    project = ensurePlayable(project, steps);
  }
  if (cmd.animation !== 'none' && cmd.kind !== 'add-gallery') {
    project = {
      ...project,
      objects: project.objects.map((o) => o.role === 'player' ? { ...o, animation: cmd.animation } : o),
    };
    steps.push(`animação do jogador programada`);
  }
  if (!steps.length) steps.push('regras do jogo verificadas e guardadas');

  const preview = cmd.kind === 'preview' || /\b(pre[- ]?visualizar|testar|jogar agora)\b/.test(t);
  const player = project.objects.find((o) => o.role === 'player');
  return {
    project, steps, preview,
    message: [
      `🎮 **${project.name}** programado no Estúdio 3D${player ? ` — jogador: **${player.name}**` : ''}.`,
      ...steps.map((s) => `✓ ${s}`),
      `Regras: andar ◀ ▶ ▲ ▼ (profundidade) · saltar · atacar · interagir · correr · agachar · câmara · apanhar estrelas (+10) · ${project.game?.lives || 3} vidas · objetivo ${project.game?.scoreTarget || 30} pontos.`,
      controlsSummary(project.game?.controlProfile),
      preview ? 'Abri o **jogo em página separada e tela cheia** (⛶ se o Android pedir toque).' : 'Toca **▶ Pré-visualizar jogo** — abre em tela cheia — ou diz no chat “pré-visualizar jogo”.',
    ].join('\n'),
  };
}

export const GAME3D_HELP = [
  '🎮 **Jogo 3D pelo chat** — sem aba 2D, tudo no Estúdio 3D:',
  '• `/jogo` — abre o Estúdio Jogo 3D',
  '• “cria um jogo 3D com @personagem” — a foto/sprite vira Jogador',
  '• “adiciona @gato ao jogo como inimigo” (ou npc/item/fundo)',
  '• “programa o jogo: jogador mais rápido, salto alto, inimigo rápido, 5 vidas, 50 pontos, câmara segue”',
  '• “faz um sprite de robô” / `/sprites robô` — criar/procurar sprite e meter no jogo',
  '• 💡 `/ideias` ou “dá ideias para este jogo” — sugestões do género/o que falta, executáveis com um toque; `game assets castelo` procura assets licenciados (ideias-jogo-sprites-assets-chat-v199)',
  '• “corrige o jogo, o personagem não mexe” — auto-correção de jogador/controlos/gravidade/câmara',
  '• “pré-visualizar jogo” — página separada em tela cheia, D-pad completo + A/X/Y/LT/B + gamepad',
  '• “controlos de aventura/FPS/corrida/puzzle/plataformas” — perfil pré-definido teclado+toque+gamepad',
  '• 🌍 Mundo grande/infinito: “mundo Minecraft 64” · “mundo infinito” · “endless runner tipo Subway” · “cria um mapa de floresta com rio” · “mundo finito”',
  '• Skill 3D: “tipo Minecraft”, “câmara atrás do jogador”, “câmara à frente”, “câmara de lado/topo”, “câmara 45 graus”, “regra do jogo: …”, `/skill3d`',
  '• 📚 “guarda o jogo chamado Aventura na pasta Favoritos” · `/jogos` lista guardados · “abre o jogo Aventura”',
  '• “guarda referência: gostei da câmara 45 graus do jogo X” — fica ligada ao jogo guardado',
].join('\n');

export function game3dChecklist(p: Studio3DProject): Array<{ label: string; ok: boolean }> {
  return [
    { label: 'Jogador', ok: p.objects.some((o) => o.role === 'player' && o.visible) },
    { label: 'Inimigo', ok: p.objects.some((o) => o.role === 'enemy' && o.visible) },
    { label: 'Estrelas/pontos', ok: p.objects.some((o) => o.role === 'item' && o.visible) },
    { label: 'Controlos + salto', ok: !!p.game?.enabled && (p.game?.moveSpeed || 0) > 0 && (p.game?.jumpPower || 0) > 0 },
    { label: 'Câmara segue', ok: !!p.game?.cameraFollow },
  ];
}

export type { Object3D };
