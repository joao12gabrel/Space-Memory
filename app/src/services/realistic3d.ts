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

const esc = (s: string) => s.replace(/["\\]/g, ' ').slice(0, 60);
const meshFor = (kind: string) => kind === 'sphere' || kind === 'ball' ? 'SphereMesh' : kind === 'cylinder' ? 'CylinderMesh' : kind === 'cone' ? 'CylinderMesh' : kind === 'capsule' || kind === 'character' ? 'CapsuleMesh' : kind === 'plane' ? 'PlaneMesh' : 'BoxMesh';
const rgb = (hex: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); const n = m ? parseInt(m[1], 16) : 0x10b981; return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((v) => v.toFixed(3)).join(', '); };

export function buildGodotExport(p: Studio3DProject): { projectGodot: string; sceneTscn: string; playerGd: string; combined: string } {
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
var gravity: float = ${p.game?.gravity ?? 14}.0
var speed: float = ${(p.game?.moveSpeed ?? 3.2).toFixed(1)}
var jump_power: float = ${(p.game?.jumpPower ?? 6.2).toFixed(1)}

func _physics_process(delta: float) -> void:
	if not is_on_floor():
		velocity.y -= gravity * delta
	var input_dir := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	velocity.x = input_dir.x * speed
	velocity.z = input_dir.y * speed
	if Input.is_action_just_pressed("ui_accept") and is_on_floor():
		velocity.y = jump_power
	move_and_slide()
`;
  const nodes: string[] = [];
  let sub = 0;
  for (const o of p.objects.filter((x) => x.visible)) {
    sub += 2;
    const isPlayer = o.role === 'player';
    nodes.push(`[sub_resource type="${meshFor(o.kind)}" id="Mesh_${sub}"]\n\n[sub_resource type="StandardMaterial3D" id="Mat_${sub}"]\nalbedo_color = Color(${rgb(o.color)}, 1)\nroughness = ${(o.roughness ?? 0.55).toFixed(2)}\nmetallic = ${(o.metallic ?? 0.1).toFixed(2)}\n\n[node name="${esc(o.name)}" type="${isPlayer ? 'CharacterBody3D' : 'MeshInstance3D'}" parent="."]\ntransform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${o.x.toFixed(2)}, ${o.y.toFixed(2)}, ${o.z.toFixed(2)})\n${isPlayer ? 'script = ExtResource("1_player")\n' : ''}mesh = SubResource("Mesh_${sub}")\nsurface_material_override/0 = SubResource("Mat_${sub}")\n`);
  }
  const sceneTscn = `[gd_scene load_steps=${sub + 4} format=3 uid="uid://spacememorymain"]\n\n[ext_resource type="Script" path="res://player.gd" id="1_player"]\n\n[sub_resource type="ProceduralSkyMaterial" id="Sky_1"]\nsky_top_color = Color(0.15, 0.35, 0.75, 1)\nsky_horizon_color = Color(0.75, 0.85, 0.95, 1)\n\n[sub_resource type="Sky" id="Sky_2"]\nsky_material = SubResource("Sky_1")\n\n[sub_resource type="Environment" id="Env_1"]\nbackground_mode = 2\nsky = SubResource("Sky_2")\nambient_light_energy = 0.7\nfog_enabled = true\nfog_light_color = Color(0.75, 0.85, 0.95, 1)\ntonemap_mode = 2\n\n[node name="${esc(p.name)}" type="Node3D"]\n\n[node name="WorldEnvironment" type="WorldEnvironment" parent="."]\nenvironment = SubResource("Env_1")\n\n[node name="Sol" type="DirectionalLight3D" parent="."]\ntransform = Transform3D(0.866, -0.25, 0.433, 0, 0.866, 0.5, -0.5, -0.433, 0.75, 0, 8, 0)\nshadow_enabled = true\n\n[node name="Camera3D" type="Camera3D" parent="."]\ntransform = Transform3D(1, 0, 0, 0, 0.906, 0.423, 0, -0.423, 0.906, 0, 4.5, 9)\n\n${nodes.join('\n')}`;
  const combined = `# ${p.name} — export Godot (Space Memory ${realistic3dVersion})\n# 1) Cria pasta do projeto no Godot 4. 2) Guarda cada bloco no ficheiro indicado. 3) Abre project.godot.\n# Renderer Mobile no PC e Compatibility (gl_compatibility) no telemóvel Android.\n\n===== project.godot =====\n${projectGodot}\n===== main.tscn =====\n${sceneTscn}\n===== player.gd =====\n${playerGd}`;
  return { projectGodot, sceneTscn, playerGd, combined };
}
