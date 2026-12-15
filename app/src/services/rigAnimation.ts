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
    case 'adventure': return 'sword'; // espada
    default: return 'attack';
  }
}

/** v236 extensao de UM golpe (segundos desde o ataque): antecipacao
 *  (puxa atras) -> disparo -> impacto -> recuperacao. Antes usava o
 *  relogio global e o soco comecava a meio, irrealista. */
export function strikePhase(elapsedSec: number, strikeAt = 0.16, holdUntil = 0.30, total = 0.62): number {
  const t = Math.max(0, Number.isFinite(elapsedSec) ? elapsedSec : 0);
  const ease = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
  if (t < strikeAt * 0.55) return -0.28 * ease(t / (strikeAt * 0.55)); // antecipacao
  if (t < strikeAt) { const k = (t - strikeAt * 0.55) / (strikeAt * 0.45); return -0.28 + 1.28 * (k * k); } // disparo
  if (t < holdUntil) return 1; // impacto
  if (t < total) return 1 - ease((t - holdUntil) / (total - holdUntil)); // volta a guarda
  return 0;
}
export function punchExtension(t: number): number { return Math.max(0, strikePhase(t)); }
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
export function poseAngles(animation: Animation3DKind, tIn: number, phaseOverride?:number): PoseAngles {
  const s = Math.sin, c = Math.cos;
  // v236 golpes usam o tempo DESDE o ataque (animPhase codifica lado+10)
  const strikeT = phaseOverride !== undefined && (animation==='punch'||animation==='sword'||animation==='knife'||animation==='attack') ? phaseOverride % 10 : tIn;
  const strikeSide = phaseOverride !== undefined && phaseOverride >= 10 ? 1 : 0;
  const t = strikeT;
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
    case 'punch': { // v236 SOCO real: guarda -> antecipa -> dispara com passo/anca -> impacto -> volta; braco alterna
      const e = strikePhase(t, 0.16, 0.30, 0.62);
      const hit = Math.max(0, e), wind = Math.max(0, -e);
      const r = strikeSide === 0 ? hit : 0, l = strikeSide === 1 ? hit : 0;
      const guardR = strikeSide === 0 ? wind : 0, guardL = strikeSide === 1 ? wind : 0;
      return {
        armR: [-52 - r * 44 + guardR * 18, -r * 16 + guardR * 10, -10 + r * 7], foreR: [-116 + r * 112 - guardR * 8, 0, 0],
        armL: [-52 - l * 44 + guardL * 18, l * 16 - guardL * 10, 10 - l * 7], foreL: [-116 + l * 112 - guardL * 8, 0, 0],
        chest: [9 + hit * 9 - wind * 4, (l - r) * 38 + (guardR - guardL) * 16, (r - l) * 5], head: [8, (l - r) * 16, 0],
        legL: [-26 - r * 14 + l * 8, 0, 6], shinL: [34 - hit * 10, 0, 0], footL: [-10 + hit * 8, 0, 0],
        legR: [22 + l * 14 - r * 8, 0, -6], shinR: [28 - hit * 8, 0, 0], footR: [16 - hit * 10, 0, 0],
        hips: [5 + hit * 4, (l - r) * 26 + (guardR - guardL) * 12, 0],
      };
    }
    case 'sword': case 'attack': { // v236 ESPADA: levanta diagonal -> corta em arco pelo corpo -> segue -> recupera
      const e = strikePhase(t, 0.24, 0.40, 0.78);
      const slash = Math.max(0, e), wind = Math.max(0, -e);
      return {
        armR: [-38 - wind * 92 + slash * 58, -wind * 34 + slash * 46, -34 + wind * 26 - slash * 30],
        foreR: [-58 - wind * 44 + slash * 62, 0, 0],
        armL: [-18 + wind * 22 - slash * 34, slash * 20, 30 - slash * 12], foreL: [-46 + slash * 18, 0, 0],
        chest: [7 - wind * 5 + slash * 13, wind * 30 - slash * 52, wind * 7 - slash * 9], head: [5, -slash * 18 + wind * 10, 0],
        legL: [-24 - slash * 18, 0, 7], shinL: [34 - slash * 12, 0, 0], footL: [-8, 0, 0],
        legR: [24 + wind * 8 - slash * 6, 0, -7], shinR: [26, 0, 0], footR: [18 - slash * 12, 0, 0],
        hips: [4 + slash * 5, wind * 20 - slash * 34, 0],
      };
    }
    case 'knife': { // v236 FACA: agacha, estocada curta e rapida, recolhe logo
      const e = strikePhase(t, 0.11, 0.20, 0.42);
      const thrust = Math.max(0, e), wind = Math.max(0, -e);
      return {
        armR: [-58 - thrust * 42 + wind * 16, -thrust * 8, -14 + thrust * 6], foreR: [-102 + thrust * 98, 0, 0],
        armL: [-34 - thrust * 18, thrust * 14, 24], foreL: [-72 + thrust * 20, 0, 0],
        chest: [16 + thrust * 12 - wind * 3, -thrust * 22 + wind * 10, thrust * 4], head: [10, thrust * 8, 0],
        legL: [-38 - thrust * 12, 0, 8], shinL: [52 - thrust * 14, 0, 0], footL: [-12, 0, 0],
        legR: [30 - thrust * 6, 0, -8], shinR: [40, 0, 0], footR: [22 - thrust * 14, 0, 0],
        hips: [10 + thrust * 5, -thrust * 16, 0],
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
    case 'punch': { const e = strikePhase(t % 10, 0.16, 0.30, 0.62); return { rx: 5 + Math.max(0,e)*7, ry: e * 24, rz: e * 4, bob: Math.max(0,e) * 0.035 }; }
    case 'walk': case 'walkback': { const g = t * 5.6 * (animation === 'walkback' ? -1 : 1); return { rx: 4, ry: s(g) * 9, rz: s(g) * 6, bob: Math.abs(Math.cos(g)) * 0.085 }; }
    case 'run': { const g = t * 9.5; return { rx: 13, ry: s(g) * 11, rz: s(g) * 7, bob: Math.abs(Math.cos(g)) * 0.16 }; }
    case 'crouch': return { rx: 14, ry: 0, rz: 0, bob: -0.16 };
    case 'jump': return { rx: -5, ry: 0, rz: s(t * 2.6) * 3, bob: Math.abs(s(t * 2.6)) * 0.22 };
    case 'sword': case 'attack': { const e = strikePhase(t % 10, 0.24, 0.40, 0.78); return { rx: 6 + Math.max(0,e)*8, ry: -e * 30, rz: e * 6, bob: Math.max(0,e) * 0.04 }; }
    case 'knife': { const e = strikePhase(t % 10, 0.11, 0.20, 0.42); return { rx: 12 + Math.max(0,e)*9, ry: -e * 18, rz: e * 3, bob: -0.05 + Math.max(0,e) * 0.03 }; }
    case 'dance': return { rx: s(t * 5) * 5, ry: s(t * 2.5) * 24, rz: s(t * 5) * 8, bob: Math.abs(s(t * 5)) * 0.12 };
    case 'wave': return { rx: 0, ry: s(t * 1.4) * 5, rz: s(t * 6) * 2.5, bob: s(t * 1.7) * 0.015 };
    case 'drown': return { rx:s(t*4.6)*8,ry:s(t*3.8)*14,rz:s(t*5.1)*10,bob:s(t*6.4)*0.09 };
    default: return { rx: s(t * 1.7) * 1.4, ry: s(t * 0.42) * 4, rz: s(t * 0.85) * 1.6, bob: s(t * 1.7) * 0.018 }; // idle respirar
  }
}

export const GENRE_ANIMATION_HINT = 'swipe-animais-semaforos-som-espacial-v236 soco-fisica-sem-atravessar-vida-hud-opcional-v227 andar-realista-bracos-pes-poeira-sons-v219 animacoes-genero-rig-arma-chute-vida-v214';
