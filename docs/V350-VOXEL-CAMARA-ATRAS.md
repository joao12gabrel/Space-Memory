# v350 — Voxel: câmara atrás do jogador (capturas v341)

Problema: personagem longe/de frente, câmara diagonal alta (yaw -24,
pitch 34, zoom 1.02) a mexer para baixo sem lógica, botão Close-up
frontal — nada estilo Minecraft.

Correções:
- `voxelLife.ts`: VOXEL_CAMERA atrás (yaw 0, pitch 18, zoom 1.35),
  jogador ry 180 de costas; `voxelCameraBehind` rejeita frente,
  diagonal alta longe e pitch dentro do terreno.
- Blueprint sandbox e `genreCameraFix` usam a câmara atrás.
- Estúdio: entrar em Voxel/blocos enquadra atrás; botão passa a
  «Atrás do jogador»; deriva cinematográfica de pitch removida
  (câmara não mexe sozinha para baixo).
- Híbrido `voxel-sem-blocos` também deteta câmara não-atrás e corrige
  num clique (blocos/árvores, dia, jogador de costas, câmara atrás).
- Mundo com vida mantido: blocos texturados, árvores voxel, dia com
  nuvens em blocos, colocar/remover blocos, controlos nomeados.

Testes: tsc/build/tester (ver relatório). Prova pendente: telemóvel.
