# v333 — Voxel/Minecraft: câmara e cenário (capturas v329)

Problema (capturas do Joao, aba Voxel/blocos): planos verdes/castanhos
cortados, câmara baixa dentro do terreno, estrutura de pedra solta, céu
noturno com sol e estrelas — nada estilo Minecraft reconhecível.

Causas: a aba Voxel usa o pintor canvas; o céu era sempre gradiente
escuro com sol+estrelas independentemente da hora do mundo; terreno
com lados de pedra lisa e árvores em triângulos planos; câmara herdada
baixa/perto ao trocar de modo.

Correções:
- Materiais de bloco pixel desenhados por código: `grass` (relva em
  cima), `dirt` (terra nos lados/saia), `leaves` (folhas), `log`
  (tronco), além de pedra/madeira existentes.
- Terreno em degraus de bloco (0,5), lados de terra, árvores voxel
  tronco cúbico + copa em blocos empilhados.
- Céu coerente com `timeOfDay`: dia azul com sol e nuvens em blocos
  por defeito, pôr do sol laranja, noite escura com lua/estrelas.
- Ao entrar em Voxel/blocos, câmara enquadra acima do terreno
  (pitch 34, zoom 1,02, sem vida cinematográfica).
- Sandbox: blocos relva/terra com material próprio, tronco `log`,
  copa `leaves` empilhada.
- Híbrido `voxel-sem-blocos`: deteta sandbox com <8 blocos, sem
  árvores voxel ou noite sem pedido; um clique repõe blocos/árvores
  e dia. `validateVoxelTerrain` asserta grass/dirt/leaves/log.

Testes: tsc limpo, build Vite OK, tester completo verde com check
v333 nas Definições.

Prova pendente: cabeçalho v333 servido e abertura visual no telemóvel
(aba Voxel de dia, blocos/árvores reconhecíveis, câmara acima do chão).
