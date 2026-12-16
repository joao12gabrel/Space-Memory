// v297 cidade viva + trânsito: lógica própria leve (não há repo mágico
// de cidade web). Carros NPC seguem rotas em grelha, param no vermelho
// e travam por peões/jogador à frente (nunca atropelam por defeito);
// peões andam nos passeios em circuito. Tudo local, sem API.
import { trafficLightState } from './gameLife';
export const cityLifeVersion = 'cidade-viva-transito-npc-v297';
export interface Vec { x: number; z: number }
// Grelha da cidade: ruas em x=±10 (N-S) e z=-6/8 (E-O), passeios fora.
export const CITY_ROADS = { nsX: [-10, 10], ewZ: [-6, 8], lane: 1.6, half: 16 };
export const CITY_SHOPS = ['Padaria Sol', 'Café Central', 'Loja Tech', 'Mercado Bom Preço', 'Farmácia Vida', 'Livraria Páginas'];
/** Rota retangular de um carro NPC (sentido horário ou inverso). */
export function carRoutePoints(clockwise = true): Vec[] {
  const { nsX, ewZ, lane } = CITY_ROADS;
  const pts: Vec[] = [
    { x: nsX[0] + lane, z: ewZ[0] + lane }, { x: nsX[1] - lane, z: ewZ[0] + lane },
    { x: nsX[1] - lane, z: ewZ[1] - lane }, { x: nsX[0] + lane, z: ewZ[1] - lane },
  ];
  return clockwise ? pts : [...pts].reverse();
}
export function pedestrianRoutePoints(seed = 0): Vec[] {
  const off = 3.4 + (Math.abs(seed) % 3) * 0.7;
  return [
    { x: -13.4, z: -2.6 }, { x: 13.4, z: -2.6 }, { x: 13.4, z: 11.4 }, { x: -13.4, z: 11.4 },
  ].map((p, i) => ({ x: p.x + (i % 2 ? -off * 0.12 : off * 0.12), z: p.z }));
}
export interface TrafficStep { x: number; z: number; vx: number; vz: number; ry: number; stopped: boolean; reason: string }
/** Um passo de um carro NPC: segue a rota, pára no vermelho do seu eixo
 * e trava se houver peão/jogador/carro à frente na sua faixa. */
export function stepTrafficCar(
  car: Vec & { wp: number; speed?: number },
  route: Vec[], dt: number, timeSec: number,
  obstacles: Vec[] = [],
): TrafficStep & { wp: number } {
  const target = route[car.wp % route.length];
  const dx = target.x - car.x, dz = target.z - car.z, d = Math.hypot(dx, dz);
  const wp = d < 1.2 ? (car.wp + 1) % route.length : car.wp;
  const t2 = route[wp];
  const ux = (t2.x - car.x), uz = (t2.z - car.z), ud = Math.max(0.001, Math.hypot(ux, uz));
  const dirx = ux / ud, dirz = uz / ud;
  const axis: 'ns' | 'ew' = Math.abs(dirz) > Math.abs(dirx) ? 'ns' : 'ew';
  // Perto de um cruzamento (rua perpendicular) com luz não-verde: pára antes.
  const nearCross = CITY_ROADS.nsX.some((x) => Math.abs(car.x - x) < 5.2) && CITY_ROADS.ewZ.some((z) => Math.abs(car.z - z) < 5.2);
  const approaching = CITY_ROADS.nsX.some((x) => Math.abs(car.x - x) > 2.6 && Math.abs(car.x - x) < 5.2)
    || CITY_ROADS.ewZ.some((z) => Math.abs(car.z - z) > 2.6 && Math.abs(car.z - z) < 5.2);
  if (nearCross && approaching && trafficLightState(timeSec, axis) !== 'green')
    return { x: car.x, z: car.z, vx: 0, vz: 0, ry: Math.atan2(dirx, dirz) * 57.2958, stopped: true, reason: 'semáforo vermelho', wp };
  for (const o of obstacles) {
    const ox = o.x - car.x, oz = o.z - car.z;
    const ahead = ox * dirx + oz * dirz, side = Math.abs(ox * dirz - oz * dirx);
    if (ahead > 0.4 && ahead < 4.6 && side < 1.5)
      return { x: car.x, z: car.z, vx: 0, vz: 0, ry: Math.atan2(dirx, dirz) * 57.2958, stopped: true, reason: 'peão/veículo à frente — travou', wp };
  }
  const speed = car.speed ?? 4.6;
  const vx = dirx * speed, vz = dirz * speed;
  return { x: car.x + vx * dt, z: car.z + vz * dt, vx, vz, ry: Math.atan2(dirx, dirz) * 57.2958, stopped: false, reason: 'a circular na rota', wp };
}
/** Peão no passeio: circuito com chegada suave (arrive) e separação. */
export function stepPedestrian(p: Vec & { wp: number }, route: Vec[], dt: number, others: Vec[] = []): TrafficStep & { wp: number } {
  const target = route[p.wp % route.length];
  const dx = target.x - p.x, dz = target.z - p.z, d = Math.hypot(dx, dz);
  const wp = d < 0.9 ? (p.wp + 1) % route.length : p.wp;
  const t2 = route[wp];
  let vx = t2.x - p.x, vz = t2.z - p.z;
  const ud = Math.max(0.001, Math.hypot(vx, vz));
  const speed = 1.15 * Math.min(1, ud / 2.2);
  vx = vx / ud * speed; vz = vz / ud * speed;
  for (const o of others) { // separação: peões não se atravessam
    const ox = p.x - o.x, oz = p.z - o.z, od = Math.hypot(ox, oz);
    if (od > 0.01 && od < 1.1) { vx += ox / od * 0.7; vz += oz / od * 0.7; }
  }
  return { x: p.x + vx * dt, z: p.z + vz * dt, vx, vz, ry: Math.atan2(vx, vz) * 57.2958, stopped: false, reason: 'a andar no passeio', wp };
}
export const CITY_LIFE_KNOWLEDGE = 'CIDADE VIVA TRANSITO NPC v297 (cidade-viva-transito-npc-v297): genero cidade/mundo aberto dedicado — grelha de ruas e passeios, predios/lojas nomeadas, semaforos funcionais por eixo, carros NPC em rotas que param no vermelho e travam por peoes/jogador a frente (nunca atropelam por defeito), peoes a andar nos passeios com separacao, comboio elevado decorativo, carro do jogador para entrar/sair (Y) e conduzir; sistemas so deste genero, desligados nos outros; motor auxiliar Yuka (steering/separacao NPC) + three-mesh-bvh (raycast/colisao precisa em malhas) preguiçoso, com fallback local.';
export function validateCityLife(): boolean {
  const route = carRoutePoints(true);
  // Carro longe de cruzamento anda; com peão à frente trava; no vermelho pára.
  const moving = stepTrafficCar({ x: 0, z: -4.4, wp: 1 }, route, 0.1, 0, []);
  const braked = stepTrafficCar({ x: 0, z: -4.4, wp: 1 }, route, 0.1, 0, [{ x: 3, z: -4.4 }]);
  // t=10s: eixo ew verde? ciclo 15s: ns verde 0-6, ew verde 7.5-13.5.
  const redStop = stepTrafficCar({ x: -14.2, z: -4.4, wp: 1 }, route, 0.1, 1, []); // a aproximar cruzamento x=-10, ew vermelho em t=1
  const ped = stepPedestrian({ x: -13.4, z: -2.6, wp: 1 }, pedestrianRoutePoints(1), 0.1, []);
  return route.length === 4 && !moving.stopped && moving.x > 0
    && braked.stopped && /travou/.test(braked.reason)
    && redStop.stopped && /vermelho/.test(redStop.reason)
    && ped.x > -13.4 && CITY_SHOPS.length >= 5;
}
