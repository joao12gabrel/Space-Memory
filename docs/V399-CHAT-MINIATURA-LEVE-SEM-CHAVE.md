# v399 — chat miniatura, Leve local, chat sem chave

- Causa miniatura: `validateMessage` apagava `generatedImage` em cada
  normalize/mutate; imagem chegava à Galeria mas não ficava na bolha.
  Agora validado campo a campo (URL imagem segura) e preservado.
- Leve local nunca OVH/Horde: erro honesto, pessoa escolhe Direto.
- Chat normal sem chave: OVH AI Endpoints anónimo, modelos abertos,
  2 pedidos/min/IP/modelo, rotação Mistral/Llama/gpt-oss em 429.
  Limite honesto, não ilimitado; chaves do Joao continuam principais.
