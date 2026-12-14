# Sessão autónoma de testes v89 (2026-12-14)

Testado: chat simples/complexo Dual AI, médio acima da meta, memória, correção anti-repetição + toque, cartão de código, desenho por código (gato+cão, gato astronauta, casa), contadores Dual, pesquisa com fontes Wikipedia PT, YouTube preview, imagem real OVH, menu/definições/galeria/editor por testador, layout em fluxo.

Falhas encontradas e corrigidas:
- Anti-template mantinha "Snake Tático" no heading markdown fora do bloco de código. `restyleAnswer` agora varia a resposta inteira.
- Timeout OVH (120s neste IP) aparecia como "aborted" vago. `fetchWithTimeout` distingue timeout de cancelamento e diz o tempo limite.

Limites honestos: sem browser real de telemóvel nem chaves do Joao neste ambiente; OVH não gerou imagem neste IP dentro de 120s (reserva Kavel/AI Horde continua no fluxo da app); YouTube devolveu só metadata aqui.
