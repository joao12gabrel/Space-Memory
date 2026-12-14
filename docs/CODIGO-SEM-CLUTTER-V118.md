# v118 — Código sem clutter: gráfico só com dados reais, confiança sandbox/Dual

Problema (capturas 2026-12-14 22:50): pedir HTML simples gerava gráfico a
partir de CSS (margin/height/gap), PDF, tarefas, "sem pesquisa web",
confiança baixa 48% e pergunta de esclarecimento de fontes.

Causas: (1) HTML sem cerca ``` não era reconhecido como código, logo a
resposta caía no painel de extras; (2) o extrator de gráfico lia linhas
CSS como "rótulo: valor"; (3) a confiança penalizava falta de fontes web
mesmo em código.

Correções:
- Parser: HTML completo sem cerca entra no cartão de código.
- Gráfico só com dados reais: tabela Markdown de dados ou série
  rótulo:valor consistente (>=3), removendo código com/sem cerca,
  <style>/<script> e rejeitando rótulos CSS/código. Código sem pedido de
  dados nunca gera gráfico.
- Confiança em código = sandbox + Dual: sandbox ok + Dual 92% alta;
  só sandbox 84%; só Dual 76%; erro sandbox 45–52% baixa honesto.
  Pesquisa web não entra na conta do código.
- Código simples: sem esclarecimento de fontes, sem tarefas, sem PDF,
  sem tutoriais, sem gráfico. Só explicação, cartão de código, uma linha
  compacta de confiança e feedback.
- Mensagens antigas guardadas: qualidade de código é recalculada e os
  extras antigos são ignorados.
