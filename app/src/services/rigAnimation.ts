// andar-realista-bracos-pes-poeira-sons-v219 animacoes-genero-rig-arma-chute-vida-v214: vida por género.
// 1) Se o GLB traz clips reais (walk/run/aim/kick...), o AnimationMixer usa-os.
// 2) Se traz esqueleto sem clip do género, posamos os ossos por código
//    (braços a mirar com arma, perna a chutar, murro, andar/correr/agachar).
// 3) Sem esqueleto (ex.: gnomo estático), o corpo inteiro ganha vida
//    (respiração, balanço, inclinação) — nunca inventamos ossos que não há.
import type { Animation3DKind } from './studio3d';

export type BoneRole = 'hips' | 'spine' | 'chest' | 'head' | 'armL' | 'armR' | 'foreL' | 'foreR' | 'legL' | 'legR' | 'shinL' | 'shinR' | 'footL' | 'footR';

/** Reconhece ossos pelos nomes comuns (Mixamo, Blender, Unity, PT). */
export function boneRole(rawName: string): BoneRole | null {
  const n = rawName.toLowerCase().replace(/[^a-z]/g, '');
  const left = /left|esquerd|(^|[^a-z])l($|[^a-z])/.test(rawName.toLowerCase()) || /left/.test(n);
  const side = left ? 'L' : 'R';
  if (/hips|pelvis|bacia|anca/.test(n)) return 'hips';
  if (/chest|peito|upperchest/.test(n)) return 'chest';
  if (/spine|coluna|tronco/.test(n)) return 'spine';
  if (/head|cabeca/.test(n) && !/headtop/.test(n)) return 'head';
  if (/forearm|antebraco|lowerarm|elbow|cotovelo/.test(n)) return `fore${side}` as BoneRole;
  if (/upperarm|braco|arm|shoulder|ombro/.test(n) && !/forearm/.test(n)) return `arm${side}` as BoneRole;
  if (/shin|canela|lowerleg|calf|joelho|knee/.test(n)) return `shin${side}` as BoneRole;
  if (/foot|pe|toe|dedo/.test(n)) return `foot${side}` as BoneRole;
  if (/upleg|upperleg|thigh|coxa|perna|leg/.test(n)) return `leg${side}` as BoneRole;
  return null;
}

/** Animação do botão X/ataque conforme o género do jogo. */
export function genreAttackAnimation(profileId?: string): Animation3DKind {
  switch (profileId) {
    case 'fps': case 'survival': case 'stealth': return 'aim'; // mão da arma para a frente
    case 'sports': return 'kick'; // chutar a bola com o pé
    case 'fighting': return 'punch'; // murro
    case 'adventure': return 'attack'; // espada
    default: return 'attack';
  }
}

/** v227 extensao do soco 0..1: guarda -> mao totalmente a frente -> guarda.
 * Rapido a sair, breve pausa no impacto, volta controlada (nao e seno mole). */
export function punchExtension(t: number): number {
  const cycle = ((t * 5.2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  const u = cycle / (Math.PI * 2); // 0..1 por soco de um braco
  if (u < 0.32) { const k = u / 0.32; return k * k * (3 - 2 * k); }        // sai
  if (u < 0.45) return 1;                                                    // impacto
  if (u < 0.8) { const k = (u - 0.45) / 0.35; return 1 - k * k * (3 - 2 * k); } // volta a guarda
  return 0;                                                                  // guarda
}
export type PoseAngles = Partial<Record<BoneRole, [number, number, number]>>; // graus [x,y,z]
const D = Math.PI / 180;
export const poseRad = (a: [number, number, number]): [number, number, number] => [a[0] * D, a[1] * D, a[2] * D];

/** Pose procedural por animação e tempo (segundos). Braços/pernas opostos,
 *  joelhos/cotovelos dobram, pés acompanham — vida, não boneco rígido. */
export const LOCOMOTION_VERSION='glb-npc-inimigo-heroi-bracos-swipe-camara-v228 andar-realista-bracos-pes-poeira-sons-v219';
/** v228 geometria do heroi: ombros FORA do tronco e inclinacao base para
 * fora. Antes o pivo em x=+-0.30 com raio 0.09 entrava no tronco (meia
 * largura 0.23) e a rotacao z tinha o sinal trocado (rodava para dentro),
 * por isso os bracos ficavam dentro do corpo. */
export const HERO_TORSO_HALF_WIDTH = 0.21;
export const HERO_SHOULDER_X = 0.40;
export const HERO_ARM_RADIUS = 0.075;
export const HERO_ARM_OUTWARD_RAD = 0.24; // ~14 graus para fora, solto/natural
export const heroArmInnerEdge = () => HERO_SHOULDER_X - HERO_ARM_RADIUS; // > tronco
/** Sinal z que afasta o braco do corpo (esquerdo negativo, direito positivo). */
export const heroArmOutwardZ = (role: string): number =>
  role === 'armL' ? -HERO_ARM_OUTWARD_RAD : role === 'armR' ? HERO_ARM_OUTWARD_RAD
  : role === 'foreL' ? -0.07 : role === 'foreR' ? 0.07 : 0;
/** Fase da passada ligada à DISTÂNCIA (não ao relógio): os pés não deslizam. */
export function advanceGaitPhase(phase:number,speed:number,dt:number,running=false){
 const stride=running?2.35:1.55; // metros por ciclo completo (2 passos)
 return phase+Math.max(0,speed)*Math.max(0,Math.min(.05,dt))/stride*Math.PI*2;
}
/** Devolve 0,1 ou 2 apoios de pé cruzados entre fases (cada meia volta). */
export function footfallsBetween(prev:number,next:number){
 const a=Math.floor(prev/Math.PI),b=Math.floor(next/Math.PI);return Math.max(0,Math.min(3,b-a));
}
export function poseAngles(animation: Animation3DKind, t: number, phaseOverride?:number): PoseAngles {
  const s = Math.sin, c = Math.cos;
  switch (animation) {
    case 'aim': { // arma: dois braços para a frente, cotovelos firmes, respiração curta, recuo
      const recoil = Math.max(0, s(t * 7)) * 4;
      return {
        armR: [-88 + recoil, 0, -6], foreR: [-8, 0, 0],
        armL: [-78 + recoil, 18, 22], foreL: [-26, 0, 0],
        chest: [4, -14, 0], head: [2 + s(t * 1.8) * 1.2, 10, 0],
        legL: [-16, 0, 4], shinL: [18, 0, 0], legR: [14, 0, -5], shinR: [10, 0, 0], hips: [2, -8, 0],
      };
    }
    case 'kick': { // chute: perna direita balança para trás e dispara, braços equilibram
      const k = s(t * 3.4); const power = Math.pow(Math.max(0, k), 1.4);
      return {
        legR: [-18 - power * 78, 0, -4], shinR: [30 + Math.max(0, -k) * 55 - power * 22, 0, 0], footR: [-power * 30, 0, 0],
        legL: [8, 0, 5], shinL: [14, 0, 0],
        armL: [-power * 55, 0, 28], foreL: [-30, 0, 0], armR: [power * 48, 0, -30], foreR: [-24, 0, 0],
        chest: [6 + power * 10, -power * 22, 0], head: [4, power * 12, 0], hips: [0, -power * 18, 3],
      };
    }
    case 'punch': { // v227 SOCO: mao sai da guarda, estica a frente e VOLTA; outra mao guarda a cara
      const r = punchExtension(t), l = punchExtension(t + Math.PI / 5.2);
      return {
        armR: [-46 - r * 50, -r * 14, -8 + r * 6], foreR: [-108 + r * 104, 0, 0],
        armL: [-46 - l * 50, l * 14, 8 - l * 6], foreL: [-108 + l * 104, 0, 0],
        chest: [10 + Math.max(r, l) * 6, (l - r) * 34, (r - l) * 4], head: [7, (l - r) * 14, 0],
        legL: [-24 - r * 8, 0, 6], shinL: [30, 0, 0], footL: [-8, 0, 0],
        legR: [20 + l * 8, 0, -6], shinR: [24, 0, 0], footR: [14, 0, 0],
        hips: [4, (l - r) * 22, 0],
      };
    }
    case 'walk': case 'walkback': case 'run': {
      const run = animation === 'run'; const dir = animation === 'walkback' ? -1 : 1;
      const g = (phaseOverride ?? t * (run ? 9.5 : 5.6)) * dir; const amp = run ? 62 : 42;
      return {
        legL: [s(g) * amp, 0, 2], legR: [s(g + Math.PI) * amp, 0, -2],
        shinL: [Math.max(0, s(g - 0.7)) * (run ? 85 : 55), 0, 0], shinR: [Math.max(0, s(g + Math.PI - 0.7)) * (run ? 85 : 55), 0, 0],
        footL: [(s(g+0.55)*30-Math.max(0,c(g))*16)*dir,0,0], footR: [(s(g+Math.PI+0.55)*30-Math.max(0,-c(g))*16)*dir,0,0],
        armL: [s(g + Math.PI) * amp * 0.85, 0, 8], armR: [s(g) * amp * 0.85, 0, -8],
        foreL: [-(run ? 70 : 28) - Math.max(0, s(g)) * 18, 0, 0], foreR: [-(run ? 70 : 28) - Math.max(0, -s(g)) * 18, 0, 0],
        chest: [run ? 14 : 5, s(g) * 7, s(g) * 2.5], hips: [0, -s(g) * 6, s(g) * 3], head: [run ? 6 : 2, -s(g) * 4, 0],
      };
    }
    case 'crouch':
      return { legL: [-72, 0, 8], legR: [-72, 0, -8], shinL: [95, 0, 0], shinR: [95, 0, 0], chest: [32, 0, 0], head: [-16, 0, 0], armL: [-24, 0, 14], armR: [-24, 0, -14], foreL: [-40, 0, 0], foreR: [-40, 0, 0], hips: [18, 0, 0] };
    case 'jump': {
      const up = Math.abs(s(t * 2.6));
      return { legL: [-38 * up, 0, 6], legR: [24 * up, 0, -6], shinL: [55 * up, 0, 0], shinR: [30 * up, 0, 0], armL: [-150 * up, 0, 24], armR: [-150 * up, 0, -24], chest: [-6 * up, 0, 0], head: [-4, 0, 0] };
    }
    case 'attack': { const a = s(t * 4.6); return { armR: [-40 - Math.max(0, a) * 95, 0, -18], foreR: [-30 + Math.max(0, a) * 24, 0, 0], armL: [a * 26, 0, 20], chest: [8, -a * 26, 0], legL: [-18, 0, 5], legR: [16, 0, -5], shinL: [22, 0, 0], shinR: [16, 0, 0], head: [4, a * 8, 0] }; }
    case 'wave': return { armR: [-155, 0, -18 + s(t * 6) * 26], foreR: [-14 + s(t * 6) * 18, 0, 0], armL: [6, 0, 10], head: [0, s(t * 1.4) * 6, s(t * 6) * 2], chest: [2, 0, s(t * 2) * 2] };
    case 'dance': { const g = t * 5; return { armL: [-90 + s(g) * 55, 0, 34], armR: [-90 + c(g) * 55, 0, -34], foreL: [-40 + s(g * 2) * 30, 0, 0], foreR: [-40 + c(g * 2) * 30, 0, 0], legL: [s(g) * 26, 0, 8], legR: [c(g) * 26, 0, -8], shinL: [Math.max(0, s(g)) * 40, 0, 0], shinR: [Math.max(0, c(g)) * 40, 0, 0], hips: [0, s(g) * 18, s(g * 2) * 6], chest: [6, -s(g) * 14, 0], head: [0, s(g) * 12, s(g) * 5] }; }
    case 'drown': { const g=t*7.2; return { armL:[-128+s(g)*58,0,42],armR:[-128+s(g+Math.PI)*58,0,-42],foreL:[-34+Math.max(0,s(g))*42,0,0],foreR:[-34+Math.max(0,-s(g))*42,0,0],legL:[s(g*1.35)*34,0,7],legR:[s(g*1.35+Math.PI)*34,0,-7],shinL:[42+Math.max(0,s(g))*38,0,0],shinR:[42+Math.max(0,-s(g))*38,0,0],chest:[s(g*.7)*10,s(g)*14,s(g*.9)*8],head:[-18+s(g*1.2)*8,s(g*.8)*12,0] }; } // v231 bracos a bater, cabeca a lutar
    case 'swim': { const g = t * 4.2; return { armL: [s(g) * 120 - 40, 0, 18], armR: [s(g + Math.PI) * 120 - 40, 0, -18], legL: [s(g * 1.6) * 26, 0, 3], legR: [s(g * 1.6 + Math.PI) * 26, 0, -3], shinL: [Math.max(0, s(g * 1.6)) * 34, 0, 0], shinR: [Math.max(0, -s(g * 1.6)) * 34, 0, 0], chest: [10, s(g) * 10, 0] }; }
    case 'idle': default: { // respirar: peito/ombros sobem, cabeça olha, peso muda de pé
      const b = s(t * 1.7);
      return { chest: [b * 2.2, s(t * 0.5) * 3, 0], head: [b * 1.4, s(t * 0.42) * 9, s(t * 0.8) * 1.6], armL: [b * 3.5, 0, 7 + b * 1.5], armR: [-b * 3.5, 0, -7 - b * 1.5], foreL: [-12 - b * 3, 0, 0], foreR: [-12 + b * 3, 0, 0], hips: [0, s(t * 0.5) * 2, s(t * 0.5) * 1.8], legL: [2, 0, 3], legR: [-2, 0, -3], shinL: [5, 0, 0], shinR: [5, 0, 0] };
    }
  }
}

/** Vida de corpo inteiro p/ modelo sem esqueleto (gnomo): graus [rx,ry,rz]+salto. */
export function bodyLife(animation: Animation3DKind, t: number): { rx: number; ry: number; rz: number; bob: number } {
  const s = Math.sin;
  switch (animation) {
    case 'aim': return { rx: 3, ry: -12 + s(t * 1.8) * 2, rz: s(t * 7) * 0.8, bob: s(t * 1.8) * 0.012 };
    case 'kick': { const p = Math.pow(Math.max(0, s(t * 3.4)), 1.4); return { rx: -p * 9, ry: -p * 20, rz: p * 7, bob: p * 0.09 }; }
    case 'punch': { const p = s(t * 5.2); return { rx: 5, ry: p * 18, rz: p * 3, bob: Math.abs(s(t * 5.2)) * 0.03 }; }
    case 'walk': case 'walkback': { const g = t * 5.6 * (animation === 'walkback' ? -1 : 1); return { rx: 4, ry: s(g) * 9, rz: s(g) * 6, bob: Math.abs(Math.cos(g)) * 0.085 }; }
    case 'run': { const g = t * 9.5; return { rx: 13, ry: s(g) * 11, rz: s(g) * 7, bob: Math.abs(Math.cos(g)) * 0.16 }; }
    case 'crouch': return { rx: 14, ry: 0, rz: 0, bob: -0.16 };
    case 'jump': return { rx: -5, ry: 0, rz: s(t * 2.6) * 3, bob: Math.abs(s(t * 2.6)) * 0.22 };
    case 'attack': return { rx: 6, ry: s(t * 4.6) * 16, rz: s(t * 4.6) * 4, bob: Math.abs(s(t * 4.6)) * 0.04 };
    case 'dance': return { rx: s(t * 5) * 5, ry: s(t * 2.5) * 24, rz: s(t * 5) * 8, bob: Math.abs(s(t * 5)) * 0.12 };
    case 'wave': return { rx: 0, ry: s(t * 1.4) * 5, rz: s(t * 6) * 2.5, bob: s(t * 1.7) * 0.015 };
    case 'drown': return { rx:s(t*4.6)*8,ry:s(t*3.8)*14,rz:s(t*5.1)*10,bob:s(t*6.4)*0.09 };
    default: return { rx: s(t * 1.7) * 1.4, ry: s(t * 0.42) * 4, rz: s(t * 0.85) * 1.6, bob: s(t * 1.7) * 0.018 }; // idle respirar
  }
}

export const GENRE_ANIMATION_HINT = 'soco-fisica-sem-atravessar-vida-hud-opcional-v227 andar-realista-bracos-pes-poeira-sons-v219 animacoes-genero-rig-arma-chute-vida-v214';
