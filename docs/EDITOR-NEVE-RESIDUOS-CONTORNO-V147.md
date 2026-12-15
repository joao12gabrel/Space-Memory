# Editor: neve, resíduos e contorno — v147

Problema (capturas 01:23, gato na neve): “Remover branco” deixava manchas brancas e o contorno verde grosso pintava os resíduos.

- Neve fotográfica não é #ffffff: sombra azul/cinzenta escapava à distância ao branco puro. Para alvos claros/neutros, predicado de neve por luminância alta + saturação baixa + tom frio, ligado às bordas.
- Limpeza de componentes residuais: manchas claras desligadas do flood e rodeadas sobretudo de transparência (ou grandes e periféricas) são removidas; branco central do sujeito (peito/focinho, rodeado de pelo opaco) e caixa identificada pela visão ficam protegidos.
- Franja clara junto à transparência é erodida uma passagem para não ficar halo.
- Contorno de prévia fino (1px, alfa 0.5 em vez de halo ±3px) e desligado automaticamente após remover o fundo, para ver o resultado limpo; pode religar-se em “Contorno”.
- Teste unitário sintético: neve branca→sombra azul removida, ilha de neve fechada por sombra removida (residualRemoved>1000), gato e peito branco preservados — SNOW OK.
