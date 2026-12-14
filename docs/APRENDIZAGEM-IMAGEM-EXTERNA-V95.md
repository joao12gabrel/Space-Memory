# v95 — Aprender com imagens externas/Meta AI + pack 200 ideias

Fluxo pedido pelo Joao: gerar imagem fora (ex.: Meta AI grátis), importar na
Space Memory e a ferramenta aprender com ela sem pagar geração interna.

- Imagens → 🔍 → **Aprender imagem**: importa até 8 imagens; cada uma entra
  logo na galeria como par pendente e a visão (Gemma/OpenRouter com imagem)
  descreve contexto, objetos, cores, composição e estilo.
- A visão devolve JSON validado: `description`, `recreationPrompt`, `tags`,
  `style`, `composition`, `colors`, `objects`, `context`. Sem JSON completo,
  a imagem fica guardada mas marcada **Por aprender**, nunca como aprendida.
- Cartão da galeria mostra estado, origem externa/Meta AI, descrição, estilo e
  tags; botão **📚 Aprender** reanalisa qualquer imagem real local.
- Lição de estilo guardada automaticamente; feedback OK/Não OK também vira
  lição e decide uso no treino (Não OK = só preferência negativa).
- Kaggle: `space_memory_imagens.jsonl` leva píxeis + caption prioritária
  `recreation_prompt > description > prompt`, tags/estilo/contexto/origem/
  provedor de visão; config conta pares externos aprendidos e Meta AI.
- **💡 Ideias 200**: 20 categorias × 10 prompts para gerar fora, com variáveis
  `{assim}`, tags, Usar prompt, Copiar e feedback 👍/👎 guardado no telemóvel.

Honesto: a análise depende de um modelo de visão grátis a responder com as
chaves do telemóvel; isto cria dados imagem+prompt para treino futuro, não
treina pesos instantaneamente dentro da app.
