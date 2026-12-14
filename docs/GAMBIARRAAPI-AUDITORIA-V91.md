# Auditoria gambiarraapi.cloud/apis?kind=free_plan (2026-12-14)

A página é um diretório/marketplace de terceiros, não uma API oficial.
Entradas vistas: Zro, Coarena, ZhangYu/NightRouter, xKiro, UnoRouter,
Aion Labs, BazaarLink, Inferbase, Token Harbor, OpenRouter, ElevenLabs.

Conclusão de segurança/ToS:
- Claude grátis via relays (Coarena/ZhangYu/xKiro/UnoRouter/Token Harbor):
  a API oficial Anthropic não tem free tier nem créditos de registo; o plano
  Free é só chat. "Claude Opus/Sonnet grátis" num gateway intermédio implica
  créditos/subscrições de terceiros agrupados, identidade do modelo não
  verificável, prompts a passar por intermediário desconhecido e risco de
  corte/conta. O próprio xKiro diz que Claude só está no xKCode, não na API
  crua. NÃO ligar à Space Memory.
- Gemini grátis: a rota oficial e segura é Google AI Studio, já ligada
  (Gemma 4 principal + Gemini Flash-Lite reserva com a chave do Joao).
  Relays chineses de Gemini não acrescentam nada e só adicionam risco.
- OpenRouter: gateway estabelecido, já ligado; é por ele que o Nemotron 3
  Ultra :free entrou na v91 com limites publicados.
- ElevenLabs: oficial, free ~10.000 caracteres/mês de TTS; opcional futuro
  com conta/chave do Joao. Não ligado agora (voz do browser + Groq Whisper
  chegam; evitar mais uma chave sem necessidade).
- Restantes gateways pequenos (Zro, Aion, BazaarLink, Inferbase): sem
  reputação/termos verificáveis suficientes para dados pessoais do Joao.

Regra mantida: só rotas oficiais ou gateways estabelecidos com limites e
termos claros (AI Studio/Gemma, OpenRouter :free, Groq, SambaNova, Cohere,
OVH/Kavel/AI Horde). Nada de relays "Claude grátis".
