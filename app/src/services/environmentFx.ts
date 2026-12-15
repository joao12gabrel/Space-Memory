// agua-fisica-lava-vulcao-gelo-poeiras-v222: física leve da água e efeitos
// ambientais (lava/vulcão/fogo/gelo/poeira de calor e de frio), puros e
// testáveis sem browser. O ThreeViewport desenha; o preview aplica a física.
import type { WorldEnvironment } from './terrain3d';

export const environmentFxVersion = 'agua-fisica-lava-vulcao-gelo-poeiras-v222+agua-real-todos-glb-cara-heroi-chat-opcional-v226';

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
  const deep = depth > 0.85 && feetDepth > 0.45;
  if (!inWater) return { depth, inWater: false, deep: false, buoyancy: 0, drag: 0, speedFactor: 1, splash: 0 };
  const sub = Math.min(1, feetDepth / 1.1);
  return {
    depth, inWater: true, deep,
    buoyancy: 7.5 * sub + (deep ? 4.5 : 0),
    drag: Math.min(0.92, 0.35 + sub * 0.6),
    speedFactor: deep ? 0.52 : 0.68,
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
  if (override && override !== 'auto') return override;
  const envs = biomes.length > 1 ? biomes : [environment];
  if (volcano) return 'embers';
  if (envs.includes('snow')) return 'cold';
  if (envs.includes('desert') || envs.includes('canyon')) return 'heat';
  return 'pollen';
}

export const AMBIENT_FX_LABEL: Record<AmbientFxKind, string> = {
  auto: '🌦️ Poeiras automáticas', heat: '🔥 Poeira de calor', cold: '🥶 Poeira de frio/neve',
  embers: '🌋 Brasas do vulcão', pollen: '🌿 Pólen/poeira leve', off: '✕ Sem poeiras',
};
