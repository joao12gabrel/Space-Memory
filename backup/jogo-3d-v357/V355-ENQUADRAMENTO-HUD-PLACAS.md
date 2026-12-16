# v355 — Enquadramento, HUD e placas

Teste v352 servida (2026-12-16): objetos gigantes a tapar a vista
(Subway/pesca/voxel), placas FPS sobrepostas, munições tapadas por
AGACHAR, árvores residuais nas bordas do futebol, pescador
invisível e peixes verticais. A v354 já afastou câmaras
voxel/Subway e pôs orçamento de cena — confirmado sem regressão;
isto fecha o resto.

Causas e correções:
- Peixes verticais: rotação Z do objeto somava à rotação do corpo
  no render. Criação nasce rz 0 e `fishRenderRz` corrige projetos
  antigos — peixe horizontal na água, cauda mantém-se.
- Árvores nas bordas: a v277 só tirava decoração dentro das
  linhas. `decorAllowedForGenre` desliga decoração procedural no
  futebol inteiro (e Subway/voxel/arena/ringue), sem apagar objetos.
- Gigantes: `cappedRenderScale` põe teto de escala no render para
  props/atores herdados; estrutura do mapa (parede, via, lago,
  cais, comboio, copa voxel) intacta.
- Placas FPS: `layoutPlates` desencontra placas que colidem em
  grelha legível dentro do ecrã, com fundo discreto.
- AGACHAR: com munições visíveis sobe acima da zona baixo-centro
  (`crouchButtonBottomPx`); munições em z acima dos controlos.
- Pescador: câmara atrás afastada (yaw 0, pitch 22, zoom 1.05) no
  blueprint e no híbrido; cana mais curta e ao lado, sem diagonal
  gigante a atravessar a cena.

Testes: tsc/build/tester (ver relatório). Prova pendente:
telemóvel (cabeçalho v355, Subway/pesca/voxel sem gigantes, placas
FPS legíveis, AGACHAR fora das munições, futebol sem árvores nas
bordas, pescador e peixes horizontais, feedback dentro da app).
