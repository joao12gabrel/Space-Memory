# v356 — Fluidez/FPS adaptativa

Joao (2026-12-16): jogo lento frame a frame, mexe para frente/lado
aos saltos. A v354 (orçamento de cena) confirmado sem regressão;
isto fecha o resto da fluidez.

Causas e correções (`frameFluidity.ts`):
- Delta time cortado a 0,05s: abaixo de 20fps o jogo andava em
  câmara lenta. Agora delta real com teto anti-espiral 0,1s e
  subpassos de física ≤1/45s (máx. 4) — velocidade consistente
  sem tunelamento nem saltos.
- Qualidade adaptativa por EMA do tempo de frame com histerese:
  lentidão sustentada desce de nível (DPR ×0,8/×0,65, sombras
  1024/512, água e FX com stride 2/3); folga longa volta a subir.
  Sem oscilar, sem retirar funções nem efeitos pedidos.
- Água recalculava vértices e normais todos os frames: agora
  stride adaptativo e normais só de N em N frames.
- Trabalho por frame com teto: plano de orçamento em cache 500ms,
  chave do mundo barata (sem JSON), sync de objetos por assinatura
  estrutural, resize só por ResizeObserver/mudança de nível (sem
  layout por frame), obstáculos da câmara em cache 250ms.
- Sem alocações nos caminhos quentes: Quaternion/Euler/Vector3
  reutilizados nos ossos/câmara; câmara suave independente de FPS
  (damp exponencial v259 mantido).

Testes: tsc/build/tester (ver relatório). Prova pendente:
telemóvel (cabeçalho v356, andar frente/lado fluido e consistente,
feedback dentro da app).
