# Harness² — treinar sem treinar o modelo

Fonte: Reel @eucastroleo (2026-12-09) + paper Google Cloud AI Research /
Northwestern, *Harness²: Recursive Agent Harnessing for an Open World*
(arXiv:2610.14224, código Apache 2.0 em google-research/harness2).

## O que é (verdade, sem exagero do Reel)
- Não é um agente grátis pronto a usar nem treina pesos do modelo.
- Melhora o **harness**: instruções, memória, skills, ferramentas e
  orquestração à volta de um modelo congelado.
- Ciclo **Propose–Probe–Compose**: corre a tarefa, propõe variantes do
  harness, testa-as, compõe o melhor; um refletor guarda lições para
  tarefas futuras. Ganhos reportados até +11,5 pontos em benchmarks.
- Custo real: inferência extra por tarefa; segurança: o repo avisa que
  o executor tem rede aberta — não correr sem sandbox.

## Como entra no Space Memory (v12)
Versão leve, no browser, sem custo extra por omissão:
1. **Lições guardadas** (`sm_harness_lessons`): feedback 👎, críticas de
   imagem e aprendizagens viram lições curtas.
2. **Injeção no contexto**: as últimas 12 lições entram no system prompt
   de cada conversa — a próxima tarefa começa mais inteligente.
3. **Exportação**: lições fazem parte do dataset de destilação.

## Próximo passo (Kaggle/servidor)
Correr o Harness² completo sobre as nossas tarefas reais (chat, imagem,
vídeo) com modelo aberto, usando o dataset exportado como evidência —
aí sim, Propose–Probe–Compose com variantes testadas e compostas.
