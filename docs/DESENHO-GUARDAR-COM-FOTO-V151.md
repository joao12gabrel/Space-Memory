# v151 — Desenho: guardar/descarregar sem sair branco + zoom confirmado

- Causa: `includeTrace` começava desligado; Guardar/PNG exportava só o papel
  (creme/branco) sem a foto de referência — a biblioteca mostrava imagem branca.
- Correção: com foto de trace, guardar/descarregar inclui a foto por defeito,
  exatamente como se vê na folha (mesma opacidade); botão passa a
  "✓ Guardar com foto (como vês)" / "Guardar só o desenho (sem foto)".
- Exportação espera a foto carregar, verifica se o canvas saiu em branco e
  recusa guardar branco quando há foto/traços (avisa em vez de guardar).
  Erro CORS também avisa e não guarda branco.
- SVG também inclui a foto de referência quando está incluída.
- Zoom v150 confirmado no código/bundle: barra −/%/+/Repor/Mover/
  ✨ Auto-corrigir forma por cima da folha + pinch com 2 dedos.
  As capturas do João mostravam v148 (cache); v151 força atualização.
