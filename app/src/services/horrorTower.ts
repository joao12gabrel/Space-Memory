// v316 géneros terror + tower defense (pedido do Joao 2026-12-16).
// Lógica pura e testável; o preview/blueprint executam-na. Terror sem
// gore nem efeitos constantes: tensão por escuridão, lanterna com
// bateria, monstro que patrulha/persegue e objetivo recolher+escapar.
// Tower: caminho, torres com custo, ondas crescentes e vidas da base.
export const horrorTowerVersion = 'terror-tower-defense-v316';

// ---------- terror ----------
export interface HorrorState {
  chaves: number; chavesTotal: number; bateria: number; // 0..100
  sanidade: number; // 0..100, desce perto do monstro/no escuro
  monstroPerto: boolean; escapou: boolean; apanhado: boolean;
}
export const horrorStart = (): HorrorState => ({
  chaves: 0, chavesTotal: 3, bateria: 100, sanidade: 100,
  monstroPerto: false, escapou: false, apanhado: false,
});
/** Um tick de terror: bateria gasta com lanterna ligada, sanidade
 * desce com monstro perto e recupera longe; apanhado/escapar decidem. */
export function horrorTick(s: HorrorState, dt: number, lanternaLigada: boolean, distMonstro: number): HorrorState {
  if (s.escapou || s.apanhado) return s;
  const bateria = Math.max(0, s.bateria - (lanternaLigada ? dt * 1.6 : 0));
  const perto = distMonstro < 7;
  const sanidade = Math.max(0, Math.min(100, s.sanidade + (perto ? -dt * 6 : dt * 2.5)));
  return { ...s, bateria, sanidade, monstroPerto: perto, apanhado: distMonstro < 1.1 };
}
export function horrorCollectKey(s: HorrorState): HorrorState {
  return { ...s, chaves: Math.min(s.chavesTotal, s.chaves + 1) };
}
export function horrorTryEscape(s: HorrorState): HorrorState {
  return s.chaves >= s.chavesTotal ? { ...s, escapou: true } : s;
}

// ---------- tower defense ----------
export type TowerKind = 'rapida' | 'forte' | 'gelo';
export interface TowerDef { kind: TowerKind; name: string; icon: string; cost: number; damage: number; range: number; rate: number; slow: number; color: string }
export const TOWERS: TowerDef[] = [
  { kind: 'rapida', name: 'Torre rápida', icon: '🏹', cost: 50, damage: 1, range: 7, rate: 2.2, slow: 0, color: '#38bdf8' },
  { kind: 'forte', name: 'Torre forte', icon: '💣', cost: 100, damage: 4, range: 6, rate: 0.7, slow: 0, color: '#f97316' },
  { kind: 'gelo', name: 'Torre de gelo', icon: '❄️', cost: 75, damage: 1, range: 6.5, rate: 1.2, slow: 0.55, color: '#a5f3fc' },
];
export const towerDef = (kind: TowerKind): TowerDef => TOWERS.find((t) => t.kind === kind) || TOWERS[0];
export interface TowerState {
  moedas: number; vidasBase: number; onda: number; ondasTotal: number;
  monstrosRestantes: number; torres: Array<{ kind: TowerKind; nivel: number }>;
  venceu: boolean; perdeu: boolean;
}
export const towerStart = (): TowerState => ({
  moedas: 150, vidasBase: 10, onda: 1, ondasTotal: 5,
  monstrosRestantes: towerWaveSize(1), torres: [], venceu: false, perdeu: false,
});
/** Onda crescente: mais monstros e mais resistentes a cada onda. */
export const towerWaveSize = (onda: number): number => 4 + onda * 2;
export const towerMonsterHealth = (onda: number): number => 3 + onda * 2;
export function towerPlace(s: TowerState, kind: TowerKind): TowerState {
  const def = towerDef(kind);
  if (s.moedas < def.cost || s.venceu || s.perdeu) return s;
  return { ...s, moedas: s.moedas - def.cost, torres: [...s.torres, { kind, nivel: 1 }] };
}
export function towerUpgrade(s: TowerState, index: number): TowerState {
  const t = s.torres[index]; if (!t || t.nivel >= 3) return s;
  const cost = Math.round(towerDef(t.kind).cost * 0.8 * t.nivel);
  if (s.moedas < cost) return s;
  const torres = s.torres.map((x, i) => i === index ? { ...x, nivel: x.nivel + 1 } : x);
  return { ...s, moedas: s.moedas - cost, torres };
}
export function towerSell(s: TowerState, index: number): TowerState {
  const t = s.torres[index]; if (!t) return s;
  const refund = Math.round(towerDef(t.kind).cost * 0.6 * t.nivel);
  return { ...s, moedas: s.moedas + refund, torres: s.torres.filter((_, i) => i !== index) };
}
/** Monstro abatido: moedas; onda limpa avança; última onda limpa vence. */
export function towerMonsterDown(s: TowerState): TowerState {
  if (s.venceu || s.perdeu) return s;
  const restantes = Math.max(0, s.monstrosRestantes - 1);
  const moedas = s.moedas + 12 + s.onda * 2;
  if (restantes > 0) return { ...s, moedas, monstrosRestantes: restantes };
  if (s.onda >= s.ondasTotal) return { ...s, moedas, monstrosRestantes: 0, venceu: true };
  const onda = s.onda + 1;
  return { ...s, moedas: moedas + 25, onda, monstrosRestantes: towerWaveSize(onda) };
}
/** Monstro chegou à base: tira vida; base a zero perde. */
export function towerBaseHit(s: TowerState): TowerState {
  if (s.venceu || s.perdeu) return s;
  const vidasBase = Math.max(0, s.vidasBase - 1);
  const restantes = Math.max(0, s.monstrosRestantes - 1);
  const base = { ...s, vidasBase, monstrosRestantes: restantes, perdeu: vidasBase <= 0 };
  return restantes === 0 && !base.perdeu ? towerMonsterDown({ ...base, monstrosRestantes: 1 }) : base;
}

export function validateHorrorTower(): boolean {
  let h = horrorStart();
  h = horrorTick(h, 10, true, 20);
  const bateriaGasta = h.bateria < 100 && !h.monstroPerto;
  h = horrorTick(h, 5, true, 4);
  const tensao = h.monstroPerto && h.sanidade < 100;
  const semChaves = !horrorTryEscape(h).escapou;
  h = horrorCollectKey(horrorCollectKey(horrorCollectKey(h)));
  const escapou = horrorTryEscape(h).escapou && h.chaves === 3;
  const apanhado = horrorTick(horrorStart(), 1, false, 0.5).apanhado;

  let t = towerStart();
  const semDinheiro = towerPlace({ ...t, moedas: 10 }, 'forte').torres.length === 0;
  t = towerPlace(t, 'rapida'); t = towerPlace(t, 'gelo');
  const colocou = t.torres.length === 2 && t.moedas === 25;
  const vendeu = towerSell(t, 0).moedas > t.moedas && towerSell(t, 0).torres.length === 1;
  const melhorou = towerUpgrade({ ...t, moedas: 500 }, 0).torres[0].nivel === 2;
  let w = towerStart();
  for (let i = 0; i < towerWaveSize(1); i++) w = towerMonsterDown(w);
  const avancou = w.onda === 2 && w.monstrosRestantes === towerWaveSize(2) && w.moedas > 150;
  let fim = { ...towerStart(), onda: 5, monstrosRestantes: 1 };
  fim = towerMonsterDown(fim);
  let base = { ...towerStart(), vidasBase: 1 };
  base = towerBaseHit(base);
  return bateriaGasta && tensao && semChaves && escapou && apanhado
    && semDinheiro && colocou && vendeu && melhorou && avancou
    && fim.venceu && base.perdeu && towerMonsterHealth(5) > towerMonsterHealth(1)
    && TOWERS.length === 3 && towerDef('gelo').slow > 0;
}
