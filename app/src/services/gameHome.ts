// casas-portas-escadas-subterraneo-folego-missoes-projeto-v237
// Vida de casa/mundo: casas que se entra (porta abre, paredes solidas),
// escadas/buracos para baixo da terra com chao fisico descendente, folego
// ao correr/subir (uff, abranda), alerta de inimigo perto, missoes por
// linguagem natural e consistencia de projeto (aviso/backup antes de
// substituir; prompts seguintes editam o MESMO jogo).
import { normText } from './chatGalleryTasks';

export const gameHomeVersion = 'casas-portas-escadas-subterraneo-folego-missoes-projeto-v237';
export const GAME_HOME_KNOWLEDGE = [
  'CASAS/ESCADAS/FOLEGO/MISSOES v237 (casas-portas-escadas-subterraneo-folego-missoes-projeto-v237): casa entravel com porta que abre ao aproximar/Y, paredes solidas, interior com mesa/cama/luz; escadas e buraco descem para baixo da terra com pes a seguir cada degrau/rampa; correr/subir gasta folego (barra, som uff, abranda cansado, recupera parado/a andar).',
  'Inimigo perto avisa uma vez (mensagem + chat do jogo se ligado): "esta ali!" com nome/distancia, cooldown para nao chatear.',
  'Missoes por prompt: "missao: apanha 5 moedas" / "missao fala com o Aldeao" / "missao derrota 2 inimigos" / "missao chega ao GPS" / "missao entra na casa" / "missao desce as escadas" — HUD mostra progresso, completar da recompensa e a proxima missao continua no mesmo projeto.',
  'Consistencia de projeto: prompts seguintes editam o MESMO jogo (nao recomecam do zero); jogo novo/do zero faz backup automatico do anterior nao guardado na Biblioteca e avisa para guardar; apagar so quando a pessoa abandona/apaga de proposito.',
  'Chat: "mete uma casa" / "casa com porta" / "escadas para baixo da terra" / "buraco no mapa" / "liga o folego" / "sem folego" / "avisa quando o inimigo estiver perto".',
].join('\n');

export interface StructureObject {
  id: string; name: string; kind: string; x: number; y: number; z: number;
  ry?: number; sx?: number; sy?: number; sz?: number; visible?: boolean; doorOpen?: boolean;
}
const fin = (v: unknown, fb: number) => (Number.isFinite(Number(v)) ? Number(v) : fb);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const houseSize = (o: StructureObject) => ({ w: Math.max(2.6, Math.abs(fin(o.sx, 5))), d: Math.max(2.6, Math.abs(fin(o.sz, 4.5))), h: 3.1 * clamp(Math.abs(fin(o.sy, 1)) || 1, 0.7, 1.8) });
export const structureDepth = (o: StructureObject) => clamp(Math.abs(fin(o.sy, 1.6)) * 1.8, 1.2, 7);

/** Coordenadas locais (roda -ry): frente da casa/escadas = +Z local. */
export function localCoords(o: StructureObject, x: number, z: number): { lx: number; lz: number } {
  const a = -(fin(o.ry, 0) * Math.PI) / 180; const dx = x - o.x, dz = z - (o.z || 0);
  return { lx: dx * Math.cos(a) - dz * Math.sin(a), lz: dx * Math.sin(a) + dz * Math.cos(a) };
}
export function doorWorldPos(o: StructureObject): { x: number; z: number } {
  const { d } = houseSize(o); const a = (fin(o.ry, 0) * Math.PI) / 180;
  return { x: o.x + Math.sin(a) * (d / 2), z: (o.z || 0) + Math.cos(a) * (d / 2) };
}
export const nearDoor = (o: StructureObject, x: number, z: number, radius = 2.1) => {
  const p = doorWorldPos(o); return Math.hypot(x - p.x, z - p.z) <= radius;
};
export function insideHouse(o: StructureObject, x: number, z: number): boolean {
  const { w, d } = houseSize(o); const { lx, lz } = localCoords(o, x, z);
  return Math.abs(lx) < w / 2 - 0.15 && Math.abs(lz) < d / 2 - 0.15;
}

export interface WallCollider { id: string; name: string; minX: number; maxX: number; minZ: number; maxZ: number; bottom: number; top: number }
/** Paredes reais da casa: frente com vao da porta (porta fechada bloqueia,
 * aberta deixa entrar), costas e lados solidos. Interior livre. */
export function houseColliders(o: StructureObject, groundY: number): WallCollider[] {
  const { w, d, h } = houseSize(o); const t = 0.26, doorW = 1.15;
  const a = (fin(o.ry, 0) * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  const seg = (id: string, cx: number, cz: number, lenX: number, lenZ: number): WallCollider => {
    const wx = o.x + cx * cos + cz * sin, wz = (o.z || 0) - cx * sin + cz * cos;
    const hx = (Math.abs(lenX * cos) + Math.abs(lenZ * sin)) / 2, hz = (Math.abs(lenX * sin) + Math.abs(lenZ * cos)) / 2;
    return { id: `${o.id}_${id}`, name: `${o.name} · parede`, minX: wx - hx, maxX: wx + hx, minZ: wz - hz, maxZ: wz + hz, bottom: groundY - 0.25, top: groundY + h };
  };
  const sideLen = Math.max(0.2, (w - doorW) / 2);
  const out = [
    seg('frente-esq', -(doorW / 2 + sideLen / 2), d / 2, sideLen, t),
    seg('frente-dir', doorW / 2 + sideLen / 2, d / 2, sideLen, t),
    seg('costas', 0, -d / 2, w, t),
    seg('esq', -w / 2, 0, t, d),
    seg('dir', w / 2, 0, t, d),
  ];
  if (!o.doorOpen) out.push(seg('porta', 0, d / 2, doorW, t * 0.8));
  return out;
}

/** Chao fisico das estruturas: escadas descem degrau a degrau ao longo de
 * +Z local; buraco afunda do bordo para o centro (rampa). Fora = 0. */
export function structureGroundOffset(objects: StructureObject[], x: number, z: number): number {
  let best = 0;
  for (const o of objects) {
    if (o.visible === false) continue;
    if (o.kind !== 'stairs' && o.kind !== 'hole') continue;
    const w = Math.max(1.4, Math.abs(fin(o.sx, o.kind === 'stairs' ? 2.4 : 3.2)));
    const d = Math.max(1.8, Math.abs(fin(o.sz, o.kind === 'stairs' ? 4.4 : 3.2)));
    const { lx, lz } = localCoords(o, x, z);
    // v237 sala subterranea no fundo das escadas: chao continua fundo
    // 2.4 para la do ultimo degrau (nao salta para a superficie).
    if (o.kind === 'stairs' && Math.abs(lx) <= w / 2 + 0.6 && lz > d / 2 && lz <= d / 2 + 2.4) {
      best = Math.min(best, -structureDepth(o)); continue;
    }
    if (Math.abs(lx) > w / 2 || Math.abs(lz) > d / 2) continue;
    const depth = structureDepth(o);
    let factor: number;
    if (o.kind === 'stairs') {
      const steps = 8; const p = clamp(lz / d + 0.5, 0, 1);
      factor = Math.min(1, Math.floor(p * steps + 0.0001) / steps + (p >= 1 ? 0 : 0)); // degraus discretos
      if (p > 0.97) factor = 1;
    } else {
      const edge = Math.min(w / 2 - Math.abs(lx), d / 2 - Math.abs(lz));
      factor = clamp(edge / 1.25, 0, 1);
    }
    best = Math.min(best, -depth * factor);
  }
  return best;
}
export const undergroundAt = (objects: StructureObject[], x: number, z: number) => structureGroundOffset(objects, x, z) < -0.85;

/* ---- Folego ---- */
export interface StaminaState { stamina: number; exhausted: boolean; speedMul: number; breath: boolean; tired: boolean }
export function staminaStep(current: number, opts: { running: boolean; moving: boolean; uphill?: number; dt: number; enabled?: boolean }): StaminaState {
  if (opts.enabled === false) return { stamina: 100, exhausted: false, speedMul: 1, breath: false, tired: false };
  const dt = clamp(opts.dt, 0, 0.1); const up = clamp(opts.uphill || 0, 0, 2);
  let s = clamp(current, 0, 100);
  if (opts.running && opts.moving) s -= dt * (13 + up * 17);
  else if (opts.moving && up > 0.55) s -= dt * up * 6;
  else s += dt * (opts.moving ? 7 : 16);
  s = clamp(s, 0, 100);
  const exhausted = s <= 1;
  return {
    stamina: s, exhausted,
    speedMul: exhausted ? 0.58 : s < 25 ? 0.82 : 1,
    breath: s < 38 && (opts.running || up > 0.4),
    tired: s < 25,
  };
}

/* ---- Inimigo perto ---- */
export function enemyNearAlert(dist: number, now: number, lastAt: number, radius = 6.5, cooldownMs = 12000): boolean {
  return Number.isFinite(dist) && dist <= radius && now - lastAt >= cooldownMs;
}
export const enemyNearMessage = (name: string, dist: number) =>
  `⚠️ Está ali! ${name} perto de ti (${Math.max(1, Math.round(dist))}m)`;

/* ---- Missoes por prompt ---- */
export type MissionKind = 'coins' | 'talk' | 'defeat' | 'reach' | 'house' | 'underground' | 'score';
export interface GameMission {
  id: string; title: string; kind: MissionKind; target: number; targetName?: string;
  reward: number; enabled: boolean;
}
export function sanitizeMissions(raw: unknown): GameMission[] {
  if (!Array.isArray(raw)) return [];
  const kinds = new Set(['coins', 'talk', 'defeat', 'reach', 'house', 'underground', 'score']);
  return raw.slice(0, 24).map((m, i) => {
    const r = (m || {}) as Partial<GameMission>;
    return {
      id: String(r.id || `missao_${i}`).slice(0, 60),
      title: String(r.title || `Missão ${i + 1}`).slice(0, 110),
      kind: (kinds.has(String(r.kind)) ? r.kind : 'coins') as MissionKind,
      target: Math.round(clamp(fin(r.target, 1), 1, 10000)),
      targetName: r.targetName ? String(r.targetName).slice(0, 60) : undefined,
      reward: Math.round(clamp(fin(r.reward, 25), 0, 10000)),
      enabled: r.enabled !== false,
    };
  }).filter((m) => m.title.trim());
}
let missionSeq = 0;
export function parseMissionChat(raw: string): GameMission | null {
  const text = String(raw || '').trim(); const t = normText(text);
  if (!text || /\?\s*$/.test(text)) return null;
  const explicit = /\b(missao|missao|quest|objetivo novo|nova missao|cria missao|programa missao)\b/.test(t);
  if (!explicit) return null;
  const n = Number((t.match(/(\d+)/) || [])[1]) || 0;
  const reward = Number((t.match(/recompensa\s*(?:de\s*)?(\d+)/) || [])[1]) || 25;
  let kind: MissionKind = 'coins'; let target = n || 5; let targetName: string | undefined;
  if (/fala|conversa|npc|aldeao|personagem/.test(t)) { kind = 'talk'; target = 1; targetName = (text.match(/(?:com|ao|a)\s+(?:o\s+|a\s+)?([A-ZÀ-Ý][\wÀ-ÿ-]{1,30})/) || [])[1]; }
  else if (/derrota|mata|vence|inimigo|guarda/.test(t)) { kind = 'defeat'; target = n || 1; }
  else if (/casa|entra|porta/.test(t)) { kind = 'house'; target = 1; }
  else if (/escada|buraco|subterraneo|baixo da terra|desce|descer/.test(t)) { kind = 'underground'; target = 1; }
  else if (/gps|chega|meta|objetivo|local|sitio/.test(t) && !/moeda/.test(t)) { kind = 'reach'; target = 1; }
  else if (/ponto/.test(t)) { kind = 'score'; target = n || 50; }
  const title = text.replace(/^(cria|programa|mete|poe|adiciona)?\s*(uma\s+)?(nova\s+)?miss[aã]o\s*[:\-]?\s*/i, '').trim().slice(0, 110)
    || (kind === 'coins' ? `Apanha ${target} moedas` : 'Completa a missão');
  return { id: `missao_${Date.now()}_${missionSeq++}`, title, kind, target, targetName, reward, enabled: true };
}
export interface MissionProgress { mission: GameMission; current: number; done: boolean; label: string }
export function missionProgress(m: GameMission, s: { coins: number; talked: number; defeated: number; score: number; reached: boolean; inHouse: boolean; underground: boolean }): MissionProgress {
  const current = m.kind === 'coins' ? s.coins : m.kind === 'talk' ? s.talked : m.kind === 'defeat' ? s.defeated
    : m.kind === 'score' ? s.score : m.kind === 'reach' ? (s.reached ? 1 : 0) : m.kind === 'house' ? (s.inHouse ? 1 : 0) : (s.underground ? 1 : 0);
  const done = current >= m.target;
  return { mission: m, current: Math.min(current, m.target), done, label: `🎯 ${m.title} · ${Math.min(current, m.target)}/${m.target}${done ? ' ✓' : ''}` };
}

/* ---- Chat casa/escadas/folego/alerta ---- */
export interface HomeChatCommand {
  kind: 'house' | 'stairs' | 'hole' | 'stamina' | 'enemy-alert' | 'mission';
  enabled?: boolean; mission?: GameMission;
}
export function parseHomeChat(raw: string): HomeChatCommand | null {
  const text = String(raw || '').trim(); const t = normText(text);
  if (!text || (/\?\s*$/.test(text) && !/^(cria|faz|mete|poe|adiciona|liga|desliga|missao)/.test(t))) return null;
  const mission = parseMissionChat(text); if (mission) return { kind: 'mission', mission };
  const verb = /\b(cria|faz|mete|poe|coloca|adiciona|constroi|quero|preciso|liga|desliga|sem|com)\b/.test(t) || /^(casa|escadas|buraco)\b/.test(t) || /para baixo da terra|subterraneo/.test(t);
  if (!verb) return null;
  if (/\b(folego|stamina|cansaco|cansar|suspiro|uff)\b/.test(t))
    return { kind: 'stamina', enabled: !/desliga|sem|tira|remove/.test(t) };
  if (/inimigo.*(perto|proximo)|avisa.*inimigo|alerta.*inimigo|esta ali/.test(t))
    return { kind: 'enemy-alert', enabled: !/desliga|sem|tira|remove/.test(t) };
  if (/\b(escada|escadas)\b/.test(t)) return { kind: 'stairs' };
  if (/\b(buraco|subterraneo|baixo da terra|caverna)\b/.test(t)) return { kind: 'hole' };
  if (/\b(casa|casas|porta|entrar em casa|interior)\b/.test(t)) return { kind: 'house' };
  return null;
}

/* ---- Consistencia de projeto ---- */
export function projectFingerprint(p: { name?: string; objects?: Array<any>; game?: unknown; world?: unknown }): string {
  const objs = (p.objects || []).map((o) => [o.id, o.kind, o.name, o.role,
    Math.round(fin(o.x, 0) * 10), Math.round(fin(o.z, 0) * 10)].join(':')).join('|');
  const s = `${objs}#${JSON.stringify(p.game || {})}#${JSON.stringify(p.world || {})}`; // nome fora: guardar com outro nome continua guardado
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return `fp_${(h >>> 0).toString(36)}_${s.length}`;
}
export const isExplicitNewGame = (raw: string) =>
  /\b(do zero|novo jogo|outro jogo|recomeca|recomecar|apaga (o )?(jogo|projeto) anterior|abandona)\b/.test(normText(raw));
export const SAVE_WARNING = '⚠️ Guarda o jogo na Biblioteca antes de começar outro — sem guardar podes perder este projeto. Fiz backup automático do anterior para não perderes nada.';
