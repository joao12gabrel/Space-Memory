# v291 — Híbrido Minecraft + futebol: cena, controlos e fontes

Correção do teste v288/v289: «Minecraft + futebol» caía só num género
(1ª menção mandava) e a cena ficava sem bola/campo/balizas visíveis —
o futebol existia só no texto dos sistemas.

## Correções
- Os dois positivos (ordem qualquer) = variante `sandbox-football`:
  mundo voxel (blocos, árvores, base completa, crafting, baú, inventário)
  E campo ao lado (relva, linhas, círculo, 2 balizas em blocos com redes,
  bola com física, companheiros/adversários, 2 guarda-redes, placar).
  Spawn junto à bola; equipas/placar/tempo 180s + inventário ligados;
  variáveis blocos E golos. Negado continua fora: «Minecraft sem
  futebol» = sandbox puro, «futebol sem Minecraft» = futebol puro.
- Controlos próprios `sandbox-sports`: A colocar bloco · X chutar ·
  Y passar/usar · B remover bloco · Shift/LT sprint · câmara; preview
  chuta/passa como futebol (sem ataque genérico/morte), gamepad igual.
- Fontes: base híbrida valida fontes dos dois géneros (voxel/crafting E
  soccer/campo/bola); ficha sem perguntas redundantes.
- Híbrido visual+código já não marca equipas/placar como contaminação
  nesta variante.

## Verificação
Validadores blueprint/géneros/controlos, TypeScript, build e tester.
Prova final de toque/FPS/Android no telemóvel do Joao; reteste no
browser pelo agente principal com feedback dentro da app.
