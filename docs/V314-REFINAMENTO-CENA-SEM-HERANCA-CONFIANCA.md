# v314 — Refinamento aplica à cena, sem herança entre géneros, confiança honesta

Teste browser 2026-12-16 (v293→v310) provou três defeitos:

1. **Refinamentos caíam em rotas genéricas** (Build Game Chat/Mapa) que só
   guardavam lógica: pôr do sol não entrava, 2.ª caixa de munições não
   aparecia, bancadas no estádio não entravam, peixe dourado não
   aparecia, HUD de munições ficava desligado — e a app dizia feito.
2. **Herança entre géneros**: título/menu/HUD/estado do jogo anterior
   vazava (Shooter FPS sobre pesca, Arena FPS na luta, vida/corações a
   regressar no futebol, árvores visíveis com painel a dizer 0).
3. **Confiança otimista**: «cena×plano sem problemas» 70–85% com
   heranças visíveis.

## O que mudou

- Novo `sceneRefine.ts`: refinamento do jogo aberto aplica **à cena**
  com snapshot antes — hora do dia (pôr do sol/noite/dia) no mundo,
  caixa de munições (2.ª incluída, contada) + sistema/HUD de munições,
  bancadas do estádio (3 filas dos dois lados), peixe dourado raro,
  props nomeados (barril/cone/bandeira/tocha/cartaz/cobertura/kit de
  vida), «tira as árvores» (objetos fora + densidade 0, painel e cena
  concordam) e «sem vida/corações» fora do HUD. O que não sabe fazer
  devolve `ok=false` com o motivo — nunca «feito» sem mudar
  objetos/HUD. Rota no chat antes do Build Game Chat; criação de jogo
  novo continua a vencer.
- **Sem herança**: ressincronização do blueprint (stamp v314) corrige
  nome do projeto e menu para o título do plano e põe densidade de
  árvores a 0 em arena/campo/ringue/pista/metro; pedido explícito
  «sem vida/corações/munições/moedas/minimapa/GPS» desliga no blueprint
  mesmo contra género/defaults aprendidos.
- **Híbrido** ganhou `genreInheritanceIssues` + regra `heranca-genero`:
  deteta título/menu de shooter herdado, nome ≠ plano, vida/corações
  fora do género e árvores visíveis com densidade 0/arena/campo;
  um clique limpa título/menu/HUD/árvores sem reconstruir o jogo.
  Entra na autocorreção da criação.
- **Confiança honesta**: `verifiedConfidence` aceita divergências
  nomeadas e penaliza (−15 cada, máx. −45, com os nomes na linha);
  a criação passa as heranças detetadas. Sem 70–85% com herança visível.

## Testes

- `validateSceneRefine` (pôr do sol, bancadas ≥6, peixe dourado, 2
  caixas de munições + HUD, HUD munições, sem árvores, sem vida,
  falha honesta), `validateHybridFix` (herança Shooter FPS sobre pesca
  apanhada e limpa), `validateAiGameValidation` (divergências baixam
  para <55%), `validateBlueprintEcs`.
- `tsc --noEmit` limpo, build Vite OK, tester **233 ✅ 0 ❌**.

## Por provar no telemóvel do Joao

Cabeçalho v314; pedir «põe pôr do sol», «outra caixa de munições»,
«bancadas no estádio», «peixe dourado» e ver na cena; criar pesca/luta
depois de FPS e confirmar título/menu limpos; confiança com
divergência nomeada quando houver herança; feedback dentro da app.
