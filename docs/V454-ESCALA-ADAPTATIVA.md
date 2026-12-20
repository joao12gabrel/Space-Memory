# v454 — Paisagem: escala adaptativa por ecra

Reforco do Joao: cada ecra e diferente, a app tem de adaptar o
tamanho de cada coisa a cada ecra.

Em paisagem baixa o fator de escala deixa de ser fixo. O JS
(App.tsx, no mesmo efeito que mede o teclado) calcula
--sm-escala-js pela altura real disponivel sem teclado
(baseline do visualViewport/innerHeight), entre 0.60 e 0.85:
~0.60 em ecras de ~320px de altura, 0.70 nos ~412px do telemovel
do Joao, ~0.77 nos ~480px, 0.85 nos ~560px. Com texto grande
soma +0.08. Sem JS, o CSS cai para 0.70. Largura e altura da
raiz compensam pelo mesmo fator, por isso nao ha cortes em
nenhum tamanho; o teclado continua dimensionado pela altura
visivel (--sm-vvh, v453). Retrato aprovado e desktop intactos.
Prova final: Android do Joao em paisagem (fator ~0.70 no ecra
dele, igual a v453) e, se possivel, outro telemovel de altura
diferente.
