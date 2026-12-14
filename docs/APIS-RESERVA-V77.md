# APIs reserva grátis v77 (pesquisa 2026-12-14)
Ordem automática: Groq → OpenRouter/Ember → Gemini → SambaNova → Cohere → Render → Ollama → local.
Crítico/sandbox: reservas primeiro (família diferente), depois OpenRouter/Groq.
- Gemini Flash-Lite: free tier quotas por projeto no AI Studio (Flash-Lite ~15 RPM/500 RPD reportado); imagem API não grátis. Chave só no telemóvel.
- SambaNova: free sem cartão, 20 req/dia/modelo, 200k tokens/dia/modelo, gpt-oss-120b; modelos preview podem sair.
- Cohere trial: 1.000 chamadas/mês, 20/min chat, Command A+; trial uso pessoal/não comercial.
- Cloudflare Workers AI: 10.000 neurons/dia partilhados texto+imagem, sem CORS direto; só via Render, não ligado como reserva direta.
- Cerebras: sem free permanente, trial $5/30 dias com cartão — fora. Mistral: free sem API — fora. GitHub Models: retirado 2026-07-30 — fora. LLM7: free não publicado/instável — só Render.
- CORS das reservas só se prova com Testar no telemóvel; falha cai para a próxima rota, nunca inventa resposta.
