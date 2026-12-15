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

export const hybridFixVersion = 'hibrido-triplo-minecraft-futebol-shooter-v292'; // v292 triplo legítimo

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

/** Diagnóstico híbrido: visual (cena) × código (config/lógica do género). */
export function diagnoseHybridFixes(projectIn: Studio3DProject): HybridFixSuggestion[] {
  const p = sanitizeStudio3DProject(projectIn);
  const logic = sanitizeGameLogic(p.game?.logic);
  const { genre, sceneKind, variant } = genreOf(p);
  const out: HybridFixSuggestion[] = [];
  const player = p.objects.find((o) => o.role === 'player');
  const push = (s: HybridFixSuggestion) => { if (!out.some((x) => x.id === s.id)) out.push(s); };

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
    const close = p.objects.filter((o) => o.role === 'enemy' && o.visible && Math.hypot(o.x - player.x, (o.z || 0) - (player.z || 0)) < 8);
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
  if (['sports', 'fishing', 'racing'].includes(genre)) {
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
  return out.sort((a, b) => order[a.severity] - order[b.severity]).slice(0, 8);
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
    case 'sistemas-outro-genero':
      return withLogic(p, (l) => ({ ...l, coverEnabled: false, hud: { ...l.hud, ammoEnabled: false },
        systems: { ...l.systems, ammoEnabled: false, inventoryEnabled: ['sandbox','adventure','simulation','survival'].includes(genre) ? l.systems.inventoryEnabled : false, killFeedEnabled: false, spectatorEnabled: false, spectatorOnDeath: false, teamsEnabled: genre === 'sandbox' && l.blueprint?.variant !== 'sandbox-football' && l.blueprint?.variant !== 'sandbox-football-shooter' ? false : l.systems.teamsEnabled, scoreboardEnabled: genre === 'sandbox' && l.blueprint?.variant !== 'sandbox-football' && l.blueprint?.variant !== 'sandbox-football-shooter' ? false : l.systems.scoreboardEnabled } })); // v288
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
    case 'animacao-extrema': {
      const objects = p.objects.map((o) => ({ ...o, animSpeed: Math.min(o.animSpeed, 1.6), animAmp: Math.min(o.animAmp, 1.4) }));
      return { ...p, objects, updatedAt: Date.now() };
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

export function validateHybridFix(): boolean {
  const base = sanitizeStudio3DProject({
    name: 'Futebol partido', durationFrames: 96, fps: 24, shading: 'solid', updatedAt: 0,
    objects: [
      { id: 'p', name: 'Jogador', kind: 'character', role: 'player', rx: 40, animation: 'none', x: 0, y: 0, z: 0 },
      { id: 'b', name: 'Bola', kind: 'cube', role: 'prop', x: 1, y: 0.3, z: -4, sx: 1, sy: 0.5, sz: 1 },
      { id: 's', name: 'Estrela', kind: 'sphere', role: 'item', x: 2, y: 1, z: -2 },
    ] as never,
    game: { ...DEFAULT_GAME3D, logic: { ...sanitizeGameLogic(undefined), coinsEnabled: true, gpsEnabled: true,
      systems: { ...sanitizeGameLogic(undefined).systems, ammoEnabled: true, killFeedEnabled: true, roundTimerSeconds: 60 },
      hud: { ...sanitizeGameLogic(undefined).hud, ammoEnabled: true },
      blueprint: { version: 'v286', title: 'Futebol 3D', genre: 'sports', environment: 'plains', objective: 'Golos', entities: [], systems: [], variables: {}, missingSystems: [], sources: [], attempt: 1, learnedFromPrevious: [], sceneKind: 'sports', layout: 'Campo', camera: { mode: 'behind', yaw: 0, pitch: 20, zoom: 0.5 } } } },
  } as Studio3DProject);
  const before = diagnoseHybridFixes(base).map((f) => f.id);
  const { project, applied } = applyAllHybridFixes(base);
  const after = diagnoseHybridFixes(project);
  const ball = project.objects.find((o) => o.name === 'Bola');
  const logic = sanitizeGameLogic(project.game?.logic);
  return before.includes('sistemas-outro-genero') && before.includes('bola-redonda')
    && before.includes('futebol-base') && before.includes('camara-enquadramento')
    && applied.length >= 5 && after.length === 0
    && ball?.kind === 'sphere' && ball.sx === ball.sy && ball.sy === ball.sz
    && logic.systems.roundTimerSeconds === 180 && !logic.systems.ammoEnabled && !logic.coinsEnabled
    && !project.objects.some((o) => o.name === 'Estrela');
}
