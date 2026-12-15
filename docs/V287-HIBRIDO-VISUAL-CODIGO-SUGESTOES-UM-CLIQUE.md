# v287 — Híbrido visual+código: sugestões de correção num clique

Pedido do Joao (2026-12-15 22:13–22:15): sistema híbrido onde a ferramenta
vê a cena (visual) e os dados que a geram (código/config), deteta o que
não está coerente com o género/lógica, mostra o problema + sugestão e a
pessoa só clica para aplicar — sem copiar código.

- Novo `app/src/services/hybridFix.ts`: `diagnoseHybridFixes(project)`
  cruza cena × config e devolve sugestões reais (nascem do estado atual):
  sistemas de shooter noutro género, GPS/minimapa fora do género, bola
  quadrada/deformada → esfera redonda, endless sem lógica (modo/faixas/
  auto-corrida/moedas), futebol sem tempo 180s/equipas/placar/bola, pesca
  com inimigo/sem contador de peixes, jogador torto/invisível/sem
  animação/sem jogador (GLB), câmara demasiado perto, inimigos colados ao
  spawn, itens genéricos (estrela) e animação extrema (keyframes).
- `applyHybridFix` / `applyAllHybridFixes`: um clique aplica o patch
  exato mostrado em «Ver código da correção»; re-diagnostica e a sugestão
  aplicada desaparece. `validateHybridFix()` prova futebol partido →
  0 problemas (bola esfera, 180s, sem munições/moedas/estrela).
- UI no Estúdio → Jogo jogável: painel «🔀 Híbrido visual+código» com
  severidade, 👁️ Visual, 🧩 Código/lógica, código expansível, botão
  «✓ … — um clique» (≥44px) e «Aplicar todas»; estado limpo honesto.
- Check v287 nas Definições + tester. Prova final no Android do Joao:
  cabeçalho v287, abrir Jogo 3D → Jogo jogável, aplicar uma sugestão e
  pré-visualizar.
