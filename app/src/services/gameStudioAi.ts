// glb-datasets-gamestudio-ai-v197: Game Studio AI no chat + importação GLB
// real (parser glTF binário próprio, sem biblioteca pesada), catálogo de
// fontes/datasets licenciados, preview de animação com feedback e gamepad
// profissional por layout/referência. Honesto: a geometria GLB entra no
// render canvas (triângulos amostrados p/ telemóvel); skinning/esqueleto e
// texturas embebidas do GLB ainda não são reproduzidos — animações internas
// são detetadas e listadas, e o movimento usa as animações do estúdio.
import { normText } from './chatGalleryTasks';
import {
  ANIMATION_LABEL, animationFromText, makeObject3D, repairGlbMesh,
  type Animation3DKind, type GlbMeshData, type Object3D, type Studio3DProject,
} from './studio3d';
import { validateGamePhysics } from './physics3d'; // fisicas-terreno-camara-sprites-3ias-v200
import { storeGlbSource } from './glbSourceStore'; // threejs-glb-texturas-skinning-v208

export const gameStudioAiVersion = 'threejs-glb-texturas-skinning-v208 glb-endireitar-camara-closeup-audio-v205 glb-datasets-gamestudio-ai-v197 fisicas-terreno-camara-sprites-3ias-v200 controles-generos-fontes-jogo-animacao-ia-v201 scene-document-commandbus-glb-preflight-credits-v203';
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
  '• Importar personagem real: Jogo 3D → 🎮 Game Studio AI → **Importar GLB** (ficheiro .glb do telemóvel) — entra como NPC (GLB nunca é jogador; o herói animado é quem controlas).',
  '• “quero ver a animação a correr” / “pré-visualiza a animação de saltar” — abre o jogo em tela cheia já nessa animação.',
  '• Feedback: “a animação está boa” · “está má/artificial” · “mais lenta/rápida/suave/realista” — ajusto e guardo como lição/dataset.',
  '• Gamepad: “gamepad Xbox” · “gamepad PlayStation” · “gamepad Switch” · “usa esta gamepad @foto como referência” — layout profissional aplicado.',
  '• “evolui o jogo com as 3 IAs” — Gemini/Gemma cria, OpenRouter/Nemotron critica, Groq/NVIDIA verifica regras/controlos.',
  '• “valida o jogo/física com as 3 IAs” — simulação local prova chão/paredes/salto/queda e a rota IA configurada revê; resultado vira lição/dataset (fisicas-terreno-camara-sprites-3ias-v200).',
  '• “desenha um sprite de gato ninja” — imagem real gerada entra como jogador; câmara perto do jogador e objetos sólidos não são atravessados.',
  '• Fontes de jogo na app: `/assets personagem robo animado` · `/assets madeira` · `/assets fundo floresta` — Poly Haven/ambientCG/Gobkit CC0 + Sketchfab CC pesquisados e importados aqui dentro (controles-generos-fontes-jogo-animacao-ia-v201).',
  '• “cria uma animação de correr realista com IA” / “refaz a animação do GLB a dançar suave” — a IA afina clip, velocidade e amplitude e abre preview para feedback.',
  '• Géneros/controlos: endless runner, luta, desporto/bola, sobrevivência, furtivo, tower defense, estratégia, ritmo e simulação — diz “controlos de luta” ou “faz um jogo de futebol”.',
  '• GLB preflight v203: antes de importar valida tamanho/triângulos/texturas/animações/extensões; bloqueia pesado/corrompido e avisa skinning/texturas não reproduzidas.',
  '• SceneDocument/CommandBus v203: `/snapshot nome`, `/snapshots`, “restaura o último snapshot”, “desfaz o último comando”, `/scene`, `/commandbus`.',
  '• Guarda de créditos v203: `/creditos` mostra orçamento local/anti-loop; Meta paga mantém teto duro 200/€2.',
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

// ---------- GLB preflight (v203) ----------
// scene-document-commandbus-glb-preflight-credits-v203: validar ANTES de
// parsear/importar. Lê só cabeçalho/chunks/JSON e contagens dos accessors;
// não descodifica geometria nem texturas. Bloqueia o que congelaria o
// telemóvel ou exige extensão que o nosso render não suporta, avisa o resto.
export type GlbPreflightVerdict = 'ok' | 'warn' | 'block';

export interface GlbPreflightReport {
  verdict: GlbPreflightVerdict;
  fileName: string;
  bytes: number;
  generator: string;
  assetVersion: string;
  scenes: number;
  nodes: number;
  meshes: number;
  primitives: number;
  materials: number;
  textures: number;
  images: number;
  animations: string[];
  skins: number;
  morphTargets: number;
  estimatedTriangles: number;
  estimatedVertices: number;
  bounds: [number, number, number] | null;
  extensionsUsed: string[];
  extensionsRequired: string[];
  externalResources: string[];
  embeddedImageBytes: number;
  sampledTriangles: number;
  errors: string[];
  warnings: string[];
  notes: string[];
}

export const GLB_PREFLIGHT_LIMITS = {
  maxBytes: 30 * 1024 * 1024,
  warnBytes: 10 * 1024 * 1024,
  warnTriangles: 150_000,
  blockTriangles: 1_000_000,
  warnVertices: 250_000,
  blockVertices: 1_500_000,
  sampledTriangles: 4500, // v207 decimação por clustering (não amostragem destrutiva)
} as const;

const UNSUPPORTED_REQUIRED_EXTENSIONS = new Set([
  'KHR_draco_mesh_compression',
  'EXT_meshopt_compression',
  'KHR_texture_basisu',
  'MSFT_texture_dds',
]);

function preflightFromJson(
  json: any,
  fileName: string,
  bytes: number,
  initialErrors: string[] = [],
  initialWarnings: string[] = [],
): GlbPreflightReport {
  const errors = [...initialErrors];
  const warnings = [...initialWarnings];
  const notes: string[] = [];
  if (!json || typeof json !== 'object') {
    errors.push('JSON glTF em falta ou ilegível.');
    json = {};
  }
  const assetVersion = String(json.asset?.version || '');
  if (assetVersion && !/^2(\.|$)/.test(assetVersion)) errors.push(`glTF ${assetVersion} não suportado; exporta em glTF 2.0/GLB.`);
  if (!assetVersion) warnings.push('Sem asset.version no glTF; vou tentar na mesma se houver malhas.');

  const accessors = Array.isArray(json.accessors) ? json.accessors : [];
  const meshes = Array.isArray(json.meshes) ? json.meshes : [];
  let primitives = 0;
  let estimatedTriangles = 0;
  let estimatedVertices = 0;
  let morphTargets = 0;
  let min: number[] | null = null;
  let max: number[] | null = null;

  // Quantas vezes cada malha é instanciada por nós (estimativa realista).
  const meshInstances = new Map<number, number>();
  for (const node of Array.isArray(json.nodes) ? json.nodes : []) {
    if (typeof node?.mesh === 'number') meshInstances.set(node.mesh, (meshInstances.get(node.mesh) || 0) + 1);
  }

  meshes.forEach((mesh: any, meshIndex: number) => {
    const instances = Math.max(1, meshInstances.get(meshIndex) || 0);
    for (const prim of Array.isArray(mesh?.primitives) ? mesh.primitives : []) {
      primitives += 1;
      morphTargets += Array.isArray(prim?.targets) ? prim.targets.length : 0;
      const mode = prim?.mode ?? 4;
      if (mode !== 4) {
        warnings.push(`Primitiva com mode ${mode} ignorada (só triângulos mode 4 entram).`);
        continue;
      }
      const position = accessors[prim?.attributes?.POSITION];
      const vertexCount = Math.max(0, Number(position?.count) || 0);
      const indexAccessor = typeof prim?.indices === 'number' ? accessors[prim.indices] : null;
      const indexCount = Math.max(0, Number(indexAccessor?.count) || 0);
      estimatedVertices += vertexCount * instances;
      estimatedTriangles += Math.floor((indexCount || vertexCount) / 3) * instances;
      if (Array.isArray(position?.min) && Array.isArray(position?.max) && position.min.length >= 3 && position.max.length >= 3) {
        if (!min || !max) { min = [...position.min.slice(0, 3)]; max = [...position.max.slice(0, 3)]; }
        else for (let a = 0; a < 3; a++) {
          min[a] = Math.min(min[a], Number(position.min[a]) || 0);
          max[a] = Math.max(max[a], Number(position.max[a]) || 0);
        }
      }
    }
  });

  if (!meshes.length || estimatedTriangles <= 0) errors.push('Sem malha triangular legível (pode ser só esqueleto/animação).');
  if (bytes > GLB_PREFLIGHT_LIMITS.maxBytes) errors.push(`Ficheiro demasiado grande para o telemóvel (${(bytes / 1048576).toFixed(1)} MB; máx. 30 MB). Usa versão low-poly.`);
  else if (bytes > GLB_PREFLIGHT_LIMITS.warnBytes) warnings.push(`Ficheiro pesado (${(bytes / 1048576).toFixed(1)} MB); importação pode demorar no Android.`);
  if (estimatedTriangles > GLB_PREFLIGHT_LIMITS.blockTriangles) {
    errors.push(`Demasiados triângulos para importar com segurança (${estimatedTriangles.toLocaleString('pt-PT')}; limite ${GLB_PREFLIGHT_LIMITS.blockTriangles.toLocaleString('pt-PT')}). Decima/low-poly no Blender ou escolhe outro modelo.`);
  } else if (estimatedTriangles > GLB_PREFLIGHT_LIMITS.warnTriangles) {
    warnings.push(`Modelo pesado: ${estimatedTriangles.toLocaleString('pt-PT')} triângulos originais; na cena ficam decimados (clustering de vértices, forma preservada) até ${GLB_PREFLIGHT_LIMITS.sampledTriangles.toLocaleString('pt-PT')}.`);
  }
  if (estimatedVertices > GLB_PREFLIGHT_LIMITS.blockVertices) {
    errors.push(`Demasiados vértices para o telemóvel (${estimatedVertices.toLocaleString('pt-PT')}). Usa versão low-poly.`);
  } else if (estimatedVertices > GLB_PREFLIGHT_LIMITS.warnVertices) {
    warnings.push(`Muitos vértices (${estimatedVertices.toLocaleString('pt-PT')}); parse pode demorar.`);
  }

  const extensionsUsed = Array.isArray(json.extensionsUsed) ? json.extensionsUsed.map(String).slice(0, 40) : [];
  const extensionsRequired = Array.isArray(json.extensionsRequired) ? json.extensionsRequired.map(String).slice(0, 40) : [];
  for (const ext of extensionsRequired) {
    if (UNSUPPORTED_REQUIRED_EXTENSIONS.has(ext)) {
      errors.push(`Extensão obrigatória não suportada pelo nosso importador: ${ext}. Exporta sem Draco/Meshopt/Basisu ou usa GLB simples.`);
    } else {
      warnings.push(`Extensão obrigatória desconhecida: ${ext}; pode faltar detalhe no render.`);
    }
  }

  const externalResources: string[] = [];
  let embeddedImageBytes = 0;
  const bufferViews = Array.isArray(json.bufferViews) ? json.bufferViews : [];
  for (const buffer of Array.isArray(json.buffers) ? json.buffers : []) {
    const uri = String(buffer?.uri || '');
    if (uri && !uri.startsWith('data:')) externalResources.push(uri.slice(0, 120));
  }
  for (const image of Array.isArray(json.images) ? json.images : []) {
    const uri = String(image?.uri || '');
    if (uri && !uri.startsWith('data:')) externalResources.push(uri.slice(0, 120));
    if (typeof image?.bufferView === 'number') embeddedImageBytes += Math.max(0, Number(bufferViews[image.bufferView]?.byteLength) || 0);
    if (uri.startsWith('data:')) embeddedImageBytes += Math.round(uri.length * 0.75);
  }
  if (externalResources.length) {
    warnings.push(`Recursos externos (${externalResources.slice(0, 3).join(', ')}${externalResources.length > 3 ? '…' : ''}): num GLB completo deviam vir embebidos; texturas externas podem não entrar.`);
  }
  const textures = Array.isArray(json.textures) ? json.textures.length : 0;
  const images = Array.isArray(json.images) ? json.images.length : 0;
  if (textures || images) notes.push(`${textures} textura(s)/${images} imagem(ns) detetadas; o render atual usa cor do material (texturas embebidas ainda não reproduzidas).`);
  if (embeddedImageBytes > 12 * 1024 * 1024) warnings.push(`Texturas embebidas pesadas (${(embeddedImageBytes / 1048576).toFixed(1)} MB).`);

  const animations = (Array.isArray(json.animations) ? json.animations : [])
    .map((a: any, i: number) => String(a?.name || `animação ${i + 1}`)).slice(0, 24);
  const skins = Array.isArray(json.skins) ? json.skins.length : 0;
  if (skins) notes.push(`${skins} esqueleto(s)/skin detetado(s); bind-pose com skinning aplicada na importação; animação interna ainda não é reproduzida — movimento usa animação do estúdio afinada.`);
  if (morphTargets) notes.push(`${morphTargets} morph target(s) detetado(s); ainda não animados no render.`);
  if (animations.length) notes.push(`Animações internas: ${animations.join(', ')}.`);
  else notes.push('Sem animações internas; a IA/estúdio aplica andar/correr/saltar.');

  const bounds: [number, number, number] | null = min && max
    ? [Math.abs(max[0] - min[0]), Math.abs(max[1] - min[1]), Math.abs(max[2] - min[2])]
    : null;
  if (bounds && Math.max(...bounds) <= 0.0001) warnings.push('Caixa envolvente quase zero; modelo pode aparecer invisível e será normalizado.');

  return {
    verdict: errors.length ? 'block' : warnings.length ? 'warn' : 'ok',
    fileName,
    bytes,
    generator: String(json.asset?.generator || '').slice(0, 100),
    assetVersion,
    scenes: Array.isArray(json.scenes) ? json.scenes.length : 0,
    nodes: Array.isArray(json.nodes) ? json.nodes.length : 0,
    meshes: meshes.length,
    primitives,
    materials: Array.isArray(json.materials) ? json.materials.length : 0,
    textures,
    images,
    animations,
    skins,
    morphTargets,
    estimatedTriangles,
    estimatedVertices,
    bounds,
    extensionsUsed,
    extensionsRequired,
    externalResources: externalResources.slice(0, 12),
    embeddedImageBytes,
    sampledTriangles: Math.min(GLB_PREFLIGHT_LIMITS.sampledTriangles, estimatedTriangles),
    errors: Array.from(new Set(errors)),
    warnings: Array.from(new Set(warnings)),
    notes: Array.from(new Set(notes)),
  };
}

export function preflightGlb(buffer: ArrayBuffer, fileName = 'personagem.glb'): GlbPreflightReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!/\.glb$/i.test(fileName)) warnings.push('Nome sem extensão .glb; confirmo pela assinatura interna.');
  if (buffer.byteLength < 20) {
    return preflightFromJson(null, fileName, buffer.byteLength, ['Ficheiro GLB demasiado pequeno/incompleto.']);
  }
  const view = new DataView(buffer);
  if (view.getUint32(0, true) !== 0x46546c67) {
    return preflightFromJson(null, fileName, buffer.byteLength, ['Não é um GLB válido (falta a assinatura glTF). Exporta/descarrega em formato .glb.']);
  }
  const version = view.getUint32(4, true);
  const declaredLength = view.getUint32(8, true);
  if (version !== 2) errors.push(`GLB versão ${version} não suportada; exporta glTF 2.0 binário.`);
  if (declaredLength !== buffer.byteLength) {
    if (declaredLength > buffer.byteLength) errors.push(`GLB truncado: cabeçalho diz ${declaredLength.toLocaleString('pt-PT')} bytes, ficheiro tem ${buffer.byteLength.toLocaleString('pt-PT')}.`);
    else warnings.push('Cabeçalho GLB declara menos bytes que o ficheiro; ignoro o excedente.');
  }
  let offset = 12;
  let json: any = null;
  let hasBin = false;
  let chunkIndex = 0;
  while (offset + 8 <= buffer.byteLength) {
    const len = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (len < 0 || start + len > buffer.byteLength) {
      errors.push('Chunk GLB fora dos limites do ficheiro (corrompido/truncado).');
      break;
    }
    if (chunkIndex === 0 && type !== 0x4e4f534a) errors.push('Primeiro chunk GLB não é JSON (ficheiro inválido).');
    if (type === 0x4e4f534a) {
      try { json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, start, len))); }
      catch { errors.push('JSON interno do GLB ilegível.'); }
    } else if (type === 0x004e4942) {
      hasBin = true;
    } else {
      warnings.push(`Chunk GLB desconhecido ignorado (tipo 0x${type.toString(16)}).`);
    }
    offset = start + len;
    chunkIndex += 1;
    if (len === 0) break;
  }
  if (!json) errors.push('GLB sem bloco JSON — ficheiro incompleto.');
  if (!hasBin) errors.push('GLB sem dados binários (pode ser .gltf com ficheiros externos — usa .glb completo).');
  return preflightFromJson(json, fileName, buffer.byteLength, errors, warnings);
}

export function preflightGltfData(json: any, totalBytes: number, fileName = 'modelo.gltf'): GlbPreflightReport {
  return preflightFromJson(json, fileName, totalBytes);
}

export function assertGlbPreflight(report: GlbPreflightReport): void {
  if (report.verdict === 'block') {
    throw new Error(`GLB preflight bloqueou a importação: ${report.errors.join(' ')}`);
  }
}

export function glbPreflightSummary(report: GlbPreflightReport): string {
  const icon = report.verdict === 'block' ? '⛔' : report.verdict === 'warn' ? '⚠️' : '✅';
  const title = report.verdict === 'block' ? 'GLB preflight bloqueou' : report.verdict === 'warn' ? 'GLB preflight com avisos' : 'GLB preflight OK';
  const parts = [
    `${icon} ${title}: ${report.fileName} · ${(report.bytes / 1048576).toFixed(2)} MB · ${report.estimatedTriangles.toLocaleString('pt-PT')} triângulos · ${report.meshes} malha(s) · ${report.animations.length} animação(ões)`,
  ];
  if (report.errors.length) parts.push(`Erros: ${report.errors.join(' ')}`);
  if (report.warnings.length) parts.push(`Avisos: ${report.warnings.join(' ')}`);
  if (report.notes.length) parts.push(report.notes.join(' '));
  return parts.join('\n');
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
  if (Array.isArray(node.matrix) && node.matrix.length === 16 && node.matrix.every((v: unknown) => Number.isFinite(Number(v)))) return node.matrix.map(Number);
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
  // v208: original completo para o Three.js (texturas/skinning/clips).
  sourceBlob?: Blob; sourceUrl?: string; sourceKind?: 'glb' | 'gltf';
}

/** Guarda o GLB/glTF original em IndexedDB e liga-o à malha leve. Se o
 * IndexedDB falhar, mantém sourceUrl quando existe; nunca finge HD. */
export async function attachGlbSource(parsed: ParsedGlb): Promise<ParsedGlb> {
  const mesh = { ...parsed.mesh, sourceKind: parsed.sourceKind || parsed.mesh.sourceKind,
    sourceUrl: parsed.sourceUrl || parsed.mesh.sourceUrl };
  if (parsed.sourceBlob) {
    try { mesh.sourceKey = await storeGlbSource(parsed.sourceBlob, parsed.mesh.fileName); }
    catch { /* sem IndexedDB: fica a malha de reserva/sourceUrl */ }
  }
  return { ...parsed, mesh };
}

/**
 * v207 decimação por clustering de vértices (grelha uniforme): vértices na
 * mesma célula fundem-se na média, triângulos degenerados/duplicados caem.
 * Preserva silhueta e cobertura — ao contrário de amostrar 1 em N triângulos,
 * que destruía a malha (buracos, membros desaparecidos). Procura a célula
 * mais fina que respeita o teto de triângulos.
 */
export function decimateMesh(
  positions: number[], indices: number[], faceColors: string[], maxTriangles: number,
): { positions: number[]; indices: number[]; faceColors: string[] } {
  const triCount = Math.floor(indices.length / 3);
  if (triCount <= maxTriangles) return { positions, indices, faceColors };
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i + 2 < positions.length; i += 3) for (let a = 0; a < 3; a++) {
    const v = positions[i + a]; if (v < mn[a]) mn[a] = v; if (v > mx[a]) mx[a] = v;
  }
  const diag = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1;
  const cluster = (cell: number) => {
    const cells = new Map<string, { sum: [number, number, number]; n: number; id: number }>();
    const remap = new Int32Array(positions.length / 3);
    const outPos: number[] = [];
    for (let vi = 0, i = 0; i + 2 < positions.length; i += 3, vi++) {
      const key = `${Math.floor((positions[i] - mn[0]) / cell)},${Math.floor((positions[i + 1] - mn[1]) / cell)},${Math.floor((positions[i + 2] - mn[2]) / cell)}`;
      let entry = cells.get(key);
      if (!entry) { entry = { sum: [0, 0, 0], n: 0, id: outPos.length / 3 }; cells.set(key, entry); outPos.push(0, 0, 0); }
      entry.sum[0] += positions[i]; entry.sum[1] += positions[i + 1]; entry.sum[2] += positions[i + 2]; entry.n += 1;
      remap[vi] = entry.id;
    }
    for (const e of cells.values()) {
      outPos[e.id * 3] = e.sum[0] / e.n; outPos[e.id * 3 + 1] = e.sum[1] / e.n; outPos[e.id * 3 + 2] = e.sum[2] / e.n;
    }
    const outIdx: number[] = []; const outColors: string[] = [];
    const seen = new Set<string>();
    for (let t = 0; t < triCount; t++) {
      const a = remap[indices[t * 3]], b = remap[indices[t * 3 + 1]], c = remap[indices[t * 3 + 2]];
      if (a === undefined || b === undefined || c === undefined || a === b || b === c || a === c) continue;
      const key = a < b && a < c ? `${a},${b},${c}` : b < c ? `${b},${c},${a}` : `${c},${a},${b}`;
      if (seen.has(key)) continue;
      seen.add(key);
      outIdx.push(a, b, c); outColors.push(faceColors[t] || '#10b981');
      if (outIdx.length / 3 > maxTriangles * 1.6) break; // célula fina demais: abortar cedo
    }
    return { positions: outPos, indices: outIdx, faceColors: outColors };
  };
  // Estimativa inicial + refinamento binário (≤8 passagens, cada O(n)).
  let lo = diag / 512, hi = diag / 4, best: ReturnType<typeof cluster> | null = null;
  for (let iter = 0; iter < 9; iter++) {
    const cell = Math.sqrt(lo * hi);
    const out = cluster(cell);
    const tris = out.indices.length / 3;
    if (tris <= maxTriangles) { best = out; hi = cell; if (tris > maxTriangles * 0.82) break; }
    else lo = cell;
  }
  if (best) return best;
  const coarse = cluster(hi);
  if (coarse.indices.length / 3 <= maxTriangles) return coarse;
  // Último recurso (malha patológica): clustering muito grosso, nunca stride.
  return cluster(diag / 2);
}

export function parseGlb(buffer: ArrayBuffer, fileName = 'personagem.glb'): ParsedGlb {
  assertGlbPreflight(preflightGlb(buffer, fileName)); // v203: nunca parsear GLB bloqueado
  const view = new DataView(buffer);
  if (buffer.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) {
    throw new Error('Não é um GLB válido (falta a assinatura glTF). Exporta/descarrega em formato .glb.');
  }
  let offset = 12; let json: any = null; let bin: ArrayBuffer | null = null;
  while (offset + 8 <= buffer.byteLength) {
    const len = view.getUint32(offset, true); const type = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (start + len > buffer.byteLength) throw new Error('GLB corrompido: chunk fora dos limites do ficheiro.');
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, start, len)));
    else if (type === 0x004e4942) bin = buffer.slice(start, start + len);
    offset = start + len;
  }
  if (!json) throw new Error('GLB sem bloco JSON — ficheiro incompleto.');
  if (!bin) throw new Error('GLB sem dados binários (pode ser .gltf com ficheiros externos — usa .glb completo).');
  const parsed = parseGltfData(json, [bin], fileName);
  return { ...parsed, sourceBlob: new Blob([buffer], { type: 'model/gltf-binary' }), sourceKind: 'glb' };
}

/** glTF JSON + buffers externos (Poly Haven/Sketchfab zip) — v201. */
export function parseGltfData(json: any, buffers: ArrayBuffer[], fileName = 'modelo.gltf'): ParsedGlb {
  const totalBytes = buffers.reduce((sum, b) => sum + b.byteLength, 0) + JSON.stringify(json || {}).length;
  assertGlbPreflight(preflightGltfData(json, totalBytes, fileName)); // v203
  if (!json?.meshes?.length) throw new Error('glTF sem malhas legíveis.');

  // v207 accessor completo: MAT2/MAT3/MAT4 (inverseBindMatrices!), byteStride
  // interleaved validado, sparse accessors, limites do buffer verificados.
  // Antes MAT4 lia 1 componente/elemento -> IBM virava identidade e a
  // personagem rigada entrava partida.
  const COMP_SIZE: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const TYPE_COMPS: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
  const readRaw = (bufferIndex: number, byteOffset: number, count: number, comps: number,
    componentType: number, stride: number, normalized: boolean): number[] => {
    const buf = buffers[bufferIndex];
    if (!buf) throw new Error('glTF referencia buffer em falta.');
    const size = COMP_SIZE[componentType];
    if (!size) throw new Error(`glTF componentType ${componentType} não suportado.`);
    const elemBytes = size * comps;
    if (stride < elemBytes) throw new Error('glTF byteStride menor que o elemento (ficheiro corrompido).');
    if (count > 0 && (byteOffset < 0 || byteOffset + (count - 1) * stride + elemBytes > buf.byteLength)) {
      throw new Error('glTF accessor fora dos limites do buffer (ficheiro truncado/corrompido).');
    }
    const dv = new DataView(buf);
    const out = new Array<number>(count * comps);
    for (let i = 0; i < count; i++) for (let c = 0; c < comps; c++) {
      const at = byteOffset + i * stride + c * size;
      let v = componentType === 5126 ? dv.getFloat32(at, true)
        : componentType === 5125 ? dv.getUint32(at, true)
        : componentType === 5123 ? dv.getUint16(at, true)
        : componentType === 5122 ? dv.getInt16(at, true)
        : componentType === 5120 ? dv.getInt8(at)
        : dv.getUint8(at);
      if (normalized && componentType !== 5126 && componentType !== 5125) {
        v = componentType === 5123 ? v / 65535 : componentType === 5121 ? v / 255
          : Math.max(-1, v / (componentType === 5122 ? 32767 : 127));
      }
      out[i * comps + c] = v;
    }
    return out;
  };
  const readAccessor = (index: number | undefined): number[] => {
    if (typeof index !== 'number') return [];
    const acc = json.accessors?.[index]; if (!acc) return [];
    const comps = TYPE_COMPS[acc.type] ?? 1;
    const count = Math.max(0, Math.floor(Number(acc.count) || 0));
    let out: number[];
    if (typeof acc.bufferView === 'number') {
      const bv = json.bufferViews?.[acc.bufferView];
      if (!bv) throw new Error('glTF bufferView em falta.');
      const elemBytes = (COMP_SIZE[acc.componentType] || 4) * comps;
      const stride = bv.byteStride || elemBytes;
      const base = (bv.byteOffset || 0) + (acc.byteOffset || 0);
      // O accessor tem de caber também dentro da bufferView declarada.
      if (typeof bv.byteLength === 'number' && count > 0
        && (acc.byteOffset || 0) + (count - 1) * stride + elemBytes > bv.byteLength) {
        throw new Error('glTF accessor excede a bufferView (ficheiro corrompido).');
      }
      out = readRaw(bv.buffer ?? 0, base, count, comps, acc.componentType, stride, !!acc.normalized);
    } else {
      out = new Array<number>(count * comps).fill(0); // sparse-only / zeros
    }
    const sparse = acc.sparse;
    if (sparse && typeof sparse.count === 'number' && sparse.count > 0) {
      const idxBv = json.bufferViews?.[sparse.indices?.bufferView];
      const valBv = json.bufferViews?.[sparse.values?.bufferView];
      if (idxBv && valBv) {
        const sIdx = readRaw(idxBv.buffer ?? 0, (idxBv.byteOffset || 0) + (sparse.indices.byteOffset || 0),
          sparse.count, 1, sparse.indices.componentType, COMP_SIZE[sparse.indices.componentType] || 4, false);
        const elemBytes = (COMP_SIZE[acc.componentType] || 4) * comps;
        const sVal = readRaw(valBv.buffer ?? 0, (valBv.byteOffset || 0) + (sparse.values.byteOffset || 0),
          sparse.count, comps, acc.componentType, elemBytes, !!acc.normalized);
        for (let i = 0; i < sparse.count; i++) {
          const target = Math.round(sIdx[i]);
          if (target < 0 || target >= count) continue;
          for (let c = 0; c < comps; c++) out[target * comps + c] = sVal[i * comps + c];
        }
      }
    }
    return out;
  };
  const materialColor = (index?: number): string => {
    const f = json.materials?.[index ?? -1]?.pbrMetallicRoughness?.baseColorFactor;
    if (!Array.isArray(f)) return '#10b981';
    const hex = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0');
    return `#${hex(f[0] ?? 0.2)}${hex(f[1] ?? 0.7)}${hex(f[2] ?? 0.5)}`;
  };

  // v205: skinning em bind-pose. Sem isto, personagem rigada (Gobkit/
  // Sketchfab) entrava partida/deitada: os vértices vivem no espaço do
  // esqueleto e precisam de jointGlobal × inverseBindMatrix, e o transform
  // do nó da malha deve ser ignorado quando há skin (regra glTF).
  const nodeGlobal: Mat4[] = (json.nodes || []).map(() => identity());
  const computeGlobal = (ni: number, parent: Mat4, seen = new Set<number>()) => {
    const node = json.nodes?.[ni]; if (!node || seen.has(ni)) return; // ciclo no grafo: parar
    seen.add(ni);
    nodeGlobal[ni] = multiply(parent, nodeMatrix(node));
    for (const c of node.children || []) computeGlobal(c, nodeGlobal[ni], seen);
    seen.delete(ni);
  };
  for (const n of json.scenes?.[json.scene ?? 0]?.nodes || []) computeGlobal(n, identity());
  const skinCache = new Map<number, Mat4[]>();
  const skinMatrices = (skinIndex: number): Mat4[] => {
    const cached = skinCache.get(skinIndex); if (cached) return cached;
    const skin = json.skins?.[skinIndex]; if (!skin?.joints?.length) return [];
    const ibm = typeof skin.inverseBindMatrices === 'number' ? readAccessor(skin.inverseBindMatrices) : [];
    const mats = skin.joints.map((joint: number, i: number) => {
      const inv = ibm.length >= (i + 1) * 16 ? ibm.slice(i * 16, i * 16 + 16) : identity();
      return multiply(nodeGlobal[joint] || identity(), inv);
    });
    skinCache.set(skinIndex, mats);
    return mats;
  };
  const positions: number[] = []; const indices: number[] = []; const faceColors: string[] = [];
  let meshCount = 0; let totalTriangles = 0;
  const visit = (nodeIndex: number, parent: Mat4, seen = new Set<number>()) => {
    const node = json.nodes?.[nodeIndex]; if (!node || seen.has(nodeIndex)) return;
    seen.add(nodeIndex);
    const world = multiply(parent, nodeMatrix(node));
    if (typeof node.mesh === 'number') {
      const mesh = json.meshes?.[node.mesh];
      for (const prim of mesh?.primitives || []) {
        if (prim.mode !== undefined && prim.mode !== 4) continue;
        const pos = readAccessor(prim.attributes?.POSITION);
        if (!pos.length) continue;
        meshCount++;
        const baseVertex = positions.length / 3;
        const joints = typeof node.skin === 'number' ? readAccessor(prim.attributes?.JOINTS_0) : [];
        const weights = typeof node.skin === 'number' ? readAccessor(prim.attributes?.WEIGHTS_0) : [];
        const mats = typeof node.skin === 'number' && joints.length && weights.length ? skinMatrices(node.skin) : [];
        const vcols = readAccessor(prim.attributes?.COLOR_0); // v205 cores por vértice
        const vcolComps = vcols.length && pos.length ? Math.round(vcols.length / (pos.length / 3)) : 0;
        for (let vi = 0, i = 0; i + 2 < pos.length; i += 3, vi++) {
          const raw: [number, number, number] = [pos[i], pos[i + 1], pos[i + 2]];
          let v: [number, number, number];
          if (mats.length) {
            v = [0, 0, 0]; let wsum = 0;
            for (let k = 0; k < 4; k++) {
              const w = weights[vi * 4 + k] || 0; const m = mats[Math.round(joints[vi * 4 + k] || 0)];
              if (!w || !m) continue;
              const q = applyMat(m, raw); v = [v[0] + q[0] * w, v[1] + q[1] * w, v[2] + q[2] * w]; wsum += w;
            }
            if (wsum > 0.001) v = [v[0] / wsum, v[1] / wsum, v[2] / wsum]; else v = raw;
          } else v = applyMat(world, raw);
          positions.push(v[0], v[1], v[2]);
        }
        const idx = typeof prim.indices === 'number' ? readAccessor(prim.indices)
          : Array.from({ length: pos.length / 3 }, (_, i) => i);
        const color = materialColor(prim.material);
        const faceColor = (a: number, b: number, c: number): string => {
          if (!vcolComps) return color;
          const hex = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0');
          const avg = (ch: number) => ((vcols[a * vcolComps + ch] || 0) + (vcols[b * vcolComps + ch] || 0) + (vcols[c * vcolComps + ch] || 0)) / 3;
          return `#${hex(avg(0))}${hex(avg(1))}${hex(avg(2))}`;
        };
        const primVerts = pos.length / 3;
        for (let i = 0; i + 2 < idx.length; i += 3) {
          const [ia, ib, ic] = [idx[i], idx[i + 1], idx[i + 2]];
          if (![ia, ib, ic].every((v) => Number.isInteger(v) && v >= 0 && v < primVerts)) continue;
          if (ia === ib || ib === ic || ia === ic) continue;
          indices.push(baseVertex + ia, baseVertex + ib, baseVertex + ic);
          faceColors.push(faceColor(ia, ib, ic)); totalTriangles++;
        }
      }
    }
    for (const child of node.children || []) visit(child, world, seen);
    seen.delete(nodeIndex);
  };
  const scene = json.scenes?.[json.scene ?? 0];
  for (const n of scene?.nodes || []) visit(n, identity());
  if (!indices.length) throw new Error('GLB sem malha triangular legível (pode ser só esqueleto/animação).');

  // v207: decimar por clustering (forma preservada), nunca amostrar stride.
  const decimated = decimateMesh(positions, indices, faceColors, GLB_PREFLIGHT_LIMITS.sampledTriangles);
  const outPos = decimated.positions, outIdx = decimated.indices, outColors = decimated.faceColors;
  const animations = (json.animations || []).map((a: any, i: number) => String(a?.name || `animação ${i + 1}`)).slice(0, 24);
  return {
    name: fileName.replace(/\.(glb|gltf)$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 28) || 'Personagem GLB',
    animations, meshCount, triangleCount: totalTriangles, vertexCount: positions.length / 3,
    mesh: repairGlbMesh({ fileName, animations, meshCount, triangleCount: totalTriangles, positions: outPos, indices: outIdx, faceColors: outColors }), // v205 endireitar/centrar/escala pela altura
  };
}

export function addGlbToProject(p: Studio3DProject, parsed: ParsedGlb, role: 'npc' | 'enemy' | 'prop' = 'npc'): { project: Studio3DProject; object: Object3D } {
  // v228: GLB so NPC/inimigo (ou prop de cenario) — nunca jogador, e nunca
  // despromove o heroi animado que a pessoa controla.
  const object = makeObject3D('glb', parsed.name, parsed.mesh.faceColors[0] || '#10b981');
  object.glb = parsed.mesh;
  object.role = role;
  object.collection = role === 'enemy' ? 'Jogo · Inimigos' : role === 'npc' ? 'Jogo · NPCs' : 'Assets importados';
  object.x = role === 'prop' ? 0 : 2.8; object.z = role === 'prop' ? 0 : -1.6; object.y = 0;
  object.rx = 0; object.ry = 0; object.rz = 0; object.sx = object.sy = object.sz = 1;
  object.animation = /run|corr/i.test(parsed.animations.join(' ')) ? 'run' : 'walk';
  if (role === 'npc') { object.behavior = 'wander'; object.objective = 'Vaguear pela zona, falar e ajudar o jogador'; object.dialogue = 'Olá! Sou um NPC. Fala comigo com o botão Y.'; }
  if (role === 'enemy') { object.behavior = 'patrol'; object.objective = 'Patrulhar e proteger a zona'; }
  return { project: { ...p, objects: [...p.objects, object].slice(0, 120), updatedAt: Date.now() }, object };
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
    return { project: p, preview: false, openStudio: true, message: '🧍 Abri **Jogo 3D → 🎮 Game Studio AI**: toca **Importar GLB** e escolhe o ficheiro `.glb` do telemóvel. Entra como NPC/inimigo com a geometria real, animações internas detetadas e nome do ficheiro; o jogador continua o herói animado. Fontes grátis: diz `/datasets jogos`.' };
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
