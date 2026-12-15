// v279 GLB animado como jogador (pedido do Joao 2026-12-15): GLB com
// esqueleto + clips de andar/correr pode ser o jogador (mais realista que
// o boneco JS); GLB estatico continua NPC/prop — nunca finge que anda.
// Fontes gratuitas/licenciadas verificadas no catalogo da app (gameSources).
export const glbPlayerVersion = 'glb-jogador-default-comprimido-v280 glb-animado-jogador-fontes-treino-v279';

export type GlbClipKind = 'idle' | 'walk' | 'run' | 'jump' | 'attack' | 'other';

export function classifyGlbClip(name: string): GlbClipKind {
  const n = String(name || '').toLowerCase();
  if (/jump|salto|leap/.test(n)) return 'jump';
  if (/run|corr|sprint|jog/.test(n)) return 'run';
  if (/walk|andar|stroll/.test(n)) return 'walk';
  if (/attack|punch|kick|slash|shoot|tiro|soco/.test(n)) return 'attack';
  if (/idle|parado|stand|breath/.test(n)) return 'idle';
  return 'other';
}

/** So pode ser jogador quem realmente anda: clip walk ou run presente. */
export function glbCanBePlayer(animations: string[] | undefined | null): boolean {
  if (!Array.isArray(animations) || !animations.length) return false;
  return animations.some((a) => { const k = classifyGlbClip(a); return k === 'walk' || k === 'run'; });
}

export interface GlbPlayerSource {
  title: string; url: string; license: string; source: string; clips: string;
}
/** Fontes diretas sem chave ja usadas na app; licenca guardada por modelo. */
export const GLB_PLAYER_SOURCES: GlbPlayerSource[] = [
  { title: 'KayKit Knight', url: 'https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/672074b73ba276876a19e8816ecdc5241817ab47/addons/kaykit_character_pack_adventures/Characters/gltf/Knight.glb', license: 'CC0', source: 'KayKit', clips: 'idle/walk/run/attack' },
  { title: 'KayKit Barbarian', url: 'https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/672074b73ba276876a19e8816ecdc5241817ab47/addons/kaykit_character_pack_adventures/Characters/gltf/Barbarian.glb', license: 'CC0', source: 'KayKit', clips: 'idle/walk/run/attack' },
  { title: 'KayKit Mage', url: 'https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/672074b73ba276876a19e8816ecdc5241817ab47/addons/kaykit_character_pack_adventures/Characters/gltf/Mage.glb', license: 'CC0', source: 'KayKit', clips: 'idle/walk/run/spellcast' },
  { title: 'KayKit Rogue', url: 'https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/672074b73ba276876a19e8816ecdc5241817ab47/addons/kaykit_character_pack_adventures/Characters/gltf/Rogue.glb', license: 'CC0', source: 'KayKit', clips: 'idle/walk/run/attack' },
  { title: 'three.js X Bot', url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Xbot.glb', license: 'creditos do modelo (three.js examples)', source: 'three.js', clips: 'idle/walk/run' },
  { title: 'three.js Soldier', url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb', license: 'creditos do modelo (three.js examples)', source: 'three.js', clips: 'idle/walk/run' },
];

/** v280: jogador GLB por omissao (pedido do Joao: nada de boneco JS).
 * KayKit Knight CC0 leve (~1 MB, texturas pequenas) servido direto da
 * fonte; o loader ja tem Draco/Meshopt/KTX2 para GLB comprimidos, por
 * isso Android/PC carregam o mesmo modelo sem pesar no bundle/Pages.
 * Se a rede falhar, fica a malha de reserva e diz-se — nao se finge. */
export const DEFAULT_GLB_PLAYER: GlbPlayerSource & { animations: string[] } = {
  title: 'KayKit Knight', license: 'CC0', source: 'KayKit',
  url: 'https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/672074b73ba276876a19e8816ecdc5241817ab47/addons/kaykit_character_pack_adventures/Characters/gltf/Knight.glb',
  clips: 'idle/walk/run/attack',
  animations: ['Idle', 'Walking', 'Running', 'Attack'],
};
export function validateGlbPlayer(): boolean {
  return glbCanBePlayer(['Idle', 'Walking', 'Running'])
    && glbCanBePlayer(['run'])
    && !glbCanBePlayer(['Idle', 'Dance'])
    && !glbCanBePlayer([])
    && !glbCanBePlayer(undefined)
    && GLB_PLAYER_SOURCES.length >= 6
    && GLB_PLAYER_SOURCES.every((s) => /^https:\/\//.test(s.url) && !!s.license)
    && glbCanBePlayer(DEFAULT_GLB_PLAYER.animations) && DEFAULT_GLB_PLAYER.license === 'CC0';
}
