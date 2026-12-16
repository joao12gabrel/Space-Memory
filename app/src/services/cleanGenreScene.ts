// v352 CENA LIMPA POR GÉNERO (capturas do Joao 2026-12-16 v349):
// Futebol 3D com floresta de pinheiros dentro do campo, personagem com
// arco/armas, cubos soltos e linhas partidas; Voxel com coisas que não
// deviam estar. Regra: cada jogo só mostra o que pertence ao género —
// futebol é campo de futebol, Voxel é personagem + mapa de blocos + o
// que foi pedido. Nada herdado nem não pedido a aparecer na cena.
// Híbridos explícitos (Minecraft+futebol, Subway+tiros, triplo) mantêm
// as partes dos géneros pedidos.
export const cleanGenreSceneVersion = 'cena-limpa-genero-v352';

const norm = (s: string) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export interface CleanSceneObject {
  id: string; name: string; kind?: string; role?: string; visible?: boolean;
  accessory?: string;
}
export interface ForeignSceneObject { id: string; name: string; reason: string }

/** Mundo procedural limpo: sem floresta/colinas/água herdadas onde o
 * género é um mapa próprio (campo, ringue, arena, túnel, blocos). */
export function cleanWorldPatch(genre: string, sceneKind = '', variant = ''): Record<string, unknown> {
  const g = norm(genre); const sk = norm(sceneKind); const v = norm(variant);
  const flat = { height: 0, treeDensity: 0, waterLevel: -1, ambientFx: 'off', volcano: false };
  if (g === 'sports' && !v.startsWith('sandbox')) return { ...flat, environment: 'plains' }; // campo plano: linhas inteiras, sem pinheiros
  if (g === 'sandbox' || sk.startsWith('sandbox')) return { ...flat, environment: 'plains' }; // blocos são os objetos; sem árvores procedurais por cima
  if (['fps', 'survival', 'fighting', 'horror', 'hide', 'puzzle', 'tower', 'racing', 'endless'].includes(g) || sk.startsWith('endless-metro'))
    return flat;
  if (g === 'fishing' || sk === 'fishing') return { height: 0.35, treeDensity: 0.15, waterLevel: 0.3, volcano: false };
  if (g === 'platform') return { height: 0.5, treeDensity: 0, waterLevel: -1, volcano: false }; // árvores são objetos da cena
  return {};
}

/** Divergências do mundo procedural face ao género (floresta no campo…). */
export function cleanWorldIssues(
  world: { treeDensity?: number; height?: number; waterLevel?: number } | undefined,
  genre: string, sceneKind = '', variant = '',
): string[] {
  if (!world) return [];
  const patch = cleanWorldPatch(genre, sceneKind, variant);
  const issues: string[] = [];
  if (patch.treeDensity === 0 && (world.treeDensity || 0) > 0)
    issues.push(`floresta procedural (densidade ${world.treeDensity}) num mapa que não é floresta`);
  if (patch.height === 0 && (world.height || 0) > 0.05)
    issues.push(`terreno com relevo ${world.height} a partir as linhas/chão do género`);
  if (patch.waterLevel === -1 && (world.waterLevel ?? -1) > -0.5)
    issues.push('água herdada num mapa seco do género');
  return issues;
}

const WEAPONS = /arma|pistola|rifle|shotgun|espingarda|arco|espada|adaga|escudo|municoes|granada|machado|cajado/;
const TREES = /arvore|pinheiro|palmeira|floresta/;
const FOOTBALL = /baliza|rede (ataque|defesa)|bola de futebol|placar do campo|linha de meio-campo|circulo central|guarda-redes|companheiro|adversario/;
const TRAIN = /comboio|carril|tunel|metro/;
const FISHING = /cais|peixe|cana de pesca|boia/;
const RING = /ringue|corda (fundo|esquerda|direita)|lona do ringue/;
const TOWER = /torre (rapida|forte|de gelo)|caminho dos monstros|base a defender/;
const COINS = /^moeda|power-up|iman|foguete|jetpack|hoverboard|prancha do endless/;
const BLOCKS = /bloco de|mesa de crafting|bau de blocos|tronco voxel|copa voxel/;
const MONSTER = /monstro|inimigo shooter|zombie|zumbi|creeper/;
const LOOSE = /^(cubo|caixa|bloco)( solto| generico)?( \d+)?$|cubo solto|caixa solta/;

/** Objetos visíveis que não pertencem ao género (herdados/não pedidos). */
export function foreignSceneObjects(
  objects: CleanSceneObject[], genre: string, sceneKind = '', variant = '',
): ForeignSceneObject[] {
  const g = norm(genre); const sk = norm(sceneKind); const v = norm(variant);
  if (!g && !sk) return [];
  const hybridFootball = v === 'sandbox-football' || v === 'sandbox-football-shooter';
  const hybridShooter = v === 'sandbox-football-shooter' || sk === 'endless-metro-shooter';
  const combat = ['fps', 'survival', 'fighting', 'horror', 'tower'].includes(g) || hybridShooter;
  const out: ForeignSceneObject[] = [];
  for (const o of objects) {
    if (o.visible === false || o.role === 'player') continue;
    const n = norm(o.name);
    const bad = (reason: string) => out.push({ id: o.id, name: o.name, reason });
    if (g === 'sports' && !hybridFootball) {
      if (TREES.test(n)) bad('árvore dentro do campo de futebol');
      else if (WEAPONS.test(n)) bad('arma num jogo de futebol');
      else if (BLOCKS.test(n) || LOOSE.test(n)) bad('bloco/cubo solto no campo');
      else if (TRAIN.test(n) || FISHING.test(n) || RING.test(n) || TOWER.test(n) || COINS.test(n) || MONSTER.test(n))
        bad('objeto de outro género no campo');
      else if (o.kind === 'vehicle' || o.kind === 'animal') bad('veículo/animal no campo');
      continue;
    }
    if (g === 'sandbox' || sk.startsWith('sandbox')) {
      // v354 cena pacífica: sem inimigos nem estrela/objetivo genérico
      if (!/monsters|castelo/.test(v) && !hybridShooter && (o.role === 'enemy' || /^inimigo\b/.test(n) || /^(objetivo|estrela generica|estrela)$/.test(n)))
        bad('inimigo/estrela genérica numa cena voxel pacífica (só se pedido)');
      else if (!hybridFootball && FOOTBALL.test(n)) bad('futebol num Voxel puro (só se pedido)');
      else if (!hybridShooter && (WEAPONS.test(n) || /inimigo shooter|arena shooter|cobertura arena/.test(n)))
        bad('tiros num Voxel puro (só se pedido)');
      else if (!/monsters|castelo/.test(v) && MONSTER.test(n) && !hybridShooter)
        bad('monstro não pedido no Voxel');
      else if (TRAIN.test(n) || FISHING.test(n) || RING.test(n) || TOWER.test(n) || COINS.test(n))
        bad('objeto de outro género no Voxel');
      else if (TREES.test(n) && !/tronco voxel|copa voxel/.test(n))
        bad('árvore procedural/cone no Voxel (árvore voxel é tronco+copa em blocos)');
      continue;
    }
    if (!combat && WEAPONS.test(n) && g !== 'adventure') { bad(`arma num jogo ${g} sem combate`); continue; }
    if (g !== 'sports' && !hybridFootball && FOOTBALL.test(n) && !/bola/.test(n)) { bad(`futebol num jogo ${g}`); continue; }
    if (g === 'fishing' && (o.role === 'enemy' || TRAIN.test(n) || RING.test(n) || TOWER.test(n) || COINS.test(n) || MONSTER.test(n))) { bad('inimigo/objeto de outro género na pesca pacífica'); continue; }
    if ((g === 'endless' || sk.startsWith('endless-metro')) && !hybridShooter && (WEAPONS.test(n) || MONSTER.test(n))) { bad('tiros num endless puro'); continue; }
    if (g === 'fighting' && (TRAIN.test(n) || FISHING.test(n) || TOWER.test(n) || COINS.test(n))) { bad('objeto de outro género no ringue'); continue; }
    if (['fps', 'survival'].includes(g) && (TREES.test(n) || FISHING.test(n) || TRAIN.test(n) || RING.test(n))) { bad('objeto de outro género na arena'); continue; }
  }
  return out;
}

/** Acessório do jogador limpo: sem escudo/capacete de guerra fora de combate. */
export function cleanPlayerAccessory(accessory: string | undefined, genre: string, sceneKind = '', variant = ''): string {
  const g = norm(genre); const sk = norm(sceneKind); const v = norm(variant);
  const combat = ['fps', 'survival', 'fighting', 'horror', 'tower'].includes(g)
    || v === 'sandbox-football-shooter' || sk === 'endless-metro-shooter';
  if (combat) return accessory || 'backpack';
  if (g === 'sports') return 'none'; // futebolista sem escudo/mochila de aventura
  if (g === 'fishing' || sk === 'fishing') return 'hat';
  if (accessory === 'shield' || accessory === 'helmet' || accessory === 'cape') return 'backpack';
  return accessory || 'backpack';
}

export const CLEAN_GENRE_SCENE_KNOWLEDGE = 'CENA LIMPA GENERO v352 (cena-limpa-genero-v352): cada jogo so mostra o que pertence ao genero — futebol e campo de relva plano com linhas inteiras, balizas, bola e jogadores sem armas e sem floresta dentro do campo; Voxel so personagem, mapa de blocos e o pedido (futebol/tiros/monstros so em hibrido explicito); mundo procedural sem arvores/relevo/agua herdados nos mapas proprios; hibrido deteta objetos fora do genero na cena e remove num clique/autocorrige na criacao; personagem GLB realista mantido, sem armas fora de combate.';

export function validateCleanGenreScene(): boolean {
  const football = [
    { id: 'p', name: 'Jogador', role: 'player', visible: true },
    { id: 'b', name: 'Bola de futebol', visible: true },
    { id: 'g', name: 'Rede ataque', visible: true },
    { id: 't', name: 'Pinheiro gigante', visible: true },
    { id: 'w', name: 'Arco e flechas', visible: true },
    { id: 'c', name: 'Cubo solto', visible: true },
    { id: 'm', name: 'Moeda 1', visible: true },
  ];
  const footForeign = foreignSceneObjects(football, 'sports', 'sports').map((o) => o.id);
  const voxel = [
    { id: 'p', name: 'Jogador', role: 'player', visible: true },
    { id: 'bl', name: 'Bloco de relva 1', visible: true },
    { id: 'tr', name: 'Tronco voxel 1', visible: true },
    { id: 'goal', name: 'Rede ataque', visible: true },
    { id: 'gun', name: 'Pistola', visible: true },
    { id: 'mob', name: 'Monstro voxel', visible: true },
    { id: 'cone', name: 'Árvore cone', visible: true },
  ];
  const voxelForeign = foreignSceneObjects(voxel, 'sandbox', 'sandbox-voxel', 'sandbox-voxel').map((o) => o.id);
  const peaceful = foreignSceneObjects([
    { id: 'p', name: 'Jogador', role: 'player', visible: true },
    { id: 'bl', name: 'Bloco de relva 1', visible: true },
    { id: 'en', name: 'Inimigo', role: 'enemy', visible: true },
    { id: 'st', name: 'Objetivo', visible: true },
  ], 'sandbox', 'sandbox-voxel', 'sandbox-voxel').map((o) => o.id);
  const hybridForeign = foreignSceneObjects(voxel, 'sandbox', 'sandbox-voxel', 'sandbox-football').map((o) => o.id);
  const tripleForeign = foreignSceneObjects(voxel, 'sandbox', 'sandbox-voxel', 'sandbox-football-shooter').map((o) => o.id);
  return peaceful.join() === 'en,st' // v354 pacífica sem inimigo/estrela
    && footForeign.join() === 't,w,c,m'
    && voxelForeign.join() === 'goal,gun,mob,cone'
    && !hybridForeign.includes('goal') && hybridForeign.includes('gun')
    && !tripleForeign.includes('goal') && !tripleForeign.includes('gun')
    && cleanWorldPatch('sports').treeDensity === 0 && cleanWorldPatch('sports').height === 0
    && cleanWorldPatch('sandbox').treeDensity === 0
    && cleanWorldIssues({ treeDensity: 0.8, height: 2.2, waterLevel: 0.2 }, 'sports').length === 3
    && cleanWorldIssues({ treeDensity: 0, height: 0, waterLevel: -1 }, 'sports').length === 0
    && cleanPlayerAccessory('shield', 'sports') === 'none'
    && cleanPlayerAccessory('shield', 'fps') === 'shield';
}
