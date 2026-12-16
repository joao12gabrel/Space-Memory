// placas-nome-vida-inimigos-v312
// Pedido do Joao (2026-12-16): «os inimigos têm que ter barra de vida em
// cada um e os nomes deles no topo». Placa = nome próprio + barra que
// desce com o dano real e muda de cor ao baixar, só onde pertence:
// inimigo/NPC de combate/rival/monstro. Futebol/pesca/Subway puro sem
// barras de inimigo; peões da cidade sem placa de vida.
export const enemyPlatesVersion = 'placas-nome-vida-inimigos-v312';

const norm = (s: string) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Géneros/variantes onde placa de vida de inimigo pertence. */
export function genreWantsEnemyPlates(genre: string, sceneKind = '', variant = ''): boolean {
  const g = norm(genre); const sk = norm(sceneKind); const v = norm(variant);
  if (['sports', 'fishing', 'puzzle', 'racing', 'platform'].includes(g)) return false;
  if (sk === 'endless-metro' || sk === 'fishing') return false; // Subway puro/pesca: sem barras de inimigo
  if (sk === 'endless-metro-shooter') return true;
  if (['fps', 'survival', 'fighting', 'stealth', 'adventure', 'rpg', 'horror', 'tower'].includes(g)) return true; // v316 monstro/monstros da onda com placa
  if (g === 'sandbox') return v === 'sandbox-football-shooter' || /monster|monstro/.test(v);
  if (g === 'city') return false; // peões/carros não são inimigos
  return false;
}

export interface PlateActor {
  id: string; name: string; role?: string; behavior?: string;
  x: number; z: number; health: number; maxHealth: number; dead?: boolean;
}
export interface EnemyPlate {
  id: string; name: string; x: number; z: number;
  healthPct: number; color: string; dist: number;
}

/** Cor da barra conforme a vida que resta (verde → âmbar → vermelho). */
export function plateHealthColor(pct: number): string {
  if (pct > 55) return '#22c55e';
  if (pct > 25) return '#f59e0b';
  return '#ef4444';
}

/** É ator de combate com placa? Inimigo sempre; NPC só se combate. */
export function isCombatActor(role?: string, behavior?: string, name = ''): boolean {
  if (role === 'enemy') return true;
  if (role === 'npc' && ['chase', 'guard'].includes(norm(behavior || '')) && /inimigo|monstro|rival|zombie|zumbi|boss|chefe/.test(norm(name))) return true;
  return false;
}

/**
 * Placas visíveis: só combate, vivos, dentro do alcance, no máximo as
 * 12 mais perto (performance no Android). Barra reflete o dano real:
 * health/maxHealth do ator, sem multiplicadores inventados.
 */
export function enemyPlatesFor(
  actors: PlateActor[],
  opts: { genre: string; sceneKind?: string; variant?: string; enabled: boolean; playerX: number; playerZ: number; maxDist?: number; limit?: number },
): EnemyPlate[] {
  if (!opts.enabled || !genreWantsEnemyPlates(opts.genre, opts.sceneKind, opts.variant)) return [];
  const maxDist = opts.maxDist ?? 30;
  return actors
    .filter((a) => !a.dead && a.health > 0 && isCombatActor(a.role, a.behavior, a.name))
    .map((a) => {
      const pct = Math.max(0, Math.min(100, Math.round((a.health / Math.max(1, a.maxHealth)) * 100)));
      return {
        id: a.id,
        name: String(a.name || 'Inimigo').slice(0, 28),
        x: a.x, z: a.z,
        healthPct: pct,
        color: plateHealthColor(pct),
        dist: Math.hypot(a.x - opts.playerX, a.z - opts.playerZ),
      };
    })
    .filter((p) => p.dist <= maxDist)
    .sort((a, b) => a.dist - b.dist)
    .slice(0, opts.limit ?? 12);
}

export function validateEnemyPlates(): boolean {
  const foes: PlateActor[] = [
    { id: 'e1', name: 'Inimigo esquerda', role: 'enemy', x: 0, z: -10, health: 3, maxHealth: 3 },
    { id: 'e2', name: 'Inimigo direita', role: 'enemy', x: 4, z: -12, health: 1, maxHealth: 3 },
    { id: 'e3', name: 'Inimigo morto', role: 'enemy', x: 0, z: -8, health: 0, maxHealth: 3, dead: true },
    { id: 'n1', name: 'Peão da cidade', role: 'npc', behavior: 'patrol', x: 1, z: -6, health: 3, maxHealth: 3 },
    { id: 'p1', name: 'Jogador', role: 'player', x: 0, z: 0, health: 100, maxHealth: 100 },
  ];
  const fps = enemyPlatesFor(foes, { genre: 'fps', enabled: true, playerX: 0, playerZ: 0 });
  const hurt = fps.find((p) => p.id === 'e2');
  return genreWantsEnemyPlates('fps') && genreWantsEnemyPlates('survival')
    && genreWantsEnemyPlates('fighting') && genreWantsEnemyPlates('sandbox', '', 'sandbox-castle-monsters')
    && genreWantsEnemyPlates('sandbox', '', 'sandbox-football-shooter')
    && !genreWantsEnemyPlates('sports') && !genreWantsEnemyPlates('fishing')
    && !genreWantsEnemyPlates('adventure', 'endless-metro') && !genreWantsEnemyPlates('city')
    && !genreWantsEnemyPlates('sandbox')
    && fps.length === 2 // morto, peão e jogador fora
    && fps[0].healthPct === 100 && fps[0].color === '#22c55e'
    && !!hurt && hurt.healthPct === 33 && hurt.color === '#f59e0b' // barra desce com o dano e muda de cor
    && plateHealthColor(10) === '#ef4444'
    && enemyPlatesFor(foes, { genre: 'fps', enabled: false, playerX: 0, playerZ: 0 }).length === 0 // interruptor/chat desliga
    && enemyPlatesFor(foes, { genre: 'sports', enabled: true, playerX: 0, playerZ: 0 }).length === 0;
}
