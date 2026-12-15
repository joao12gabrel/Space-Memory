# v289 — SerpApi nas Definições e nas fontes de pesquisa

Pedido do Joao (2026-12-15): abrir o sistema SerpApi para a Space Memory,
para ajudar a pesquisa e as fontes usadas para validar/treinar cada coisa.

## O que entrou

- Campo **SerpApi — chave opcional** nas Definições, junto às fontes de
  jogos (RAWG), com link para `serpapi.com/dashboard`.
- A chave fica só no **cofre cifrado deste aparelho** (`serpApiKey` em
  `SECRET_SETTING_FIELDS`): fora de `localStorage` em texto simples, fora
  dos backups e nunca enviada no chat.
- Com chave guardada, `searchWebWithSources` junta fontes
  **SerpApi · Google** (resultados orgânicos HTTPS, título/link/resumo)
  às fontes existentes (Render, FreeToGame/Openverse/RAWG, Wikipedia,
  GitHub/StackOverflow), para validar regras/géneros/referências.
- Query minimizada (máx. 160 caracteres, sem segredos/emails/código),
  pedido direto do aparelho para `serpapi.com/search.json`
  (`engine=google`, `hl=pt`, `gl=pt`, 5 resultados), timeout de 8 s.
- Sem chave, com quota esgotada ou se a SerpApi/CORS falhar, nada parte:
  as outras fontes continuam e nenhuma fonte é inventada.
- Plano grátis atual indicado na app: **250 pesquisas/mês** (confirmado
  no dashboard do Joao e em leituras datadas da página de preços).
- Cache de pesquisa distingue SerpApi ligado/desligado sem guardar a chave.

## Testes

- `validateSerpApiResearch()` via tsx: parser só aceita HTTPS, remove
  duplicados, origem `SerpApi · Google`, URL com engine/hl/gl certos.
- Check `serpapi-pesquisa-fontes-v289` nas Definições e no tester.
- `tsc --noEmit` limpo; build Vite; tester completo.

## Prova final no Android do Joao

Colar a chave SerpApi só nas Definições da app (nunca no chat), confirmar
cabeçalho v289 e pedir uma pesquisa/jogo com fontes para ver fontes
`SerpApi · Google`. Sem a chave dele não foi possível provar a chamada
real nem o comportamento CORS no Android.
