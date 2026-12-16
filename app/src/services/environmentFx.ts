// agua-fisica-lava-vulcao-gelo-poeiras-v222: física leve da água e efeitos
// ambientais (lava/vulcão/fogo/gelo/poeira de calor e de frio), puros e
// testáveis sem browser. O ThreeViewport desenha; o preview aplica a física.
import type { WorldEnvironment } from './terrain3d';

export const environmentFxVersion = 'sem-mensagem-obstaculo-afogar-peito-teclado-heroi-rampas-v231 swipe-opcional-lava-mortal-agua-aviso-v230 agua-fisica-lava-vulcao-gelo-poeiras-v222+agua-real-todos-glb-cara-heroi-chat-opcional-v226';

export type AmbientFxKind = 'auto' | 'heat' | 'cold' | 'embers' | 'pollen' | 'off';

/** Altura da onda da água num ponto/tempo — 3 ondas cruzadas, leve. */
export function waveHeightAt(x: number, z: number, t: number): number {
  return Math.sin(x * 0.85 + t * 1.9) * 0.045
    + Math.sin(z * 1.15 - t * 1.45 + x * 0.22) * 0.038
    + Math.sin((x + z) * 0.42 + t * 0.9) * 0.028;
}

/** Contribuição de um ripple (anel que expande e morre) à superfície. */
export function rippleHeightAt(
  ripple: { x: number; z: number; born: number; power: number },
  x: number, z: number, t: number,
): number {
  const age = t - ripple.born;
  if (age < 0 || age > 1.6) return 0;
  const radius = 0.25 + age * 2.6;
  const dist = Math.hypot(x - ripple.x, z - ripple.z);
  const band = Math.exp(-Math.pow(dist - radius, 2) / 0.16);
  return Math.sin((dist - radius) * 14) * band * 0.055 * ripple.power * (1 - age / 1.6);
}

export interface WaterInteraction {
  depth: number;      // profundidade da água no chão (0 = seco)
  inWater: boolean;   // pés dentro da água
  deep: boolean;      // fundo o bastante para nadar
  zone: 'dry'|'shallow'|'waist'|'chest'|'deep'; // v231 pes/cintura/peito
  chest: boolean;     // agua ao peito: afoga-se, nao nada
  buoyancy: number;   // aceleração para cima (flutuar)
  drag: number;       // 0..1 travão horizontal por segundo
  speedFactor: number;// multiplicador da velocidade desejada
  splash: number;     // intensidade do salpico ao entrar/mexer
}

/** Física da água: entrar abranda, flutua, arrasta e salpica. */
export function waterInteraction(input: {
  groundY: number; waterY: number; feetY: number; vy?: number; speed?: number;
}): WaterInteraction {
  const depth = Math.max(0, input.waterY - input.groundY);
  const feetDepth = Math.max(0, input.waterY - input.feetY);
  // v226 agua REAL: areia/margem seca nunca conta. So com profundidade
  // visivel e pes bem submersos (ondas da margem nao disparam entrada).
  const inWater = depth > 0.14 && feetDepth > 0.09;
  const chest = depth > 1.02 && feetDepth > 0.78;
  const deep = depth > 1.38 && feetDepth > 1.05;
  const zone = !inWater ? 'dry' : deep ? 'deep' : chest ? 'chest' : depth > 0.55 ? 'waist' : 'shallow';
  if (!inWater) return { depth, inWater: false, deep: false, zone, chest: false, buoyancy: 0, drag: 0, speedFactor: 1, splash: 0 };
  const sub = Math.min(1, feetDepth / 1.1);
  return {
    depth, inWater: true, deep, zone, chest,
    buoyancy: chest ? 2.2 : zone === 'waist' ? 4.2 : 2.6,
    drag: Math.min(0.94, 0.28 + sub * 0.62),
    speedFactor: chest ? 0.27 : zone === 'waist' ? 0.56 : 0.82,
    splash: Math.min(2.4, 0.55 + Math.abs(input.vy || 0) * 0.16 + (input.speed || 0) * 0.1 + sub * 0.5),
  };
}

/** Onde nasce o vulcão: longe do spawn, dentro da vista, determinístico. */
export function volcanoSpot(size: number, seed: number): { x: number; z: number; radius: number; height: number } {
  const view = Math.min(size, 52);
  const side = seed % 2 === 0 ? 1 : -1;
  return { x: side * view * 0.34, z: -view * 0.33, radius: 4.4, height: 5.4 };
}

export function ambientFxFor(
  environment: WorldEnvironment, biomes: WorldEnvironment[], volcano: boolean, override?: AmbientFxKind,
): Exclude<AmbientFxKind, 'auto'> {
  // v299: particulas ambientais constantes desligadas por defeito;
  // so ligam se a pessoa escolher explicitamente no Studio/chat.
  if (override && override !== 'auto') return override;
  return 'off';
}

export const AMBIENT_FX_LABEL: Record<AmbientFxKind, string> = {
  auto: '✕ Sem poeiras (defeito)', heat: '🔥 Poeira de calor', cold: '🥶 Poeira de frio/neve',
  embers: '🌋 Brasas do vulcão', pollen: '🌿 Pólen/poeira leve', off: '✕ Sem poeiras',
};

/** v230 lava MORTAL: tocar na lava da cratera ou do escoamento mata na
 * hora (fogo). Perto do vulcao so avisa; longe nao acontece nada — sem
 * mensagens falsas. Geometria igual a desenhada no ThreeViewport. */
export interface LavaDanger { touching: boolean; near: boolean; distance: number }
export function lavaDangerAt(input: {
  volcano: boolean; size: number; seed: number; baseY: number;
  x: number; z: number; feetY: number;
}): LavaDanger {
  if (!input.volcano) return { touching: false, near: false, distance: Infinity };
  const spot = volcanoSpot(input.size, input.seed);
  const craterY = input.baseY + spot.height - 0.42;
  const distCrater = Math.hypot(input.x - spot.x, input.z - spot.z);
  // cratera: disco de lava no topo (raio 1.25 desenhado)
  if (distCrater < 1.45 && input.feetY > craterY - 1.1) return { touching: true, near: true, distance: distCrater };
  // escoamento pela encosta virada ao spawn (7 bolhas, como desenhado)
  const dirX = -Math.sign(spot.x || 1), dirZ = 0.55;
  let minFlow = Infinity;
  for (let i = 0; i < 7; i++) {
    const f = i / 6;
    const lx = spot.x + dirX * (0.9 + f * 3.4), lz = spot.z + dirZ * f * 2.2;
    const ly = craterY - f * (spot.height - 0.9) + 0.12;
    const d = Math.hypot(input.x - lx, input.z - lz);
    minFlow = Math.min(minFlow, d);
    if (d < 0.85 && Math.abs(input.feetY - ly) < 1.15) return { touching: true, near: true, distance: d };
  }
  const distance = Math.min(distCrater, minFlow);
  return { touching: false, near: distance < spot.radius + 1.6, distance };
}

/** v230 agua: aviso/perda de vida SO dentro de agua funda e so depois de
 * tempo submerso — na margem/areia seca nunca avisa nem tira vida. */
export const DROWN_GRACE_SECONDS = 3.5; // v231 ao peito comeca a afogar-se
export function drowningDamage(deepSeconds: number, dt: number): number {
  if (!(deepSeconds > DROWN_GRACE_SECONDS) || !(dt > 0)) return 0;
  return Math.min(24, 7 * dt); // v231 ~7 vida/s ao peito/fundo
}
export function waterWarning(deep: boolean, deepSeconds: number): string {
  if (!deep) return '';
  if (deepSeconds > DROWN_GRACE_SECONDS) return '🫧 Estás a afogar-te — sai da água já!';
  if (deepSeconds > 1.2) return '💦 Água ao peito — estás a afogar-te, volta para a margem!';
  return '';
}

export function validateEnvironmentFx(): boolean {
  return ambientFxFor('forest', [], false, 'auto') === 'off'
    && ambientFxFor('snow', [], false) === 'off'
    && ambientFxFor('desert', [], true, 'auto') === 'off'
    && ambientFxFor('forest', [], false, 'pollen') === 'pollen';
}
