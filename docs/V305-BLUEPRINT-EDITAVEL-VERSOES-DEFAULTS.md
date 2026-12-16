# v305 — Blueprint editável, versões, defaults aprendidos, validação de esquema

Pedido do Joao (2026-12-16): que repositório pode auxiliar os blueprints, e
melhorar os blueprints — editáveis no painel, versões com voltar atrás,
defaults aprendidos do feedback.

## Auditoria de repositórios (fontes web, dez 2026)

| Candidato | Licença | Peso (gzip) | Veredito |
|---|---|---|---|
| Zod 4.6 | MIT | ~22 KB (mini ~4,7 KB) | Recusado: o blueprint é um objeto nosso, já tipado e sanitizado; validador próprio leve (~2 KB) cobre o esquema sem dependência. |
| Ajv 8.20 | MIT | ~32–38 KB | Recusado: JSON Schema/JIT com eval — peso e CSP sem ganho; não consumimos schemas externos. |
| Rete.js 2 | MIT core (2 plugins CC-BY-NC-SA) | ~55 KB com render React | Recusado: editor de nós é pesado e mau no telemóvel; armadilha de licença nos plugins avançados. Painel de interruptores serve o Joao melhor. |
| LiteGraph.js | MIT | ~50 KB | Recusado: parado desde 2024, canvas imperativo. |
| XState 5 | MIT | ~14 KB | Recusado: sem máquina de estados complexa por resolver; cérebros NPC/híbrido já tratam. |
| Immer / fast-json-patch | MIT | — | Recusados: histórico guarda o blueprint inteiro (pequeno, máx. 8); diff/patch não poupa nada real. |
| Miniplex (ECS) | MIT | já dentro | Mantido: simulação do blueprint continua nele. |

Conclusão honesta: nenhum repositório novo provou ganho; o ganho estava
em ligar o blueprint ao painel/chat/feedback, que é o que esta versão faz.

## O que entrou (`blueprintEditor.ts`)

1. **Blueprint editável no painel** (Jogo 3D → Jogo jogável → 🧩 Blueprint):
   interruptores de sistemas/HUD/acessórios (moedas, vida, munições, armas,
   inventário, minimapa, GPS, equipas/placar, feed de abates, power-ups,
   missões, fôlego, cobertura, nomes, pontos, checkpoint, espectador, loja)
   e câmara (atrás/1ª pessoa/lateral/de topo). A cena/HUD reagem já, sem
   reconstruir o mapa nem perder edições; snapshot antes de cada edição.
2. **Versões do blueprint**: histórico curto (máx. 8) com «↩ Blueprint
   anterior» / «↪ Refazer blueprint», além do snapshot/rollback da cena v294.
3. **Edição por chat**: «blueprint: liga minimapa», «blueprint: desliga as
   moedas», «blueprint: câmara primeira pessoa» — aplica no jogo aberto,
   snapshot antes, sem código para copiar.
4. **Defaults aprendidos**: feedback «Fixe» guarda sistemas/câmara/tempo do
   género; criações seguintes do mesmo género aplicam-nos e a mensagem diz
   «🧩 Apliquei os defaults que aprendeste com Fixe…». Género/mapa/objetivo
   nunca mudam pelos defaults.
5. **Validação de esquema leve própria** (`validateBlueprintSchema`):
   género/ambiente/câmara/paleta/variáveis/relevant verificados antes de
   aplicar — nenhum blueprint inválido chega à cena.

Intactos: híbrido interno, Super/visão/confiança v296, pesquisa SerpApi
aprendida + HUD essencial v302, Yuka/BVH/cidade v297, FPS viewmodel v298,
snapshot/rollback v294.

## Testes

- `validateBlueprintEditor` true: editar minimapa liga lógica+HUD e o
  blueprint; voltar atrás desliga; refazer religa; esquema inválido
  recusado; chat «desliga as moedas» parseado; Fixe guarda defaults e a
  criação seguinte aplica (munições ligadas, moedas desligadas, câmara 1ª
  pessoa) com nota.
- `validateBlueprintEcs` true; varredura FPS 23 / futebol 43 / triplo 76 /
  cidade 116 / Subway 120 objetos, sem regressão.
- `tsc --noEmit` limpo; build Vite OK (marcador
  `blueprint-editavel-versoes-defaults-v305`); tester 🎉 Tudo a funcionar.

## Falta provar no telemóvel do Joao

Cabeçalho v305; editar blueprint no painel e ver HUD/sistemas reagirem;
voltar atrás/refazer blueprint; «blueprint: liga minimapa» no chat; dar
«Fixe» e criar outro jogo do género vendo os defaults aplicados.
