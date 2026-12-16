// andar-realista-bracos-pes-poeira-sons-v219 efeitos-explosao-queda-particulas-v209: efeitos especiais realistas do
// jogo (explosão, queda/aterragem, faíscas, fumo, confete, rasto) com
// partículas físicas leves para telemóvel: gravidade, arrasto, ricochete
// no chão, vida/alpha e teto de partículas. Lógica pura e testável; o
// preview projeta e desenha em canvas 2D sobre a cena 3D.
export const gameEffectsVersion = 'efeitos-explosao-queda-particulas-v209 sem-efeitos-chao-constantes-v299';
// v299 regra do Joao: nada de poeira/fumo/rasto no chao ao andar/correr/
// saltar/cair/aterar — interrompe a parte visual. So efeitos pontuais
// com funcao no genero (impacto, golo, explosao pedida), curtos e poucos.
export const DISABLED_GROUND_EFFECTS: EffectKind[] = ['foot-dust','trail','fall-dust','land-ring','smoke'];
export const isGroundOrConstantEffect = (kind: EffectKind) => DISABLED_GROUND_EFFECTS.includes(kind);
export type EffectKind = 'explosion' | 'fall-dust' | 'land-ring' | 'sparks' | 'smoke' | 'confetti' | 'trail' | 'shockwave' | 'foot-dust' | 'splash';
export const EFFECT_LABEL: Record<EffectKind, string> = {
  explosion: '💥 Explosão', 'fall-dust': '🌫️ Poeira da queda', 'land-ring': '⭕ Onda de aterragem',
  sparks: '✨ Faíscas', smoke: '💨 Fumo', confetti: '🎉 Confete', trail: '💨 Rasto', shockwave: '🌀 Onda de choque', 'foot-dust':'🦶 Poeira dos pés', splash:'💦 Salpicos de água',
};
export interface Particle {
  kind: EffectKind; x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  life: number; maxLife: number; size: number; color: string;
  gravity: number; drag: number; bounce: number; floorY: number; spin: number;
}
export const MAX_PARTICLES = 80; // v299 teto baixo
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
// RNG determinístico (seed) — testes reproduzíveis, sem Math.random solto.
export function effectRng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const PALETTES: Record<EffectKind, string[]> = {
  explosion: ['#fff7cc', '#ffd23f', '#ff8c42', '#ef4444', '#7f1d1d'],
  'fall-dust': ['#e7e5e4', '#d6d3d1', '#a8a29e', '#78716c'],
  'land-ring': ['#fef3c7', '#fde68a', '#d6d3d1'],
  sparks: ['#ffffff', '#fde68a', '#f59e0b', '#38bdf8'],
  smoke: ['#e5e7eb', '#9ca3af', '#6b7280', '#374151'],
  confetti: ['#facc15', '#34d399', '#38bdf8', '#f472b6', '#a78bfa'],
  trail: ['#e0f2fe', '#bae6fd', '#a7f3d0'],
  shockwave: ['#ffffff', '#fde68a', '#fca5a5'],
  'foot-dust': ['#e7e5e4','#d6d3d1','#a8a29e','#86efac'],
  splash: ['#ffffff','#bae6fd','#38bdf8','#0284c7'],
};
export interface SpawnOptions { intensity?: number; seed?: number; floorY?: number; dirX?: number; color?: string }
export function spawnEffect(kind: EffectKind, x: number, y: number, z: number, opts: SpawnOptions = {}): Particle[] {
  if (isGroundOrConstantEffect(kind)) return []; // v299 correr/andar nao emite particulas de chao
  const intensity = clamp(opts.intensity ?? 1, 0.2, 3);
  const rnd = effectRng(opts.seed ?? Math.floor(x * 131 + z * 17 + y * 7 + 99));
  const floorY = opts.floorY ?? y;
  const palette = opts.color ? [opts.color, ...PALETTES[kind]] : PALETTES[kind];
  const pick = () => palette[Math.floor(rnd() * palette.length) % palette.length];
  const out: Particle[] = [];
  const push = (p: Partial<Particle> & { vx: number; vy: number; vz: number }) => out.push({
    kind, x, y, z, life: 0, maxLife: 0.8, size: 0.09, color: pick(),
    gravity: -9.8, drag: 0.6, bounce: 0.35, floorY, spin: (rnd() - 0.5) * 12, ...p,
  });
  if (kind === 'explosion') {
    const n = Math.round(34 * intensity);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, up = rnd() * 1.5 - 0.15, sp = (2.2 + rnd() * 5.2) * intensity;
      push({ vx: Math.cos(a) * sp, vy: up * sp * 0.85, vz: Math.sin(a) * sp,
        maxLife: 0.55 + rnd() * 0.9, size: 0.07 + rnd() * 0.16 * intensity, drag: 1.6, bounce: 0.45 });
    }
    // Núcleo de fumo que sobe devagar depois do clarão.
    for (let i = 0; i < 0; i++) { // v299 sem nucleo de fumo
      const a = rnd() * Math.PI * 2;
      push({ kind: 'smoke', vx: Math.cos(a) * (0.4 + rnd()), vy: 1.1 + rnd() * 1.6, vz: Math.sin(a) * (0.4 + rnd()),
        maxLife: 1.1 + rnd() * 1.2, size: 0.22 + rnd() * 0.3, gravity: 1.4, drag: 1.1, bounce: 0 });
    }
  } else if (kind === 'fall-dust' || kind === 'land-ring') {
    const n = Math.round((kind === 'land-ring' ? 20 : 12) * intensity);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.35, sp = (1.4 + rnd() * 2.6) * intensity;
      push({ x: x + Math.cos(a) * 0.25, y: floorY + 0.06, z: z + Math.sin(a) * 0.25,
        vx: Math.cos(a) * sp, vy: 0.35 + rnd() * 1.1 * intensity, vz: Math.sin(a) * sp,
        maxLife: 0.5 + rnd() * 0.75, size: 0.09 + rnd() * 0.17, gravity: -3.2, drag: 2.2, bounce: 0.15 });
    }
  } else if (kind === 'sparks') {
    const dir = opts.dirX ?? 1;
    for (let i = 0; i < Math.round(14 * intensity); i++) {
      push({ vx: dir * (1.5 + rnd() * 4), vy: 1 + rnd() * 3.4, vz: (rnd() - 0.5) * 3.4,
        maxLife: 0.3 + rnd() * 0.55, size: 0.035 + rnd() * 0.05, drag: 0.9, bounce: 0.55 });
    }
  } else if (kind === 'confetti') {
    for (let i = 0; i < Math.round(26 * intensity); i++) {
      const a = rnd() * Math.PI * 2;
      push({ vx: Math.cos(a) * (0.6 + rnd() * 2), vy: 3 + rnd() * 3.6, vz: Math.sin(a) * (0.6 + rnd() * 2),
        maxLife: 1 + rnd() * 1.1, size: 0.06 + rnd() * 0.07, gravity: -5.4, drag: 1.8, bounce: 0.2 });
    }
  } else if (kind === 'smoke') {
    for (let i = 0; i < Math.round(2 * intensity); i++) {
      push({ vx: (rnd() - 0.5) * 0.9, vy: 0.9 + rnd() * 1.4, vz: (rnd() - 0.5) * 0.9,
        maxLife: 0.9 + rnd() * 1.1, size: 0.18 + rnd() * 0.26, gravity: 1.2, drag: 1, bounce: 0 });
    }
  } else if (kind === 'shockwave') {
    const n = 18;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, sp = 5.2 * intensity;
      push({ y: floorY + 0.12, vx: Math.cos(a) * sp, vy: 0.15, vz: Math.sin(a) * sp,
        maxLife: 0.42, size: 0.11, gravity: 0, drag: 3.4, bounce: 0 });
    }
  } else if (kind === 'foot-dust' || kind === 'splash') {
    const splash=kind==='splash'; const n=Math.round((splash?12:4)*intensity);
    for(let i=0;i<n;i++){const a=rnd()*Math.PI*2,sp=(splash?0.7:0.35)+rnd()*(splash?1.8:1.1)*intensity;
      push({x:x+Math.cos(a)*0.16,y:floorY+0.05,z:z+Math.sin(a)*0.16,
      vx:Math.cos(a)*sp-(opts.dirX??0)*0.35,vy:(splash?1.4:0.35)+rnd()*(splash?2.2:0.8)*intensity,vz:Math.sin(a)*sp,
      maxLife:splash?0.45+rnd()*0.5:0.5+rnd()*0.65,size:splash?0.035+rnd()*0.06:0.08+rnd()*0.14,
      gravity:splash?-9.8:-2.4,drag:splash?0.7:2.6,bounce:splash?0.25:0});}
  } else { // trail
    for (let i = 0; i < Math.round(2 * intensity); i++) {
      push({ vx: -(opts.dirX ?? 1) * (0.5 + rnd()), vy: 0.25 + rnd() * 0.7, vz: (rnd() - 0.5) * 0.8,
        maxLife: 0.35 + rnd() * 0.4, size: 0.07 + rnd() * 0.1, gravity: -1.6, drag: 2.4, bounce: 0 });
    }
  }
  return out;
}
/** Avança partículas: gravidade, arrasto exponencial, ricochete no chão. */
export function stepParticles(list: Particle[], dt: number): Particle[] {
  const step = clamp(dt, 0, 0.05);
  const out: Particle[] = [];
  for (const p of list) {
    const life = p.life + step;
    if (life >= p.maxLife) continue;
    const dragF = Math.exp(-p.drag * step);
    let vx = p.vx * dragF, vz = p.vz * dragF;
    let vy = p.vy + p.gravity * step;
    let x = p.x + vx * step, y = p.y + vy * step, z = p.z + vz * step;
    if (y < p.floorY + 0.03 && vy < 0) {
      y = p.floorY + 0.03;
      vy = p.bounce > 0 ? -vy * p.bounce : 0;
      vx *= 0.72; vz *= 0.72;
      if (Math.abs(vy) < 0.35) vy = 0;
    }
    out.push({ ...p, x, y, z, vx, vy, vz, life });
  }
  return out.length > MAX_PARTICLES ? out.slice(out.length - MAX_PARTICLES) : out;
}
export const particleAlpha = (p: Particle) => {
  const t = clamp(p.life / Math.max(0.01, p.maxLife), 0, 1);
  return p.kind === 'explosion' || p.kind === 'sparks' ? (1 - t) : Math.sin(Math.PI * Math.min(1, t * 1.08)) * (1 - t * 0.35);
};
export const particleGrow = (p: Particle) =>
  p.kind === 'smoke' || p.kind === 'fall-dust' || p.kind === 'land-ring' || p.kind === 'foot-dust' ? 1 + (p.life / p.maxLife) * 1.7 : 1;
/** Tremor de câmara (px) para explosão/aterragem forte — decai com o tempo. */
export function screenShake(intensity: number, ageSec: number, seed = 7): [number, number] {
  if (ageSec < 0 || ageSec > 0.45 || intensity <= 0) return [0, 0];
  const amp = clamp(intensity, 0, 3) * 9 * (1 - ageSec / 0.45);
  const rnd = effectRng(seed + Math.floor(ageSec * 60) * 7919);
  return [(rnd() - 0.5) * 2 * amp, (rnd() - 0.5) * 2 * amp];
}
export const GAME_EFFECTS_HELP = [
  `💥 **Efeitos especiais realistas** (${gameEffectsVersion})`,
  '• No preview jogável: só efeitos pontuais curtos — impacto/faíscas ao atacar ou bater, confete em moeda/golo/vitória. Sem poeira, fumo ou rasto no chão ao andar, correr, saltar, cair ou aterar.',
  '• Partículas com física própria (gravidade, arrasto, ricochete no chão), teto leve para o telemóvel — sem quota nem downloads.',
  '• Testa: Jogo 3D → ▶ Jogar, corre contra um obstáculo/inimigo, salta de alto e ataca.',
].join('\n');

export function validateGameEffects(): boolean {
  const ground = DISABLED_GROUND_EFFECTS.every((k) => spawnEffect(k, 0, 0, 0, { intensity: 3 }).length === 0);
  const punctual = spawnEffect('sparks', 0, 1, 0).length > 0 && spawnEffect('confetti', 0, 1, 0).length > 0;
  const explosion = spawnEffect('explosion', 0, 1, 0, { intensity: 1 });
  return ground && punctual && explosion.length > 0 && explosion.every((pt) => pt.kind !== 'smoke' && pt.maxLife <= 1.5) && MAX_PARTICLES <= 80;
}
