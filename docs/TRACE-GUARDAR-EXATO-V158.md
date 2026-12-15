# v158 — Trace: guardar/descarregar exatamente como se vê

Pedido do João (03:04, captura do carro com spray branco): queria baixar/
guardar a folha exatamente como estava (foto com a opacidade atual + spray)
e a app bloqueava com "A folha está vazia (sem foto visível nem traços)".

## Causa
- `allStrokes` exclui spray/balde/texto/borracha (só para o reconhecimento
  de formas do assistente) e era reutilizado no teste de conteúdo da
  exportação: spray sozinho contava como folha vazia.
- Com "Guardar só o desenho" ativo, a foto visível ficava fora da
  exportação mesmo sem nenhum traço de caneta por cima.

## Correção (DrawingStudio)
- `visibleStrokes`: todos os traços visíveis contam como conteúdo.
- `exportWithPhoto`: foto visível (opacidade > 0) entra em Guardar/PNG/JPG/
  SVG na opacidade atual sempre que "Guardar com foto" está ativo OU não há
  traços de caneta (só spray/balde/texto) — exatamente como se vê. Com
  traços de caneta e "só o desenho" ativo, respeita a escolha.
- Spray branco já não é rejeitado pela guarda anti-branco quando há traços.
