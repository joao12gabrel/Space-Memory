# v342 — Referências de imagem, geração IA desligada por defeito

Direção do Joao (2026-12-16): esquecer a geração de imagem por IA por
agora; o sistema de imagem serve para buscar imagens de referência de
pesquisa, validar e treinar/destilar a ferramenta com o que já temos de bom.

Entrou:
- `imageGenerationEnabled` nas Definições, **desligado por defeito**
  (só liga com `true` explícito; backup importado não o liga). Motores
  reais não são apagados — reativável no interruptor «Geração de imagem
  por IA» nas Definições.
- Chat: pedido de imagem busca referências licenciadas
  (Openverse/Wikimedia CC sem chave; Pexels/Pixabay/Unsplash só com as
  chaves dele) e mostra candidatas no chat com origem/licença
  («não gerada»), validação condiz/não condiz e Fixe/Não fixe.
  SerpApi continua só referência de terceiros dentro do
  orçamento/contador, nunca guardável como própria.
- Galeria: o campo passa a «Descreve a referência a pesquisar» e guarda
  até 4 referências etiquetadas (etiquetas do pedido, atribuição,
  origem externa) para aprendizagem/destilação.
- Stock (Pexels/Pixabay/Unsplash) e SerpApi: `trainingExcluded`, nunca
  treino. CC com atribuição pode alimentar dataset licenciado.
- Nunca referência apresentada como gerada; sem scraping Google/Bing;
  sem resultados, erro honesto.

Testes: `validateImageReferenceMode` + check v342 nas Definições, tsc,
build, tester. Prova pendente: cabeçalho v342 servido e pedido real de
referência no telemóvel.
