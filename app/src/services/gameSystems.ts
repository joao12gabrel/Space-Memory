// modo-espectador-sistemas-tradicionais-v224: sistemas clássicos de jogo
// (estilo CS/FPS e jogos tradicionais) como lógica pura testável, ligada ao
// preview, às regras gatilho->ação, à skill e ao Build Game Chat:
// espectador (morrer -> ver os outros, setas anterior/seguinte, câmara
// livre), respawn/checkpoint, munições/recarregar, inventário/hotbar,
// kill feed, placar/equipas, temporizador de ronda e power-ups.
export const gameSystemsVersion = 'sistemas-genero-painel-sincronizado-v267 modo-espectador-sistemas-tradicionais-v224';

export interface TraditionalSystemsConfig {
  spectatorEnabled: boolean; spectatorOnDeath: boolean;
  respawnEnabled: boolean; respawnSeconds: number; checkpointEnabled: boolean;
  ammoEnabled: boolean; magazineSize: number; reloadSeconds: number; reserveAmmo: number;
  inventoryEnabled: boolean; killFeedEnabled: boolean; scoreboardEnabled: boolean; teamsEnabled: boolean;
  roundTimerSeconds: number; powerupsEnabled: boolean;
}
// v267: sistemas tradicionais DESLIGADOS por omissão — só o género/blueprint
// ou pedido explícito os liga (antes cena genérica nascia com tudo ON).
export const DEFAULT_TRADITIONAL_SYSTEMS: TraditionalSystemsConfig = {
  spectatorEnabled: false, spectatorOnDeath: false,
  respawnEnabled: false, respawnSeconds: 5, checkpointEnabled: false,
  ammoEnabled: false, magazineSize: 12, reloadSeconds: 1.6, reserveAmmo: 60,
  inventoryEnabled: false, killFeedEnabled: false, scoreboardEnabled: false, teamsEnabled: false,
  roundTimerSeconds: 0, powerupsEnabled: false,
};

export const TRADITIONAL_SYSTEMS_CATALOG = [
  { id: 'spectator', icon: '👁️', name: 'Modo espectador', hint: 'Ao morrer (ou botão 👁️/O) vês os outros em campo; ◀ ▶ troca de jogador, câmara livre opcional.' },
  { id: 'respawn', icon: '♻️', name: 'Respawn + checkpoint', hint: 'Renascer após contagem no spawn ou no último checkpoint (GPS/item).' },
  { id: 'ammo', icon: '🧨', name: 'Munições + recarregar', hint: 'Carregador/reserva por arma, recarregar com botão/L, sem disparar vazio.' },
  { id: 'inventory', icon: '🎒', name: 'Inventário / hotbar', hint: 'Armas 1-6 e itens apanhados visíveis no HUD.' },
  { id: 'killfeed', icon: '📜', name: 'Kill feed', hint: 'Registo de derrotas, dano, moedas e eventos importantes.' },
  { id: 'scoreboard', icon: '🏆', name: 'Placar + equipas', hint: 'Jogador/NPC/inimigos, vida, estado e equipa (Azul/Vermelha/Neutra).' },
  { id: 'round', icon: '⏱️', name: 'Temporizador de ronda', hint: 'Contagem decrescente opcional; no fim decide vitória/derrota.' },
  { id: 'powerups', icon: '✨', name: 'Power-ups', hint: 'Vida, velocidade e salto temporários apanháveis no mapa.' },
] as const;

const clampN = (v: unknown, fb: number, a: number, b: number) =>
  Math.max(a, Math.min(b, typeof v === 'number' && Number.isFinite(v) ? v : fb));
export function sanitizeTraditionalSystems(raw: Partial<TraditionalSystemsConfig> | null | undefined): TraditionalSystemsConfig {
  const g = { ...DEFAULT_TRADITIONAL_SYSTEMS, ...(raw || {}) };
  return {
    spectatorEnabled: g.spectatorEnabled === true, // v267 só explícito/género
    spectatorOnDeath: g.spectatorOnDeath === true, // v267 só explícito/género
    respawnEnabled: g.respawnEnabled === true, // v267 só explícito/género
    respawnSeconds: Math.round(clampN(g.respawnSeconds, 5, 0, 60)),
    checkpointEnabled: g.checkpointEnabled === true, // v267 só explícito/género
    ammoEnabled: g.ammoEnabled === true, // v267 só explícito/género
    magazineSize: Math.round(clampN(g.magazineSize, 12, 0, 200)),
    reloadSeconds: Math.round(clampN(g.reloadSeconds, 1.6, 0.2, 10) * 10) / 10,
    reserveAmmo: Math.round(clampN(g.reserveAmmo, 60, 0, 9999)),
    inventoryEnabled: g.inventoryEnabled === true, // v267 só explícito/género
    killFeedEnabled: g.killFeedEnabled === true, // v267 só explícito/género
    scoreboardEnabled: g.scoreboardEnabled === true, // v267 só explícito/género
    teamsEnabled: g.teamsEnabled === true, // v267 só explícito/género
    roundTimerSeconds: Math.round(clampN(g.roundTimerSeconds, 0, 0, 3600)),
    powerupsEnabled: g.powerupsEnabled === true, // v267 só explícito/género
  };
}

/** Espectador: próximo alvo vivo em campo (nunca o próprio jogador morto). */
export function nextSpectatorId(ids: string[], currentId: string, dir: 1 | -1 = 1): string {
  const list = [...new Set(ids.filter(Boolean))];
  if (!list.length) return '';
  const i = list.indexOf(currentId);
  if (i < 0) return dir > 0 ? list[0] : list[list.length - 1];
  return list[(i + dir + list.length) % list.length];
}
export const shouldEnterSpectator = (lives: number, cfg: TraditionalSystemsConfig): boolean =>
  lives <= 0 && cfg.spectatorEnabled && cfg.spectatorOnDeath;
export const respawnReadyAt = (diedAtMs: number, cfg: TraditionalSystemsConfig): number =>
  cfg.respawnEnabled ? diedAtMs + cfg.respawnSeconds * 1000 : Number.POSITIVE_INFINITY;
export const respawnSecondsLeft = (nowMs: number, readyAtMs: number): number =>
  Math.max(0, Math.ceil((readyAtMs - nowMs) / 1000));

export interface AmmoState { magazine: number; reserve: number; reloadingUntil: number }
export const makeAmmo = (cfg: TraditionalSystemsConfig): AmmoState =>
  ({ magazine: cfg.magazineSize, reserve: cfg.reserveAmmo, reloadingUntil: 0 });
/** Disparar consome 1; vazio não dispara e pede recarga. */
export function fireAmmo(ammo: AmmoState, cfg: TraditionalSystemsConfig, nowMs: number):
  { ammo: AmmoState; fired: boolean; needsReload: boolean } {
  if (!cfg.ammoEnabled) return { ammo, fired: true, needsReload: false };
  if (nowMs < ammo.reloadingUntil) return { ammo, fired: false, needsReload: false };
  if (ammo.magazine <= 0) return { ammo, fired: false, needsReload: ammo.reserve > 0 };
  return { ammo: { ...ammo, magazine: ammo.magazine - 1 }, fired: true, needsReload: false };
}
export function startReload(ammo: AmmoState, cfg: TraditionalSystemsConfig, nowMs: number): AmmoState {
  if (!cfg.ammoEnabled || ammo.magazine >= cfg.magazineSize || ammo.reserve <= 0 || nowMs < ammo.reloadingUntil) return ammo;
  return { ...ammo, reloadingUntil: nowMs + cfg.reloadSeconds * 1000 };
}
export function finishReload(ammo: AmmoState, cfg: TraditionalSystemsConfig, nowMs: number): AmmoState {
  if (!ammo.reloadingUntil || nowMs < ammo.reloadingUntil) return ammo;
  const take = Math.min(cfg.magazineSize - ammo.magazine, ammo.reserve);
  return { magazine: ammo.magazine + take, reserve: ammo.reserve - take, reloadingUntil: 0 };
}

export type PowerupKind = 'health' | 'speed' | 'jump' | 'ammo';
export interface PowerupDef { kind: PowerupKind; icon: string; name: string; color: string; seconds: number }
export const POWERUPS: PowerupDef[] = [
  { kind: 'health', icon: '❤️', name: 'Vida +1', color: '#f87171', seconds: 0 },
  { kind: 'speed', icon: '⚡', name: 'Velocidade', color: '#facc15', seconds: 12 },
  { kind: 'jump', icon: '🦘', name: 'Salto alto', color: '#67e8f9', seconds: 12 },
  { kind: 'ammo', icon: '🧨', name: 'Munições', color: '#fb923c', seconds: 0 },
];
export const powerupAt = (i: number): PowerupDef => POWERUPS[((i % POWERUPS.length) + POWERUPS.length) % POWERUPS.length];
export const powerupActive = (untilMs: number, nowMs: number): boolean => untilMs > nowMs;

export const roundSecondsLeft = (elapsedSeconds: number, cfg: TraditionalSystemsConfig): number =>
  cfg.roundTimerSeconds > 0 ? Math.max(0, Math.ceil(cfg.roundTimerSeconds - elapsedSeconds)) : 0;
export const roundExpired = (elapsedSeconds: number, cfg: TraditionalSystemsConfig): boolean =>
  cfg.roundTimerSeconds > 0 && elapsedSeconds >= cfg.roundTimerSeconds;

export type TeamId = 'blue' | 'red' | 'neutral';
export const teamForRole = (role: string): { id: TeamId; name: string; icon: string } =>
  role === 'player' ? { id: 'blue', name: 'Equipa Azul', icon: '🔵' }
    : role === 'enemy' ? { id: 'red', name: 'Equipa Vermelha', icon: '🔴' }
      : { id: 'neutral', name: 'Neutro', icon: '⚪' };

export interface KillFeedEntry { id: string; text: string; at: number }
export const pushKillFeed = (feed: KillFeedEntry[], text: string, nowMs: number, max = 5): KillFeedEntry[] =>
  [...feed, { id: `kf_${nowMs}_${feed.length}`, text: text.slice(0, 90), at: nowMs }].slice(-Math.max(1, max));

export const TRADITIONAL_SYSTEMS_KNOWLEDGE = [
  `SISTEMAS TRADICIONAIS (${gameSystemsVersion}): espectador, respawn/checkpoint, munições/recarregar, inventário/hotbar, kill feed, placar/equipas, temporizador de ronda e power-ups DESLIGADOS por omissão v267 — só ligam quando o género/blueprint os pede (FPS: munições/inventário/espectador/kill feed/equipas; Subway: nenhum) ou a pessoa pede; configuráveis no painel e pelo chat.`,
  'Espectador estilo CS: ao morrer entra automaticamente (se ligado) a ver os outros personagens em campo; ◀ ▶ / setas / botões trocam de jogador, 👁️ entra/sai, câmara livre move o foco com o D-pad; respawn após contagem volta ao spawn/checkpoint sem reiniciar a ronda.',
  'Chat: "liga modo espectador" · "espectador quando morrer" · "respawn em 5 segundos" · "liga munições carregador 12 recarregar 2 segundos" · "liga inventário e kill feed" · "placar com equipas" · "ronda de 90 segundos" · "liga power-ups" · "desliga o espectador".',
  'Regras também disparam nestes sistemas: gatilhos morte/respawn/recarregar/power-up/espectador e ações espectador/respawn/munições/vida.',
].join('\n');
