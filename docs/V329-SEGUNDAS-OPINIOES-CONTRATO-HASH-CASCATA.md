# v329 — Segundas opiniões (AI Studio + Claude): contrato local, hash, cascata

Pedido do Joao (2026-12-16): implementar o melhor das duas segundas
opiniões, adaptado sem reescrever. Comparação e decisões:

## Convergências aceites e implementadas

1. **Versão visível + atualização fiável** — `web/version.json` passa a
   trazer `hash` de build; `appVersion.ts` (`APP_BUILD_HASH`,
   `fetchLatestVersion` sem cache, `hasUpdate`) e o script inline do
   `web/index.html` detetam versão maior **ou mesma versão com hash
   novo** (redeploy) e mostram banner/recarregam limpando SW/caches.
   Ataca o anunciado≠servido do Pages/cache.
2. **Validador local executável como autoridade** — novo
   `genreContract.ts`: contrato por género (15 categorias) sobre a cena/
   blueprint reais — entidades obrigatórias por género, sistemas sem
   em-falta, HUD só essencial, câmara do género, controlos nomeados,
   animações definidas, arranque sem erros (coordenadas finitas, cena
   não vazia) e smoke de inputs sintéticos determinístico. Relatório
   passou/falhou/**não verificado** (toque/FPS/som Android nunca é
   fingido). Linha do contrato entra na mensagem de criação; a
   confiança verificada só conta diagnóstico limpo se o contrato
   passar; visão/IA são sinal secundário.
3. **Cascata/quota** — género conhecido com pesquisa confirmada não
   gasta SerpApi (já existia, agora registado); `cascadeDecision`:
   contrato limpo + confiança ≥85 poupa crítico e visão, contrato
   limpo com confiança média chama crítico sem visão, contrato/híbrido
   com problemas chama os dois. **Ledger simples de quota**
   (`recordQuotaEvent`/`quotaLedgerNote` em `serpApiBudget.ts`, sem
   chaves) visível nas Definições junto ao contador SerpApi.

## Divergências registadas, não implementadas já

- **Iframe descartável invasivo** para smoke do jogo gerado: recusado
  por agora — peso/risco no Android e o smoke sintético + contrato
  cobrem a parte provada sem hardware.
- **Reduzir a 1 modelo**: recusado — a regra do Joao é nunca depender
  de um só modelo; principal/crítico/visão continuam, só gastam onde
  o contrato local não chega.
- **Zod**: reavaliado com evidência — o validador próprio (~2 KB,
  blueprint + contrato) cobre esquema e contrato sem dependência
  nova; Zod não prova ganho no telemóvel. Recusado outra vez.

## Testes

`tsc --noEmit` limpo, build Vite OK, tester completo verde com check
nova v329 nas Definições e no `tests/tester.mjs`.

Falta provar no telemóvel: cabeçalho v329, banner quando sair versão/
hash novo, linha do contrato numa criação, ledger a registar poupança
SerpApi/crítico, feedback dentro da app.
