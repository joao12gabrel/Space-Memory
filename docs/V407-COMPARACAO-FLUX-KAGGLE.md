# v407 — comparação FLUX (professor) vs Kaggle SD (aluno)

Pedido do Joao (2026-12-17): treinar a nossa IA de imagem usando a grande
como professor — mesmo prompt dos dois lados, comparar o que está
igual/errado, dar feedback para o aluno melhorar.

- Imagens → ⚖️ Comparar ligado (defeito): gerar cria a imagem FLUX pela
  ponte Cloudflare E um pedido Kaggle SD com o mesmo prompt EN/seed.
- Lado Kaggle honesto: a app não gera no Kaggle sozinha. Descarregar o
  notebook (.ipynb SD1.5 aberto), correr na sessão Kaggle do Joao (GPU
  grátis), a imagem volta pelo recetor Render `/image/inbox` e entra na
  Galeria + lado a lado na comparação.
- Julgamento: 👍 FLUX / 👍 Kaggle / 🤝 Empate / 👎 Nenhum + nota do que
  está certo/errado. Vira lição Fixe/Não fixe e dataset JSONL
  (`comparacao-flux-kaggle.jsonl`) para destilação futura no Kaggle.
- Honesto: o aluno é Stable Diffusion aberto, ainda NÃO treinado nosso;
  registar feedback/dataset não é treino feito. Treino real (LoRA/
  destilação) precisa de dezenas/centenas de pares julgados + sessão GPU.
- Dataset de imagem de 812 registos já está no Kaggle (Version 5,
  privado) como base de prompts/regras.
