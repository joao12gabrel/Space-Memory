// v287 híbrido visual+código (pedido do Joao 2026-12-15): a ferramenta
// olha para a cena como ela aparece (visual) E para os dados que a geram
// (código/config), deteta o que não bate certo com o género/lógica,
// mostra o problema + o código da correção e aplica num clique — sem a
// pessoa copiar código nenhum. Cada sugestão é real: nasce do estado
// atual do projeto e, depois de aplicada, desaparece do diagnóstico.
import {
  DEFAULT_GAME3D, ensureAnimatedPlayer, sanitizeGameLogic, sanitizeStudio3DProject,
  type Object3D, type Studio3DProject,
} from './studio3d';
import { normalizeWorld3D } from './terrain3d';
import { applyBlueprintToProject, buildGameBlueprint, fpsArenaObjects, type GameBlueprint } from './gameBlueprintEcs'; // v293 cena × blueprint
import { cleanHudForGenre, foreignHudElements } from './gameHud'; // v302 HUD essencial
import { applyGenreMaterials, cleanPlaceholders, materialForObjectName, placeholderObjects } from './mapLife'; // v301 placeholder/materiais
import { orientationIssues } from './genreAccessories'; // v300 orientação do personagem
import { genreWantsEnemyPlates, isCombatActor } from './enemyPlates'; // v312 placas inimigos
import { endLifeFor } from './deathWinLife'; // v313 morte/queda por genero
import { VOXEL_CAMERA, VOXEL_PLAYER_RY, voxelCameraBehind } from './voxelLife';
import { ENDLESS_OPENING, genreCameraFix, genreGlbFile, genreGlbSource, glbHasVisibleWeapon, humanActorScale, signBlocksView, signSideSpot } from './visualFixes'; // v327 vista/escala/placas/câmara; v352 GLB sem armas
import { cleanPlayerAccessory, cleanWorldIssues, cleanWorldPatch, foreignSceneObjects } from './cleanGenreScene'; // v352 cena limpa por género

export const hybridFixVersion = 'arena-fps-mapa-genero-hibrido-v293 snapshot-rollback-hibrido-v294'; // v293 cena×blueprint; v294 snapshot antes de cada edição

export type HybridFixSeverity = 'erro' | 'aviso' | 'melhoria';
export interface HybridFixSuggestion {
  id: string;
  severity: HybridFixSeverity;
  title: string;
  /** O que se vê na cena/preview (lado visual). */
  visual: string;
  /** O que está mal nos dados/lógica (lado código). */
  problem: string;
  /** Código/patch exato que o clique vai aplicar. */
  code: string;
  actionLabel: string;
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const genreOf = (p: Studio3DProject) => {
  const bp = sanitizeGameLogic(p.game?.logic).blueprint;
  return { genre: norm(bp?.genre || ''), sceneKind: norm(bp?.sceneKind || ''), variant: norm(bp?.variant || ''), title: bp?.title || p.name };
};
const isShooter = (g: string, sk: string, variant = '') => g === 'fps' || g === 'survival' || sk === 'endless-metro-shooter' || variant === 'sandbox-football-shooter'; // v292
const isEndless = (sk: string) => sk.startsWith('endless-metro');

/**
 * v314 heranças entre géneros (teste browser 2026-12-16): título/menu do
 * jogo anterior sobre o novo (Shooter FPS sobre pesca, Arena FPS na
 * luta), vida/corações a regressar no futebol, árvores visíveis com o
 * painel a dizer árvores 0. Devolve divergências nomeadas — alimentam o
 * diagnóstico e baixam a confiança verificada.
 */
export function genreInheritanceIssues(projectIn: Studio3DProject): string[] {
  const p = sanitizeStudio3DProject(projectIn);
  const logic = sanitizeGameLogic(p.game?.logic);
  const { genre, sceneKind, variant } = genreOf(p);
  if (!genre) return [];
  const issues: string[] = [];
  const bpTitle = logic.blueprint?.title || '';
  const shooterTitle = /shooter|arena fps|fps|sobrevivencia.*ondas/i;
  const notShooter = !isShooter(genre, sceneKind, variant);
  if (notShooter && shooterTitle.test(p.name) && !shooterTitle.test(bpTitle))
    issues.push(`título «${p.name}» de shooter herdado num jogo ${genre}`);
  if (notShooter && logic.menuTitle && shooterTitle.test(logic.menuTitle) && !shooterTitle.test(bpTitle))
    issues.push(`menu «${logic.menuTitle}» de shooter herdado num jogo ${genre}`);
  if (bpTitle && p.name && norm(p.name) !== norm(bpTitle))
    issues.push(`nome do projeto «${p.name}» dessincronizado do plano «${bpTitle}»`); // v321 qualquer género
  if (bpTitle && logic.menuTitle && norm(logic.menuTitle) !== norm(bpTitle))
    issues.push(`menu/pré-visualização «${logic.menuTitle}» dessincronizado do plano «${bpTitle}»`); // v321
  if (['sports', 'fishing', 'puzzle', 'racing'].includes(genre) && logic.hud.healthEnabled)
    issues.push(`vida/corações no HUD de ${genre} (não pertence; pedido explícito manda)`);
  const world = normalizeWorld3D(p.world);
  const treeObjs = p.objects.filter((o) => o.visible && /arvore|pinheiro|palmeira/.test(norm(o.name))).length;
  if (treeObjs > 0 && world.treeDensity === 0)
    issues.push(`${treeObjs} árvore(s) visível(is) com densidade de árvores a 0 no painel`);
  if ((genre === 'fps' || genre === 'survival') && treeObjs > 0)
    issues.push(`árvores dentro da arena fechada (${treeObjs})`);
  if (genre === 'sports' && treeObjs > 0 && variant !== 'sandbox-football')
    issues.push(`árvores dentro do campo de futebol (${treeObjs})`);
  return issues;
}

/** Diagnóstico híbrido: visual (cena) × código (config/lógica do género). */
export function diagnoseHybridFixes(projectIn: Studio3DProject): HybridFixSuggestion[] {
  const p = sanitizeStudio3DProject(projectIn);
  const logic = sanitizeGameLogic(p.game?.logic);
  const { genre, sceneKind, variant } = genreOf(p);
  const out: HybridFixSuggestion[] = [];
  const player = p.objects.find((o) => o.role === 'player');
  const push = (s: HybridFixSuggestion) => { if (!out.some((x) => x.id === s.id)) out.push(s); };

  // 0) v293 CENA × BLUEPRINT: o mapa do género tem de existir mesmo na
  // cena visível. Era aqui que o FPS falhava: o texto prometia «arena
  // fechada com paredes, cobertura e spawns» mas a cena era o terreno
  // genérico inicial (planície/cidade com árvores/água), igual aos
  // outros géneros — e nenhuma regra antiga comparava cena com plano.
  {
    const names = p.objects.filter((o) => o.visible).map((o) => norm(o.name));
    const has = (re: RegExp) => names.some((n) => re.test(n));
    const count = (re: RegExp) => names.filter((n) => re.test(n)).length;
    const world = normalizeWorld3D(p.world);
    if ((genre === 'fps' || genre === 'survival') && variant !== 'sandbox-football-shooter') {
      const missing: string[] = [];
      if (!has(/chao da arena/)) missing.push('chão da arena');
      if (count(/^parede .* da arena$/) < 4) missing.push(`paredes da arena (${count(/^parede .* da arena$/)}/4)`);
      if (!has(/spawn do jogador/)) missing.push('spawn do jogador');
      if (count(/^cobertura .* da arena$/) < 2) missing.push('coberturas');
      if (!has(/municoes da arena/)) missing.push('caixa de munições');
      if (world.environment !== 'arena') missing.push(`ambiente «${world.environment}» herdado (terreno genérico com árvores/água)`);
      if (missing.length) push({
        id: 'fps-sem-arena', severity: 'erro',
        title: 'FPS sem arena (mapa genérico herdado)',
        visual: 'O texto diz arena fechada, mas na cena vê-se o terreno inicial genérico — sem chão/paredes/spawn de arena.',
        problem: `Cena × blueprint (${genre}): falta ${missing.join(', ')}.`,
        code: "world.environment='arena' // plano, sem árvores/água\n+ chão da arena + 4 paredes + spawn\n+ coberturas + caixa de munições/kit de vida\ninimigos ≥10 m do spawn",
        actionLabel: 'Construir a arena FPS',
      });
    } else if (genre && genre !== 'adventure') {
      // Equivalentes óbvios: género sem o seu mapa na cena.
      const need: Record<string, Array<[RegExp, string]>> = {
        sports: variant === 'penalty'
          ? [[/bola/, 'bola'], [/rede/, 'baliza com rede'], [/marca de penalti/, 'marca de penálti']]
          : [[/bola/, 'bola'], [/rede ataque/, 'baliza de ataque'], [/rede defesa/, 'baliza de defesa'], [/linha de meio-campo/, 'linhas do campo']],
        fishing: [[/cais/, 'cais'], [/peixe/, 'peixes visíveis'], [/cana/, 'cana de pesca']],
        racing: [[/pista/, 'pista fechada'], [/meta/, 'meta'], [/checkpoint/, 'checkpoints']],
        platform: [[/plataforma inicial/, 'plataformas'], [/checkpoint/, 'checkpoint'], [/bandeira meta/, 'bandeira/meta']],
        sandbox: variant === 'sandbox-football' || variant === 'sandbox-football-shooter'
          ? [[/bloco de relva/, 'blocos voxel'], [/bola/, 'bola'], [/rede ataque/, 'balizas do campo']]
          : [[/bloco de relva/, 'blocos voxel'], [/crafting/, 'mesa de crafting']],
        endless: [[/parede .* do tunel/, 'paredes do túnel fechado'], [/comboio/, 'comboios'], [/carril/, 'carris']],
        puzzle: [[/parede labirinto/, 'paredes do labirinto'], [/meta do labirinto/, 'meta']],
        fighting: [[/ringue/, 'ringue'], [/rival/, 'rival']],
        horror: variant === 'horror-cameras'
          ? [[/monitor da camara/, 'monitores das salas'], [/camara cozinha/, 'câmaras nomeadas'], [/monstro entre salas/, 'monstro entre salas'], [/flash de luz/, 'flash de luz']]
          : variant === 'horror-house'
          ? [[/casa abandonada/, 'casa abandonada'], [/monstro escondido na parede/, 'monstro escondido na parede'], [/porta de saida/, 'porta de saída para fugir']]
          : [[/casa escura/, 'casa escura'], [/chave/, 'chaves escondidas'], [/saida trancada/, 'saída trancada'], [/monstro da casa/, 'monstro a patrulhar']], // v316+v317
        hide: [[/para transformar/, 'objetos para te transformares'], [/cacador do esconde-esconde/, 'caçador a procurar'], [/chao do quarto/, 'quarto do esconde-esconde']], // v317
        tower: [[/caminho dos monstros/, 'caminho dos monstros'], [/base a defender/, 'base com vidas'], [/torre rapida/, 'torre rápida'], [/torre de gelo/, 'torre de gelo']], // v316
        city: [[/rua vertical/, 'ruas em grelha'], [/loja /, 'lojas nomeadas'], [/semaforo/, 'semáforos'], [/carro npc/, 'carros NPC em rotas'], [/peao/, 'peões nos passeios'], [/o teu carro/, 'carro do jogador']], // v297
      };
      const req = need[genre] || (isEndless(sceneKind) ? need.endless : undefined);
      const missing = (req || []).filter(([re]) => !has(re)).map(([, label]) => label);
      if (req && missing.length) push({
        id: 'genero-sem-mapa', severity: 'erro',
        title: `Género ${genre} sem o seu mapa na cena`,
        visual: `O plano é ${genre}, mas na cena falta: ${missing.join(', ')} — parece o mapa genérico inicial.`,
        problem: `Cena × blueprint (${genre}${variant ? `/${variant}` : ''}): objetos do mapa em falta (${missing.join(', ')}).`,
        code: `reconstruir a cena a partir do blueprint ${genre}\n// objetos do mapa do género, nomes únicos\n// sistemas/HUD/controlos só deste género`,
        actionLabel: 'Reconstruir o mapa do género',
      });
    }
  }

  // 1) Sistemas de outro género ligados (contaminação herdada).
  if (genre && !isShooter(genre, sceneKind, variant)) {
    const bad: string[] = [];
    if (logic.systems.ammoEnabled) bad.push('munições');
    if (logic.systems.inventoryEnabled && !['sandbox','adventure','simulation','survival'].includes(genre)) bad.push('inventário/hotbar'); // v288 blocos tem inventario
    if (logic.systems.killFeedEnabled) bad.push('kill feed');
    if (logic.systems.spectatorEnabled) bad.push('espectador');
    if (logic.hud.ammoEnabled) bad.push('munições no HUD');
    if (logic.coverEnabled) bad.push('cobertura FPS');
    if (genre === 'sandbox' && variant !== 'sandbox-football' && variant !== 'sandbox-football-shooter' && logic.systems.teamsEnabled) bad.push('equipas de futebol'); // v292
    if (genre === 'sandbox' && variant !== 'sandbox-football' && variant !== 'sandbox-football-shooter' && logic.systems.scoreboardEnabled) bad.push('placar de futebol');
    if (bad.length) push({
      id: 'sistemas-outro-genero', severity: 'erro',
      title: `Sistemas de shooter num jogo ${genre}`,
      visual: `No preview aparecem ${bad.join(', ')} — coisas que este género não tem.`,
      problem: `logic.systems/hud têm ${bad.join(', ')} ligados, herdados de outro jogo.`,
      code: `systems.ammoEnabled=false\nsystems.inventoryEnabled=false\nsystems.killFeedEnabled=false\nsystems.spectatorEnabled=false\nhud.ammoEnabled=false\ncoverEnabled=false`,
      actionLabel: 'Desligar sistemas errados',
    });
  }
  // v302 HUD fora do género: taça/ondas/bomba genérica num FPS, etc.
  // A inteligência deteta e remove num clique; só fica o essencial.
  {
    const foreign = foreignHudElements(genre, variant, sceneKind, logic.hud, logic.variables as Record<string, unknown>);
    if (genre && foreign.length) push({
      id: 'hud-fora-do-genero', severity: 'aviso',
      title: `HUD com elementos que não são deste género (${genre})`,
      visual: `No HUD aparecem ${foreign.join(', ')} — não fazem parte deste jogo e tapam o essencial.`,
      problem: `hud/variáveis têm ${foreign.join(', ')} ligados fora do HUD essencial de ${genre}.`,
      code: 'hud = só essencial do género\n// taça/moedas/munições/vida conforme o género\n// ondas só em sobrevivência; sem bomba genérica',
      actionLabel: 'Limpar HUD (só o essencial)',
    });
  }
  // v314 herança entre géneros: título/menu/HUD/árvores do jogo anterior.
  {
    const inherited = genreInheritanceIssues(p);
    if (inherited.length) push({
      id: 'heranca-genero', severity: 'erro',
      title: `Herança do jogo anterior (${genre})`,
      visual: `Vê-se ${inherited.join('; ')} — restos do género anterior sobre este jogo.`,
      problem: `Título/menu/HUD/objetos não batem com o blueprint ${genre}: ${inherited.join('; ')}.`,
      code: 'nome/menu = título do plano\nHUD = só essencial do género (sem vida/corações fora dele)\nárvores: painel e cena concordam (0 = nenhuma visível)',
      actionLabel: 'Limpar herança do género anterior',
    });
  }
  // v352 CENA LIMPA POR GÉNERO: objetos fora do género (floresta/armas/
  // cubos no futebol, futebol/tiros/monstros não pedidos no Voxel) e
  // mundo procedural herdado — remove num clique, autocorrige na criação.
  {
    const foreign = foreignSceneObjects(p.objects, genre, sceneKind, variant);
    const worldIssues = cleanWorldIssues(normalizeWorld3D(p.world), genre, sceneKind, variant);
    const weaponPlayer = player?.kind === 'glb' && glbHasVisibleWeapon(player.glb?.fileName || '')
      && !glbHasVisibleWeapon(genreGlbFile(genre));
    if (genre && (foreign.length || worldIssues.length || weaponPlayer)) push({
      id: 'cena-fora-do-genero', severity: 'erro',
      title: `Cena com coisas que não são deste género (${genre})`,
      visual: [foreign.length ? `${foreign.length} objeto(s) fora do género (${foreign.slice(0, 4).map((o) => o.name).join(', ')})` : '',
        ...worldIssues, weaponPlayer ? 'personagem com arma visível no modelo GLB' : ''].filter(Boolean).join('; ') + '.',
      problem: `Cena × género (${genre}${variant ? `/${variant}` : ''}): só fica o que pertence ao jogo pedido.`,
      code: 'remover objetos fora do género\nmundo: sem floresta/relevo/água herdados\npersonagem: GLB realista sem armas fora de combate',
      actionLabel: 'Limpar a cena do género',
    });
  }
  // v312 placas nome+vida: inimigo de combate sem placa num género que
  // a pede (FPS/ondas/luta/monstro), ou placas ligadas onde não pertencem.
  {
    const foes = p.objects.filter((o) => o.visible && isCombatActor(o.role, o.behavior, o.name));
    const wants = genreWantsEnemyPlates(genre, sceneKind, variant);
    if (wants && foes.length && logic.nameplates === false) push({
      id: 'inimigos-sem-placa-vida', severity: 'aviso',
      title: 'Inimigos sem nome e barra de vida por cima',
      visual: `${foes.length} inimigo(s) na cena sem placa — não se vê quem são nem a vida que resta.`,
      problem: 'logic.nameplates=false num género de combate; o blueprint pede placas de inimigo.',
      code: 'nameplates=true\n// placa: nome próprio + barra que desce com o dano',
      actionLabel: 'Ligar nome+vida dos inimigos',
    });
    if (!wants && genre && logic.nameplates === true && ['sports','fishing','puzzle','racing','platform','city'].includes(genre)) push({
      id: 'placas-fora-do-genero', severity: 'aviso',
      title: 'Placas de vida ligadas fora do género',
      visual: 'Barras de vida sobre personagens num jogo sem combate — tapam a cena sem servir.',
      problem: `logic.nameplates=true em ${genre}, género sem placas de inimigo.`,
      code: 'nameplates=false',
      actionLabel: 'Desligar placas neste género',
    });
  }
  // v313 morte/queda: género de combate sem animação de morte — o
  // inimigo desaparece em vez de tombar para o chão (pedido do Joao).
  {
    const life = endLifeFor(genre || sceneKind, genre);
    const foes = p.objects.filter((o) => o.visible && o.role === 'enemy');
    if (life.enemyFall !== 'nenhuma' && foes.length && logic.presentation.deathAnim === false) push({
      id: 'sem-animacao-morte', severity: 'aviso',
      title: 'Inimigos desaparecem ao morrer (sem queda)',
      visual: 'Ao derrotar um inimigo ele some de repente, em vez de tombar para o chão.',
      problem: `presentation.deathAnim=false em ${genre || sceneKind}, género de combate com queda ${life.enemyFall}.`,
      code: 'presentation.deathAnim=true\n// tombar → ficar no chão breve → desaparecer',
      actionLabel: 'Ligar queda ao morrer',
    });
  }
  if (['sports', 'fishing', 'platform', 'puzzle'].includes(genre) && (logic.gpsEnabled || logic.minimapEnabled)) push({
    id: 'gps-minimapa-fora-genero', severity: 'aviso',
    title: 'GPS/minimapa fora do género',
    visual: 'O HUD mostra GPS/minimapa a tapar o jogo, sem fazer parte dele.',
    problem: 'logic.gpsEnabled/minimapEnabled ligados num género que não os usa.',
    code: 'gpsEnabled=false\nminimapEnabled=false',
    actionLabel: 'Limpar HUD do género',
  });

  // 2) Bola quadrada / deformada (exemplo do Joao: bola tem de ser redonda).
  const balls = p.objects.filter((o) => /bola|ball/.test(norm(o.name)) && o.role !== 'player');
  const squareBall = balls.find((o) => o.kind === 'cube' || o.kind === 'cylinder');
  const deformedBall = balls.find((o) => Math.max(o.sx, o.sy, o.sz) / Math.max(0.01, Math.min(o.sx, o.sy, o.sz)) > 1.35);
  if (squareBall || deformedBall) {
    const b = (squareBall || deformedBall)!;
    push({
      id: 'bola-redonda', severity: 'erro',
      title: `«${b.name}» não está redonda`,
      visual: squareBall ? 'A bola aparece quadrada/angular na cena — não rola como bola.' : 'A bola aparece deformada (oval) na cena.',
      problem: `kind='${b.kind}', escala ${b.sx}×${b.sy}×${b.sz} — bola precisa de esfera com escala igual.`,
      code: `bola.kind='sphere'\nbola.sx=bola.sy=bola.sz=${Math.max(b.sx, b.sy, b.sz).toFixed(2)}\nbola.material='checker' // padrão de bola`,
      actionLabel: 'Pôr a bola redonda',
    });
  }

  // 3) Endless/Subway sem lógica endless (o Joao: «a lógica está mal feita»).
  if (isEndless(sceneKind)) {
    const w = normalizeWorld3D(p.world);
    const issues: string[] = [];
    if (w.mode !== 'endless') issues.push(`mundo em modo '${w.mode}' (devia ser endless/loop)`);
    if (w.lanes !== 3) issues.push(`${w.lanes} faixas (Subway tem 3: esquerda/meio/direita)`);
    if (!w.autoRunSpeed || w.autoRunSpeed < 3) issues.push('sem auto-corrida (o personagem devia correr sozinho)');
    if (!logic.coinsEnabled) issues.push('moedas desligadas (moedas em linhas são do género)');
    if (issues.length) push({
      id: 'endless-logica', severity: 'erro',
      title: 'Endless runner sem a lógica do género',
      visual: 'O jogo não corre sozinho em 3 faixas como um Subway — parece outro jogo.',
      problem: issues.join('; ') + '.',
      code: `world.mode='endless'\nworld.lanes=3\nworld.autoRunSpeed=6.5\nworld.loopLength=48\ncoinsEnabled=true // moedas nas faixas`,
      actionLabel: 'Corrigir lógica endless',
    });
  }

  // 4) Futebol: tempo/equipas/placar têm de bater com o género.
  if (genre === 'sports' && variant !== 'penalty') { // v288 penaltis sem equipas/apito
    const issues: string[] = [];
    if (logic.systems.roundTimerSeconds !== 180) issues.push(`tempo ${logic.systems.roundTimerSeconds}s (futebol decide por golos aos 180s)`);
    if (!logic.systems.teamsEnabled) issues.push('equipas desligadas');
    if (!logic.systems.scoreboardEnabled) issues.push('placar desligado');
    if (logic.coinsEnabled) issues.push('moedas endless ligadas');
    if (!balls.length) issues.push('sem bola na cena');
    if (issues.length) push({
      id: 'futebol-base', severity: 'erro',
      title: 'Base do futebol incompleta',
      visual: 'Falta o que faz um jogo de futebol: tempo, equipas, placar e bola.',
      problem: issues.join('; ') + '.',
      code: `systems.roundTimerSeconds=180 // apito final por golos\nsystems.teamsEnabled=true\nsystems.scoreboardEnabled=true\ncoinsEnabled=false${balls.length ? '' : "\n+ bola esfera no centro do campo"}`,
      actionLabel: 'Completar base do futebol',
    });
  }

  // 5) Pesca: sem inimigo a patrulhar; contador de peixes tem de existir.
  if (genre === 'fishing' || sceneKind === 'fishing') {
    const enemies = p.objects.filter((o) => o.role === 'enemy' && o.visible);
    const noCounter = logic.variables.peixes == null;
    if (enemies.length || noCounter) push({
      id: 'pesca-sem-inimigo', severity: 'erro',
      title: 'Pesca com inimigo / sem contador',
      visual: enemies.length ? `Há ${enemies.length} inimigo(s) a patrulhar na pesca — pesca não tem inimigos.` : 'Apanhar peixe não soma em contador nenhum.',
      problem: `${enemies.length ? 'role=enemy visível num género sem combate; ' : ''}${noCounter ? 'variables.peixes não existe' : ''}`.trim(),
      code: `${enemies.length ? "inimigo.role='npc' // vira pescador/figurante\ninimigo.behavior='idle'\n" : ''}variables.peixes=0 // contador lançar→mordida→recolher`,
      actionLabel: 'Corrigir pesca',
    });
  }

  // 6) Jogador torto/deformado/enterrado ou invisível.
  if (player) {
    const tilted = Math.abs(player.rx) > 15 || Math.abs(player.rz) > 15;
    const deformed = Math.max(player.sx, player.sz) / Math.max(0.01, Math.min(player.sx, player.sz)) > 1.4;
    if (tilted || deformed || !player.visible || player.locked) push({
      id: 'jogador-postura', severity: 'erro',
      title: 'Jogador torto/deformado/invisível',
      visual: !player.visible ? 'O jogador não se vê na cena.' : 'O personagem aparece inclinado ou com proporções erradas.',
      problem: `rx=${player.rx}° rz=${player.rz}° escala ${player.sx}×${player.sy}×${player.sz} visible=${player.visible} locked=${player.locked}.`,
      code: `jogador.rx=0; jogador.rz=0 // em pé, horizonte direito\njogador.sx=jogador.sz // proporções humanas\njogador.visible=true; jogador.locked=false`,
      actionLabel: 'Endireitar o jogador',
    });
    if (player.animation === 'none') push({
      id: 'jogador-sem-animacao', severity: 'aviso',
      title: 'Jogador sem animação (boneco parado)',
      visual: 'O personagem fica congelado — sem respirar, andar ou correr.',
      problem: "animation='none' no jogador.",
      code: `jogador.animation='${isEndless(sceneKind) ? 'run' : 'idle'}'\njogador.animSpeed=1`,
      actionLabel: 'Dar vida ao jogador',
    });
  } else if (p.objects.length) {
    push({
      id: 'sem-jogador', severity: 'erro', title: 'Sem jogador na cena',
      visual: 'Não há personagem controlável — o preview não tem quem mexer.',
      problem: 'Nenhum objeto com role=player.',
      code: "+ jogador GLB animado (KayKit Knight CC0)\nrole='player'",
      actionLabel: 'Criar jogador GLB',
    });
  }

  // 7) Câmara demasiado perto/alta (personagem gigante a tapar o ecrã).
  const cam = logic.blueprint?.camera;
  if (cam && cam.mode !== 'first' && (cam.zoom < 0.85 || cam.pitch > 55)) {
    const fix = genre === 'sports' ? { zoom: 2.05, pitch: 32 } : genre === 'fishing' ? { zoom: 1.9, pitch: 26 } : { zoom: 1.5, pitch: 26 };
    push({
      id: 'camara-enquadramento', severity: 'aviso',
      title: 'Câmara demasiado perto do personagem',
      visual: 'O personagem ocupa o ecrã e tapa o jogo (bola/faixas/água não se veem).',
      problem: `blueprint.camera zoom=${cam.zoom} pitch=${cam.pitch}° — enquadramento do género pede zoom≈${fix.zoom}, pitch≈${fix.pitch}°.`,
      code: `camera.zoom=${fix.zoom}\ncamera.pitch=${fix.pitch} // vê jogador + objetivo, horizonte direito`,
      actionLabel: 'Afastar a câmara',
    });
  }

  // 8) Inimigos colados ao spawn (morte instantânea no shooter).
  if (player && isShooter(genre, sceneKind, variant)) {
    const close = p.objects.filter((o) => o.role === 'enemy' && o.visible
      && (variant !== 'sandbox-football-shooter' || /shooter/.test(norm(o.name))) // v293 futebol perto da bola é normal
      && Math.hypot(o.x - player.x, (o.z || 0) - (player.z || 0)) < 8);
    if (close.length) push({
      id: 'spawn-inimigos-perto', severity: 'erro',
      title: 'Inimigos colados ao spawn',
      visual: 'Morres mal o jogo começa, sem tempo de reagir/mirar.',
      problem: `${close.length} inimigo(s) a <8 m do jogador (alcance de tiro inicial).`,
      code: 'inimigos.spawn ≥ 10 m do jogador\n+ graça de spawn (primeiro tiro atrasado)',
      actionLabel: 'Afastar inimigos do spawn',
    });
  }

  // 9) Itens genéricos (estrela/objetivo) em géneros que não os pedem.
  if (['sports', 'fishing', 'racing', 'fps', 'survival'].includes(genre)) { // v293 estrela/objetivo genérico também fora da arena
    const generic = p.objects.filter((o) => o.visible && o.role === 'item' && /estrela|objetivo|star/.test(norm(o.name)));
    if (generic.length) push({
      id: 'itens-genericos', severity: 'aviso',
      title: 'Estrelas/objetivos genéricos na cena',
      visual: `Há ${generic.length} estrela(s)/objetivo(s) do template genérico num jogo ${genre}.`,
      problem: 'Itens herdados do template, não fazem parte deste género.',
      code: 'remover itens genéricos (estrela/objetivo)\n// ficam só os sistemas deste jogo',
      actionLabel: 'Remover itens genéricos',
    });
  }

  // v300 ORIENTAÇÃO: personagem virado para a direção do jogo (de costas
  // para a câmara no endless/3ª pessoa, nunca de lado/bugado) e
  // inimigos/NPC de combate virados para o jogador. Dados de rotação;
  // a visão da cena fotografada confirma o mesmo no feedback.
  {
    const issues = orientationIssues(p.objects, genre, sceneKind);
    if (issues.length) push({
      id: 'orientacao-personagem', severity: 'erro',
      title: 'Personagem virado ao contrário/de lado',
      visual: issues.map((i) => i.label).join('; ') + '.',
      problem: `ry fora da direção do jogo/alvo em ${issues.length} personagem(ns) — visual e lógica não batem.`,
      code: 'jogador.ry=180 // frente do jogo, costas para a câmara\ninimigo.ry=encarar o jogador',
      actionLabel: 'Virar personagens para a frente',
    });
  }
  // v300 ACESSÓRIOS DO GÉNERO: endless sem power-ups do género na cena.
  if (isEndless(sceneKind) && logic.systems.powerupsEnabled !== true) push({
    id: 'endless-sem-powerups', severity: 'aviso',
    title: 'Endless sem os power-ups do género',
    visual: 'Só há moedas/obstáculos — faltam íman, foguete/jetpack, super salto, prancha e multiplicador nas faixas.',
    problem: 'systems.powerupsEnabled desligado num endless (acessórios autênticos do género).',
    code: 'systems.powerupsEnabled=true // íman/jetpack/super salto/prancha/multiplicador nas faixas',
    actionLabel: 'Ligar power-ups do endless',
  });

  // v301 PLACEHOLDER: círculos/bolas/quadrados sem nome real, função nem
  // textura no meio da cena saem (bola/spawn/moedas têm função e ficam).
  {
    const bad = placeholderObjects(p);
    if (bad.length) push({
      id: 'formas-placeholder', severity: 'aviso',
      title: 'Formas placeholder sem função nem textura',
      visual: `Na cena há ${bad.length} forma(s) genérica(s) (${bad.slice(0, 3).map((o) => o.name).join(', ')}) — círculos/quadrados que não são nada do jogo.`,
      problem: 'Primitivas com nome genérico, sem papel/objetivo/material — resto de template, não vida do mapa.',
      code: 'remover formas placeholder\n// ficam objetos reais do género com nome/textura/função',
      actionLabel: 'Remover formas placeholder',
    });
    const semMaterial = p.objects.filter((o) => o.visible && (!o.material || o.material === 'smooth') && !o.textureImageUrl && materialForObjectName(o.name));
    if (semMaterial.length) push({
      id: 'materiais-genero', severity: 'melhoria',
      title: 'Parede/chão sem a textura do género',
      visual: `${semMaterial.length} objeto(s) lisos sem textura (${semMaterial.slice(0, 3).map((o) => o.name).join(', ')}) — parede não parece parede, chão não parece chão.`,
      problem: 'material smooth/ausente onde o nome diz o que a coisa é (betão/relva/asfalto/lona…).',
      code: 'material pelo nome/género: parede→betão/tijolo\nchão arena→betão · campo→relva · rua→asfalto · ringue→lona',
      actionLabel: 'Aplicar texturas do género',
    });
  }

  // v327 VISTA TAPADA/ESCALA/PLACAS/CÂMARA (teste browser v320): sinal
  // verde sobre as vias, cavaleiro gigante fora do género, power-ups/
  // perseguidor longe demais para se verem, câmara de luta/endless perto
  // demais (capacete em primeiro plano, rival fora de vista).
  {
    const blocking = p.objects.filter((o) => o.visible && signBlocksView(o));
    const knightOut = player && player.kind === 'glb' && /Knight\.glb/.test(player.glb?.fileName || '')
      && genreGlbFile(genre) !== 'Knight.glb' && genre;
    const giant = player && (player.sy > 1.05 || player.sx > 1.1 || player.sz > 1.1);
    const farOpening = isEndless(sceneKind) ? p.objects.filter((o) => o.visible
      && (/power-up iman|power-up foguete/.test(norm(o.name)) && (o.z || 0) < -14)
      || (/^moeda/.test(norm(o.name)) && (o.z || 0) < -12)).length : 0;
    const noChaser = isEndless(sceneKind) && !p.objects.some((o) => /perseguidor/.test(norm(o.name)));
    const camFix = genreCameraFix(genre, sceneKind);
    const camBad = camFix && cam && (Math.abs((cam.zoom || 0) - camFix.zoom) > 0.25 || cam.mode !== camFix.mode);
    const issues: string[] = [];
    if (blocking.length) issues.push(`${blocking.length} sinal(is) sobre as vias a tapar a vista`);
    if (knightOut) issues.push(`cavaleiro (Knight) num jogo ${genre} — personagem do género é outro`);
    if (giant) issues.push(`personagem fora da escala humana (${player!.sx}×${player!.sy}×${player!.sz})`);
    if (farOpening) issues.push('moedas/íman/foguete longe demais para se verem ao abrir');
    if (noChaser) issues.push('sem perseguidor visível no arranque do endless');
    if (camBad) issues.push(`câmara ${cam!.mode}/zoom ${cam!.zoom} não enquadra o género (pede ${camFix!.mode}/zoom ${camFix!.zoom})`);
    if (issues.length) push({
      id: 'vista-tapada-escala-placas', severity: 'erro',
      title: 'Vista tapada / escala / câmara do género',
      visual: issues.join('; ') + '.',
      problem: `Cena × género (${genre || sceneKind}): ${issues.join('; ')}.`,
      code: 'sinais → paredes laterais pequenas\npersonagem → GLB do género, escala humana\nmoedas/íman/foguete → primeiros metros + perseguidor visível\ncâmara → enquadramento do género (luta lateral afastada)',
      actionLabel: 'Destapar a vista e enquadrar',
    });
  }

  // v333 VOXEL/MINECRAFT: cena sandbox sem blocos/arvores ou mundo a
  // noite sem pedido (capturas v329: planos cortados, ceu noturno com
  // sol, estrutura solta) — hibrido deteta e corrige num clique.
  if (genre === 'sandbox' || sceneKind === 'sandbox-voxel') {
    const blocks = p.objects.filter((o) => o.visible && /bloco de (relva|terra|pedra|madeira)/.test(norm(o.name))).length;
    const trees = p.objects.filter((o) => o.visible && /tronco voxel|copa voxel/.test(norm(o.name))).length;
    const w = normalizeWorld3D(p.world);
    const issues: string[] = [];
    if (blocks < 8) issues.push(`so ${blocks} blocos voxel na cena (relva/terra/pedra/madeira)`);
    if (trees < 2) issues.push('sem arvores voxel (tronco + copa em blocos)');
    if (w.timeOfDay === 'night') issues.push('mundo voxel a noite sem pedido explicito (ceu escuro com sol)');
    const pl = p.objects.find((o) => o.role === 'player');
    if (!voxelCameraBehind(cam, pl?.ry ?? VOXEL_PLAYER_RY)) issues.push('camara voxel nao esta atras do jogador (frente/diagonal/longinqua ou dentro do terreno)');
    if (issues.length) push({
      id: 'voxel-sem-blocos', severity: 'erro',
      title: 'Voxel sem blocos / cenario nao e Minecraft',
      visual: issues.join('; ') + '.',
      problem: 'Sandbox voxel tem de nascer reconhecivel: blocos cubicos relva/terra/pedra/madeira, arvores voxel, dia por defeito e camara acima do terreno.',
      code: 'blocos relva/terra/pedra/madeira + arvores tronco/copa\nmundo.timeOfDay=day // dia por defeito voxel',
      actionLabel: 'Pôr blocos, árvores e câmara atrás',
    });
  }

  // 10) Keyframes/animação com valores extremos (movimento partido).
  const crazy = p.objects.filter((o) => o.animSpeed > 2.5 || o.animAmp > 2.2);
  if (crazy.length) push({
    id: 'animacao-extrema', severity: 'melhoria',
    title: 'Animação demasiado rápida/ampla',
    visual: `${crazy.map((o) => o.name).slice(0, 3).join(', ')} mexe-se de forma exagerada/partida.`,
    problem: 'animSpeed/animAmp acima do natural (keyframes a saltar).',
    code: 'animSpeed ≤ 1.6\nanimAmp ≤ 1.4 // movimento natural, sem tremer',
    actionLabel: 'Suavizar animação',
  });

  const order: Record<HybridFixSeverity, number> = { erro: 0, aviso: 1, melhoria: 2 };
  return out.sort((a, b) => order[a.severity] - order[b.severity]).slice(0, 12); // v327 vista/escala não empurra os outros diagnósticos
}

function withLogic(p: Studio3DProject, patch: (logic: ReturnType<typeof sanitizeGameLogic>) => ReturnType<typeof sanitizeGameLogic>): Studio3DProject {
  const logic = patch(sanitizeGameLogic(p.game?.logic));
  return { ...p, game: { ...DEFAULT_GAME3D, ...(p.game || {}), logic: sanitizeGameLogic(logic) }, updatedAt: Date.now() };
}

/** Aplica UMA sugestão (o clique). Devolve projeto novo já saneado. */
export function applyHybridFix(projectIn: Studio3DProject, id: string): Studio3DProject {
  const p = sanitizeStudio3DProject(projectIn);
  const { genre, sceneKind, variant } = genreOf(p);
  switch (id) {
    case 'fps-sem-arena': {
      // v293 constrói a arena no projeto aberto (sem apagar o resto):
      // objetos em falta entram com nomes únicos, ambiente passa a arena
      // plana sem árvores/água e inimigos saem de perto do spawn.
      const existing = new Set(p.objects.map((o) => norm(o.name)));
      const add = fpsArenaObjects().filter((o) => !existing.has(norm(o.name)));
      const playerObj = p.objects.find((o) => o.role === 'player');
      const px = playerObj?.x || 0, pz = playerObj?.z || 0;
      let objects = [...p.objects, ...add].map((o) => {
        if (o.role !== 'enemy') return o;
        return Math.hypot(o.x - px, (o.z || 0) - pz) >= 10 ? o : { ...o, x: px + (o.x >= px ? 4.2 : -4.2), z: pz - 14.5 };
      }).filter((o) => !(o.role === 'item' && /estrela|objetivo|star/.test(norm(o.name))));
      const seen = new Map<string, number>();
      objects = objects.map((o) => { const n = (seen.get(o.name) || 0) + 1; seen.set(o.name, n); return n > 1 ? { ...o, name: `${o.name} ${n}` } : o; });
      const w = normalizeWorld3D(p.world);
      return sanitizeStudio3DProject({ ...p, objects: objects.slice(0, 140),
        world: normalizeWorld3D({ ...w, enabled: true, environment: 'arena', biomes: [], mode: 'finite', height: 0, treeDensity: 0, waterLevel: -1, volcano: false, ambientFx: 'off', weather: 'clear' }),
        updatedAt: Date.now() });
    }
    case 'genero-sem-mapa': {
      // v293 reconstrói a cena a partir do blueprint guardado (o mapa do
      // género passa a existir mesmo); sem blueprint, reconstrói pelo género.
      const bp = sanitizeGameLogic(p.game?.logic).blueprint as GameBlueprint | undefined;
      // Blueprint antigo/incompleto (sem paleta/sistemas/entidades) não
      // reconstrói — nesse caso gera-se um plano fresco do mesmo género.
      const complete = !!(bp?.genre && bp.palette && bp.relevant && bp.entities?.length);
      const promptByGenre: Record<string, string> = {
        sports: variant === 'penalty' ? 'cria penáltis com guarda-redes' : variant === 'full11' ? 'cria futebol 11 contra 11 equipas completas' : 'cria jogo de futebol completo com equipas balizas',
        fishing: 'cria jogo de pesca no lago com cais', racing: 'cria kart com pista voltas checkpoints',
        platform: 'cria plataformas com checkpoint e bandeira', puzzle: 'cria labirinto puzzle com meta',
        fighting: 'cria jogo de luta em ringue', horror: variant === 'horror-cameras' ? 'cria jogo de terror a vigiar as camaras da casa com flash de luz' : variant === 'horror-house' ? 'cria jogo de terror na casa abandonada com monstro escondido na parede' : 'cria jogo de terror com lanterna chaves monstro', hide: 'cria jogo de esconde-esconde a transformar-me num objeto da cena', tower: 'cria tower defense torres caminho monstros base', city: 'cria cidade viva com carros transito semaforos peoes', // v297 endless: 'cria Subway Surfers túnel fechado comboios sem tiros',
        sandbox: variant === 'sandbox-football-shooter' ? 'cria Minecraft + futebol + shooter blocos campo bola arena pistola'
          : variant === 'sandbox-football' ? 'cria Minecraft + futebol blocos campo bola balizas' : 'cria Minecraft voxel blocos crafting sem futebol',
      };
      const rebuilt = complete
        ? applyBlueprintToProject(p, bp!)
        : applyBlueprintToProject(p, buildGameBlueprint(promptByGenre[genre] || p.name || genre, genre || 'adventure', bp?.environment || 'plains', bp?.sources || []));
      return { ...rebuilt, name: p.name || rebuilt.name };
    }
    case 'sistemas-outro-genero':
      return withLogic(p, (l) => ({ ...l, coverEnabled: false, hud: { ...l.hud, ammoEnabled: false },
        systems: { ...l.systems, ammoEnabled: false, inventoryEnabled: ['sandbox','adventure','simulation','survival'].includes(genre) ? l.systems.inventoryEnabled : false, killFeedEnabled: false, spectatorEnabled: false, spectatorOnDeath: false, teamsEnabled: genre === 'sandbox' && l.blueprint?.variant !== 'sandbox-football' && l.blueprint?.variant !== 'sandbox-football-shooter' ? false : l.systems.teamsEnabled, scoreboardEnabled: genre === 'sandbox' && l.blueprint?.variant !== 'sandbox-football' && l.blueprint?.variant !== 'sandbox-football-shooter' ? false : l.systems.scoreboardEnabled } })); // v288
    case 'hud-fora-do-genero':
      return withLogic(p, (l) => {
        const variables = { ...l.variables } as Record<string, number>;
        const essential = foreignHudElements(genre, variant, sceneKind, l.hud, variables);
        if (essential.includes('contador de ondas')) { delete variables.onda; delete variables.inimigos_restantes; }
        if (essential.includes('contador de bombas genérico')) { delete variables.bomba; delete variables.bombas; }
        return { ...l, variables, hud: cleanHudForGenre(genre, variant, sceneKind, l.hud) };
      });
    case 'heranca-genero': {
      // v314 limpa título/menu/HUD/árvores herdados sem reconstruir o jogo.
      const bpTitle = sanitizeGameLogic(p.game?.logic).blueprint?.title || p.name;
      const w = normalizeWorld3D(p.world);
      const dropTrees = w.treeDensity === 0 || genre === 'fps' || genre === 'survival'
        || (genre === 'sports' && variant !== 'sandbox-football');
      const objects = dropTrees
        ? p.objects.filter((o) => !/arvore|pinheiro|palmeira/.test(norm(o.name))) : p.objects;
      const next = withLogic({ ...p, name: bpTitle, objects }, (l) => ({
        ...l, menuTitle: bpTitle,
        hud: cleanHudForGenre(genre, variant, sceneKind,
          ['sports', 'fishing', 'puzzle', 'racing'].includes(genre)
            ? { ...l.hud, healthEnabled: false } : l.hud),
      }));
      return sanitizeStudio3DProject({ ...next,
        world: normalizeWorld3D({ ...w, mapName: bpTitle,
          ...(dropTrees ? { treeDensity: 0 } : {}) }), updatedAt: Date.now() });
    }
    case 'cena-fora-do-genero': {
      const foreign = new Set(foreignSceneObjects(p.objects, genre, sceneKind, variant).map((o) => o.id));
      const src = genreGlbSource(genre);
      const objects = p.objects.filter((o) => !foreign.has(o.id)).map((o) => o.role === 'player'
        ? { ...o, accessory: cleanPlayerAccessory(o.accessory, genre, sceneKind, variant) as typeof o.accessory,
            glb: o.kind === 'glb' && o.glb && glbHasVisibleWeapon(o.glb.fileName || '') && !glbHasVisibleWeapon(src.fileName)
              ? { ...o.glb, fileName: src.fileName, sourceUrl: src.sourceUrl, bounds: [0.85, 1.82, 0.85] as [number, number, number] } : o.glb }
        : o);
      const w = normalizeWorld3D(p.world);
      return sanitizeStudio3DProject({ ...p, objects,
        world: normalizeWorld3D({ ...w, ...cleanWorldPatch(genre, sceneKind, variant) }),
        updatedAt: Date.now() });
    }
    case 'inimigos-sem-placa-vida':
      return withLogic(p, (l) => ({ ...l, nameplates: true }));
    case 'placas-fora-do-genero':
      return withLogic(p, (l) => ({ ...l, nameplates: false }));
    case 'sem-animacao-morte':
      return withLogic(p, (l) => ({ ...l, presentation: { ...l.presentation, deathAnim: true } }));
    case 'gps-minimapa-fora-genero':
      return withLogic(p, (l) => ({ ...l, gpsEnabled: false, minimapEnabled: false }));
    case 'bola-redonda': {
      const objects = p.objects.map((o) => /bola|ball/.test(norm(o.name)) && o.role !== 'player'
        ? { ...o, kind: 'sphere' as const, sx: Math.max(o.sx, o.sy, o.sz), sy: Math.max(o.sx, o.sy, o.sz), sz: Math.max(o.sx, o.sy, o.sz), material: 'checker' as const }
        : o);
      return { ...p, objects, updatedAt: Date.now() };
    }
    case 'endless-logica': {
      const w = normalizeWorld3D(p.world);
      const next = withLogic(p, (l) => ({ ...l, coinsEnabled: true, coinTarget: Math.max(l.coinTarget, 30) }));
      return { ...next, world: normalizeWorld3D({ ...w, mode: 'endless', lanes: 3, autoRunSpeed: Math.max(w.autoRunSpeed || 0, 6.5), loopLength: 48 }), updatedAt: Date.now() };
    }
    case 'futebol-base': {
      let next = withLogic(p, (l) => ({ ...l, coinsEnabled: false,
        systems: { ...l.systems, roundTimerSeconds: 180, teamsEnabled: true, scoreboardEnabled: true } }));
      if (!next.objects.some((o) => /bola|ball/.test(norm(o.name)) && o.role !== 'player')) {
        const ball: Object3D = { id: `bola_hibrido_${Date.now()}`, name: 'Bola', kind: 'sphere', collection: 'Jogo · Futebol', role: 'prop',
          color: '#ffffff', roughness: 0.5, metallic: 0, material: 'checker', textureScale: 1, textureStrength: 0.6, emissive: 0, opacity: 1,
          x: 0, y: 0.35, z: -6, rx: 0, ry: 0, rz: 0, sx: 0.7, sy: 0.7, sz: 0.7, visible: true, locked: false,
          behavior: 'idle', objective: 'Bola do jogo: passar (Y) e chutar (X)', spawnMode: 'fixed', spawnRadius: 2, actorSpeed: 1, actorHealth: 1,
          animation: 'none', animSpeed: 1, animAmp: 1, keyframes: [] };
        next = { ...next, objects: [...next.objects, ball].slice(0, 120) };
      }
      return { ...next, updatedAt: Date.now() };
    }
    case 'pesca-sem-inimigo': {
      const objects = p.objects.map((o) => o.role === 'enemy'
        ? { ...o, role: 'npc' as const, behavior: 'idle' as const, objective: o.objective || 'Pescador na margem' } : o);
      return withLogic({ ...p, objects }, (l) => ({ ...l, variables: { ...l.variables, peixes: l.variables.peixes ?? 0 } }));
    }
    case 'jogador-postura': {
      const objects = p.objects.map((o) => o.role === 'player'
        ? { ...o, rx: 0, rz: 0, sx: o.sz, visible: true, locked: false } : o);
      return { ...p, objects, updatedAt: Date.now() };
    }
    case 'jogador-sem-animacao': {
      const objects = p.objects.map((o) => o.role === 'player'
        ? { ...o, animation: (isEndless(sceneKind) ? 'run' : 'idle') as Object3D['animation'], animSpeed: 1 } : o);
      return { ...p, objects, updatedAt: Date.now() };
    }
    case 'sem-jogador': {
      // Reutiliza o jogador GLB animado por omissão do estúdio.
      return ensureAnimatedPlayer(p);
    }
    case 'camara-enquadramento': {
      const fix = genre === 'sports' ? { zoom: 2.05, pitch: 32 } : genre === 'fishing' ? { zoom: 1.9, pitch: 26 } : { zoom: 1.5, pitch: 26 };
      return withLogic(p, (l) => l.blueprint?.camera
        ? { ...l, blueprint: { ...l.blueprint, camera: { ...l.blueprint.camera, ...fix } } } : l);
    }
    case 'spawn-inimigos-perto': {
      const player = p.objects.find((o) => o.role === 'player');
      if (!player) return p;
      const objects = p.objects.map((o, i) => {
        if (o.role !== 'enemy') return o;
        if (variant === 'sandbox-football-shooter' && !/shooter/.test(norm(o.name))) return o; // v293 não mexer na formação de futebol
        const d = Math.hypot(o.x - player.x, (o.z || 0) - (player.z || 0));
        if (d >= 10) return o;
        const ang = (i * 1.7) % (Math.PI * 2);
        return { ...o, x: player.x + Math.cos(ang) * 12, z: (player.z || 0) + Math.sin(ang) * 12 - 6 };
      });
      return { ...p, objects, updatedAt: Date.now() };
    }
    case 'itens-genericos': {
      const objects = p.objects.filter((o) => !(o.role === 'item' && /estrela|objetivo|star/.test(norm(o.name))));
      return { ...p, objects, updatedAt: Date.now() };
    }
    case 'formas-placeholder':
      return { ...cleanPlaceholders(p).project, updatedAt: Date.now() }; // v301
    case 'materiais-genero':
      return { ...applyGenreMaterials(p).project, updatedAt: Date.now() }; // v301
    case 'voxel-sem-blocos': {
      const bp = buildGameBlueprint('cria Minecraft voxel blocos crafting sem futebol', 'adventure', 'plains', []);
      const fresh = applyBlueprintToProject(p, bp);
      const keep = p.objects.filter((o) => o.role === 'player');
      const add = fresh.objects.filter((o) => /bloco de|tronco voxel|copa voxel|mesa de crafting|bau de blocos/i.test(norm(o.name))
        && !p.objects.some((x) => norm(x.name) === norm(o.name)));
      const w = normalizeWorld3D(p.world);
      const objs = [...p.objects, ...add].slice(0, 140).map((o) => o.role === 'player' ? { ...o, ry: VOXEL_PLAYER_RY } : o);
      const fixed = withLogic({ ...p, objects: objs }, (l) => l.blueprint ? { ...l, blueprint: { ...l.blueprint, camera: { ...VOXEL_CAMERA } } } : l);
      return sanitizeStudio3DProject({ ...fixed,
        world: normalizeWorld3D({ ...w, enabled: true, environment: 'plains', timeOfDay: 'day', weather: 'clear', treeDensity: Math.max(w.treeDensity || 0, 0.5) }),
        game: { ...DEFAULT_GAME3D, ...fixed.game, cameraYaw: VOXEL_CAMERA.yaw, cameraPitch: VOXEL_CAMERA.pitch, cameraZoom: VOXEL_CAMERA.zoom, cameraFollow: true },
        updatedAt: Date.now() });
    }
    case 'animacao-extrema': {
      const objects = p.objects.map((o) => ({ ...o, animSpeed: Math.min(o.animSpeed, 1.6), animAmp: Math.min(o.animAmp, 1.4) }));
      return { ...p, objects, updatedAt: Date.now() };
    }
    case 'orientacao-personagem': {
      const issues = new Map(orientationIssues(p.objects, genre, sceneKind).map((i) => [i.id, i.expected]));
      const objects = p.objects.map((o) => issues.has(o.id) ? { ...o, ry: issues.get(o.id)! } : o);
      return { ...p, objects, updatedAt: Date.now() };
    }
    case 'endless-sem-powerups':
      return withLogic(p, (l) => ({ ...l, systems: { ...l.systems, powerupsEnabled: true } }));
    case 'vista-tapada-escala-placas': {
      let signIndex = 0;
      let objects = p.objects.map((o) => {
        if (signBlocksView(o)) { const spot = signSideSpot(signIndex++); return { ...o, x: spot.x, y: spot.y, ry: spot.ry, sx: spot.sx, sy: spot.sy, sz: 1.5 }; }
        if (o.role === 'player') {
          const scale = humanActorScale(o.sx, o.sy, o.sz);
          const file = genreGlbFile(genre);
          const glb = o.kind === 'glb' && o.glb && /Knight\.glb/.test(o.glb.fileName || '') && file !== 'Knight.glb'
            ? { ...o.glb, fileName: file, sourceUrl: genreGlbSource(genre).sourceUrl, bounds: [0.85, 1.82, 0.85] as [number, number, number] } : o.glb;
          return { ...o, ...scale, glb };
        }
        if (/power-up iman/.test(norm(o.name))) return { ...o, x: ENDLESS_OPENING.magnet.x, y: ENDLESS_OPENING.magnet.y, z: ENDLESS_OPENING.magnet.z, sx: ENDLESS_OPENING.magnet.size, sy: ENDLESS_OPENING.magnet.size, sz: ENDLESS_OPENING.magnet.size, visible: true };
        if (/power-up foguete/.test(norm(o.name))) return { ...o, x: ENDLESS_OPENING.rocket.x, y: ENDLESS_OPENING.rocket.y, z: ENDLESS_OPENING.rocket.z, visible: true };
        if (/^moeda/.test(norm(o.name))) { const n = Number((o.name.match(/\d+/) || ['1'])[0]) || 1; return { ...o, x: 0, y: 0.05, z: ENDLESS_OPENING.coinStartZ - (n - 1) * ENDLESS_OPENING.coinStep, sx: ENDLESS_OPENING.coinSize, sy: ENDLESS_OPENING.coinSize, visible: true }; }
        if (genre === 'fighting' && /rival/.test(norm(o.name))) return { ...o, x: 0, z: -3.8, visible: true, ...humanActorScale(o.sx, o.sy, o.sz) };
        return o;
      });
      if (isEndless(sceneKind) && !objects.some((o) => /perseguidor/.test(norm(o.name)))) {
        const chaser: Object3D = { id: `perseguidor_hibrido_${Date.now()}`, name: 'Perseguidor do metro', kind: 'character', collection: 'Jogo · Endless', role: 'npc',
          color: '#1d4ed8', roughness: 0.6, metallic: 0, material: 'smooth', textureScale: 1, textureStrength: 0.5, emissive: 0, opacity: 1,
          x: ENDLESS_OPENING.chaser.x, y: 0, z: ENDLESS_OPENING.chaser.z, rx: 0, ry: 180, rz: 0, sx: 1, sy: 1, sz: 1, visible: true, locked: false,
          behavior: 'chase', objective: 'Perseguidor: tropeçar aproxima-o', spawnMode: 'fixed', spawnRadius: 1, actorSpeed: 1, actorHealth: 99,
          animation: 'run', animSpeed: 1, animAmp: 1, keyframes: [] };
        objects = [...objects, chaser].slice(0, 140);
      }
      const camFix = genreCameraFix(genre, sceneKind);
      const next = camFix ? withLogic({ ...p, objects }, (l) => l.blueprint?.camera
        ? { ...l, nameplates: genreWantsEnemyPlates(genre, sceneKind, variant) ? true : l.nameplates,
            blueprint: { ...l.blueprint, camera: { ...l.blueprint.camera, ...camFix } } } : l)
        : { ...p, objects };
      return sanitizeStudio3DProject({ ...next, updatedAt: Date.now() });
    }
    default:
      return p;
  }
}

/** Aplica todas as sugestões atuais, uma a uma, re-diagnosticando entre elas. */
export function applyAllHybridFixes(projectIn: Studio3DProject): { project: Studio3DProject; applied: string[] } {
  let project = sanitizeStudio3DProject(projectIn);
  const applied: string[] = [];
  for (let round = 0; round < 4; round++) {
    const fixes = diagnoseHybridFixes(project);
    if (!fixes.length) break;
    for (const f of fixes) { project = applyHybridFix(project, f.id); applied.push(f.id); }
  }
  return { project, applied };
}

/** v293: logo na criação, antes da mensagem final — o híbrido confere a
 * cena contra o blueprint/género e corrige o que faltar (ex.: FPS sem
 * arena). Devolve os títulos corrigidos para a mensagem dizer a verdade. */
export function autocorrectSceneAtCreation(projectIn: Studio3DProject): { project: Studio3DProject; corrected: string[] } {
  const before = diagnoseHybridFixes(projectIn);
  if (!before.length) return { project: sanitizeStudio3DProject(projectIn), corrected: [] };
  const { project, applied } = applyAllHybridFixes(projectIn);
  const titles = before.filter((f) => applied.includes(f.id)).map((f) => f.title);
  return { project, corrected: [...new Set(titles)] };
}

export function validateHybridFix(): boolean {
  const base = sanitizeStudio3DProject({
    name: 'Futebol partido', durationFrames: 96, fps: 24, shading: 'solid', updatedAt: 0,
    objects: [
      { id: 'p', name: 'Jogador', kind: 'character', role: 'player', rx: 40, animation: 'none', x: 0, y: 0, z: 0 },
      { id: 'b', name: 'Bola', kind: 'cube', role: 'prop', x: 1, y: 0.3, z: -4, sx: 1, sy: 0.5, sz: 1 },
      { id: 's', name: 'Estrela', kind: 'sphere', role: 'item', x: 2, y: 1, z: -2 },
    ] as never,
    game: { ...DEFAULT_GAME3D, logic: { ...sanitizeGameLogic(undefined), blueprintSyncedFor: 'sports:sports::v321', coinsEnabled: true, gpsEnabled: true, // v294 stamp: contaminação manual pós-sync é o que o híbrido tem de apanhar (sem stamp, a ressincronização v293 limpa antes)
      systems: { ...sanitizeGameLogic(undefined).systems, ammoEnabled: true, killFeedEnabled: true, roundTimerSeconds: 60 },
      hud: { ...sanitizeGameLogic(undefined).hud, ammoEnabled: true },
      blueprint: { version: 'v286', title: 'Futebol 3D', genre: 'sports', environment: 'plains', objective: 'Golos', entities: [], systems: [], variables: {}, missingSystems: [], sources: [], attempt: 1, learnedFromPrevious: [], sceneKind: 'sports', layout: 'Campo', camera: { mode: 'behind', yaw: 0, pitch: 20, zoom: 0.5 } } } },
  } as Studio3DProject);
  const before = diagnoseHybridFixes(base).map((f) => f.id);
  const { project, applied } = applyAllHybridFixes(base);
  const after = diagnoseHybridFixes(project);
  const ball = project.objects.find((o) => /Bola/.test(o.name)); // v293 reconstrução do mapa pode trocar a bola genérica pela do género
  const logic = sanitizeGameLogic(project.game?.logic);
  // v293 FPS antigo sobre terreno genérico: diagnóstico apanha, clique constrói a arena.
  const fpsOld = sanitizeStudio3DProject({
    name: 'Shooter FPS', durationFrames: 96, fps: 24, shading: 'solid', updatedAt: 0,
    world: { enabled: true, environment: 'forest', size: 48, height: 2.2, treeDensity: 0.8, waterLevel: 0.2, seed: 7, mode: 'finite', loopLength: 48, lanes: 3, autoRunSpeed: 6, obstacleDensity: 0.5, mapName: '', mapDescription: '', biomes: [], volcano: false, ambientFx: 'auto', weather: 'clear', timeOfDay: 'day' } as never,
    objects: [
      { id: 'p', name: 'Jogador', kind: 'character', role: 'player', animation: 'idle', x: 0, y: 0, z: 0 },
      { id: 'e', name: 'Guarda inimigo', kind: 'character', role: 'enemy', animation: 'walk', behavior: 'patrol', objective: 'Patrulhar', x: 0, y: 0, z: -11.5 },
      { id: 'c', name: 'Cobertura', kind: 'cube', role: 'prop', x: -3.2, y: -0.35, z: -4.5 },
    ] as never,
    game: { ...DEFAULT_GAME3D, controlProfile: 'fps', logic: { ...sanitizeGameLogic(undefined),
      systems: { ...sanitizeGameLogic(undefined).systems, ammoEnabled: true },
      blueprint: { version: 'v292', title: 'Shooter FPS', genre: 'fps', environment: 'city', objective: 'Arena', entities: [], systems: [], variables: {}, missingSystems: [], sources: [], attempt: 1, learnedFromPrevious: [], sceneKind: 'fps', layout: 'Arena fechada', camera: { mode: 'first', yaw: 0, pitch: 0, zoom: 1 }, relevant: { ammo: true, weapons: true, health: true } } } },
  } as Studio3DProject);
  const fpsBefore = diagnoseHybridFixes(fpsOld).map((f) => f.id);
  const fpsFixed = applyHybridFix(fpsOld, 'fps-sem-arena');
  const fpsNames = fpsFixed.objects.map((o) => o.name);
  const fpsAfter = diagnoseHybridFixes(fpsFixed).map((f) => f.id);
  // v293 equivalente: futebol sem balizas/bola é apanhado e reconstruído.
  const footBp = buildGameBlueprint('cria jogo de futebol completo com equipas balizas', 'sports', 'plains', []);
  const footFull = applyBlueprintToProject(sanitizeStudio3DProject({ name: 'x', objects: [], durationFrames: 96, fps: 24, shading: 'solid', updatedAt: 0 } as Studio3DProject), footBp);
  const footBroken = { ...footFull, objects: footFull.objects.filter((o) => !/Bola|Rede|Poste|Travessão/.test(o.name)) };
  const footBefore = diagnoseHybridFixes(footBroken).map((f) => f.id);
  const footFixed = applyHybridFix(footBroken, 'genero-sem-mapa');
  const auto = autocorrectSceneAtCreation(fpsOld);
  // v314 herança: «Shooter FPS» sobre pesca + vida no HUD + árvores com
  // densidade 0 — diagnóstico nomeia, clique limpa título/menu/HUD/árvores.
  const inherited = sanitizeStudio3DProject({
    name: 'Shooter FPS', durationFrames: 96, fps: 24, shading: 'solid', updatedAt: 0,
    world: { enabled: true, environment: 'island', treeDensity: 0, timeOfDay: 'day' } as never,
    objects: [
      { id: 'p', name: 'Pescador', kind: 'character', role: 'player', animation: 'idle', x: 0, y: 0, z: 0 },
      { id: 'c', name: 'Cais de pesca', kind: 'cube', role: 'prop', x: 0, y: -0.5, z: -4 },
      { id: 'f', name: 'Peixe azul', kind: 'capsule', role: 'item', x: 2, y: -0.2, z: -7 },
      { id: 'r', name: 'Cana de pesca', kind: 'cylinder', role: 'prop', x: 0.5, y: 0.5, z: -1 },
      { id: 't', name: 'Árvore herdada', kind: 'cone', role: 'prop', x: 8, y: 0, z: -8 },
    ] as never,
    game: { ...DEFAULT_GAME3D, controlProfile: 'fishing', logic: { ...sanitizeGameLogic(undefined),
      blueprintSyncedFor: 'fishing:fishing::v321', menuTitle: 'Shooter FPS',
      hud: { ...sanitizeGameLogic(undefined).hud, healthEnabled: true },
      blueprint: { version: 'v314', title: 'Pesca na margem', genre: 'fishing', environment: 'island', objective: 'Pescar', entities: [], systems: [], variables: {}, missingSystems: [], sources: [], attempt: 1, learnedFromPrevious: [], sceneKind: 'fishing', layout: 'Cais', relevant: { health: false } } } },
  } as Studio3DProject);
  const dirtyFoot = sanitizeStudio3DProject({ ...footFull,
    world: { ...footFull.world, environment: 'forest', height: 2.2, treeDensity: 0.9, waterLevel: 0.4 } as never,
    objects: [...footFull.objects,
      { id: 'pin', name: 'Pinheiro gigante', kind: 'cone', role: 'prop', visible: true, x: 5, y: 0, z: -6 },
      { id: 'arc', name: 'Arco e flechas', kind: 'cube', role: 'prop', visible: true, x: 2, y: 0, z: -6 },
      { id: 'cub', name: 'Cubo solto', kind: 'cube', role: 'prop', visible: true, x: -2, y: 0, z: -6 }] as never });
  const dirtyBefore = diagnoseHybridFixes(dirtyFoot).map((f) => f.id);
  const dirtyFixed = applyHybridFix(dirtyFoot, 'cena-fora-do-genero');
  const inhIssues = genreInheritanceIssues(inherited);
  const inhFixed = applyHybridFix(inherited, 'heranca-genero');
  const inhLogic = sanitizeGameLogic(inhFixed.game?.logic);
  return dirtyBefore.includes('cena-fora-do-genero')
    && !dirtyFixed.objects.some((o) => /Pinheiro|Arco|Cubo solto/.test(o.name))
    && dirtyFixed.objects.some((o) => o.name === 'Bola de futebol')
    && normalizeWorld3D(dirtyFixed.world).treeDensity === 0 && normalizeWorld3D(dirtyFixed.world).height === 0
    && inhIssues.length >= 3 && diagnoseHybridFixes(inherited).some((f) => f.id === 'heranca-genero')
    && inhFixed.name === 'Pesca na margem' && inhLogic.menuTitle === 'Pesca na margem'
    && inhLogic.hud.healthEnabled === false
    && !inhFixed.objects.some((o) => /arvore/i.test(norm(o.name)))
    && genreInheritanceIssues(inhFixed).length === 0
    && fpsBefore.includes('fps-sem-arena') && !fpsAfter.includes('fps-sem-arena')
    && fpsNames.includes('Chão da arena FPS') && fpsNames.filter((n) => /^Parede .* da arena$/.test(n)).length === 4
    && fpsNames.includes('Spawn do jogador') && normalizeWorld3D(fpsFixed.world).environment === 'arena'
    && normalizeWorld3D(fpsFixed.world).treeDensity === 0 && new Set(fpsNames).size === fpsNames.length
    && footBefore.includes('genero-sem-mapa')
    && footFixed.objects.some((o) => o.name === 'Bola de futebol') && footFixed.objects.some((o) => /Rede ataque/.test(o.name))
    && auto.corrected.length >= 1 && !diagnoseHybridFixes(auto.project).some((f) => f.id === 'fps-sem-arena')
    && before.includes('sistemas-outro-genero') && before.includes('bola-redonda')
    && before.includes('futebol-base') && before.includes('camara-enquadramento')
    && applied.length >= 5 && after.length === 0
    && ball?.kind === 'sphere' && ball.sx === ball.sy && ball.sy === ball.sz
    && logic.systems.roundTimerSeconds === 180 && !logic.systems.ammoEnabled && !logic.coinsEnabled
    && !project.objects.some((o) => o.name === 'Estrela');
}
