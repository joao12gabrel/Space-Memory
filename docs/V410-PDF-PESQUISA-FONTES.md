# v410 — PDF de pesquisa com fontes

Ideia do Joao (2026-12-17): o PDF não deve ser despejar o texto da resposta.
Para escola, trabalho, negócio ou slides, a app pesquisa o tema, organiza um
documento bonito e entrega o ficheiro descarregável/partilhável.

- **Como abrir:** botão **📄 PDF** no compositor do chat, botão
  **📄 PDF de pesquisa com fontes** debaixo de uma resposta, ou escrever
  normalmente «cria um PDF para a escola sobre a fotossíntese» — o pedido
  claro executa a ação em vez de virar texto despejado.
- **Pesquisa real:** Wikipedia PT primeiro e EN a completar (API pública,
  sem chave), até 5 fontes com título, origem, URL e data de consulta.
- **Documento:** capa verde com título/subtítulo/data, Resumo, Introdução,
  Desenvolvimento por fonte, Pontos-chave, Conclusão, Sugestão de slides
  (escola/slides) e **fontes numeradas** com URL. Texto extrativo e citado,
  com nota de licença CC BY-SA da Wikipedia.
- **Entrega:** pré-visualização dentro da app (HTML, funciona no Android) e
  botão Descarregar/partilhar com nome próprio
  `space-memory-pesquisa-<tema>-<data>.pdf` (folha de partilha do Android
  quando disponível, download como reserva). PDF gerado no browser, sem
  dependências pagas, com acentos portugueses e número de página.
- **Honesto:** sem fontes encontradas, a app diz isso e pede um tema mais
  específico — nunca inventa fontes nem conteúdo. O documento resume o que
  as fontes dizem; antes de entregar, reler a fonte original e adaptar às
  próprias palavras.
- O PDF simples da resposta (pré-visualizar/descarregar) continua a existir
  ao lado, para quando só se quer guardar aquela resposta.
