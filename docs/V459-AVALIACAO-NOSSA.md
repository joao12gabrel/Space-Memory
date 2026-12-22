# v459 — A nossa avaliação (sem API externa)

Pedido do Joao (2026-12-22): ferramenta própria estilo AgentEval Lite,
criada do zero, para avaliar respostas, detetar alucinações, registar
falhas e gerar tarefas focadas para a ronda seguinte (Recursive Task
Evolution — o método dele: cada falha vira treino só nesse ponto).

## O que faz
- Bateria fixa de 15 casos nos três pilares — **não inventar** (factos PT
  verificados + admitir «não sei»), **não esquecer** (memória de contexto
  multi-turno), **não complicar** (tarefas simples à primeira + identidade
  pt-PT).
- Quem julga é código nosso: contém/não contém, admite «não sei», lembra
  nomes/idade/lugar. Sem juiz IA inventado, sem API de avaliação externa.
  As perguntas vão pela rota normal do chat (chaves do utilizador).
- Falha na avaliação ou «Não fixe» no chat → registo local (pergunta,
  resposta, tipo: alucinação/contexto/tarefa/identidade, tentativas) +
  par de treino focado gerado automaticamente, exportável em `.jsonl`
  para o treino Kaggle.
- Nota por pilar, lista de falhas e comparação com a corrida anterior
  (assinala onde piorou/melhorou, caso a caso).
- Ecrã: Definições → «📊 A nossa avaliação». Sem clutter, sem jargão.

## Repos avaliados (não integrados)
- promptfoo (MIT) — Node CLI/YAML, juiz LLM gasta tokens; pesado p/ mobile.
- DeepEval (Apache-2.0) — Python/pytest, métricas com juiz LLM.
- Ragas (Apache-2.0) — Python, focado em RAG.
- Inspect AI (MIT) — Python, sandboxes de investigação.
- AgentEval Lite (MIT, da foto) — precisa de API compatível com OpenAI.
Nenhum cabe numa app web mobile-first sem peso/API externa. Inspiração de
formato apenas (casos + asserções + comparação entre versões); nenhum
código copiado.

## Limites honestos
Critérios por código não apanham tudo: uma resposta pode passar nos
critérios e estar má noutra coisa, e factos fora da bateria não são
verificados. A bateria cresce com as falhas reais registadas.
