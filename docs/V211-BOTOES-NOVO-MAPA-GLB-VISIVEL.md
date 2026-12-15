# v211 — Botões, novo mapa e GLB visível no ambiente

- Causa do GLB invisível/pixelado: com nível de água alto (0.3) a plataforma de spawn (-1.05) ficava debaixo da folha de água; o Garden Gnome antigo (pré-v208, sem original) caía na malha leve esburacada.
- Spawn sempre acima da água; jogador/GLB nunca enterrado (clamp ao terreno no ThreeViewport); água mais transparente sem depthWrite.
- GLB antigo sem original: recuperação automática da Poly Haven pelo nome (Garden Gnome -> garden_gnome) com texturas HD; se não existir lá, aviso honesto para reimportar e malha de reserva sólida (DoubleSide).
- Novo mapa: botão no painel Mundo e junto ao viewport; seed+ambiente garantidamente diferentes, água segura, jogador recolocado no spawn, câmara close-up e scroll para a cena. Seed visível no botão.
- Botões do viewport com wrap (legenda já não espremida em coluna).
