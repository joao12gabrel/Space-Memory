# v365 — Estúdio de vídeo tipo chat/criação

Joao (2026-12-16 23:45 WET): estúdio de vídeo melhor, tipo estúdio de
imagem/vídeo onde a pessoa faz o próprio vídeo, com sensação de
chat/criação fluida. Constrói sobre v364 (sem resíduos de jogo).

## O que entrou
- **Palco 16:9** no topo: pré-visualização do último clipe da
  Biblioteca, ou da foto de partida, ou do prompt/ideia — com selo de
  estado claro (ainda não gerado / notebook / gerado na Biblioteca).
- **Percurso de criação** sempre visível: Ideia → Pedido → Gerar →
  Biblioteca, com passos concluídos marcados.
- **Prompt central maior** com ideias rápidas tocáveis que preenchem o
  prompt; modos Texto/Imagem, modelos honestos, Rascunhos/Biblioteca,
  sequência, retenção e Fixe/Não fixe mantidos da v362–v364.
- Sem geração falsa: gerar continua no Kaggle/Colab (GPU grátis),
  clipe volta para a Biblioteca. Sem resíduos de jogo.

## Testes
`validateVideoStudioChat`, tsc, build e tester completo.
Prova pendente no telemóvel: cabeçalho v365, palco, ideias rápidas,
criar pedido e ver o percurso avançar.
