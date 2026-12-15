# v292 — Híbrido triplo Minecraft + futebol + shooter

Correção: «Minecraft + futebol + shooter» caía no híbrido duplo
(sistemas de shooter desligados, sem arena) ou partia em multi-parte
(arena FPS + sandbox/futebol separados).

## Correções
- Variante/base `sandbox-football-shooter` quando os três são positivos
  (ordem qualquer; negado continua fora — «sem tiros» volta ao duplo).
- Cena com três zonas visíveis/editáveis: mundo voxel (blocos, base,
  crafting, inventário), campo ao lado (linhas, 2 balizas com redes,
  bola, equipas, guarda-redes, placar 180s) e arena shooter do outro
  lado (cobertura, 3 inimigos shooter longe do spawn, caixa de
  munições, alvo).
- Sistemas shooter ligados só no triplo: pistola/mira, munições/
  recarregar, feed de abates, minimapa, cobertura; equipas/placar/
  inventário mantidos; GPS/moedas endless/espectador desligados.
  Variáveis blocos + golos + inimigos_abatidos.
- Controlos próprios `sandbox-sports-shooter`: A colocar bloco ·
  X chutar · Y passar/usar · B remover bloco · F/RT disparar ·
  L recarregar · Shift/LT sprint. Ação `shoot` separada de `attack`:
  chutar nunca dispara e disparar nunca chuta (teclado, toque com
  botão Disparar, gamepad RT).
- Adversários de futebol pressionam a bola e não matam; só inimigos
  shooter da arena atacam. Fontes validadas dos três géneros.
- Chat: triplo é um só jogo (multi-parte não parte); híbrido
  visual+código não marca sistemas do triplo como contaminação.

## Verificação
Validadores blueprint/géneros/controlos, TypeScript, build e tester.
Prova final de toque/FPS/Android no telemóvel do Joao; reteste no
browser pelo agente principal com feedback dentro da app.
