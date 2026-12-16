// comandos-ecra-troca-arma-personagem-chuva-v223: lógica pura testável.
// Comandos relativos à câmara (ecrã), armas trocáveis, troca de personagem
// estilo GTA (zoom out -> troca -> zoom in) e chuva com impactos na água.
export const gameSwapVersion = 'swipe-animais-semaforos-som-espacial-v236 sem-mensagem-obstaculo-afogar-peito-teclado-heroi-rampas-v231 comandos-ecra-troca-arma-personagem-chuva-v223';

/** Velocidade desejada a partir do D-pad, relativa à câmara.
 *  Convenção ThreeViewport: câmara em (sin yaw, cos yaw) a olhar p/ o alvo.
 *  ▲ = para longe no ecrã, ▼ = para perto, ▶ = direita do ecrã — sempre,
 *  qualquer que seja o modo de câmara (atrás/frente/lado/topo). */
export function cameraRelativeVelocity(
  cameraYawDeg: number, inputX: number, inputZ: number, speed: number,
): { vx: number; vz: number } {
  const yaw = (Number.isFinite(cameraYawDeg) ? cameraYawDeg : 0) * Math.PI / 180;
  const fwd = { x: -Math.sin(yaw), z: -Math.cos(yaw) }; // para longe no ecrã
  const right = { x: Math.cos(yaw), z: -Math.sin(yaw) }; // direita do ecrã
  let vx = (right.x * inputX + fwd.x * -inputZ) * speed;
  let vz = (right.z * inputX + fwd.z * -inputZ) * speed;
  const len = Math.hypot(vx, vz);
  if (len > speed && len > 0) { vx *= speed / len; vz *= speed / len; }
  return { vx, vz };
}

export interface WeaponDef {
  id: string; name: string; icon: string; damage: number; range: number;
  cooldownMs: number; animation: 'punch' | 'sword' | 'knife' | 'aim'; color: string;
  kind: 'sphere' | 'cube' | 'capsule' | 'cone'; scale: [number, number, number];
  // v315 munições/sensação próprias por arma (0 = corpo a corpo, sem munições)
  magazine: number; reserve: number; recoil: number; reloadSeconds: number;
}
export const WEAPONS: WeaponDef[] = [
  { id: 'punho', name: 'Punho', icon: '🥊', damage: 1, range: 1.35, cooldownMs: 380, animation: 'punch', color: '#f2c49b', kind: 'sphere', scale: [0.22, 0.22, 0.22], magazine: 0, reserve: 0, recoil: 0, reloadSeconds: 0 },
  { id: 'espada', name: 'Espada', icon: '⚔️', damage: 2, range: 1.8, cooldownMs: 560, animation: 'sword', color: '#dbeafe', kind: 'cube', scale: [0.09, 1.05, 0.16], magazine: 0, reserve: 0, recoil: 0, reloadSeconds: 0 },
  { id: 'faca', name: 'Faca', icon: '🔪', damage: 2, range: 1.25, cooldownMs: 340, animation: 'knife', color: '#e2e8f0', kind: 'cube', scale: [0.06, 0.55, 0.1], magazine: 0, reserve: 0, recoil: 0, reloadSeconds: 0 }, // v236
  { id: 'pistola', name: 'Pistola', icon: '🔫', damage: 2, range: 5.5, cooldownMs: 520, animation: 'aim', color: '#334155', kind: 'cube', scale: [0.14, 0.24, 0.62], magazine: 12, reserve: 48, recoil: 0.35, reloadSeconds: 1.1 },
  { id: 'espingarda', name: 'Espingarda', icon: '🎯', damage: 4, range: 7, cooldownMs: 950, animation: 'aim', color: '#7c4a21', kind: 'capsule', scale: [0.16, 1.15, 0.16], magazine: 5, reserve: 20, recoil: 0.8, reloadSeconds: 1.9 },
  { id: 'arco', name: 'Arco', icon: '🏹', damage: 2, range: 6.5, cooldownMs: 700, animation: 'aim', color: '#a16207', kind: 'cone', scale: [0.3, 1.05, 0.3], magazine: 1, reserve: 24, recoil: 0.15, reloadSeconds: 0.7 },
  { id: 'magia', name: 'Varinha mágica', icon: '🪄', damage: 3, range: 5, cooldownMs: 640, animation: 'aim', color: '#c084fc', kind: 'capsule', scale: [0.1, 0.85, 0.1], magazine: 8, reserve: 32, recoil: 0.2, reloadSeconds: 1.3 },
  { id: 'rifle', name: 'Rifle', icon: '🎖️', damage: 2, range: 9, cooldownMs: 190, animation: 'aim', color: '#1f2937', kind: 'cube', scale: [0.13, 0.2, 0.95], magazine: 30, reserve: 90, recoil: 0.45, reloadSeconds: 1.6 },
  { id: 'shotgun', name: 'Shotgun', icon: '💥', damage: 6, range: 4.2, cooldownMs: 1050, animation: 'aim', color: '#78350f', kind: 'capsule', scale: [0.18, 0.95, 0.18], magazine: 6, reserve: 24, recoil: 1, reloadSeconds: 2.2 },
];
export const weaponAt = (index: number): WeaponDef =>
  WEAPONS[((Math.round(index) % WEAPONS.length) + WEAPONS.length) % WEAPONS.length];
export const nextWeaponIndex = (index: number): number => (index + 1) % WEAPONS.length;

/** Troca de personagem estilo GTA: 0..0.5 zoom out (ver o mundo),
 *  troca no meio, 0.5..1 zoom in no novo personagem. */
export const CHAR_SWAP_MS = 1500;
export function charSwapPhase(elapsedMs: number): { t: number; zoomMul: number; pitchAdd: number; switched: boolean; done: boolean } {
  const t = Math.max(0, Math.min(1, elapsedMs / CHAR_SWAP_MS));
  const ease = (v: number) => v * v * (3 - 2 * v);
  const out = t < 0.5 ? ease(t * 2) : 1 - ease((t - 0.5) * 2);
  return { t, zoomMul: 1 - out * 0.68, pitchAdd: out * 34, switched: t >= 0.5, done: t >= 1 };
}

/** Chuva: gota cai com vento leve; ao bater no chão/água nasce impacto. */
export interface RainDrop { x: number; y: number; z: number; speed: number }
export function stepRainDrop(drop: RainDrop, dt: number, groundY: number, waterLevel: number): { drop: RainDrop; impact: 'water' | 'ground' | null } {
  const y = drop.y - drop.speed * dt;
  const x = drop.x + dt * 1.6; // vento leve diagonal
  const surface = Math.max(groundY, waterLevel);
  if (y <= surface) {
    return { drop: { ...drop, x, y: surface }, impact: waterLevel >= groundY ? 'water' : 'ground' };
  }
  return { drop: { ...drop, x, y }, impact: null };
}
export const rainEnabledFor = (weather: string | undefined, _environment: string): boolean =>
  weather === 'rain'; // v299 chuva constante so quando pedida, nunca automatica

/** v231: frente e frente, tras e tras, direita/esquerda do ecra em TODOS
 * os modos de camara. A inversao da camara a frente (v225) fazia o teclado
 * parecer trocado ao Joao — removida. Salto e botao separado (A/Espaco). */
export function screenInputVelocity(cameraYawDeg:number,inputX:number,inputZ:number,speed:number,_cameraMode='behind'){
  void _cameraMode;
  return cameraRelativeVelocity(cameraYawDeg,inputX,inputZ,speed);
}

// v315 HUD/armas shooter: loadout real por género — nada de barra 1-7 igual
// em todos os jogos. FPS/sobrevivência: pistola+rifle+shotgun, cada uma com
// munições próprias; hotbar/inventário só sandbox (Minecraft).
export const SHOOTER_LOADOUT = ['pistola', 'rifle', 'shotgun'];
export function loadoutForGenre(genre: string, sceneKind = ''): number[] {
  const ids = genre === 'fps' || genre === 'survival' || sceneKind === 'sandbox-football-shooter' || sceneKind === 'endless-metro-shooter'
    ? SHOOTER_LOADOUT
    : genre === 'adventure' ? ['punho', 'espada', 'arco', 'magia']
    : genre === 'sandbox' || sceneKind.startsWith('sandbox') ? WEAPONS.map((w) => w.id)
    : ['punho'];
  return ids.map((id) => WEAPONS.findIndex((w) => w.id === id)).filter((i) => i >= 0);
}
export function nextLoadoutIndex(current: number, loadout: number[]): number {
  if (!loadout.length) return current;
  const at = loadout.indexOf(current);
  return loadout[(at + 1) % loadout.length];
}
/** Zonas do HUD por género: cada elemento tem a sua zona, sem sobreposição. */
export function hudZonesFor(genre: string, variant = ''): Record<string, string> {
  if (genre === 'fps' || genre === 'survival' || variant === 'survival-waves')
    return { health: 'top-left', wave: 'top-center', weapon: 'bottom-center', crosshair: 'center', minimap: 'hidden' };
  if (genre === 'sports') return { scoreboard: 'top-center', clock: 'top-center' };
  if (genre === 'endless') return { score: 'top-center', coins: 'top-center', power: 'top-center' };
  if (genre === 'fighting') return { health: 'top-left', rival: 'top-right', rounds: 'top-center' };
  if (genre === 'fishing') return { fish: 'top-center' };
  if (genre === 'sandbox') return { health: 'top-left', hotbar: 'bottom-center' };
  return { health: 'top-left' };
}
export function validateShooterHud(): boolean {
  const load = loadoutForGenre('fps');
  const names = load.map((i) => WEAPONS[i].id);
  let cur = load[0]; const seen: string[] = [];
  for (let k = 0; k < 3; k++) { seen.push(WEAPONS[cur].id); cur = nextLoadoutIndex(cur, load); }
  const mags = load.map((i) => WEAPONS[i].magazine);
  const zones = hudZonesFor('fps', 'survival-waves');
  const zoneValues = Object.values(zones).filter((z) => z !== 'hidden');
  return names.join() === 'pistola,rifle,shotgun' && seen.join() === 'pistola,rifle,shotgun'
    && cur === load[0] && new Set(mags).size === 3 && mags.every((m) => m > 0)
    && WEAPONS[load[1]].cooldownMs < WEAPONS[load[0]].cooldownMs
    && WEAPONS[load[2]].damage > WEAPONS[load[0]].damage
    && new Set(zoneValues).size === zoneValues.length
    && hudZonesFor('sports').scoreboard === 'top-center' && !('weapon' in hudZonesFor('sports'))
    && loadoutForGenre('sports').length === 1;
}
export const shooterHudVersion = 'hud-shooter-armas-municoes-v315';
