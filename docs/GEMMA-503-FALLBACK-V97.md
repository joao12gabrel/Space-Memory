# Gemma AI Studio HTTP 503 — diagnóstico e fallback v97

Data: 2026-12-14

## Diagnóstico

O screenshot mostrava `Gemma 4 31B (AI Studio) respondeu HTTP 503 (quota/chave/modelo no projeto AI Studio)`. Essa frase misturava causas diferentes e deitava fora o corpo do erro Google.

- **HTTP 503 UNAVAILABLE**: capacidade temporária da Google/modelo sobrecarregado. Não prova chave errada nem quota esgotada. Ação: retry curto e fallback de modelo/rota.
- **HTTP 429 RESOURCE_EXHAUSTED**: limite/quota do projeto AI Studio. Quotas são por projeto, não por chave; outra chave do mesmo projeto não resolve. Confirmar Rate Limits do projeto e retryDelay/reset.
- **HTTP 401/403**: chave/projeto sem permissão, API não ativa ou restrição da chave.
- **HTTP 400/404**: pedido/modelo não aceite ou modelo indisponível para projeto/região/chave.

## Correção

- O corpo de erro do fornecedor é lido e resumido sem expor chaves: status Google, mensagem, quotaMetric/quotaId e retryDelay quando existirem.
- Botão **Testar** Gemma: modelo escolhido → retry curto se transitório → outro Gemma (31B→26B A4B) → Gemini Flash-Lite com a mesma chave → OpenRouter Gemma 4 :free se houver chave OpenRouter.
- Chat: Gemma escolhido → outro Gemma → Gemini Flash-Lite mesma chave → ordem normal OpenRouter/Groq/reservas. Sem repetir Gemini depois na mesma mensagem.
- Mensagens distinguem capacidade 503, quota 429 por projeto, chave/projeto 401/403 e modelo 400/404, com próximo passo.
- Cooldown mais curto para capacidade temporária (30s) do que para autenticação (180s).

## Limite honesto

Sem a chave do Joao neste ambiente, não foi possível provar qual fallback responde no telemóvel dele. A prova final é tocar **Testar** na v97: a mensagem agora diz exatamente que modelo falhou, porquê e que fallback respondeu.
