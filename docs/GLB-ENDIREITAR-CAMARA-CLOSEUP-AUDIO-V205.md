# v205 — GLB endireitado, câmara close-up, mais áudio

Problema (prints do Joao, v204): personagem GLB importada (Gobkit "Minion CO2")
aparecia partida/deitada e estranha, câmara longe sem close-up.

Causas encontradas:
1. Parser ignorava skinning: vértices rigados vivem no espaço do esqueleto;
   aplicar só o transform do nó da malha parte a personagem.
2. Normalização escalava pelo maior eixo (não pela altura) e centrava mal.
3. Câmara realista a 13.5/zoom (~9.8 unidades) e foco/selecionado ignorava
   o GLB (caía no NPC antigo).

Correções:
- Bind-pose skinning: jointGlobal x inverseBindMatrix com JOINTS_0/WEIGHTS_0
  (normalizados uint8/uint16), transform do nó da malha ignorado com skin.
- Cores por vértice COLOR_0 por face; material como reserva.
- repairGlbMesh: deteta deitado (Z/X como altura), endireita, centra X/Z,
  pés assentes, escala pela altura 1.9 com teto horizontal 2.7. GLB antigo
  guardado é reparado ao abrir; botões manuais Centrar+escala / Endireitar X /
  Endireitar de lado / Virar frente no Game Studio AI (se continuar partido,
  reimportar — a geometria guardada já vinha partida).
- Câmara: distância ~4.6 no zoom padrão enquadrada pela altura do GLB, foco no
  selecionado/jogador, botão 🎯 Close-up jogador, importar GLB enquadra logo.
- Áudio: 22 categorias tocáveis (moeda/salto/espada/magia/explosão/passos/
  vitória/derrota/UI/floresta/mar/chuva/noite/castelo/espaço + músicas),
  ~50 sinónimos PT->EN novos, pesquisa funde várias tentativas Openverse,
  deduplica, ordena efeito curto/música longa primeiro, 16 resultados.
  Só CC0/CC BY; NC fora.

Testes: GLB rigado sintético (joint +10, IBM -10, nó da malha +99) entra
centrado altura 1.9 com cores de vértice; reparação deitado; áudio fundido/
ordenado/sem NC — GLB ENDIREITAR CAMARA AUDIO V205 OK. tsc limpo, build OK,
tester automático verde. Limite: animação por ossos e texturas embebidas
ainda não reproduzidas; prova visual/touch/som no Android do Joao.
