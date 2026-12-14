# Zro/MoonMath reserva v92 (2026-12-14)

Verificado nas páginas oficiais zro.moonmath.ai/pricing e /docs:
- Serviço oficial da MoonMath, inferência privada para agentes de código,
  API OpenAI-compatível em https://zro.moonmath.ai/v1.
- Plano Free $0: uso diário grátis em DeepSeek V4.1 Flash, reset diário;
  quantidade exata não publicada. GLM aparece no catálogo/pago, não contar
  com GLM no free atual.
- Privacidade: zero retenção/sem treino é dos planos pagos; no free os
  pedidos usando a franquia diária podem ser retidos (logs). Sem dados
  confidenciais nesta rota.
- CORS verificado ao vivo: OPTIONS e GET /v1/models devolvem
  access-control-allow-origin: * (401 sem chave, como esperado). Funciona
  direto do browser/telemóvel com a chave do Joao guardada só no aparelho.

Integração: slot opcional "Chave Zro/MoonMath" nas Definições com Testar e
aviso de privacidade; modelo deepseek-v4.1-flash; cadeia de fallback depois
de Gemini/SambaNova/Cohere e antes do Render; também entra no verificador
de reservas. Chave fora dos backups. Sem chave, nada muda.
Conta/chave são do Joao: criar em zro.moonmath.ai, colar só na app.
