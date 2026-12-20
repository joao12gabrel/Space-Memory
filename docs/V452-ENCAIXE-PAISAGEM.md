# v452 — Paisagem: encaixe da escala uniforme corrigido

Screenshots reais do Joao (v451, Android paisagem): cabecalho
cortado a esquerda (sem hamburguer/logo/Entrar visiveis), conteudo
a transbordar a direita (cartao Videos e botao seguinte cortados),
botao Desenhar por baixo da rail, titulo Galeria cortado.

Causa: zoom CSS 0.75 com largura/altura compensadas
(calc(100%/.75)) — no Chrome Android a percentagem ja conta a
escala, por isso a app ficou ~133% da largura do ecra.

Correcao mantendo o pedido dele (aplicacao inteira diminuida em
paisagem, tudo igual para igual, ~0.75): transform scale(0.75)
com raiz a 133.33% de largura/altura e origem no canto superior
esquerdo — matematica definida em qualquer browser, enche
exatamente o ecra sem cortes esquerda/direita nem scroll
horizontal. Rail de 64px internos = 48px visiveis, igual ao
padding-left do conteudo: nada passa por baixo dela. Login na
mesma escala. Retrato aprovado e desktop intactos. Prova final:
Android do Joao em paisagem (Imagens, Videos, Conversa).
