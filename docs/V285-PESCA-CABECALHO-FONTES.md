# v285 — Pesca: cabeçalho e fontes do género

- Chat criador e jogo do zero reconhecem pesca como `fishing`/`pesca` em lago/cais (nunca `adventure em forest`).
- Blueprint mostra título/género/ambiente reais: «Pesca na margem · fishing em island».
- Fontes do blueprint e da nota de referência passam por `validateGamePlan`: só fontes relevantes do género; PSO2/Battlefield fora da pesca, sem inventar fontes.
- Pesca do zero sem enriquecimento genérico menu/GPS/minimapa/inimigo.

Testes: tsc limpo, validateBlueprintEcs true (fontes PSO2/Battlefield removidas, Fishing mantida), build Vite OK, tester completo.
Prova final: Android do Joao — cabeçalho v285, criar pesca e confirmar cabeçalho/fontes/controlos lançar/recolher.
