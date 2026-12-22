# v464 — Imagem só com pedido explícito + legibilidade em paisagem

Fotos do Joao (v463, 2026-12-22): disse «Oii» e a app gerou uma
imagem FLUX («Hello») sem ele pedir, gastando quota. Em paisagem,
texto/logo tudo muito pequeno, quase não se via.

## Causa 1 — imagem sem pedido
O detetor de pedidos de imagem (v428) tinha um caminho «sujeito
curto em contexto de imagem»: qualquer mensagem curta (≤10 palavras)
num projeto de imagens ou com motor ≠ FLUX era tratada como prompt.
«Oii» escapava ainda à lista de saudações (`oi+\b` não casa «Oii»).
Resultado: saudação virou prompt de imagem.

## Correção 1 — imagem-so-explicita-v464
- Removido o caminho de contexto: imagem no chat só com pedido
  explícito («cria/gera/faz uma imagem de…», «imagem de…», edição
  com foto anexada, melhorar com SDXL).
- Saudação nunca entra no caminho de imagem (guarda isGreetingOnly).
- Casos: bateria de avaliação `coerencia-oi-sem-imagem` («Oii» →
  texto, sem imagem/código) e detetor testado no tester/validate
  («cria uma imagem de um gato» → imagem; «Oii»/«homem» em contexto
  → null). Sem gastar FLUX em testes.

## Causa 2 — paisagem ilegível
Escala adaptativa 0.70 no ecrã dele e a regra `.sm-app-main p`
(15,5px, v463) por cima do texto do chat (19px, v455) davam
~11px visíveis deitado.

## Correção 2 — legibilidade-paisagem-v464
- Escala adaptativa sobe para 0,82–0,95 (0,88 nos ~412px dele);
  legibilidade primeiro, conteúdo rola, nada corta.
- Tamanhos internos no fim da cascata: chat 19px, UI 16,5px,
  compositor 18px — letra claramente legível deitado.
- Retrato intacto. Prova final: Android do Joao em paisagem.
