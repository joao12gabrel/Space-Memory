# v319 — Estudo de regras por categoria + aprendizagem permanente

Pedido do Joao (2026-12-16): pesquisar as lógicas de cada categoria —
como o personagem anda/corre, o que mata/perde/ganha, HUD sim/não,
controlos, animações, acessórios, câmara — e guardar como conhecimento
permanente, para ao criar um estilo X a ferramenta já saber exatamente
o que esse jogo tem de ter, sem perguntar sempre nem herdar de outro.
Exemplo dele: endless não tem barra de vida; bater no comboio em
velocidade é fim imediato; tropeçar ≠ bater.

## O que entrou
- Novo `app/src/services/genreRules.ts`: 15 categorias com regra
  completa (FPS, sobrevivência, luta, futebol/penáltis, pesca,
  endless, kart, plataformas, sandbox voxel, cidade, aventura/RPG,
  labirinto, terror escapar/câmaras/casa, tower defense,
  esconde-esconde).
- Ligado à validação IA Super (`genreRuleNote` no prompt do
  validador), ao blueprint/híbrido via HUD essencial e bases de
  género, e ao feedback: «Fixe» confirma a regra do género,
  «Não fixe» com nota guarda a correção aprendida
  (`sm_genre_rule_corrections_v319`) e ela entra nas próximas
  validações/criações desse estilo.
- Correções do estudo: endless puro sem barra de vida de vez (base,
  `inferHudForIdea` e HUD essencial concordam; bater de frente =
  fim, roçar = tropeçar); cidade sem barra de vida por defeito.

## Regras por categoria (resumo)
| Categoria | Movimento | Ganha/perde | HUD sim | HUD não |
|---|---|---|---|---|
| FPS | andar/sprint/agachar/mirar abranda | vida 0 perde; limpar vence | vida, arma+munições, mira | taça, moedas, ondas, hotbar |
| Sobrevivência | FPS + reabastece entre ondas | vida 0 termina | + onda/restantes | taça, placar |
| Luta | frente a frente, saltar/agachar | KO/tempo, melhor de 3 | 2 barras, ronda, tempo | munições, espectador |
| Futebol | correr/passar/chutar, bola física | placar no apito; ninguém morre | placar, relógio | vida, armas, moedas |
| Pesca | cais devagar, lançar/esperar/recolher | sem derrota dura | peixes | vida, munições, minimapa |
| Endless | corre sozinho, acelera, 3 faixas | frente = fim já; lado = tropeça | distância/pontos, moedas, multiplicador, power-up | **barra de vida**, mira |
| Kart | acelerar/travar/virar, bater abranda | voltas/tempo, pódio | volta/tempo, posição, minimapa | vida, munições |
| Plataformas | mover/saltar, checkpoint | meta vence; cair volta | estrelas, vidas da variante | munições, equipas |
| Sandbox | blocos colocar/remover | criativo livre; sobrevivência volta à base | hotbar, vida só sobrevivência | placar, kill feed |
| Cidade | passeios, conduzir, semáforos | sem derrota dura | minimapa | vida, munições, placar |
| Aventura | explorar/interagir | missões; vida 0 ponto seguro | vida, missão, inventário | kill feed, faixas |
| Labirinto | devagar, chaves/portas | sair vence | chaves, tempo se ligado | vida, munições |
| Terror | devagar/furtivo, lanterna, fôlego | escapar vence; apanhado perde; 3 flashes afugentam | bateria, chaves, sanidade | munições, placar, moedas |
| Tower | colocar/melhorar/vender torres | ondas vence; base 0 perde | moedas, vidas da base, onda | vida do jogador |
| Esconde-esconde | disfarçado devagar, quieto | tempo escondido vence; apanhado perde | tempo, estado | vida, munições, placar |

Controlos, animações, acessórios e câmara de cada uma estão em
`GENRE_RULES` (fonte única lida pela validação).

## Fontes (pesquisa web 2026-12-16, sem chave; SerpApi só em uso real)
- Endless: 3 faixas, deslizar/saltar/rolar, velocidade sobe, frente
  termina e lado tropeça, sempre uma faixa livre, moedas/power-ups:
  https://playpile.net/play/subway-run-endless-train-runner-game/ ·
  https://gamenow.us/en/games/marketrun/ ·
  https://tutorialscenter.com/unity/project-endless-runner
- FPS: HUD vida/armadura, arma+munições, mira, sprint/agachar/mirar:
  https://merkmayhem.com/guide/combat ·
  https://manual.washoi.net/player/hud.html
- Luta: melhor de 3, KO/tempo por vida, barras espelhadas + timer:
  https://browsergamehub.io/games/friday-fighters ·
  https://github.com/randroids-dojo/blockpunchkick/blob/HEAD/Docs/GDD.md
- Tower: caminho, torres com custo, economia fechada, ondas, vidas:
  https://gamegenres.labtecnosocial.org/en/generos/tower-defense/ ·
  https://github.com/leigest519/opengame/blob/HEAD/agent-test/docs/modules/tower_defense/design_rules.md
- Restantes categorias: bases/regras já validadas nas versões
  anteriores (v268–v318) e referências aprendidas por género;
  nenhum asset/nome comercial copiado.

## Testes
`validateGenreRules` (15 categorias completas; endless sem vida e
fim imediato; futebol sem morte; tower vidas da base) + check v319
nas Definições + tester. Falta provar no telemóvel do Joao:
cabeçalho v319, criar endless sem barra de vida, feedback a
confirmar/corrigir regra e a aparecer na criação seguinte.
