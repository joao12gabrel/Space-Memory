// v355 ENQUADRAMENTO/HUD (teste v352 servida, 2026-12-16): objetos
// gigantes a tapar a vista (Subway/pesca/voxel), placas FPS
// sobrepostas, AGACHAR sobre as munições, árvores residuais nas
// bordas do futebol, pescador invisível e peixes verticais.
// Regras puras e testáveis; render/HUD executam-nas. A v354 já
// afastou câmaras voxel/Subway e pôs orçamento — isto fecha o resto.
export const framingFixesVersion = 'enquadramento-hud-placas-v355';

const norm = (s: string) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Estrutura do mapa pode ser comprida/alta (parede, via, lago, cais,
 * campo, comboio, copa voxel) — nunca encolher o mapa do género. */
const STRUCTURAL = /parede|via \d|carril|travessa|plataforma (esquerda|direita)|arco do tunel|lago|margem|cais|tabua|campo|relva do campo|linha|baliza|rede|comboio|tunel|copa voxel|tronco voxel|bloco de|chao|piso|lona|ringue|base a defender|caminho dos monstros|estrada|rua|predio|loja|castelo|muralha/;

/**
 * Teto de escala no render: prop/personagem/objeto genérico nunca
 * gigante a tapar a vista, mesmo herdado de projeto antigo com
 * escala absurda. Estrutura do género e atores humanos já tratados
 * (humanActorScale) ficam como estão.
 */
export function cappedRenderScale(
  o: { name?: string; kind?: string; role?: string },
  sx = 1, sy = 1, sz = 1,
): { sx: number; sy: number; sz: number } {
  const n = norm(o.name || '');
  if (STRUCTURAL.test(n) || o.kind === 'house' || o.kind === 'stairs' || o.kind === 'hole') return { sx, sy, sz };
  const cap = (v: number, hi: number) => {
    const a = Math.abs(Number.isFinite(v) ? v : 1) || 1;
    return Math.min(a, hi) * (v < 0 ? -1 : 1);
  };
  if (o.role === 'player' || o.role === 'enemy' || o.role === 'npc' || o.kind === 'character' || o.kind === 'glb')
    return { sx: cap(sx, 1.15), sy: cap(sy, 1.1), sz: cap(sz, 1.15) }; // ator à escala humana
  return { sx: cap(sx, 2.4), sy: cap(sy, 2.2), sz: cap(sz, 2.4) }; // prop nunca gigante
}

/** Peixe horizontal: o corpo já roda no render; rotação Z do objeto
 * somava e punha o peixe vertical. Projetos antigos corrigem aqui. */
export function fishRenderRz(o: { name?: string; kind?: string }, rz = 0): number {
  return /peixe/i.test(o.name || '') && o.kind === 'capsule' ? 0 : rz;
}

/** Decoração procedural (árvores) nunca no futebol — nem nas bordas.
 * A v277 só tirava dentro das linhas; o perímetro ficava floresta. */
export function decorAllowedForGenre(genre: string, sceneKind = ''): boolean {
  const g = norm(genre); const sk = norm(sceneKind);
  if (g === 'sports' || sk === 'sports' || sk.startsWith('endless-metro')) return false;
  if (g === 'sandbox' || sk.startsWith('sandbox')) return false; // árvores voxel são objetos
  if (['fps', 'survival', 'fighting', 'horror', 'hide', 'puzzle', 'tower'].includes(g)) return false;
  return true;
}

export interface PlatePos { id: string; leftPct: number; topPct: number }

/**
 * Placas nome/vida legíveis sem sobreposição: empurra placas que
 * colidem (mesma zona do ecrã) para cima/lados em grelha mínima,
 * sempre dentro do ecrã. Ordem estável por id.
 */
export function layoutPlates(plates: PlatePos[]): PlatePos[] {
  const out: PlatePos[] = [];
  const sorted = [...plates].sort((a, b) => a.topPct - b.topPct || a.leftPct - b.leftPct || a.id.localeCompare(b.id));
  for (const p of sorted) {
    let { leftPct, topPct } = p;
    for (let guard = 0; guard < 24; guard++) {
      const hit = out.find((q) => Math.abs(q.leftPct - leftPct) < 17 && Math.abs(q.topPct - topPct) < 7);
      if (!hit) break;
      topPct = hit.topPct - 7.5; // sobe acima da placa que colide
      if (topPct < 9) { topPct = 9 + (out.length % 3) * 7.5; leftPct = Math.min(90, Math.max(10, leftPct + (leftPct < 50 ? -18 : 18))); }
    }
    out.push({ id: p.id, leftPct: Math.round(Math.min(92, Math.max(8, leftPct)) * 10) / 10, topPct: Math.round(Math.min(86, Math.max(8, topPct)) * 10) / 10 });
  }
  return out;
}

/** AGACHAR nunca sobre as munições: com arma/munições visíveis o
 * botão sobe acima da zona baixo-centro; sem arma fica no sítio. */
export function crouchButtonBottomPx(ammoVisible: boolean): number {
  return ammoVisible ? 92 : 16;
}

export const FRAMING_FIXES_KNOWLEDGE = 'ENQUADRAMENTO HUD PLACAS v355 (enquadramento-hud-placas-v355): nada gigante a tapar a vista — teto de escala no render para props/atores herdados (estrutura do mapa intacta); placas nome/vida FPS desencontradas em grelha legivel sem sobreposicao; botao AGACHAR sobe acima das municoes; futebol sem decoracao/arvores procedurais nem nas bordas do campo; pescador visivel com camara atras afastada e cana a escala; peixes horizontais na agua (rotacao dupla corrigida, projetos antigos incluidos).';

export function validateFramingFixes(): boolean {
  const giant = cappedRenderScale({ name: 'Caixa solta', kind: 'cube' }, 9, 8, 9);
  const actor = cappedRenderScale({ name: 'Perseguidor', kind: 'character', role: 'npc' }, 3, 3, 3);
  const wall = cappedRenderScale({ name: 'Parede esquerda do túnel', kind: 'cube' }, 0.38, 3.5, 18.2);
  const plates = layoutPlates([
    { id: 'a', leftPct: 50, topPct: 40 }, { id: 'b', leftPct: 52, topPct: 41 },
    { id: 'c', leftPct: 49, topPct: 39 }, { id: 'd', leftPct: 80, topPct: 30 },
  ]);
  const noOverlap = plates.every((p, i) => plates.every((q, j) => i === j || Math.abs(p.leftPct - q.leftPct) >= 17 || Math.abs(p.topPct - q.topPct) >= 7));
  return giant.sx <= 2.4 && giant.sy <= 2.2 && actor.sy <= 1.1 && wall.sz === 18.2
    && fishRenderRz({ name: 'Peixe 1', kind: 'capsule' }, 90) === 0
    && fishRenderRz({ name: 'Cauda do peixe 1', kind: 'cone' }, 90) === 90
    && !decorAllowedForGenre('sports', 'sports') && !decorAllowedForGenre('sandbox', 'sandbox-voxel')
    && decorAllowedForGenre('fishing', 'fishing') && decorAllowedForGenre('adventure', 'adventure')
    && plates.length === 4 && noOverlap
    && crouchButtonBottomPx(true) > 56 + 14 && crouchButtonBottomPx(false) === 16;
}
