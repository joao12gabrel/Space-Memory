# v354 — Orçamento de cena, câmaras, voxel pacífico, missão, futebol completo

Teste v349-v352 (2026-12-16): cenas pesadas 75k-162k triângulos e
Jogar fazia cair o browser; voxel com cavaleiro enorme a tapar a
vista e estrela/inimigo em cena pacífica; Subway câmara perto/de
cima com jogador enorme e missão dessincronizada; futebol sem
baliza de defesa/companheiros no outliner.

Correções:
- `sceneBudget.ts`: teto de triângulos/objetos por género no render
  do telemóvel (55-65k; 140-160 objetos). Acima do teto, redução
  automática leve no ThreeViewport: terreno/água menos segmentados,
  menos decoração instanciada, DPR e mapa de sombras menores, sombra
  da decoração desligada, GLB pesado só jogador + poucos atores
  (restantes personagem leve). Nada apagado do projeto nem funções
  retiradas; essenciais nunca cortados do render.
- Voxel: câmara atrás afastada à escala (pitch 16, zoom 1.05; zoom
  1.35 passa a ser rejeitado como perto demais). Cena pacífica sem
  inimigos nem estrela/objetivo genérico (híbrido detecta e remove;
  monstros/tiros só se pedidos). Pesca pacífica sem inimigo.
- Subway: câmara afastada e menos de cima (pitch 24, zoom 0.95).
  Missão sincronizada com o HUD: moedas da missão vêm do contador
  do HUD (fonte única) e a missão genérica paralela não aparece no
  endless.
- Futebol completo garantido ao aplicar: 5v5 com duas balizas
  (postes/travessão/redes), bola, 3 companheiros, 4 adversários e
  2 guarda-redes visíveis no outliner, repostos sem duplicar se
  faltarem. Sanitize prioriza essenciais antes do limite de 120
  objetos — baliza de defesa/companheiros nunca cortados.

Testes: tsc/build/tester (ver relatório). Prova pendente: telemóvel
(cabeçalho v354, Jogar sem cair, voxel/Subway à escala, futebol 5v5
no outliner, feedback dentro da app).
