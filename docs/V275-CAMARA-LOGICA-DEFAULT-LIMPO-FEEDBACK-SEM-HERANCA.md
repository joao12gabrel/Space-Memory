# v275 — Câmara lógica, default limpo, feedback chat, sem herança

- Câmara: parado nunca roda sozinha (antes realinhava atrás da cara sem input); só realinha devagar enquanto anda e após deslize manual expirar. Endless: deslize manual manda, offset ±38°, volta ao centro devagar (antes follow ignorava manual e lutava com o dedo). Zona morta anti-tremor no swipe.
- Chat local sem chave/modelo: `/feedback fixe|mais ou menos|não fixe <nota>` guarda lição já (meio nunca positivo); `repor mapa limpo`/`fechar jogo` faz backup e repõe só personagem+mapa, tudo desligado.
- Sem herança: blueprint reseta HUD (vida 100, ícone, munições off), carregador/reserva 0 fora de tiros, escudo/capacete viram mochila fora de FPS/híbrido.
- Performance: HUD React ~12Hz (frame%8) em vez de ~20Hz.
- Prova final: Android do Joao — câmara parada estável, Subway deslize sem luta, /feedback, repor mapa limpo.
