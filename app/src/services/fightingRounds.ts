// v311 LUTA 1v1 COM RONDAS A SÉRIO (defeito do teste 2026-12-16: três
// tentativas sem sistema de rondas). Melhor de 3: Ronda 1/3, vitórias dos
// dois, duas barras de vida, 60s por ronda (default dito com «sem
// perguntas»), fim por KO ou tempo (quem tiver mais vida), empate não
// conta vitória. Lógica pura e testável; o preview só a executa.
export const fightingRoundsVersion = 'luta-rondas-melhor-de-3-v311';
export const FIGHT_ROUNDS_TOTAL = 3;
export const FIGHT_ROUND_SECONDS = 60;
export const FIGHT_WINS_NEEDED = 2;
export interface FightRoundState {
  round: number; // 1..3
  winsPlayer: number; winsRival: number;
  roundSeconds: number;
  finished: boolean; winner: 'player' | 'rival' | null;
}
export const newFightRoundState = (): FightRoundState => ({
  round: 1, winsPlayer: 0, winsRival: 0,
  roundSeconds: FIGHT_ROUND_SECONDS, finished: false, winner: null,
});
export type FightRoundEnd = 'ko-player' | 'ko-rival' | 'time-player' | 'time-rival' | 'draw';
/** Quem ganha a ronda: KO manda; no tempo, mais vida ganha; igual = empate. */
export function fightRoundWinner(playerHealth: number, rivalHealth: number, timeUp: boolean): FightRoundEnd | null {
  if (rivalHealth <= 0 && playerHealth > 0) return 'ko-player';
  if (playerHealth <= 0 && rivalHealth > 0) return 'ko-rival';
  if (!timeUp) return null;
  if (playerHealth > rivalHealth) return 'time-player';
  if (rivalHealth > playerHealth) return 'time-rival';
  return 'draw';
}
/** Avança o estado depois de uma ronda; melhor de 3 fecha o combate. */
export function advanceFightRound(state: FightRoundState, end: FightRoundEnd): FightRoundState {
  if (state.finished) return state;
  const winsPlayer = state.winsPlayer + (end === 'ko-player' || end === 'time-player' ? 1 : 0);
  const winsRival = state.winsRival + (end === 'ko-rival' || end === 'time-rival' ? 1 : 0);
  const winner = winsPlayer >= FIGHT_WINS_NEEDED ? 'player' as const
    : winsRival >= FIGHT_WINS_NEEDED ? 'rival' as const : null;
  const lastRound = state.round >= FIGHT_ROUNDS_TOTAL;
  const finished = !!winner || lastRound;
  return {
    round: finished ? state.round : state.round + 1,
    winsPlayer, winsRival, roundSeconds: state.roundSeconds,
    finished,
    winner: winner || (finished ? (winsPlayer > winsRival ? 'player' : winsRival > winsPlayer ? 'rival' : null) : null),
  };
}
export function fightRoundLabel(state: FightRoundState): string {
  return `🥊 Ronda ${state.round}/${FIGHT_ROUNDS_TOTAL} · Vitórias ${state.winsPlayer}–${state.winsRival}`;
}
export function validateFightingRounds(): boolean {
  const s0 = newFightRoundState();
  const ko = fightRoundWinner(80, 0, false);
  const s1 = advanceFightRound(s0, 'ko-player');
  const s2 = advanceFightRound(s1, 'time-rival');
  const s3 = advanceFightRound(s2, 'ko-player');
  const draw = advanceFightRound(s0, 'draw');
  return s0.round === 1 && s0.roundSeconds === 60 && ko === 'ko-player'
    && fightRoundWinner(50, 50, false) === null && fightRoundWinner(50, 50, true) === 'draw'
    && fightRoundWinner(30, 70, true) === 'time-rival'
    && s1.round === 2 && s1.winsPlayer === 1 && !s1.finished
    && s2.round === 3 && s2.winsRival === 1
    && s3.finished && s3.winner === 'player' && s3.winsPlayer === 2
    && draw.round === 2 && draw.winsPlayer === 0 && draw.winsRival === 0
    && fightRoundLabel(s1).includes('Ronda 2/3');
}
