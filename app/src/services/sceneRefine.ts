// v313 refinamentos por chat aplicam À CENA (teste browser 2026-12-16):
// «põe pôr do sol», «2.ª caixa de munições», «bancadas no estádio»,
// «peixe dourado», «liga HUD de munições» caíam em rotas genéricas que só
// guardavam lógica e diziam feito sem mudar objetos/HUD. Aqui cada
// refinamento reconhecido muda objetos/mundo/HUD de verdade e devolve a
// lista do que mudou; o que não se sabe fazer devolve ok=false honesto.
import { normText } from './chatGalleryTasks';
import {
  makeObject3D, sanitizeGameLogic, sanitizeStudio3DProject,
  type Object3D, type Studio3DProject,
} from './studio3d';
import { normalizeWorld3D } from './terrain3d';
import { applyHybridFix, diagnoseHybridFixes } from './hybridFix'; // v327 correção visual aplica à cena

export interface RefineResult {
  ok: boolean;
  project: Studio3DProject;
  changes: string[];
  /** Preenchido quando ok=false: porque não aplicou (nunca fingir feito). */
  reason?: string;
}

const EDIT_VERB = /\b(poe|mete|coloca|adiciona|acrescenta|cria|faz|liga|desliga|tira|remove|apaga|muda|troca|quero|preciso|corrige|ajusta|aumenta|diminui|mais|outra|outro|segunda|segundo)\b/;
// Coisas concretas que um refinamento pode pedir à cena aberta.
const REFINE_TOPIC = /\b(placa verde|sinal verde|vista tapada|tapa a vista|personagem grande|personagem gigante|cavaleiro|capacete|moedas invisiveis|iman|foguete|perseguidor|placas de vida|nome e vida|rival fora|camara|enquadramento|por do sol|entardecer|sunset|noite|amanhecer|dia claro|caixa de municoes|municoes|bancadas?|arquibancadas?|peixe dourado|peixes|hud|arvores?|coracoes|vida no hud|kit de vida|caixa de vida|cobertura|barril|caixa|cone|bandeira|banco|tocha|cartaz|placar|baliza|rede|comboio|carro|loja|semaforo|peao|peoes|inimigos?|moedas?|estrelas?|checkpoint|meta)\b/;

/** É um refinamento do jogo aberto (não criação de jogo novo)? */
export function isSceneRefinement(raw: string): boolean {
  const t = normText(String(raw || ''));
  if (!t || /^\/?feedback\b/.test(t)) return false;
  if (/\b(cria|faz|gera)\b[^.]{0,24}\b(jogo|subway|futebol|pesca|minecraft|fps|shooter|luta|kart|plataformas?|cidade)\b/.test(t)
    && !/\b(corrige|ajusta|neste jogo|no jogo aberto|aqui)\b/.test(t)) return false; // criação vence
  return EDIT_VERB.test(t) && REFINE_TOPIC.test(t);
}

function prop(name: string, color: string, x: number, y: number, z: number,
  sx: number, sy: number, sz: number, collection: string, objective: string,
  kind: Object3D['kind'] = 'cube', material?: Object3D['material']): Object3D {
  const o = makeObject3D(kind, name, color);
  o.role = 'prop'; o.collection = collection; o.x = x; o.y = y; o.z = z;
  o.sx = sx; o.sy = sy; o.sz = sz; o.animation = 'none'; o.objective = objective;
  if (material) o.material = material;
  return o;
}

/**
 * Aplica o refinamento ao projeto aberto. Devolve mudanças reais
 * (objetos/mundo/HUD) ou ok=false com o motivo — nunca «feito» sem mudar.
 */
export function applySceneRefinement(projectIn: Studio3DProject, raw: string): RefineResult {
  const project = sanitizeStudio3DProject(projectIn);
  const t = normText(String(raw || ''));
  const logic = sanitizeGameLogic(project.game?.logic);
  const genre = normText(logic.blueprint?.genre || '');
  const world = normalizeWorld3D(project.world);
  const player = project.objects.find((o) => o.role === 'player');
  const px = player?.x ?? 0; const pz = player?.z ?? 0;
  const changes: string[] = [];
  let objects = [...project.objects];
  let nextWorld = world;
  let nextLogic = logic;
  const countNamed = (re: RegExp) => objects.filter((o) => re.test(normText(o.name))).length;
  const add = (o: Object3D, note: string) => {
    if (objects.length >= 160) return false;
    objects = [...objects, o]; changes.push(note); return true;
  };

  // v327 correção visual (placa verde/personagem grande/moedas/placas/
  // rival/câmara): aplica o fix híbrido à cena e diz o que mudou —
  // nunca «feito» com a cena igual.
  if (/placa verde|sinal verde|vista tapada|tapa a vista|personagem (grande|gigante)|cavaleiro|capacete|moedas invisiveis|iman|foguete|perseguidor|placas de vida|nome e vida|rival fora|camara|enquadramento/.test(t)) {
    const beforeIds = diagnoseHybridFixes(project).map((f) => f.id);
    const fixed = applyHybridFix(project, 'vista-tapada-escala-placas');
    const changed = JSON.stringify(fixed.objects) !== JSON.stringify(project.objects)
      || JSON.stringify(fixed.game?.logic) !== JSON.stringify(project.game?.logic);
    if (changed) {
      objects = fixed.objects; nextLogic = sanitizeGameLogic(fixed.game?.logic);
      changes.push('👁️ vista destapada: sinais nas paredes laterais, personagem do género à escala humana, moedas/íman/foguete nos primeiros metros, perseguidor visível e câmara do género (luta lateral com os dois lutadores)');
      if (/placas de vida|nome e vida/.test(t)) { nextLogic = { ...nextLogic, nameplates: true }; changes.push('🏷️ placas de nome+vida dos inimigos ligadas e projetadas da câmara real'); }
    } else if (!beforeIds.includes('vista-tapada-escala-placas')) {
      changes.push('👁️ já estava enquadrado: sem sinal sobre as vias, personagem à escala humana e câmara do género — nada para mudar na cena');
      if (/placas de vida|nome e vida/.test(t)) { nextLogic = { ...nextLogic, nameplates: true }; changes.push('🏷️ placas de nome+vida ligadas'); }
    }
  }

  // --- hora do dia: pôr do sol / noite / dia entram no mundo -----------
  if (/por do sol|entardecer|sunset/.test(t) && !/sem por do sol|tira o por do sol/.test(t)) {
    if (nextWorld.timeOfDay !== 'sunset') { nextWorld = { ...nextWorld, timeOfDay: 'sunset' }; changes.push('🌇 pôr do sol ligado no mundo (céu/luz dourados)'); }
    else changes.push('🌇 já estava pôr do sol');
  } else if (/\bnoite\b|escuro|escura/.test(t) && EDIT_VERB.test(t) && !/sem noite|tira a noite/.test(t)) {
    if (nextWorld.timeOfDay !== 'night') { nextWorld = { ...nextWorld, timeOfDay: 'night' }; changes.push('🌙 noite ligada no mundo'); }
  } else if (/dia claro|de dia|amanhecer|manha\b/.test(t)) {
    if (nextWorld.timeOfDay !== 'day') { nextWorld = { ...nextWorld, timeOfDay: 'day' }; changes.push('☀️ dia claro ligado no mundo'); }
  }

  // --- caixa de munições (2.ª incluída) + HUD de munições --------------
  if (/caixa de municoes|caixa de balas/.test(t) && !/tira|remove|apaga|sem caixa/.test(t)) {
    const n = countNamed(/caixa de municoes/) + 1;
    const side = n % 2 === 0 ? -1 : 1;
    add(prop(`Caixa de munições ${n}`, '#365314', px + side * (4 + n), -0.55, pz - 6 - n, 0.9, 0.6, 0.9,
      'Jogo · Itens', 'Recarrega munições ao passar por cima', 'cube', 'metal'),
      `📦 caixa de munições ${n} colocada na cena (agora são ${n})`);
    nextLogic = { ...nextLogic, systems: { ...nextLogic.systems, ammoEnabled: true },
      hud: { ...nextLogic.hud, ammoEnabled: true } };
    changes.push('munições ligadas (sistema + HUD)');
  }
  if (/hud[^.]{0,24}municoes|municoes[^.]{0,24}(hud|ecra|mostra)/.test(t)) {
    const off = /tira|remove|esconde|desliga|sem /.test(t);
    nextLogic = { ...nextLogic, hud: { ...nextLogic.hud, ammoEnabled: !off },
      systems: { ...nextLogic.systems, ammoEnabled: off ? nextLogic.systems.ammoEnabled : true } };
    changes.push(off ? 'HUD de munições desligado' : '🎯 HUD de munições ligado (carregador/reserva visíveis)');
  }

  // --- bancadas do estádio ---------------------------------------------
  if (/bancadas?|arquibancadas?|estadio/.test(t) && !/tira|remove|apaga|sem bancada/.test(t)) {
    if (!objects.some((o) => /bancada/.test(normText(o.name)))) {
      for (const side of [-1, 1]) {
        for (let row = 0; row < 3; row++) {
          add(prop(`Bancada ${side < 0 ? 'oeste' : 'este'} fila ${row + 1}`, row % 2 ? '#1d4ed8' : '#2563eb',
            side * (16 + row * 1.6), 0.4 + row * 0.9, 0, 1.4, 0.8, 30,
            'Jogo · Estádio', 'Bancadas do estádio com público', 'cube', 'concrete'),
            row === 0 && side === -1 ? '🏟️ bancadas do estádio colocadas dos dois lados do campo (3 filas)' : '');
        }
      }
      changes.push('público nas bancadas (som de multidão do género mantém-se)');
    } else changes.push('🏟️ as bancadas já estavam na cena');
  }

  // --- peixe dourado ----------------------------------------------------
  if (/peixe dourado|peixe de ouro|peixe raro/.test(t) && !/tira|remove|apaga/.test(t)) {
    if (!objects.some((o) => /peixe dourado/.test(normText(o.name)))) {
      const fish = prop('Peixe dourado raro', '#facc15', px + 3, -0.2, pz - 7, 0.9, 0.35, 0.3,
        'Jogo · Pesca', 'Peixe raro: vale muitos pontos ao pescar', 'capsule', 'metal');
      fish.role = 'item'; fish.animation = 'swim'; fish.emissive = 0.7; fish.metallic = 0.9;
      add(fish, '🐠 peixe dourado raro colocado na água (brilha, vale muitos pontos)');
    } else changes.push('🐠 o peixe dourado já estava na cena');
  }

  // --- negacões explícitas mandam sempre --------------------------------
  if (/sem arvores|tira as arvores|remove as arvores|sem arvore/.test(t)) {
    const before = objects.length;
    objects = objects.filter((o) => !/arvore|pinheiro|palmeira/.test(normText(o.name)));
    nextWorld = { ...nextWorld, treeDensity: 0 };
    changes.push(`🌳 árvores removidas (${before - objects.length} objetos) e densidade de árvores a 0 — o painel e a cena concordam`);
  }
  if (/sem vida|sem coracoes|tira a vida|tira os coracoes|sem barra de vida/.test(t)) {
    nextLogic = { ...nextLogic, hud: { ...nextLogic.hud, healthEnabled: false } };
    changes.push('❤️ vida/corações fora do HUD, como pediste (não regressa por herança)');
  }
  if (/sem municoes|tira as municoes/.test(t) && !/caixa/.test(t)) {
    nextLogic = { ...nextLogic, hud: { ...nextLogic.hud, ammoEnabled: false },
      systems: { ...nextLogic.systems, ammoEnabled: false } };
    changes.push('munições desligadas (sistema + HUD)');
  }

  // --- props genéricos nomeados -----------------------------------------
  const generic: Array<[RegExp, string, string, number, number, number]> = [
    [/\bbarril\b/, 'Barril', '#b45309', 0.7, 1, 0.7],
    [/\bcone\b/, 'Cone de trânsito', '#f97316', 0.5, 0.8, 0.5],
    [/\bbandeira\b/, 'Bandeira', '#dc2626', 0.15, 2.2, 0.15],
    [/\btocha\b/, 'Tocha', '#f59e0b', 0.25, 1.4, 0.25],
    [/\bcartaz\b/, 'Cartaz', '#7c3aed', 1.6, 1.1, 0.15],
    [/\bcobertura\b/, 'Cobertura', '#78716c', 2.2, 1.1, 0.6],
    [/\bkit de vida\b|\bcaixa de vida\b/, 'Kit de vida', '#dc2626', 0.8, 0.5, 0.8],
  ];
  for (const [re, name, color, sx, sy, sz] of generic) {
    if (re.test(t) && EDIT_VERB.test(t) && !/tira|remove|apaga|sem /.test(t)
      && !/caixa de municoes|bancada|peixe/.test(t)) {
      const n = countNamed(new RegExp(normText(name))) + 1;
      add(prop(n > 1 ? `${name} ${n}` : name, color, px + 3.5, -0.4, pz - 4.5, sx, sy, sz,
        'Jogo · Cenário', `${name} colocado pelo chat`, 'cube', 'concrete'),
        `🧱 ${name} colocado na cena`);
    }
  }

  const real = changes.filter(Boolean);
  if (!real.length) {
    return { ok: false, project: projectIn, changes: [],
      reason: `Não consegui aplicar isso à cena do jogo aberto (${project.name}${genre ? `, género ${genre}` : ''}) — não vou dizer que fiz sem mudar nada. Pede de forma concreta (ex.: «põe pôr do sol», «adiciona outra caixa de munições», «mete bancadas no estádio», «peixe dourado», «liga o HUD de munições», «tira as árvores») ou pede um jogo novo se é outro género.` };
  }
  const next: Studio3DProject = sanitizeStudio3DProject({
    ...project, objects, world: nextWorld,
    game: { ...(project.game || {}), logic: sanitizeGameLogic(nextLogic) } as Studio3DProject['game'],
    updatedAt: Date.now(),
  });
  return { ok: true, project: next, changes: real };
}

export function validateSceneRefine(): boolean {
  const base = sanitizeStudio3DProject({
    name: 'Futebol em campo de relva', durationFrames: 96, fps: 24, shading: 'solid', updatedAt: 0,
    objects: [
      { id: 'p', name: 'Jogador', kind: 'character', role: 'player', x: 0, y: 0, z: 6 },
      { id: 'b', name: 'Bola de futebol', kind: 'ball', role: 'item', x: 0, y: 0, z: 0 },
      { id: 't', name: 'Árvore do parque', kind: 'cone', role: 'prop', x: 8, y: 0, z: -8 },
    ] as never,
    world: { enabled: true, environment: 'plains', timeOfDay: 'day', treeDensity: 0.4 } as never,
    game: { logic: { blueprint: { genre: 'sports', title: 'Futebol em campo de relva' },
      hud: { healthEnabled: true, ammoEnabled: false } } } as never,
  });
  const sunset = applySceneRefinement(base, 'põe pôr do sol neste jogo');
  const stands = applySceneRefinement(base, 'mete bancadas no estádio');
  const golden = applySceneRefinement(base, 'adiciona um peixe dourado');
  const ammo1 = applySceneRefinement(base, 'adiciona uma caixa de munições');
  const ammo2 = applySceneRefinement(ammo1.project, 'põe outra caixa de munições');
  const hud = applySceneRefinement(base, 'liga o HUD de munições');
  const noTrees = applySceneRefinement(base, 'tira as árvores');
  const noHealth = applySceneRefinement(base, 'sem vida nem corações no HUD');
  const honest = applySceneRefinement(base, 'faz uma coisa qualquer gira');
  const visual = applySceneRefinement(base, 'corrige a placa verde que tapa a vista e o personagem gigante');
  return isSceneRefinement('põe pôr do sol') && !isSceneRefinement('cria um jogo de futebol')
    && sunset.ok && sunset.project.world?.timeOfDay === 'sunset'
    && stands.ok && stands.project.objects.filter((o) => /bancada/i.test(o.name)).length >= 6
    && golden.ok && golden.project.objects.some((o) => /peixe dourado/i.test(o.name))
    && ammo1.ok && ammo2.ok
    && ammo2.project.objects.filter((o) => /caixa de muni/i.test(o.name)).length === 2
    && sanitizeGameLogic(ammo2.project.game?.logic).hud.ammoEnabled === true
    && hud.ok && sanitizeGameLogic(hud.project.game?.logic).hud.ammoEnabled === true
    && noTrees.ok && !noTrees.project.objects.some((o) => /arvore/i.test(normText(o.name)))
    && (noTrees.project.world?.treeDensity ?? 1) === 0
    && noHealth.ok && sanitizeGameLogic(noHealth.project.game?.logic).hud.healthEnabled === false
    && !honest.ok && !!honest.reason && visual.ok && visual.changes.length >= 1; // v327 correção visual muda/diz
}
