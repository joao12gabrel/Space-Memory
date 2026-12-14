# Contadores de uso — v86 (2026-12-14)

Definições → **📊 Uso hoje — Gemma · OpenRouter · Groq**.

- Conta pedidos reais feitos pela app hoje (Europe/Lisbon), por fornecedor:
  pedidos, sucessos, erros, último uso (data/hora, estado e modelo).
- Inclui rota principal, segundo modelo verificador, testes de ligação
  (Gemma/OpenRouter/Groq) e transcrição de voz Groq Whisper.
- Guardado só no telemóvel/browser (`localStorage`, chave `sm_usage_v1`);
  reinicia sozinho quando muda o dia. Botões **Atualizar contadores** e
  **Repor contadores**.
- Honestidade: é contagem local desta app, **não é a quota oficial**.
  - Gemma 4 AI Studio: sem número universal garantido; quota real por
    projeto no painel Rate Limits (relatos 30/min e 14.400/dia não são promessa).
  - OpenRouter `:free`: estimado 20/min e 50/dia, ou 1.000/dia após
    comprar pelo menos 10 créditos; confirmar na conta.
  - Groq: varia por modelo/conta no plano grátis; confirmar no painel Groq.
- Cancelamentos do utilizador não contam como erro.
