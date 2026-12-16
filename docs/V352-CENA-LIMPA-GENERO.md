# v352 — Cena limpa por género

Capturas do Joao 2026-12-16 (v349): Futebol 3D com floresta de
pinheiros dentro do campo, personagem com arco/armas (Rogue GLB traz
arco/adagas no modelo), cubos soltos e linhas partidas pelo relevo
herdado; Voxel com coisas que não deviam estar.

Regra: cada jogo só mostra o que pertence ao género.

- `cleanGenreScene.ts`: `cleanWorldPatch` (sem floresta/relevo/água
  herdados nos mapas próprios), `foreignSceneObjects` (objetos fora do
  género por género/variante; híbridos explícitos mantêm as partes
  pedidas), `cleanPlayerAccessory`, validador com asserções
  futebol/Voxel/híbrido/triplo.
- Criação (`applyBlueprintToProject`): mundo limpo por género, relva
  do campo plana com linhas inteiras, objetos estrangeiros filtrados
  ao aplicar, acessório limpo.
- Personagem: GLB realista mantido; fora de combate usa X Bot animado
  sem armas (futebol/Voxel/pesca/endless/plataformas/cidade/corrida/
  puzzle/esconde-esconde); combate mantém KayKit do género; skin da
  loja equipada continua a mandar.
- Híbrido: diagnóstico `cena-fora-do-genero` deteta objetos fora do
  género, mundo herdado e arma no GLB; um clique remove/limpa e a
  autocorreção na criação aplica-o antes da mensagem final.

Testes: validadores/tsc/build/tester (ver relatório). Prova pendente:
telemóvel (cabeçalho v352, futebol só campo, Voxel só blocos).
