# v453 — Paisagem: teclado sem cortes + containers centrais pequenos

Screenshots reais do Joao (v452, Android paisagem): sem teclado a
Galeria/Imagens ja encaixava a 75%, mas ao tocar para escrever
(Conversa e Imagens) o cabecalho ficava cortado a meio, o
compositor colado ao teclado com chips/botoes cortados por baixo e
o conteudo tapado — nao funcionava corretamente. Reforco dele: na
Galeria em paisagem o topo ficou muito lateral/deslocado e os
containers do centro em baixo continuavam gigantes; quer tudo
pequeno e visivel, nao so a escala global.

Causa do teclado: a raiz escalada dimensionava-se por 100dvh
(altura total) e nao pela altura visivel acima do teclado; o
browser fazia pan da vista para revelar o campo focado e cortava
topo e fundo.

Correcao: a raiz passa a medir-se por --sm-vvh
(visualViewport.height, posto pelo JS) e compensa o pan com
--sm-vv-top (offsetTop), fixa no canto — compositor inteiro
(campo + botoes/chips) acima do teclado, sem sobreposicoes. Com
teclado aberto em paisagem baixa, cabecalho da app, cabecalho da
conversa e topo da Galeria escondem-se de forma limpa enquanto
escreve (a altura visivel e ~150px e e para o compositor).
Escala global baixa de 0.75 para 0.70 (0.78 com texto grande) e
os containers centrais da Galeria/Imagens compactam por cima da
escala: Desenhar/Ferramentas, Minha galeria/Gerar imagem/
Referencias, compositor, Criar imagem e modos FLUX/A nossa/Ambas
mais baixos, gaps menores — proporcional ao ecra baixo, legivel e
tocavel, sem cortes. Retrato aprovado e desktop intactos. Prova
final: Android do Joao em paisagem a escrever na Conversa e nas
Imagens, e Galeria sem teclado.
