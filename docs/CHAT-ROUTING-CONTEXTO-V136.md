# Space Memory v136 — routing/contexto do chat

Correções das capturas de 2026-12-15 00:22:

- **Groq HTTP 404**: Llama 3.3/3.1 saíram do Groq free/developer; modelos atuais
  `openai/gpt-oss-120b` → `openai/gpt-oss-20b`, com migração automática do
  modelo guardado no telemóvel. Crítico Groq também atualizado.
- **OpenRouter HTTP 200 vazio**: corpo/stream com erro ou sem texto já é
  detetado e explicado («resposta vazia (HTTP 200 sem texto)») e tenta o
  próximo modelo; Muse Ember expirado sai da ordem/default.
- **Prazo Básico**: 9s → 20s (histórico 12 → 16), para Groq/OpenRouter
  falharem e ainda chegar ao Gemini/reservas em vez de «Limite do modo Básico».
- **JSON de ferramenta** (`{"tool":"search"...}`): nunca aparece; se o modelo
  devolver só isso, a app executa a pesquisa e pede a resposta real a outro
  modelo. Streaming também filtra.
- **Caixa de esclarecimento absurda**: nunca sobre erros, citações ou
  follow-ups («mais detalhes»); confiança de conhecimento geral deixa de ser
  31–42% alarmista. Mensagens de erro não têm painel de qualidade.
- **Contexto/memória**: prompt real separado da citação (`quotedContext`),
  histórico limpo (sem erros, notas Dual/sandbox, JSON de ferramenta nem
  duplicados), resumo antigo vai no system prompt, pesquisa de follow-up usa
  o contexto citado e resposta repetida em follow-up é desenvolvida por
  segundo modelo.
