# v202 — Motor realista WebGL estilo Godot/Blender (telemóvel)

Pedido do Joao: jogos mais realistas (não só quadrados/voxel), estúdio maior
estilo Blender/Godot, personagens mais realistas, um pouco mais pesado mas
possível no telemóvel; referência Ziva/Godot Android.

## Pesquisa aplicada
- Godot 4: renderer **Mobile** (Vulkan/Metal) para telemóveis modernos e
  **Compatibility / gl_compatibility** (OpenGL ES/WebGL) para alcance máximo
  e web. No browser, o equivalente leve é WebGL com orçamentos móveis.
- Orçamentos móveis: DPR limitado (1.25/1.75/2), geometria fundida em
  1 draw call opaco + 1 transparente, terreno em cache (não reconstrói por
  frame), fog para esconder distância, sem bibliotecas pesadas novas.

## Implementado
- **🌄 Realista WebGL** (predefinido) vs **🧊 Voxel/blocos** no viewport.
- Terreno **suave** (heightfield com normais, cor por altura/inclinação/
  bioma), água especular, árvores/cactos/prédios/rochas determinísticos,
  sombras de contacto, céu com sol/nuvens, luz direcional + hemisférica,
  especular/fresnel por rugosidade/metal, fog e tonemapping ACES.
- Personagem suave articulada (cabeça/cabelo/tronco/braços/pernas animados),
  bola com olhos, primitivas suaves, **GLB real** com normais calculadas,
  sprite da galeria como billboard texturizado.
- Qualidade **Leve / Realista / Ultra telemóvel** (grelha, árvores, DPR, fog)
  com estatísticas de triângulos no viewport. Realista ≈ 52k triângulos.
- Chat: “modo realista”, “modo voxel”, “qualidade ultra 3D”, `/realista`,
  “exporta para Godot”.
- **Exportar Godot**: project.godot (Mobile + gl_compatibility no Android,
  ETC2/ASTC, MSAA), main.tscn (WorldEnvironment/céu/fog/tonemap, sol com
  sombras, câmara, nós por objeto com material PBR) e player.gd
  (CharacterBody3D: gravidade/salto/movimento, move_and_slide).

## Limites honestos
Não é o Godot/Blender completo nem Ziva: é um motor WebGL próprio leve.
Sem shadow maps dinâmicos (sombras de contacto), sem skinning/texturas
embebidas GLB ainda, sem pós-processamento pesado. Para o motor completo,
exporta para Godot e continua lá. Prova final visual/touch/fullscreen e
FPS real é no Android do Joao.

## Testes
Unitário: parsers realista/voxel/ultra/Godot, conversa normal não roubada,
buffers/índices nas 3 qualidades, export Godot — MOTOR REALISTA WEBGL
GODOT V202 OK. tsc limpo, build Vite OK, testador automático.
