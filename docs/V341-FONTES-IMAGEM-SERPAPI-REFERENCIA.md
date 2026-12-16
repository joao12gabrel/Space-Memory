# v341 — Mais fontes de imagem + SerpApi como referência

Auditoria: geração por motores reais; fallback licenciado Openverse/Wikimedia
CC (sem chave) já existia, Pexels/Pixabay/Unsplash (chaves dele) já estavam
na Galeria/editor. Faltava: stock no fallback do chat e SerpApi Imagens.

Entrou:
- Fallback licenciado do chat junta Pexels/Pixabay/Unsplash só quando as
  chaves dele estão em Definições; etiquetado «não gerada», stock fora de treino.
- `serpApiImageReferences.ts`: SerpApi `google_images` só com a chave dele,
  dentro do orçamento/contador existente (teto diário/mensal manda). Resultados
  são referências de terceiros com título/fonte/página de origem, mostrados no
  chat para validar/comparar — nunca candidatas, nunca guardar como próprias,
  nunca treino, nunca copiar asset. Sem scraping (API oficial SerpApi).
- Cada referência fica registada na memória de imagens (v340) com fonte,
  origem `reference` e `trainingExcluded`; Fixe/Não fixe alimenta reutilização
  de referências boas só como lógica.
- Mensagem honesta de onde veio cada imagem (gerada/licenciada/referência).

Testes: `validateSerpApiImageReferences` (fixture, sem chaves reais), tsc,
build, tester. Prova pendente: cabeçalho v341 servido e chamada real com a
chave dele no telemóvel.
