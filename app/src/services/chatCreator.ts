// chat-cria-personagem-jogo-musica-efeitos-sandbox-v216: o chat é o
// auxiliador de tudo — linguagem natural vira código (DSL de modelação +
// config de jogo/áudio/efeitos), valida em sandbox (parse, limites,
// personagem em pé, física) e só depois aplica ao Estúdio 3D. Se falhar,
// nada muda e o erro é dito. Personagem criado por código usa a
// personagem articulada (braços/pernas/pés mexem); GLB estático continua
// corpo inteiro — nunca inventamos ossos.
import { normText, pureGenreAsk, stripNegatedTerms } from './chatGalleryTasks'; // v311 puro nasce limpo // v266 negacoes
import { runModelingCode } from './codeModeling';
import { validateGamePhysics } from './physics3d';
import { makeObject3D, sanitizeGame3DConfig, sanitizeGameLogic, sanitizeStudio3DProject, type Animation3DKind, type Studio3DProject } from './studio3d';
import { normalizeWorld3D, type WorldEnvironment } from './terrain3d';
import { isExplicitNewGame } from './gameHome'; // v237 consistencia de projeto
import { backupProjectIfUnsaved } from './savedGames'; // v237 aviso/backup antes de substituir

export const chatCreatorVersion = 'rotulos-ambiente-real-sobrevivencia-ondas-sem-perguntas-v295 hibrido-triplo-minecraft-futebol-shooter-v292'; // v295

export interface CreatorCommand {
  kind: 'character' | 'game' | 'music' | 'effects' | 'help';
  instruction: string;
  name?: string; color?: string; accessory?: string;
  genre?: string; environment?: WorldEnvironment; theme?: string; timeOfDay?: 'day' | 'night' | 'sunset';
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
/** v251: pedido explícito de CRIAR um jogo (o jogo é o objeto do verbo).
 * Tem precedência sobre rotas genéricas (lógica/moedas/mapa/áudio/ideias)
 * que roubavam prompts como «cria jogo endless… com moedas» e deixavam a
 * cena antiga em Plataformas. «cria menu/música/mapa do jogo» NÃO é isto. */
export function isGameCreationPrompt(raw: string): boolean {
  const t = normText(String(raw || ''));
  if (!t || /^\/?feedback\b/.test(t) || /^\/(gamechat|buildgame|logica-jogo|sons?|audio|musica|ideias)\b/.test(t)) return false; // v284
  if (/^\/(jogo-zero|cria-jogo|game-zero)\b/.test(t)) return true;
  const verb = /\b(cria|criar|cries|faz|fazer|gera|gerar|constroi|construir|monta|montar|inventa|inventar|quero|queria|preciso)\b/.test(t);
  // v266: «cria um mapa fechado tipo Subway/túnel/3 faixas» É criar o jogo —
  // antes a rota genérica de mapa roubava-o e gerava cidade aberta sem
  // paredes/comboios. Mapa de aldeia/floresta continua a ser mapa.
  const positive = stripNegatedTerms(t);
  if (verb && /\b(mapa|mundo|cenario)\b/.test(t)
      && /\b(subway|endless|metro|comboios?|tunel fechado|mapa fechado|3 faixas|tres faixas)\b/.test(positive)
      && !/\b(planta|blueprint|desta foto|dessa foto|desta imagem|dessa imagem)\b/.test(t)) return true;
  // v290: género claro logo a seguir ao verbo também cria, mesmo sem a
  // palavra «jogo» («cria futebol 11 contra 11», «cria shooter FPS…»,
  // «cria Minecraft com castelo»). Menu/música/mapa continuam fora.
  const direct = t.match(/\b(cria|criar|cries|faz|fazer|gera|gerar|constroi|construir|monta|montar|inventa|inventar|quero|queria|preciso)\b(.{0,36}?)\b(futebol|penaltis?|minecraft|sandbox voxel|shooter|fps|subway|endless|plataformas?|kart|pesca|corrida|labirinto|puzzle|luta|ringue)\b/); // v311 luta direta sem palavra jogo
  if (direct && !/\b(menu|musica|som|sons|audio|mapa|mundo|personagem|boneco|cheats?|missao|missoes|casa|casas|hud|loja|ideias|sugestoes)\b/.test(direct[2])) return true;
  const m = t.match(/\b(cria|criar|cries|faz|fazer|gera|gerar|constroi|construir|monta|montar|inventa|inventar|quero|queria|preciso)\b(.{0,48}?)\b(jogo|game)\b/);
  if (!m) return false;
  // objeto antes de «jogo» = menu/música/mapa/personagem/cheats/missão/casa
  if (/\b(menu|musica|som|sons|audio|mapa|mundo|personagem|boneco|cheats?|missao|missoes|casa|casas|hud|loja|ideias|sugestoes)\b/.test(m[2])) return false;
  return true;
}
/** v266: tiros pedidos a sério (não «sem pistola»/«não quero tiros»). */
export function hasPositiveShooterAsk(raw: string): boolean {
  return /tiros?|dispar\w*|shooter|fps|pistola|arma de fogo|inimigos? armados?/.test(stripNegatedTerms(raw));
}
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
  const tPos = stripNegatedTerms(t); // v266 «sem metro/noite» não ativa género/ambiente
  const env = ENVS.find(([re]) => re.test(tPos));
  if (/\b(personagem|boneco|heroi|heroina|robo|robot|ninja|guerreiro|mago|pirata|astronauta|cavaleiro|princesa|monstro|alien|zombie|zumbi)\b/.test(t)
      && !/\bjogo\b/.test(t) && !isGameCreationPrompt(text)) { // v290 «Minecraft com monstros» é jogo, não personagem
    const kindWord = (t.match(/\b(robo|ninja|guerreiro|mago|pirata|astronauta|cavaleiro|princesa|monstro|alien|zombie|zumbi|heroi)\b/) || [])[1] || 'personagem';
    const nameM = text.match(/chamad[oa]\s+([A-Za-zÀ-ÿ0-9 _-]{2,24})/i);
    return { kind: 'character', instruction: text, name: nameM?.[1]?.trim() || kindWord[0].toUpperCase() + kindWord.slice(1),
      color: color?.[1], accessory: /chapeu|gorro|bone/.test(t) ? 'hat' : /espada/.test(t) ? 'sword' : /arma|pistola/.test(t) ? 'gun' : /mochila/.test(t) ? 'backpack' : /capa/.test(t) ? 'cape' : undefined,
      theme: kindWord };
  }
  if (!isGameCreationPrompt(text) && /\b(musica|som|sons|audio|trilha|banda sonora)\b/.test(t)) { // v251 jogo com música continua a ser jogo
    return { kind: 'music', instruction: text, theme: /batalha|guerra/.test(t) ? 'batalha' : /calma|relax/.test(t) ? 'calma' : /terror|medo/.test(t) ? 'terror' : /corrida/.test(t) ? 'corrida' : 'aventura' };
  }
  if (!isGameCreationPrompt(text) && /\b(efeito|efeitos|explosao|particulas|fogo|chuva|neve a cair|confete|fumaca|fumo)\b/.test(t)) {
    return { kind: 'effects', instruction: text, theme: /explos/.test(t) ? 'explosão' : /chuva/.test(t) ? 'chuva' : /confete/.test(t) ? 'confete' : /fogo|chama/.test(t) ? 'fogo' : 'partículas' };
  }
  if (isGameCreationPrompt(text) || /\bjogo\b/.test(t) || /\b(mundo|mapa|nivel|fase)\b/.test(t) && /\b(com|de|tipo)\b/.test(t)) { // v290 sem palavra jogo também
    // v288 Minecraft×futebol: primeira menção positiva manda; negado fora.
    const mcAt = tPos.search(/minecraft|voxel|sandbox|blocos|construir mundo/);
    const footAt = tPos.search(/futebol|penaltis?|baliza|golo|guarda-redes|11 contra 11|11v11/);
    const pure = pureGenreAsk(text); // v311 puro manda sobre híbrido anterior/menções
    const genre = pure ? pure : mcAt >= 0 ? 'sandbox' // v291 híbrido se futebol também positivo
      : /endless|infinito|subway|surfer|metro|comboio|trem|runner|corre sem fim/.test(tPos) ? 'endless' // v250 antes de corrida; v266 termos negados fora
      : /pesca|peixe|fishing|cana de pesca|anzol/.test(tPos) ? 'fishing' // v285 pesca nunca adventure/forest
      : /futebol|penaltis?|baliza|golo|guarda-redes|bola|desporto|esporte/.test(tPos) ? 'sports' : /tiros?|disparos?|atirador|shooter|fps|armas?|guerra/.test(tPos) ? 'fps'
      : /cidade|mundo aberto|transito|peoes|semaforos?/.test(tPos) && !/corrida|kart|racing|pista/.test(tPos) ? 'city' // v297 cidade viva antes de carro=racing
      : /corrida|carro|kart|racing|velocidade/.test(tPos) ? 'racing' : /luta|boxe|murro/.test(tPos) ? 'fighting'
      : /tower defense|defesa da torre|defender a base/.test(tPos) ? 'tower' : /terror|horror|assombrad|lanterna/.test(tPos) ? 'horror' : /sobrevivencia/.test(tPos) ? 'survival' // v316
      : /puzzle|quebra|labirinto/.test(tPos) ? 'puzzle'
      : /plataforma|platformer/.test(tPos) ? 'platform' : 'adventure';
    const timeOfDay = /\b(noite|noturno|noturna|meia noite|madrugada)\b/.test(tPos) ? 'night' as const
      : /por do sol|entardecer|sunset/.test(tPos) ? 'sunset' as const : 'day' as const; // v251+v266
    const defaultEnv: WorldEnvironment = genre === 'fps' ? 'arena' : genre === 'endless' || genre === 'racing' || genre === 'fighting' || genre === 'city' ? 'city' // v297 // v293 FPS nasce em arena fechada, não cidade/terreno genérico
      : genre === 'fishing' ? 'island' : genre === 'sports' || genre === 'platform' || genre === 'puzzle' || genre === 'sandbox' ? 'plains' : 'forest'; // v285+v288
    const survivalWaves = (genre === 'fps' || genre === 'survival') && /sobrevivencia|ondas|vagas|zumbis|zombies/.test(tPos); // v295
    return { kind: 'game', instruction: text, genre, environment: genre === 'fps' || genre === 'survival' || genre === 'fighting' || genre === 'horror' ? 'arena' : genre === 'sports' || genre === 'platform' || genre === 'puzzle' || genre === 'tower' ? 'plains' : env?.[1] || defaultEnv, color: color?.[1], // v295 ambiente real da cena, não herdado do prompt anterior
      theme: genre === 'fishing' ? 'lago/cais' : genre === 'sandbox' && footAt >= 0 && hasPositiveShooterAsk(text) ? 'mundo voxel com campo de futebol e arena shooter' : genre === 'sandbox' && footAt >= 0 ? 'mundo voxel com campo de futebol' : genre === 'sandbox' ? 'planície voxel' : genre === 'sports' ? 'campo de relva' : survivalWaves ? 'arena fechada de sobrevivência (ondas)' : genre === 'fps' || genre === 'survival' ? 'arena fechada' : genre === 'fighting' ? 'ringue' : genre === 'horror' ? 'casa escura com lanterna' : genre === 'tower' ? 'mapa de torres e caminho dos monstros' : genre === 'puzzle' ? 'labirinto' : genre === 'platform' ? 'plataformas' : genre === 'racing' ? 'pista fechada' : genre === 'city' ? 'cidade viva com trânsito, semáforos e peões' : env?.[2] || (genre === 'endless' ? 'cidade/metro' : defaultEnv === 'plains' ? 'planície' : defaultEnv === 'city' ? 'cidade' : defaultEnv === 'island' ? 'ilha/lago' : defaultEnv === 'arena' ? 'arena fechada' : 'floresta'), timeOfDay }; // v295 tema = cena real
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
  steps.push(`${parsed.objects.length && !parsed.errors.length ? '✓' : '✗'} Código-semente compila — ${parsed.objects.length} objeto(s)-semente (a cena final do plano pode ter mais objetos; a contagem final vem a seguir)${parsed.errors.length ? `; erros: ${parsed.errors.join(' ')}` : ''}`); // v290 contagens separadas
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
    // v251: o prompt manda — género, ambiente, noite e controlos aplicados
    // de verdade; criar um jogo substitui a cena anterior (backup/aviso),
    // em vez de deixar mapa/controlos de Plataformas por cima do pedido.
    const genre = cmd.genre || 'adventure';
    const env = genre === 'fishing' ? 'island' : genre === 'fps' || genre === 'survival' || genre === 'fighting' || genre === 'horror' ? 'arena' : genre === 'sports' || genre === 'platform' || genre === 'puzzle' || genre === 'tower' ? 'plains' : cmd.environment || (genre === 'endless' || genre === 'racing' ? 'city' : genre === 'sandbox' ? 'plains' : 'forest'); // v295 arena/campo reais, sem floresta/ilha herdadas
    const endless = genre === 'endless';
    const racing = genre === 'racing';
    const timeOfDay = cmd.timeOfDay || 'day';
    const mcFoot = !pureGenreAsk(cmd.instruction) && genre === 'sandbox' && /futebol|baliza|golo/.test(stripNegatedTerms(cmd.instruction)); const triple = mcFoot && hasPositiveShooterAsk(cmd.instruction); const profile = triple ? 'sandbox-sports-shooter' : mcFoot ? 'sandbox-sports' : genre === 'sandbox' ? 'simulation' : genre; // v292 triplo
    const hybrid = !pureGenreAsk(cmd.instruction) && endless && hasPositiveShooterAsk(cmd.instruction); // v261+v266 negacoes; v311 puro
    const objective = hybrid ? 'Corre entre comboios, apanha moedas e dispara nos inimigos das faixas' : endless ? 'Corre sem fim: muda de faixa, salta barreiras, agacha e apanha moedas entre comboios'
      : racing ? `Corrida em ${env === 'city' ? 'cidade' : env === 'plains' ? 'campo' : env === 'forest' ? 'floresta' : 'pista'}${timeOfDay === 'night' ? ' à noite' : ''}: acelera, faz as curvas e chega primeiro`
      : genre === 'fishing' ? 'Lança a cana (X), espera a bóia mexer e recolhe (Y) quando o peixe morde' : triple ? 'Constrói com blocos, joga futebol (Y passa, X chuta) e dispara na arena (F/RT)' : mcFoot ? 'Constrói com blocos e joga futebol no campo voxel: passa (Y), chuta (X)' : genre === 'sandbox' ? 'Explora, recolhe blocos e constrói a tua base' : genre === 'sports' ? 'Passa (Y), chuta (X) e marca golos'
      : (genre === 'fps' || genre === 'survival') && /sobrevivencia|ondas|vagas|zumbis|zombies/.test(stripNegatedTerms(cmd.instruction)) ? 'Sobrevive às ondas: derrota todos os inimigos da onda para avançar; reabastece entre ondas' : genre === 'fps' ? 'Mira, dispara e sobrevive na arena fechada' // v295
      : genre === 'horror' ? 'Recolhe as 3 chaves com a lanterna e escapa do monstro' : genre === 'tower' ? 'Coloca torres e impede os monstros de chegar à base' // v316
      : genre === 'fighting' ? 'Vence as rondas de luta'
      : genre === 'survival' ? 'Explora, recolhe e sobrevive'
      : genre === 'puzzle' ? 'Resolve o labirinto e chega à meta'
      : 'Apanha as estrelas e explora o mundo';
    code = [`personagem Jogador pos=0,0,0 cor=${cmd.color || '#38bdf8'} anim=idle role=player`,
      ...(racing
        ? ['cubo CarroCorrida size=1.5,0.55,2.6 pos=2.8,0.35,1.5 cor=vermelho material=metal',
           'cone Cone1 size=0.45,0.8,0.45 pos=-2.5,0.4,-4 cor=laranja',
           'cone Cone2 size=0.45,0.8,0.45 pos=2.5,0.4,-8 cor=laranja',
           'cubo Meta size=5,0.25,0.6 pos=0,0.15,-14 cor=branco material=stone']
        : endless
          ? ['esfera MoedaGuia size=0.5 pos=0,1.1,-4 cor=amarelo brilho=1.2 anim=spin',
             'cubo Barreira size=1.8,0.8,0.4 pos=-2.2,0.4,-7 cor=vermelho material=stone']
          : genre === 'sandbox'
            ? ['cubo BlocoRelva size=1,1,1 pos=-2.5,0.5,-4 cor=verde', 'cubo BlocoTerra size=1,1,1 pos=-1.5,0.5,-4 cor=castanho',
               'cubo BlocoPedra size=1,1,1 pos=2.5,0.5,-4 cor=cinzento material=stone', 'cubo MesaCrafting size=0.9,0.7,0.9 pos=1.8,0.35,-1.8 cor=castanho material=wood', ...(mcFoot ? ['esfera BolaFutebol size=0.62 pos=11,0.35,-6 cor=branco anim=bounce','cubo BalizaVoxel size=5,2.2,0.15 pos=11,1.1,-16 cor=branco'] : []), ...(triple ? ['cubo CoberturaArena size=2.6,1.4,0.7 pos=-13.5,0.35,-4 cor=cinzento material=stone','cubo CaixaMunicoes size=0.6,0.5,0.6 pos=-11,0.25,-2 cor=verde material=metal'] : [])]
            : genre === 'sports'
              ? ['esfera Bola size=0.62 pos=0,0.35,-6 cor=branco anim=bounce', 'cubo Baliza size=5.2,2.2,0.15 pos=0,1.1,-18 cor=branco']
              : ['esfera Estrela size=0.5 pos=3,1.2,0 cor=amarelo brilho=1.2 anim=bounce',
                 'esfera Estrela2 size=0.5 pos=-3,1.2,-2 cor=amarelo brilho=1.2 anim=bounce',
                 'cubo Plataforma size=2.4,0.35,2.4 pos=4.5,0.6,-3 cor=cinzento material=stone'])].join('\n');
    const parsed = runModelingCode(code);
    const replaceScene = isExplicitNewGame(cmd.instruction) || isGameCreationPrompt(cmd.instruction);
    const kept = next.objects.filter((o) => o.kind === 'plane'
      || (!replaceScene && (['house','stairs','hole','animal','vehicle','traffic-light','glb','sprite'].includes(o.kind) || o.role === 'npc' || o.role === 'enemy')));
    const prevLogic = sanitizeGameLogic(next.game?.logic);
    next = { ...next, objects: [...kept, ...parsed.objects],
      world: normalizeWorld3D({ ...next.world, enabled: true, environment: env, biomes: [], timeOfDay,
        mode: endless ? 'endless' : 'finite', size: endless || racing ? 64 : 48,
        loopLength: endless ? 48 : next.world?.loopLength, lanes: endless ? 3 : next.world?.lanes,
        autoRunSpeed: endless ? 6.5 : next.world?.autoRunSpeed, obstacleDensity: endless ? 0.62 : next.world?.obstacleDensity,
        volcano: env === 'island' || env === 'mountains', weather: timeOfDay === 'night' ? 'clear' : next.world?.weather,
        seed: Math.floor(Math.random() * 90000) + 1000,
        mapName: endless ? 'Metro infinito' : racing ? (timeOfDay === 'night' ? 'Cidade à noite' : 'Pista urbana') : '',
        mapDescription: cmd.instruction.slice(0, 180) }),
      game: sanitizeGame3DConfig({ ...next.game, enabled: true, controlProfile: profile,
        cameraFollow: true, cameraFollowMode: 'behind', objective,
        moveSpeed: racing ? 5.2 : endless ? 4.2 : next.game?.moveSpeed,
        logic: sanitizeGameLogic({ ...prevLogic,
          coinsEnabled: endless || /moeda/.test(normText(cmd.instruction)),
          coinValue: 10, coinTarget: endless ? 30 : prevLogic.coinTarget,
          menuEnabled: true, menuTitle: hybrid ? 'Metro Infinito: Tiros' : endless ? 'Metro Infinito' : racing ? (timeOfDay === 'night' ? 'Corrida Noturna' : 'Corrida') : prevLogic.menuTitle,
          menuStyle: racing ? 'racing' : prevLogic.menuStyle,
          minimapEnabled: endless ? false : prevLogic.minimapEnabled,
          gpsEnabled: endless ? false : prevLogic.gpsEnabled,
          hud: { ...prevLogic.hud, scoreEnabled: true, coinsEnabled: endless || /moeda/.test(normText(cmd.instruction)),
            healthEnabled: genre !== 'racing' && genre !== 'puzzle', ammoEnabled: genre === 'fps' || genre === 'survival' || hybrid } }) }) };
    const player = next.objects.find((o) => o.role === 'player');
    if (player) { player.animation = endless || racing ? 'run' : 'idle'; const pen = /penalti/.test(normText(cmd.instruction)); player.x = mcFoot ? 9.6 : genre === 'sports' && !pen ? -0.9 : 0; player.z = pen ? -13.1 : mcFoot ? -3.4 : genre === 'sports' ? -4.7 : 0; } // v290 junto da bola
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
  const genreLabel: Record<string,string> = { sandbox:'Sandbox voxel (estilo Minecraft)', sports:'Futebol', fps:'Shooter FPS', racing:'Corrida/kart', platform:'Plataformas 3D', puzzle:'Puzzle/labirinto', fighting:'Luta', survival:'Sobrevivência', adventure:'Aventura', fishing:'Pesca', endless:'Corrida infinita no metro', city:'Cidade / mundo aberto', horror:'Terror', tower:'Tower Defense' }; // v316
  const controlLabel: Record<string,string> = { sandbox:'colocar/remover blocos', sports:'chutar/passar/defender', fps:'mirar/disparar/recarregar', racing:'acelerar/travar/virar/turbo', platform:'mover/saltar', puzzle:'mover/interagir', fighting:'lutar/defender', survival:'explorar/sobreviver', adventure:'mover/interagir/saltar', fishing:'lançar/recolher cana', endless:'faixas/saltar/agachar', city:'mover/entrar-sair do carro/conduzir', horror:'lanterna/recolher/fugir', tower:'colocar/melhorar/vender torre' }; // v316
  const what = cmd.kind === 'character' ? `personagem **${cmd.name}** articulada (anda frente/trás/lados, braços e pés mexem, agacha/corre/salta)`
    : cmd.kind === 'game' ? (cmd.genre === 'endless' && hasPositiveShooterAsk(cmd.instruction) ? 'jogo **híbrido Subway + tiros**: loop/3 faixas/comboios/moedas E pistola/munições/inimigos nas faixas' : cmd.genre === 'endless' ? 'jogo **corrida infinita tipo metro** em cidade: loop, 3 faixas, comboios/barreiras, moedas e controlos de faixas/saltar/agachar' : cmd.genre === 'fishing' ? 'jogo **pesca** no lago/cais com cana, bóia e contador de peixes' : `jogo **${genreLabel[cmd.genre || 'adventure'] || 'Aventura'}** em ${cmd.theme || 'cenário do género'}${cmd.timeOfDay === 'night' ? ' à noite 🌙' : ''} com controlos **${controlLabel[cmd.genre || 'adventure'] || 'do género'}**`) // v290 etiquetas PT, sem género cru nem «não Plataformas»
    : cmd.kind === 'effects' ? `efeito **${cmd.theme}** (foco luminoso + onda; explosão/queda/partículas disparam no preview ao bater/cair/atacar)` : 'criação';
  return { project: next, code, ok: true, message: [
    `✨ **Criado pelo chat e validado em sandbox**: ${what}.`,
    ...validation.steps,
    'Código gerado (reutilizável no painel Modelação por código):\n```\n' + code + '\n```',
    ...(saveWarning ? [saveWarning] : []),
    ...(cmd.kind === 'game' ? [(isExplicitNewGame(cmd.instruction) || isGameCreationPrompt(cmd.instruction))
      ? '🗂️ Jogo novo aplicado diretamente na aba Jogo 3D (sem copiar código): a cena anterior foi substituída, com backup acima se não estava guardada. Prompts seguintes editam este jogo.'
      : '🗂️ Mesmo projeto: continuei o teu jogo sem apagar casas/NPC/inimigos/animais/veículos/missões — prompts seguintes editam este jogo.'] : []),
    ...(cmd.kind === 'game' && cmd.genre === 'racing' ? [`🏎️ **Corrida aplicada:** ✓ ambiente ${cmd.theme || 'pista'}${cmd.timeOfDay === 'night' ? ' · 🌙 noite (céu escuro)' : ''} · ✓ controlos Corrida (direção/acelerar/turbo) · ✓ mundo finito (endless desligado) · ✓ carro/cones/meta na cena. Toca **Pré-visualizar**.`] : []),
    ...(cmd.kind === 'game' && cmd.genre === 'endless' ? ['🚇 **Passos Subway:** ✓ corrida infinita no metro · ✓ cidade/metro · ✓ loop reciclado · ✓ 3 faixas (◀ ▶/A-D/setas/gamepad) · ✓ comboios + barreiras + barras baixas · ✓ moedas/pontos/distância · ✓ A/Espaço salta, C/▼ agacha. Toca **Pré-visualizar** e corre.'] : []),
    'Já está no Estúdio 3D. Diz “pré-visualizar jogo”, “câmara atrás do jogador” ou pede ajustes em linguagem natural — eu corrijo e valido outra vez antes de aplicar.',
  ].join('\n') };
}
export const CREATOR_HELP = [
  '✨ **Chat cria tudo** — linguagem natural → plano → sandbox valida → aplica direto no Jogo 3D:',
  '• “cria uma personagem robô azul com chapéu chamada Bolt” · “cria um ninja com espada”',
  '• “cria um jogo de futebol na praia” · “cria um jogo tipo Subway Surfers” (endless: comboios/faixas/moedas) · “cria um mundo infinito”',
  '• “cria música de batalha para o jogo” (procura CC0/CC BY e liga à cena) · “cria efeitos de explosão”',
  '• Anexa uma imagem e descreve: uso a descrição/cor para gerar a personagem por código (articulada, com vida).',
  'Honesto: personagem por código é articulada do estúdio, não GLB fotorrealista; para isso importa GLB rigado (Assets).',
].join('\n');
export { makeObject3D };

/** v267 MULTI-PARTE: «túnel fechado Subway + pesca + imagem» (ou correção
 * repetida dos dois) NÃO é um shooter genérico nem um só género a roubar o
 * outro: são partes distintas, cada uma com blueprint/controlos/sistemas
 * próprios, guardadas na Biblioteca, imagem a seguir, UMA confirmação. */
export interface MultiPartGamePart { label: string; prompt: string; genre: string; environment: WorldEnvironment; sceneKind: string }
export function parseMultiPartGameRequest(raw: string): { parts: MultiPartGamePart[]; wantsImage: boolean } | null {
  const text = String(raw || '').trim(); const t = stripNegatedTerms(text);
  if (!/\b(cria|criar|faz|fazer|gera|gerar|quero|corrige|corrigir|ajusta|refaz|reconstr|testa|valida)\w*\b/.test(t)) return null;
  // v321 multi-parte SÓ explícita («e um jogo de…», «dois jogos»): mera
  // menção de dois géneros numa correção («corrige a cidade, sem pesca»)
  // dividia/trocava o projeto aberto (Cidade→Metro+Corrida/Pesca).
  const explicitMulti = /\b(e|mais|tambem)\s+(um\s+|o\s+|outro\s+)?jogo\s+de\b/.test(t)
    || /\b(dois|2|tres|3)\s+jogos\b/.test(t) || /\bjogos\s+separados\b/.test(t);
  if (!explicitMulti) return null;
  const parts: MultiPartGamePart[] = [];
  const add = (label: string, prompt: string, genre: string, environment: WorldEnvironment, sceneKind: string) => {
    if (!parts.some((x) => x.sceneKind === sceneKind)) parts.push({ label, prompt, genre, environment, sceneKind });
  };
  // v292: Minecraft+futebol+shooter é UM jogo triplo, nunca multi-parte
  // (antes partia em arena FPS + sandbox/futebol separados).
  const mcTriple = /\b(minecraft|voxel|sandbox|blocos)\b/.test(t) && /\b(futebol|penalti|baliza|golo)\b/.test(t) && hasPositiveShooterAsk(text);
  const twoGamesEarly = /\b(e|mais|tambem)\s+(um\s+)?jogo\s+de\s+(futebol|minecraft|penalti|shooter|tiros)\b/.test(t);
  if (mcTriple && !twoGamesEarly) return null;
  const metro = /\b(subway|endless|metro|comboios?|tunel fechado|mapa fechado|3 faixas|tres faixas)\b/.test(t);
  const fishing = /\b(pesca|peixes?|anzol|cais)\b/.test(t);
  const shooter = hasPositiveShooterAsk(text);
  if (metro) add(shooter && !fishing ? 'Metro Infinito: Tiros' : 'Metro Infinito (túnel fechado)',
    shooter && !fishing ? 'cria um jogo tipo Subway Surfers com tiros, pistola e inimigos nas faixas' : 'cria um jogo tipo Subway Surfers mapa fechado túnel 3 faixas comboios moedas sem tiros',
    'endless', 'city', shooter && !fishing ? 'endless-metro-shooter' : 'endless-metro');
  if (fishing) add('Pesca na margem', 'cria um jogo de pesca com oxigénio', 'adventure', 'island', 'fishing');
  if (shooter && !metro) add('Arena FPS', 'cria um jogo shooter primeira pessoa arena cidade mira disparar inimigos', 'fps', 'city', 'fps');
  if (/\b(corrida|carro|kart|racing)\b/.test(t)) add('Corrida', 'cria um jogo de corrida na cidade', 'racing', 'city', 'racing');
  // v288: Minecraft+futebol no mesmo pedido é UM jogo (primeira menção
  // manda: estilo/campo), só vira duas partes com «e um jogo de …».
  const mcAt = t.search(/\b(minecraft|voxel|sandbox|blocos)\b/), footAt = t.search(/\b(futebol|penalti)\b/);
  const twoGames = /\b(e|mais|tambem)\s+(um\s+)?jogo\s+de\s+(futebol|minecraft|penalti)\b/.test(t);
  if (mcAt >= 0 && (twoGames || footAt < 0 || mcAt < footAt)) add('Sandbox voxel', 'cria um jogo estilo Minecraft sem futebol', 'sandbox', 'plains', 'simulation');
  if (footAt >= 0 && (twoGames || mcAt < 0 || footAt < mcAt)) add('Desporto / Bola', 'cria um jogo de futebol', 'sports', 'plains', 'sports');
  else if (/\b(desporto|bola)\b/.test(t) && mcAt < 0) add('Desporto / Bola', 'cria um jogo de futebol', 'sports', 'plains', 'sports');
  if (/\b(tower defense|defesa da torre|defender base)\b/.test(t)) add('Tower defense', 'cria um jogo tower defense defender base ondas', 'tower', 'plains', 'tower');
  if (parts.length < 2) return null;
  return { parts, wantsImage: /\b(imagem|foto|capa|poster|cartaz)\b/.test(t) };
}
/** v321: correção do jogo aberto — nunca troca de projeto/género. Só
 *  criação explícita («cria outro jogo», «jogo novo», «do zero») ou
 *  multi-parte explícita («e um jogo de…») sai do projeto aberto. */
export function isOpenGameCorrection(raw: string): boolean {
  const t = normText(String(raw || ''));
  if (!t || /^\/?feedback\b/.test(t)) return false;
  if (/\b(novo jogo|jogo novo|outro jogo|do zero|substitui o jogo|troca de jogo|apaga este jogo e cria)\b/.test(t)) return false;
  if (/\b(e|mais|tambem)\s+(um\s+|o\s+|outro\s+)?jogo\s+de\b/.test(t)) return false;
  if (/^(cria|faz|gera|quero um jogo|novo)\b/.test(t) && !/\b(corrige|ajusta|neste jogo|aqui)\b/.test(t)) return false;
  return /^(corrige|corrigir|ajusta|ajustar|conserta|arranja|melhora|refaz)\b/.test(t)
    || /\b(neste jogo|no jogo aberto|nesta cena|aqui no jogo|o jogo atual|nesse jogo)\b/.test(t)
    // v351 queixa sobre o jogo aberto também é correção — nunca criação
    // de outro projeto («o menu está mal», «não gostei da bola a flutuar»)
    || /\b(esta mal|esta errado|esta feio|nao gostei|nao esta bem|nao funciona|nao se ve|esta a flutuar|flutuante|partid[ao]s?|duplicad[ao]s?|vazad[ao]s?)\b/.test(t)
    || /\b(menu|hud|bola|linhas do campo|ringue|moedas?|comboios?|barreiras?|camara|personagem|botoes?)\b[^.]{0,40}\b(tira|remove|muda|troca|poe|mete|corrige|ajusta|sem|nao)\b/.test(t)
    || /\b(tira|remove|muda|troca|poe|mete|desliga|liga)\b[^.]{0,40}\b(menu|hud|coracoes|taca|bola|linhas|ringue|moedas?|comboios?|barreiras?)\b/.test(t);
}
export function validateMultiPartRouting(): boolean {
  const m = parseMultiPartGameRequest('Cria um jogo Subway no túnel fechado e um jogo de pesca e gera uma imagem de capa');
  // v321 correção/menção de dois géneros nunca divide nem troca de projeto
  if (parseMultiPartGameRequest('corrige a cidade, sem pesca nem metro') !== null) return false;
  if (parseMultiPartGameRequest('cria uma cidade com carros e peões junto ao lago de pesca') !== null) return false;
  if (!isOpenGameCorrection('corrige: quero futebol com balizas neste jogo')) return false;
  if (isOpenGameCorrection('cria outro jogo de futebol')) return false;
  if (isOpenGameCorrection('cria um FPS e um jogo de pesca')) return false;
  if (!isOpenGameCorrection('o menu está mal, tira os corações e a taça')) return false; // v351
  if (!isOpenGameCorrection('não gostei, a bola está a flutuar')) return false;
  if (isOpenGameCorrection('cria um jogo de futebol')) return false;
  const hybrid = parseMultiPartGameRequest('cria um jogo Subway com tiros e uma imagem');
  const single = parseMultiPartGameRequest('cria um jogo de pesca e uma imagem');
  return !!m && m.parts.length === 2 && m.parts[0].sceneKind === 'endless-metro'
    && m.parts[1].sceneKind === 'fishing' && m.wantsImage
    && hybrid === null && single === null
    && parseMultiPartGameRequest('cria um jogo Minecraft com campo de futebol') === null
    && parseMultiPartGameRequest('cria um jogo de futebol estilo Minecraft') === null
    && parseMultiPartGameRequest('cria um jogo estilo Minecraft sem futebol') === null
    && parseMultiPartGameRequest('cria Minecraft + futebol + shooter com blocos campo bola pistola') === null
    && parseMultiPartGameRequest('cria Minecraft + futebol sem tiros') === null; // v292 triplo/duplo um só jogo
}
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

export const GAME_ROUTE_KNOWLEDGE = 'ROTA CRIACAO JOGO v251 (rota-criacao-jogo-genero-ambiente-controlos-v251): pedido explicito de criar jogo tem precedencia sobre logica/moedas/mapa/audio/ideias genericas; genero do prompt define perfil de controlos (endless/racing/sports/fps/... nunca Plataformas por omissao), ambiente e noite/por-do-sol aplicados ao mundo e ao ceu, cena anterior substituida com backup e jogo aplicado direto na aba sem copiar codigo. «cria menu/musica/mapa do jogo» continua a ser esse comando, nao um jogo novo.';
export function validateGameRoutePrecedence(): boolean {
  const subway = parseCreatorCommand('Cria um jogo endless tipo Subway Surfers, com um personagem a correr por três faixas, a desviar-se de comboios e obstáculos, a saltar, deslizar e apanhar moedas.');
  const racing = parseCreatorCommand('cria um jogo de corrida na cidade à noite com moedas e menu');
  if (!subway || subway.genre !== 'endless' || subway.environment !== 'city') return false;
  if (!racing || racing.genre !== 'racing' || racing.environment !== 'city' || racing.timeOfDay !== 'night') return false;
  if (!isGameCreationPrompt('cria um jogo de corrida na cidade à noite') || isGameCreationPrompt('cria um menu para o jogo de corrida')
    || isGameCreationPrompt('mete música de corrida no jogo') || isGameCreationPrompt('cria um mapa da cidade para o jogo')) return false;
  if (!isGameCreationPrompt('cria um mapa fechado tipo Subway Surfers com túneis e comboios')
    || !isGameCreationPrompt('faz um mapa fechado para o jogo Subway com 3 faixas')
    || isGameCreationPrompt('cria um mapa de aldeia na floresta com casas')
    || parseCreatorCommand('cria um jogo de tiros sem metro nem comboios')?.genre !== 'fps'
    || hasPositiveShooterAsk('cria jogo Subway sem pistola') || hasPositiveShooterAsk('não quero tiros, só correr')
    || !hasPositiveShooterAsk('Subway com tiros e pistola')) return false; // v266
  if (!isGameCreationPrompt('cria futebol 11 contra 11 duas equipas completas')
    || parseCreatorCommand('cria futebol 11 contra 11 duas equipas completas')?.genre !== 'sports'
    || parseCreatorCommand('cria shooter FPS primeira pessoa arena fechada')?.genre !== 'fps'
    || parseCreatorCommand('cria Minecraft com monstros e castelo')?.genre !== 'sandbox'
    || parseCreatorCommand('cria plataformas fácil com estrelas')?.genre !== 'platform') return false; // v290 sem palavra jogo
  if (parseCreatorCommand('cria um jogo estilo Minecraft sem futebol nem monstros')?.genre !== 'sandbox'
    || parseCreatorCommand('cria um jogo de futebol sem Minecraft')?.genre !== 'sports'
    || parseCreatorCommand('cria um jogo de penáltis com guarda-redes')?.genre !== 'sports'
    || parseCreatorCommand('cria um jogo de futebol estilo Minecraft')?.genre !== 'sandbox' // v291 híbrido Minecraft+futebol (antes sports)
    || parseCreatorCommand('cria um jogo Minecraft com campo de futebol')?.genre !== 'sandbox') return false; // v288
  const old = sanitizeStudio3DProject({ name: 'antigo', durationFrames: 96, fps: 24, shading: 'solid', updatedAt: 0,
    objects: [{ ...makeObject3D('character', 'Guarda antigo'), role: 'enemy' }],
    world: normalizeWorld3D({ environment: 'plains', mode: 'finite' }),
    game: sanitizeGame3DConfig({ controlProfile: 'platform' }) } as Studio3DProject);
  const a = applyCreatorCommand(old, subway);
  const wa = normalizeWorld3D(a.project.world);
  if (!a.ok || wa.mode !== 'endless' || wa.environment !== 'city' || a.project.game?.controlProfile !== 'endless'
    || a.project.objects.some((o) => o.name === 'Guarda antigo')) return false;
  const b = applyCreatorCommand(a.project, racing);
  const wb = normalizeWorld3D(b.project.world);
  const plat = applyCreatorCommand(old, parseCreatorCommand('cria plataformas fácil com estrelas')!);
  return b.ok && wb.mode === 'finite' && wb.environment === 'city' && wb.timeOfDay === 'night'
    && b.project.game?.controlProfile === 'racing' && b.project.objects.some((o) => o.name === 'CarroCorrida')
    && /Corrida aplicada/.test(b.message)
    && plat.ok && plat.message.includes('Plataformas 3D') && !plat.message.includes('não Plataformas')
    && !/jogo \*\*(sandbox|sports|platform)\*\*|em plains|controlos \*\*(sandbox|sports|platform)\*\*/.test(plat.message); // v290 etiquetas PT
}
