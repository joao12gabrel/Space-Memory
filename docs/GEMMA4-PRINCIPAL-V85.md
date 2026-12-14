# Gemma 4 principal — v85 (2026-12-14)

Ordem automática pedida pelo Joao:
1. **Gemma 4 principal** — Google AI Studio com a chave Google guardada no telemóvel: `gemma-4-31b-it` (31B denso, predefinido) ou `gemma-4-26b-a4b-it` (26B MoE, 3.8B ativos/token), selecionável nas Definições. Sem chave Google, OpenRouter `google/gemma-4-31b-it:free` → `google/gemma-4-26b-a4b-it:free`.
2. **OpenRouter verificador/analista** — segundo modelo crítico (`openrouter/free`) verifica factos/lógica/código/novidade e correções; se o OpenRouter gerou a resposta, o Groq verifica para não ser o mesmo juiz.
3. **Groq terceira rota** — reserva rápida de geração e voz Whisper.
Depois: Gemini Flash-Lite (mesma chave AI Studio), SambaNova, Cohere, Render, Ollama. Fallback honesto com causa; nunca resposta enlatada.

Verificação 2026-12-14:
- IDs AI Studio `gemma-4-31b-it` e `gemma-4-26b-a4b-it`; OpenRouter `google/gemma-4-31b-it:free` e `google/gemma-4-26b-a4b-it:free` listados como free, contexto 262.144, Apache 2.0.
- AI Studio: Gemma 4 free tier; Google não garante números universais — limites ativos por projeto no painel Rate Limits. Relatos de projetos em nov/dez 2026 apontam 30/min e 14.400/dia, mas a app não promete isso.
- OpenRouter :free: 20/min e 50/dia, ou 1.000/dia após comprar pelo menos 10 créditos, conforme conta/documentação de limites.
- Privacidade: free tier AI Studio pode usar prompts para melhorar produtos; não enviar dados sensíveis/chaves nos prompts. Chave só nas Definições do telemóvel, nunca no chat.
- Latência/quota: rotas free podem dar 429/503 em pico; cooldown e fallback para OpenRouter/Groq/reservas.

Aprendizagem conjunta: lições/memória/regras/feedback continuam partilhados; o crítico OpenRouter corrige e as correções/feedback viram lições para as próximas respostas do Gemma.
