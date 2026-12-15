// game-chat-logica-ilimitada-moedas-menus-gps-minimapa-v218
// Build Game Chat: o chat normal e o construtor do jogo (estilo Unreal/
// Blender/Godot no Android). Linguagem natural ou codigo de referencia ->
// instrucoes/regras/dados que a skill conhece -> logica (gatilho->acao),
// moedas, menus, GPS/minimapa, objetivos e posicoes editaveis -> sandbox
// valida -> aplica no Estudio e no preview. Logica complexa nao fica fechada
// numa mecanica: regras compoem-se (moedas+timer+inimigo+GPS+variaveis) e
// cada regra nova entra no mesmo grafo guardado no projeto.
import { normText } from './chatGalleryTasks';
import { GAME_BRAINS_KNOWLEDGE } from './gameBrains'; // npc-ia-local-menus-agua-controlos-v225
import { IN_GAME_CHAT_KNOWLEDGE } from './gameChat'; // agua-real-todos-glb-cara-heroi-chat-opcional-v226
import { HUD_KNOWLEDGE, inferHudForIdea, type HudConfig } from './gameHud'; // soco-fisica-sem-atravessar-vida-hud-opcional-v227
import { TRADITIONAL_SYSTEMS_KNOWLEDGE, type TraditionalSystemsConfig } from './gameSystems'; // modo-espectador-sistemas-tradicionais-v224
import { appearanceLabel, parseSkinVehicleChat, skinById, variedAppearance, vehicleById, SKINS_KNOWLEDGE, type SkinVehicleCommand } from './gameSkins'; // pes-chao-personagens-variados-export-pwa-apk-v234 // skins-acessorios-armas-veiculos-fontes-glb-v229
import { parsePresentationChat, PRESENTATION_KNOWLEDGE, type PresentationConfig } from './gamePresentation'; // morte-mensagens-ambiente-contagem-publico-v232
import { parseViewChat, perspectiveLabel, VIEW_KNOWLEDGE, type ViewCommand } from './gameView'; // v235
import { animalById, parseLifeChat, GAME_LIFE_KNOWLEDGE, type LifeChatCommand } from './gameLife'; // v236
import { parseHomeChat, GAME_HOME_KNOWLEDGE, type HomeChatCommand } from './gameHome'; // v237 casas/escadas/folego/missoes/projeto
import { SEMANTIC_MEMORY_KNOWLEDGE } from './semanticMemory'; // memoria-semantica-recast-mapa-projeto-partilha-v238
import { RECAST_KNOWLEDGE } from './recastNavmesh'; // v238
import { MAP_BLUEPRINT_KNOWLEDGE } from './mapBlueprint'; // v238
import { PROJECT_MEMORY_KNOWLEDGE } from './projectMemory'; // v238
import { SHARE_GAME_KNOWLEDGE } from './shareGame'; // v238
import { SECURITY_KNOWLEDGE } from './securityAudit'; // auditoria-seguranca-boas-vindas-chaves-v239
import { MESSAGE_FLOW_KNOWLEDGE } from './messageFlow'; // fluxo-mensagem-formatacao-sem-fugas-v240
import { LEARNING_LOOP_KNOWLEDGE } from './learningLoop'; // aprendizagem-feedback-distilacao-kaggle-v241
import { GAME_CODE_GUARD_KNOWLEDGE } from './gameCodeGuard'; // guarda-codigo-jogo-malicioso-v243
import { UPLOAD_GUARD_KNOWLEDGE } from './uploadGuard'; // bloqueio-apk-executaveis-uploads-sandbox-v244
import { BLUEPRINT_ECS_KNOWLEDGE } from './gameBlueprintEcs'; // v252
import { CHEATS, CHEATS_KNOWLEDGE, cheatCode, cheatLayoutLabel, cheatSequence, cheatSequenceLabel, generateCheatSequences, parseCheatChat, sanitizeCheats, type CheatId, type CheatLayout, type CheatToken } from './gameCheats'; // v245+v246
import { applyCreatorCommand, isGameCreationPrompt, parseCreatorCommand, validateCreatorProject } from './chatCreator'; // v251 precedencia criacao
import {
  ACTOR_BEHAVIOR_LABEL, applyAppearanceToObject, applySkinToObject, DEFAULT_GAME3D, ensureAnimatedPlayer, isAnimatedPlayer, makeAnimalObject, makeHoleObject, makeHouseObject, makeObject3D, makeStairsObject, makeTrafficCrossing, makeVehicleObject,
  sanitizeGame3DConfig, sanitizeGameLogic, sanitizeStudio3DProject,
  type ActorBehavior3D, type GameLogicRule, type LogicAction, type LogicTrigger, type Object3D, type SpawnMode3D, type Studio3DProject,
} from './studio3d'; // jogador-animado-npc-inimigos-spawn-v220

export const gameChatLogicVersion = 'ecs-blueprint-fontes-sistemas-em-falta-v252+rota-criacao-jogo-genero-ambiente-controlos-v251+cheats-sequencia-memoria-aba-tempo-v246+horizontal-cheats-projetos-remix-v245+casas-portas-escadas-subterraneo-folego-missoes-projeto-v237 swipe-animais-semaforos-som-espacial-v236 imagem-personagem-nome-vida-primeira-terceira-cover-preview-feedback-v235 morte-mensagens-ambiente-contagem-publico-v232+sem-mensagem-obstaculo-afogar-peito-teclado-heroi-rampas-v231+swipe-opcional-lava-mortal-agua-aviso-v230 skins-acessorios-armas-veiculos-fontes-glb-v229 soco-fisica-sem-atravessar-vida-hud-opcional-v227 game-chat-logica-ilimitada-moedas-menus-gps-minimapa-v218';

export const GAME_CHAT_KNOWLEDGE = [
  'BUILD GAME CHAT (v218): conversa normal ou codigo de referencia vira jogo configurado.',
  'Logica ilimitada por composicao: gatilhos inicio/moeda/item/inimigo/ataque/salto/interagir/tempo/pontos/chegar-ao-GPS -> acoes pontos/moedas/vidas/mensagem/ganhar/perder/velocidade/salto/voltar-ao-spawn/efeito, com limiares e variaveis.',
  'Sistemas prontos a ligar por texto: moedas apanhaveis com valor/objetivo, menu inicial e de pausa, minimapa com jogador/itens/inimigos/NPC, GPS com alvo/distancia/seta, objetivos e mensagens.',
  'NPC/inimigos com nome, spawn fixo ou aleatorio, comportamento (patrulha/persegue/guarda/vagueia/voa/fala), objetivo e dialogo editaveis no chat ou no mapa da aba Jogo 3D. Jogador por omissao e articulado/rigado animado; GLB estatico passa a NPC sem ser apagado.',
  'Editar posicoes falando ou na aba: "move Caixa para x=3 z=-2", "move o inimigo 2 para a esquerda", sliders/numeros/setas nas Propriedades (X/Y/Z mundo inteiro).',
  'Musica/efeitos sonoros/visuais, personagens, ambientes, assets/fontes licenciadas e datasets entram pelo mesmo chat; sandbox valida codigo, personagem em pe, limites e fisica antes de aplicar.',
  TRADITIONAL_SYSTEMS_KNOWLEDGE,
  GAME_BRAINS_KNOWLEDGE,
  'MENUS PERSONALIZADOS v225: Start/Loja/Configuracoes, estilos classic/neon/fantasy/minimal/racing, cor e rotulo Start pelo chat. Loja compra vida/municoes/velocidade/salto/arma com moedas.',
  IN_GAME_CHAT_KNOWLEDGE,
  HUD_KNOWLEDGE,
  SKINS_KNOWLEDGE,
  PRESENTATION_KNOWLEDGE,
  VIEW_KNOWLEDGE,
  GAME_LIFE_KNOWLEDGE, // v236
  GAME_HOME_KNOWLEDGE, // v237
  CHEATS_KNOWLEDGE, SEMANTIC_MEMORY_KNOWLEDGE, RECAST_KNOWLEDGE, MAP_BLUEPRINT_KNOWLEDGE, PROJECT_MEMORY_KNOWLEDGE, SHARE_GAME_KNOWLEDGE, SECURITY_KNOWLEDGE, MESSAGE_FLOW_KNOWLEDGE, LEARNING_LOOP_KNOWLEDGE, GAME_CODE_GUARD_KNOWLEDGE, UPLOAD_GUARD_KNOWLEDGE, BLUEPRINT_ECS_KNOWLEDGE, // v238+v239+v240+v241+v243+v244
  'TODOS OS PERSONAGENS v226: qualquer personagem/GLB/sprite/bola visivel mexe (cerebro local), aparece nos botoes de troca e pode ser controlado; GLB com clips usa clips, com ossos sem clip usa poses procedurais, estatico mexe o corpo inteiro sem inventar ossos. Jogador importado nunca e despromovido. Agua so conta com pes submersos (margem seca nao dispara). Heroi tem cara (olhos/sobrancelhas/nariz/boca/orelhas).',
].join('\n');

export type GameChatKind = 'help' | 'coins' | 'menu' | 'minimap' | 'gps' | 'logic' | 'move' | 'build' | 'objective' | 'spawn' | 'animated-player' | 'systems' | 'game-chat' | 'hud' | 'skin-vehicle' | 'swipe-camera' | 'presentation' | 'view' | 'life' | 'home' | 'cheats' | 'physics-ai'; // v237+v246 casas/missoes // v236 animais/semaforos // v235 apresentacao deslize opcional
export interface GameChatCommand {
  kind: GameChatKind; instruction: string;
  count?: number; value?: number; enabled?: boolean; title?: string;
  x?: number; z?: number; targetName?: string;
  rule?: GameLogicRule; moveName?: string; dx?: number; dy?: number; dz?: number; abs?: { x?: number; y?: number; z?: number };
  actorRole?: 'npc' | 'enemy'; actorName?: string; behavior?: ActorBehavior3D; spawnMode?: SpawnMode3D;
  spawnRadius?: number; actorObjective?: string; dialogue?: string; species?: string;
  systems?: Partial<TraditionalSystemsConfig>; // v224
  menuStyle?: 'classic'|'neon'|'fantasy'|'minimal'|'racing'; menuColor?: string; startLabel?: string; shopEnabled?: boolean; settingsEnabled?: boolean;
  hud?: Partial<HudConfig>; // v227
  skinVehicle?: SkinVehicleCommand; // v229
  presentation?: Partial<PresentationConfig>; presentationNote?: string; // v232
  view?: ViewCommand; // v235
  life?: LifeChatCommand; // v236
  home?: HomeChatCommand; // v237
  cheatOnly?: CheatId[]; cheatLayout?: CheatLayout; cheatGenerate?: boolean; cheatSequence?: CheatToken[]; cheatSequenceFor?: CheatId; // v245+v246
}

const num = (t: string, re: RegExp): number | undefined => {
  const m = t.match(re); if (!m) return undefined;
  const v = Number(String(m[1]).replace(',', '.')); return Number.isFinite(v) ? v : undefined;
};
let ruleSeq = 0;
export function makeLogicRule(trigger: LogicTrigger, action: LogicAction, value = 0, threshold?: number, message?: string, name?: string): GameLogicRule {
  return {
    id: `regra_${Date.now()}_${ruleSeq++}`, trigger, action, value, threshold, message, enabled: true,
    name: name || `${trigger} -> ${action}${threshold != null ? ` (${threshold})` : ''}`,
  };
}

function parseRule(raw: string, t: string): GameLogicRule | null {
  const isLogic = /\b(quando|se|ao|sempre que|a cada)\b/.test(t)
    && /\b(moeda|item|inimigo|salt|atac|interag|segundo|ponto|gps|objetivo|comec|inicio|vida|ganh|perd|mensagem|velocidade|morr|respawn|renasc|recarreg|power|espectador)/.test(t);
  if (!isLogic) return null;
  let trigger: LogicTrigger = 'coin';
  if (/morr|morte|sem vidas/.test(t)) trigger = 'death';
  else if (/espectador|assistir aos outros|ver os outros/.test(t) && /entr|modo|ativ|lig/.test(t)) trigger = 'spectate';
  else if (/recarreg/.test(t)) trigger = 'reload';
  else if (/power|bonus de velocidade|bonus de salto/.test(t)) trigger = 'powerup';
  else if (/respawn|renasc|voltar a vida|reviv/.test(t)) trigger = 'respawn';
  else if (/morr|morte|sem vidas|perder todas as vidas/.test(t)) trigger = 'death';
  else if (/a cada|segundo|tempo/.test(t)) trigger = 'timer';
  else if (/inimigo|bater|bateste|dano/.test(t)) trigger = 'enemy-hit';
  else if (/atac|murro|dispar|chut/.test(t)) trigger = 'attack';
  else if (/salt/.test(t)) trigger = 'jump';
  else if (/interag|npc|falar/.test(t)) trigger = 'interact';
  else if (/gps|chegar|meta|objetivo/.test(t) && /cheg|alcanc|ating/.test(t)) trigger = 'reach-gps';
  else if (/comec|inicio|arranc/.test(t)) trigger = 'start';
  else if (/item|estrela/.test(t)) trigger = 'item';
  else if (/ponto/.test(t) && !/moeda/.test(t)) trigger = 'score';

  const threshold = trigger === 'timer'
    ? num(t, /a cada\s+(\d+(?:[.,]\d+)?)\s*(?:s|seg)/) ?? num(t, /(\d+(?:[.,]\d+)?)\s*segundos/)
    : num(t, /(?:apanhar|apanha|juntar|chegar a|fazer|ter)\s+(\d+)\s*(?:moedas|pontos|itens|estrelas)/)
      ?? num(t, /(\d+)\s*(?:moedas|pontos)\b[^.]*\b(?:ganha|vence|desbloqueia)/);

  let action: LogicAction = 'message'; let value = 0;
  const signed = (re: RegExp, fallback: number) => num(t, re) ?? fallback;
  if (/modo espectador|entra(?:r)? (?:em|no) espectador|passa(?:r)? a espectador/.test(t)) action = 'spectator';
  else if (/respawn|renasc|reviv|volta a vida/.test(t) && trigger !== 'respawn') action = 'respawn';
  else if (/municoes|recarrega a arma|carregador cheio/.test(t)) { action = 'ammo'; value = signed(/(\d+)\s*(?:municoes|balas)/, 12); }
  else if (/\b(ganha|vence|vitoria|completa o jogo|termina o jogo)\b/.test(t) && !/ganha\s+\d+\s*(pontos|moedas|vidas)/.test(t)) action = 'win';
  else if (/\b(perde o jogo|derrota|game over)\b/.test(t)) action = 'lose';
  else if (/volta|regressa|teleporta/.test(t) && /inicio|spawn|comeco/.test(t)) action = 'teleport-spawn';
  else if (/velocidade|mais rapido|corre mais/.test(t)) { action = 'speed'; value = signed(/velocidade\s*(?:x|para)?\s*(\d+(?:[.,]\d+)?)/, 1.4); }
  else if (/salto (?:maior|mais alto)|salta mais/.test(t)) { action = 'jump'; value = signed(/salto\s*(?:x|para)?\s*(\d+(?:[.,]\d+)?)/, 1.35); }
  else if (/explos|efeito|confete|particula/.test(t)) { action = 'effect'; value = 1; }
  else if (/vida/.test(t) && /(ganha|perde|mais|menos|tira|da)/.test(t)) {
    action = 'lives'; const n = signed(/(\d+)\s*vidas?/, 1);
    value = /perde|tira|menos/.test(t) ? -Math.abs(n) : Math.abs(n);
  } else if (/moedas?\b/.test(t) && /(ganha|recebe|mais|bonus)/.test(t) && trigger !== 'coin') {
    action = 'coins'; value = signed(/(\d+)\s*moedas?/, 5);
  } else if (/ponto/.test(t)) {
    action = 'score'; const n = signed(/(?:ganha|recebe|mais|bonus de|vale)\s+(\d+)\s*pontos/, signed(/(\d+)\s*pontos/, 10));
    value = /perde|tira|menos/.test(t) ? -Math.abs(n) : Math.abs(n);
  }
  const msgM = raw.match(/mensagem\s*[:“"]([^"”]{2,120})["”]?/i) || raw.match(/diz\s*[:“"]([^"”]{2,120})["”]?/i);
  const message = msgM?.[1]?.trim() || (action === 'message' ? raw.replace(/^(quando|se)\b/i, '').trim().slice(0, 120) : undefined);
  return makeLogicRule(trigger, action, value, threshold, message, raw.trim().slice(0, 90));
}


function behaviorFromText(t: string): ActorBehavior3D | undefined {
  if (/persegu|segue o jogador|ataca o jogador|cac[ao]/.test(t)) return 'chase';
  if (/patrulh/.test(t)) return 'patrol';
  if (/guardar|protege|vigia|defende/.test(t)) return 'guard';
  if (/vague|passeia|anda pelo mapa|explora/.test(t)) return 'wander';
  if (/voa|voar|circulo no ar|passaro/.test(t)) return 'fly';
  if (/fala|conversa|missao|dialogo/.test(t)) return 'talk';
  if (/parado|quieto|idle/.test(t)) return 'idle';
  return undefined;
}
function actorFields(text: string, t: string) {
  const objectiveEditM = text.match(/^objetivo\s+(?:do|da|de)\s+.+?\s+(?:é|e|:)\s+(.+)$/i);
  const objectiveM = objectiveEditM || text.match(/objetivo\s*(?:é|e|:|de)?\s+(.+?)(?=\s+(?:spawn|comportamento|fala|diz)\b|$)/i);
  const dialogueM = text.match(/(?:fala|diz|diálogo|dialogo)\s*[:“"]([^"”]{2,180})["”]?/i);
  return {
    behavior: behaviorFromText(t),
    spawnMode: (/aleatori|random|surpresa/.test(t) ? 'random' : /fixo|fixa|marcado/.test(t) ? 'fixed' : undefined) as SpawnMode3D | undefined,
    spawnRadius: num(t, /raio\s*(?:de\s*)?(\d+(?:[.,]\d+)?)/),
    actorObjective: objectiveM?.[1]?.trim().replace(/[.!]$/, '').slice(0, 180),
    dialogue: dialogueM?.[1]?.trim().slice(0, 220),
    x: num(t, /\bx\s*=\s*(-?\d+(?:[.,]\d+)?)/), z: num(t, /\bz\s*=\s*(-?\d+(?:[.,]\d+)?)/),
  };
}

export function parseGameChatCommand(raw: string): GameChatCommand | null {
  const text = String(raw || '').trim(); const t = normText(text);
  if (!text || /^\/?feedback\b/i.test(text)) return null; // v284 feedback nunca Build Game Chat
  if (/^\/(gamechat|buildgame|build-game|logica-jogo)\b/.test(t)) {
    const rest = text.replace(/^\/(gamechat|buildgame|build-game|logica-jogo)\s*/i, '');
    if (!rest || /ajuda|help/.test(normText(rest))) return { kind: 'help', instruction: text };
    return parseGameChatCommand(rest) || { kind: 'help', instruction: text };
  }
  const question = /\?\s*$/.test(text) && !/^(cria|faz|mete|poe|adiciona|move|muda|liga|desliga|quando|se)\b/.test(t);
  if (question) return null;
  // v251: criar um jogo (género/ambiente/noite) vence esta rota genérica —
  // antes «…endless…com moedas» caía em build/moedas e a cena ficava
  // Plataformas com endless desligado. O criador/skill trata do prompt.
  if (isGameCreationPrompt(text)) return null;


  // v230 deslize do dedo para rodar a camara: OPCIONAL por jogo.
  if (/\b(desliz\w*|swipe|arrastar o dedo|rodar a camara com o dedo|camara (com|pelo|por) (o )?dedo)\b/.test(t)
      && /\b(liga|desliga|ativa|desativa|mete|poe|coloca|cria|quero|preciso|tira|remove|sem|com)\b/.test(t)) {
    return { kind: 'swipe-camera', instruction: text, enabled: !/desliga|desativa|tira|remove|sem (desliz|swipe)/.test(t) };
  }
  // v226 chat DENTRO do jogo: OPCIONAL, so com pedido explicito para este jogo.
  if (/\b(chat (no|do|dentro do) jogo|chat com (a )?(policia|npc|inimigos|amigos)|jogo (multiplayer|com chat|para jogar com (amigos|mais pessoas))|jogar com (amigos|mais pessoas).*chat|sem chat|tira(r)? o chat)\b/.test(t)
      || (/\bchat\b/.test(t) && /\b(jogo|policia|npc|inimigo|multiplayer|amigos)\b/.test(t) && /\b(mete|poe|coloca|liga|ativa|cria|quero|preciso|adiciona|tira|desliga|remove|sem)\b/.test(t))) {
    return { kind: 'game-chat', instruction: text, enabled: !/tira|desliga|remove|sem chat/.test(t) };
  }
  // v246 IA gera/afina fisica deste jogo (gravidade/velocidade/salto por genero)
  if (/\b(gera|gerar|cria|criar|afina|afinar|melhora|melhorar|ajusta|ajustar)\b[^.]{0,40}\b(fisica|gravidade)\b/.test(t)
      || /\bfisica\b[^.]{0,30}\b(realista|leve|pesada|lua|espaco|corrida|plataformas)\b/.test(t)) {
    return { kind:'physics-ai', instruction:text };
  }
  const cheatCmd = parseCheatChat(text); if (cheatCmd) return { kind:'cheats', instruction:text, enabled:cheatCmd.enabled, cheatOnly:cheatCmd.only, cheatLayout:cheatCmd.layout, cheatGenerate:cheatCmd.generate, cheatSequence:cheatCmd.sequence, cheatSequenceFor:cheatCmd.sequenceFor }; // v245 antes de vida infinita virar HUD
  const homeCmd = parseHomeChat(text); if (homeCmd) return { kind: 'home', instruction: text, home: homeCmd }; // v237 antes de vida/spawn (missao/casa)
  const lifeCmd = parseLifeChat(text); if (lifeCmd) return { kind: 'life', instruction: text, life: lifeCmd }; // v236 animais/semaforos/som espacial
  const viewCmd = parseViewChat(text); if (viewCmd) return { kind: 'view', instruction: text, view: viewCmd }; // v235
  // v232 morte/mensagens do ambiente/contagem/publico pelo chat.
  const pres = parsePresentationChat(text);
  if (pres) return { kind: 'presentation', instruction: text, presentation: pres.patch, presentationNote: pres.note };
  // v229 skins/acessorios/veiculos/barra GTA pelo chat.
  const skinVeh = parseSkinVehicleChat(text);
  if (skinVeh && skinVeh.kind !== 'health-bar') return { kind: 'skin-vehicle', instruction: text, skinVehicle: skinVeh };
  // v227 HUD/vida opcional por jogo: taca/moedas/vida so quando pedido.
  if (/\b(hud|barra de vida|vida em coracoes|coracoes de vida|taca|trofeu)\b/.test(t)
      || (/\b(vida|moedas?|dinheiro|pontos|municoes)\b/.test(t) && /\b(hud|ecra|mostra|mostrar|esconde|esconder|tira|remove|sem|so a vida|so vida)\b/.test(t))) {
    const off = /tira|remove|esconde|desliga|sem /.test(t);
    const patch: Partial<HudConfig> = {};
    const onlyHealth = /so (a )?vida|apenas (a )?vida/.test(t);
    if (/sem hud|tira (o )?hud|esconde (o )?hud/.test(t)) { patch.scoreEnabled=false; patch.coinsEnabled=false; patch.healthEnabled=false; patch.ammoEnabled=false; }
    if (onlyHealth) { patch.scoreEnabled=false; patch.coinsEnabled=false; patch.ammoEnabled=false; patch.healthEnabled=true; }
    if (/taca|trofeu|pontos|placar de pontos/.test(t)) patch.scoreEnabled = !off;
    if (/moeda|dinheiro/.test(t)) patch.coinsEnabled = !off;
    if (/municoes|balas/.test(t) && /hud|ecra|mostra|esconde|tira|sem/.test(t)) patch.ammoEnabled = !off;
    if (/vida|coracao|coracoes/.test(t)) {
      patch.healthEnabled = !(/sem vida|tira a vida|esconde a vida/.test(t));
      if (/coracao|coracoes/.test(t)) patch.healthStyle = 'hearts';
      else if (/numero|numeros/.test(t)) patch.healthStyle = 'number';
      else if (/barra/.test(t)) patch.healthStyle = 'bar';
      const max = num(t, /(?:vida|barra)[^0-9]*(\d{2,4})/) ?? num(t, /(\d{2,4})\s*(?:de vida|pontos de vida)/);
      if (max != null) patch.healthMax = max;
      const colors: Record<string,string> = {vermelha:'#ef4444',vermelho:'#ef4444',verde:'#22c55e',azul:'#38bdf8',roxa:'#a855f7',rosa:'#ec4899',laranja:'#f97316',dourada:'#facc15'};
      const cn = Object.keys(colors).find(c=>t.includes(c)); if (cn) patch.healthColor = colors[cn];
      if (/coracao verde/.test(t)) patch.healthIcon = '💚'; else if (/coracao azul/.test(t)) patch.healthIcon = '💙';
    }
    return { kind: 'hud', instruction: text, hud: patch, enabled: !off };
  }
  // v224 sistemas tradicionais: espectador/respawn/municoes/inventario/
  // kill feed/placar/equipas/ronda/power-ups pelo chat.
  if (/\b(espectador|respawn|renascer|checkpoint|municoes|recarregar|carregador|inventario|hotbar|kill feed|placar|scoreboard|equipas|equipes|power[- ]?ups?|ronda de \d+|temporizador de ronda)\b/.test(t)
      && (/\b(liga|desliga|ativa|desativa|mete|poe|coloca|cria|quero|preciso|define|muda|sem|com)\b/.test(t) || /respawn em \d|ronda de \d/.test(t))) {
    const off = /desliga|desativa|remove|tira|sem /.test(t);
    const patch: Partial<TraditionalSystemsConfig> = {};
    if (/espectador/.test(t)) { patch.spectatorEnabled = !off; if (/quando morrer|ao morrer|depois de morrer|morte/.test(t)) patch.spectatorOnDeath = !off; }
    if (/respawn|renascer/.test(t)) { patch.respawnEnabled = !off; const sec = num(t, /(\d+(?:[.,]\d+)?)\s*segundos/); if (sec != null) patch.respawnSeconds = sec; }
    if (/checkpoint/.test(t)) patch.checkpointEnabled = !off;
    if (/municoes|recarregar|carregador/.test(t)) {
      patch.ammoEnabled = !off;
      const mag = num(t, /carregador\s*(?:de\s*)?(\d+)/); if (mag != null) patch.magazineSize = mag;
      const rel = num(t, /recarregar\s*(?:em\s*)?(\d+(?:[.,]\d+)?)\s*segundos/); if (rel != null) patch.reloadSeconds = rel;
      const res = num(t, /reserva\s*(?:de\s*)?(\d+)/); if (res != null) patch.reserveAmmo = res;
    }
    if (/inventario|hotbar/.test(t)) patch.inventoryEnabled = !off;
    if (/kill feed/.test(t)) patch.killFeedEnabled = !off;
    if (/placar|scoreboard/.test(t)) patch.scoreboardEnabled = !off;
    if (/equipas|equipes/.test(t)) { patch.teamsEnabled = !off; patch.scoreboardEnabled = true; }
    if (/power/.test(t)) patch.powerupsEnabled = !off;
    const round = num(t, /ronda\s*(?:de\s*)?(\d+)\s*segundos/) ?? num(t, /temporizador\s*(?:de ronda\s*)?(?:de\s*)?(\d+)\s*segundos/);
    if (round != null) patch.roundTimerSeconds = off ? 0 : round;
    if (/sem ronda|sem temporizador/.test(t)) patch.roundTimerSeconds = 0;
    return { kind: 'systems', instruction: text, systems: patch, enabled: !off };
  }

  // v220 jogador animado por omissão (braços/pernas/pés mexem de verdade).
  if (/\b(jogador|personagem principal|heroi)\b/.test(t) && /\b(animad|rigad|articulad|mexe|andar|braco|perna)/.test(t)
      && /\b(usa|usar|troca|muda|mete|poe|coloca|quero|preciso|fica)\b/.test(t)) {
    return { kind: 'animated-player', instruction: text };
  }
  // v220 criar/editar NPC e inimigos: nome, spawn, comportamento, objetivo.
  const actorWord = /\b(inimigos?|npcs?|personagens? maus?|guardas?|aldeaos?|passaros? inimigos?)\b/.test(t);
  const editActor = /\b(spawn|comportamento|objetivo|fala|dialogo)\b/.test(t) && /\b(do|da|de|para o|para a)\b/.test(t);
  if (actorWord || editActor) {
    const fields = actorFields(text, t); if (/^objetivo\b/.test(t)) fields.behavior = undefined; if (/^spawn\b/.test(t)) fields.behavior = undefined;
    const nameM = text.match(/chamad[oa]s?\s+([A-Za-zÀ-ÿ0-9 _-]{2,32}?)(?=\s+(?:em|spawn|objetivo|comportamento|fala|diz|aleat|fixo|patrulha|persegue|guarda|vagueia|voa)\b|$)/i)
      || text.match(/(?:spawn|comportamento|objetivo|fala|diálogo|dialogo)\s+(?:do|da|de)\s+([A-Za-zÀ-ÿ0-9 _-]{2,32}?)(?=\s+(?:é|e|:|aleat|fixo|em|para|patrulha|patrulhar|persegue|perseguir|guardar|vagueia|vaguear|voa|voar|fala)(?=\s|$)|$)/i);
    const create = /\b(cria|criar|adiciona|adicionar|mete|poe|coloca|quero|preciso|gera)\b/.test(t) && actorWord;
    const role: 'npc' | 'enemy' = /\bnpc|aldeao/.test(t) && !/inimigo/.test(t) ? 'npc' : 'enemy';
    if (create || editActor) {
      return { kind: 'spawn', instruction: text, actorRole: role,
        count: create ? Math.max(1, Math.min(12, num(t, /(\d+)\s*(?:inimigos|npcs|guardas|aldeaos|passaros)/) ?? 1)) : 0,
        actorName: nameM?.[1]?.trim(), species: /passaro/.test(t) ? 'Pássaro' : /robo/.test(t) ? 'Robô' : /zombie|zumbi/.test(t) ? 'Zombie' : undefined,
        ...fields };
    }
  }

  // Mover objeto por nome/coordenadas/direcao (editar posicoes falando).
  const moveM = t.match(/\b(?:move|mover|desloca|coloca|poe|mete|posiciona)\s+(?:o\s+|a\s+)?(.+?)(?:\s+para\b|\s+em\b|\s+\d|\s+x\s*=|$)/);
  const looksMove = /\b(move|mover|desloca|posiciona)\b/.test(t)
    || (/\b(coloca|poe|mete)\b/.test(t) && /\b(x\s*=|z\s*=|esquerda|direita|frente|tras|cima|baixo)\b/.test(t) && !/moeda|menu|gps|minimapa/.test(t));
  if (looksMove && moveM) {
    const name = moveM[1].replace(/\b(objeto|personagem)\b/g, '').trim();
    const amount = num(t, /\b(\d+(?:[.,]\d+)?)\s*(?:metros|blocos|unidades)?\s*(?:para\s+)?(?:a\s+)?(?:esquerda|direita|frente|tras|cima|baixo)/) ?? 1;
    const abs: { x?: number; y?: number; z?: number } = {
      x: num(t, /\bx\s*=\s*(-?\d+(?:[.,]\d+)?)/), y: num(t, /\by\s*=\s*(-?\d+(?:[.,]\d+)?)/), z: num(t, /\bz\s*=\s*(-?\d+(?:[.,]\d+)?)/),
    };
    const coord = t.match(/(?:em|para)\s*\(?\s*(-?\d+(?:[.,]\d+)?)\s*[, ]\s*(-?\d+(?:[.,]\d+)?)(?:\s*[, ]\s*(-?\d+(?:[.,]\d+)?))?\)?/);
    if (coord && abs.x == null) { abs.x = Number(coord[1].replace(',', '.')); if (coord[3] != null) { abs.y = Number(coord[2].replace(',', '.')); abs.z = Number(coord[3].replace(',', '.')); } else abs.z = Number(coord[2].replace(',', '.')); }
    return {
      kind: 'move', instruction: text, moveName: name, abs,
      dx: /esquerda/.test(t) ? -amount : /direita/.test(t) ? amount : 0,
      dz: /frente/.test(t) ? -amount : /tras/.test(t) ? amount : 0,
      dy: /\bcima\b|sobe/.test(t) ? amount : /\bbaixo\b|desce/.test(t) ? -amount : 0,
    };
  }

  const rule = parseRule(text, t);
  if (rule) return { kind: 'logic', instruction: text, rule };

  const verb = /\b(cria|criar|faz|fazer|mete|poe|adiciona|adicionar|liga|desliga|ativa|desativa|muda|define|quero|preciso)\b/.test(t);
  const wantsCoins = /\bmoedas?\b/.test(t);
  const wantsMenu = /\bmenu\b/.test(t);
  const wantsMap = /\b(minimapa|mini mapa|mapa gps|gps)\b/.test(t);
  const wantsGame = /\bjogo\b/.test(t);
  // v251: menu/moedas/minimapa como objeto principal vão às rotas próprias,
  // não ao build que recriava a cena («cria menu para o jogo de corrida»).
  const specificFirst = /^(cria|faz|mete|poe|adiciona|liga|desliga)\b[^.]{0,28}\b(menu|moedas?|minimapa|gps)\b/.test(t);
  if (!specificFirst && verb && wantsGame && (wantsCoins || wantsMenu || wantsMap || /logica|objetivo|espectador|respawn|municoes|inventario|placar|power|chat|multiplayer/.test(t))) {
    return { kind: 'build', instruction: text, count: num(t, /(\d+)\s*moedas/) };
  }
  if (verb && wantsCoins) {
    return { kind: 'coins', instruction: text, count: num(t, /(\d+)\s*moedas/) ?? 12,
      value: num(t, /(?:valem?|cada uma|valor)\s*(?:de\s*)?(\d+)\s*pontos/), enabled: !/desliga|remove|tira|sem moedas/.test(t) };
  }
  if (verb && (wantsMenu || /\b(loja|shop|configuracoes|settings|botao start)\b/.test(t))) {
    const titleM = text.match(/menu(?:\s+inicial)?\s*(?:chamado|com titulo|titulo)?\s*[:“"]([^"”]{2,60})["”]?/i);
    const colors:Record<string,string>={azul:'#38bdf8',verde:'#10b981',vermelho:'#ef4444',roxo:'#a855f7',rosa:'#ec4899',laranja:'#f97316',dourado:'#facc15',ciano:'#22d3ee'};
    const colorName=Object.keys(colors).find(c=>t.includes(c));
    return { kind: 'menu', instruction: text, enabled: !/desliga|remove|tira|sem menu/.test(t), title: titleM?.[1]?.trim(), menuStyle:/neon|cyber/.test(t)?'neon':/fantasia|fantasy|castelo|medieval/.test(t)?'fantasy':/corrida|racing|carros/.test(t)?'racing':/minimal|simples|limpo/.test(t)?'minimal':undefined, menuColor:colorName?colors[colorName]:undefined, startLabel:/\bstart\b/.test(t)?'Start':undefined, shopEnabled:/loja|shop/.test(t)?!/sem loja/.test(t):undefined, settingsEnabled:/configuracoes|settings|opcoes/.test(t)?!/sem configuracoes/.test(t):undefined };
  }
  if ((verb || /^gps\b/.test(t)) && /\bgps\b/.test(t) && !/minimapa/.test(t)) {
    const coord = t.match(/(-?\d+(?:[.,]\d+)?)\s*[, ]\s*(-?\d+(?:[.,]\d+)?)/);
    const targetM = text.match(/(?:para|ate|alvo|objetivo)\s+(?:o\s+|a\s+)?([A-Za-zÀ-ÿ0-9 _-]{2,40})$/i);
    return { kind: 'gps', instruction: text, enabled: !/desliga|remove|tira|sem gps/.test(t),
      x: num(t, /\bx\s*=\s*(-?\d+(?:[.,]\d+)?)/) ?? (coord ? Number(coord[1].replace(',', '.')) : undefined),
      z: num(t, /\bz\s*=\s*(-?\d+(?:[.,]\d+)?)/) ?? (coord ? Number(coord[2].replace(',', '.')) : undefined),
      targetName: targetM?.[1]?.trim() };
  }
  if (verb && wantsMap) return { kind: 'minimap', instruction: text, enabled: !/desliga|remove|tira|sem minimapa|sem gps/.test(t) };
  if (/\bobjetivo\b/.test(t) && verb) return { kind: 'objective', instruction: text, title: text.replace(/^.*objetivo\s*(?:e|é|:)?\s*/i, '').trim().slice(0, 140) };
  return null;
}

export interface LogicState { score: number; coins: number; lives: number; elapsed: number }
export interface LogicEffect { action: LogicAction; value: number; message?: string; ruleName: string }
/** Avalia regras de um evento. Limiar: moedas/pontos acumulados ou segundos. */
export function evaluateLogicRules(rules: GameLogicRule[], trigger: LogicTrigger, state: LogicState, fired: Set<string>): LogicEffect[] {
  const out: LogicEffect[] = [];
  for (const r of rules) {
    if (!r.enabled || r.trigger !== trigger) continue;
    if (r.threshold != null) {
      const current = trigger === 'coin' || trigger === 'item' ? state.coins
        : trigger === 'score' ? state.score : trigger === 'timer' ? state.elapsed : state.score;
      if (current < r.threshold) continue;
      if (trigger !== 'timer') { if (fired.has(r.id)) continue; fired.add(r.id); }
    }
    out.push({ action: r.action, value: r.value, message: r.message, ruleName: r.name });
  }
  return out;
}

function coinObjects(count: number, project: Studio3DProject): Object3D[] {
  const player = project.objects.find((o) => o.role === 'player');
  const px = player?.x ?? 0; const pz = player?.z ?? 0;
  return Array.from({ length: Math.max(1, Math.min(60, count)) }, (_, i) => {
    const ring = Math.floor(i / 10); const a = (i % 10) / 10 * Math.PI * 2 + ring * 0.45;
    const radius = 3 + ring * 2.6;
    const coin = makeObject3D('sphere', `Moeda ${i + 1}`, '#facc15');
    coin.role = 'item'; coin.collection = 'Jogo · Moedas';
    coin.x = Math.round((px + Math.cos(a) * radius) * 10) / 10;
    coin.z = Math.round((pz + Math.sin(a) * radius) * 10) / 10;
    coin.y = 0.15; coin.sx = 0.58; coin.sy = 0.58; coin.sz = 0.14;
    coin.material = 'metal'; coin.metallic = 0.85; coin.roughness = 0.25; coin.emissive = 0.55;
    coin.animation = 'spin'; coin.animSpeed = 1.6;
    return coin;
  });
}

export function logicCode(project: Studio3DProject): string {
  const logic = sanitizeGameLogic(project.game?.logic);
  const lines = [
    `// ${gameChatLogicVersion}`,
    `moedas enabled=${logic.coinsEnabled} valor=${logic.coinValue} objetivo=${logic.coinTarget}`,
    `menu enabled=${logic.menuEnabled} titulo="${logic.menuTitle || project.name}" estilo=${logic.menuStyle} cor=${logic.menuColor} start="${logic.startLabel}" loja=${logic.shopEnabled} configuracoes=${logic.settingsEnabled}`,
    `minimapa enabled=${logic.minimapEnabled} gps=${logic.gpsEnabled} alvo="${logic.gpsLabel}" x=${logic.gpsX} z=${logic.gpsZ}`,
    `hud taca=${logic.hud.scoreEnabled} moedas=${logic.hud.coinsEnabled} vida=${logic.hud.healthEnabled}/${logic.hud.healthStyle}/max${logic.hud.healthMax}/${logic.hud.healthColor} municoes=${logic.hud.ammoEnabled}`,
    `apresentacao morte=${logic.presentation.deathStyle}${logic.presentation.deathText?` texto="${logic.presentation.deathText}"`:''} mensagensAmbiente=${logic.presentation.envMessages} cooldown=${logic.presentation.envCooldownSec}s proprias=${JSON.stringify(logic.presentation.customMessages)} contagem321=${logic.presentation.countdown ?? 'auto(luta/corrida/desporto)'} palavra="${logic.presentation.countdownWord}" publico=${logic.presentation.crowdSounds}`,
    `chatNoJogo enabled=${logic.chatEnabled} (opcional, so quando pedido) titulo="${logic.chatTitle}"`,
    `casa/escadas/folego v237 folego=${logic.staminaEnabled!==false} alertaInimigoPerto=${logic.enemyAlertEnabled!==false} casas=${project.objects.filter((o)=>o.kind==='house').length} escadas=${project.objects.filter((o)=>o.kind==='stairs').length} buracos=${project.objects.filter((o)=>o.kind==='hole').length}`,
    ...((logic.missions||[]).map((m)=>`missao "${m.title}" tipo=${m.kind} alvo=${m.target}${m.targetName?` nome="${m.targetName}"`:''} recompensa=${m.reward} ativa=${m.enabled}`)),
    ...project.objects.filter((o) => o.role === 'npc' || o.role === 'enemy').map((o) =>
      `${o.role} "${o.name}" spawn=${o.spawnMode || 'fixed'} x=${o.x} z=${o.z} raio=${o.spawnRadius ?? 5} comportamento=${o.behavior || 'idle'} objetivo="${o.objective || ''}"${o.dialogue ? ` fala="${o.dialogue}"` : ''}`),
    `sistemas espectador=${logic.systems.spectatorEnabled} aoMorrer=${logic.systems.spectatorOnDeath} respawn=${logic.systems.respawnEnabled}/${logic.systems.respawnSeconds}s checkpoint=${logic.systems.checkpointEnabled} municoes=${logic.systems.ammoEnabled} carregador=${logic.systems.magazineSize} recarregar=${logic.systems.reloadSeconds}s reserva=${logic.systems.reserveAmmo} inventario=${logic.systems.inventoryEnabled} killFeed=${logic.systems.killFeedEnabled} placar=${logic.systems.scoreboardEnabled} equipas=${logic.systems.teamsEnabled} ronda=${logic.systems.roundTimerSeconds}s powerups=${logic.systems.powerupsEnabled}`,
    ...logic.rules.map((r) => `regra "${r.name}" quando=${r.trigger}${r.threshold != null ? ` limiar=${r.threshold}` : ''} -> ${r.action} valor=${r.value}${r.message ? ` mensagem="${r.message}"` : ''}`),
  ];
  return lines.join('\n');
}

export function applyGameChatCommand(projectIn: Studio3DProject, cmd: GameChatCommand): { project: Studio3DProject; message: string; code: string; ok: boolean } {
  let project = ensureAnimatedPlayer(sanitizeStudio3DProject(projectIn)); // v220
  const notes: string[] = [];

  if (cmd.kind === 'build') {
    const creator = parseCreatorCommand(cmd.instruction) || { kind: 'game' as const, instruction: cmd.instruction };
    const applied = applyCreatorCommand(project, { ...creator, kind: 'game' });
    if (!applied.ok) return { project: projectIn, message: applied.message, code: applied.code, ok: false };
    project = applied.project; notes.push('jogo base criado e validado');
  }
  const game = sanitizeGame3DConfig(project.game);
  const logic = sanitizeGameLogic(game.logic);
  const t = normText(cmd.instruction);

  if (cmd.kind === 'coins' || (cmd.kind === 'build' && (cmd.count ?? (/moeda/.test(normText(cmd.instruction)) ? 12 : 0)) > 0)) {
    const count = cmd.count ?? 12;
    logic.coinsEnabled = cmd.enabled !== false;
    if (cmd.value) logic.coinValue = cmd.value;
    logic.coinTarget = Math.min(count, logic.coinTarget || count);
    if (logic.coinsEnabled) {
      const rest = project.objects.filter((o) => !/^moeda\s*\d+$/i.test(o.name));
      project = { ...project, objects: [...rest, ...coinObjects(count, project)].slice(0, 120) };
      notes.push(`${count} moedas apanháveis (valor ${logic.coinValue}, objetivo ${logic.coinTarget})`);
    } else notes.push('moedas desligadas');
  }
  if (cmd.kind === 'menu' || cmd.kind === 'build') {
    logic.menuEnabled = cmd.enabled !== false;
    if (cmd.title) logic.menuTitle = cmd.title;
    if (cmd.menuStyle) logic.menuStyle = cmd.menuStyle;
    if (cmd.menuColor) logic.menuColor = cmd.menuColor;
    if (cmd.startLabel) logic.startLabel = cmd.startLabel;
    if (cmd.shopEnabled != null) logic.shopEnabled = cmd.shopEnabled;
    if (cmd.settingsEnabled != null) logic.settingsEnabled = cmd.settingsEnabled;
    notes.push(logic.menuEnabled ? `menu ${logic.menuStyle} “${logic.menuTitle || project.name}” · Start “${logic.startLabel}” · loja ${logic.shopEnabled?'ON':'OFF'} · configurações ${logic.settingsEnabled?'ON':'OFF'}` : 'menu desligado');
  }
  if (cmd.kind === 'minimap' || cmd.kind === 'build') {
    logic.minimapEnabled = cmd.enabled !== false;
    if (cmd.kind === 'build') logic.gpsEnabled = true;
    notes.push(logic.minimapEnabled ? 'minimapa + GPS ligados' : 'minimapa desligado');
  }
  if (cmd.kind === 'gps') {
    logic.gpsEnabled = cmd.enabled !== false; logic.minimapEnabled = true;
    const target = cmd.targetName
      ? project.objects.find((o) => normText(o.name) === normText(cmd.targetName!))
        || project.objects.find((o) => normText(o.name).includes(normText(cmd.targetName!)))
      : undefined;
    if (target) { logic.gpsX = target.x; logic.gpsZ = target.z; logic.gpsLabel = target.name; }
    if (cmd.x != null) logic.gpsX = cmd.x;
    if (cmd.z != null) logic.gpsZ = cmd.z;
    if (cmd.targetName && !target && cmd.x == null) logic.gpsLabel = cmd.targetName;
    notes.push(`GPS para ${logic.gpsLabel} (${logic.gpsX}, ${logic.gpsZ}) com distância/seta no minimapa`);
  }
  if (cmd.kind === 'logic' && cmd.rule) {
    const dup = logic.rules.findIndex((r) => r.trigger === cmd.rule!.trigger && r.action === cmd.rule!.action && r.threshold === cmd.rule!.threshold);
    if (dup >= 0) logic.rules[dup] = cmd.rule; else logic.rules.push(cmd.rule);
    logic.rules = logic.rules.slice(-96);
    notes.push(`regra de lógica: ${cmd.rule.name}`);
  }
  if (cmd.kind === 'build' && /logica|moeda/.test(t) && !logic.rules.length) {
    logic.rules.push(makeLogicRule('coin', 'win', 0, logic.coinTarget, undefined, `Apanhar ${logic.coinTarget} moedas ganha o jogo`));
    notes.push('regra inicial: apanhar as moedas ganha');
  }

  if (cmd.kind === 'skin-vehicle' && cmd.skinVehicle) {
    const sv = cmd.skinVehicle;
    if (sv.kind === 'appearance') {
      project = { ...project, objects: project.objects.map((o) => o.role === 'player' && o.kind === 'character' ? applyAppearanceToObject(o, sv.appearance) : o) };
      notes.push(`personagem personalizado: ${appearanceLabel(sv.appearance)} — cara/cabelo/roupa próprios, pés no chão`);
    } else if (sv.kind === 'skin') {
      const skin = skinById(sv.skinId);
      project = { ...project, objects: project.objects.map((o) => o.role === 'player' && o.kind === 'character' ? applySkinToObject(o, skin.id) : o) };
      notes.push(`${skin.icon} skin ${skin.name} vestida no herói (${skin.desc})`);
    } else if (sv.kind === 'accessory') {
      project = { ...project, objects: project.objects.map((o) => o.role === 'player' && o.kind === 'character' ? { ...o, accessory: sv.accessory } : o) };
      notes.push(sv.accessory === 'none' ? 'acessório removido' : `acessório ${sv.accessory} no herói`);
    } else if (sv.kind === 'vehicle') {
      const player = project.objects.find((o) => o.role === 'player');
      const veh = makeVehicleObject(sv.vehicle, (player?.x ?? 0) + 2.8, (player?.z ?? 0) + 2.2);
      project = { ...project, objects: [...project.objects, veh].slice(0, 120) };
      const def = vehicleById(sv.vehicle);
      notes.push(`${def.icon} ${def.name} no cenário — no jogo aproxima-te e toca Y para ${def.flies ? 'voar' : def.floats ? 'navegar' : 'conduzir'}`);
    }
  }
  if (cmd.kind === 'animated-player') {
    const pl = project.objects.find((o) => o.role === 'player');
    notes.push(`jogador animado/rigado: ${pl?.name || 'Herói animado'} (braços, pernas e pés mexem; GLB estático ficou como NPC, sem apagar)`);
  }
  if (cmd.kind === 'spawn') {
    if (cmd.count && cmd.count > 0) {
      const player = project.objects.find((o) => o.role === 'player');
      const baseName = cmd.actorName || cmd.species || (cmd.actorRole === 'npc' ? 'Aldeão' : 'Guarda');
      const created: Object3D[] = [];
      for (let i = 0; i < cmd.count; i++) {
        const a = makeObject3D('character', cmd.count > 1 ? `${baseName} ${i + 1}` : baseName,
          cmd.actorRole === 'npc' ? '#06b6d4' : cmd.species === 'Pássaro' ? '#38bdf8' : '#ef4444');
        const ang = (i / Math.max(1, cmd.count)) * Math.PI * 2 + 0.7;
        a.appearance = variedAppearance(`${baseName}-${i}-${cmd.actorRole}-${Date.now()}`); a.role = cmd.actorRole; // v234 NPC/inimigos diferentes a.collection = cmd.actorRole === 'npc' ? 'Jogo · NPCs' : 'Jogo · Inimigos';
        a.x = cmd.x ?? Math.round(((player?.x ?? 0) + Math.cos(ang) * 4.5) * 10) / 10;
        a.z = cmd.z ?? Math.round(((player?.z ?? 0) + Math.sin(ang) * 4.5) * 10) / 10;
        a.behavior = cmd.behavior || (cmd.actorRole === 'npc' ? 'talk' : 'patrol');
        a.animation = a.behavior === 'fly' ? 'bounce' : a.behavior === 'talk' ? 'wave' : 'walk';
        a.spawnMode = cmd.spawnMode || 'fixed'; a.spawnRadius = cmd.spawnRadius ?? 5;
        a.objective = cmd.actorObjective || (cmd.actorRole === 'npc' ? 'Dar ajuda/missão ao jogador' : 'Patrulhar e proteger a zona');
        a.dialogue = cmd.dialogue || (cmd.actorRole === 'npc' ? 'Olá! Precisas de ajuda?' : '');
        if (cmd.species === 'Pássaro') { a.sx = a.sy = a.sz = 0.72; a.y = 1.5; a.behavior = cmd.behavior || 'fly'; }
        created.push(a);
      }
      project = { ...project, objects: [...project.objects, ...created].slice(0, 120) };
      notes.push(`${created.length} ${cmd.actorRole === 'npc' ? 'NPC' : 'inimigo(s)'}: ${created.map((o) => `${o.name} (${o.spawnMode} em ${o.x},${o.z}, ${ACTOR_BEHAVIOR_LABEL[o.behavior || 'idle']}, objetivo: ${o.objective})`).join('; ')}`);
    } else {
      const wanted = normText(cmd.actorName || '');
      const target = project.objects.find((o) => (o.role === 'npc' || o.role === 'enemy') && wanted && normText(o.name) === wanted)
        || project.objects.find((o) => (o.role === 'npc' || o.role === 'enemy') && wanted && normText(o.name).includes(wanted))
        || project.objects.find((o) => o.role === cmd.actorRole);
      if (!target) return { project: projectIn, code: '', ok: false, message: '⚠️ Não encontrei esse NPC/inimigo. Cria primeiro: “adiciona um inimigo chamado Guarda spawn aleatório patrulha”. Nada foi alterado.' };
      const patched = { ...target,
        ...(cmd.behavior ? { behavior: cmd.behavior, animation: cmd.behavior === 'fly' ? 'bounce' as const : cmd.behavior === 'talk' ? 'wave' as const : 'walk' as const } : {}),
        ...(cmd.spawnMode ? { spawnMode: cmd.spawnMode } : {}),
        ...(cmd.spawnRadius != null ? { spawnRadius: cmd.spawnRadius } : {}),
        ...(cmd.actorObjective ? { objective: cmd.actorObjective } : {}),
        ...(cmd.dialogue ? { dialogue: cmd.dialogue } : {}),
        ...(cmd.x != null ? { x: cmd.x } : {}), ...(cmd.z != null ? { z: cmd.z } : {}) };
      project = { ...project, objects: project.objects.map((o) => o.id === target.id ? patched : o) };
      notes.push(`${target.name}: spawn ${patched.spawnMode} em ${patched.x},${patched.z} raio ${patched.spawnRadius}, ${ACTOR_BEHAVIOR_LABEL[patched.behavior || 'idle']}, objetivo: ${patched.objective || '—'}`);
    }
  }

  if (cmd.kind === 'game-chat' || (cmd.kind === 'build' && /chat|multiplayer|jogar com amigos|mais pessoas/.test(t))) {
    logic.chatEnabled = cmd.kind === 'game-chat' ? cmd.enabled !== false : true;
    notes.push(logic.chatEnabled
      ? '💬 chat dentro do jogo LIGADO (pediste): botão 💬 no preview, NPC responde, polícia/inimigos avisam os outros'
      : '💬 chat dentro do jogo DESLIGADO: sem botão nem painel no jogo');
  }
  if (cmd.kind === 'presentation' && cmd.presentation) {
    logic.presentation = { ...logic.presentation, ...cmd.presentation,
      customMessages: { ...logic.presentation.customMessages, ...(cmd.presentation.customMessages || {}) } };
    notes.push(cmd.presentationNote || 'apresentação do jogo atualizada');
  }
  if (cmd.kind === 'view' && cmd.view) {
    const v = cmd.view;
    if (v.kind === 'perspective') { logic.perspective = v.perspective; notes.push(`${perspectiveLabel(v.perspective)} neste jogo — botão no preview troca quando quiseres`); }
    if (v.kind === 'nameplates') { logic.nameplates = v.enabled; notes.push(v.enabled ? '🏷️ nome+vida por cima de jogador/NPC/inimigos LIGADO' : '🏷️ nomes por cima DESLIGADOS'); }
    if (v.kind === 'cover') { logic.coverEnabled = v.enabled; notes.push(v.enabled ? '🧱 botão Encostar LIGADO: encosta à parede mais perto, agachado, câmara sem bug' : '🧱 encostar DESLIGADO neste jogo'); }
    if (v.kind === 'feedback') {
      logic.feedbackLog = [...(logic.feedbackLog || []), v.text].slice(-24);
      for (const a of v.adjustments) {
        if (a.what === 'mapa-maior' && project.world) project = { ...project, world: { ...project.world, size: Math.min(96, (project.world.size || 48) + 16) } };
        if (a.what === 'mapa-menor' && project.world) project = { ...project, world: { ...project.world, size: Math.max(24, (project.world.size || 48) - 16) } };
        if (a.what === 'menos-inimigos') game.enemySpeed = Math.max(0.4, game.enemySpeed * 0.8);
        if (a.what === 'mais-desafio') game.enemySpeed = Math.min(3, game.enemySpeed * 1.25);
        if (a.what === 'mais-rapido') game.moveSpeed = Math.min(6, game.moveSpeed * 1.2);
        if (a.what === 'mais-lento') game.moveSpeed = Math.max(1.2, game.moveSpeed * 0.85);
      }
      notes.push(`💬 feedback guardado como lição/dataset: ${v.adjustments.map((a) => a.detail).join('; ') || 'registado'} — pré-visualiza em Jogar/nova aba e diz o próximo feedback`);
    }
  }
  if (cmd.kind === 'swipe-camera') {
    logic.swipeCamera = cmd.enabled !== false;
    notes.push(logic.swipeCamera
      ? '👆 deslize do dedo LIGADO neste jogo: arrastar direita/esquerda roda a câmara'
      : '👆 deslize do dedo DESLIGADO neste jogo: câmara só segue o jogador/botão 📷');
  }
  if (cmd.kind === 'cheats') {
    const cur = sanitizeCheats(logic.cheats);
    if (cmd.enabled === false) logic.cheats = { ...cur, enabled:false, active:[] };
    else if (cmd.cheatSequence?.length && cmd.cheatSequenceFor) {
      logic.cheats = sanitizeCheats({ ...cur, enabled:true, layout:cmd.cheatLayout || cur.layout,
        sequences:{ ...cur.sequences, [cmd.cheatSequenceFor]:cmd.cheatSequence } });
    } else if (cmd.cheatGenerate) {
      const gen = generateCheatSequences(cmd.cheatLayout || cur.layout || 'xbox');
      logic.cheats = sanitizeCheats({ ...gen, codes:cur.codes, active:cmd.cheatOnly?.length ? cmd.cheatOnly : [] });
    } else logic.cheats = { ...cur, enabled:true, layout:cmd.cheatLayout || cur.layout };
    if (logic.cheats.enabled && cmd.cheatOnly?.length && !cmd.cheatGenerate) logic.cheats.active = cmd.cheatOnly;
    const layout = logic.cheats.layout || 'xbox';
    notes.push(logic.cheats.enabled
      ? `🎮 cheats LIGADOS só neste jogo (${cheatLayoutLabel(layout)}${logic.cheats.generatedByAi ? ', gerados pela IA' : ''}): ${CHEATS.map(c=>`${c.icon} ${c.label} = «${cheatCode(logic.cheats!,c.id)}»${cheatSequence(logic.cheats!,c.id).length ? ` ou ${cheatSequenceLabel(cheatSequence(logic.cheats!,c.id),layout)}` : ''}`).join(' · ')} — no preview faz a sequência com toque/teclado/gamepad ou escreve o código`
      : '🎮 cheats DESLIGADOS neste jogo');
  }
  if (cmd.kind === 'physics-ai') {
    const t = normText(cmd.instruction);
    const preset = /lua|espaco|flutua/.test(t) ? { gravity:5, moveSpeed:2.6, jumpPower:7.5, label:'lua/espaço (flutua, salto alto)' }
      : /corrida|rapido|veloz/.test(t) ? { gravity:16, moveSpeed:5.2, jumpPower:6.4, label:'corrida (rápido, chão firme)' }
      : /pesada|realista|gta/.test(t) ? { gravity:18, moveSpeed:3.4, jumpPower:5.6, label:'realista pesada' }
      : /plataformas|salto/.test(t) ? { gravity:13, moveSpeed:3.6, jumpPower:7.2, label:'plataformas (salto generoso)' }
      : { gravity:14, moveSpeed:3.4, jumpPower:6.4, label:'equilibrada deste jogo' };
    game.gravity = preset.gravity; game.moveSpeed = preset.moveSpeed; game.jumpPower = preset.jumpPower;
    notes.push(`🧲 física gerada pela IA (${preset.label}): gravidade ${preset.gravity}, velocidade ${preset.moveSpeed}, salto ${preset.jumpPower} — diz “física de lua/corrida/realista” ou dá feedback e afino outra vez. Música: diz “cria música de batalha/calmas” e ligo CC0/CC BY a este projeto.`);
  }
  if (cmd.kind === 'home' && cmd.home) { // v237 casas/escadas/folego/alerta/missoes no MESMO projeto
    const home = cmd.home; const player = project.objects.find((o) => o.role === 'player');
    const px = player?.x ?? 0, pz = player?.z ?? 0;
    if (home.kind === 'house') {
      const n = project.objects.filter((o) => o.kind === 'house').length;
      const house = makeHouseObject(px + 5.5 + n * 2, pz + 2.5, 180);
      if (n) house.name = `Casa ${n + 1}`;
      project = { ...project, objects: [...project.objects, house].slice(0, 120) };
      notes.push(`🏠 ${house.name} entravel: porta abre ao aproximar/Y, paredes solidas, interior com mesa/cama/tapete/luz quente — entra e vive la dentro`);
    } else if (home.kind === 'stairs') {
      const st = makeStairsObject(px - 4.5, pz + 3.5, 0);
      project = { ...project, objects: [...project.objects, st].slice(0, 120) };
      notes.push('🪜 escadas para baixo da terra: desce degrau a degrau, pes a seguir cada degrau, chao subterraneo com luz quente no fundo');
    } else if (home.kind === 'hole') {
      const hole = makeHoleObject(px + 4.5, pz - 5.5, 0);
      project = { ...project, objects: [...project.objects, hole].slice(0, 120) };
      notes.push('🕳️ buraco no mapa: rampa para baixo da terra, fundo escuro — desce e volta a subir pela rampa');
    } else if (home.kind === 'stamina') {
      logic.staminaEnabled = home.enabled !== false;
      notes.push(logic.staminaEnabled ? '😮‍💨 folego LIGADO: correr muito/subir cansa (uff, barra, abranda), recupera parado/a andar' : '😮‍💨 folego DESLIGADO neste jogo: correr sem cansar');
    } else if (home.kind === 'enemy-alert') {
      logic.enemyAlertEnabled = home.enabled !== false;
      notes.push(logic.enemyAlertEnabled ? '⚠️ alerta de inimigo perto LIGADO: «esta ali!» com nome/distancia uma vez, sem spam' : '⚠️ alerta de inimigo perto DESLIGADO');
    } else if (home.kind === 'mission' && home.mission) {
      logic.missions = [...(logic.missions || []), home.mission].slice(-24);
      if (home.mission.kind === 'coins') { logic.coinsEnabled = true; logic.coinTarget = Math.max(logic.coinTarget, home.mission.target);
        if (!project.objects.some((o) => /^moeda\s*\d+$/i.test(o.name)))
          project = { ...project, objects: [...project.objects, ...coinObjects(Math.max(12, home.mission.target), project)].slice(0, 120) }; }
      if (home.mission.kind === 'house' && !project.objects.some((o) => o.kind === 'house'))
        project = { ...project, objects: [...project.objects, makeHouseObject(px + 5.5, pz + 2.5, 180)].slice(0, 120) };
      if (home.mission.kind === 'underground' && !project.objects.some((o) => o.kind === 'stairs' || o.kind === 'hole'))
        project = { ...project, objects: [...project.objects, makeStairsObject(px - 4.5, pz + 3.5, 0)].slice(0, 120) };
      if (home.mission.kind === 'reach') logic.gpsEnabled = true;
      notes.push(`🎯 missao programada neste projeto: «${home.mission.title}» (${home.mission.kind} ${home.mission.target}, recompensa +${home.mission.reward}) — HUD mostra progresso, completar avanca para a proxima`);
    }
  }
  if (cmd.kind === 'life' && cmd.life) { // v236 criar do zero o que o jogo precisa
    const life = cmd.life;
    if (life.kind === 'animal' && life.animal) {
      const count = life.count || 1; const made: string[] = [];
      for (let i = 0; i < count; i++) {
        const kind = count > 1 && /animais/.test(t) ? (['dog','cat','bird','rabbit','fox','horse'] as const)[i % 6] : life.animal;
        const a = makeAnimalObject(kind, 2.4 + i * 1.7, -2.2 - (i % 3) * 1.6);
        project = { ...project, objects: [...project.objects, a] }; made.push(`${animalById(kind).icon} ${a.name}`);
      }
      notes.push(`${made.join(', ')} no mapa: vagueiam/voam, reagem a ti, Y interage e fazem o seu som espacial`);
    } else if (life.kind === 'traffic-lights') {
      const crossing = makeTrafficCrossing(4, -4);
      project = { ...project, objects: [...project.objects.filter((o) => o.kind !== 'traffic-light'), ...crossing] };
      notes.push('🚦 cruzamento com 4 semáforos sincronizados (verde 6s → amarelo 1,5s → vermelho; eixos opostos nunca verdes ao mesmo tempo): NPC/animais param no vermelho e a conduzir abrandas');
    } else {
      notes.push(life.enabled === false
        ? '🔊 som espacial continua ligado por omissão (distância/lado/abafamento); troca sons individuais no painel Áudio se algum não te agradar'
        : '🔊 som espacial/variado LIGADO: volume, lado e abafamento pela distância — tiro longe baixo e abafado, perto alto e nítido; cada ambiente/ocorrência soa diferente');
    }
  }
  if (cmd.kind === 'hud' && cmd.hud) {
    logic.hud = { ...logic.hud, ...cmd.hud };
    const h = logic.hud;
    notes.push(`HUD deste jogo: taça/pontos ${h.scoreEnabled?'ON':'OFF'} · moedas ${h.coinsEnabled?'ON':'OFF'} · vida ${h.healthEnabled?`${h.healthStyle} 0..${h.healthMax} ${h.healthColor}`:'OFF'} · munições ${h.ammoEnabled?'ON':'OFF'} (só aparece o que pediste)`);
  }
  if (cmd.kind === 'build' && !/moeda/.test(t)) logic.coinsEnabled = false; // v227 sem moedas pedidas, sem dinheiro
  if (cmd.kind === 'build') { // v227 HUD nasce da ideia: so o que o jogo pede
    logic.hud = inferHudForIdea(cmd.instruction);
    if (/moeda/.test(t)) logic.hud.coinsEnabled = true;
    notes.push(`HUD inferido da ideia: taça ${logic.hud.scoreEnabled?'ON':'OFF'} · moedas ${logic.hud.coinsEnabled?'ON':'OFF'} · vida ${logic.hud.healthEnabled?'barra 0..100':'OFF'} · munições ${logic.hud.ammoEnabled?'ON':'OFF'}`);
  }
  if (cmd.kind === 'systems' && cmd.systems) {
    logic.systems = { ...logic.systems, ...cmd.systems };
    const sy = logic.systems;
    notes.push(`sistemas tradicionais: espectador ${sy.spectatorEnabled ? 'ON' : 'OFF'}${sy.spectatorOnDeath ? ' ao morrer' : ''} · respawn ${sy.respawnEnabled ? `${sy.respawnSeconds}s` : 'OFF'} · munições ${sy.ammoEnabled ? `carregador ${sy.magazineSize}/reserva ${sy.reserveAmmo}` : 'OFF'} · inventário ${sy.inventoryEnabled ? 'ON' : 'OFF'} · kill feed ${sy.killFeedEnabled ? 'ON' : 'OFF'} · placar/equipas ${sy.scoreboardEnabled ? 'ON' : 'OFF'} · ronda ${sy.roundTimerSeconds ? `${sy.roundTimerSeconds}s` : 'sem limite'} · power-ups ${sy.powerupsEnabled ? 'ON' : 'OFF'}`);
  }
  if (cmd.kind === 'objective' && cmd.title) {
    game.objective = cmd.title; notes.push(`objetivo: ${cmd.title}`);
  }
  if (cmd.kind === 'move') {
    const wanted = normText(cmd.moveName || '');
    const target = project.objects.find((o) => normText(o.name) === wanted)
      || project.objects.find((o) => wanted && (normText(o.name).includes(wanted) || wanted.includes(normText(o.name))))
      || (/inimigo/.test(wanted) ? project.objects.find((o) => o.role === 'enemy') : undefined)
      || (/jogador|personagem|heroi/.test(wanted) ? project.objects.find((o) => o.role === 'player') : undefined)
      || (/estrela|item/.test(wanted) ? project.objects.find((o) => o.role === 'item') : undefined);
    if (!target) {
      return { project: projectIn, code: '', ok: false, message: `⚠️ Não encontrei “${cmd.moveName}” na cena. Objetos: ${project.objects.map((o) => o.name).join(', ')}. Nada foi alterado.` };
    }
    if (target.locked) return { project: projectIn, code: '', ok: false, message: `🔒 ${target.name} está bloqueado no Outliner. Desbloqueia-o e tento outra vez.` };
    const moved = {
      ...target,
      x: cmd.abs?.x ?? target.x + (cmd.dx || 0),
      y: cmd.abs?.y ?? target.y + (cmd.dy || 0),
      z: cmd.abs?.z ?? target.z + (cmd.dz || 0),
    };
    project = { ...project, objects: project.objects.map((o) => (o.id === target.id ? moved : o)) };
    notes.push(`${target.name} movido para X=${moved.x} Y=${moved.y} Z=${moved.z}`);
  }

  project = sanitizeStudio3DProject({ ...project, game: { ...game, logic: sanitizeGameLogic(logic) }, updatedAt: Date.now() });
  const code = logicCode(project);
  const validation = validateCreatorProject(project, 'cubo Validacao size=1 pos=0,1,0');
  if (!validation.ok) {
    return { project: projectIn, code, ok: false, message: `⚠️ **Sandbox rejeitou — nada foi alterado.**\n${validation.steps.join('\n')}` };
  }
  return {
    project, code, ok: true,
    message: [
      `🎮 **Build Game Chat aplicado** (${gameChatLogicVersion}): ${notes.join(' · ')}.`,
      ...validation.steps,
      'Lógica guardada no projeto (código de referência reutilizável):\n```\n' + code + '\n```',
      'Testa em Jogar: menu inicial, moedas, minimapa/GPS, espectador (👁️/O, ◀ ▶ outro jogador), munições/recarregar, inventário, kill feed, placar e regras disparam nos eventos. Edita posições falando (“move Caixa 2 para a direita”) ou nas Propriedades da aba Jogo 3D.',
    ].join('\n'),
  };
}

export const GAME_CHAT_HELP = [
  `🎮 **Build Game Chat** (${gameChatLogicVersion}) — o chat constrói e configura o jogo todo:`,
  GAME_CHAT_KNOWLEDGE,
  'Exemplos: “cria um jogo com 12 moedas, menu, GPS e minimapa” · “mete 20 moedas que valem 5 pontos” · “cria menu inicial chamado Aventura” · “liga o minimapa” · “GPS para a Estrela” / “GPS x=6 z=-6”',
  'Lógica: “quando apanhar 10 moedas ganha o jogo” · “quando bater no inimigo perde 1 vida” · “a cada 10 segundos ganha 5 pontos” · “quando saltar mostra mensagem: Boa!” · “quando chegar ao GPS ganha o jogo”',
  'NPC/inimigos: “adiciona 3 inimigos chamados Guarda spawn aleatório raio 8 patrulha objetivo proteger o castelo” · “cria NPC chamado Aldeão em x=4 z=-2 fala: Boa sorte objetivo dar a missão” · “spawn do Guarda aleatório” · “comportamento do Guarda perseguir” · “usa jogador animado”.',
  'Apresentação: “morte estilo wasted/neon/fantasia” · “texto de morte: CAÍSTE” · “mensagem de frio: que gelo!” · “sem mensagens do ambiente” · “liga a contagem 3 2 1” · “sem sons de público”.',
  'Chat no jogo (OPCIONAL, só se pedires): “mete chat neste jogo” · “chat com a polícia a avisar” · “tira o chat do jogo”. Sem pedido, nenhum jogo tem chat.',
  'HUD/vida (opcional por jogo): “tira a taça e as moedas do HUD” · “mete barra de vida vermelha de 100” · “vida em corações” · “mostra só a vida” · “sem HUD”.',
  'Sistemas tradicionais: “liga modo espectador” · “espectador quando morrer” · “respawn em 5 segundos” · “liga munições carregador 12 recarregar 2 segundos” · “liga inventário e kill feed” · “placar com equipas” · “ronda de 90 segundos” · “liga power-ups” · “quando morrer entra em modo espectador”.',
  'Casas/missões v237: “mete uma casa” (porta abre, entra) · “escadas para baixo da terra” · “buraco no mapa” · “liga/desliga o folego” · “avisa quando o inimigo estiver perto” · “missão: apanha 5 moedas” · “missão fala com o Aldeão” · “missão derrota 2 inimigos” · “missão entra na casa”. Prompts seguintes editam o MESMO projeto; “novo jogo do zero” avisa/guarda backup do anterior.',
  'Posições: “move Caixa para x=3 z=-2” · “move o inimigo 2 para a esquerda” · também sliders/números/setas em Propriedades.',
  'Conversa normal continua conversa; só comandos claros de construção executam. Sandbox valida antes de aplicar.',
].join('\n');
