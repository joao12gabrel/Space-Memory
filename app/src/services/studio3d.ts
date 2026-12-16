// studio-3d-blender-v184 + yaw-null-personagem-real-menus-v186 + jogo-3d-chat-preview-v187: estúdio 3D leve estilo Blender no browser.
// Outliner/camadas, viewport orbitável (render próprio em canvas, sem
// descarregar bibliotecas pesadas), propriedades, timeline com keyframes
// e animações prontas. Personagens: primitivas articuladas ou imagem da
// galeria/chat como sprite 3D. Exporta JSON, OBJ e HTML animado autónomo.
// Honesto: não é o Blender — é um estúdio 3D simples e rápido no telemóvel.
import type { GalleryItem } from '../types/spaceMemory';
import { galleryItemLabel, normText } from './chatGalleryTasks';
import { materialFromText, materialPreset, type Material3DKind } from './materials3d'; // texturas-materiais-animacao-realista-v191
import { DEFAULT_WORLD3D, normalizeWorld3D, terrainPolygons, type World3DConfig } from './terrain3d'; // mundo-grande-terreno-ambientes-v194
export type { World3DConfig, WorldEnvironment } from './terrain3d';
export type { Material3DKind } from './materials3d';
import { DEFAULT_TRADITIONAL_SYSTEMS, sanitizeTraditionalSystems, type TraditionalSystemsConfig } from './gameSystems'; // modo-espectador-sistemas-tradicionais-v224
export type { TraditionalSystemsConfig } from './gameSystems';
import { DEFAULT_HUD, cleanHudForGenre, sanitizeHud, type HudConfig } from './gameHud'; // v302 HUD essencial // soco-fisica-sem-atravessar-vida-hud-opcional-v227
import { DEFAULT_CHEATS, sanitizeCheats, type CheatConfig } from './gameCheats'; // v245 cheats opcionais
import { DEFAULT_PRESENTATION, sanitizePresentation, type PresentationConfig } from './gamePresentation'; // morte-mensagens-ambiente-contagem-publico-v232
import { sanitizePerspective, type Perspective } from './gameView'; // v235 vista/cover/nome-vida
export type { PresentationConfig, DeathStyle } from './gamePresentation';
export type { Perspective } from './gameView';
import { defaultAppearance, sanitizeAccessory, sanitizeAppearance, sanitizeSkinId, sanitizeVehicleKind, skinById, variedAppearance, vehicleById, type AccessoryKind, type CharacterAppearance, type VehicleKind } from './gameSkins';
import { animalById, sanitizeAnimalKind, type AnimalKind } from './gameLife'; // v236 animais/semaforos
import { sanitizeMissions, type GameMission } from './gameHome'; // v237 casas/escadas/folego/missoes
import { DEFAULT_GLB_PLAYER, glbCanBePlayer } from './glbPlayer'; // v280 jogador GLB por omissao
import { prioritizeEssentialObjects } from './sceneBudget'; // v354 essenciais nunca cortados
export type { GameMission, MissionKind } from './gameHome';
 export type { AnimalKind } from './gameLife'; // skins-acessorios-armas-veiculos-fontes-glb-v229
export type { AccessoryKind, VehicleKind } from './gameSkins';
export type { HudConfig, HealthStyle } from './gameHud';

export const studio3dVersion = 'hud-limpo-controlos-genero-default-limpo-v273 sistemas-genero-painel-sincronizado-v267 casas-portas-escadas-subterraneo-folego-missoes-projeto-v237 swipe-animais-semaforos-som-espacial-v236 imagem-personagem-nome-vida-primeira-terceira-cover-preview-feedback-v235 pes-chao-personagens-variados-export-pwa-apk-v234 morte-mensagens-ambiente-contagem-publico-v232 sem-mensagem-obstaculo-afogar-peito-teclado-heroi-rampas-v231 swipe-opcional-lava-mortal-agua-aviso-v230 skins-acessorios-armas-veiculos-fontes-glb-v229 glb-npc-inimigo-heroi-bracos-swipe-camara-v228 studio-3d-blender-v184';
export const STUDIO3D_KEY = 'sm_studio3d_v184';

export type Object3DKind = 'character' | 'ball' | 'sprite' | 'glb' | 'vehicle' | 'animal' | 'traffic-light' | 'house' | 'stairs' | 'hole' | 'cube' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'capsule' | 'plane'; // graficos-3d-limpos-fullscreen-bola-v196: personagem bola
export type Game3DRole = 'player' | 'enemy' | 'npc' | 'item' | 'background' | 'prop'; // jogo-3d-chat-preview-v187
export type ActorBehavior3D = 'idle' | 'talk' | 'patrol' | 'chase' | 'guard' | 'wander' | 'fly'; // jogador-animado-npc-inimigos-spawn-v220
export type SpawnMode3D = 'fixed' | 'random';
export const ACTOR_BEHAVIOR_LABEL: Record<ActorBehavior3D, string> = {
  idle: 'Parado', talk: 'Falar / missão', patrol: 'Patrulhar', chase: 'Perseguir jogador',
  guard: 'Guardar ponto', wander: ' vaguear'.trim(), fly: 'Voar em círculo',
};
export type Animation3DKind = 'none' | 'idle' | 'bounce' | 'spin' | 'wave' | 'walk' | 'walkback' | 'run' | 'jump' | 'dance' | 'attack' | 'crouch' | 'swim' | 'drown' | 'aim' | 'kick' | 'punch' | 'sword' | 'knife';

export interface Keyframe3D {
  frame: number;
  x: number; y: number; z: number;
  rx: number; ry: number; rz: number;
  sx: number; sy: number; sz: number;
}

export interface GlbMeshData { // glb-datasets-gamestudio-ai-v197
  fileName: string; animations: string[]; meshCount: number; triangleCount: number;
  positions: number[]; indices: number[]; faceColors: string[];
  upright?: boolean; bounds?: [number, number, number]; repairVersion?: number; // v207: 2 = sem auto-rotação, bounds preservados
  sourceKey?: string; sourceUrl?: string; sourceKind?: 'glb' | 'gltf'; // v208 Three.js: original com texturas/skinning/clips
}
// glb-endireitar-camara-closeup-audio-v205: personagem importada deitada/
// descentrada/escala errada é endireitada, centrada nos pés e escalada pela
// altura (teto horizontal p/ braços em T não explodirem). Rotação manual
// opcional para assets fora do padrão Y-up do glTF.
export type GlbRepairRotation = 'none' | 'x' | 'y' | 'z';
export const GLB_REPAIR_VERSION = 2;
export function repairGlbMesh(mesh: GlbMeshData, rotation: GlbRepairRotation = 'none'): GlbMeshData {
  // v207: NUNCA rodar automaticamente um GLB válido só pelas proporções —
  // um carro/quadrupede/arma é legitimamente mais comprido (Z) ou largo (X)
  // que alto e a heurística antiga deitava-o de costas. glTF é Y-up por
  // especificação; só a rotação manual explícita (botões) roda.
  if (rotation === 'none' && mesh.repairVersion === GLB_REPAIR_VERSION && mesh.upright
      && Array.isArray(mesh.bounds) && mesh.bounds.every((v) => Number.isFinite(v) && v > 0)) {
    return mesh; // já reparado: preservar posições e bounds exatamente
  }
  let pts: Array<[number, number, number]> = [];
  for (let i = 0; i + 2 < mesh.positions.length; i += 3) {
    const q: [number, number, number] = [mesh.positions[i], mesh.positions[i + 1], mesh.positions[i + 2]];
    pts.push(q.every(Number.isFinite) ? q : [0, 0, 0]);
  }
  if (!pts.length) return { ...mesh, repairVersion: GLB_REPAIR_VERSION };
  const spans = () => { const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity]; for(const q of pts)for(let a=0;a<3;a++){mn[a]=Math.min(mn[a],q[a]);mx[a]=Math.max(mx[a],q[a]);} return {mn,mx,span:mx.map((v,a)=>Math.max(0.001,v-mn[a]))}; };
  if (rotation === 'x') pts = pts.map(([x,y,z]) => [x, z, -y]);
  else if (rotation === 'y') pts = pts.map(([x,y,z]) => [-x, y, -z]);
  else if (rotation === 'z') pts = pts.map(([x,y,z]) => [-y, x, z]);
  const { mn, mx, span } = spans();
  const scale = Math.min(1.9 / span[1], 2.7 / Math.max(span[0], span[2]));
  const cx=(mn[0]+mx[0])/2, cz=(mn[2]+mx[2])/2, h=span[1]*scale;
  const positions = pts.flatMap(([x,y,z]) => [
    Math.round((x-cx)*scale*1000)/1000,
    Math.round(((y-mn[1])*scale-h/2)*1000)/1000,
    Math.round((z-cz)*scale*1000)/1000,
  ]);
  return { ...mesh, positions, upright: true, repairVersion: GLB_REPAIR_VERSION, bounds: [span[0]*scale, h, span[2]*scale] };
}

/** Valida/sanea geometria GLB guardada/importada: índices dentro do intervalo,
 * múltiplos de 3, sem triângulos degenerados, cores alinhadas às faces. */
export function sanitizeGlbMesh(mesh: GlbMeshData | undefined | null): GlbMeshData | undefined {
  // v280: GLB remoto leve (so sourceUrl, sem geometria guardada) e valido:
  // o ThreeViewport carrega o original comprimido da fonte licenciada.
  if (mesh && typeof mesh.sourceUrl === 'string' && /^https:\/\//i.test(mesh.sourceUrl)
      && (!Array.isArray(mesh.positions) || mesh.positions.length < 9)) {
    return { fileName: String(mesh.fileName || 'personagem.glb').slice(0, 100),
      animations: Array.isArray(mesh.animations) ? mesh.animations.map(String).slice(0, 24) : [],
      meshCount: Math.max(1, Math.round(Number.isFinite(mesh.meshCount) ? mesh.meshCount : 1)),
      triangleCount: Math.max(0, Math.round(Number.isFinite(mesh.triangleCount) ? mesh.triangleCount : 0)),
      positions: [], indices: [], faceColors: [], upright: true,
      bounds: Array.isArray(mesh.bounds) && mesh.bounds.length === 3 && mesh.bounds.every((v) => Number.isFinite(v) && v > 0) ? mesh.bounds as [number, number, number] : [0.9, 1.9, 0.9],
      repairVersion: GLB_REPAIR_VERSION, sourceUrl: mesh.sourceUrl.slice(0, 600), sourceKind: 'glb' };
  }
  if (!mesh || !Array.isArray(mesh.positions) || !Array.isArray(mesh.indices)) return undefined;
  const vertCount = Math.floor(mesh.positions.length / 3);
  if (vertCount < 3) return undefined;
  const positions = mesh.positions.slice(0, vertCount * 3).map((v) => (Number.isFinite(v) ? v : 0));
  const indices: number[] = []; const faceColors: string[] = [];
  const srcColors = Array.isArray(mesh.faceColors) ? mesh.faceColors : [];
  for (let t = 0; t + 2 < mesh.indices.length; t += 3) {
    const [a, b, c] = [mesh.indices[t], mesh.indices[t + 1], mesh.indices[t + 2]];
    if (![a, b, c].every((i) => Number.isInteger(i) && i >= 0 && i < vertCount)) continue;
    if (a === b || b === c || a === c) continue;
    indices.push(a, b, c);
    const col = srcColors[t / 3];
    faceColors.push(typeof col === 'string' && /^#[0-9a-f]{6}$/i.test(col) ? col : '#10b981');
  }
  if (!indices.length) return undefined;
  const bounds = Array.isArray(mesh.bounds) && mesh.bounds.length === 3
    && mesh.bounds.every((v) => Number.isFinite(v) && v > 0)
    ? mesh.bounds as [number, number, number] : undefined;
  return {
    fileName: String(mesh.fileName || 'personagem.glb').slice(0, 100),
    animations: Array.isArray(mesh.animations) ? mesh.animations.map(String).slice(0, 24) : [],
    meshCount: Math.max(1, Math.round(Number.isFinite(mesh.meshCount) ? mesh.meshCount : 1)),
    triangleCount: Math.max(indices.length / 3, Math.round(Number.isFinite(mesh.triangleCount) ? mesh.triangleCount : 0)),
    positions, indices, faceColors,
    upright: mesh.upright === true, bounds,
    repairVersion: Number.isFinite(mesh.repairVersion) ? mesh.repairVersion : undefined,
    sourceKey: typeof mesh.sourceKey === 'string' && /^glb_[a-z0-9_]+$/i.test(mesh.sourceKey) ? mesh.sourceKey : undefined,
    sourceUrl: typeof mesh.sourceUrl === 'string' && /^https:\/\//i.test(mesh.sourceUrl) ? mesh.sourceUrl.slice(0, 600) : undefined,
    sourceKind: mesh.sourceKind === 'gltf' ? 'gltf' : mesh.sourceKind === 'glb' ? 'glb' : undefined,
  };
}

export interface Object3D {
  id: string;
  name: string;
  kind: Object3DKind;
  galleryId?: string;
  imageUrl?: string; // yaw-null-personagem-real-menus-v186: URL remota da imagem real (data URLs ficam na galeria)
  collection: string;
  role?: Game3DRole; // jogo-3d-chat-preview-v187: papel jogável do objeto
  color: string;
  roughness: number; // 0..1 (visual)
  metallic: number; // 0..1 (visual)
  material?: Material3DKind; // texturas-materiais-animacao-realista-v191
  textureScale?: number; textureStrength?: number; emissive?: number; opacity?: number;
  // assets-texturas-licenciados-v192: textura real licenciada/importada/galeria
  textureGalleryId?: string; textureImageUrl?: string; textureName?: string;
  textureAttribution?: string; textureLicense?: string; textureSourceUrl?: string;
  glb?: GlbMeshData; // glb-datasets-gamestudio-ai-v197: geometria GLB importada
  x: number; y: number; z: number;
  rx: number; ry: number; rz: number; // graus
  sx: number; sy: number; sz: number;
  visible: boolean;
  locked: boolean;
  animation: Animation3DKind;
  animPhase?: number; // v219 fase da passada (runtime, ligada à distância)
  behavior?: ActorBehavior3D; objective?: string; dialogue?: string; // v220 NPC/inimigo
  spawnMode?: SpawnMode3D; spawnRadius?: number; actorSpeed?: number; actorHealth?: number;
  skinId?: string; accessory?: AccessoryKind; vehicleKind?: VehicleKind; animalKind?: AnimalKind; appearance?: CharacterAppearance; // v234 cara/idade/forma proprias
  doorOpen?: boolean; // v237 porta da casa (runtime/preview)
  animSpeed: number;
  animAmp: number;
  keyframes: Keyframe3D[];
}

// game-chat-logica-ilimitada-moedas-menus-gps-minimapa-v218: logica de jogo
// como grafo extensivel (gatilho -> condicao/limiar -> acao), sem fechar o
// criador numa so mecanica. Moedas, menu inicial/pausa, GPS e minimapa sao
// dados do projeto: chat, Estudio e preview leem exatamente o mesmo config.
export type LogicTrigger = 'start'|'coin'|'item'|'enemy-hit'|'attack'|'jump'|'interact'|'timer'|'score'|'reach-gps'|'death'|'respawn'|'reload'|'powerup'|'spectate'; // v224
export type LogicAction = 'score'|'coins'|'lives'|'message'|'win'|'lose'|'speed'|'jump'|'teleport-spawn'|'effect'|'spectator'|'respawn'|'ammo'|'health'; // v224
export interface GameLogicRule {
  id: string; name: string; trigger: LogicTrigger; threshold?: number;
  action: LogicAction; value: number; message?: string; enabled: boolean;
}
export interface GameLogicConfig {
  coinsEnabled: boolean; coinValue: number; coinTarget: number;
  menuEnabled: boolean; menuTitle: string; menuSubtitle: string;
  menuStyle: 'classic'|'neon'|'fantasy'|'minimal'|'racing'; menuColor: string; startLabel: string; shopEnabled: boolean; settingsEnabled: boolean; // npc-ia-local-menus-agua-controlos-v225
  minimapEnabled: boolean; gpsEnabled: boolean; gpsLabel: string; gpsX: number; gpsZ: number;
  chatEnabled: boolean; chatTitle: string; // v226 chat no jogo OPCIONAL, so quando pedido
  swipeCamera?: boolean; // v230 deslize camara opcional por jogo (undefined = IA decide pelo genero)
  perspective?: Perspective; nameplates?: boolean; coverEnabled?: boolean; feedbackLog?: string[]; // v235 por jogo
  staminaEnabled?: boolean; enemyAlertEnabled?: boolean; missions?: GameMission[]; // v237 folego/alerta/missoes
  weaponIndex?: number; weaponEffect?: string; weaponHudStyle?: string; grenadesEnabled?: boolean; // v302 arma/efeito/HUD editaveis pelo chat
  cheats?: CheatConfig; // v245 opcional, desligado por omissao
  blueprint?: StoredGameBlueprint; // v252 Miniplex ECS + fontes + sistemas criados
  blueprintSyncedFor?: string; // v267 género/blueprint já sincronizado com painel/controlos/skill
  rules: GameLogicRule[]; variables: Record<string, number>;
  systems: TraditionalSystemsConfig; // v224 espectador/respawn/municoes/inventario/killfeed/placar/ronda/powerups
  hud: HudConfig; // v227
  presentation: PresentationConfig; // v232 morte/mensagens/contagem/publico HUD opcional por jogo + vida 0..100 personalizavel
}
export interface StoredGameBlueprint { // v252 + v253 apresentação manda na cena
  version: string; title: string; genre: string; environment: string; objective: string;
  entities: Array<{ id: string; name: string; components: string[] }>;
  systems: Array<{ id: string; name: string; trigger: string; variable: string; delta: number; created: boolean; description: string }>;
  variables: Record<string, number>; missingSystems: string[];
  sources: Array<{ title: string; url: string; origin: string; snippet?: string; imageUrl?: string; license?: string; attribution?: string }>; // v257
  attempt: number; learnedFromPrevious: string[];
  sceneKind?: string; layout?: string; variant?: string; // v288 penalty|full11|sandbox-voxel
  camera?: { mode: string; yaw: number; pitch: number; zoom: number };
  palette?: { sky: string; ground: string; accent: string; menu: string };
  relevant?: Record<string, boolean>;
  originPrompt?: string; // v321 prompt que criou a cena
}
export const DEFAULT_GAME_LOGIC: GameLogicConfig = {
  coinsEnabled: false, coinValue: 10, coinTarget: 10, // v267 só género/pedido
  menuEnabled: false, menuTitle: '', menuSubtitle: 'Toca em Jogar para começar', menuStyle: 'classic', menuColor: '#10b981', startLabel: 'Jogar', shopEnabled: false, settingsEnabled: true, // v267 loja só género/pedido
  minimapEnabled: false, gpsEnabled: false, gpsLabel: 'Objetivo', gpsX: 6, gpsZ: -6, // v267 GPS/minimapa só género/pedido
  chatEnabled: false, chatTitle: 'Chat do jogo', // v226 desligado por omissao
  rules: [], variables: {}, systems: { ...DEFAULT_TRADITIONAL_SYSTEMS }, hud: { ...DEFAULT_HUD }, presentation: { ...DEFAULT_PRESENTATION }, cheats: { ...DEFAULT_CHEATS },
};
const LOGIC_TRIGGERS = new Set<string>(['start','coin','item','enemy-hit','attack','jump','interact','timer','score','reach-gps','death','respawn','reload','powerup','spectate']);
const LOGIC_ACTIONS = new Set<string>(['score','coins','lives','message','win','lose','speed','jump','teleport-spawn','effect','spectator','respawn','ammo','health']);
export function sanitizeGameLogic(raw: Partial<GameLogicConfig> | null | undefined): GameLogicConfig {
  const g = { ...DEFAULT_GAME_LOGIC, ...(raw || {}) } as GameLogicConfig;
  const vars: Record<string, number> = {};
  if (g.variables && typeof g.variables === 'object') {
    for (const [k, v] of Object.entries({ ...(g.blueprint?.variables || {}), ...g.variables }).slice(0, 48)) {
      const key = String(k).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
      if (key && Number.isFinite(v)) vars[key] = clamp(Number(v), -100000, 100000);
    }
  }
  return {
    coinsEnabled: g.coinsEnabled === true, // v267
    coinValue: Math.round(clamp(finiteOr(g.coinValue, 10), 1, 10000)),
    coinTarget: Math.round(clamp(finiteOr(g.coinTarget, 10), 1, 10000)),
    menuEnabled: g.menuEnabled === true, // v273
    menuTitle: String(g.menuTitle || '').slice(0, 60),
    menuSubtitle: String(g.menuSubtitle || DEFAULT_GAME_LOGIC.menuSubtitle).slice(0, 120),
    menuStyle: (['classic','neon','fantasy','minimal','racing'].includes(String(g.menuStyle)) ? g.menuStyle : 'classic') as GameLogicConfig['menuStyle'],
    menuColor: /^#[0-9a-f]{6}$/i.test(String(g.menuColor)) ? String(g.menuColor) : '#10b981',
    startLabel: String(g.startLabel || 'Jogar').slice(0, 28),
    shopEnabled: g.shopEnabled === true, settingsEnabled: g.settingsEnabled !== false, // v267 loja explícita/género
    minimapEnabled: g.minimapEnabled === true, // v267
    gpsEnabled: g.gpsEnabled === true, // v267
    gpsLabel: String(g.gpsLabel || 'Objetivo').slice(0, 40),
    gpsX: clamp(finiteOr(g.gpsX, 6), -96, 96), gpsZ: clamp(finiteOr(g.gpsZ, -6), -96, 96),
    chatEnabled: g.chatEnabled === true, // v226 so true explicito (pedido da pessoa)
    swipeCamera: typeof g.swipeCamera === 'boolean' ? g.swipeCamera : undefined, // v230
    perspective: g.perspective ? sanitizePerspective(g.perspective) : undefined, nameplates: g.nameplates === true, // v273 nomes/vida só género/pedido
    coverEnabled: g.coverEnabled === true, // v284 (antes engolido por comentario) cobertura só FPS/pedido
    feedbackLog: Array.isArray(g.feedbackLog) ? g.feedbackLog.map(String).slice(-24) : [],
    staminaEnabled: g.staminaEnabled === true, enemyAlertEnabled: g.enemyAlertEnabled === true, // v267 só género/pedido
    weaponIndex: Number.isFinite(g.weaponIndex) ? Math.max(0, Math.min(24, Math.round(Number(g.weaponIndex)))) : undefined, // v300
    weaponEffect: typeof g.weaponEffect === 'string' && g.weaponEffect ? g.weaponEffect.slice(0, 24) : undefined,
    weaponHudStyle: ['visível','grande','discreto'].includes(String(g.weaponHudStyle)) ? String(g.weaponHudStyle) : undefined,
    grenadesEnabled: g.grenadesEnabled === true,
    missions: sanitizeMissions(g.missions), cheats: sanitizeCheats(g.cheats), // v284 idem v237+v245
    chatTitle: String(g.chatTitle || 'Chat do jogo').slice(0, 40),
    rules: Array.isArray(g.rules) ? g.rules.slice(0, 96).map((r, i) => ({
      id: String(r?.id || `regra_${i}`).slice(0, 60),
      name: String(r?.name || `Regra ${i + 1}`).slice(0, 90),
      trigger: (LOGIC_TRIGGERS.has(String(r?.trigger)) ? r.trigger : 'coin') as LogicTrigger,
      threshold: r?.threshold == null ? undefined : clamp(finiteOr(r.threshold, 1), 0, 100000),
      action: (LOGIC_ACTIONS.has(String(r?.action)) ? r.action : 'message') as LogicAction,
      value: clamp(finiteOr(r?.value, 0), -100000, 100000),
      message: r?.message ? String(r.message).slice(0, 140) : undefined,
      enabled: r?.enabled !== false,
    })) : [],
    variables: vars,
    systems: sanitizeTraditionalSystems(g.systems),
    hud: sanitizeHud(g.hud), // v227
    presentation: sanitizePresentation(g.presentation), // v232
    blueprintSyncedFor: typeof g.blueprintSyncedFor === 'string' ? g.blueprintSyncedFor.slice(0, 80) : undefined, // v267
    blueprint: g.blueprint && typeof g.blueprint === 'object' ? { // v252 sanitizado, sem segredos/codigo
      version: String(g.blueprint.version || '').slice(0, 80), title: String(g.blueprint.title || '').slice(0, 90),
      genre: String(g.blueprint.genre || '').slice(0, 40), environment: String(g.blueprint.environment || '').slice(0, 40),
      objective: String(g.blueprint.objective || '').slice(0, 180),
      entities: Array.isArray(g.blueprint.entities) ? g.blueprint.entities.slice(0, 24).map((e) => ({ id: String(e?.id || '').slice(0, 50), name: String(e?.name || '').slice(0, 70), components: Array.isArray(e?.components) ? e.components.map(String).slice(0, 10) : [] })) : [],
      systems: Array.isArray(g.blueprint.systems) ? g.blueprint.systems.slice(0, 16).map((x) => ({ id: String(x?.id || '').slice(0, 50), name: String(x?.name || '').slice(0, 80), trigger: String(x?.trigger || 'interact').slice(0, 30), variable: String(x?.variable || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32), delta: clamp(finiteOr(x?.delta, 0), -1000, 1000), created: x?.created === true, description: String(x?.description || '').slice(0, 180) })) : [],
      variables: vars, missingSystems: Array.isArray(g.blueprint.missingSystems) ? g.blueprint.missingSystems.map(String).slice(0, 12) : [],
      sources: Array.isArray(g.blueprint.sources) ? g.blueprint.sources.filter((x) => /^https?:\/\//.test(String(x?.url || ''))).slice(0, 6).map((x) => ({ title: String(x.title || '').slice(0, 120), url: String(x.url).slice(0, 300), origin: String(x.origin || '').slice(0, 60), snippet: x.snippet ? String(x.snippet).slice(0, 240) : undefined, imageUrl: /^https:\/\//.test(String(x.imageUrl || '')) ? String(x.imageUrl).slice(0, 500) : undefined, license: x.license ? String(x.license).slice(0, 80) : undefined, attribution: x.attribution ? String(x.attribution).slice(0, 240) : undefined })) : [],
      attempt: Math.max(1, Math.round(clamp(finiteOr(g.blueprint.attempt, 1), 1, 999))),
      learnedFromPrevious: Array.isArray(g.blueprint.learnedFromPrevious) ? g.blueprint.learnedFromPrevious.map(String).slice(0, 12) : [],
      sceneKind: String(g.blueprint.sceneKind || '').slice(0, 40), layout: String(g.blueprint.layout || '').slice(0, 180), variant: String(g.blueprint.variant || '').slice(0, 40) || undefined, // v288
      originPrompt: typeof g.blueprint.originPrompt === 'string' ? g.blueprint.originPrompt.slice(0, 240) : undefined, // v321
      camera: g.blueprint.camera && typeof g.blueprint.camera === 'object' ? {
        mode: ['behind','front','side','top','first'].includes(String(g.blueprint.camera.mode)) ? String(g.blueprint.camera.mode) : 'behind',
        yaw: clamp(finiteOr(g.blueprint.camera.yaw, 0), -180, 180),
        pitch: clamp(finiteOr(g.blueprint.camera.pitch, 24), 0, 72), // v257 fps pitch baixo sem cache forcada
        zoom: clamp(finiteOr(g.blueprint.camera.zoom, 1.35), 0.16, 2.6),
      } : undefined,
      palette: g.blueprint.palette && typeof g.blueprint.palette === 'object' ? {
        sky: /^#[0-9a-f]{6}$/i.test(String(g.blueprint.palette.sky)) ? String(g.blueprint.palette.sky) : '#79b8ec',
        ground: /^#[0-9a-f]{6}$/i.test(String(g.blueprint.palette.ground)) ? String(g.blueprint.palette.ground) : '#334155',
        accent: /^#[0-9a-f]{6}$/i.test(String(g.blueprint.palette.accent)) ? String(g.blueprint.palette.accent) : '#10b981',
        menu: /^#[0-9a-f]{6}$/i.test(String(g.blueprint.palette.menu)) ? String(g.blueprint.palette.menu) : '#10b981',
      } : undefined,
      relevant: g.blueprint.relevant && typeof g.blueprint.relevant === 'object'
        ? Object.fromEntries(Object.entries(g.blueprint.relevant).slice(0, 32).map(([k, v]) => [String(k).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32), v === true])) : undefined,
    } : undefined,
  };
}

export interface Game3DConfig {
  enabled: boolean;
  gravity: number;
  moveSpeed: number;
  jumpPower: number;
  enemySpeed: number;
  lives: number;
  scoreTarget: number;
  cameraFollow: boolean;
  objective: string;
  referenceId?: string; // skill-3d-inteligente-v188
  referenceName?: string;
  customRules?: string[];
  cameraYaw?: number; cameraPitch?: number; cameraZoom?: number; cameraMode?: string;
  cameraFollowMode?: CameraFollowMode; // camara-segue-frente-tras-toast-v215
  controlProfile?: string; // preview-fullscreen-controlos-v190
  gamepadLayout?: string; // glb-datasets-gamestudio-ai-v197: xbox/playstation/switch-pro
  logic?: GameLogicConfig; // v218 moedas/menu/GPS/minimapa/regras
}

export const DEFAULT_GAME3D: Game3DConfig = {
  enabled: true, gravity: 14, moveSpeed: 4.8, jumpPower: 6.2, enemySpeed: 1.1,
  lives: 3, scoreTarget: 30, cameraFollow: true, cameraYaw: -18, cameraPitch: 27, cameraZoom: 1.38, cameraMode: 'segue atrás do jogador', cameraFollowMode: 'behind', controlProfile: 'adventure', customRules: [], logic: { ...DEFAULT_GAME_LOGIC }, objective: 'Mapa genérico — pede um jogo no chat ou troca o mapa', // v273
};

export interface Studio3DProject {
  name: string;
  objects: Object3D[];
  game?: Game3DConfig; // jogo-3d-chat-preview-v187
  world?: World3DConfig; // mundo-grande-terreno-ambientes-v194
  durationFrames: number;
  fps: number;
  shading: 'solid' | 'wireframe';
  updatedAt: number;
}

export const KIND_LABEL: Record<Object3DKind, string> = {
  character: 'Personagem', ball: 'Personagem bola', sprite: 'Personagem real 3D', glb: 'Personagem GLB', cube: 'Cubo', sphere: 'Esfera',
  cylinder: 'Cilindro', cone: 'Cone', torus: 'Anel/Torus', capsule: 'Cápsula', plane: 'Plano/Chão', vehicle: 'Veículo', animal: 'Animal', 'traffic-light': 'Semáforo', house: 'Casa (entrar)', stairs: 'Escadas ↓ terra', hole: 'Buraco ↓ terra',
};
export const KIND_ICON: Record<Object3DKind, string> = {
  character: '🧍', ball: '⚽', sprite: '🖼️', glb: '🧍‍♂️', cube: '🧊', sphere: '🔮', cylinder: '🛢️',
  cone: '🔺', torus: '🍩', capsule: '💊', plane: '⬜', vehicle: '🚗', animal: '🐶', 'traffic-light': '🚦', house: '🏠', stairs: '🪜', hole: '🕳️',
};
export const ANIMATION_LABEL: Record<Animation3DKind, string> = {
  none: 'Sem animação', idle: 'Respirar (idle)', bounce: 'Saltitar', spin: 'Girar',
  wave: 'Acenar', walk: 'Andar para a frente', walkback: 'Andar para trás', run: 'Correr', jump: 'Saltar alto', dance: 'Dançar', attack: 'Atacar (espada)', crouch: 'Agachar', swim: 'Nadar', drown: '🫧 Afogar-se (água ao peito)', aim: '🎯 Mirar arma (FPS)', kick: '⚽ Chutar bola', punch: '🥊 Murro (luta)', sword: '⚔️ Cortar com espada', knife: '🔪 Estocada de faca', // v214/v236
};

let seq = 0;
const oid = () => `obj3d_${Date.now()}_${seq++}`;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function makeObject3D(kind: Object3DKind, name?: string, color = '#10b981'): Object3D {
  const base: Object3D = {
    id: oid(), name: name || KIND_LABEL[kind], kind, collection: kind === 'character' || kind === 'ball' || kind === 'sprite' || kind === 'glb' ? 'Personagens' : kind === 'animal' ? 'Jogo · Animais' : kind === 'traffic-light' || kind === 'house' || kind === 'stairs' || kind === 'hole' ? 'Jogo · Mundo' : 'Objetos',
    color, role: kind === 'plane' ? 'background' : 'prop', roughness: 0.55, metallic: 0.1,
    material: kind === 'plane' ? 'grass' : kind === 'character' ? 'fabric' : kind === 'ball' ? 'checker' : 'smooth', textureScale: 1, textureStrength: kind === 'ball' ? 0.45 : 0.75, emissive: 0, opacity: 1,
    x: 0, y: kind === 'plane' ? -1.05 : 0, z: 0, rx: kind === 'plane' ? -90 : 0, ry: 0, rz: 0,
    sx: kind === 'plane' ? 7 : 1, sy: kind === 'plane' ? 7 : 1, sz: 1,
    visible: true, locked: false, behavior: 'idle', objective: '', dialogue: '', spawnMode: 'fixed', spawnRadius: 5, actorSpeed: 1, actorHealth: 3, animation: kind === 'character' || kind === 'glb' || kind === 'animal' ? 'idle' : kind === 'ball' ? 'bounce' : 'none',
    animSpeed: 1, animAmp: 1, keyframes: [],
  };
  if (kind === 'character') { base.sx = 1; base.sy = 1; base.sz = 1; }
  if (kind === 'sprite') { base.sx = 1.5; base.sy = 1.9; }
  if (kind === 'ball') { base.sx = base.sy = base.sz = 1.05; base.y = -0.25; }
  if (kind === 'character') { base.skinId = 'heroi'; base.accessory = 'backpack'; base.appearance = variedAppearance(base.id + (name || '')); } // v234 nunca clone
  if (kind === 'vehicle') { base.vehicleKind = 'car'; base.collection = 'Jogo · Veículos'; base.sx = 1; base.sy = 1; base.sz = 1; } // v229
  if (kind === 'animal') { base.animalKind = 'dog'; base.role = 'npc'; base.behavior = 'wander'; base.collection = 'Jogo · Animais'; } // v236
  if (kind === 'traffic-light') { base.role = 'prop'; base.collection = 'Jogo · Cidade'; base.color = '#27272a'; } // v236
  if (kind === 'house') { base.role = 'prop'; base.collection = 'Jogo · Mundo'; base.color = '#f59e0b'; base.sx = 5; base.sy = 1; base.sz = 4.5; base.y = 0.55; base.doorOpen = false; base.objective = 'Entrar pela porta (Y) e viver/explorar dentro'; } // v237
  if (kind === 'stairs') { base.role = 'prop'; base.collection = 'Jogo · Mundo'; base.color = '#78716c'; base.sx = 2.4; base.sy = 1.6; base.sz = 4.4; base.y = -0.4; base.objective = 'Descer degrau a degrau para baixo da terra'; } // v237
  if (kind === 'hole') { base.role = 'prop'; base.collection = 'Jogo · Mundo'; base.color = '#292524'; base.sx = 3.2; base.sy = 1.5; base.sz = 3.2; base.y = -0.4; base.objective = 'Buraco com rampa para baixo da terra'; } // v237
  return base;
}

/** v229: veste uma skin no personagem (cores + acessorio da skin). */
export function applySkinToObject(o: Object3D, skinId: string): Object3D {
  const skin = skinById(sanitizeSkinId(skinId));
  return { ...o, skinId: skin.id, accessory: skin.accessory, color: skin.shirt, appearance: o.appearance ? { ...o.appearance, shirt: skin.shirt, pants: skin.pants, shoes: skin.shoes } : o.appearance };
}
/** v234: personaliza forma/idade/cara/cabelo/roupa do personagem. */
export function applyAppearanceToObject(o: Object3D, appearance: CharacterAppearance): Object3D {
  const a = sanitizeAppearance(appearance, o.id);
  return { ...o, appearance: a, color: a.shirt };
}
/** v229: veiculo conduzivel pronto a entrar na cena. */
export function makeVehicleObject(vehicleKind: VehicleKind, x = 2.6, z = 2.2): Object3D {
  const def = vehicleById(sanitizeVehicleKind(vehicleKind));
  const o = makeObject3D('vehicle', def.name, def.color);
  o.vehicleKind = def.id; o.role = 'prop'; o.collection = 'Jogo · Veículos';
  o.x = x; o.z = z; o.y = def.flies ? 0.4 : -0.55; o.ry = -18; o.animation = 'none';
  o.objective = def.flies ? 'Voar pelo mapa' : def.floats ? 'Navegar na água' : 'Conduzir pelo mapa';
  return o;
}
/** v236: animal vivo (vagueia/voa, reage, fala ao interagir). */
export function makeAnimalObject(animalKind: AnimalKind, x = 2.4, z = -2.2): Object3D {
  const def = animalById(sanitizeAnimalKind(animalKind));
  const o = makeObject3D('animal', def.name, def.color);
  o.animalKind = def.id; o.role = 'npc'; o.collection = 'Jogo · Animais';
  o.x = x; o.z = z; o.y = def.flies ? 0.8 : -0.55; o.animation = 'walk'; o.sx = o.sy = o.sz = def.scale;
  o.behavior = def.flies ? 'fly' : 'wander'; o.actorSpeed = def.speed;
  o.objective = def.flies ? 'Voar sobre o mapa e avisar' : 'Vaguear, seguir cheiros e interagir';
  o.dialogue = def.dialogue; o.spawnMode = 'random'; o.spawnRadius = 5;
  return o;
}
/** v236: semaforo de cruzamento (eixo pelo ry: 0/180=NS, 90/270=EO). */
export function makeTrafficLightObject(x = 3.4, z = -3.4, ry = 0): Object3D {
  const o = makeObject3D('traffic-light', 'Semáforo', '#27272a');
  o.role = 'prop'; o.collection = 'Jogo · Cidade'; o.x = x; o.z = z; o.y = -0.1; o.ry = ry;
  o.animation = 'none'; o.objective = 'Controlar o cruzamento: verde/amarelo/vermelho';
  return o;
}
/** v236: cruzamento completo — 4 semaforos, eixos opostos sincronizados. */
export function makeTrafficCrossing(cx = 4, cz = -4): Object3D[] {
  return [
    makeTrafficLightObject(cx - 2.2, cz - 2.2, 0), makeTrafficLightObject(cx + 2.2, cz + 2.2, 180),
    makeTrafficLightObject(cx + 2.2, cz - 2.2, 90), makeTrafficLightObject(cx - 2.2, cz + 2.2, 270),
  ];
}
/** v237: casa entravel (porta frente +Z, interior livre, paredes solidas). */
export function makeHouseObject(x = 5.5, z = 2.5, ry = 180): Object3D {
  const o = makeObject3D('house', 'Casa', '#f59e0b');
  o.x = x; o.z = z; o.ry = ry; o.animation = 'none';
  return o;
}
/** v237: escadas/buraco para baixo da terra (chao fisico descendente). */
export function makeStairsObject(x = -4.5, z = 3.5, ry = 0): Object3D {
  const o = makeObject3D('stairs', 'Escadas para baixo da terra', '#78716c');
  o.x = x; o.z = z; o.ry = ry; o.animation = 'none';
  return o;
}
export function makeHoleObject(x = 4.5, z = -5.5, ry = 0): Object3D {
  const o = makeObject3D('hole', 'Buraco', '#292524');
  o.x = x; o.z = z; o.ry = ry; o.animation = 'none';
  return o;
}
/** v280: jogador GLB animado por omissao (KayKit Knight CC0 leve). */
export function makeDefaultGlbPlayer(): Object3D {
  const hero = makeObject3D('glb', 'Personagem', '#10b981');
  hero.animation = 'idle'; hero.role = 'player'; hero.collection = 'Jogo · Jogador';
  hero.objective = 'Jogador GLB animado (KayKit Knight, CC0) — troca no menu/chat';
  hero.glb = { fileName: 'Knight.glb', animations: [...DEFAULT_GLB_PLAYER.animations],
    meshCount: 1, triangleCount: 0, positions: [], indices: [], faceColors: [],
    upright: true, bounds: [0.9, 1.9, 0.9], repairVersion: GLB_REPAIR_VERSION,
    sourceUrl: DEFAULT_GLB_PLAYER.url, sourceKind: 'glb' };
  return hero;
}
export function defaultStudio3DProject(): Studio3DProject {
  // v273: default = só personagem + mapa genérico (trocável por género/pedido).
  // NPC/inimigo/itens/sistemas/HUD nascem DESLIGADOS; só o jogo pedido os liga.
  const hero = makeDefaultGlbPlayer(); // v280 GLB real por omissao, nao boneco JS
  hero.objective = 'Explorar o mapa genérico';
  const floor = makeObject3D('plane', 'Mapa genérico', '#14532d');
  floor.locked = true; floor.collection = 'Cena';
  return { name: 'Mapa genérico', objects: [floor, hero], game: { ...DEFAULT_GAME3D, logic: { ...DEFAULT_GAME_LOGIC } }, world: { ...DEFAULT_WORLD3D }, durationFrames: 96, fps: 24, shading: 'solid', updatedAt: Date.now() };
}


// camara-segue-frente-tras-toast-v215: câmara segue sempre o jogador —
// atrás (vê as costas), à frente (vê a cara), de lado ou de topo.
// Convenção ThreeViewport: offset da câmara = (sin yaw, cos yaw) em XZ.
export type CameraFollowMode = 'behind' | 'front' | 'side' | 'top';
export const CAMERA_FOLLOW_LABEL: Record<CameraFollowMode, string> = {
  behind: '⬅️ Segue atrás', front: '➡️ Segue à frente', side: '↔️ Segue de lado', top: '🔝 Segue de topo',
};
export const CAMERA_FOLLOW_MODES: CameraFollowMode[] = ['behind', 'front', 'side', 'top'];
export function sanitizeCameraFollowMode(v: unknown): CameraFollowMode {
  return v === 'front' || v === 'side' || v === 'top' ? v : 'behind';
}
export function nextCameraFollowMode(v: unknown): CameraFollowMode {
  const i = CAMERA_FOLLOW_MODES.indexOf(sanitizeCameraFollowMode(v));
  return CAMERA_FOLLOW_MODES[(i + 1) % CAMERA_FOLLOW_MODES.length];
}
/** Yaw da câmara para seguir o jogador dada a direção de movimento (vx,vz).
 *  Sem movimento mantém o yaw anterior (nunca salta). */
export function followCameraYaw(vx: number, vz: number, mode: CameraFollowMode, fallbackYaw = -18): number {
  if (!Number.isFinite(vx) || !Number.isFinite(vz) || Math.hypot(vx, vz) < 0.05) return fallbackYaw;
  const behind = Math.atan2(-vx, -vz) * 180 / Math.PI; // câmara oposta ao movimento
  if (mode === 'front') return behind + 180;
  if (mode === 'side') return behind + 90;
  return behind; // behind e top (topo muda o pitch, não o yaw)
}
export function followCameraPitch(mode: CameraFollowMode, pitch = 27): number {
  // nunca debaixo do terreno: mínimo 14° (colisão câmara-terreno reforça)
  return mode === 'top' ? 68 : Math.max(14, Math.min(72, Number.isFinite(pitch) ? pitch : 27));
}

export function normalizeCamera(camera: Partial<Camera3D> | null | undefined): Camera3D {
  // yaw-null-personagem-real-menus-v186: nunca deixar yaw/pitch/zoom null/NaN
  // chegarem à projeção (crash ao orbitar/soltar o dedo).
  const finite = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
  const firstPerson = camera?.firstPerson === true;
  return {
    yaw: finite(camera?.yaw, -18),
    // v258 voxel/canvas: 1a pessoa pitch 0 e zoom de focal (0.22 do Three
    // encolhia o mundo); 3a pessoa mantem minimo anti-terreno.
    pitch: firstPerson ? clamp(finite(camera?.pitch, 0), -55, 55) : clamp(finite(camera?.pitch, 27), 12, 72),
    zoom: firstPerson ? clamp(Math.max(finite(camera?.zoom, 1.15), 0.9), 0.9, 2.2) : clamp(finite(camera?.zoom, 1.38), 0.16, 2.6),
    firstPerson,
  };
}

const finiteOr = (v: unknown, fb: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fb);
const OBJECT_KINDS = new Set<string>(['character','ball','sprite','glb','vehicle','animal','traffic-light','house','stairs','hole','cube','sphere','cylinder','cone','torus','capsule','plane']);
const ROLES = new Set<string>(['player','enemy','npc','item','background','prop']);
const ANIMS = new Set<string>(['none','idle','bounce','spin','wave','walk','walkback','run','jump','dance','attack','crouch','swim','drown','aim','kick','punch','sword','knife']);

/** Sanea config do jogo vinda de storage/import/chat: nunca NaN/strings. */
export function sanitizeGame3DConfig(game: Partial<Game3DConfig> | null | undefined): Game3DConfig {
  const g = { ...DEFAULT_GAME3D, ...(game || {}) } as Game3DConfig;
  return {
    ...g,
    enabled: g.enabled !== false,
    gravity: clamp(finiteOr(g.gravity, DEFAULT_GAME3D.gravity), 1, 40),
    moveSpeed: clamp(finiteOr(g.moveSpeed, DEFAULT_GAME3D.moveSpeed), 0.5, 14),
    jumpPower: clamp(finiteOr(g.jumpPower, DEFAULT_GAME3D.jumpPower), 1, 18),
    enemySpeed: clamp(finiteOr(g.enemySpeed, DEFAULT_GAME3D.enemySpeed), 0, 10),
    lives: Math.round(clamp(finiteOr(g.lives, DEFAULT_GAME3D.lives), 1, 99)),
    scoreTarget: Math.round(clamp(finiteOr(g.scoreTarget, DEFAULT_GAME3D.scoreTarget), 1, 100000)),
    cameraFollow: g.cameraFollow !== false,
    objective: String(g.objective || DEFAULT_GAME3D.objective).slice(0, 160),
    cameraYaw: clamp(finiteOr(g.cameraYaw, -18), -180, 180),
    cameraPitch: clamp(finiteOr(g.cameraPitch, 27), 12, 72), cameraFollowMode: sanitizeCameraFollowMode(g.cameraFollowMode), // v215
    cameraZoom: clamp(finiteOr(g.cameraZoom, 1.38), 0.16, 2.6),
    customRules: Array.isArray(g.customRules) ? g.customRules.map((r) => String(r).slice(0, 160)).filter(Boolean).slice(0, 24) : [],
    logic: sanitizeGameLogic(g.logic), // v218
  };
}


// personagem-em-pe-v216: jogador/personagem/GLB nunca deitado por rotação
// guardada (~90/180° de slider/keyframe antigo) — volta a ficar em pé.
export function uprightDeg(v: unknown, fb: number, kind?: string, role?: unknown): number {
  const raw = clamp(finiteOr(v, fb), -360, 360);
  if (role !== 'player' && kind !== 'character' && kind !== 'glb' && kind !== 'sprite') return raw;
  const norm = ((raw % 360) + 360) % 360;
  const signed = norm > 180 ? norm - 360 : norm;
  return Math.abs(signed) > 40 ? 0 : signed;
}
export function sanitizeObject3D(raw: Partial<Object3D> | null | undefined, index = 0): Object3D {
  const o = (raw || {}) as Partial<Object3D>;
  const kind = (OBJECT_KINDS.has(String(o.kind)) ? o.kind : 'cube') as Object3DKind;
  const base = makeObject3D(kind, typeof o.name === 'string' && o.name.trim() ? o.name.slice(0, 60) : undefined,
    typeof o.color === 'string' && /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : '#10b981');
  const glb = sanitizeGlbMesh(o.glb);
  const url = (v: unknown) => (typeof v === 'string' && /^(https?:\/\/|data:image\/|blob:)/i.test(v) ? v.slice(0, 2_000_000) : undefined);
  return {
    material: (typeof o.material === 'string' && /^[a-z-]{2,24}$/.test(o.material) ? o.material : base.material) as Object3D['material'], textureName: typeof o.textureName === 'string' ? o.textureName.slice(0, 80) : undefined,
    textureAttribution: typeof o.textureAttribution === 'string' ? o.textureAttribution.slice(0, 300) : undefined,
    textureLicense: typeof o.textureLicense === 'string' ? o.textureLicense.slice(0, 80) : undefined,
    textureSourceUrl: typeof o.textureSourceUrl === 'string' && /^https?:\/\//i.test(o.textureSourceUrl) ? o.textureSourceUrl.slice(0, 400) : undefined,
    id: typeof o.id === 'string' && o.id ? o.id.slice(0, 80) : `obj_saneado_${index}`,
    name: base.name, kind,
    galleryId: typeof o.galleryId === 'string' ? o.galleryId.slice(0, 120) : undefined,
    imageUrl: url(o.imageUrl), textureImageUrl: url(o.textureImageUrl),
    textureGalleryId: typeof o.textureGalleryId === 'string' ? o.textureGalleryId.slice(0, 120) : undefined,
    collection: String(o.collection || base.collection).slice(0, 60),
    role: (ROLES.has(String(o.role)) ? o.role : base.role) as Game3DRole,
    skinId: kind === 'character' ? sanitizeSkinId(o.skinId) : undefined, accessory: kind === 'character' ? sanitizeAccessory(o.accessory) : undefined, vehicleKind: kind === 'vehicle' ? sanitizeVehicleKind(o.vehicleKind) : undefined, animalKind: kind === 'animal' ? sanitizeAnimalKind(o.animalKind) : undefined, appearance: kind === 'character' ? sanitizeAppearance(o.appearance, `${o.id||index}-${base.name}-${o.role||''}`) : undefined, // v234 variados
    color: base.color,
    roughness: clamp(finiteOr(o.roughness, base.roughness), 0, 1),
    metallic: clamp(finiteOr(o.metallic, base.metallic), 0, 1),
    textureScale: clamp(finiteOr(o.textureScale, 1), 0.1, 8),
    textureStrength: clamp(finiteOr(o.textureStrength, 0.75), 0, 1),
    emissive: clamp(finiteOr(o.emissive, 0), 0, 2),
    opacity: clamp(finiteOr(o.opacity, 1), 0.05, 1),
    glb: glb ? (glb.repairVersion === GLB_REPAIR_VERSION ? glb : repairGlbMesh(glb)) : undefined,
    x: clamp(finiteOr(o.x, base.x), -96, 96), y: clamp(finiteOr(o.y, base.y), -24, 48), z: clamp(finiteOr(o.z, base.z), -96, 96),
    rx: uprightDeg(o.rx, base.rx, kind, o.role), ry: clamp(finiteOr(o.ry, base.ry), -360, 360), rz: uprightDeg(o.rz, base.rz, kind, o.role), // personagem-em-pe-v216
    // v267: jogador/personagem com proporções humanas (screenshot sx=1.7/rz=180
    // deformava o herói); props/veículos mantêm escala livre.
    // v283: GLB ator tambem proporcoes humanas (Knight sx/sy guardado
    // gigante/minusculo nao volta); props GLB mantem escala livre.
    sx: kind === 'character' || (kind === 'glb' && ['player','npc','enemy'].includes(String(o.role))) ? clamp(Math.abs(finiteOr(o.sx, 1)) || 1, 0.75, 1.25) : clamp(Math.abs(finiteOr(o.sx, base.sx)) || base.sx, 0.05, 24),
    sy: kind === 'character' || (kind === 'glb' && ['player','npc','enemy'].includes(String(o.role))) ? clamp(Math.abs(finiteOr(o.sy, 1)) || 1, 0.8, 1.3) : clamp(Math.abs(finiteOr(o.sy, base.sy)) || base.sy, 0.05, 24),
    sz: kind === 'character' || (kind === 'glb' && ['player','npc','enemy'].includes(String(o.role))) ? clamp(Math.abs(finiteOr(o.sz, 1)) || 1, 0.75, 1.25) : clamp(Math.abs(finiteOr(o.sz, base.sz)) || base.sz, 0.05, 24),
    visible: o.visible !== false, locked: o.locked === true, doorOpen: kind === 'house' ? o.doorOpen === true : undefined, // v237
    animation: (ANIMS.has(String(o.animation)) ? o.animation : base.animation) as Animation3DKind,
    animSpeed: clamp(finiteOr(o.animSpeed, 1), 0.1, 3),
    animAmp: clamp(finiteOr(o.animAmp, 1), 0.1, 3),
    behavior: (['idle','talk','patrol','chase','guard','wander','fly'].includes(String(o.behavior)) ? o.behavior : base.behavior) as ActorBehavior3D,
    objective: typeof o.objective === 'string' ? o.objective.slice(0, 180) : '',
    dialogue: typeof o.dialogue === 'string' ? o.dialogue.slice(0, 220) : '',
    spawnMode: o.spawnMode === 'random' ? 'random' : 'fixed',
    spawnRadius: clamp(finiteOr(o.spawnRadius, 5), 0, 32),
    actorSpeed: clamp(finiteOr(o.actorSpeed, 1), 0, 4),
    actorHealth: Math.round(clamp(finiteOr(o.actorHealth, 3), 1, 99)),
    keyframes: Array.isArray(o.keyframes) ? o.keyframes.slice(0, 120).map((k) => ({
      frame: Math.round(clamp(finiteOr(k?.frame, 0), 0, 100000)),
      x: finiteOr(k?.x, 0), y: finiteOr(k?.y, 0), z: finiteOr(k?.z, 0),
      rx: finiteOr(k?.rx, 0), ry: finiteOr(k?.ry, 0), rz: finiteOr(k?.rz, 0),
      sx: clamp(Math.abs(finiteOr(k?.sx, 1)) || 1, 0.05, 24),
      sy: clamp(Math.abs(finiteOr(k?.sy, 1)) || 1, 0.05, 24),
      sz: clamp(Math.abs(finiteOr(k?.sz, 1)) || 1, 0.05, 24),
    })) : [],
  };
}

export function sanitizeStudio3DProject(raw: Partial<Studio3DProject> | null | undefined): Studio3DProject {
  const base = defaultStudio3DProject();
  if (!raw || !Array.isArray(raw.objects)) return base;
  const seen = new Set<string>();
  const objects = prioritizeEssentialObjects(raw.objects as never[]).slice(0, 120).map((o, i) => { // v354 essenciais primeiro: baliza defesa/companheiros nunca cortados
    const clean = sanitizeObject3D(o, i);
    if (seen.has(clean.id)) clean.id = `${clean.id}_${i}`;
    seen.add(clean.id);
    return clean;
  });
  // v281: jogador guardado como boneco JS migra para GLB animado real
  // (KayKit Knight CC0) preservando id/nome/posicao; bola/sprite/GLB
  // escolhido pela pessoa mantem-se. NPC/inimigo character nao muda.
  for (let i = 0; i < objects.length; i++) {
    const o = objects[i];
    if (o.role === 'player' && o.kind === 'character') {
      const glb = makeDefaultGlbPlayer();
      objects[i] = { ...glb, id: o.id, name: o.name || glb.name, x: o.x, y: o.y, z: o.z,
        ry: o.ry, visible: o.visible, locked: o.locked, animation: o.animation === 'none' ? 'idle' : o.animation };
    }
  }
  // v279: GLB COM clips walk/run pode ser jogador (esqueleto real);
  // GLB estatico continua NPC — nunca finge que anda.
  for (const o of objects) if (o.kind === 'glb' && o.role === 'player' && !glbCanBePlayer(o.glb?.animations)) {
    o.role = 'npc'; o.collection = 'Jogo · NPCs';
    if (!o.behavior || o.behavior === 'idle') o.behavior = 'wander';
    if (!o.objective) o.objective = 'Vaguear pela zona, falar e ajudar o jogador';
    if (!o.dialogue) o.dialogue = 'Olá! Sou um NPC. Um GLB com clips de andar/correr pode ser o jogador.';
    if (o.animation === 'none') o.animation = 'walk';
  }
  let playerSeen = false;
  for (const o of objects) if (o.role === 'player') { if (playerSeen) o.role = 'npc'; else playerSeen = true; }
  // v267 SINCRONIZAÇÃO género/blueprint/controlos/skill/sistemas: projeto
  // antigo podia ter blueprint fps/city mas skill Tower defense, controlos
  // trocados e TODOS os sistemas ON (screenshots v265). Quando o blueprint
  // ainda não foi sincronizado, ele manda uma vez; depois os interruptores
  // manuais da pessoa persistem (stamp). Novo blueprint limpa o stamp.
  const game0 = sanitizeGame3DConfig(raw.game);
  const bp = game0.logic?.blueprint;
  const bpKey = bp ? `${bp.sceneKind || ''}:${bp.genre || ''}:${bp.variant || ''}:v321` : ''; // v314 ressincroniza título/menu/árvores herdados
  let game = game0; let syncedWorld: ReturnType<typeof normalizeWorld3D> | undefined; let syncedName: string | undefined; // v270 mundo tambem sincroniza
  if (bp && game0.logic?.blueprintSyncedFor !== bpKey) {
    const rel = bp.relevant || {};
    const genre = String(bp.genre || '');
    const scene = String(bp.sceneKind || '');
    const controlProfile = scene.startsWith('endless-metro') ? 'endless'
      : scene === 'fishing' ? 'fishing' // v273 controlos de pesca
      : bp.variant === 'sandbox-football-shooter' ? 'sandbox-sports-shooter' // v292 triplo + disparar
      : bp.variant === 'sandbox-football' ? 'sandbox-sports' // v291 blocos + chutar/passar
      : genre === 'sandbox' || scene === 'sandbox-voxel' ? 'simulation' // v288 blocos colocar/remover
      : ['fps','racing','sports','fighting','puzzle','survival','adventure','platform','tower','strategy','rhythm','simulation','stealth','city','horror','hide'].includes(genre) ? genre : 'adventure'; // v317 terror/esconde-esconde com controlos próprios
    const refMap: Record<string, [string, string]> = {
      fps: ['fps-arena', 'Arena FPS / tiro'], endless: ['endless-runner', 'Endless Runner'],
      racing: ['racing', 'Corrida 3D'], sports: ['sports-ball', 'Desporto / Bola'],
      fighting: ['fighting', 'Luta / Fighting'], puzzle: ['puzzle', 'Puzzle 3D'],
      survival: ['survival-horror', 'Sobrevivência / Horror'], adventure: ['rpg-adventure', 'Aventura RPG'],
      platform: ['platformer', 'Plataformas 3D'], tower: ['tower-defense', 'Tower defense'],
      strategy: ['strategy-rts', 'Estratégia / RTS'], rhythm: ['rhythm', 'Ritmo / Música'],
      simulation: ['simulation-build', 'Simulação / Construção'], 'sandbox-sports': ['voxel-sandbox', 'Híbrido Minecraft + Futebol'], 'sandbox-sports-shooter': ['voxel-sandbox', 'Híbrido triplo Minecraft + Futebol + Shooter'], stealth: ['stealth', 'Furtivo / Stealth'], city: ['city-open-world', 'Cidade / Mundo aberto'], horror: ['horror-escape', 'Terror / Escapar'], hide: ['hide-and-seek', 'Esconde-Esconde'], // v297+v317
    };
    const ref: [string,string] | undefined = scene === 'fishing' ? ['fishing-lake', 'Pesca no lago/cais'] : bp.variant === 'sandbox-football-shooter' ? ['voxel-sandbox', 'Híbrido triplo Minecraft + Futebol + Shooter'] : bp.variant === 'sandbox-football' ? ['voxel-sandbox', 'Híbrido Minecraft + Futebol'] : genre === 'sandbox' || scene === 'sandbox-voxel' ? ['voxel-sandbox', 'Sandbox voxel (estilo Minecraft)'] : refMap[controlProfile]; // v292 etiqueta tripla
    syncedName = bp.title || undefined; // v314 nome do projeto = plano, nunca título do género anterior
    const logic = sanitizeGameLogic({ ...game0.logic,
      menuTitle: bp.title || game0.logic!.menuTitle, menuSubtitle: bp.objective || game0.logic!.menuSubtitle, // v314 menu não herda «Shooter FPS» sobre pesca/luta
      coinsEnabled: !!rel.coins, shopEnabled: !!rel.shop, minimapEnabled: !!rel.minimap,
      gpsEnabled: !!rel.gps, chatEnabled: !!rel.chat, coverEnabled: !!rel.cover,
      staminaEnabled: !!rel.stamina, nameplates: rel.nameplates === true, // v273
      enemyAlertEnabled: genre === 'fps' || genre === 'survival' || genre === 'horror' || genre === 'hide' || scene === 'endless-metro-shooter' || bp.variant === 'sandbox-football-shooter',
      perspective: genre === 'fps' ? 'first' : 'third',
      blueprintSyncedFor: bpKey,
      // v283 contadores do genero sempre presentes no HUD (projeto antigo
      // sem golos/peixes mostrava contador ausente/0 para sempre).
      // v284: so variaveis do blueprint atual (+ contador do genero);
      // municoes/golos/peixes de jogo anterior nao vazam para este.
      variables: { ...Object.fromEntries(Object.keys(bp.variables || {}).map((k) => [k, Number(game0.logic!.variables?.[k]) || Number(bp.variables?.[k]) || 0])),
        ...(genre === 'sports' || bp.variant === 'sandbox-football' || bp.variant === 'sandbox-football-shooter' ? { golos: Number(game0.logic!.variables?.golos) || 0 } : {}),
        ...(scene === 'fishing' ? { peixes: Number(game0.logic!.variables?.peixes) || 0 } : {}) },
      systems: { ...game0.logic!.systems,
        spectatorEnabled: !!rel.spectator, spectatorOnDeath: !!rel.spectator,
        respawnEnabled: genre === 'fps' || genre === 'survival' || scene.startsWith('endless-metro') || bp.variant === 'sandbox-football-shooter',
        checkpointEnabled: !!rel.checkpoint || !!rel.gps, ammoEnabled: !!rel.ammo, inventoryEnabled: !!rel.inventory, // v286 kart/plataformas; v293 ammo/inventário fora do comentário (ressincronização não os desligava)
        killFeedEnabled: !!rel.killFeed, scoreboardEnabled: !!rel.teams && bp.variant !== 'penalty', teamsEnabled: !!rel.teams && bp.variant !== 'penalty', // v288 penaltis sem equipas
        // v283 futebol so acaba no apito 180s; pesca sem timer herdado que
        // terminava cedo; municoes nao herdam fora do shooter.
        roundTimerSeconds: genre === 'hide' ? 90 : (genre === 'sports' && bp.variant !== 'penalty') || bp.variant === 'sandbox-football' || bp.variant === 'sandbox-football-shooter' ? 180 : scene === 'fishing' || bp.variant === 'penalty' ? 0 : game0.logic!.systems.roundTimerSeconds, // v292
        magazineSize: rel.ammo ? (game0.logic!.systems.magazineSize || 12) : 0,
        reserveAmmo: rel.ammo ? (game0.logic!.systems.reserveAmmo || 48) : 0,
        powerupsEnabled: !!rel.powerups },
      hud: cleanHudForGenre(genre, bp.variant || '', scene, { ...game0.logic!.hud, scoreEnabled: rel.score !== false, coinsEnabled: !!rel.coins,
        healthEnabled: !!rel.health, ammoEnabled: !!rel.ammo }) }); // v302 ressync também só HUD essencial
    game = { ...game0, controlProfile, cameraYaw: bp.camera?.yaw ?? game0.cameraYaw, cameraPitch: bp.camera?.pitch ?? game0.cameraPitch, cameraZoom: bp.camera?.zoom ?? game0.cameraZoom, referenceId: ref?.[0], referenceName: ref?.[1],
      objective: bp.objective || game0.objective, logic };
    // v270: painel Mundo nao fica dessincronizado (pesca com Cidade voxel/
    // endless ligado, Subway com mundo aberto desligado). Blueprint manda
    // ambiente+modo uma vez; ajustes manuais depois persistem (stamp).
    const bpEnv = ['plains','forest','mountains','desert','snow','island','city','canyon','arena'].includes(String(bp.environment)) ? bp.environment : undefined; // v293
    syncedWorld = normalizeWorld3D({ ...normalizeWorld3D(raw.world), enabled: true,
      environment: (scene === 'fishing' ? 'island' : scene.startsWith('endless-metro') ? 'city' : genre === 'fps' || genre === 'survival' ? 'arena' : bpEnv || normalizeWorld3D(raw.world).environment) as never, // v293 FPS nunca herda planície/floresta/cidade do jogo anterior
      biomes: [], mode: scene.startsWith('endless-metro') ? 'endless' : 'finite',
      // v314 árvores: arena/campo/ringue/pista/metro sem árvores herdadas;
      // painel (densidade) e cena concordam.
      treeDensity: (genre === 'fps' || genre === 'survival' || genre === 'sports' || genre === 'fighting'
        || genre === 'racing' || scene.startsWith('endless-metro')) && !String(bp.variant || '').startsWith('sandbox')
        ? 0 : normalizeWorld3D(raw.world).treeDensity,
      ...(genre === 'fps' || genre === 'survival' ? { height: 0, waterLevel: -1 } : {}),
      lanes: scene.startsWith('endless-metro') ? 3 : normalizeWorld3D(raw.world).lanes,
      loopLength: scene.startsWith('endless-metro') ? 48 : normalizeWorld3D(raw.world).loopLength,
      mapName: bp.title || normalizeWorld3D(raw.world).mapName,
      timeOfDay: (bp.palette?.sky === '#0b1026' ? 'night' : 'day') as never, // v274 nao herdar noite/preto
      mapDescription: bp.layout || normalizeWorld3D(raw.world).mapDescription });
  }
  // v267: inimigo/NPC nunca parado sem objetivo (screenshot: «Parado · —»).
  const genreNow = String(game.logic?.blueprint?.genre || game.controlProfile || '');
  for (const o of objects) {
    if (o.role === 'enemy') {
      if (!o.behavior || o.behavior === 'idle') o.behavior = genreNow === 'fps' ? 'chase' : 'patrol';
      if (o.animation === 'idle' || o.animation === 'none') o.animation = 'walk';
      if (!o.objective?.trim()) o.objective = genreNow === 'fps' ? 'Patrulhar a arena, perseguir e disparar no jogador'
        : genreNow === 'tower' ? 'Avançar em onda pelo caminho até à base'
        : 'Patrulhar a zona e perseguir o jogador';
    } else if (o.role === 'npc') {
      if (!o.behavior || o.behavior === 'idle') o.behavior = o.dialogue ? 'talk' : 'wander';
      if (!o.objective?.trim()) o.objective = 'Dar ajuda/missão ao jogador';
    }
  }
  return {
    name: String(syncedName || raw.name || base.name).slice(0, 44), // v314
    objects,
    game,
    world: syncedWorld || normalizeWorld3D(raw.world), // v270
    durationFrames: Math.round(clamp(finiteOr(raw.durationFrames, 96), 12, 960)),
    fps: Math.round(clamp(finiteOr(raw.fps, 24), 8, 60)),
    shading: raw.shading === 'wireframe' ? 'wireframe' : 'solid',
    updatedAt: finiteOr(raw.updatedAt, Date.now()),
  };
}

/** v228 (glb-npc-inimigo-heroi-bracos-swipe-camara-v228): GLB so NPC/
 * inimigo (cerebro local, spawn, objetivo) — nunca jogador nem trocavel.
 * O jogador e o heroi articulado (braços/pernas/pes mexem sempre). */
export function isAnimatedPlayer(o: Object3D | undefined): boolean {
  return !!o && (o.kind === 'character' || (o.kind === 'glb' && glbCanBePlayer(o.glb?.animations))); // v279
}
export function ensureAnimatedPlayer(projectIn: Studio3DProject): Studio3DProject {
  const project = sanitizeStudio3DProject(projectIn); // GLB jogador -> NPC aqui
  const player = project.objects.find((o) => o.role === 'player' && o.visible && isAnimatedPlayer(o)); // v279 GLB animado conta
  if (player) return project;
  const heroNpc = project.objects.find((o) => o.visible && o.kind === 'character');
  if (heroNpc) {
    return { ...project, objects: project.objects.map((o) => o.id === heroNpc.id
      ? { ...o, role: 'player' as const, collection: 'Jogo · Jogador', visible: true, locked: false }
      : o), updatedAt: Date.now() };
  }
  const hero = makeDefaultGlbPlayer(); // v280
  hero.objective = 'Explorar, falar com NPC e completar o objetivo';
  return { ...project, objects: [...project.objects, hero].slice(0, 120), updatedAt: Date.now() };
}
/** v267: prova da sincronização género/blueprint/controlos/skill/sistemas. */
export function validateGenrePanelSync(): boolean {
  const stale = sanitizeStudio3DProject({ name: 'stale', durationFrames: 96, fps: 24, shading: 'solid', updatedAt: 0,
    objects: [
      { id: 'p', name: 'Jogador', kind: 'character', role: 'player', rz: 180, sx: 1.7, sy: 1, sz: 1 },
      { id: 'e', name: 'Inimigo', kind: 'character', role: 'enemy', behavior: 'idle', animation: 'idle', objective: '' },
    ] as never,
    game: { ...DEFAULT_GAME3D, controlProfile: 'tower', referenceId: 'tower-defense', referenceName: 'Tower defense',
      logic: { ...DEFAULT_GAME_LOGIC, coinsEnabled: true, shopEnabled: true, minimapEnabled: true, gpsEnabled: true,
        systems: { spectatorEnabled: true, spectatorOnDeath: true, respawnEnabled: true, respawnSeconds: 5, checkpointEnabled: true, ammoEnabled: true, magazineSize: 12, reloadSeconds: 1.6, reserveAmmo: 60, inventoryEnabled: true, killFeedEnabled: true, scoreboardEnabled: true, teamsEnabled: true, roundTimerSeconds: 0, powerupsEnabled: true },
        hud: { ...DEFAULT_HUD, coinsEnabled: true, ammoEnabled: true },
        blueprint: { version: 'v266', title: 'Arena', genre: 'fps', environment: 'city', objective: 'Sobrevive às rondas', entities: [], systems: [], variables: {}, missingSystems: [], sources: [], attempt: 1, learnedFromPrevious: [], sceneKind: 'fps', layout: 'Arena', relevant: { coins: false, health: true, ammo: true, weapons: true, inventory: true, shop: false, settings: true, minimap: true, gps: false, chat: false, spectator: true, teams: true, killFeed: true, powerups: true, missions: false, stamina: true, cover: true, nameplates: true, score: true } } } },
  } as Studio3DProject);
  const player = stale.objects.find((o) => o.role === 'player')!;
  const enemy = stale.objects.find((o) => o.role === 'enemy')!;
  const logic = stale.game!.logic!;
  const generic = sanitizeGameLogic(undefined);
  const fishStale = sanitizeStudio3DProject({ name:'pesca stale', durationFrames:96, fps:24, shading:'solid', updatedAt:0,
    objects:[{id:'p',name:'Pescador',kind:'character',role:'player'}] as never,
    world:{ enabled:true, environment:'city', mode:'endless', lanes:3, loopLength:48, mapName:'Cidade voxel' } as never,
    game:{ ...DEFAULT_GAME3D, controlProfile:'fps', referenceId:'fps-arena', referenceName:'Arena FPS',
      logic:{ ...DEFAULT_GAME_LOGIC, coinsEnabled:true, gpsEnabled:true,
        systems:{ ...DEFAULT_GAME_LOGIC.systems, ammoEnabled:true, spectatorEnabled:true },
        blueprint:{ version:'v270', title:'Pesca na margem', genre:'adventure', environment:'island', objective:'Pescar', entities:[], systems:[], variables:{peixes:0}, missingSystems:[], sources:[], attempt:1, learnedFromPrevious:[], sceneKind:'fishing', layout:'Cais sobre agua', relevant:{coins:false,health:false,ammo:false,weapons:false,inventory:false,shop:false,settings:true,minimap:false,gps:false,chat:false,spectator:false,teams:false,killFeed:false,powerups:false,missions:false,stamina:false,cover:false,nameplates:false,score:true} } } },
  } as Studio3DProject);
  return stale.game!.controlProfile === 'fps' && stale.game!.referenceId === 'fps-arena'
    && logic.shopEnabled === false && logic.gpsEnabled === false && logic.coinsEnabled === false
    && logic.minimapEnabled === true && logic.systems.ammoEnabled === true
    && logic.hud.ammoEnabled === true && logic.hud.coinsEnabled === false
    && player.rz === 0 && player.sx <= 1.25
    && enemy.behavior !== 'idle' && enemy.animation === 'walk' && !!enemy.objective?.trim()
    && generic.systems.spectatorEnabled === false && generic.systems.ammoEnabled === false
    && generic.shopEnabled === false && generic.gpsEnabled === false && generic.hud.ammoEnabled === false
    && (()=>{const d=defaultStudio3DProject();return d.objects.length===2&&d.objects.some(o=>o.role==='player'&&o.kind==='glb'&&!!o.glb?.sourceUrl)&&player.kind==='glb'&&!d.objects.some(o=>o.role==='enemy'||o.role==='npc')&&d.game!.logic!.hud.scoreEnabled===false&&d.game!.logic!.hud.healthEnabled===false&&d.game!.logic!.menuEnabled===false&&d.game!.logic!.nameplates!==true;})() // v273 default limpo
    && fishStale.game!.controlProfile==='fishing'
    && fishStale.world?.environment === 'island' && fishStale.world?.mode === 'finite'
    && fishStale.game!.referenceName === 'Pesca no lago/cais' && fishStale.game!.logic!.systems.ammoEnabled === false
    && fishStale.game!.logic!.gpsEnabled === false && fishStale.game!.logic!.coinsEnabled === false; // v270 pesca sincronizada
}
/** v228: trocaveis/controlaveis — sem GLB. Atores com cerebro incluem GLB NPC/inimigo. */
export const isPlayableCharacter = (o: Object3D): boolean =>
  o.visible && (o.kind === 'character' || o.kind === 'sprite' || o.kind === 'ball'
    || (o.kind === 'glb' && glbCanBePlayer(o.glb?.animations))) // v280 GLB animado jogavel
  && o.role !== 'item' && o.role !== 'background';
export const isActorCharacter = (o: Object3D): boolean =>
  o.visible && (isPlayableCharacter(o) || o.kind === 'animal' || (o.kind === 'glb' && (o.role === 'npc' || o.role === 'enemy'))); // v236 animais com cerebro
export function loadStudio3DProject(): Studio3DProject {
  try {
    const raw = localStorage.getItem(STUDIO3D_KEY);
    if (!raw) return defaultStudio3DProject();
    const p = JSON.parse(raw) as Studio3DProject;
    if (!p || !Array.isArray(p.objects)) return defaultStudio3DProject();
    const clean = ensureAnimatedPlayer(sanitizeStudio3DProject(p)); // v220
    // v200: câmara antiga afastada/lateral passa para perto do jogador.
    if ((p.game?.cameraYaw ?? -24) === -24 && (p.game?.cameraPitch ?? 18) === 18 && (p.game?.cameraZoom ?? 1.05) === 1.05) {
      clean.game = { ...clean.game!, cameraYaw: -18, cameraPitch: 27, cameraZoom: 1.38, cameraMode: 'perto do jogador · segue suave/natural' };
    }
    return clean;
  } catch { return defaultStudio3DProject(); }
}

// v207 persistência: debounce (sliders/arrastar não escrevem JSON de MBs por
// frame), flush explícito e erro VISÍVEL em vez de quota silenciosa.
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingSave: Studio3DProject | null = null;
let lastSaveError = '';
const saveErrorListeners = new Set<(msg: string) => void>();
export const studio3DSaveError = () => lastSaveError;
export function onStudio3DSaveError(fn: (msg: string) => void): () => void {
  saveErrorListeners.add(fn); if (lastSaveError) fn(lastSaveError);
  return () => { saveErrorListeners.delete(fn); };
}
function reportSaveError(msg: string) {
  lastSaveError = msg;
  saveErrorListeners.forEach((fn) => { try { fn(msg); } catch { /* ouvinte */ } });
  try { window.dispatchEvent(new CustomEvent('sm-studio3d-save-error', { detail: msg })); } catch { /* sem window */ }
}
export function flushStudio3DSave(): boolean {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  const p = pendingSave; pendingSave = null;
  if (!p) return !lastSaveError;
  try {
    localStorage.setItem(STUDIO3D_KEY, JSON.stringify({ ...p, updatedAt: Date.now() }));
    if (lastSaveError) reportSaveError('');
    return true;
  } catch {
    // Quota: tenta sem data-URLs de imagem (ficam na galeria) antes de desistir.
    try {
      const lean = { ...p, updatedAt: Date.now(), objects: p.objects.map((o) => ({
        ...o,
        imageUrl: o.imageUrl?.startsWith('data:') ? undefined : o.imageUrl,
        textureImageUrl: o.textureImageUrl?.startsWith('data:') ? undefined : o.textureImageUrl,
      })) };
      localStorage.setItem(STUDIO3D_KEY, JSON.stringify(lean));
      reportSaveError('Armazenamento quase cheio: cena guardada sem imagens embebidas (ficam na galeria). Exporta JSON para backup.');
      return true;
    } catch {
      reportSaveError('Não consegui guardar a cena 3D: armazenamento do telemóvel cheio. Exporta a cena em JSON (Exportar) para não perderes o trabalho.');
      return false;
    }
  }
}
export function saveStudio3DProject(p: Studio3DProject): void {
  pendingSave = p;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { flushStudio3DSave(); }, 300);
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushStudio3DSave(); });
  window.addEventListener('pagehide', () => flushStudio3DSave());
}

export function addGalleryCharacter3D(p: Studio3DProject, item: GalleryItem, animation: Animation3DKind = 'bounce', role: Game3DRole = 'player'): { project: Studio3DProject; object: Object3D } {
  const label = galleryItemLabel(item).replace(/[^\p{L}\p{N} ]/gu, '').trim().slice(0, 24) || 'Personagem';
  const object = makeObject3D('sprite', label, '#ffffff');
  object.galleryId = item.id;
  if (/^https?:\/\//i.test(item.imageUrl)) object.imageUrl = item.imageUrl;
  object.role = role; object.collection = role === 'player' ? 'Jogo · Jogador' : role === 'enemy' ? 'Jogo · Inimigos' : role === 'item' ? 'Jogo · Itens' : role === 'npc' ? 'Jogo · NPCs' : 'Personagens reais';
  object.animation = animation;
  object.x = (p.objects.filter((o) => o.kind === 'sprite').length % 3 - 1) * 1.5;
  const objects = role === 'player'
    ? [...p.objects.map((o) => o.role === 'player' ? { ...o, role: 'npc' as const } : o), object]
    : [...p.objects, object];
  return { project: { ...p, objects: objects.slice(0, 40), game: { ...DEFAULT_GAME3D, ...(p.game || {}), enabled: true }, updatedAt: Date.now() }, object };
}

// ---- Geometria (malhas próprias, leves) ----
type V3 = [number, number, number];
interface Mesh { vertices: V3[]; faces: number[][]; color?: string }

function boxMesh(cx = 0, cy = 0, cz = 0, sx = 1, sy = 1, sz = 1, ryDeg = 0, rzDeg = 0, rxDeg = 0): Mesh {
  const x = sx / 2, y = sy / 2, z = sz / 2;
  let v: V3[] = [[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]];
  const ry = ryDeg * Math.PI / 180, rz = rzDeg * Math.PI / 180, rx = rxDeg * Math.PI / 180;
  v = v.map(([a,b,c]) => {
    const y0 = b * Math.cos(rx) - c * Math.sin(rx), z0 = b * Math.sin(rx) + c * Math.cos(rx);
    const x1 = a * Math.cos(ry) + z0 * Math.sin(ry), z1 = -a * Math.sin(ry) + z0 * Math.cos(ry);
    const x2 = x1 * Math.cos(rz) - y0 * Math.sin(rz), y2 = x1 * Math.sin(rz) + y0 * Math.cos(rz);
    return [x2 + cx, y2 + cy, z1 + cz] as V3;
  });
  return { vertices: v, faces: [[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]] };
}

function latheMesh(profile: Array<[number, number]>, segments = 14, cx = 0, cy = 0, cz = 0): Mesh {
  const vertices: V3[] = [];
  for (const [r, y] of profile) {
    for (let i = 0; i < segments; i++) {
      const a = i / segments * Math.PI * 2;
      vertices.push([cx + Math.cos(a) * r, cy + y, cz + Math.sin(a) * r]);
    }
  }
  const faces: number[][] = [];
  for (let ring = 0; ring < profile.length - 1; ring++) {
    for (let i = 0; i < segments; i++) {
      const a = ring * segments + i, b = ring * segments + (i + 1) % segments;
      faces.push([a, b, b + segments, a + segments]);
    }
  }
  return { vertices, faces };
}

function sphereMesh(r = 0.62, cx = 0, cy = 0, cz = 0): Mesh {
  const profile: Array<[number, number]> = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8 * Math.PI;
    profile.push([Math.max(0.001, Math.sin(t) * r), Math.cos(t) * r]);
  }
  return latheMesh(profile, 14, cx, cy, cz);
}

function torusMesh(): Mesh {
  const vertices: V3[] = [], faces: number[][] = [], seg = 16, tube = 8, R = 0.48, r = 0.2;
  for (let i = 0; i < seg; i++) for (let j = 0; j < tube; j++) {
    const a = i / seg * Math.PI * 2, b = j / tube * Math.PI * 2;
    vertices.push([(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(a)]);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < tube; j++) {
    const a = i * tube + j, b = ((i + 1) % seg) * tube + j;
    faces.push([a, b, b + (j + 1) % tube - j, a + (j + 1) % tube - j]);
  }
  return { vertices, faces };
}

export function characterMeshes(color: string, phase: number, animation: Animation3DKind): Mesh[] {
  // texturas-materiais-animacao-realista-v191: personagem articulada com
  // cabeça/cabelo/olhos, tronco inclinado, braços e pernas em 2 segmentos,
  // mãos, sapatos e mochila — poses diferentes por animação.
  // camara-retorno-animacoes-pes-v213: ciclo de passos com apoio/balanço,
  // joelho dobra no balanço, calcanhar-ponta no pé; trás inverte a fase.
  const moving = animation === 'walk' || animation === 'walkback' || animation === 'run' || animation === 'swim';
  const speed = animation === 'run' ? 3.4 : animation === 'swim' ? 1.6 : animation === 'walkback' ? 1.7 : 2.1;
  const dir = animation === 'walkback' ? -1 : 1;
  const gait = phase * speed * dir;
  const swing = moving || animation === 'dance' ? Math.sin(gait) : 0;
  const swing2 = Math.sin(gait + Math.PI);
  const kneeL = moving ? Math.max(0, Math.sin(gait - 0.7)) * (animation === 'run' ? 78 : 52) : 0;
  const kneeR = moving ? Math.max(0, Math.sin(gait + Math.PI - 0.7)) * (animation === 'run' ? 78 : 52) : 0;
  const footL = moving ? Math.sin(gait + 0.55) * 26 * dir : 0;
  const footR = moving ? Math.sin(gait + Math.PI + 0.55) * 26 * dir : 0;
  const liftL = moving ? Math.max(0, Math.sin(gait - 0.4)) * (animation === 'run' ? 0.2 : 0.1) : 0;
  const liftR = moving ? Math.max(0, Math.sin(gait + Math.PI - 0.4)) * (animation === 'run' ? 0.2 : 0.1) : 0;
  const crouch = animation === 'crouch' ? 0.34 : 0;
  const kickP = animation === 'kick' ? Math.pow(Math.max(0, Math.sin(phase * 1.7)), 1.4) : 0; // v214 chute
  const punchP = animation === 'punch' ? Math.sin(phase * 2.6) : 0;
  const lean = animation === 'aim' ? 6 : animation === 'kick' ? 8 + kickP * 12 : animation === 'punch' ? 10 : animation === 'run' ? 18 : animation === 'walk' ? 7 : animation === 'walkback' ? -6 : animation === 'jump' ? -8 : animation === 'swim' ? 62 : animation === 'attack' ? Math.sin(phase * 2) * 16 : 0;
  const bob = moving ? Math.abs(Math.cos(gait)) * (animation === 'run' ? 0.16 : 0.07) : animation === 'idle' ? Math.sin(phase) * 0.025 : 0;
  const headY = 0.82 - crouch + bob, torsoY = 0.2 - crouch * 0.7 + bob;
  const armL = animation === 'aim' ? -78 : animation === 'kick' ? -kickP * 55 : animation === 'punch' ? -52 - Math.pow(Math.max(0,-punchP),1.3) * 42 : animation === 'wave' || animation === 'dance' ? 18 : animation === 'attack' ? -95 + Math.sin(phase * 2) * 55 : swing * (animation === 'run' ? 62 : 42);
  const armR = animation === 'aim' ? -88 + Math.max(0, Math.sin(phase * 3.5)) * 4 : animation === 'kick' ? kickP * 48 : animation === 'punch' ? -52 - Math.pow(Math.max(0,punchP),1.3) * 42 : animation === 'wave' || animation === 'dance' ? -142 + Math.sin(phase * 3) * 30 : animation === 'attack' ? 35 : swing2 * (animation === 'run' ? 62 : 42);
  const legL = animation === 'aim' ? -16 : animation === 'kick' ? 8 : animation === 'punch' ? -20 : animation === 'crouch' ? 58 : animation === 'jump' ? 34 : swing2 * (animation === 'run' ? 58 : 38);
  const legR = animation === 'aim' ? 14 : animation === 'kick' ? -18 - kickP * 78 : animation === 'punch' ? 18 : animation === 'crouch' ? 58 : animation === 'jump' ? -22 : swing * (animation === 'run' ? 58 : 38);
  const skin = '#f2c49b', dark = '#1f2937', hair = '#3f2d20';
  const limb = (x:number,y:number,upper:number,lower:number,upperColor:string): Mesh[] => {
    const a=upper*Math.PI/180, kneeX=x, kneeY=y-0.34*Math.cos(a), kneeZ=0.34*Math.sin(a);
    return [
      { ...boxMesh(x,y-0.16,0.17*Math.sin(a),0.19,0.38,0.19,0,0,upper), color: upperColor },
      { ...boxMesh(kneeX,kneeY-0.15,kneeZ+0.15*Math.sin(lower*Math.PI/180),0.17,0.36,0.17,0,0,lower), color: upperColor },
    ];
  };
  return [
    { ...boxMesh(0, torsoY, -0.27, 0.46, 0.58, 0.18, 0, 0, lean), color: '#f59e0b' }, // mochila
    { ...sphereMesh(0.34, 0, headY, lean * 0.006), color: skin },
    { ...boxMesh(0, headY + 0.25, -0.03, 0.66, 0.2, 0.62, 0, Math.sin(phase) * 2, lean * 0.4), color: hair },
    { ...boxMesh(-0.13, headY + 0.03, 0.32, 0.07, 0.07, 0.03), color: dark },
    { ...boxMesh(0.13, headY + 0.03, 0.32, 0.07, 0.07, 0.03), color: dark },
    { ...boxMesh(0, torsoY, 0, 0.64, 0.78, 0.4, 0, animation === 'dance' ? Math.sin(phase * 2) * 7 : 0, lean), color },
    { ...boxMesh(0, torsoY - 0.34, 0.02, 0.66, 0.13, 0.42), color: dark }, // cinto
    ...limb(-0.45, torsoY + 0.3, armL, armL * 0.55 - 18, color),
    ...limb(0.45, torsoY + 0.3, armR, armR * 0.55 - 18, color),
    { ...sphereMesh(0.11, -0.45, torsoY - 0.42, Math.sin(armL*Math.PI/180)*0.55), color: skin },
    { ...sphereMesh(0.11, 0.45, torsoY - 0.42, Math.sin(armR*Math.PI/180)*0.55), color: skin },
    ...limb(-0.2, -0.18 - crouch * 0.35, legL, legL - (moving ? kneeL : animation === 'crouch' ? -72 : animation === 'jump' ? 64 : 4), dark),
    ...limb(0.2, -0.18 - crouch * 0.35, legR, legR - (moving ? kneeR : animation === 'crouch' ? -72 : animation === 'jump' ? 38 : 4), dark),
    { ...boxMesh(-0.2, -0.855 + liftL, Math.sin(legL*Math.PI/180)*0.55 + 0.08, 0.24, 0.13, 0.4, footL, 0, 0), color: '#f8fafc' }, // pé calcanhar-ponta
    { ...boxMesh(0.2, -0.855 + liftR, Math.sin(legR*Math.PI/180)*0.55 + 0.08, 0.24, 0.13, 0.4, footR, 0, 0), color: '#f8fafc' },
  ];
}

export function ballCharacterMeshes(color: string, phase: number, animation: Animation3DKind): Mesh[] {
  // graficos-3d-limpos-fullscreen-bola-v196: personagem bola com cara,
  // bochechas, bracinhos e pezinhos; rola/saltita conforme a animacao.
  const roll = animation === 'walk' || animation === 'run' ? Math.sin(phase * (animation === 'run' ? 3.2 : 2)) * 14 : 0;
  const squash = animation === 'bounce' || animation === 'jump' ? Math.abs(Math.sin(phase)) * 0.12 : 0;
  const dark = '#1f2937';
  return [
    { ...sphereMesh(0.68, 0, 0, 0), color },
    { ...sphereMesh(0.1, -0.24, 0.16, 0.6), color: '#ffffff' },
    { ...sphereMesh(0.1, 0.24, 0.16, 0.6), color: '#ffffff' },
    { ...sphereMesh(0.05, -0.24, 0.16, 0.69), color: dark },
    { ...sphereMesh(0.05, 0.24, 0.16, 0.69), color: dark },
    { ...boxMesh(0, -0.16, 0.64, 0.3, 0.06, 0.04, 0, 0, roll * 0.2), color: dark },
    { ...sphereMesh(0.11, -0.42, -0.05, 0.5), color: '#fda4af' },
    { ...sphereMesh(0.11, 0.42, -0.05, 0.5), color: '#fda4af' },
    { ...boxMesh(-0.72, -0.05 + Math.sin(phase * 2) * 0.08, 0, 0.34, 0.16, 0.16, 0, 24, 0), color },
    { ...boxMesh(0.72, -0.05 - Math.sin(phase * 2) * 0.08, 0, 0.34, 0.16, 0.16, 0, -24, 0), color },
    { ...boxMesh(-0.28, -0.72 + squash, 0.1, 0.3, 0.14, 0.42), color: '#f8fafc' },
    { ...boxMesh(0.28, -0.72 + squash, 0.1, 0.3, 0.14, 0.42), color: '#f8fafc' },
  ];
}

// v207 cache de cena: reconstruir vértices/faces/agrupamento por cor do GLB a
// cada frame era o custo dominante. WeakMap pela identidade do mesh (imutável
// na prática; repair/import criam objeto novo) — zero reconstrução por frame.
const glbMeshCache = new WeakMap<GlbMeshData, Map<string, Mesh[]>>();
export function glbMeshesCached(glb: GlbMeshData, fallbackColor: string): Mesh[] {
  let byFallback = glbMeshCache.get(glb);
  if (!byFallback) { byFallback = new Map(); glbMeshCache.set(glb, byFallback); }
  const hit = byFallback.get(fallbackColor); if (hit) return hit;
  const clean = sanitizeGlbMesh(glb);
  if (!clean) return [];
  const vertices: V3[] = [];
  for (let i = 0; i + 2 < clean.positions.length; i += 3) vertices.push([clean.positions[i], clean.positions[i + 1], clean.positions[i + 2]]);
  const byColor = new Map<string, number[][]>();
  for (let t = 0; t + 2 < clean.indices.length; t += 3) {
    const c = clean.faceColors[t / 3] || fallbackColor;
    const list = byColor.get(c) || []; list.push([clean.indices[t], clean.indices[t + 1], clean.indices[t + 2]]); byColor.set(c, list);
  }
  // Uma só lista de vértices partilhada; projectScene transforma uma vez por
  // objeto (ver cache de vértices transformados), não uma vez por cor.
  const meshes = [...byColor.entries()].map(([color, faces]) => ({ vertices, faces, color }));
  byFallback.set(fallbackColor, meshes);
  return meshes;
}
const primitiveCache = new Map<string, Mesh[]>();
function cachedPrimitive(kind: string, build: () => Mesh[]): Mesh[] {
  const hit = primitiveCache.get(kind); if (hit) return hit;
  const meshes = build(); primitiveCache.set(kind, meshes); return meshes;
}

export function objectMeshes(o: Object3D, phase: number): Mesh[] {
  switch (o.kind) {
    case 'animal': return cachedPrimitive('animal', () => [boxMesh(0, 0, 0, 0.62, 0.58, 1.15), boxMesh(0, 0.32, 0.72, 0.5, 0.5, 0.5)]); // v236 reserva canvas
    case 'traffic-light': return cachedPrimitive('traffic-light', () => [boxMesh(0, -0.2, 0, 0.14, 2.2, 0.14), boxMesh(0, 1.25, 0, 0.46, 1.05, 0.34)]); // v236
    case 'house': return cachedPrimitive('house', () => [boxMesh(0, 0.4, -2.1, 5, 3.1, 0.26), boxMesh(-2.4, 0.4, 0, 0.26, 3.1, 4.5), boxMesh(2.4, 0.4, 0, 0.26, 3.1, 4.5), boxMesh(0, 2.25, 0, 5.6, 0.35, 5.1)]); // v237 reserva canvas
    case 'stairs': return cachedPrimitive('stairs', () => Array.from({length:8},(_,i)=>boxMesh(0,-0.2-i*0.36,-1.9+i*0.55,2.4,0.24,0.58))); // v237
    case 'hole': return cachedPrimitive('hole', () => [boxMesh(0,-1.5,0,3.2,0.25,3.2)]); // v237
    case 'character': return characterMeshes(o.color, phase, o.animation);
    case 'ball': return ballCharacterMeshes(o.color, phase, o.animation);
    case 'cube': return cachedPrimitive('cube', () => [boxMesh(0, 0, 0, 1.15, 1.15, 1.15)]);
    case 'sphere': return cachedPrimitive('sphere', () => [sphereMesh(0.68)]);
    case 'cylinder': return cachedPrimitive('cylinder', () => [latheMesh([[0.001,-0.65],[0.5,-0.65],[0.5,0.65],[0.001,0.65]], 16)]);
    case 'cone': return cachedPrimitive('cone', () => [latheMesh([[0.001,-0.7],[0.62,-0.7],[0.001,0.75]], 16)]);
    case 'capsule': return cachedPrimitive('capsule', () => [latheMesh([[0.001,-0.72],[0.34,-0.62],[0.46,-0.3],[0.46,0.3],[0.34,0.62],[0.001,0.72]], 14)]);
    case 'torus': return cachedPrimitive('torus', () => [torusMesh()]);
    case 'plane': return [{ vertices: [[-0.5,0,-0.5],[0.5,0,-0.5],[0.5,0,0.5],[-0.5,0,0.5]], faces: [[0,1,2,3]] }];
    case 'glb': {
      if (!o.glb?.positions?.length) return characterMeshes(o.color, phase, o.animation);
      return glbMeshesCached(o.glb, o.color);
    }
    case 'sprite': return [{ vertices: [[-0.5,-0.5,0],[0.5,-0.5,0],[0.5,0.5,0],[-0.5,0.5,0]], faces: [[0,1,2,3]] }];
    case 'vehicle': return cachedPrimitive(`vehicle-${o.color}`, () => [ // v229 reserva canvas
      { ...boxMesh(0, -0.25, 0, 1.5, 0.55, 2.9), color: o.color },
      { ...boxMesh(0, 0.28, -0.1, 1.3, 0.6, 1.4), color: '#93c5fd' },
      ...[-0.72, 0.72].flatMap((x) => [-1.05, 1.05].map((z) => ({ ...sphereMesh(0.36, x, -0.62, z), color: '#18181b' }))),
    ]);
  }
}

// ---- Animação + keyframes ----
export interface Transform3D { x: number; y: number; z: number; rx: number; ry: number; rz: number; sx: number; sy: number; sz: number; phase: number }

export function transformAtFrame(o: Object3D, frame: number, fps: number): Transform3D {
  let t: Transform3D = { x: o.x, y: o.y, z: o.z, rx: o.rx, ry: o.ry, rz: o.rz, sx: o.sx, sy: o.sy, sz: o.sz, phase: 0 };
  const keys = [...o.keyframes].sort((a, b) => a.frame - b.frame);
  if (keys.length) {
    const before = [...keys].reverse().find((k) => k.frame <= frame) || keys[0];
    const after = keys.find((k) => k.frame >= frame) || keys[keys.length - 1];
    const span = Math.max(1, after.frame - before.frame);
    const mix = clamp((frame - before.frame) / span, 0, 1);
    const lerp = (a: number, b: number) => a + (b - a) * mix;
    t = { ...t, x: lerp(before.x, after.x), y: lerp(before.y, after.y), z: lerp(before.z, after.z),
      rx: lerp(before.rx, after.rx), ry: lerp(before.ry, after.ry), rz: lerp(before.rz, after.rz),
      sx: lerp(before.sx, after.sx), sy: lerp(before.sy, after.sy), sz: lerp(before.sz, after.sz) };
  }
  const phase = frame / Math.max(1, fps) * Math.PI * 2 * Math.max(0.05, o.animSpeed);
  t.phase = phase;
  const amp = clamp(o.animAmp, 0, 3);
  if (o.animation === 'idle') t.y += Math.sin(phase) * 0.05 * amp;
  if (o.animation === 'bounce') t.y += Math.abs(Math.sin(phase)) * 0.55 * amp;
  if (o.animation === 'jump') t.y += Math.pow(Math.abs(Math.sin(phase / 2)), 1.4) * 1.15 * amp;
  if (o.animation === 'spin') t.ry += frame / Math.max(1, fps) * 120 * o.animSpeed;
  if (o.animation === 'walk' || o.animation === 'walkback') { const g=phase*(o.animation==='walkback'?-1.7:2.1); t.y += Math.abs(Math.sin(g)) * 0.09 * amp; t.rz += Math.sin(g) * 3 * amp; t.ry += Math.sin(g) * 4 * amp; } // v213 anca/ombros opostos
  if (o.animation === 'dance') { t.y += Math.abs(Math.sin(phase * 2)) * 0.28 * amp; t.ry += Math.sin(phase) * 28 * amp; t.rz += Math.sin(phase * 2) * 8 * amp; }
  if (o.animation === 'wave') t.rz += Math.sin(phase * 3) * 2 * amp;
  if (o.animation === 'run') { t.y += Math.abs(Math.cos(phase * 3.2)) * 0.16 * amp; t.rx += 4 * amp; }
  if (o.animation === 'attack') { t.z += Math.max(0, Math.sin(phase * 2)) * 0.22 * amp; t.ry += Math.sin(phase * 2) * 10 * amp; }
  if (o.animation === 'crouch') { t.sy *= 0.74; t.rx += 14 * amp; t.y -= 0.12 * amp; }
  if (o.animation === 'aim') { t.ry += -10 * amp; t.rx += 3 * amp; t.z += Math.max(0, Math.sin(phase * 3.5)) * 0.03 * amp; } // v214 mira+recuo
  if (o.animation === 'kick') { const kp = Math.pow(Math.max(0, Math.sin(phase * 1.7)), 1.4); t.y += kp * 0.1 * amp; t.ry += -kp * 18 * amp; t.rx -= kp * 7 * amp; }
  if (o.animation === 'punch') { t.ry += Math.sin(phase * 2.6) * 16 * amp; t.z += Math.abs(Math.sin(phase * 2.6)) * 0.14 * amp; }
  if (o.animation === 'swim') { t.y += Math.sin(phase * 1.6) * 0.12 * amp; t.rx += 10 * amp; }
  if (o.animation === 'drown') { t.y += Math.sin(phase * 3.4) * 0.09 * amp; t.rx += Math.sin(phase * 2.7) * 9 * amp; t.rz += Math.sin(phase * 3.1) * 8 * amp; } // v231 luta na agua ao peito
  return t;
}

export function addKeyframe(o: Object3D, frame: number): Object3D {
  const key: Keyframe3D = { frame: Math.round(frame), x: o.x, y: o.y, z: o.z, rx: o.rx, ry: o.ry, rz: o.rz, sx: o.sx, sy: o.sy, sz: o.sz };
  return { ...o, keyframes: [...o.keyframes.filter((k) => k.frame !== key.frame), key].sort((a, b) => a.frame - b.frame).slice(0, 60) };
}

// ---- Projeção para o viewport ----
export interface Camera3D { yaw: number; pitch: number; zoom: number; firstPerson?: boolean } // v256 olhos na cabeca
export interface Polygon3D { points: Array<[number, number]>; fill: string; depth: number; objectId: string; spriteGalleryId?: string; spriteImageUrl?: string; spriteName?: string; cx: number; cy: number; size: number; sizeX?: number; material?: Material3DKind; textureScale?: number; textureStrength?: number; emissive?: number; opacity?: number; seed?: number; textureGalleryId?: string; textureImageUrl?: string; textureName?: string } // assets-texturas-licenciados-v192

const hexCache = new Map<string, [number, number, number]>();
function hexRgb(hex: string): [number, number, number] {
  const hit = hexCache.get(hex); if (hit) return hit;
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  const rgb: [number, number, number] = m
    ? [(parseInt(m[1], 16) >> 16) & 255, (parseInt(m[1], 16) >> 8) & 255, parseInt(m[1], 16) & 255]
    : [16, 185, 129];
  if (hexCache.size > 512) hexCache.clear();
  hexCache.set(hex, rgb);
  return rgb;
}
/** v207 enquadramento retrato: focal pela altura com teto pela largura —
 * antes min(w,h) deixava a personagem pequena num telemóvel vertical. */
export function focalForViewport(width: number, height: number, zoom: number): number {
  const w = Math.max(1, width), h = Math.max(1, height);
  const base = w >= h ? Math.min(w, h) * 1.15 : Math.min(h * 0.82, w * 2.05);
  return base * zoom;
}
export function shadeColor(hex: string, light: number, metallic = 0): string {
  const [r, g, b] = hexRgb(hex);
  const f = clamp(0.35 + light * (0.75 + metallic * 0.45), 0.18, 1.35);
  return `rgb(${Math.round(clamp(r * f, 0, 255))},${Math.round(clamp(g * f, 0, 255))},${Math.round(clamp(b * f, 0, 255))})`;
}

function rotate(v: V3, rx: number, ry: number, rz: number): V3 {
  let [x, y, z] = v;
  const ax = rx * Math.PI / 180, ay = ry * Math.PI / 180, az = rz * Math.PI / 180;
  [y, z] = [y * Math.cos(ax) - z * Math.sin(ax), y * Math.sin(ax) + z * Math.cos(ax)];
  [x, z] = [x * Math.cos(ay) + z * Math.sin(ay), -x * Math.sin(ay) + z * Math.cos(ay)];
  [x, y] = [x * Math.cos(az) - y * Math.sin(az), x * Math.sin(az) + y * Math.cos(az)];
  return [x, y, z];
}

// near-plane-v212: sem corte de plano próximo, terreno/prédios entre a
// câmara e o jogador eram ampliados em placas gigantes que tapavam tudo.
export function projectScene(p: Studio3DProject, frame: number, cameraInput: Camera3D, width: number, height: number, offset: { x?: number; z?: number; focusX?: number; focusY?: number; focusZ?: number } = {}): Polygon3D[] { // mundo-grande-terreno-ambientes-v194 fisicas-terreno-camara-sprites-3ias-v200
  const camera = normalizeCamera(cameraInput);
  const polys: Polygon3D[] = [];
  const focal = focalForViewport(width, height, camera.zoom);
  const focus: V3 = [offset.focusX || 0, offset.focusY || 0, offset.focusZ || 0];
  const project = (v: V3): [number, number, number] => {
    const cam = rotate([v[0] - focus[0], v[1] - focus[1], v[2] - focus[2]], camera.pitch, camera.yaw, 0);
    const depth = cam[2] + 8;
    const s = focal / Math.max(2.2, depth);
    return [width / 2 + cam[0] * s, height * (width < height ? 0.54 : 0.56) - cam[1] * s, depth];
  };
  const world = normalizeWorld3D(p.world);
  if (world.enabled) polys.push(...terrainPolygons(world, (v) => project([v[0] + (offset.x || 0), v[1], v[2] + (offset.z || 0)]), { x: focus[0] - (offset.x || 0), z: focus[2] - (offset.z || 0) }));
  for (const o of p.objects.filter((x) => x.visible && !(world.enabled && x.kind === 'plane'))) {
    const t = transformAtFrame(o, frame, p.fps);
    if (o.kind === 'sprite' && (o.galleryId || o.imageUrl)) {
      const [cx, cy, depth] = project([t.x, t.y, t.z]);
      polys.push({ points: [], fill: o.color, depth, objectId: o.id, spriteGalleryId: o.galleryId, spriteImageUrl: o.imageUrl, spriteName: o.name, cx, cy, size: focal / Math.max(2.2, depth) * Math.abs(t.sy), sizeX: focal / Math.max(2.2, depth) * Math.abs(t.sx) });
      continue;
    }
    const seedBase = o.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const transformed = new Map<V3[], V3[]>();
    for (const mesh of objectMeshes(o, t.phase)) {
      // v207: meshes por cor partilham vértices (GLB) — transformar 1×, não
      // 1× por cor (era O(cores × vértices) por frame).
      let world = transformed.get(mesh.vertices);
      if (!world) {
        world = mesh.vertices.map((v) => {
          const scaled: V3 = [v[0] * t.sx, v[1] * t.sy, v[2] * t.sz];
          const r = rotate(scaled, t.rx, t.ry, t.rz);
          return [r[0] + t.x, r[1] + t.y, r[2] + t.z] as V3;
        });
        transformed.set(mesh.vertices, world);
      }
      for (const face of mesh.faces) {
        if (face.length < 3 || face.some((i) => !world![i])) continue;
        const pts3 = face.map((i) => world![i]);
        const [a, b, c] = pts3;
        const u: V3 = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], w: V3 = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
        const normal: V3 = [u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]];
        const len = Math.hypot(...normal) || 1;
        const light = Math.abs((normal[0] * -0.45 + normal[1] * 0.8 + normal[2] * 0.55) / len);
        const projected = pts3.map(project);
        const depth = projected.reduce((s, q) => s + q[2], 0) / projected.length;
        if (depth < (camera.firstPerson ? 1.2 : 3.6)) continue; // v258 near-plane 1a pessoa voxel
        polys.push({
          points: projected.map((q) => [q[0], q[1]] as [number, number]),
          fill: shadeColor(mesh.color || o.color, light * (1 - o.roughness * 0.25) + (o.emissive || 0) * 0.35, o.metallic),
          material: mesh.color && o.kind === 'character' ? 'fabric' : mesh.color && (o.kind === 'ball' || o.kind === 'glb') ? 'smooth' : o.material, textureScale: o.textureScale, textureStrength: o.textureStrength, emissive: o.emissive, opacity: o.opacity, textureGalleryId: o.textureGalleryId, textureImageUrl: o.textureImageUrl, textureName: o.textureName, seed: seedBase + polys.length,
          depth, objectId: o.id,
          cx: projected.reduce((s, q) => s + q[0], 0) / projected.length,
          cy: projected.reduce((s, q) => s + q[1], 0) / projected.length,
          size: 0,
        });
      }
    }
  }
  return polys.filter((poly) => poly.depth >= (camera.firstPerson ? 1.0 : 3.4)).sort((a, b) => b.depth - a.depth); // v258
}

/** efeitos-explosao-queda-particulas-v209: projeta um ponto 3D com a mesma
 *  câmara da cena (partículas do preview alinhadas com o mundo). */
export function projectPoint3D(v: [number, number, number], cameraInput: Camera3D, width: number, height: number,
  focus: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const camera = normalizeCamera(cameraInput);
  const focal = focalForViewport(width, height, camera.zoom);
  const cam = rotate([v[0] - focus[0], v[1] - focus[1], v[2] - focus[2]], camera.pitch, camera.yaw, 0);
  const depth = cam[2] + 8;
  const sc = focal / Math.max(2.2, depth);
  return [width / 2 + cam[0] * sc, height * (width < height ? 0.54 : 0.56) - cam[1] * sc, sc];
}

export function projectGrid(cameraInput: Camera3D, width: number, height: number, worldInput?: Partial<World3DConfig> | null, offset: { x?: number; z?: number } = {}): Array<Array<[number, number]>> {
  const camera = normalizeCamera(cameraInput);
  const focal = focalForViewport(width, height, camera.zoom);
  const project = (v: V3): [number, number] => {
    const cam = rotate(v, camera.pitch, camera.yaw, 0);
    const s = focal / Math.max(2.2, cam[2] + 8);
    return [width / 2 + cam[0] * s, height / 2 - cam[1] * s];
  };
  const half = worldInput?.enabled === false ? 4 : normalizeWorld3D(worldInput).size / 2;
  const step = half > 20 ? 4 : 1;
  const lines: Array<Array<[number, number]>> = [];
  for (let i = -half; i <= half; i += step) {
    lines.push([project([i + (offset.x || 0), -1.04, -half + (offset.z || 0)]), project([i + (offset.x || 0), -1.04, half + (offset.z || 0)])]);
    lines.push([project([-half + (offset.x || 0), -1.04, i + (offset.z || 0)]), project([half + (offset.x || 0), -1.04, i + (offset.z || 0)])]);
  }
  return lines;
}

// ---- Chat: criar personagens/objetos e animações por linguagem natural ----
export interface Studio3DChatCommand {
  kind: 'open' | 'help' | 'create-character' | 'create-object' | 'add-gallery' | 'animate' | 'material';
  objectKind: Object3DKind;
  animation: Animation3DKind;
  name?: string;
  color?: string;
  mention?: string;
  material?: Material3DKind;
  instruction: string;
}

const COLOR_WORDS: Record<string, string> = {
  vermelho: '#ef4444', vermelha: '#ef4444', azul: '#3b82f6', verde: '#10b981', amarelo: '#facc15',
  amarela: '#facc15', rosa: '#ec4899', roxo: '#8b5cf6', roxa: '#8b5cf6', laranja: '#f97316',
  branco: '#f8fafc', branca: '#f8fafc', preto: '#111827', preta: '#111827', dourado: '#f59e0b', cinzento: '#94a3b8',
};
const KIND_WORDS: Array<[RegExp, Object3DKind]> = [
  [/\b(personagem bola|bola personagem|boneco bola|bola com cara)\b/, 'ball'],
  [/\b(cubo|caixa)\b/, 'cube'], [/\b(esfera|bola)\b/, 'sphere'], [/\bcilindro\b/, 'cylinder'],
  [/\bcone\b/, 'cone'], [/\b(anel|torus|donut)\b/, 'torus'], [/\bcapsula\b/, 'capsule'], [/\b(plano|chao)\b/, 'plane'],
];

export function animationFromText(t: string): Animation3DKind {
  if (/\b(mira|mirar|mirando|arma|pistola|dispara|disparar|tiro|fps)\b/.test(t)) return 'aim'; // v214
  if (/\b(chuta|chutar|chutando|remata|rematar|pontape)\b/.test(t)) return 'kick';
  if (/\b(faca|estocada)\b/.test(t)) return 'knife';
  if (/\b(espada|cortar|golpe de espada)\b/.test(t)) return 'sword';
  if (/\b(murro|murros|soco|boxe|luta)\b/.test(t)) return 'punch';
  if (/\b(ataca|atacar|atacando|espada)\b/.test(t)) return 'attack';
  if (/\b(agacha|agachar|agachado)\b/.test(t)) return 'crouch';
  if (/\b(nada|nadar|nadando)\b/.test(t)) return 'swim';
  if (/\b(corre|correr|correndo)\b/.test(t)) return 'run';
  if (/\b(danca|dancar|dancando)\b/.test(t)) return 'dance';
  if (/\b(acena|acenar|acenando|ola)\b/.test(t)) return 'wave';
  if (/\b(anda|andar|caminha)\w*\s+(para\s+)?(tras|atras)\b|\bwalkback\b/.test(t)) return 'walkback';
  if (/\b(anda|andar|andando|caminha)\b/.test(t)) return 'walk';
  if (/\b(salta|saltar|saltando|pula|pular)\b/.test(t)) return 'jump';
  if (/\b(saltita|saltitar|quica|quicar)\b/.test(t)) return 'bounce';
  if (/\b(gira|girar|girando|roda|rodar|spin)\b/.test(t)) return 'spin';
  if (/\b(respira|idle|parado)\b/.test(t)) return 'idle';
  return 'none';
}

export function parseStudio3DChatCommand(text: string): Studio3DChatCommand | null {
  const raw = text.trim();
  const t = normText(raw);
  if (/^\/(3d|studio3d|blender|estudio3d)\b/.test(t) || /^(abre|mostra) (o )?(estudio|studio) 3d\b/.test(t)) {
    return { kind: 'open', objectKind: 'character', animation: 'none', instruction: raw };
  }
  if (/como (crio|faco|uso).{0,36}(3d|blender|animacao|personagem)/.test(t) || /^\/(3d|blender) ajuda\b/.test(t)) {
    return { kind: 'help', objectKind: 'character', animation: 'none', instruction: raw };
  }
  const mention = raw.match(/@"([^"]+)"|@([\p{L}\p{N}_-]+)/u)?.slice(1).find(Boolean);
  const color = Object.entries(COLOR_WORDS).find(([word]) => new RegExp(`\\b${word}\\b`).test(t))?.[1];
  const animation = animationFromText(t);
  const nameMatch = raw.match(/chamad[oa]\s+["“]?([\p{L}\p{N} _-]{1,28}?)["”]?(?=\s+(?:azul|vermelh[oa]|verde|amarel[oa]|rosa|rox[oa]|laranja|branc[oa]|pret[oa]|a\s|e\s)|$)/iu);
  const name = nameMatch?.[1]?.trim().replace(/\s+/g, ' ');
  const material = materialFromText(t) || undefined;
  if (material && /\b(textura|material|aplica|aplicar|mete|por|coloca|muda|troca)\b/.test(t) && !/\b(cria|criar|faz|fazer|gera|gerar)\b/.test(t)) {
    const target = raw.match(/\b(?:ao|à|a|no|na|para o|para a)\s+["“]?([\p{L}\p{N} _-]{1,28})["”]?$/iu)?.[1]?.trim();
    return { kind: 'material', objectKind: 'character', animation, name: name || target, color, mention, material, instruction: raw };
  }
  const wantsCreate = /\b(cria|criar|faz|fazer|adiciona|adicionar|mete|meter|coloca|por|gera|gerar|desenha|desenhar)\b/.test(t);
  const mentions3d = /\b(3d|blender|estudio|studio|cena)\b/.test(t);

  if (mention && wantsCreate && (mentions3d || /\bpersonagem\b/.test(t))) {
    return { kind: 'add-gallery', objectKind: 'sprite', animation: animation === 'none' ? 'bounce' : animation, mention, name, color, instruction: raw };
  }
  if (wantsCreate && /\b(personagem bola|bola personagem|boneco bola|bola com cara)\b/.test(t)) {
    return { kind: 'create-character', objectKind: 'ball', animation: animation === 'none' ? 'bounce' : animation, name: name || 'Personagem bola', color: color || '#f97316', material, instruction: raw };
  }
  if (wantsCreate && /\bpersonagem\b/.test(t) && (mentions3d || animation !== 'none' || name)) {
    return { kind: 'create-character', objectKind: 'character', animation: animation === 'none' ? 'wave' : animation, name, color, material, instruction: raw };
  }
  const kindHit = KIND_WORDS.find(([re]) => re.test(t));
  if (wantsCreate && kindHit && (mentions3d || animation !== 'none')) {
    return { kind: 'create-object', objectKind: kindHit[1], animation, name, color, material, instruction: raw };
  }
  if (/\b(anima|animacao)\b/.test(t) && animation !== 'none') {
    const target = raw.match(/(?:anima(?:r)?|animacao(?:\s+de\s+\w+)?\s+para|faz)\s+(?:o|a)?\s*["“]?([\p{L}\p{N} _-]{1,28})["”]?\s+(?:a|para|com)\b/iu)?.[1]?.trim();
    return { kind: 'animate', objectKind: 'character', animation, name: name || target, color, mention, instruction: raw };
  }
  return null;
}

export function applyStudio3DChatCommand(p: Studio3DProject, cmd: Studio3DChatCommand, galleryItem?: GalleryItem | null): { project: Studio3DProject; message: string; selectedId?: string } {
  if (cmd.kind === 'add-gallery') {
    if (!galleryItem) return { project: p, message: `Não encontrei ${cmd.mention ? `@${cmd.mention}` : 'a imagem'} na galeria. Escreve \`/myphotos\` e escolhe com @nome.` };
    const added = addGalleryCharacter3D(p, galleryItem, cmd.animation);
    return { project: added.project, selectedId: added.object.id, message: `🧍 “${added.object.name}” entrou no Estúdio 3D como personagem animada (${ANIMATION_LABEL[cmd.animation]}). Arrasta no viewport para orbitar e usa a timeline para reproduzir.` };
  }
  if (cmd.kind === 'create-character' || cmd.kind === 'create-object') {
    const object = makeObject3D(cmd.objectKind, cmd.name || (cmd.objectKind === 'character' ? 'Personagem' : undefined), cmd.color || '#10b981');
    object.animation = cmd.animation;
    if (cmd.material) { const preset = materialPreset(cmd.material); object.material = cmd.material; object.roughness = preset.roughness; object.metallic = preset.metallic; object.emissive = preset.emissive; }
    object.x = (p.objects.filter((o) => o.kind !== 'plane').length % 3 - 1) * 1.4;
    if ((object.kind === 'character' || object.kind === 'ball') && !p.objects.some((o) => o.role === 'player')) {
      object.role = 'player'; object.collection = 'Jogo · Jogador';
    }
    const project = { ...p, objects: [...p.objects, object].slice(0, 40), updatedAt: Date.now() };
    return { project, selectedId: object.id, message: `${KIND_ICON[object.kind]} Criei **${object.name}** no Estúdio 3D${cmd.animation !== 'none' ? ` com animação **${ANIMATION_LABEL[cmd.animation]}**` : ''}. Podes mover/rodar/escalar nas Propriedades e adicionar keyframes na timeline.` };
  }
  if (cmd.kind === 'material' && cmd.material) {
    const wanted = normText(cmd.name || cmd.mention || '');
    const target = (wanted && p.objects.find((o) => normText(o.name).includes(wanted) || wanted.includes(normText(o.name))))
      || p.objects.find((o) => o.role === 'player') || p.objects.find((o) => o.kind === 'character') || p.objects.find((o) => o.kind !== 'plane');
    if (!target) return { project: p, message: 'Ainda não há objeto para aplicar a textura. Cria primeiro uma personagem/objeto 3D.' };
    const preset = materialPreset(cmd.material);
    const project = { ...p, objects: p.objects.map((o) => o.id === target.id ? { ...o, material: cmd.material, roughness: preset.roughness, metallic: preset.metallic, emissive: preset.emissive, textureStrength: Math.max(o.textureStrength ?? 0, 0.75) } : o), updatedAt: Date.now() };
    return { project, selectedId: target.id, message: `${preset.icon} Apliquei textura **${preset.label}** a **${target.name}** (rugosidade ${preset.roughness}, metálico ${preset.metallic}). Ajusta escala/intensidade em Propriedades → Textura/material.` };
  }
  if (cmd.kind === 'animate') {
    const wanted = normText(cmd.name || '');
    const target = (wanted && p.objects.find((o) => normText(o.name).includes(wanted) || wanted.includes(normText(o.name))))
      || p.objects.find((o) => o.kind === 'character' || o.kind === 'ball' || o.kind === 'sprite')
      || p.objects.find((o) => o.kind !== 'plane');
    if (!target) return { project: p, message: 'Ainda não há personagem/objeto para animar. Diz: “cria uma personagem 3D chamada Robo azul a dançar”.' };
    const project = { ...p, objects: p.objects.map((o) => o.id === target.id ? { ...o, animation: cmd.animation } : o), updatedAt: Date.now() };
    return { project, selectedId: target.id, message: `🎬 **${target.name}** agora tem a animação **${ANIMATION_LABEL[cmd.animation]}**. Abri o Estúdio 3D — toca ▶ na timeline.` };
  }
  return { project: p, message: STUDIO3D_HELP };
}

export const STUDIO3D_HELP = [
  '🎮 **Estúdio Jogo 3D (Blender leve + jogo jogável; sem aba 2D)**',
  '• `/3d` — abre o estúdio (outliner, viewport, propriedades, timeline)',
  '• “cria uma personagem 3D chamada Robo azul a dançar” · “cria uma personagem bola laranja a saltitar” (graficos-3d-limpos-fullscreen-bola-v196)',
  '• Personagem personalizada: “adiciona @foto ao 3D” (galeria), /sprites gato (licenciado), /assets personagem gato, ou importa no painel Assets — entra como jogador/personagem',
  '• Cada parte, breve: Cena=viewport grande (⛶ tela cheia) · Mundo=terreno/ambientes/infinito · Outliner=camadas/objetos · Propriedades=posição/cor/textura/animação · Timeline=frames/keyframes · Jogo=regras/controlos · Assets=texturas/personagens licenciados · Sprites=pintar/importar · Biblioteca=jogos guardados · Exportar=JSON/OBJ/HTML',
  '• “cria um cubo 3D vermelho a girar” / “cria uma esfera 3D a saltitar”',
  '• “adiciona @gato ao 3D” — a foto da galeria vira personagem animada',
  '• “anima o Robo a acenar/correr/atacar/agachar/nadar”',
  '• “aplica textura madeira ao Robo” · “material armadura no cubo” · “cria um cubo 3D de lava a girar”',
  '• `/assets madeira` · “procura textura de pedra e aplica ao chão” · “usa @foto como textura do cubo” (assets-texturas-licenciados-v192)',
  '• No estúdio: arrasta para orbitar, seleciona no Outliner, muda posição/rotação/escala/cor/material, adiciona keyframes e exporta JSON/OBJ/HTML animado',
  '• “cria um jogo 3D com @personagem” · “programa o jogo: salto alto, 5 vidas” · “corrige o jogo” · “pré-visualizar jogo” (página à parte)',
  '• Mundo grande/infinito: “mundo Minecraft 64” · “mundo infinito” · “endless runner tipo Subway” · “cria um mapa de floresta com rio” (mundo-infinito-loop-mapa-ia-viewport-v195)',
  '• Game Studio AI (glb-datasets-gamestudio-ai-v197): /gamestudio · /datasets jogos · Importar GLB no painel · “quero ver a animação a correr” · feedback “está artificial/mais realista” · “gamepad Xbox/PlayStation” · “evolui o jogo com as 3 IAs”',
  '• 🌄 Motor realista WebGL (motor-realista-webgl-godot-v202): “modo realista” / “modo voxel” / “qualidade ultra 3D” / “exporta para Godot” — terreno suave, sol/céu/fog, sem quadrados; qualidade Leve/Realista/Ultra telemóvel',
  '• 🧭 SceneDocument/CommandBus (scene-document-commandbus-glb-preflight-credits-v203): `/snapshot nome` · `/snapshots` · “restaura o último snapshot” · “desfaz o último comando” · `/scene` · `/commandbus` · `/creditos`; GLB passa preflight antes de importar',
  '• SLM opcional: Definições → Chaves API → SLM local/API (URL + chave + modelo teus); sem isso, a triagem local continua sem descarregar modelo',
].join('\n');

// ---- Exportações ----
export function buildObj(p: Studio3DProject): string {
  const lines = [`# ${p.name} — Space Memory Estúdio 3D v184`, '# OBJ simples: primitivas/personagens (sem sprites de galeria)'];
  let offset = 1;
  for (const o of p.objects.filter((x) => x.visible && x.kind !== 'sprite')) {
    const t = transformAtFrame(o, 0, p.fps);
    lines.push(`o ${o.name.replace(/[^\w-]+/g, '_')}`, `usemtl ${o.color.replace('#', 'cor_')}`);
    // GLB: uma só malha (antes vértices duplicados por cada cor).
    const meshes = o.kind === 'glb' && o.glb
      ? (() => { const clean = sanitizeGlbMesh(o.glb); if (!clean) return objectMeshes(o, 0);
          const vertices: V3[] = [];
          for (let i = 0; i + 2 < clean.positions.length; i += 3) vertices.push([clean.positions[i], clean.positions[i + 1], clean.positions[i + 2]]);
          const faces: number[][] = [];
          for (let i = 0; i + 2 < clean.indices.length; i += 3) faces.push([clean.indices[i], clean.indices[i + 1], clean.indices[i + 2]]);
          return [{ vertices, faces }]; })()
      : objectMeshes(o, 0);
    for (const mesh of meshes) {
      for (const v of mesh.vertices) {
        const r = rotate([v[0] * t.sx, v[1] * t.sy, v[2] * t.sz], t.rx, t.ry, t.rz);
        lines.push(`v ${(r[0] + t.x).toFixed(4)} ${(r[1] + t.y).toFixed(4)} ${(r[2] + t.z).toFixed(4)}`);
      }
      for (const face of mesh.faces) lines.push(`f ${face.map((i) => i + offset).join(' ')}`);
      offset += mesh.vertices.length;
    }
  }
  return lines.join('\n');
}

export function buildStudio3DHtml(p: Studio3DProject, imageByGalleryId: Map<string, string>): string {
  const data = JSON.stringify({
    name: p.name, durationFrames: p.durationFrames, fps: p.fps, world: normalizeWorld3D(p.world),
    objects: p.objects.filter((o) => o.visible).map((o) => ({ ...o, img: (o.galleryId ? imageByGalleryId.get(o.galleryId) || '' : '') || o.imageUrl || '' })),
  }).replace(/</g, '\\u003c');
  return `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${p.name.replace(/[<>&"]/g, '')} · 3D</title>
<style>body{margin:0;background:#111827;color:#fff;font-family:system-ui;text-align:center}canvas{display:block;margin:8px auto;max-width:96vw;background:linear-gradient(#1e293b,#0f172a);border-radius:16px;touch-action:none}button{padding:12px 18px;border:0;border-radius:12px;background:#f59e0b;font-weight:800}</style></head>
<body><h2>🧊 ${p.name.replace(/[<>&"]/g, '')}</h2><canvas id="c" width="900" height="620"></canvas>
<button id="play">⏸ Pausar</button><p>Arrasta para orbitar · animação da timeline Space Memory</p>
<script>
const DATA=${data},cv=document.getElementById('c'),x=cv.getContext('2d');let frame=0,playing=true,yaw=-24,pitch=18,drag=null;
const imgs={};DATA.objects.forEach(o=>{if(o.img){const i=new Image();i.src=o.img;imgs[o.id]=i}});
document.getElementById('play').onclick=e=>{playing=!playing;e.target.textContent=playing?'⏸ Pausar':'▶ Reproduzir'};
cv.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,pitch];cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(drag){yaw=drag[2]+(e.clientX-drag[0])*.35;pitch=Math.max(-70,Math.min(70,drag[3]+(e.clientY-drag[1])*.3))}};
cv.onpointerup=()=>drag=null;
const rot=(v,rx,ry,rz)=>{let[a,b,c]=v;const A=rx*Math.PI/180,B=ry*Math.PI/180,C=rz*Math.PI/180;
[b,c]=[b*Math.cos(A)-c*Math.sin(A),b*Math.sin(A)+c*Math.cos(A)];
[a,c]=[a*Math.cos(B)+c*Math.sin(B),-a*Math.sin(B)+c*Math.cos(B)];
[a,b]=[a*Math.cos(C)-b*Math.sin(C),a*Math.sin(C)+b*Math.cos(C)];return[a,b,c]};
const box=(cx,cy,cz,sx,sy,sz)=>{const a=sx/2,b=sy/2,c=sz/2;return{v:[[-a,-b,-c],[a,-b,-c],[a,b,-c],[-a,b,-c],[-a,-b,c],[a,-b,c],[a,b,c],[-a,b,c]].map(v=>[v[0]+cx,v[1]+cy,v[2]+cz]),f:[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]]}};
const sph=(r,cx,cy,cz)=>{const v=[],f=[],S=12;for(let i=0;i<=7;i++){const t=i/7*Math.PI;for(let j=0;j<S;j++){const a=j/S*6.283;v.push([cx+Math.cos(a)*Math.sin(t)*r,cy+Math.cos(t)*r,cz+Math.sin(a)*Math.sin(t)*r])}}
for(let i=0;i<7;i++)for(let j=0;j<S;j++){const a=i*S+j,b=i*S+(j+1)%S;f.push([a,b,b+S,a+S])}return{v,f}};
function meshes(o,ph){const sw=o.animation==='walk'||o.animation==='dance'?Math.sin(ph*2)*.18:0;
 if(o.kind==='character')return[{...sph(.34,0,.78,0),c:'#f2c49b'},{...box(0,.18,0,.62,.78,.38),c:o.color},
 {...box(-.46,.28,0,.18,.68,.18),c:o.color},{...box(.46,.42,0,.18,.68,.18),c:o.color},
 {...box(-.2+sw,-.53,0,.22,.78,.22),c:'#1f2937'},{...box(.2-sw,-.53,0,.22,.78,.22),c:'#1f2937'}];
 if(o.kind==='ball')return[{...sph(.68,0,0,0),c:o.color},{...sph(.1,-.24,.16,.6),c:'#ffffff'},{...sph(.1,.24,.16,.6),c:'#ffffff'},{...box(-.28,-.72,.1,.3,.14,.42),c:'#f8fafc'},{...box(.28,-.72,.1,.3,.14,.42),c:'#f8fafc'}];
 if(o.kind==='glb'&&o.glb){const v=[];for(let i=0;i+2<o.glb.positions.length;i+=3)v.push([o.glb.positions[i],o.glb.positions[i+1],o.glb.positions[i+2]]);const f=[];for(let i=0;i+2<o.glb.indices.length;i+=3)f.push([o.glb.indices[i],o.glb.indices[i+1],o.glb.indices[i+2]]);return[{v,f,c:o.color}]}
 if(o.kind==='sphere')return[sph(.68,0,0,0)];if(o.kind==='plane')return[{v:[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]],f:[[0,1,2,3]]}];
 return[box(0,0,0,1.1,1.1,1.1)]}
function shade(hex,l){const n=parseInt(hex.slice(1),16),f=.45+l*.75;return'rgb('+[16,8,0].map(s=>Math.min(255,((n>>s)&255)*f|0)).join(',')+')'}
function draw(){x.clearRect(0,0,900,620);const polys=[];
 const proj=v=>{const c=rot(v,pitch,yaw,0),d=c[2]+8,s=690/Math.max(2.2,d);return[450+c[0]*s,310-c[1]*s,d]};
 for(const o of DATA.objects){let t={...o};const ph=frame/DATA.fps*6.283*o.animSpeed,amp=o.animAmp;
  if(o.animation==='bounce')t.y+=Math.abs(Math.sin(ph))*.55*amp;if(o.animation==='jump')t.y+=Math.abs(Math.sin(ph/2))*1.1*amp;
  if(o.animation==='spin')t.ry+=frame/DATA.fps*120*o.animSpeed;if(o.animation==='dance'){t.y+=Math.abs(Math.sin(ph*2))*.28*amp;t.ry+=Math.sin(ph)*28*amp}
  if(o.animation==='idle')t.y+=Math.sin(ph)*.05*amp;if(o.animation==='walk')t.y+=Math.abs(Math.sin(ph*2))*.1*amp;
  if(o.kind==='sprite'&&imgs[o.id]){const q=proj([t.x,t.y,t.z]);polys.push({d:q[2],img:imgs[o.id],cx:q[0],cy:q[1],s:690/Math.max(2.2,q[2])*Math.max(t.sx,t.sy)});continue}
  for(const m of meshes(o,ph)){const w=m.v.map(v=>{const r=rot([v[0]*t.sx,v[1]*t.sy,v[2]*t.sz],t.rx,t.ry,t.rz);return[r[0]+t.x,r[1]+t.y,r[2]+t.z]});
   for(const f of m.f){const q=f.map(i=>proj(w[i]));polys.push({d:q.reduce((s,z)=>s+z[2],0)/q.length,q,c:shade(m.c||o.color,.65),mat:o.material,cx:q.reduce((s,z)=>s+z[0],0)/q.length,cy:q.reduce((s,z)=>s+z[1],0)/q.length})}}}
 polys.sort((a,b)=>b.d-a.d).forEach(p=>{if(p.img){if(p.img.complete&&p.img.naturalWidth){const ratio=p.img.naturalWidth/p.img.naturalHeight;let h=p.s,w=p.s;if(w/h>ratio)w=h*ratio;else h=w/ratio;x.drawImage(p.img,p.cx-w/2,p.cy-h,w,h)}return}
  x.beginPath();p.q.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.fillStyle=p.c;x.fill();if(p.mat&&p.mat!=='smooth'){x.save();x.clip();x.strokeStyle='rgba(0,0,0,.35)';for(let i=-4;i<10;i++){x.beginPath();x.moveTo(p.cx+i*14,p.cy-90);x.lineTo(p.cx+i*14+50,p.cy+90);x.stroke()}x.restore()}x.strokeStyle='rgba(0,0,0,.35)';x.stroke()});
 if(playing)frame=(frame+1)%DATA.durationFrames;requestAnimationFrame(draw)}
draw();
</script></body></html>`;
}

export function downloadStudio3D(name: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
