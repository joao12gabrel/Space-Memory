// v318 ENDLESS RUNNER COM LÓGICAS DO GÉNERO (pedido do Joao, captura com
// HUD sobreposto vida 78/100 + distância/moedas misturados, personagem
// enorme, faixas sem vida). Lógicas pesquisadas (fontes grátis na web):
// 3 faixas + 4 deslizes (esquerda/direita/saltar/rolar), cada obstáculo
// pede um verbo (baixo=saltar, alto=rolar, comboio=mudar de faixa ou rampa
// para o teto), velocidade sobe com a distância até um teto, padrões em
// blocos justos (sempre uma faixa livre), moedas em linhas/arcos a indicar
// o caminho seguro, power-ups temporizados, perseguidor + tropeçar (erro
// pequeno aproxima o perseguidor, segundo erro seguido termina), missões
// curtas que sobem o multiplicador, recorde guardado e moedas para a loja.
export const endlessLifeVersion = 'endless-runner-logicas-genero-v318';

/** Velocidade sobe gradualmente com a distância até ao teto (justo: abertura calma). */
export function endlessSpeedAt(base: number, distance: number): number {
  const b = Math.max(2, Math.min(16, Number.isFinite(base) ? base : 6));
  const d = Math.max(0, Number.isFinite(distance) ? distance : 0);
  return Math.min(16, b + Math.min(6, d / 140)); // +1 m/s a cada 140 m, máx +6
}
/** Multiplicador de pontos por distância (missões/distância sobem o ×). */
export function endlessMultiplier(distance: number, powerMultiplier = false): number {
  const tier = 1 + Math.min(4, Math.floor(Math.max(0, distance) / 500)); // ×1..×5
  return tier * (powerMultiplier ? 2 : 1);
}
/** Faixas bloqueadas numa linha: nunca todas — sempre uma livre (justo). */
export function endlessFreeLaneExists(blockedLanes: number[], lanes = 3): boolean {
  const blocked = new Set(blockedLanes);
  for (let l = -Math.floor(lanes / 2); l <= Math.floor(lanes / 2); l++) if (!blocked.has(l)) return true;
  return false;
}
/** Dificuldade por distância: 0 abertura, 1 média, 2 densa. */
export function endlessDifficultyBand(distance: number): 0 | 1 | 2 {
  return distance < 250 ? 0 : distance < 800 ? 1 : 2;
}

export interface EndlessRunState {
  stumbles: number;        // tropeções seguidos recentes
  lastStumbleAt: number;   // ms
  chaserGap: number;       // metros atrás (pequeno = perigo)
  jumps: number; rolls: number; powerups: number; coins: number;
}
export const newEndlessRun = (): EndlessRunState =>
  ({ stumbles: 0, lastStumbleAt: -99999, chaserGap: 2.2, jumps: 0, rolls: 0, powerups: 0, coins: 0 });

/**
 * Tropeçar vs bater (lógica clássica): bater de frente em comboio/bloco
 * termina; roçar barreira tropeça — perseguidor aproxima e abranda um
 * instante; segundo tropeço dentro da janela = apanhado.
 */
export function endlessHitOutcome(kind: string, run: EndlessRunState, nowMs: number):
  { outcome: 'stumble' | 'caught' | 'crash'; run: EndlessRunState } {
  if (kind === 'train' || kind === 'barrier') return { outcome: 'crash', run };
  const recent = nowMs - run.lastStumbleAt < 6000;
  const stumbles = recent ? run.stumbles + 1 : 1;
  if (stumbles >= 2) return { outcome: 'caught', run: { ...run, stumbles, chaserGap: 0 } };
  return { outcome: 'stumble', run: { ...run, stumbles, lastStumbleAt: nowMs, chaserGap: 1.1 } };
}
/** Perseguidor afasta-se devagar quando corres bem; no início está perto. */
export function endlessChaserStep(run: EndlessRunState, distance: number, dt: number): EndlessRunState {
  const target = distance < 60 ? 2.2 : 5.5; // arranque com perseguidor visível, depois recua
  const gap = run.chaserGap + (target - run.chaserGap) * Math.min(1, dt * 0.25);
  return { ...run, chaserGap: Math.max(0, gap) };
}

export interface EndlessMission { id: string; label: string; target: number; value: (r: EndlessRunState, distance: number) => number }
export const ENDLESS_MISSIONS: EndlessMission[] = [
  { id: 'coins30', label: 'Apanhar 30 moedas', target: 30, value: (r) => r.coins },
  { id: 'dist500', label: 'Correr 500 m', target: 500, value: (_r, d) => Math.floor(d) },
  { id: 'jumps10', label: 'Saltar 10 barreiras', target: 10, value: (r) => r.jumps },
  { id: 'power3', label: 'Apanhar 3 power-ups', target: 3, value: (r) => r.powerups },
];
export function endlessMissionProgress(run: EndlessRunState, distance: number) {
  return ENDLESS_MISSIONS.map((m) => {
    const v = m.value(run, distance);
    return { id: m.id, label: m.label, value: Math.min(v, m.target), target: m.target, done: v >= m.target };
  });
}
export function endlessNextMission(run: EndlessRunState, distance: number): string {
  const next = endlessMissionProgress(run, distance).find((m) => !m.done);
  return next ? `🎯 ${next.label} (${next.value}/${next.target})` : '🎯 Missões completas!';
}
/** v354 missão sincronizada com o HUD: moedas vêm do contador do HUD
 * (fonte única), nunca de um contador paralelo dessincronizado. */
export function endlessMissionForHud(run: EndlessRunState, distance: number, hudCoins: number): string {
  return endlessNextMission({ ...run, coins: Math.max(0, Math.floor(hudCoins) || 0) }, distance);
}

// Recorde guardado no telemóvel (distância/pontos), sem contas.
const BEST_KEY = 'sm_endless_best_v318';
export interface EndlessBest { distance: number; score: number }
export function loadEndlessBest(): EndlessBest {
  try { const raw = JSON.parse(localStorage.getItem(BEST_KEY) || '{}'); return { distance: Math.max(0, raw.distance || 0), score: Math.max(0, raw.score || 0) }; }
  catch { return { distance: 0, score: 0 }; }
}
export function saveEndlessBest(distance: number, score: number): EndlessBest {
  const prev = loadEndlessBest();
  const next = { distance: Math.max(prev.distance, Math.floor(distance)), score: Math.max(prev.score, Math.floor(score)) };
  try { localStorage.setItem(BEST_KEY, JSON.stringify(next)); } catch { /* privado */ }
  return next;
}

export function validateEndlessLife(): boolean {
  const speedRises = endlessSpeedAt(6, 0) === 6 && endlessSpeedAt(6, 700) > 10 && endlessSpeedAt(6, 100000) === 12;
  const fair = endlessFreeLaneExists([-1, 1]) && !endlessFreeLaneExists([-1, 0, 1]);
  const bands = endlessDifficultyBand(10) === 0 && endlessDifficultyBand(500) === 1 && endlessDifficultyBand(2000) === 2;
  const mul = endlessMultiplier(0) === 1 && endlessMultiplier(1200) === 3 && endlessMultiplier(1200, true) === 6;
  let run = newEndlessRun();
  const first = endlessHitOutcome('jump', run, 1000); run = first.run;
  const second = endlessHitOutcome('duck', run, 3000);
  const later = endlessHitOutcome('duck', run, 20000);
  const train = endlessHitOutcome('train', newEndlessRun(), 0);
  const chaser = endlessChaserStep({ ...newEndlessRun(), chaserGap: 1 }, 300, 1);
  const missions = endlessMissionProgress({ ...newEndlessRun(), coins: 30 }, 600);
  const synced = endlessMissionForHud({ ...newEndlessRun(), coins: 0 }, 10, 30); // HUD manda nas moedas
  return speedRises && fair && bands && mul
    && first.outcome === 'stumble' && second.outcome === 'caught' && later.outcome === 'stumble'
    && train.outcome === 'crash' && chaser.chaserGap > 1
    && missions[0].done && missions[1].done && !missions[2].done
    && !/30 moedas \(0\/30\)/.test(synced); // v354 missão = HUD
}
