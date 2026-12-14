# Dual AI — Economizar Gemma (~30%) — v88 (2026-12-14)

Ideia do Joao: não gastar Gemma em tudo; dividir o chat entre IAs para o Gemma durar mais.

- Toggle Definições: **Economizar Gemma (Dual AI ~30%)**, ligado por defeito; desligado volta a Gemma principal em tudo. Preferência manual de provedor continua a mandar.
- Complexo/importante/código/correção/Super/anexos/fontes: Gemma primeiro, OpenRouter verificador, Groq terceira rota.
- Simples/Básico: Groq → OpenRouter (evita modelos Gemma) → Gemini/SambaNova/Cohere → Render/Ollama → Gemma só reserva.
- Médio: Gemma enquanto a quota de hoje estiver equilibrada; se Gemma passar de 35% com pelo menos 10 pedidos, médio também vai para as outras IAs até voltar a ~30%.
- Contadores v86 ganham barra **Equilíbrio Dual AI**: % Gemma hoje vs meta ~30%.
- Qualidade preservada: mesma memória/regras/lições/janela por modo de raciocínio, sandbox e anti-repetição; correções e Super continuam com segundo modelo crítico.
