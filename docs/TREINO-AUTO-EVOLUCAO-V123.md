# Treino v123 — DSPy/Unsloth/Axolotl com imagem + auto-evolução

Ciclo: chat+galeria → feedback/edição/desenho → lições+preferências →
exports → Kaggle/Colab (Unsloth texto, LoRA imagem, DPO) → modelo próprio
volta à app como rota. Nada treina pesos dentro do telemóvel; os exports
preparam dados reais e honestos.

- **Tarefas de imagem** em todos os exports: `image_generation`,
  `image_editing` (antes/depois com píxeis), `drawing` (manual/trace +
  palpite do assistente), `vision_learning` (externa/Meta AI aprendida),
  `feedback_preference` (rejeitadas só como preferência negativa).
- **DSPy**: assinaturas texto + ImagePrompt/ImageEdit/DrawingGuess/
  VisionValidate, `image_trainset` com score, `preference_pairs`,
  `self_evolution` com contagens/prontidão/próximas ações.
- **Unsloth (ShareGPT)**: conversas de chat + geração (prompt→descrição/
  estilo/tags/objetos), edição por linguagem natural, desenho, captcha,
  validação de visão e "o que evitar" das rejeitadas.
- **Axolotl**: QLoRA texto com contagens/prontidão no cabeçalho, DPO
  opcional comentado (`space_memory_preferencias.jsonl`), LoRA imagem no
  notebook SDXL (`space_memory_imagens.jsonl`).
- **Pares de preferência DPO**: imagem rejeitada vs aprovada da mesma pasta,
  antes/depois de edição, respostas de chat com 👎.
- **Pacote Kaggle** passa a incluir também `space_memory_unsloth.jsonl`,
  `space_memory_dspy.json`, `space_memory_axolotl.yaml`,
  `space_memory_preferencias.jsonl` e `space_memory_auto_evolucao.json`.
- **Definições** mostram o painel de auto-evolução: contagens, prontidão
  (texto/LoRA/DPO) e próxima ação concreta.
