// v354 ORÇAMENTO DE CENA PARA TELEMÓVEL (teste v349-v352): cenas com
// 75k-162k triângulos faziam o Jogar cair o browser. Cada género tem um
// teto de triângulos/objetos; acima do teto a redução é automática e
// leve (terreno/água menos segmentados, menos decoração instanciada,
// DPR e sombras menores, GLB pesado só no jogador e poucos atores — os
// restantes ficam personagem leve animado). Nada é apagado do projeto:
// o orçamento manda só no render, nunca nas funções nem nos objetos.
export const sceneBudgetVersion = 'orcamento-cena-telemovel-v354';

export interface BudgetObject {
  id?: string; name?: string; kind?: string; role?: string; visible?: boolean;
  glb?: { triangleCount?: number } | null;
}

/** Teto de triângulos por género no telemóvel (render, não projeto). */
export function triangleBudgetFor(genre: string, sceneKind = ''): number {
  const g = String(genre || '').toLowerCase(); const sk = String(sceneKind || '').toLowerCase();
  if (sk.startsWith('endless-metro')) return 55000;
  if (g === 'sports') return 60000;
  if (g === 'sandbox') return 60000;
  if (g === 'city') return 65000;
  if (g === 'fps' || g === 'survival' || g === 'fighting') return 60000;
  return 60000;
}
/** Teto de objetos desenhados por género (essenciais nunca cortados). */
export function objectBudgetFor(genre: string, sceneKind = ''): number {
  const sk = String(sceneKind || '').toLowerCase();
  if (sk.startsWith('endless-metro')) return 150;
  if (String(genre).toLowerCase() === 'city') return 160;
  return 140;
}

/** Estimativa honesta de triângulos de um objeto da cena. */
export function estimateObjectTriangles(o: BudgetObject): number {
  if (o.visible === false) return 0;
  const glbTris = o.glb?.triangleCount;
  if (o.kind === 'glb') return Math.max(800, Math.min(40000, glbTris || 12000));
  switch (o.kind) {
    case 'character': return 4500; // personagem procedural com partes suaves
    case 'vehicle': return 3500;
    case 'animal': return 3000;
    case 'sphere': case 'ball': return 900;
    case 'capsule': return 700;
    case 'cylinder': case 'cone': return 350;
    case 'house': return 1200;
    case 'traffic-light': return 600;
    case 'sprite': case 'plane': return 2;
    default: return 60; // cubos/blocos/linhas
  }
}
export function estimateSceneTriangles(objects: BudgetObject[], grid = 84, trees = 150, waterSeg = 72): number {
  const objs = objects.reduce((sum, o) => sum + estimateObjectTriangles(o), 0);
  return objs + grid * grid * 2 + waterSeg * waterSeg * 2 + trees * 140;
}

export interface PhoneScenePlan {
  budget: number; estimated: number; reduced: boolean;
  grid: number; waterSeg: number; trees: number; dpr: number;
  shadowMap: number; decorCastShadow: boolean;
  maxGlbActors: number; maxRenderObjects: number;
}

/**
 * Plano de render para telemóvel: se a estimativa passa o teto do
 * género, reduz terreno/água/decoração/DPR/sombras e limita GLB
 * pesado ao jogador + poucos atores. Abaixo do teto, nada muda.
 */
export function phoneScenePlan(
  genre: string, sceneKind: string, objects: BudgetObject[],
  quality: { grid: number; trees: number; dpr: number },
): PhoneScenePlan {
  const budget = triangleBudgetFor(genre, sceneKind);
  const estimated = estimateSceneTriangles(objects, quality.grid, quality.trees);
  const over = estimated > budget;
  const heavy = estimated > budget * 1.6;
  return {
    budget, estimated, reduced: over,
    grid: over ? Math.min(quality.grid, heavy ? 40 : 48) : quality.grid,
    waterSeg: over ? (heavy ? 16 : 24) : 72,
    trees: over ? Math.min(quality.trees, heavy ? 24 : 40) : quality.trees,
    dpr: over ? Math.min(quality.dpr, heavy ? 1 : 1.25) : quality.dpr,
    shadowMap: over ? 1024 : 2048,
    decorCastShadow: !over,
    maxGlbActors: over ? (heavy ? 3 : 5) : 99,
    maxRenderObjects: objectBudgetFor(genre, sceneKind),
  };
}

/** Essencial nunca cortado do render/outliner: jogador, bola, balizas,
 * equipas, guarda-redes, itens do género e atores. */
export function isEssentialSceneObject(o: BudgetObject): boolean {
  if (o.role === 'player' || o.role === 'npc' || o.role === 'enemy' || o.role === 'item') return true;
  return /baliza|rede (ataque|defesa)|bola|companheiro|adversario|guarda-redes|poste|travessao|comboio|perseguidor|monstro|rival|base a defender/i
    .test(String(o.name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
}
/** Ao truncar (limite de objetos), essenciais primeiro — a baliza de
 * defesa e os companheiros nunca desaparecem do outliner. */
export function prioritizeEssentialObjects<T extends BudgetObject>(objects: T[]): T[] {
  const essential = objects.filter(isEssentialSceneObject);
  const rest = objects.filter((o) => !isEssentialSceneObject(o));
  return [...essential, ...rest];
}
/** Objetos a desenhar: essenciais + restantes até ao teto do género. */
export function renderObjectsFor<T extends BudgetObject>(objects: T[], genre: string, sceneKind = ''): T[] {
  const cap = objectBudgetFor(genre, sceneKind);
  if (objects.length <= cap) return objects;
  const keep = new Set(prioritizeEssentialObjects(objects).slice(0, cap).map((o) => o.id));
  return objects.filter((o) => keep.has(o.id));
}

export const SCENE_BUDGET_KNOWLEDGE = 'ORCAMENTO CENA TELEMOVEL v354 (orcamento-cena-telemovel-v354): cada genero tem teto de triangulos/objetos no render do telemovel (55-65k); acima do teto reducao automatica leve — terreno/agua menos segmentados, menos decoracao, DPR/sombras menores, GLB pesado so jogador e poucos atores, restantes personagem leve animado; nada apagado do projeto nem funcoes retiradas; essenciais (jogador/bola/balizas/equipas/guarda-redes) nunca cortados do render nem do outliner.';

export function validateSceneBudget(): boolean {
  const football: BudgetObject[] = [
    { id: 'p', name: 'Jogador', role: 'player', kind: 'glb', glb: { triangleCount: 18000 } },
    ...Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, name: i < 5 ? `Companheiro ${i}` : `Adversário ${i}`, role: i < 5 ? 'npc' : 'enemy', kind: 'character' })),
    { id: 'bola', name: 'Bola de futebol', role: 'item', kind: 'ball' },
    { id: 'rd', name: 'Rede defesa', kind: 'cube' },
    ...Array.from({ length: 160 }, (_, i) => ({ id: `d${i}`, name: `Decor ${i}`, kind: 'sphere' })),
  ];
  const plan = phoneScenePlan('sports', 'sports', football, { grid: 84, trees: 150, dpr: 1.75 });
  const light = phoneScenePlan('fishing', 'fishing',
    [{ id: 'p', name: 'Jogador', role: 'player', kind: 'glb', glb: { triangleCount: 9000 } }],
    { grid: 52, trees: 70, dpr: 1.25 });
  const rendered = renderObjectsFor(football, 'sports', 'sports');
  const prioritized = prioritizeEssentialObjects(football).slice(0, 20).map((o) => o.id);
  return plan.budget === 60000 && plan.reduced && plan.grid <= 48 && plan.waterSeg <= 24
    && plan.trees <= 40 && plan.dpr <= 1.25 && plan.shadowMap === 1024 && !plan.decorCastShadow
    && plan.maxGlbActors <= 5 && plan.estimated > plan.budget
    && !light.reduced && light.grid === 52 && light.maxGlbActors === 99
    && rendered.length <= 140 && rendered.some((o) => o.id === 'rd') && rendered.some((o) => o.id === 'bola')
    && prioritized.includes('rd') && prioritized.includes('p')
    && triangleBudgetFor('endless', 'endless-metro') === 55000
    && estimateObjectTriangles({ kind: 'cube' }) < estimateObjectTriangles({ kind: 'character' });
}
