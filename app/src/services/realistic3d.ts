// motor-realista-webgl-godot-v202: modo realista estilo Godot/Blender leve
// para telemóvel. Pesquisa aplicada: Godot usa renderer Mobile (Vulkan) ou
// Compatibility (OpenGL ES/WebGL) para telemóveis; no browser o equivalente
// leve é WebGL com DPR limitado, poucos draw calls (geometria fundida),
// terreno suave com normais, luz direcional + ambiente, fog e tonemapping.
// Honesto: não é o Godot/Blender completo — é um motor WebGL próprio, e o
// export Godot gera projeto para abrir/continuar no Godot (Android/PC).
import { normText } from './chatGalleryTasks';
import type { Studio3DProject } from './studio3d';

export const realistic3dVersion = 'motor-realista-webgl-godot-v202';
export type RenderMode3D = 'voxel' | 'realistic';
export type Quality3D = 'leve' | 'realista' | 'ultra';
export const RENDER_MODE_KEY = 'sm_render_mode_v202';
export const QUALITY_KEY = 'sm_render_quality_v202';

export interface QualityProfile { id: Quality3D; label: string; grid: number; trees: number; dpr: number; fog: number; hint: string }
export const QUALITY_PROFILES: QualityProfile[] = [
  { id: 'leve', label: 'Leve', grid: 52, trees: 70, dpr: 1.25, fog: 34, hint: 'telemóvel fraco / bateria' },
  { id: 'realista', label: 'Realista', grid: 84, trees: 150, dpr: 1.75, fog: 48, hint: 'equilíbrio recomendado' },
  { id: 'ultra', label: 'Ultra telemóvel', grid: 116, trees: 260, dpr: 2, fog: 62, hint: 'mais detalhe, mais pesado' },
];
export const qualityProfile = (q: Quality3D): QualityProfile => QUALITY_PROFILES.find((p) => p.id === q) || QUALITY_PROFILES[1];

export function loadRenderMode(): RenderMode3D {
  try { return localStorage.getItem(RENDER_MODE_KEY) === 'voxel' ? 'voxel' : 'realistic'; } catch { return 'realistic'; }
}
export function saveRenderMode(m: RenderMode3D): void { try { localStorage.setItem(RENDER_MODE_KEY, m); } catch { /* fica em memória */ } }
export function loadQuality(): Quality3D {
  try { const q = localStorage.getItem(QUALITY_KEY); return q === 'leve' || q === 'ultra' ? q : 'realista'; } catch { return 'realista'; }
}
export function saveQuality(q: Quality3D): void { try { localStorage.setItem(QUALITY_KEY, q); } catch { /* fica em memória */ } }

export interface RealisticCommand { mode?: RenderMode3D; quality?: Quality3D; exportGodot?: boolean; instruction: string }
export function parseRealisticCommand(text: string): RealisticCommand | null {
  const raw = text.trim(); const t = normText(raw);
  if (/\b(exporta|exportar|descarrega|baixa)\b.{0,24}\bgodot\b/.test(t) || /^\/godot\b/.test(t)) return { exportGodot: true, instruction: raw };
  if (/^\/realista\b/.test(t) || /\b(modo|graficos?|motor|estilo|jogo|estudio|render)\b.{0,20}\brealista(s)?\b/.test(t) || /\bmais realista\b.{0,20}\b(jogo|3d|estudio|graficos?)\b/.test(t)) {
    const quality: Quality3D = /\bultra\b/.test(t) ? 'ultra' : /\bleve\b/.test(t) ? 'leve' : 'realista';
    return { mode: 'realistic', quality, instruction: raw };
  }
  if (/\b(modo|estilo|graficos?)\b.{0,16}\b(voxel|quadrado|blocos?|minecraft)\b/.test(t)) return { mode: 'voxel', instruction: raw };
  if (/\bqualidade\b.{0,16}\b(ultra|realista|leve)\b/.test(t) && /\b(3d|jogo|grafico|motor)\b/.test(t)) {
    return { mode: 'realistic', quality: /\bultra\b/.test(t) ? 'ultra' : /\bleve\b/.test(t) ? 'leve' : 'realista', instruction: raw };
  }
  return null;
}
export function applyRealisticCommand(cmd: RealisticCommand): string {
  if (cmd.mode) saveRenderMode(cmd.mode);
  if (cmd.quality) saveQuality(cmd.quality);
  if (cmd.exportGodot) return '🎮 Export Godot pronto no Estúdio 3D → Exportar → **Exportar Godot** (project.godot + cena .tscn + GDScript do jogador). Abre no Godot Android/PC com renderer Mobile/Compatibility.';
  return cmd.mode === 'voxel'
    ? '🧊 Modo **voxel/blocos** ligado no Estúdio 3D. Para voltar: “modo realista”.'
    : `🌄 Modo **realista WebGL** ligado (qualidade ${qualityProfile(cmd.quality || 'realista').label}): terreno suave, luz do sol, céu/fog e personagens suaves — sem quadrados. Abri o Jogo 3D; arrasta para orbitar.`;
}

const esc = (s: string) => String(s || '').replace(/["\\\n\r\[\]]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Objeto';
const fin = (v: unknown, fb: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fb);
const clampN = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const fnum = (v: unknown, fb = 0) => fin(v, fb).toFixed(3);
const meshFor = (kind: string) => kind === 'sphere' || kind === 'ball' ? 'SphereMesh' : kind === 'cylinder' || kind === 'cone' ? 'CylinderMesh' : kind === 'capsule' || kind === 'character' || kind === 'glb' || kind === 'sprite' ? 'CapsuleMesh' : kind === 'plane' ? 'PlaneMesh' : kind === 'torus' ? 'TorusMesh' : 'BoxMesh';
function meshProps(o: { kind: string; sx: number; sy: number; sz: number; glb?: { bounds?: [number, number, number] } }): string {
  const sx = Math.abs(fin(o.sx, 1)) || 1, sy = Math.abs(fin(o.sy, 1)) || 1, sz = Math.abs(fin(o.sz, 1)) || 1;
  switch (meshFor(o.kind)) {
    case 'SphereMesh': return `radius = ${fnum(0.52 * sx)}\nheight = ${fnum(1.04 * sy)}`;
    case 'CylinderMesh': return o.kind === 'cone'
      ? `top_radius = 0.0\nbottom_radius = ${fnum(0.55 * sx)}\nheight = ${fnum(1.15 * sy)}`
      : `top_radius = ${fnum(0.42 * sx)}\nbottom_radius = ${fnum(0.42 * sx)}\nheight = ${fnum(1.05 * sy)}`;
    case 'CapsuleMesh': {
      const h = o.glb?.bounds?.[1] ? o.glb.bounds[1] * sy : 1.9 * sy;
      const r = o.glb?.bounds?.[0] ? Math.max(0.12, o.glb.bounds[0] / 2 * sx) : 0.34 * sx;
      return `radius = ${fnum(r)}\nheight = ${fnum(Math.max(h, r * 2 + 0.01))}`;
    }
    case 'PlaneMesh': return `size = Vector2(${fnum(Math.max(1, sx))}, ${fnum(Math.max(1, sz))})`;
    case 'TorusMesh': return `inner_radius = ${fnum(0.25 * sx)}\nouter_radius = ${fnum(0.59 * sx)}`;
    default: return `size = Vector3(${fnum(0.95 * sx)}, ${fnum(0.95 * sy)}, ${fnum(0.95 * sz)})`;
  }
}
const rgb = (hex: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); const n = m ? parseInt(m[1], 16) : 0x10b981; return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((v) => v.toFixed(3)).join(', '); };
// Transform3D com rotação Euler (graus) + escala já embutida nas props da mesh.
function godotTransform(o: { x: number; y: number; z: number; rx: number; ry: number; rz: number }): string {
  const ax = fin(o.rx, 0) * Math.PI / 180, ay = fin(o.ry, 0) * Math.PI / 180, az = fin(o.rz, 0) * Math.PI / 180;
  const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
  // R = Ry * Rx * Rz (colunas = eixos locais)
  const m = [
    [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx],
    [cx * sz, cx * cz, -sx],
    [-sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx],
  ];
  const cols = [0, 1, 2].map((c) => [m[0][c], m[1][c], m[2][c]].map((v) => v.toFixed(4)).join(', ')).join(', ');
  return `Transform3D(${cols}, ${fnum(o.x)}, ${fnum(o.y)}, ${fnum(o.z)})`;
}

export function buildGodotExport(p: Studio3DProject): { projectGodot: string; sceneTscn: string; playerGd: string; combined: string } {
  const gravity = clampN(fin(p.game?.gravity, 14), 1, 40);
  const moveSpeed = clampN(fin(p.game?.moveSpeed, 3.2), 0.5, 14);
  const jumpPower = clampN(fin(p.game?.jumpPower, 6.2), 1, 18);
  const projectGodot = `; Space Memory ${realistic3dVersion} — abre no Godot 4 (Android/PC)
config_version=5

[application]
config/name="${esc(p.name)}"
run/main_scene="res://main.tscn"

[rendering]
renderer/rendering_method="mobile"
renderer/rendering_method.mobile="gl_compatibility"
textures/vram_compression/import_etc2_astc=true
anti_aliasing/quality/msaa_3d=2

[physics]
3d/run_on_separate_thread=true
`;
  const playerGd = `extends CharacterBody3D
## Gerado pelo Space Memory: gravidade, salto e movimento (física Godot).
var gravity: float = ${gravity.toFixed(2)}
var speed: float = ${moveSpeed.toFixed(2)}
var jump_power: float = ${jumpPower.toFixed(2)}

func _physics_process(delta: float) -> void:
\tif not is_on_floor():
\t\tvelocity.y -= gravity * delta
\tvar input_dir := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
\tvelocity.x = input_dir.x * speed
\tvelocity.z = input_dir.y * speed
\tif Input.is_action_just_pressed("ui_accept") and is_on_floor():
\t\tvelocity.y = jump_power
\tmove_and_slide()
`;
  // v207 cena válida: CharacterBody3D NÃO tem mesh — MeshInstance3D e
  // CollisionShape3D são filhos; nomes únicos; load_steps exato; sem uid
  // inventado; cone/cápsula/plano com dimensões reais; rotação preservada.
  const subs: string[] = [
    '[sub_resource type="ProceduralSkyMaterial" id="SkyMat_1"]\nsky_top_color = Color(0.15, 0.35, 0.75, 1)\nsky_horizon_color = Color(0.75, 0.85, 0.95, 1)',
    '[sub_resource type="Sky" id="Sky_1"]\nsky_material = SubResource("SkyMat_1")',
    '[sub_resource type="Environment" id="Env_1"]\nbackground_mode = 2\nsky = SubResource("Sky_1")\nambient_light_energy = 0.7\nfog_enabled = true\nfog_light_color = Color(0.75, 0.85, 0.95, 1)\ntonemap_mode = 2',
  ];
  const nodes: string[] = [];
  const usedNames = new Set<string>();
  let sub = 1;
  for (const o of p.objects.filter((x) => x.visible)) {
    sub += 1;
    const isPlayer = o.role === 'player';
    let name = esc(o.name);
    if (usedNames.has(name)) name = `${name} ${sub}`;
    usedNames.add(name);
    subs.push(`[sub_resource type="${meshFor(o.kind)}" id="Mesh_${sub}"]\n${meshProps(o)}`);
    subs.push(`[sub_resource type="StandardMaterial3D" id="Mat_${sub}"]\nalbedo_color = Color(${rgb(o.color)}, 1)\nroughness = ${clampN(fin(o.roughness, 0.55), 0, 1).toFixed(2)}\nmetallic = ${clampN(fin(o.metallic, 0.1), 0, 1).toFixed(2)}`);
    const meshNode = (parent: string, nodeName: string, withTransform: boolean) =>
      `[node name="${nodeName}" type="MeshInstance3D" parent="${parent}"]\n${withTransform ? `transform = ${godotTransform(o)}\n` : ''}mesh = SubResource("Mesh_${sub}")\nsurface_material_override/0 = SubResource("Mat_${sub}")`;
    if (isPlayer) {
      subs.push(`[sub_resource type="CapsuleShape3D" id="Shape_${sub}"]\nradius = 0.340\nheight = 1.840`);
      nodes.push(`[node name="${name}" type="CharacterBody3D" parent="."]\ntransform = ${godotTransform(o)}\nscript = ExtResource("1_player")`);
      nodes.push(meshNode(name, 'Mesh', false));
      nodes.push(`[node name="Collision" type="CollisionShape3D" parent="${name}"]\nshape = SubResource("Shape_${sub}")`);
    } else if (o.kind === 'plane' || o.role === 'prop' || o.role === 'enemy' || o.role === 'background') {
      subs.push(`[sub_resource type="BoxShape3D" id="Shape_${sub}"]\nsize = Vector3(${fnum(Math.max(0.2, Math.abs(fin(o.sx, 1))))}, ${fnum(Math.max(0.2, Math.abs(fin(o.sy, 1))))}, ${fnum(Math.max(0.2, Math.abs(fin(o.sz, 1))))})`);
      nodes.push(`[node name="${name}" type="StaticBody3D" parent="."]\ntransform = ${godotTransform(o)}`);
      nodes.push(meshNode(name, 'Mesh', false));
      nodes.push(`[node name="Collision" type="CollisionShape3D" parent="${name}"]\nshape = SubResource("Shape_${sub}")`);
    } else {
      nodes.push(meshNode('.', name, true));
    }
  }
  const loadSteps = subs.length + 2; // ext_resource + sub_resources + cena
  const sceneTscn = `[gd_scene load_steps=${loadSteps} format=3]

[ext_resource type="Script" path="res://player.gd" id="1_player"]

${subs.join('\n\n')}

[node name="${esc(p.name)}" type="Node3D"]

[node name="WorldEnvironment" type="WorldEnvironment" parent="."]
environment = SubResource("Env_1")

[node name="Sol" type="DirectionalLight3D" parent="."]
transform = Transform3D(0.866, -0.25, 0.433, 0, 0.866, 0.5, -0.5, -0.433, 0.75, 0, 8, 0)
shadow_enabled = true

[node name="Camera3D" type="Camera3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 0.906, 0.423, 0, -0.423, 0.906, 0, 4.5, 9)

${nodes.join('\n\n')}
`;
  const combined = `# ${esc(p.name)} — export Godot (Space Memory ${realistic3dVersion})\n# 1) Cria pasta do projeto no Godot 4. 2) Guarda cada bloco no ficheiro indicado. 3) Abre project.godot.\n# Renderer Mobile no PC e Compatibility (gl_compatibility) no telemóvel Android.\n\n===== project.godot =====\n${projectGodot}\n===== main.tscn =====\n${sceneTscn}\n===== player.gd =====\n${playerGd}`;
  return { projectGodot, sceneTscn, playerGd, combined };
}

/** v207 enquadramento retrato/paisagem: FOV vertical limitado em retrato
 * (antes 1.65 rad deixava a personagem minúscula) + distância que enquadra
 * altura/largura do foco sem impedir close-up com zoom alto. */
export function realisticCameraFraming(aspect: number, zoom: number, focusH = 1.9, focusW = 1.4): { vfov: number; dist: number } {
  const asp = Math.max(0.35, Math.min(3, Number.isFinite(aspect) ? aspect : 1));
  const z = Math.max(0.16, Math.min(2.6, Number.isFinite(zoom) ? zoom : 1.38));
  const vfov = asp >= 1 ? 1.02 : Math.max(0.95, Math.min(1.22, 2 * Math.atan(Math.tan(0.51) / asp)));
  // v283 Knight/camara: 3.1-3.6m deixava o GLB gigante a tapar o jogo
  // (futebol/pesca zoom 1.45-1.55). Base mais longe; zoom alto aproxima.
  const base = (4.7 + Math.max(0.4, Math.min(2.1, focusH)) * 0.9) / z;
  const fitW = (Math.max(0.3, focusW) / 2 + 0.45) / (Math.tan(vfov / 2) * asp);
  const dist = Math.max(2.3, Math.min(16, Math.max(base, fitW * (z > 1.6 ? 0.55 : 0.92))));
  return { vfov, dist };
}

export function validateCameraFraming(): boolean {
  const football = realisticCameraFraming(16 / 9, 1.55, 1.9, 0.9);
  const fishing = realisticCameraFraming(9 / 16, 1.45, 1.9, 0.9);
  const close = realisticCameraFraming(16 / 9, 2.6, 1.9, 0.9);
  return football.dist >= 4 && fishing.dist >= 4.2 && close.dist < football.dist && close.dist >= 2.3;
}
