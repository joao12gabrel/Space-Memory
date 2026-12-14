# Colaboração dual v100

Pedido do Joao (2026-12-14): usar dois modelos a trabalhar juntos no código/programação (Gemini/Gemma + NVIDIA ou Groq), em vez de só um responder.

## Como ficou
- **Simples / médio sem código:** um só modelo (poupa quota e tempo).
- **Complexo / código / correção / Super / anexos:** rascunho Gemma/Gemini (ou a rota que responder se o Gemma estiver em baixo) + crítico **NVIDIA Nemotron direto → OpenRouter Nemotron :free → Groq Llama 70B**. O crítico devolve a **versão final fundida** (mantém o bom, corrige o mau), o sandbox retesta a fusão e, se falhar, mantém-se o rascunho.
- A resposta mostra os dois modelos no rótulo (`Dual: X + Y`) e uma nota 🤝 com o que foi corrigido.
- Reparação de sandbox/anti-repetição/anti-template já conta como colaboração e não gasta uma segunda chamada de crítico.

## "A pensar" preso — corrigido
- Crítico com **orçamento total de tempo** (antes tentava 4 modelos NVIDIA + OpenRouter + Groq + reservas em série = minutos).
- Streaming: texto já recebido não é deitado fora em timeout/idle; última linha SSE sem newline é aproveitada.
- Cabeçalho/bolha mostram a fase real: a responder / a verificar (Dual/sandbox), em vez de "A pensar"/"a escrever ao vivo" presos durante a verificação.
