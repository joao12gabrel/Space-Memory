# v322 — Usar mais a SerpApi, sem desperdiçar quota

Pedido do Joao (2026-12-16, captura do dashboard): só **2 pesquisas usadas
de 250/mês**. A SerpApi estava ligada (v289/v302/v306) mas pesquisava
pouco: 1 consulta por criação e reutilização agressiva. A chave é dele,
só nas Definições do telemóvel — nunca em chat, nunca nos testes.

## O que mudou

1. **Criação pesquisa a sério** (`researchForGame` em `App.tsx`):
   género/variante nova (penáltis, câmaras, casa abandonada,
   esconde-esconde, ondas), pesquisa falhada ou antiga (>7 dias por
   confirmar, >45 dias confirmada) faz **2 consultas objetivas**
   SerpApi em paralelo — regras do género + HUD essencial/exclusões —
   junto às fontes grátis; a 3.ª consulta (visual/YouTube) entra nas
   referências visuais (v306). Fontes deduplicadas, filtradas por
   relevância e validadas pelo principal/crítico Super (v296, que já
   recebe a pesquisa guardada no prompt). Resultado guardado como
   pesquisa aprendida por género (v302): «Fixe» confirma e reutiliza
   sem gastar; «Não fixe» invalida e força estudo fresco.
   A mensagem diz «pesquisei agora com SerpApi (N consultas)» vs
   «reutilizei a pesquisa aprendida», com o contador do mês.
2. **Orçamento com contador e tetos** (`serpApiBudget.ts`, novo):
   contador local das pesquisas feitas **nesta app** (Google + YouTube
   via SerpApi contam os dois, nas duas rotas). Teto diário
   configurável nas Definições (1–100, defeito 20), teto mensal duro
   **250** (plano grátis atual) com aviso a partir de **230** — nunca
   estoura sem avisar; sem orçamento, fontes grátis e reutilização
   continuam, dito na mensagem. Contador hoje/mês visível nas
   Definições junto ao campo da chave.
3. **Estudo periódico dentro da app** (`dailySerpApiStudy`): no
   arranque (5 s depois, sem bloquear), 1 género/dia sem pesquisa
   confirmada ou com regra antiga é estudado com 2 consultas
   objetivas e guardado por confirmar; nota do estudo visível nas
   Definições. Só com chave + pesquisa web ligada + orçamento; sem
   fontes reais não marca estudo feito.
4. **Sem chave**: fontes grátis atuais e mensagem honesta, como antes.

## Testes

- `validateSerpApiBudget`: decisão dia/mês, aviso aos 230, rolagem de
  dia/mês, clamp do teto.
- `validateResearchMemory`: 3 consultas objetivas, géneros de estudo,
  nota «pesquisei agora com SerpApi».
- Parser SerpApi/YouTube com fixtures (sem chave real, sem contar
  orçamento nos fixtures).
- `tsc --noEmit` limpo, build Vite OK, tester das Definições com check
  v322 novo.

## Por provar no telemóvel do Joao

Cabeçalho v322; criar um género/variante nova e ver a mensagem
«pesquisei agora com SerpApi» com o contador a subir nas Definições e
no dashboard SerpApi (2 → mais); estudo diário a aparecer nas
Definições; teto diário a travar quando atingido.
