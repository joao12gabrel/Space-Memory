# v156 — Trace sem camadas de imagem + Guardar/PNG/JPG que responde

Pedido do João (02:55): camadas de várias imagens são para o editor de
foto, não para o trace; no trace, Guardar e download não respondiam e a
imagem final tem de sair exatamente como está na folha.

## Removido do trace (DrawingStudio)
- Painel "Camadas de imagem", estado/render/SVG/export de imageLayers.
- Ficam: foto de referência única (trace), camadas de traço, zoom/pinch.
- Editor de foto mantém +Imagens/camadas múltiplas (v154 intacto).

## Guardar/PNG/JPG corrigidos
- Causa provável do "não clica": feedback (notice) só aparecia no fundo
  da página, fora do ecrã; download PNG/JPG por data URL grande, que o
  Android pode recusar em silêncio.
- Agora: botão mostra ⏳/A guardar…, aviso visível logo abaixo do topo,
  download por Blob + object URL, verificação rápida do ficheiro final.
- Export = papel + foto na opacidade atual + traços, exatamente como se
  vê (toggle "Guardar com foto (como vês)" continua a mandar).
- Guardar na galeria em JPG leve verificado (sem branco/original).

Teste no telemóvel: abrir ?v=156, Trace da foto do carro, tocar PNG,
JPG e Guardar — cada um mostra estado no topo e o ficheiro/galeria vem
como a folha. Editor → Camadas → +Imagens continua lá.
