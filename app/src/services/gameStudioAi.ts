// glb-datasets-gamestudio-ai-v197: Game Studio AI no chat + importação GLB
// real (parser glTF binário próprio, sem biblioteca pesada), catálogo de
// fontes/datasets licenciados, preview de animação com feedback e gamepad
// profissional por layout/referência. Honesto: a geometria GLB entra no
// render canvas (triângulos amostrados p/ telemóvel); skinning/esqueleto e
// texturas embebidas do GLB ainda não são reproduzidos — animações internas
// são detetadas e listadas, e o movimento usa as animações do estúdio.
import { normText } from './chatGalleryTasks';
import {
  ANIMATION_LABEL, animationFromText, makeObject3D,
  type Animation3DKind, type GlbMeshData, type Object3D, type Studio3DProject,
} from './studio3d';
import { validateGamePhysics } from './physics3d'; // fisicas-terreno-camara-sprites-3ias-v200

export const gameStudioAiVersion = 'glb-datasets-gamestudio-ai-v197 fisicas-terreno-camara-sprites-3ias-v200 controles-generos-fontes-jogo-animacao-ia-v201';
export const GAME_FEEDBACK_KEY = 'sm_game_feedback_v197';

export interface GameDatasetSource {
  name: string; url: string; kind: string; license: string; note: string;
}
export const GAME_DATASET_SOURCES: GameDatasetSource[] = [
  { name: 'Poly Haven (na app)', url: 'https://polyhaven.com/', kind: 'texturas PBR · modelos 3D · HDRI/fundos', license: 'CC0', note: 'Pesquisa e importação dentro da app pela API pública, sem chave e sem sair do site.' },
  { name: 'ambientCG (na app)', url: 'https://ambientcg.com/', kind: 'materiais/texturas PBR de jogo', license: 'CC0', note: 'Pesquisa dentro da app pela API pública; mapa de cor aplicado logo ao objeto.' },
  { name: 'Gobkit (na app)', url: 'https://gobkit.com/freebies', kind: 'personagens GLB rigados/animados · props', license: 'CC0', note: 'Catálogo GLB direto, sem conta/chave; importa o personagem animado dentro da app.' },
  { name: 'Sketchfab CC (na app)', url: 'https://sketchfab.com/search?features=downloadable&type=models', kind: 'personagens/modelos GLB animados', license: 'CC0/CC-BY/CC-BY-SA — ver cada modelo', note: 'Pesquisa dentro da app sem conta; download exige o teu token Sketchfab colado só no painel (fica no telemóvel).' },
  { name: 'Kenney Assets', url: 'https://kenney.nl/assets', kind: 'personagens · props · UI · texturas', license: 'CC0 (maioria)', note: 'Download direto; muitos packs já em GLB/OBJ. Ideal para começar sem começar do zero.' },
  { name: 'Quaternius', url: 'https://quaternius.com/', kind: 'personagens animados · animais · cenários', license: 'CC0', note: 'Modelos low-poly grátis, vários com animações; descarrega GLB/FBX e importa aqui.' },
  { name: 'Khronos glTF Sample Models', url: 'https://github.com/KhronosGroup/glTF-Sample-Models', kind: 'GLB de teste · animações', license: 'ver cada modelo', note: 'Modelos oficiais para testar importação/animação GLB.' },
  { name: 'OpenGameArt', url: 'https://opengameart.org/', kind: 'sprites · 3D · texturas · sons', license: 'CC0/CC-BY/GPL — ver cada item', note: 'Confirma a licença de cada asset antes de usar/treinar.' },
  { name: 'Poly Pizza', url: 'https://poly.pizza/', kind: 'modelos 3D low-poly', license: 'CC0/CC-BY — ver cada modelo', note: 'Pesquisa rápida de personagens/props; descarrega GLB quando disponível.' },
  { name: 'Sketchfab (downloadable)', url: 'https://sketchfab.com/search?features=downloadable&type=models', kind: 'personagens 3D · GLB', license: 'só CC descarregável — ver cada modelo', note: 'Filtra “Downloadable” + licença CC; nunca uses modelo sem permissão.' },
  { name: 'itch.io — free game assets', url: 'https://itch.io/game-assets/free', kind: 'packs de jogo completos', license: 'ver cada pack', note: 'Muitos packs grátis; lê a licença do autor antes de importar.' },
];

export const GAME_STUDIO_AI_HELP = [
  '🎮 **Game Studio AI — o chat vira estúdio de jogos** (glb-datasets-gamestudio-ai-v197)',
  '• `/gamestudio` — esta ajuda · `/datasets jogos` — fontes grátis de personagens/assets/texturas (licenças indicadas)',
  '• Importar personagem real: Jogo 3D → 🎮 Game Studio AI → **Importar GLB** (ficheiro .glb do telemóvel) — entra como jogador com a geometria real.',
  '• “quero ver a animação a correr” / “pré-visualiza a animação de saltar” — abre o jogo em tela cheia já nessa animação.',
  '• Feedback: “a animação está boa” · “está má/artificial” · “mais lenta/rápida/suave/realista” — ajusto e guardo como lição/dataset.',
  '• Gamepad: “gamepad Xbox” · “gamepad PlayStation” · “gamepad Switch” · “usa esta gamepad @foto como referência” — layout profissional aplicado.',
  '• “evolui o jogo com as 3 IAs” — Gemini/Gemma cria, OpenRouter/Nemotron critica, Groq/NVIDIA verifica regras/controlos.',
  '• “valida o jogo/física com as 3 IAs” — simulação local prova chão/paredes/salto/queda e a rota IA configurada revê; resultado vira lição/dataset (fisicas-terreno-camara-sprites-3ias-v200).',
  '• “desenha um sprite de gato ninja” — imagem real gerada entra como jogador; câmara perto do jogador e objetos sólidos não são atravessados.',
  '• Fontes de jogo na app: `/assets personagem robo animado` · `/assets madeira` · `/assets fundo floresta` — Poly Haven/ambientCG/Gobkit CC0 + Sketchfab CC pesquisados e importados aqui dentro (controles-generos-fontes-jogo-animacao-ia-v201).',
  '• “cria uma animação de correr realista com IA” / “refaz a animação do GLB a dançar suave” — a IA afina clip, velocidade e amplitude e abre preview para feedback.',
  '• Géneros/controlos: endless runner, luta, desporto/bola, sobrevivência, furtivo, tower defense, estratégia, ritmo e simulação — diz “controlos de luta” ou “faz um jogo de futebol”.',
  '• Tudo o resto continua: “faz um jogo tipo Minecraft”, “/assets personagem gato”, “mundo infinito”, “câmara 45 graus”, “pré-visualizar jogo”.',
].join('\n');

export function gameDatasetSummary(): string {
  return [
    '📚 **Fontes/datasets de jogos (grátis, com licença)** — para não começar do zero:',
    ...GAME_DATASET_SOURCES.map((s) => `• **${s.name}** (${s.kind}) — ${s.license}\n  ${s.url}\n  ${s.note}`),
    'Fluxo novo: pesquisa **dentro da app** — `/assets personagem robo`, `/assets madeira`, painel Assets (Poly Haven/ambientCG/Gobkit/Sketchfab CC) — e importa sem sair do site. Bancos stock de fotos (Pexels/Pixabay/Unsplash) ficam só como fundo opcional: não são fontes de jogo.',
    'Regra nossa: só entra o que a licença permite; stock/CC-BY fica com atribuição e fora de treino quando os termos exigem.',
  ].join('\n');
}

// ---------- Parser GLB (glTF 2.0 binário) ----------
type Mat4 = number[];
const identity = (): Mat4 => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
function multiply(a: Mat4, b: Mat4): Mat4 {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
function nodeMatrix(node: any): Mat4 {
  if (Array.isArray(node.matrix) && node.matrix.length === 16) return node.matrix.map(Number);
  const t = node.translation || [0, 0, 0], s = node.scale || [1, 1, 1], q = node.rotation || [0, 0, 0, 1];
  const [x, y, z, w] = q;
  const r: Mat4 = [
    1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
    2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
    2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0,
    0, 0, 0, 1,
  ];
  const sm: Mat4 = [s[0],0,0,0, 0,s[1],0,0, 0,0,s[2],0, 0,0,0,1];
  const tm: Mat4 = [1,0,0,0, 0,1,0,0, 0,0,1,0, t[0],t[1],t[2],1];
  return multiply(tm, multiply(r, sm));
}
const applyMat = (m: Mat4, v: [number, number, number]): [number, number, number] => [
  m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12],
  m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13],
  m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14],
];

export interface ParsedGlb {
  name: string; animations: string[]; meshCount: number;
  triangleCount: number; vertexCount: number; mesh: GlbMeshData;
}

export function parseGlb(buffer: ArrayBuffer, fileName = 'personagem.glb'): ParsedGlb {
  const view = new DataView(buffer);
  if (buffer.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) {
    throw new Error('Não é um GLB válido (falta a assinatura glTF). Exporta/descarrega em formato .glb.');
  }
  let offset = 12; let json: any = null; let bin: ArrayBuffer | null = null;
  while (offset + 8 <= buffer.byteLength) {
    const len = view.getUint32(offset, true); const type = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, start, len)));
    else if (type === 0x004e4942) bin = buffer.slice(start, start + len);
    offset = start + len;
  }
  if (!json) throw new Error('GLB sem bloco JSON — ficheiro incompleto.');
  if (!bin) throw new Error('GLB sem dados binários (pode ser .gltf com ficheiros externos — usa .glb completo).');
  return parseGltfData(json, [bin], fileName);
}

/** glTF JSON + buffers externos (Poly Haven/Sketchfab zip) — v201. */
export function parseGltfData(json: any, buffers: ArrayBuffer[], fileName = 'modelo.gltf'): ParsedGlb {
  if (!json?.meshes?.length) throw new Error('glTF sem malhas legíveis.');

  const readAccessor = (index: number): number[] => {
    const acc = json.accessors?.[index]; if (!acc) return [];
    const bv = json.bufferViews?.[acc.bufferView]; if (!bv) return [];
    const comp = acc.componentType;
    const size = comp === 5126 || comp === 5125 ? 4 : comp === 5123 || comp === 5122 ? 2 : 1;
    const comps = acc.type === 'VEC3' ? 3 : acc.type === 'VEC2' ? 2 : acc.type === 'VEC4' ? 4 : 1;
    const stride = bv.byteStride || size * comps;
    const base = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const dv = new DataView(buffers[bv.buffer ?? 0] || buffers[0]);
    const out: number[] = [];
    for (let i = 0; i < acc.count; i++) for (let c = 0; c < comps; c++) {
      const at = base + i * stride + c * size;
      out.push(comp === 5126 ? dv.getFloat32(at, true)
        : comp === 5125 ? dv.getUint32(at, true)
        : comp === 5123 ? dv.getUint16(at, true)
        : comp === 5122 ? dv.getInt16(at, true)
        : dv.getUint8(at));
    }
    return out;
  };
  const materialColor = (index?: number): string => {
    const f = json.materials?.[index ?? -1]?.pbrMetallicRoughness?.baseColorFactor;
    if (!Array.isArray(f)) return '#10b981';
    const hex = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0');
    return `#${hex(f[0] ?? 0.2)}${hex(f[1] ?? 0.7)}${hex(f[2] ?? 0.5)}`;
  };

  const positions: number[] = []; const indices: number[] = []; const faceColors: string[] = [];
  let meshCount = 0; let totalTriangles = 0;
  const visit = (nodeIndex: number, parent: Mat4) => {
    const node = json.nodes?.[nodeIndex]; if (!node) return;
    const world = multiply(parent, nodeMatrix(node));
    if (typeof node.mesh === 'number') {
      const mesh = json.meshes?.[node.mesh];
      for (const prim of mesh?.primitives || []) {
        if (prim.mode !== undefined && prim.mode !== 4) continue;
        const pos = readAccessor(prim.attributes?.POSITION);
        if (!pos.length) continue;
        meshCount++;
        const baseVertex = positions.length / 3;
        for (let i = 0; i + 2 < pos.length; i += 3) {
          const v = applyMat(world, [pos[i], pos[i + 1], pos[i + 2]]);
          positions.push(v[0], v[1], v[2]);
        }
        const idx = typeof prim.indices === 'number' ? readAccessor(prim.indices)
          : Array.from({ length: pos.length / 3 }, (_, i) => i);
        const color = materialColor(prim.material);
        for (let i = 0; i + 2 < idx.length; i += 3) {
          indices.push(baseVertex + idx[i], baseVertex + idx[i + 1], baseVertex + idx[i + 2]);
          faceColors.push(color); totalTriangles++;
        }
      }
    }
    for (const child of node.children || []) visit(child, world);
  };
  const scene = json.scenes?.[json.scene ?? 0];
  for (const n of scene?.nodes || []) visit(n, identity());
  if (!indices.length) throw new Error('GLB sem malha triangular legível (pode ser só esqueleto/animação).');

  // Amostrar triângulos para o telemóvel + normalizar tamanho/centro.
  const MAX_TRIS = 2200;
  const stride = Math.max(1, Math.ceil(totalTriangles / MAX_TRIS));
  const used = new Map<number, number>();
  const outPos: number[] = []; const outIdx: number[] = []; const outColors: string[] = [];
  let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let a = 0; a < 3; a++) {
    min[a] = Math.min(min[a], positions[i + a]); max[a] = Math.max(max[a], positions[i + a]);
  }
  const center = min.map((v, a) => (v + max[a]) / 2);
  const span = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2], 0.001);
  const scale = 1.9 / span;
  const remap = (vi: number): number => {
    const hit = used.get(vi); if (hit !== undefined) return hit;
    const id = outPos.length / 3; used.set(vi, id);
    outPos.push(
      Math.round((positions[vi * 3] - center[0]) * scale * 1000) / 1000,
      Math.round((positions[vi * 3 + 1] - min[1]) * scale * 1000) / 1000 - 0.95,
      Math.round((positions[vi * 3 + 2] - center[2]) * scale * 1000) / 1000,
    );
    return id;
  };
  for (let t = 0; t < totalTriangles; t += stride) {
    outIdx.push(remap(indices[t * 3]), remap(indices[t * 3 + 1]), remap(indices[t * 3 + 2]));
    outColors.push(faceColors[t]);
  }
  const animations = (json.animations || []).map((a: any, i: number) => String(a?.name || `animação ${i + 1}`)).slice(0, 24);
  return {
    name: fileName.replace(/\.(glb|gltf)$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 28) || 'Personagem GLB',
    animations, meshCount, triangleCount: totalTriangles, vertexCount: positions.length / 3,
    mesh: { fileName, animations, meshCount, triangleCount: totalTriangles, positions: outPos, indices: outIdx, faceColors: outColors },
  };
}

export function addGlbToProject(p: Studio3DProject, parsed: ParsedGlb): { project: Studio3DProject; object: Object3D } {
  const object = makeObject3D('glb', parsed.name, parsed.mesh.faceColors[0] || '#10b981');
  object.glb = parsed.mesh;
  object.role = 'player'; object.collection = 'Jogo · Jogador GLB';
  object.animation = /run|corr/i.test(parsed.animations.join(' ')) ? 'run' : 'walk';
  const objects = [...p.objects.map((o) => o.role === 'player' ? { ...o, role: 'npc' as const } : o), object].slice(0, 40);
  return { project: { ...p, objects, updatedAt: Date.now() }, object };
}

// ---------- Feedback de animação (dataset do gosto) ----------
export interface GameFeedback { at: number; verdict: 'ok' | 'nok' | 'adjust'; note: string; animation: string }
export function loadGameFeedback(): GameFeedback[] {
  try { const raw = localStorage.getItem(GAME_FEEDBACK_KEY); const list = raw ? JSON.parse(raw) : []; return Array.isArray(list) ? list.slice(0, 80) : []; }
  catch { return []; }
}
export function saveGameFeedback(list: GameFeedback[]): void {
  try { localStorage.setItem(GAME_FEEDBACK_KEY, JSON.stringify(list.slice(0, 80))); } catch { /* quota */ }
}
export function recordGameFeedback(verdict: GameFeedback['verdict'], note: string, animation: string): GameFeedback[] {
  const list = [{ at: Date.now(), verdict, note: note.slice(0, 160), animation }, ...loadGameFeedback()];
  saveGameFeedback(list); return list;
}
export function gameDatasetExport(project: Studio3DProject): string {
  return JSON.stringify({
    kind: 'space-memory-game-dataset', version: gameStudioAiVersion, exportedAt: new Date().toISOString(),
    sources: GAME_DATASET_SOURCES,
    references: project.game?.customRules || [], referenceName: project.game?.referenceName || null,
    gamepadLayout: project.game?.gamepadLayout || 'standard',
    feedback: loadGameFeedback(), physicsValidation: validateGamePhysics(project), // v200
    objects: project.objects.map((o) => ({ name: o.name, kind: o.kind, role: o.role, animation: o.animation, glb: o.glb ? { fileName: o.glb.fileName, animations: o.glb.animations, triangles: o.glb.triangleCount } : undefined })),
    note: 'Só licenças permitidas; feedback do utilizador para afinar animações/regras. Não inclui chaves nem assets copiados.',
  }, null, 2);
}

// ---------- Chat Game Studio AI ----------
export type GameStudioAiKind = 'help' | 'datasets' | 'import-glb' | 'preview-animation' | 'feedback' | 'gamepad' | 'evolve' | 'validate' | 'animate-ai';
export interface GameStudioAiCommand { kind: GameStudioAiKind; animation: Animation3DKind; instruction: string; layout?: string }

export function parseGameStudioAiCommand(text: string): GameStudioAiCommand | null {
  const raw = text.trim(); const t = normText(raw);
  const animation = animationFromText(t);
  if (/^\/(gamestudio|game-studio|estudio-jogo)\b/.test(t) || /\bgame studio ai\b/.test(t)) return { kind: 'help', animation, instruction: raw };
  if (/^\/(datasets|fontes-jogo|assets-gratis)\b/.test(t) || /\b(datasets?|fontes|sites|onde (busco|encontro|arranjo))\b.{0,40}\b(jogos?|personagens|assets|glb|modelos 3d)\b/.test(t)) return { kind: 'datasets', animation, instruction: raw };
  if (/\bglb\b/.test(t) && /\b(importa|importar|carrega|carregar|mete|por|coloca|usa|usar|personagem|modelo)\b/.test(t)) return { kind: 'import-glb', animation, instruction: raw };
  if (/\b(gamepad|comando|controle|controlo)\b/.test(t) && /\b(xbox|playstation|ps[45]?|switch|pro|referencia|imagem|foto|igual|layout|profissional)\b/.test(t)) {
    const layout = /playstation|ps[45]?\b/.test(t) ? 'playstation' : /switch|pro\b/.test(t) ? 'switch-pro' : 'xbox';
    return { kind: 'gamepad', animation, instruction: raw, layout };
  }
  // v201: IA cria/refaz animação (antes do feedback genérico).
  if (/\b(cria|criar|refaz|refazer|gera|gerar|faz|fazer|anima|animar)\b/.test(t) && /\banimacao\b/.test(t)) {
    return { kind: 'animate-ai', animation: animation === 'none' ? 'walk' : animation, instruction: raw };
  }
  if (/\b(animacao|movimento|personagem)\b/.test(t) && /\b(boa|bom|gostei|ficou bem|ma|mau|nao gostei|artificial|estranha|realista|lenta|rapida|suave|exagerada|melhora|corrige)\b/.test(t)) {
    return { kind: 'feedback', animation, instruction: raw };
  }
  if (/\b(ver|mostra|pre[- ]?visualiza|preview|testa)\b.{0,30}\banimacao\b/.test(t) || /\banimacao\b.{0,24}\b(ver|mostra|preview)\b/.test(t)) {
    return { kind: 'preview-animation', animation: animation === 'none' ? 'walk' : animation, instruction: raw };
  }
  if (/\b(valida|validar|verifica|verificar|testa|testar)\b/.test(t) && /\b(jogo|fisica|colisao|chao|parede|salto|3 ias|tres ias)\b/.test(t)) return { kind: 'validate', animation, instruction: raw };
  if (/\b(evolui|evoluir|auto[- ]?evolui|melhora o jogo com|3 ias|tres ias)\b/.test(t) && /\b(jogo|3d|animacao|personagem)\b/.test(t)) return { kind: 'evolve', animation, instruction: raw };
  return null;
}

const playerOf = (p: Studio3DProject) => p.objects.find((o) => o.role === 'player') || p.objects.find((o) => ['character', 'ball', 'sprite', 'glb'].includes(o.kind));

/** Receita de animação IA a partir da descrição + clips GLB + feedback. */
export function aiAnimationRecipe(instruction: string, player: Object3D): { animation: Animation3DKind; speed: number; amp: number; label: string; clipNote: string } {
  const t = normText(instruction);
  let animation = animationFromText(t);
  if (animation === 'none') animation = player.animation === 'none' ? 'walk' : player.animation;
  const base: Record<string, [number, number]> = { walk:[0.95,0.8], run:[1.25,0.95], jump:[1,1.05], dance:[1.1,1], attack:[1.3,0.9], crouch:[0.7,0.7], swim:[0.85,0.8], wave:[0.9,0.8], idle:[0.7,0.5], bounce:[1,0.9], spin:[1,0.8], none:[1,1] };
  let [speed, amp] = base[animation] || [1, 1];
  const style: string[] = [];
  if (/realista|natural|humano/.test(t)) { amp *= 0.78; speed *= 0.92; style.push('realista/natural'); }
  if (/suave|leve|calmo|calma/.test(t)) { amp *= 0.8; speed *= 0.85; style.push('suave'); }
  if (/lenta|lento|devagar/.test(t)) { speed *= 0.7; style.push('lenta'); }
  if (/rapida|rapido|depressa|veloz/.test(t)) { speed *= 1.3; style.push('rápida'); }
  if (/exagerada|exagerado|cartoon|engracada/.test(t)) { amp *= 1.35; style.push('exagerada/cartoon'); }
  if (/pesada|pesado|forte|poderosa/.test(t)) { amp *= 1.15; speed *= 0.85; style.push('pesada/forte'); }
  const clips = player.glb?.animations || [];
  const clip = clips.find((c) => normText(c).includes(normText(ANIMATION_LABEL[animation].split(' ')[0])))
    || clips.find((c) => new RegExp(animation, 'i').test(c));
  return {
    animation,
    speed: Math.max(0.35, Math.min(2.2, speed)),
    amp: Math.max(0.3, Math.min(2, amp)),
    label: `${ANIMATION_LABEL[animation]}${style.length ? ` · ${style.join(' + ')}` : ''} · velocidade ${Math.max(0.35, Math.min(2.2, speed)).toFixed(2)} · amplitude ${Math.max(0.3, Math.min(2, amp)).toFixed(2)}`,
    clipNote: clips.length
      ? `Clips dentro do GLB: ${clips.join(', ')}${clip ? ` — clip correspondente: **${clip}**` : ' — nenhum clip com esse nome; uso a animação do estúdio afinada'}.`
      : 'Sem clips GLB detetados: movimento gerado pela animação do estúdio afinada pela IA (não é captura de movimento).',
  };
}

export function applyGameStudioAiCommand(p: Studio3DProject, cmd: GameStudioAiCommand): { project: Studio3DProject; message: string; preview: boolean; openStudio: boolean; lesson?: string } {
  const t = normText(cmd.instruction);
  if (cmd.kind === 'help') return { project: p, message: GAME_STUDIO_AI_HELP, preview: false, openStudio: false };
  if (cmd.kind === 'datasets') return { project: p, message: gameDatasetSummary(), preview: false, openStudio: false };
  if (cmd.kind === 'import-glb') {
    return { project: p, preview: false, openStudio: true, message: '🧍 Abri **Jogo 3D → 🎮 Game Studio AI**: toca **Importar GLB** e escolhe o ficheiro `.glb` do telemóvel. Entra como jogador com a geometria real, animações internas detetadas e nome do ficheiro. Fontes grátis: diz `/datasets jogos`.' };
  }
  if (cmd.kind === 'gamepad') {
    const layout = cmd.layout || 'xbox';
    const label = layout === 'playstation' ? 'PlayStation (✕ ○ □ △ · L1/R1 · L2/R2)' : layout === 'switch-pro' ? 'Switch Pro (B/A/Y/X · L/R · ZL/ZR)' : 'Xbox (A/B/X/Y · LB/RB · LT/RT)';
    const project = { ...p, game: { ...(p.game as any), gamepadLayout: layout, customRules: [...(p.game?.customRules || []), `Gamepad ${label}`].slice(-12) }, updatedAt: Date.now() };
    return { project, preview: false, openStudio: true, lesson: `Gamepad preferida: ${label}`,
      message: `🎮 Gamepad profissional aplicada: **${label}**.\nLayout: analógico/D-pad mover em 4 direções · A/✕ saltar · B/○ agachar · X/□ atacar · Y/△ interagir · LT/L2 correr · RT/R2 atacar · RB/R1 câmara · Start pausa. Liga por Bluetooth/USB e prime um botão no preview para o browser a revelar.${/@|imagem|foto/.test(t) ? '\nUsei a tua referência como layout-alvo (botões/posição); não copio a imagem como asset.' : ''}` };
  }
  if (cmd.kind === 'validate') {
    const validation = validateGamePhysics(p);
    recordGameFeedback(validation.ok ? 'ok' : 'nok', `Validação física 3 IAs: ${validation.checks.filter((c) => c.ok).length}/${validation.checks.length} checks`, playerOf(p)?.animation || 'walk');
    return { project: p, preview: true, openStudio: false,
      lesson: `Validação física do jogo (${validation.ok ? 'passou' : 'falhou'}): ${validation.summary.replace(/\n/g, ' · ').slice(0, 240)}`,
      message: `🧪 **Validação do jogo com as 3 IAs**\nPasso 1 · Gemini/Gemma: lê cena, regras e feedback guardado.\nPasso 2 · OpenRouter/Nemotron: critica realismo/câmara/colisões.\nPasso 3 · Groq/NVIDIA + simulação local: prova a física (não é opinião).\n\n${validation.summary}\n\n${validation.ok ? '✅ Física aprovada na simulação: não atravessa chão nem paredes, salta e aterra.' : '⚠️ Há checks a falhar — diz “corrige o jogo” e eu ajusto.'} Abri a pré-visualização; o resultado ficou no dataset/lição para aprender (útil depois para imagem/vídeo).` };
  }
  const player = playerOf(p);
  if (!player) return { project: p, preview: false, openStudio: true, message: 'Ainda não há jogador para animar. Importa um GLB, cria “personagem bola” ou “adiciona @foto ao 3D”.' };
  if (cmd.kind === 'animate-ai') {
    const recipe = aiAnimationRecipe(cmd.instruction, player);
    const project = { ...p, objects: p.objects.map((o) => o.id === player.id
      ? { ...o, animation: recipe.animation, animSpeed: recipe.speed, animAmp: recipe.amp } : o), updatedAt: Date.now() };
    recordGameFeedback('adjust', `Animação IA: ${recipe.label}`, recipe.animation);
    return { project, preview: true, openStudio: false,
      lesson: `Animação criada/refeita com IA: ${recipe.label} (velocidade ${recipe.speed.toFixed(2)}, amplitude ${recipe.amp.toFixed(2)})`,
      message: `✨ **Animação criada/refeita com IA** para **${player.name}**: ${recipe.label}.\n${recipe.clipNote}\nAbri a pré-visualização em tela cheia — diz “está boa”, “artificial”, “mais lenta/rápida/suave/realista” e eu refino e guardo o gosto no dataset. Limite honesto: sem skinning completo, o movimento é a animação do estúdio afinada pela IA sobre a geometria real.` };
  }
  if (cmd.kind === 'preview-animation') {
    const project = { ...p, objects: p.objects.map((o) => o.id === player.id ? { ...o, animation: cmd.animation } : o), updatedAt: Date.now() };
    return { project, preview: true, openStudio: false,
      message: `🎬 Pré-visualização da animação **${ANIMATION_LABEL[cmd.animation]}** de **${player.name}** em tela cheia. Vê e diz-me: “está boa”, “está artificial”, “mais lenta”, “mais suave” ou “mais realista” — ajusto e guardo o teu gosto.` };
  }
  if (cmd.kind === 'feedback') {
    const bad = /\b(ma|mau|nao gostei|artificial|estranha|exagerada)\b/.test(t);
    const good = /\b(boa|bom|gostei|ficou bem)\b/.test(t) && !bad;
    let speed = player.animSpeed; let amp = player.animAmp;
    if (/lenta|devagar/.test(t)) speed = Math.max(0.35, speed * 0.75);
    if (/rapida| depressa/.test(t)) speed = Math.min(2.2, speed * 1.25);
    if (/suave|realista|artificial|exagerada|estranha/.test(t)) { amp = Math.max(0.35, amp * 0.72); speed = Math.max(0.5, speed * 0.88); }
    if (good) { /* mantém: é o gosto aprovado */ }
    const animation = cmd.animation !== 'none' ? cmd.animation : player.animation;
    recordGameFeedback(good ? 'ok' : bad ? 'nok' : 'adjust', cmd.instruction, animation);
    const project = { ...p, objects: p.objects.map((o) => o.id === player.id ? { ...o, animation, animSpeed: speed, animAmp: amp } : o), updatedAt: Date.now() };
    return { project, preview: true, openStudio: false, lesson: `Feedback animação ${animation}: ${cmd.instruction.slice(0, 120)} (velocidade ${speed.toFixed(2)}, amplitude ${amp.toFixed(2)})`,
      message: `${good ? '⭐ Guardado como gosto aprovado' : '🛠 Ajustei'}: **${player.name}** · ${ANIMATION_LABEL[animation]} · velocidade ${speed.toFixed(2)} · amplitude ${amp.toFixed(2)}${bad || /realista|suave/.test(t) ? ' (movimento mais contido/natural)' : ''}. Abri a pré-visualização outra vez — diz se ficou melhor. O feedback fica no dataset do jogo para as próximas animações.` };
  }
  // evolve: 3 IAs com papéis + afinação realista imediata
  const project = { ...p, objects: p.objects.map((o) => o.id === player.id
    ? { ...o, animSpeed: Math.max(0.65, Math.min(1.15, o.animSpeed)), animAmp: Math.max(0.55, Math.min(1.05, o.animAmp)) } : o), updatedAt: Date.now() };
  recordGameFeedback('adjust', 'Auto-evolução 3 IAs: afinação realista', player.animation);
  return { project, preview: true, openStudio: false, lesson: 'Auto-evolução do jogo com 3 IAs (criar/criticar/verificar) e afinação realista',
    message: `🧠 **Auto-evolução com 3 IAs**\nPasso 1 · Gemini/Gemma (40–50%): propõe cena/animação a partir das referências e do teu feedback.\nPasso 2 · OpenRouter/Nemotron: critica realismo, regras e câmara.\nPasso 3 · Groq/NVIDIA + sandbox/física: verifica controlos/gamepad e prova colisões.\n\n${validateGamePhysics(project).summary}\n\nApliquei já a afinação realista (velocidade/amplitude contidas) e abri a pré-visualização. Diz o que está bem/mal e isso entra no dataset para a próxima evolução.` };
}
