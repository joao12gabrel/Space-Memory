# Lição 2026-12-30 — tendência amortecida, nunca extrapolação cheia

## Previsão (fonte verificada)
Extrapolar uma tendência em linha reta para sempre é irrealista: o
método de tendência amortecida (damped trend, Gardner & McKenzie)
multiplica a tendência por um fator φ (0<φ<1) a cada passo, para a
previsão achatar com o horizonte em vez de fugir; é tratado na
literatura como método de referência robusto para séries com
tendência. Fonte consultada 2026-12-30:
https://jordandhillman.com/courses/business%20forecasting/lecture-07-ets
(equações de Holt e da tendência amortecida, φ típico 0,88–0,98).

## Aplicação no Space Memory
- Ponto fraco de 29/12: a estimativa local subestimava séries que
  aceleram (10,12,15,19 previa ≈20,2; a média dos últimos 3 arrastava
  a âncora para trás).
- Correção local (por publicar): série monótona ancora no último
  valor; aceleração consistente (2ªs diferenças todas do mesmo sinal)
  entra amortecida e limitada, nunca quadrática cheia (que explode);
  o intervalo alarga com a aceleração — mais movimento, mais
  incerteza, dito honestamente. Resultado: 10,12,15,19 → ≈22,4 com
  intervalo 21,1–23,6 (antes 20,2). Continua «estimativa simples
  local», nunca TimesFM fingido.

## Paráfrases do dia (falha → caso no validador)
- Validar: «várias perspetivas em cima da mesa» e «prós e contras de
  várias vozes» não disparavam; «validar a minha senha» continua fora.
- Memória: «o que é que já ficou decidido nesta conversa?» e
  «recorda-me os pontos que combinámos aqui» não disparavam.
- Probabilidades: «rei de copas» respondia o naipe (25%) em vez da
  carta (1/52≈1,9%) — figura+naipe testa-se antes do naipe.
  «Método de casino que ganha sempre» caía em silêncio — ganha sempre
  entra no gatilho de garantia honesta.
- Identidade: estação de comboios e mochila castanha perdidas —
  atributos novos no dicionário; sem foto continua null.
