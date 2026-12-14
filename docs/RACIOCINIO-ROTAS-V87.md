# Raciocínio Básico/Médio/Super em todas as rotas — v87 (2026-12-14)

Verificado no código: o perfil do modo (instrução, janela de histórico
6/10/16 mensagens, lições 4/8/14, caracteres de fontes, temperatura,
max_tokens 900/1800/3200 e prazo) é aplicado a Gemma 4, OpenRouter, Groq,
reservas Gemini/SambaNova/Cohere, Render e Ollama (options
temperature/num_predict).

Correções v87:
- Verificador segundo modelo + anti-repetição/anti-template/sandbox repair
  escala com o modo: 1200 tokens/9s (Básico), 2000/14s (Médio),
  3200/18s (Super). Antes era sempre 2600/18s.
- Janela de memória exata do modo também em correções (antes Básico
  alargava para 10 contra o indicador 6; o código anterior já vai no
  contrato de correção).
- Ollama recebe temperature/num_predict do modo.

Dano às APIs: nenhum estrutural. Só consome quota/tokens e tempo;
Super pesquisa mais, verifica sempre e pode fazer chamadas extra de
verificação/reparação. Contadores v86 mostram esse uso hoje.
