# v456 — Microfone junto ao enviar

Foto v455 do Joao (retrato): com o botao unico Opcoes a esquerda,
o microfone ficou no meio do compositor, longe do botao de enviar.
Causa: duas margens automaticas (ml-auto no microfone e
margin-left:auto antiga no ultimo botao em retrato) dividiam o
espaco livre entre si.

Agora so o microfone empurra: Opcoes a esquerda, microfone
imediatamente antes do enviar a direita, sem vao estranho no
meio — nas duas orientacoes, como e normal.

Outras fotos v455: menu lateral em paisagem com teclado fica
compacto e rolavel acima do teclado, sem corte; Galeria em
paisagem encaixava, sem alteracao.

Prova final: Android do Joao (compositor em retrato e paisagem).
