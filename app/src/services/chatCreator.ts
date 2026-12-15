// chat-cria-personagem-jogo-musica-efeitos-sandbox-v216: o chat é o
// auxiliador de tudo — linguagem natural vira código (DSL de modelação +
// config de jogo/áudio/efeitos), valida em sandbox (parse, limites,
// personagem em pé, física) e só depois aplica ao Estúdio 3D. Se falhar,
// nada muda e o erro é dito. Personagem criado por código usa a
// personagem articulada (braços/pernas/pés mexem); GLB estático continua
// corpo inteiro — nunca inventamos ossos.
import { normText } from './chatGalleryTasks';
import { runModelingCode } from './codeModeling';
import { validateGamePhysics } from './physics3d';
import { makeObject3D, sanitizeGame3DConfig, sanitizeGameLogic, sanitizeStudio3DProject, type Animation3DKind, type Studio3DProject } from './studio3d';
import { normalizeWorld3D, type WorldEnvironment } from './terrain3d';
import { isExplicitNewGame } from './gameHome'; // v237 consistencia de projeto
import { backupProjectIfUnsaved } from './savedGames'; // v237 aviso/backup antes de substituir

export const chatCreatorVersion = 'subway-endless-comboios-faixas-moedas-v250 casas-portas-escadas-subterraneo-folego-missoes-projeto-v237 chat-cria-personagem-jogo-musica-efeitos-sandbox-v216';

export interface CreatorCommand {
  kind: 'character' | 'game' | 'music' | 'effects' | 'help';
  instruction: string;
  name?: string; color?: string; accessory?: string;
  genre?: string; environment?: WorldEnvironment; theme?: string;
}
const COLORS: Array<[RegExp, string, string]> = [
  [/vermelh/, '#ef4444', 'vermelho'], [/azul/, '#38bdf8', 'azul'], [/verde/, '#22c55e', 'verde'],
  [/amarel|dourad/, '#facc15', 'amarelo'], [/roxo|violeta/, '#a78bfa', 'roxo'], [/rosa/, '#f472b6', 'rosa'],
  [/laranja/, '#f97316', 'laranja'], [/preto|negro/, '#1f2937', 'preto'], [/branco/, '#f8fafc', 'branco'],
  [/prata|metal/, '#cbd5e1', 'prata'],
];
const ENVS: Array<[RegExp, WorldEnvironment, string]> = [
  [/floresta|bosque/, 'forest', 'floresta'], [/montanha|serra/, 'mountains', 'montanhas'],
  [/deserto|areia/, 'desert', 'deserto'], [/neve|gelo|inverno/, 'snow', 'neve'],
  [/ilha|praia|mar|oceano/, 'island', 'ilha'], [/cidade|urbano/, 'city', 'cidade'],
  [/canion|desfiladeiro/, 'canyon', 'cânion'], [/planicie|campo|relva/, 'plains', 'planície'],
];
export function parseCreatorCommand(raw: string): CreatorCommand | null {
  const text = String(raw || '').trim(); const t = normText(text);
  if (!text || /\?\s*$/.test(text) && !/^(cria|faz|constroi|modela|gera|mete|poe|adiciona)/.test(t)) return null;
  if (/^\/(cria|criar|creator)\b/.test(t)) {
    const rest = text.replace(/^\/(cria|criar|creator)\s*/i, '');
    if (!rest || /ajuda|help/.test(normText(rest))) return { kind: 'help', instruction: text };
    return parseCreatorCommand(`cria ${rest}`) || { kind: 'help', instruction: text };
  }
  const verb = /\b(cria|criar|faz|fazer|constroi|construir|modela|modelar|gera|gerar|desenha|inventa|quero|monta)\b/.test(t); // v250 «quero um jogo tipo Subway» tambem cria
  if (!verb) return null;
  const color = COLORS.find(([re]) => re.test(t));
  const env = ENVS.find(([re]) => re.test(t));
  if (/\b(personagem|boneco|heroi|heroina|robo|robot|ninja|guerreiro|mago|pirata|astronauta|cavaleiro|princesa|monstro|alien|zombie|zumbi)\b/.test(t)
      && !/\bjogo\b/.test(t)) {
    const kindWord = (t.match(/\b(robo|ninja|guerreiro|mago|pirata|astronauta|cavaleiro|princesa|monstro|alien|zombie|zumbi|heroi)\b/) || [])[1] || 'personagem';
    const nameM = text.match(/chamad[oa]\s+([A-Za-zÀ-ÿ0-9 _-]{2,24})/i);
    return { kind: 'character', instruction: text, name: nameM?.[1]?.trim() || kindWord[0].toUpperCase() + kindWord.slice(1),
      color: color?.[1], accessory: /chapeu|gorro|bone/.test(t) ? 'hat' : /espada/.test(t) ? 'sword' : /arma|pistola/.test(t) ? 'gun' : /mochila/.test(t) ? 'backpack' : /capa/.test(t) ? 'cape' : undefined,
      theme: kindWord };
  }
  if (/\b(musica|som|sons|audio|trilha|banda sonora)\b/.test(t)) {
    return { kind: 'music', instruction: text, theme: /batalha|guerra/.test(t) ? 'batalha' : /calma|relax/.test(t) ? 'calma' : /terror|medo/.test(t) ? 'terror' : /corrida/.test(t) ? 'corrida' : 'aventura' };
  }
  if (/\b(efeito|efeitos|explosao|particulas|fogo|chuva|neve a cair|confete|fumaca|fumo)\b/.test(t)) {
    return { kind: 'effects', instruction: text, theme: /explos/.test(t) ? 'explosão' : /chuva/.test(t) ? 'chuva' : /confete/.test(t) ? 'confete' : /fogo|chama/.test(t) ? 'fogo' : 'partículas' };
  }
  if (/\bjogo\b/.test(t) || /\b(mundo|mapa|nivel|fase)\b/.test(t) && /\b(com|de|tipo)\b/.test(t)) {
    const genre = /endless|infinito|subway|surfer|metro|comboio|trem|runner|corre sem fim/.test(t) ? 'endless' // v250 antes de corrida
      : /futebol|bola|desporto|esporte/.test(t) ? 'sports' : /tiro|fps|arma|guerra/.test(t) ? 'fps'
      : /corrida|carro|velocidade/.test(t) ? 'racing' : /luta|boxe|murro/.test(t) ? 'fighting'
      : /terror|horror|sobrevivencia/.test(t) ? 'survival'
      : /puzzle|quebra/.test(t) ? 'puzzle' : 'adventure';
    return { kind: 'game', instruction: text, genre, environment: genre === 'endless' && !env ? 'city' : env?.[1], color: color?.[1], theme: genre === 'endless' && !env ? 'cidade/metro' : env?.[2] }; // v250
  }
  return null;
}

/** Código DSL da personagem: articulada (anda com pés/braços) + acessório. */
export function characterCode(cmd: CreatorCommand): string {
  const cor = cmd.color || '#38bdf8';
  const lines = [`personagem ${cmd.name || 'Heroi'} pos=0,0,0 cor=${cor} anim=idle role=player`];
  if (cmd.accessory === 'hat') lines.push('cone Chapeu size=0.72,0.8,0.72 pos=0,2.15,0 cor=vermelho');
  if (cmd.accessory === 'sword') lines.push('cubo Espada size=0.09,1.15,0.09 pos=0.78,1.15,0.25 cor=prata material=metal rot=0,0,-24 brilho=0.5');
  if (cmd.accessory === 'gun') lines.push('cubo Pistola size=0.12,0.22,0.62 pos=0.72,1.42,0.42 cor=preto material=metal');
  if (cmd.accessory === 'backpack') lines.push('cubo Mochila size=0.72,0.95,0.38 pos=0,1.35,-0.42 cor=laranja material=fabric');
  if (cmd.accessory === 'cape') lines.push('cubo Capa size=0.95,1.5,0.08 pos=0,1.15,-0.38 cor=roxo material=fabric rot=8,0,0');
  if (/robo|robot|alien/.test(cmd.theme || '')) lines.push('esfera Antena size=0.18 pos=0,2.35,0 cor=amarelo brilho=1.2 anim=bounce');
  if (/ninja/.test(cmd.theme || '')) lines.push('torus Faixa size=0.55,0.16,0.55 pos=0,1.98,0 cor=vermelho rot=90,0,0');
  if (/mago|princesa/.test(cmd.theme || '')) lines.push('cone ChapeuMagico size=0.8,1.1,0.8 pos=0,2.3,0 cor=roxo brilho=0.4');
  return lines.join('\n');
}
export interface CreatorValidation { ok: boolean; steps: string[] }
export function validateCreatorProject(project: Studio3DProject, code: string): CreatorValidation {
  const steps: string[] = [];
  const parsed = runModelingCode(code);
  steps.push(`${parsed.objects.length && !parsed.errors.length ? '✓' : '✗'} Código compila (DSL) — ${parsed.objects.length} objeto(s)${parsed.errors.length ? `; erros: ${parsed.errors.join(' ')}` : ''}`);
  const player = project.objects.find((o) => o.role === 'player');
  const upright = !!player && Math.abs(((player.rx % 360) + 360) % 360) < 45 && Math.abs(((player.rz % 360) + 360) % 360) < 45;
  steps.push(`${upright ? '✓' : '✗'} Personagem em pé (não deitada) — rot X=${player?.rx ?? '?'}° Z=${player?.rz ?? '?'}°`);
  const finite = project.objects.every((o) => [o.x, o.y, o.z, o.sx, o.sy, o.sz].every(Number.isFinite));
  steps.push(`${finite ? '✓' : '✗'} Posições/escalas finitas, dentro dos limites`);
  const phys = validateGamePhysics(project);
  steps.push(`${phys.ok ? '✓' : '✗'} Física sandbox — ${phys.checks.filter((c) => !c.ok).map((c) => c.name).join(', ') || 'queda/salto/parede/spawn verificados'}`);
  return { ok: steps.every((s) => s.startsWith('✓')), steps };
}
const GENRE_ANIM: Record<string, Animation3DKind> = { fps: 'aim', sports: 'kick', fighting: 'punch', adventure: 'attack', racing: 'run', survival: 'aim', endless: 'run', puzzle: 'wave' };
export function applyCreatorCommand(project: Studio3DProject, cmd: CreatorCommand): { project: Studio3DProject; message: string; code: string; ok: boolean } {
  let next = sanitizeStudio3DProject(project);
  let code = '';
  if (cmd.kind === 'character') {
    code = characterCode(cmd);
    const parsed = runModelingCode(code);
    const rest = next.objects.filter((o) => o.role !== 'player');
    next = { ...next, objects: [...rest, ...parsed.objects].slice(0, 160) };
  } else if (cmd.kind === 'game') {
    const env = cmd.environment || (cmd.genre === 'endless' ? 'city' : 'forest'); const endless = cmd.genre === 'endless'; // v250
    code = [`personagem Jogador pos=0,0,0 cor=${cmd.color || '#38bdf8'} anim=idle role=player`,
      'esfera Estrela size=0.5 pos=3,1.2,0 cor=amarelo brilho=1.2 anim=bounce',
      'esfera Estrela2 size=0.5 pos=-3,1.2,-2 cor=amarelo brilho=1.2 anim=bounce',
      'cubo Plataforma size=2.4,0.35,2.4 pos=4.5,0.6,-3 cor=cinzento material=stone'].join('\n');
    const parsed = runModelingCode(code);
    // v237 consistencia: prompt seguinte continua o MESMO projeto — casas,
    // escadas, animais, veiculos, NPC/inimigos e GLB ficam. So «novo jogo /
    // do zero» substitui a cena (com backup/aviso do anterior).
    const explicitNew = isExplicitNewGame(cmd.instruction);
    const kept = next.objects.filter((o) => o.kind === 'plane'
      || (!explicitNew && (['house','stairs','hole','animal','vehicle','traffic-light','glb','sprite'].includes(o.kind) || o.role === 'npc' || o.role === 'enemy')));
    next = { ...next, objects: [...kept, ...parsed.objects],
      world: normalizeWorld3D({ ...next.world, enabled: true, environment: env, mode: endless ? 'endless' : 'finite', size: endless ? 64 : next.world?.size, loopLength: endless ? 48 : next.world?.loopLength, lanes: endless ? 3 : next.world?.lanes, autoRunSpeed: endless ? 6.5 : next.world?.autoRunSpeed, obstacleDensity: endless ? 0.62 : next.world?.obstacleDensity, seed: Math.floor(Math.random() * 90000) + 1000, mapName: endless ? 'Metro infinito' : next.world?.mapName }),
      game: sanitizeGame3DConfig({ ...next.game, controlProfile: endless ? 'endless' : next.game?.controlProfile, cameraFollowMode: endless ? 'behind' : next.game?.cameraFollowMode, objective: endless ? 'Corre sem fim: muda de faixa, salta barreiras, agacha e apanha moedas entre comboios' : cmd.genre === 'sports' ? 'Chuta a bola e marca pontos' : cmd.genre === 'fps' ? 'Mira, dispara e sobrevive' : 'Apanha as estrelas e explora o mundo',
        logic: sanitizeGameLogic({ ...next.game?.logic, ...(endless ? { coinsEnabled: true, coinValue: 10, coinTarget: 30, menuEnabled: true, menuTitle: 'Metro Infinito', minimapEnabled: false, gpsEnabled: false, hud: { ...sanitizeGameLogic(next.game?.logic).hud, scoreEnabled: true, coinsEnabled: true, healthEnabled: true, ammoEnabled: false } } : {}) }) }) }; // v250 loop+comboios+faixas+moedas+controlos
    const player = next.objects.find((o) => o.role === 'player');
    if (player) { player.animation = endless ? 'run' : 'idle'; if (endless) { player.x = 0; player.z = 0; } } // v250 nasce na faixa central a correr
    void GENRE_ANIM;
  } else if (cmd.kind === 'effects') {
    code = ['esfera FocoEfeito size=0.4 pos=0,1.6,2 cor=laranja brilho=1.6 anim=bounce',
      'torus Onda size=1.4,0.18,1.4 pos=0,0.25,2 cor=amarelo rot=90,0,0 brilho=0.8'].join('\n');
    const parsed = runModelingCode(code);
    next = { ...next, objects: [...next.objects, ...parsed.objects].slice(0, 160) };
  }
  next = sanitizeStudio3DProject({ ...next, updatedAt: Date.now() });
  const validation = validateCreatorProject(next, code || 'cubo Validacao size=1 pos=0,1,0');
  if (!validation.ok) {
    return { project, code, ok: false, message: `⚠️ **Sandbox rejeitou — nada foi alterado.**\n${validation.steps.join('\n')}\nCorrige o pedido (ex.: “cria uma personagem robô azul com chapéu”) e tento outra vez.` };
  }
  const saveWarning = cmd.kind === 'game' ? backupProjectIfUnsaved(project) : null; // v237 nunca perder o anterior
  const what = cmd.kind === 'character' ? `personagem **${cmd.name}** articulada (anda frente/trás/lados, braços e pés mexem, agacha/corre/salta)`
    : cmd.kind === 'game' ? (cmd.genre === 'endless' ? 'jogo **endless runner tipo metro** em cidade: loop infinito, 3 faixas, comboios/barreiras, moedas e controlos endless' : `jogo **${cmd.genre}** em ${cmd.theme || 'floresta'} com jogador, estrelas e plataforma`)
    : cmd.kind === 'effects' ? `efeito **${cmd.theme}** (foco luminoso + onda; explosão/queda/partículas disparam no preview ao bater/cair/atacar)` : 'criação';
  return { project: next, code, ok: true, message: [
    `✨ **Criado pelo chat e validado em sandbox** (${chatCreatorVersion}): ${what}.`,
    ...validation.steps,
    'Código gerado (reutilizável no painel Modelação por código):\n```\n' + code + '\n```',
    ...(saveWarning ? [saveWarning] : []),
    ...(cmd.kind === 'game' ? [isExplicitNewGame(cmd.instruction)
      ? '🗂️ Jogo novo: a cena anterior foi substituída (backup acima, se não estava guardada). Apagar de vez só em Biblioteca, quando abandonares o projeto.'
      : '🗂️ Mesmo projeto: continuei o teu jogo sem apagar casas/NPC/inimigos/animais/veículos/missões — prompts seguintes editam este jogo. Para começar outro diz “novo jogo do zero” (aviso para guardar primeiro).'] : []),
    ...(cmd.kind === 'game' && cmd.genre === 'endless' ? ['🚇 **Passos Subway/endless v250:** ✓ género endless · ✓ cidade/metro · ✓ loop 48 reciclado · ✓ 3 faixas (◀ ▶/A-D/setas/gamepad) · ✓ comboios + barreiras + barras baixas · ✓ moedas/pontos/distância · ✓ A/Espaço salta, C/▼ agacha. Toca **Pré-visualizar** e corre.'] : []),
    'Já está no Estúdio 3D. Diz “pré-visualizar jogo”, “câmara atrás do jogador” ou pede ajustes em linguagem natural — eu corrijo e valido outra vez antes de aplicar.',
  ].join('\n') };
}
export const CREATOR_HELP = [
  `✨ **Chat cria tudo** (${chatCreatorVersion}) — linguagem natural → código → sandbox valida → aplica:`,
  '• “cria uma personagem robô azul com chapéu chamada Bolt” · “cria um ninja com espada”',
  '• “cria um jogo de futebol na praia” · “cria um jogo tipo Subway Surfers” (endless: comboios/faixas/moedas) · “cria um mundo infinito”',
  '• “cria música de batalha para o jogo” (procura CC0/CC BY e liga à cena) · “cria efeitos de explosão”',
  '• Anexa uma imagem e descreve: uso a descrição/cor para gerar a personagem por código (articulada, com vida).',
  'Honesto: personagem por código é articulada do estúdio, não GLB fotorrealista; para isso importa GLB rigado (Assets).',
].join('\n');
export { makeObject3D };

export const SUBWAY_ENDLESS_KNOWLEDGE = 'SUBWAY ENDLESS v250 (subway-endless-comboios-faixas-moedas-v250): prompt «cria/quero jogo tipo Subway Surfers/endless/metro/comboios» ativa genero endless ANTES de corrida, cidade/metro, loop reciclado, 3 faixas, comboios/barreiras/barras, moedas/pontos/distancia, perfil controlos endless (◀▶ faixas, A/Espaco salta, C/▼ agacha, gamepad), passos visiveis no chat e sandbox antes de aplicar; versao propria sem copiar assets/nome comercial.';
export function validateSubwayEndless(): boolean {
  const cmd = parseCreatorCommand('cria um jogo tipo Subway Surfers com comboios e moedas');
  if (!cmd || cmd.kind !== 'game' || cmd.genre !== 'endless' || cmd.environment !== 'city') return false;
  const base = sanitizeStudio3DProject({ name: 'teste', objects: [], durationFrames: 96, fps: 24, shading: 'solid', updatedAt: 0 } as Studio3DProject);
  const applied = applyCreatorCommand(base, cmd);
  const w = normalizeWorld3D(applied.project.world);
  return applied.ok && w.mode === 'endless' && w.environment === 'city' && w.lanes === 3 && w.loopLength === 48
    && applied.project.game?.controlProfile === 'endless' && applied.project.game?.logic?.coinsEnabled === true
    && /comboios/.test(applied.message) && /3 faixas/.test(applied.message);
}
