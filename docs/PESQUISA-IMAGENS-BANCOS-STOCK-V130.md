# Pesquisa de imagens — bancos grandes Pexels/Pixabay/Unsplash (v130)

Pedido: fontes maiores que Openverse/Wikimedia para pesquisar imagens dentro da app,
sem raspar Google Imagens/Bing.

## O que entrou

- **Pexels** (`api.pexels.com/v1/search`, chave no header `Authorization`),
  **Pixabay** (`pixabay.com/api/?key=…&image_type=photo&safesearch=true`) e
  **Unsplash** (`api.unsplash.com/search/photos`, `Authorization: Client-ID …`),
  ao lado de Openverse/Wikimedia Commons na pesquisa web de Imagens.
- Chaves **grátis e opcionais do utilizador**, coladas só em
  Definições ⚙️ → Bancos de imagens grandes, guardadas só no telemóvel e
  **fora dos backups** (como as outras chaves). Sem chave, a fonte mostra 🔑
  e a pesquisa avisa honestamente; Openverse/Wikimedia continuam sem chave.
- Onde criar: pexels.com/api · pixabay.com/api/docs ·
  unsplash.com/oauth/applications (Access Key).
- Cada resultado: miniatura, licença da fonte, autor e atribuição guardados;
  Importar/Editar/Desenhar por cima como nas fontes CC.
- **Unsplash**: atribuição com `utm_source=space_memory&utm_medium=referral`
  e ping obrigatório ao `download_location` ao importar.
- **Treino IA**: os termos dos três bancos restringem uso em ML/treino, por
  isso imagens stock importadas levam `trainingExcluded` — servem para usar,
  editar e desenhar por cima, mas ficam fora de aprendizagem por visão,
  dataset/Kaggle e todos os exports DSPy/Unsloth/Axolotl/DPO
  (`trainableGallery` em `storage.ts`). Openverse/Wikimedia CC continuam a
  alimentar o dataset.

## Limites honestos

- Limites grátis típicos: Pexels ~200 pedidos/hora, Pixabay ~100/min,
  Unsplash demo ~50/hora. Erros 401/403 são mostrados com a causa provável.
- Prova real com as chaves do João é no telemóvel: Definições → colar chave →
  Imagens → ··· → 🌐 Pesquisar imagens web → ativar a fonte → pesquisar.
