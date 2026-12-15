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
}
export const WEAPONS: WeaponDef[] = [
  { id: 'punho', name: 'Punho', icon: '🥊', damage: 1, range: 1.35, cooldownMs: 380, animation: 'punch', color: '#f2c49b', kind: 'sphere', scale: [0.22, 0.22, 0.22] },
  { id: 'espada', name: 'Espada', icon: '⚔️', damage: 2, range: 1.8, cooldownMs: 560, animation: 'sword', color: '#dbeafe', kind: 'cube', scale: [0.09, 1.05, 0.16] },
  { id: 'faca', name: 'Faca', icon: '🔪', damage: 2, range: 1.25, cooldownMs: 340, animation: 'knife', color: '#e2e8f0', kind: 'cube', scale: [0.06, 0.55, 0.1] }, // v236
  { id: 'pistola', name: 'Pistola', icon: '🔫', damage: 2, range: 5.5, cooldownMs: 520, animation: 'aim', color: '#334155', kind: 'cube', scale: [0.14, 0.24, 0.62] },
  { id: 'espingarda', name: 'Espingarda', icon: '🎯', damage: 4, range: 7, cooldownMs: 950, animation: 'aim', color: '#7c4a21', kind: 'capsule', scale: [0.16, 1.15, 0.16] },
  { id: 'arco', name: 'Arco', icon: '🏹', damage: 2, range: 6.5, cooldownMs: 700, animation: 'aim', color: '#a16207', kind: 'cone', scale: [0.3, 1.05, 0.3] },
  { id: 'magia', name: 'Varinha mágica', icon: '🪄', damage: 3, range: 5, cooldownMs: 640, animation: 'aim', color: '#c084fc', kind: 'capsule', scale: [0.1, 0.85, 0.1] },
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
export const rainEnabledFor = (weather: string | undefined, environment: string): boolean =>
  weather === 'rain' ? true : weather === 'clear' ? false
    : ['forest', 'island', 'plains', 'mountains'].includes(environment);

/** v231: frente e frente, tras e tras, direita/esquerda do ecra em TODOS
 * os modos de camara. A inversao da camara a frente (v225) fazia o teclado
 * parecer trocado ao Joao — removida. Salto e botao separado (A/Espaco). */
export function screenInputVelocity(cameraYawDeg:number,inputX:number,inputZ:number,speed:number,_cameraMode='behind'){
  void _cameraMode;
  return cameraRelativeVelocity(cameraYawDeg,inputX,inputZ,speed);
}
