# v337 — Sem sobreposição, teclado, cabeçalho e SLM simples (capturas v335)

Problemas nas capturas do Joao (v335): faixa Continuar a sobrepor
conteúdo em vertical/horizontal e com teclado, navegação visível com
teclado aberto, pastas da galeria sobrepostas/cortadas, título
«Jogo 3D» solto no topo da conversa, SLM local/API no topo das
Definições a confundir quem só usa telemóvel.

Causas: no Android o teclado encolhe a janela inteira, por isso
`innerHeight - visualViewport` ≈ 0 e a classe `kb-open` desligava-se
com o teclado aberto. Com pouca altura, os filhos flex da galeria/chat
encolhiam e o conteúdo transbordava por cima das secções vizinhas.

Correções (sem retirar funções):
- Teclado: campo editável focado = teclado aberto até perder o foco
  (`keyboardOpenFor`); Continuar e navegação escondidas com teclado.
- Continuar em fluxo normal (`position: static`, padding inferior),
  nunca sobrepõe; filhos fixos da galeria/chat não encolhem, só a
  área de scroll cede altura; pastas em faixa horizontal contida.
- Cabeçalho da conversa: título da conversa primeiro, subtítulo
  «Projeto: …» (ou «Conversa» no projeto geral).
- SLM: «SLM local/API (opcional)», recolhido por defeito, explicação
  simples — só para servidor próprio; só telemóvel, ignorar, funciona
  sem isto, nenhuma API para buscar. Chaves só nas Definições.
- Apagar conversa atual também no menu ⋯ da conversa, com
  confirmação (além da zona de perigo no menu lateral).
- `validateLayoutFix` + check v337 nas Definições e no tester.

Testes: tsc/build/tester (ver relatório). Prova pendente: cabeçalho
v337 servido e abertura visual no telemóvel (teclado, galeria,
horizontal).
