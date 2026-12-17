# v383 — Token do recetor testado a sério

Causa: «Servidor Render ativo» só chamava /health, sem token —
ativo não prova auth, e o Kaggle recebia 401.

- Teste Render: /health + GET /video/inbox com X-Space-Token;
  mensagens distintas token aceite / 401 diferente do
  SPACE_MEMORY_TOKEN / 503 sem token no servidor / sem token.
- Notebook: getpass(...).strip() tira espaços/quebras da
  colagem; 401 explica copiar outra vez sem espaços.
- Servidor: strip no token do ambiente e do cabeçalho.
