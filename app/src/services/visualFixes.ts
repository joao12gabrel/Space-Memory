// v327 FALHAS VISUAIS PROVADAS (teste browser v320, 2026-12-16):
// placa verde gigante sobre as vias, cavaleiro enorme no endless/FPS/
// luta, moedas/íman/foguete/perseguidor invisíveis, placas nome/vida
// invisíveis ao abrir, rival fora de vista com capacete em primeiro
// plano, correções 2/3 sem mudar a cena. Regras puras e testáveis aqui;
// blueprint/híbrido/refinamento/preview executam-nas.
export const visualFixesVersion = 'falhas-visuais-vista-escala-placas-camara-v327';

/** GLB animado do género (KayKit CC0): cavaleiro só onde pertence. */
export const KAYKIT_GLB_BASE = 'https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/672074b73ba276876a19e8816ecdc5241817ab47/addons/kaykit_character_pack_adventures/Characters/gltf';
/** v352 personagem sem armas fora de combate: Rogue traz arco/adagas no
 * próprio GLB (futebolista armado nas capturas v349) — géneros sem
 * combate usam X Bot animado sem armas; combate mantém KayKit. */
export const XBOT_GLB_URL = 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Xbot.glb';
export const GENRE_GLB_FILE: Record<string, string> = {
  endless: 'Xbot.glb', platform: 'Xbot.glb', fighting: 'Barbarian.glb',
  fps: 'Rogue_Hooded.glb', survival: 'Rogue_Hooded.glb', horror: 'Rogue_Hooded.glb',
  hide: 'Xbot.glb', sports: 'Xbot.glb', fishing: 'Xbot.glb',
  city: 'Xbot.glb', racing: 'Xbot.glb', puzzle: 'Xbot.glb',
  tower: 'Knight.glb', sandbox: 'Xbot.glb', adventure: 'Barbarian.glb',
};
export const genreGlbFile = (genre: string) => GENRE_GLB_FILE[genre] || 'Xbot.glb';
export const genreGlbSource = (genre: string): { fileName: string; sourceUrl: string } => {
  const fileName = genreGlbFile(genre);
  return { fileName, sourceUrl: fileName === 'Xbot.glb' ? XBOT_GLB_URL : `${KAYKIT_GLB_BASE}/${fileName}` };
};
/** GLB KayKit com arma visível no modelo (arco/adagas/espada/cajado). */
export const glbHasVisibleWeapon = (fileName = '') => /Rogue|Knight|Barbarian|Mage/.test(fileName);

/** Escala humana real: ator nunca gigante nem minúsculo. */
export function humanActorScale(sx = 1, sy = 1, sz = 1): { sx: number; sy: number; sz: number } {
  const c = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.abs(Number.isFinite(v) ? v : 1) || 1));
  return { sx: c(sx, 0.8, 1.1), sy: c(sy, 0.85, 1.05), sz: c(sz, 0.8, 1.1) };
}

/** Sinalização nunca sobre as vias nem à frente da câmara (endless):
 *  placas vão para as paredes laterais, pequenas e fora das 3 faixas. */
export function signBlocksView(o: { name: string; x: number; y: number; z: number; sx: number; sy: number }): boolean {
  if (!/sinal|placa|cartaz|painel/i.test(o.name)) return false;
  return Math.abs(o.x) < 2.6 && o.y > 0.6 && o.sx > 0.8; // sobre as faixas, à altura dos olhos
}
export function signSideSpot(index: number): { x: number; y: number; ry: number; sx: number; sy: number } {
  const side = index % 2 === 0 ? -1 : 1;
  return { x: side * 3.02, y: 1.55, ry: side < 0 ? 90 : -90, sx: 0.08, sy: 0.34 };
}

/** Primeiros metros do endless: moedas/íman/foguete/perseguidor visíveis. */
export const ENDLESS_OPENING = {
  coinStartZ: -3.2, coinStep: 1.15, coinSize: 0.46,
  magnet: { x: -1.7, y: 0.25, z: -7.6, size: 0.72 },
  rocket: { x: 1.7, y: 0.45, z: -11.5, size: 0.68 },
  chaser: { x: -0.95, z: 2.3 },
} as const;

/** Câmara por género que vê o jogo (não o capacete): luta lateral
 *  afastada com os dois lutadores e o ringue inteiro; endless atrás
 *  longe o bastante para as 3 faixas e os power-ups. */
export function genreCameraFix(genre: string, sceneKind = ''): { mode: string; yaw: number; pitch: number; zoom: number } | null {
  if (genre === 'fighting') return { mode: 'side', yaw: 90, pitch: 18, zoom: 0.92 };
  if (sceneKind.startsWith('endless-metro')) return { mode: 'behind', yaw: 0, pitch: 24, zoom: 0.95 }; // v354 afastada, menos de cima: 3 faixas e jogador à escala
  if (genre === 'sandbox' || sceneKind.startsWith('sandbox')) return { mode: 'behind', yaw: 0, pitch: 16, zoom: 1.05 }; // v354 voxel atrás afastada
  if (genre === 'sports') return { mode: 'behind', yaw: 0, pitch: 32, zoom: 2.05 };
  if (genre === 'fishing' || sceneKind === 'fishing') return { mode: 'behind', yaw: 0, pitch: 22, zoom: 1.05 }; // v355 pescador visível no cais, lago à frente
  return null;
}

/**
 * Placas nome/vida ao abrir: a projeção antiga usava foco/câmara do HUD
 * ainda a zeros e zoom de 1ª pessoa, e as placas caíam fora do ecrã.
 * Aqui projeta-se a partir do jogador com a câmara real do género e
 * devolve percentagens dentro do ecrã (ou null se atrás/fora).
 */
export function plateScreenPos(
  plate: { x: number; z: number },
  player: { x: number; z: number },
  camera: { yaw: number; pitch: number; zoom: number; firstPerson?: boolean },
): { leftPct: number; topPct: number } | null {
  const dx = plate.x - player.x; const dz = plate.z - player.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 32) return null;
  const yaw = (camera.yaw || 0) * Math.PI / 180;
  // Frente da câmara no plano XZ (convenção yaw do estúdio: 0 = -Z).
  const fx = -Math.sin(yaw); const fz = -Math.cos(yaw);
  const rx = Math.cos(yaw); const rz = -Math.sin(yaw);
  const ahead = dx * fx + dz * fz;
  const side = dx * rx + dz * rz;
  if (ahead < 1.2) return null; // atrás da câmara não se desenha
  const zoom = camera.firstPerson ? 1 : Math.max(0.6, Math.min(2.2, camera.zoom || 1.2));
  const focal = 46 * zoom;
  const leftPct = 50 + (side / ahead) * focal;
  const topPct = 52 - (2.1 / ahead) * focal * 0.62 - Math.max(0, (camera.pitch || 20) - 18) * 0.12;
  if (leftPct < 4 || leftPct > 96 || topPct < 6 || topPct > 88) return null;
  return { leftPct: Math.round(leftPct * 10) / 10, topPct: Math.round(topPct * 10) / 10 };
}

export function validateVisualFixes(): boolean {
  const sign = { name: 'Sinal do metro 1', x: 0, y: 1.92, z: 1.7, sx: 1.7, sy: 0.42 };
  const side = signSideSpot(0);
  const plate = plateScreenPos({ x: 2, z: -12 }, { x: 0, z: 0 }, { yaw: 0, pitch: 0, zoom: 1, firstPerson: true });
  const behind = plateScreenPos({ x: 0, z: 6 }, { x: 0, z: 0 }, { yaw: 0, pitch: 0, zoom: 1, firstPerson: true });
  const fightCam = genreCameraFix('fighting');
  const endlessCam = genreCameraFix('endless', 'endless-metro');
  const scale = humanActorScale(2.4, 2.2, 2.4);
  return signBlocksView(sign) && Math.abs(side.x) > 2.6 && side.sx < 0.2
    && genreGlbFile('endless') !== 'Knight.glb' && genreGlbFile('fps') !== 'Knight.glb'
    && genreGlbFile('fighting') !== 'Knight.glb' && genreGlbFile('tower') === 'Knight.glb'
    && genreGlbFile('sports') === 'Xbot.glb' && genreGlbFile('sandbox') === 'Xbot.glb' && !glbHasVisibleWeapon(genreGlbFile('sports'))
    && scale.sy <= 1.05 && scale.sx <= 1.1
    && ENDLESS_OPENING.magnet.z > -10 && ENDLESS_OPENING.rocket.z > -14
    && ENDLESS_OPENING.coinStartZ > -5 && ENDLESS_OPENING.chaser.z > 0
    && !!fightCam && fightCam.mode === 'side' && fightCam.zoom < 1.1
    && !!endlessCam && endlessCam.zoom <= 1.0 && endlessCam.pitch <= 24
    && genreCameraFix('fishing', 'fishing')?.zoom === 1.05 && genreCameraFix('fishing', 'fishing')?.yaw === 0
    && !!plate && plate.leftPct > 50 && plate.topPct < 52 && behind === null;
}
