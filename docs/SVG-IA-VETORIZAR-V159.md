# v159 — SVG IA: vetorizar e melhorar o trace

Pedido do João (03:05): usar as rotas que já temos (OpenRouter/NVIDIA) para
melhorar o SVG do trace, em vez de só exportar os traços crus.

## O que entrou
- Painel **✨ SVG IA — vetorizar e melhorar** no trace/desenho, com prévia.
- A folha exatamente como se vê (foto na opacidade atual + traços) é reduzida
  a ≤768px e enviada à visão: **OpenRouter (modelos com visão) → NVIDIA
  (modelos VL/Omni/Kimi da mesma chave) → Gemini/Gemma → Ollama**.
- Novo modo `visionRawOnly` no router: só rotas com visão, resposta crua sem
  crítico Dual/notas, 7000 tokens e 120s. Nemotron text-only é saltado.
- A IA recria como ilustração vetorial detalhada (curvas Bézier, formas,
  gradientes), preservando sujeito/composição/cores. Não é fotografia.
- `sanitizeAiSvg`: rejeita `<image>` raster disfarçado, scripts, eventos,
  links externos, SVG gigante ou quase vazio. Segunda tentativa mais simples
  se a primeira não passar. Falha = aviso honesto, sem fingir sucesso.
- SVG local melhorado: traços simplificados (Ramer-Douglas-Peucker) e
  suavizados em curvas Bézier (`smoothSvgPathD`), spray amostrado.
- Download `space-memory-desenho-ia.svg` + prévia no painel; feedback
  bom/mau do trace continua a virar lição.

## Limites honestos
- Precisa de uma chave de visão guardada no telemóvel (OpenRouter/NVIDIA/
  Google); sem chave, o SVG local continua a funcionar.
- Modelos free podem falhar/quota; aí cai para a rota seguinte ou avisa.
- Sem browser Android nem chaves do João aqui: prova final é no telemóvel.
