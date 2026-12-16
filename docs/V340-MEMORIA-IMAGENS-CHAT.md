# v340 — Memória de imagens no chat (ideia do Joao)

Cada imagem gerada/pesquisada no chat fica registada na memória de imagens
(`imageMemory.ts`, teto 120, só no telemóvel): pedido, etiquetas do que é
(ex.: «cão deitado» → cao + deitado), origem (gerada/licenciada) e licença
quando licenciada. A melhor candidata é validada por visão quando houver
modelo («condiz/não condiz com o pedido», com score e o que falta); sem
visão fica «por validar», nunca inventado. Etiquetas e validação aparecem
no cartão do chat.

Feedback Fixe valida a imagem como referência reutilizável; Não fixe retira-a
e fica lição. Em pedidos parecidos, referências validadas entram na geração
só como lógica (sujeito/pose/composição que já condisseram), sem copiar o
asset, e a resposta diz quantas foram usadas. Guardar na Galeria leva
etiquetas, origem e `trainingExcluded` para licenciada/stock (nunca treino);
a Galeria continua fonte de verdade do ficheiro. Sem scraping Google/Bing.

Testes: `validateImageMemory`, tsc, build, tester.
Prova pendente: cabeçalho v340 servido e validação por visão no telemóvel
(modelos/chaves são do aparelho do Joao).
