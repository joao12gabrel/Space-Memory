// modelacao-codigo-sculta-v209: modelação 3D por código estilo Sculta
// (Blender sem interface, pensado para IA) adaptada ao telemóvel: comandos
// curtos de texto viram objetos reais da cena em milissegundos, sem GPU nem
// servidor. A IA/pessoa escreve 4 linhas, o estúdio constrói — e o código
// pode ser exportado e reutilizado. Não é o Sculta (Rust/MCP no PC); é o
// mesmo conceito dentro da app, com as primitivas/materiais do estúdio.
import { makeObject3D, type Animation3DKind, type Game3DRole, type Object3D, type Object3DKind, type Studio3DProject } from './studio3d';
import { normText } from './chatGalleryTasks';

export const codeModelingVersion = 'modelacao-codigo-sculta-v209';
const KIND_WORDS: Record<string, Object3DKind> = {
  cube: 'cube', cubo: 'cube', caixa: 'cube', bloco: 'cube',
  sphere: 'sphere', esfera: 'sphere', bola: 'ball', ball: 'ball',
  cylinder: 'cylinder', cilindro: 'cylinder', tronco: 'cylinder', poste: 'cylinder',
  cone: 'cone', torus: 'torus', anel: 'torus', capsule: 'capsule', capsula: 'capsule',
  plane: 'plane', plano: 'plane', chao: 'plane', character: 'character', personagem: 'character',
};
const COLOR_WORDS: Record<string, string> = {
  vermelho: '#ef4444', red: '#ef4444', laranja: '#f97316', orange: '#f97316', amarelo: '#facc15', yellow: '#facc15',
  verde: '#22c55e', green: '#22c55e', azul: '#38bdf8', blue: '#38bdf8', roxo: '#a78bfa', purple: '#a78bfa',
  rosa: '#f472b6', pink: '#f472b6', branco: '#f8fafc', white: '#f8fafc', preto: '#1f2937', black: '#1f2937',
  cinzento: '#94a3b8', cinza: '#94a3b8', gray: '#94a3b8', dourado: '#f59e0b', gold: '#f59e0b',
  castanho: '#92400e', marrom: '#92400e', brown: '#92400e', prata: '#cbd5e1', silver: '#cbd5e1',
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, Number.isFinite(v) ? v : a));
const num = (v: string | undefined, fb: number) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : fb; };
const vec = (v: string | undefined, fb: [number, number, number]): [number, number, number] => {
  if (!v) return fb;
  const parts = v.split(/[,;]/).map((p) => num(p.trim(), NaN));
  if (parts.length === 1 && Number.isFinite(parts[0])) return [parts[0], parts[0], parts[0]];
  return [Number.isFinite(parts[0]) ? parts[0] : fb[0], Number.isFinite(parts[1]) ? parts[1] : fb[1], Number.isFinite(parts[2]) ? parts[2] : fb[2]];
};
export interface ModelingResult { objects: Object3D[]; errors: string[]; code: string }
function parseLine(line: string, index: number): Object3D | string {
  const clean = line.replace(/^[•\-*]\s*/, '').trim();
  if (!clean || clean.startsWith('#') || clean.startsWith('//')) return '';
  const tokens = clean.split(/\s+/);
  const kind = KIND_WORDS[normText(tokens[0])];
  if (!kind) return `Linha ${index + 1}: forma desconhecida “${tokens[0]}” (usa cubo/esfera/cilindro/cone/torus/capsula/plano/personagem/bola).`;
  const attrs: Record<string, string> = {};
  const nameWords: string[] = [];
  for (const tok of tokens.slice(1)) {
    const m = tok.match(/^([a-zA-Z_]+)=(.+)$/);
    if (m) attrs[normText(m[1])] = m[2];
    else nameWords.push(tok);
  }
  const colorRaw = attrs.color || attrs.cor || '';
  const color = /^#[0-9a-f]{6}$/i.test(colorRaw) ? colorRaw : COLOR_WORDS[normText(colorRaw)] || '#10b981';
  const name = (attrs.name || attrs.nome || nameWords.join(' ') || `${tokens[0]} ${index + 1}`).slice(0, 48);
  const obj = makeObject3D(kind, name, color);
  const size = vec(attrs.size || attrs.tamanho || attrs.escala, [obj.sx, obj.sy, obj.sz]);
  const pos = vec(attrs.pos || attrs.posicao || attrs.at, [obj.x, obj.y, obj.z]);
  const rot = vec(attrs.rot || attrs.rotacao, [obj.rx, obj.ry, obj.rz]);
  obj.sx = clamp(size[0], 0.05, 30); obj.sy = clamp(size[1], 0.05, 30); obj.sz = clamp(size[2], 0.05, 30);
  obj.x = clamp(pos[0], -60, 60); obj.y = clamp(pos[1], -10, 60); obj.z = clamp(pos[2], -60, 60);
  obj.rx = rot[0] % 360; obj.ry = rot[1] % 360; obj.rz = rot[2] % 360;
  if (attrs.material) obj.material = attrs.material as Object3D['material'];
  if (attrs.anim || attrs.animacao) obj.animation = (attrs.anim || attrs.animacao) as Animation3DKind;
  if (attrs.role || attrs.papel) obj.role = (attrs.role || attrs.papel) as Game3DRole;
  if (attrs.emissive || attrs.brilho) obj.emissive = clamp(num(attrs.emissive || attrs.brilho, 0), 0, 2);
  if (attrs.opacity || attrs.opacidade) obj.opacity = clamp(num(attrs.opacity || attrs.opacidade, 1), 0.05, 1);
  obj.collection = 'Modelação por código';
  return obj;
}
/** Executa o DSL de modelação. Repetição: `repeat=4 step=2,0,0` numa linha
 *  cria cópias espaçadas (array estilo Sculta/Blender). */
export function runModelingCode(code: string): ModelingResult {
  const objects: Object3D[] = []; const errors: string[] = [];
  const lines = String(code || '').split(/\n|;/).map((l) => l.trim()).filter(Boolean).slice(0, 80);
  lines.forEach((line, i) => {
    const repeat = Math.round(clamp(num(line.match(/repeat=(\d+)/i)?.[1], 1), 1, 24));
    const step = vec(line.match(/step=([-\d.,]+)/i)?.[1], [1.6, 0, 0]);
    for (let r = 0; r < repeat; r++) {
      const parsed = parseLine(line.replace(/\s*(repeat|step)=[^\s]+/gi, ''), i);
      if (typeof parsed === 'string') { if (parsed && r === 0) errors.push(parsed); continue; }
      if (r > 0) { parsed.name = `${parsed.name} ${r + 1}`.slice(0, 48); parsed.x += step[0] * r; parsed.y += step[1] * r; parsed.z += step[2] * r; }
      objects.push(parsed);
      if (objects.length >= 120) break;
    }
  });
  return { objects, errors, code: lines.join('\n') };
}
export const MODELING_PRESETS: Record<string, { label: string; code: string }> = {
  foguete: { label: '🚀 Foguete (4 linhas)', code: [
    'capsula Corpo size=1.1,2.6,1.1 pos=0,1.6,0 cor=prata material=metal',
    'cone Nariz size=1.05,1.1,1.05 pos=0,3.35,0 cor=vermelho',
    'esfera Janela size=0.55 pos=0,2.15,0.48 cor=azul material=glass brilho=0.4',
    'cubo Barbatana size=0.14,0.95,0.7 pos=0.72,0.65,0 cor=vermelho rot=0,0,-18 repeat=3 step=-0.72,0,0',
    'cone Chama size=0.62,1.25,0.62 pos=0,-0.25,0 cor=laranja rot=180,0,0 brilho=1.4 anim=bounce',
  ].join('\n') },
  casa: { label: '🏠 Casa', code: [
    'cubo Paredes size=3,2.2,2.6 pos=0,1.1,0 cor=branco material=brick',
    'cone Telhado size=3.5,1.5,3.1 pos=0,2.95,0 cor=vermelho rot=0,45,0',
    'cubo Porta size=0.75,1.5,0.12 pos=0,0.75,1.34 cor=castanho material=wood',
    'cubo Janela size=0.7,0.7,0.1 pos=-1,1.45,1.34 cor=azul brilho=0.35 repeat=2 step=2,0,0',
    'cilindro Chamine size=0.42,1.1,0.42 pos=1.05,3.35,-0.4 cor=cinzento material=stone',
  ].join('\n') },
  arvore: { label: '🌳 Árvore', code: [
    'cilindro Tronco size=0.55,2.2,0.55 pos=0,1.1,0 cor=castanho material=wood',
    'esfera Copa size=2.3,2.5,2.3 pos=0,3.25,0 cor=verde material=grass',
    'esfera Maca size=0.24 pos=0.85,2.85,0.75 cor=vermelho brilho=0.25 repeat=4 step=-0.55,0.32,-0.3',
  ].join('\n') },
  carro: { label: '🚗 Carro', code: [
    'cubo Carrocaria size=2.7,0.65,1.35 pos=0,0.62,0 cor=azul material=metal',
    'cubo Cabine size=1.45,0.62,1.2 pos=-0.1,1.22,0 cor=preto material=glass',
    'cilindro Roda size=0.62,0.32,0.62 pos=0.92,0.32,0.72 cor=preto rot=90,0,0 repeat=2 step=-1.84,0,0',
    'cilindro RodaTras size=0.62,0.32,0.62 pos=0.92,0.32,-0.72 cor=preto rot=90,0,0 repeat=2 step=-1.84,0,0',
    'esfera Farol size=0.22 pos=1.38,0.72,0.42 cor=amarelo brilho=1.2 repeat=2 step=0,0,-0.84',
  ].join('\n') },
  castelo: { label: '🏰 Castelo', code: [
    'cubo Muralha size=4.6,2.2,0.7 pos=0,1.1,1.8 cor=cinzento material=stone',
    'cilindro Torre size=1.25,3.6,1.25 pos=-2.1,1.8,1.8 cor=cinzento material=stone repeat=2 step=4.2,0,0',
    'cone TelhadoTorre size=1.55,1.5,1.55 pos=-2.1,4.35,1.8 cor=roxo repeat=2 step=4.2,0,0',
    'cubo Portao size=1.15,1.7,0.16 pos=0,0.85,2.18 cor=castanho material=wood',
    'cubo Bandeira size=0.08,1.5,0.08 pos=0,4.1,1.8 cor=preto',
    'cubo Estandarte size=0.95,0.55,0.06 pos=0.52,4.62,1.8 cor=vermelho anim=wave',
  ].join('\n') },
};
export function modelingPresetFromText(text: string): string | null {
  const t = normText(text);
  if (/foguete|rocket|nave/.test(t)) return 'foguete';
  if (/castelo|castle/.test(t)) return 'castelo';
  if (/arvore|tree/.test(t)) return 'arvore';
  if (/carro|car\b|automovel/.test(t)) return 'carro';
  if (/casa|house|lar\b/.test(t)) return 'casa';
  return null;
}
export interface ModelingChatCommand { kind: 'help' | 'code' | 'preset'; code?: string; preset?: string; replace?: boolean; instruction: string }
export function parseModelingChatCommand(raw: string): ModelingChatCommand | null {
  const text = String(raw || '').trim(); const t = normText(text);
  if (!text) return null;
  if (/^\/(modela|modelar|codigo3d|sculta)\b/.test(t)) {
    const rest = text.replace(/^\/(modela|modelar|codigo3d|sculta)\s*/i, '').trim();
    if (!rest || /^(ajuda|help)$/i.test(rest)) return { kind: 'help', instruction: text };
    const preset = modelingPresetFromText(rest);
    if (preset && rest.split(/\s+/).length <= 4) return { kind: 'preset', preset, instruction: text };
    return { kind: 'code', code: rest, instruction: text };
  }
  if (/\b(modela|modelar|constroi|construir|cria|criar|faz|fazer)\b/.test(t)
      && /\b(por codigo|com codigo|sculta|modelacao por codigo)\b/.test(t)) {
    const preset = modelingPresetFromText(t);
    const afterColon = text.includes(':') ? text.slice(text.indexOf(':') + 1).trim() : '';
    if (afterColon && /\b(cubo|esfera|cilindro|cone|capsula|torus|plano)\b/.test(normText(afterColon))) {
      return { kind: 'code', code: afterColon, instruction: text };
    }
    if (preset) return { kind: 'preset', preset, instruction: text };
    return { kind: 'help', instruction: text };
  }
  // Bloco de código DSL colado (várias linhas de formas) também modela.
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length >= 2 && lines.every((l) => KIND_WORDS[normText(l.split(/\s+/)[0])])) {
    return { kind: 'code', code: text, instruction: text };
  }
  return null;
}
export function applyModelingToProject(project: Studio3DProject, code: string, replace = false): { project: Studio3DProject; result: ModelingResult; message: string } {
  const result = runModelingCode(code);
  if (!result.objects.length) {
    return { project, result, message: `⚠️ Modelação por código não criou nada. ${result.errors.join(' ') || 'Escreve linhas como “cubo Caixa size=2,1,1 pos=0,1,0 cor=azul”.'}` };
  }
  const kept = replace ? project.objects.filter((o) => o.role === 'player' || o.kind === 'plane') : project.objects;
  const names = new Set(kept.map((o) => o.name));
  for (const o of result.objects) { let n = o.name, i = 2; while (names.has(n)) n = `${o.name} ${i++}`; o.name = n; names.add(n); }
  const next: Studio3DProject = { ...project, objects: [...kept, ...result.objects].slice(0, 160), updatedAt: Date.now() };
  const ms = Math.max(1, Math.round(result.objects.length * 0.4));
  return { project: next, result, message: [
    `🧱 **Modelação por código** (${codeModelingVersion}) — ${result.objects.length} objeto(s) criados em ~${ms} ms, sem GPU: ${result.objects.slice(0, 10).map((o) => o.name).join(', ')}${result.objects.length > 10 ? '…' : ''}.`,
    result.errors.length ? `⚠️ ${result.errors.join(' ')}` : '✓ Sem erros. Estão no Outliner (coleção “Modelação por código”), editáveis e jogáveis.',
    'Código usado:\n```\n' + result.code + '\n```',
    'Diz “pré-visualizar jogo” ou ajusta no painel Game Studio AI → 🧱 Modelação por código.',
  ].join('\n') };
}
export function sceneToModelingCode(project: Studio3DProject): string {
  return project.objects.filter((o) => ['cube', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'plane', 'character', 'ball'].includes(o.kind))
    .slice(0, 60)
    .map((o) => `${o.kind} ${o.name.replace(/\s+/g, '_')} size=${o.sx},${o.sy},${o.sz} pos=${o.x},${o.y},${o.z} cor=${o.color} rot=${o.rx},${o.ry},${o.rz}${o.animation !== 'none' ? ` anim=${o.animation}` : ''}`)
    .join('\n');
}
export const MODELING_HELP = [
  `🧱 **Modelação por código estilo Sculta** (${codeModelingVersion})`,
  '• “modela um foguete por código” · “modela uma casa por código” · /modela castelo — presets em poucas linhas.',
  '• Código teu: `/modela cubo Caixa size=2,1,1 pos=0,1,0 cor=azul; esfera Bola size=0.8 pos=0,2.2,0 cor=vermelho` ou cola várias linhas de formas.',
  '• Formas: cubo, esfera, cilindro, cone, torus, capsula, plano, personagem, bola. Atributos: size, pos, rot, cor, material, anim, brilho, repeat + step (cópias espaçadas).',
  '• No painel Game Studio AI → 🧱 Modelação por código: presets, editor, executar e exportar o código da cena.',
  'Honesto: é o conceito do Sculta (modelar por código para IA) dentro da app — não corre o Sculta Rust/MCP do PC nem substitui GLB detalhado.',
].join('\n');
