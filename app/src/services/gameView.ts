// imagem-personagem-nome-vida-primeira-terceira-cover-preview-feedback-v235
// Vista 1a/3a pessoa, encostar a parede (cover), nome+vida por cima,
// imagem -> personagem (cores/nome -> aparencia editavel no estudio/chat),
// feedback do jogo -> ajustes+licao, e pesquisa de repositorios uteis.
import { normText } from './chatGalleryTasks';
import { defaultAppearance, sanitizeAppearance, type CharacterAppearance, type CharacterForm } from './gameSkins';

export const gameViewVersion = 'imagem-personagem-nome-vida-primeira-terceira-cover-preview-feedback-v235';
export type Perspective = 'first' | 'third';
export const sanitizePerspective = (v: unknown): Perspective => v === 'first' ? 'first' : 'third';
export const perspectiveLabel = (p: Perspective) => p === 'first' ? '👁️ Primeira pessoa' : '🎥 Terceira pessoa';
/** Generos onde 1a pessoa faz sentido por omissao (tiro/furtivo/sobrevivencia). */
export const defaultPerspectiveFor = (profileId: string): Perspective =>
  ['fps', 'stealth', 'survival'].includes(profileId) ? 'first' : 'third';

export type ViewCommand =
  | { kind: 'perspective'; perspective: Perspective }
  | { kind: 'nameplates'; enabled: boolean }
  | { kind: 'cover'; enabled: boolean }
  | { kind: 'feedback'; text: string; adjustments: FeedbackAdjustment[] }
  | { kind: 'image-character'; name: string; appearance: CharacterAppearance };

export interface FeedbackAdjustment { what: string; detail: string }

/** Feedback livre -> ajustes concretos (mapa/inimigos/dificuldade/velocidade...). */
export function feedbackAdjustments(raw: string): FeedbackAdjustment[] {
  const t = normText(raw || ''); const out: FeedbackAdjustment[] = [];
  const add = (what: string, detail: string) => { if (!out.some((a) => a.what === what)) out.push({ what, detail }); };
  if (/mapa (muito )?(pequeno|curto)|maior|mais (grande|espaco|zonas)/.test(t)) add('mapa-maior', 'aumentar o mundo e espalhar spawns/objetivos');
  if (/mapa (muito )?(grande|vazio)|menor|mais pequeno/.test(t)) add('mapa-menor', 'reduzir o mundo e aproximar objetivos');
  if (/inimigos? demais|muitos inimigos|dificil demais|muito dificil/.test(t)) add('menos-inimigos', 'reduzir inimigos/dano e dar mais vida');
  if (/facil demais|muito facil|sem desafio|mais inimigos/.test(t)) add('mais-desafio', 'mais inimigos, mais rapidos e objetivo maior');
  if (/lento|devagar|arrasta/.test(t)) add('mais-rapido', 'aumentar velocidade do jogador e animacoes');
  if (/rapido demais|muito rapido/.test(t)) add('mais-lento', 'reduzir velocidade e suavizar camara');
  if (/escuro|nao se ve|muito preto/.test(t)) add('mais-luz', 'mais luz/ceu claro e contraste');
  if (/agua|lago|rio|mar/.test(t) && /nao gost|mal|bug|problema|estranh/.test(t)) add('agua', 'rever nivel/ripples/aviso so dentro da agua');
  if (/camara|camera|vista/.test(t) && /mal|bug|problema|estranh|nao gost/.test(t)) add('camara', 'camara segue sem ir debaixo do terreno; testar 1a/3a pessoa');
  if (/personagem|boneco|heroi/.test(t) && /mal|feio|bug|igual|estranh|nao gost/.test(t)) add('personagem', 'variar cara/roupa/cabelo e pes exatamente no chao');
  if (/som|musica|barulho/.test(t) && /mal|alto|chato|nao gost|problema/.test(t)) add('audio', 'baixar efeitos e trocar musica do ambiente');
  if (/bug|erro|falha|nao funciona|preso|travou|congelou/.test(t)) add('bug', 'reproduzir no preview, corrigir e testar movimento antes de entregar');
  if (!out.length && /nao gost|nao esta bom|melhora|melhorar/.test(t)) add('geral', 'guardar feedback como licao e perguntar o que mudar primeiro');
  return out;
}

const isQuestion = (raw: string) => /^(como|o que|qual|quais|porque|por que|quando|onde)\b/.test(normText(raw || '')) || /\?$/.test(String(raw || '').trim());

/** Chat: vista/nome-vida/cover/feedback. Perguntas nao executam. */
export function parseViewChat(raw: string): ViewCommand | null {
  const t = normText(raw || '');
  if (!t || isQuestion(raw)) return null;
  if (/primeira pessoa|1a pessoa|vista fps|olhos do personagem/.test(t) && /(mete|coloca|liga|quero|usa|muda|troca|poe)/.test(t)) return { kind: 'perspective', perspective: 'first' };
  if (/terceira pessoa|3a pessoa|ver o personagem todo/.test(t) && /(mete|coloca|liga|quero|usa|muda|troca|poe|volta)/.test(t)) return { kind: 'perspective', perspective: 'third' };
  if (/(nome|nomes|placas?).*(vida|por cima|em cima|jogadores|inimigos)|vida por cima|nameplate|barra de vida (dos|em cada|por cima)/.test(t)) {
    return { kind: 'nameplates', enabled: !/(tira|remove|sem|desliga|esconde)/.test(t) };
  }
  if (/(encostar|cover|esconder atras|esconde-esconde)/.test(t) && /(botao|mete|coloca|liga|quero|adiciona|tira|sem|desliga)/.test(t)) {
    return { kind: 'cover', enabled: !/(tira|sem|desliga|remove)/.test(t) };
  }
  if (/^(feedback|opiniao)[:\s]|nao gostei|gostei do jogo|o jogo (esta|deu|tem)|este jogo (esta|deu|tem)/.test(t)) {
    return { kind: 'feedback', text: String(raw).slice(0, 300), adjustments: feedbackAdjustments(raw) };
  }
  return null;
}

/** Nome+vida por cima de cada jogador/NPC/inimigo. */
export interface Nameplate { name: string; healthPct: number; color: string; label: string }
export function nameplate(name: string, health: number, maxHealth: number, role?: string): Nameplate {
  const pct = Math.max(0, Math.min(100, Math.round((health / Math.max(1, maxHealth)) * 100)));
  const color = role === 'enemy' ? (pct > 55 ? '#22c55e' : pct > 25 ? '#f59e0b' : '#ef4444') : role === 'player' ? '#22c55e' : '#38bdf8'; // v312 barra muda de cor ao baixar
  return { name: String(name || 'Jogador').slice(0, 28), healthPct: pct, color, label: `${name} · ${pct}%` };
}

/** Cover: parede/objeto mais perto -> ponto encostado, virado para fora. */
export interface CoverBox { minX: number; maxX: number; minZ: number; maxZ: number; label?: string }
export interface CoverSpot { x: number; z: number; faceRy: number; label: string; dist: number }
export function findCoverSpot(px: number, pz: number, boxes: CoverBox[], maxDist = 2.2): CoverSpot | null {
  let best: CoverSpot | null = null;
  for (const b of boxes) {
    const cx = Math.max(b.minX, Math.min(b.maxX, px));
    const cz = Math.max(b.minZ, Math.min(b.maxZ, pz));
    const dx = px - cx, dz = pz - cz;
    const dist = Math.hypot(dx, dz);
    if (dist > maxDist || (b.maxX - b.minX < 0.3 && b.maxZ - b.minZ < 0.3)) continue;
    // encostado a 0.45 da face mais perto, costas para a parede
    const nx = dist > 0.01 ? dx / dist : (px < (b.minX + b.maxX) / 2 ? -1 : 1);
    const nz = dist > 0.01 ? dz / dist : 0;
    const spot: CoverSpot = {
      x: cx + nx * 0.45, z: cz + nz * 0.45,
      faceRy: Math.atan2(nx, nz) * 180 / Math.PI,
      label: b.label || 'parede', dist,
    };
    if (!best || dist < best.dist) best = spot;
  }
  return best;
}

/** Imagem -> personagem: cores dominantes (topo/meio/baixo) + nome viram
 *  aparencia editavel. Honesto: redesenha no nosso heroi articulado que
 *  anda; nao e reconstrucao 3D fotorealista (isso pede GPU: TripoSR). */
export function appearanceFromImage(input: { name?: string; top?: string; mid?: string; bottom?: string; prompt?: string }): { name: string; appearance: CharacterAppearance } {
  const t = normText(`${input.name || ''} ${input.prompt || ''}`);
  const form: CharacterForm = /anime|manga/.test(t) ? 'anime' : /robo|robot/.test(t) ? 'robot'
    : /alien|extraterrestre/.test(t) ? 'alien' : /peixe|fish/.test(t) ? 'fish' : /gato|cat/.test(t) ? 'cat'
    : /mulher|rapariga|heroina|girl|woman/.test(t) ? 'woman' : /crianca|menino|menina|kid/.test(t) ? 'child'
    : /idoso|idosa|velho|avo/.test(t) ? 'elder' : 'man';
  const base = defaultAppearance(form);
  const hexOk = (v?: string) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined;
  const appearance = sanitizeAppearance({
    ...base,
    hairColor: hexOk(input.top) || base.hairColor,
    shirt: hexOk(input.mid) || base.shirt,
    pants: hexOk(input.bottom) || base.pants,
    hairStyle: form === 'anime' ? 'spiky' : form === 'woman' ? 'long' : base.hairStyle,
  });
  const name = String(input.name || 'Personagem da imagem').replace(/\.[a-z0-9]+$/i, '').slice(0, 40) || 'Personagem da imagem';
  return { name, appearance };
}

/** Pesquisa de repositorios uteis (licenca + uso + custo no telemovel). */
export const REPO_RESEARCH = [
  { name: 'TripoSR', license: 'MIT', use: 'imagem -> malha 3D rapida', cost: 'GPU ~6GB VRAM (Kaggle/PC), nao corre no telemovel; importar GLB resultante como NPC/prop' },
  { name: 'InstantMesh', license: 'Apache-2.0', use: 'imagem -> malha multivista', cost: 'GPU; idem TripoSR' },
  { name: 'TRELLIS', license: 'MIT', use: 'imagem/texto -> 3D qualidade', cost: 'GPU maior; Kaggle' },
  { name: 'recast-navigation-js', license: 'MIT (Recast zlib)', use: 'navmesh: NPC contorna paredes/arvores', cost: 'WASM lazy; proximo passo apos Rapier' },
  { name: 'Yuka', license: 'MIT', use: 'IA de jogo JS: steering, estados, objetivos', cost: 'leve, sem WASM; complementa cerebros locais' },
  { name: 'three-mesh-bvh', license: 'MIT', use: 'raycast/colisao rapidos em malhas grandes', cost: 'leve; balas/cover mais precisos' },
  { name: 'KayKit/Kenney/Quaternius', license: 'CC0', use: 'personagens/props coerentes', cost: 'ja integrados (v229/v233)' },
  { name: 'Rapier', license: 'Apache-2.0', use: 'fisica rigida', cost: 'ja integrado lazy (v233)' },
] as const;

export const VIEW_KNOWLEDGE = [
  `VISTA/COVER/NOME-VIDA/FEEDBACK (${gameViewVersion}): cada jogo escolhe o que precisa — 1a pessoa (olhos do personagem, tiro/furtivo) ou 3a pessoa (ver o corpo todo), botao no preview e chat "mete primeira pessoa"/"volta a terceira pessoa". Nome+vida por cima de jogador/NPC/inimigos (online ou offline), chat "mete nome e vida por cima dos jogadores"/"tira os nomes". Encostar a parede (cover) para tiro/esconde-esconde: botao Encostar procura a parede mais perto, encosta de costas agachado, camara acompanha sem atravessar nem ficar branca; chat "mete botao de encostar a parede".`,
  'Imagem -> personagem: importar imagem no chat/galeria e dizer "cria personagem desta imagem chamado X" — a IA le cores/nome e redesenha no heroi articulado que anda (cara/cabelo/roupa editaveis no chat e em Skins, nome por cima). Honesto: nao e reconstrucao fotorealista; para malha real usar TripoSR/InstantMesh/TRELLIS em GPU/Kaggle e importar o GLB (NPC/prop).',
  'Preview em aba a parte + feedback: Jogar abre o jogo em ecra inteiro/nova aba; depois dizer no chat "feedback: mapa pequeno, inimigos demais" guarda licao/dataset e aplica ajustes (mapa, inimigos, dificuldade, velocidade, luz, audio). Cada jogo aprende com o feedback da pessoa.',
  `Repositorios pesquisados: ${REPO_RESEARCH.map((r) => `${r.name} (${r.license}: ${r.use}; ${r.cost})`).join(' · ')}.`,
].join('\n');

export function viewDatasetLesson(): { title: string; text: string; tags: string[] } {
  return { title: 'Vista 1a/3a pessoa, cover, nome+vida, imagem-personagem, feedback e repos (v235)', text: VIEW_KNOWLEDGE, tags: ['jogo-3d', 'vista', 'cover', 'nameplate', 'feedback', 'repos', 'dataset'] };
}
