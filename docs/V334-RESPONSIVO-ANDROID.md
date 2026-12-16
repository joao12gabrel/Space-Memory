# v334 — Responsivo Android vertical/horizontal (capturas v332)

Problema (capturas do Joao): faixa Continuar cortada à esquerda,
navegação lateral + inferior duplicadas em vertical, chips cortados,
botões cortados à direita, galeria com elementos sobrepostos/cortados,
teclado a tapar, layout lateral apertado.

Causa raiz: com o teclado aberto, o `visualViewport` encolhe a altura
e o telemóvel em vertical passava a `orientation: landscape`
(largura > altura visível), ativando a grelha de paisagem. Nessa
grelha, a faixa Continuar e o banner não tinham coluna atribuída e
caíam na coluna da navegação lateral — cortados à esquerda.

Correções:
- Paisagem só com `min-width: 600px` (telemóvel deitado a sério);
  vertical com teclado nunca é paisagem. Uma só navegação por
  orientação: vertical inferior, horizontal lateral, escondida com
  teclado aberto — nunca as duas.
- Grelha de paisagem com todos os filhos na coluna do conteúdo
  (cabeçalho, banner, Continuar, main em linhas explícitas).
- Faixa Continuar em grelha de 3 colunas dentro do ecrã (rótulo só
  ≥640px), cartões truncam sem cortar; escondida com teclado.
- Galeria: ações dobram em vez de cortar, pesquisa Internet/Galeria
  em 2 colunas legíveis, pastas em scroll contido.
- Estúdio: título na sua linha em ecrã estreito, ações iguais sem
  corte à direita; chips com scroll horizontal contido e visível.
- Compositor contido no ecrã, alvos ≥48dp mantidos (também em
  paisagem, onde barras finas os tinham encolhido).
- `validateResponsiveLayout`/`navForViewport` asserta a regra
  (360px vertical = inferior; teclado = escondida; 800×360 = lateral).

Sem retirar funções/efeitos. Testes: tsc limpo, build Vite OK,
tester completo verde com check v334 nas Definições.

Prova pendente: cabeçalho v334 servido e abertura visual no
telemóvel (vertical com teclado, horizontal, galeria, estúdio).
