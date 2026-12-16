// v300 acessórios por género + orientação + HUD/troca de armas + edição
// por chat via híbrido (pedido do Joao 2026-12-16). Cada género só tem os
// acessórios que lhe pertencem: Subway/endless tem moedas, íman, foguete/
// jetpack, super salto, prancha e multiplicador; shooter tem armas
// trocáveis com HUD de arma (granada só se pedida); futebol não tem nada
// disto. O personagem tem de estar virado para a direção do jogo (de
// costas para a câmara no endless/3ª pessoa, nunca de lado/bugado) e os
// NPCs/inimigos virados para o alvo/rota — o híbrido verifica a rotação
// (dados) e corrige num clique/chat. Editar arma/efeito/HUD pelo chat
// aplica direto no jogo aberto (snapshot antes, voltar atrás possível),
// sem código para copiar.
import { WEAPONS } from './gameSwap';

export const genreAccessoriesVersion = 'acessorios-genero-orientacao-hud-armas-chat-v310';
export const GENRE_ACCESSORIES_KNOWLEDGE = 'ACESSORIOS GENERO ORIENTACAO HUD ARMAS CHAT v310 (acessorios-genero-orientacao-hud-armas-chat-v310): acessorios autenticos so do genero — Subway/endless moedas + power-ups iman/foguete-jetpack/super salto/prancha-hoverboard/multiplicador apanhaveis nas faixas com efeito real e HUD do power-up ativo, desligados nos outros generos; shooter armas trocaveis (botao/tecla Tab-V/roda/LB) com HUD de arma (arma atual + municoes + proxima), granada so se genero/pedido; futebol/pesca sem power-ups nem armas. Personagem virado para a direcao do jogo (ry=180 de costas para a camara no endless/3a pessoa, nunca de lado), NPC/inimigo virado para alvo/rota; hibrido verifica rotacao e corrige num clique. Chat edita arma/efeito/HUD da arma («troca a arma para espingarda», «poe efeito neon na arma», «muda o HUD da arma») direto no jogo aberto com snapshot/voltar atras, sem codigo para copiar.';

export type EndlessPowerupId = 'magnet' | 'jetpack' | 'sneakers' | 'hoverboard' | 'multiplier';
export interface EndlessPowerupDef {
  id: EndlessPowerupId; name: string; icon: string; color: string; seconds: number; effect: string;
}
export const ENDLESS_POWERUPS: EndlessPowerupDef[] = [
  { id: 'magnet', name: 'Íman de moedas', icon: '🧲', color: '#ef4444', seconds: 12, effect: 'atrai moedas das faixas vizinhas' },
  { id: 'jetpack', name: 'Foguete / jetpack', icon: '🚀', color: '#f97316', seconds: 6, effect: 'voa por cima dos obstáculos e comboios' },
  { id: 'sneakers', name: 'Super salto', icon: '👟', color: '#22c55e', seconds: 12, effect: 'salto muito mais alto' },
  { id: 'hoverboard', name: 'Prancha / hoverboard', icon: '🛹', color: '#38bdf8', seconds: 15, effect: 'protege de uma batida e desliza mais rápido' },
  { id: 'multiplier', name: 'Multiplicador ×2', icon: '✖️', color: '#a855f7', seconds: 15, effect: 'moedas e pontos a dobrar' },
];
/** Power-up determinístico por linha do endless (recicla, nunca acaba). */
export const endlessPowerupForRow = (row: number): EndlessPowerupDef =>
  ENDLESS_POWERUPS[Math.abs(Math.floor(row / 6)) % ENDLESS_POWERUPS.length];

/** Acessórios que pertencem a cada género (e só esses). */
export function accessoriesForGenre(genre: string, sceneKind = '', variant = ''): string[] {
  const g = genre.toLowerCase(); const sk = sceneKind.toLowerCase();
  if (sk.startsWith('endless-metro')) return ['moedas', ...ENDLESS_POWERUPS.map((p) => p.name.toLowerCase()), ...(sk === 'endless-metro-shooter' ? ['pistola/munições (híbrido pedido)'] : [])];
  if (g === 'fps' || g === 'survival' || variant === 'sandbox-football-shooter') return ['armas trocáveis', 'HUD de arma (atual + munições)', 'caixa de munições', 'kit de vida', 'granada só se pedida'];
  if (g === 'sports') return ['bola', 'balizas com redes', 'placar'];
  if (g === 'fishing') return ['cana', 'bóia', 'balde de peixes'];
  if (g === 'sandbox') return ['blocos', 'mesa de crafting', 'inventário de blocos'];
  if (g === 'city') return ['carro do jogador', 'semáforos', 'lojas nomeadas'];
  if (g === 'platform') return ['moedas/estrelas', 'checkpoint', 'bandeira/meta'];
  if (g === 'fighting') return ['ringue', 'barra de vida', 'rondas'];
  if (g === 'horror') return ['lanterna com bateria', 'chaves', 'pilhas', 'saída trancada']; // v316
  if (g === 'tower') return ['torre rápida', 'torre forte', 'torre de gelo', 'moedas', 'vidas da base']; // v316
  return [];
}
export const genreHasEndlessPowerups = (sceneKind: string) => sceneKind.toLowerCase().startsWith('endless-metro');

// ---------- orientação ----------
export interface OrientationIssue { id: string; name: string; ry: number; expected: number; label: string }
const angDiff = (a: number, b: number) => { const d = Math.abs(((a - b) % 360 + 360) % 360); return d > 180 ? 360 - d : d; };
/** Convenção do preview: faceRy=atan2(vx,vz); correr para -z (longe da
 * câmara atrás) = 180°. Jogador de lado (90/270) ou de frente para a
 * câmara (0) no endless/3ª pessoa é bug — o Joao reparou nisso. */
export const PLAYER_FACING_RY = 180;
export function orientationIssues(
  objects: Array<{ id: string; name: string; role?: string; kind?: string; behavior?: string; x: number; z?: number; ry?: number; visible?: boolean }>,
  genre: string, sceneKind = '',
): OrientationIssue[] {
  const out: OrientationIssue[] = [];
  const player = objects.find((o) => o.role === 'player');
  const g = genre.toLowerCase(); const sk = sceneKind.toLowerCase();
  if (player && player.visible !== false && angDiff(player.ry || 0, PLAYER_FACING_RY) > 45) {
    out.push({ id: player.id, name: player.name, ry: player.ry || 0, expected: PLAYER_FACING_RY,
      label: `jogador virado a ${Math.round(player.ry || 0)}° (de lado/de frente para a câmara); no jogo corre para a frente, de costas para a câmara (180°)` });
  }
  // NPC/inimigo virado para o alvo (jogador), exceto formações com rota
  // própria: futebol (formação), peões da cidade (passeio), pesca (margem).
  if (player && g !== 'sports' && g !== 'city' && g !== 'fishing') {
    for (const o of objects) {
      if (o.kind !== 'character' || o.visible === false) continue;
      if (o.role !== 'enemy' && !(o.role === 'npc' && (o.behavior === 'chase' || o.behavior === 'guard'))) continue; // figurante com rota própria não encara o jogador
      if (sk.startsWith('sandbox-football') && !/shooter|monstro/i.test(o.name)) continue; // formação de futebol
      const expected = Math.atan2(player.x - o.x, (player.z || 0) - (o.z || 0)) * 180 / Math.PI;
      if (angDiff(o.ry || 0, expected) > 60) {
        out.push({ id: o.id, name: o.name, ry: o.ry || 0, expected: Math.round(expected),
          label: `«${o.name}» de costas/de lado para o jogador (${Math.round(o.ry || 0)}°, devia encarar ≈${Math.round(expected)}°)` });
      }
    }
  }
  return out;
}

// ---------- edição de arma/efeito/HUD pelo chat (híbrido) ----------
export interface WeaponChatEdit { weaponId?: string; weaponIndex?: number; effect?: string; hudNote?: string; grenade?: boolean }
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const WEAPON_WORDS: Array<[RegExp, string]> = [
  [/shotgun|caçadeira/, 'shotgun'], [/rifle|metralhadora/, 'rifle'], [/espingarda/, 'espingarda'], [/pistola/, 'pistola'], [/arco/, 'arco'],
  [/faca/, 'faca'], [/espada/, 'espada'], [/varinha|magia/, 'magia'], [/punho|murro/, 'punho'],
];
const EFFECT_WORDS: Array<[RegExp, string]> = [
  [/neon/, 'neon'], [/fogo|chamas|flamejante/, 'fogo'], [/gelo|congel/, 'gelo'],
  [/eletric|raio|choque/, 'elétrico'], [/dourad|ouro/, 'dourado'], [/roxo|violeta/, 'roxo'],
  [/sem efeito|tira o efeito|remove o efeito/, 'nenhum'],
];
/** «não gostei da arma, põe o efeito X / troca a arma / muda o HUD da
 * arma» — só dispara com intenção clara de editar (não em perguntas). */
export function parseWeaponChatEdit(raw: string): WeaponChatEdit | null {
  const t = norm(raw);
  if (/\?\s*$/.test(raw.trim()) && !/^(troca|muda|poe|coloca|quero|nao gostei)/.test(t)) return null;
  const aboutWeapon = /\barma\b|pistola|espingarda|rifle|shotgun|granada/.test(t);
  const editVerb = /troca|muda|poe|coloca|quero|nao gostei|prefiro|usa|equipa/.test(t);
  if (!aboutWeapon || !editVerb) return null;
  const out: WeaponChatEdit = {};
  for (const [re, id] of WEAPON_WORDS) if (re.test(t)) { out.weaponId = id; out.weaponIndex = WEAPONS.findIndex((w) => w.id === id); break; }
  if (/granada/.test(t)) out.grenade = true;
  for (const [re, fx] of EFFECT_WORDS) if (re.test(t)) { out.effect = fx; break; }
  if (/hud/.test(t)) out.hudNote = /grande|maior/.test(t) ? 'grande' : /pequeno|menor|discreto/.test(t) ? 'discreto' : 'visível';
  if (!out.weaponId && !out.effect && !out.hudNote && !out.grenade) {
    // «troca a arma» sem dizer qual = próxima arma da roda.
    if (/troca|muda/.test(t)) out.hudNote = 'próxima arma';
    else return null;
  }
  return out;
}

export function validateGenreAccessories(): boolean {
  const endless = accessoriesForGenre('endless', 'endless-metro');
  const foot = accessoriesForGenre('sports', 'sports');
  const fps = accessoriesForGenre('fps', 'fps');
  const sideways = orientationIssues([
    { id: 'p', name: 'Jogador', role: 'player', kind: 'character', x: 0, z: 0, ry: 90 },
    { id: 'e', name: 'Inimigo', role: 'enemy', kind: 'character', x: 0, z: -11, ry: 180 },
  ], 'fps', 'fps');
  const correct = orientationIssues([
    { id: 'p', name: 'Jogador', role: 'player', kind: 'character', x: 0, z: 0, ry: 180 },
    { id: 'e', name: 'Inimigo', role: 'enemy', kind: 'character', x: 0, z: -11, ry: 0 },
  ], 'fps', 'fps');
  const edit1 = parseWeaponChatEdit('não gostei da arma, troca para espingarda com efeito neon');
  const edit2 = parseWeaponChatEdit('muda o HUD da arma para maior');
  const edit3 = parseWeaponChatEdit('que arma é esta?');
  const edit4 = parseWeaponChatEdit('cria um jogo de futebol sem armas');
  return endless.some((a) => /íman/.test(a)) && endless.some((a) => /jetpack/.test(a))
    && endless.some((a) => /hoverboard/.test(a)) && endless.some((a) => /multiplicador/.test(a))
    && !foot.some((a) => /arma|íman|jetpack/.test(a))
    && fps.some((a) => /HUD de arma/.test(a)) && fps.some((a) => /granada só se pedida/.test(a))
    && endlessPowerupForRow(0).id !== endlessPowerupForRow(6).id
    && sideways.length === 2 && correct.length === 0
    && edit1?.weaponId === 'espingarda' && edit1?.effect === 'neon'
    && edit2?.hudNote === 'grande' && edit3 === null && edit4 === null;
}
