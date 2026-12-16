# v339 — Imagem dentro do chat normal (ideia do Joao)

Pedido de imagem no chat normal gera com os motores reais existentes e a
imagem aparece dentro da conversa, com ações **Guardar na Galeria**,
**Abrir no editor** e **Gerar outra** (alvos 48dp). Deixa de ser guardada
automaticamente: só entra na Galeria (fonte de verdade) quando a pessoa
escolhe guardar ou abrir no editor; o chat guarda o cartão com miniatura e
estado guardado, sem duplicar o item.

Pedir 2–4 imagens / «várias opções» gera candidatas reais em sequência
(estado «Candidata i/N»), mostra grelha no chat e destaca a melhor por
critério honesto e verificável — gerada por motor real acima de imagem
licenciada, depois maior resolução devolvida — com o motivo escrito.
Falhas parciais são ditas; se nenhum motor responder, erro honesto como
antes. Sem geração por código, sem scraping Google/Bing; imagem licenciada
de reserva continua rotulada «não gerada».

Testes: validador `validateChatImageCandidates`, tsc, build, tester.
Prova pendente: cabeçalho v339 servido e geração real no telemóvel
(motores/quota/chaves são do aparelho do Joao).
