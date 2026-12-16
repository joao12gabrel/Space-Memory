# v311 — Luta com rondas + género puro + HUD limpo + noite escura

Correções dos defeitos provados no teste browser de 2026-12-16 (v293→v298 servidas), construídas sobre a v310 sem reverter nada.

## 1. Comentário de código visível no HUD
`// v295 contador de onda no HUD` estava depois de um `)}` dentro do JSX do `Game3DPreview`, por isso renderizava como texto no HUD de FPS, futebol e luta. Removido. O tester passa a falhar se algum `)} // vNNN` voltar ao preview.

## 2. Género puro nasce limpo à primeira
«Jogo de futebol puro» caiu em híbrido Minecraft+futebol+shooter herdado (76 objetos) e só ficou puro à 3ª tentativa. Novo `pureGenreAsk` («puro/pura/só/apenas/sem híbrido») manda em todas as rotas — blueprint, chat criador, skill do zero e bases de género: híbridos duplo/triplo e Subway+tiros nunca disparam com puro, e o plano pendente híbrido é limpo na criação direta. «Não fixe: quero só futebol, sem híbrido» também classifica logo como puro na correção seguinte. Asserção: futebol puro aplicado por cima do triplo nasce sports, sem blocos/munições/inimigos shooter, HUD sem vida.

## 3. Luta 1v1 com rondas a sério
Não existia base de género de luta — caía no genérico. Agora:
- Base `fighting` nas bases de género (ringue, controlos soco/pontapé/defender, sistemas rondas/vitórias/duas barras/tempo; espectador/munições/GPS desligados), defaults ditos com «sem perguntas»: melhor de 3, 60s/ronda.
- Blueprint: sistema `rondas-luta`, variáveis `ronda=1`, `vitorias_jogador=0`, `vitorias_rival=0`, `tempo_ronda=60`; entidades ringue + 2 lutadores + rondas; cena com lona, postes e cordas; `roundTimerSeconds=60`.
- Runtime (`fightingRounds.ts`, lógica pura testável): Ronda 1/3 e vitórias no HUD, barra de vida do rival ao lado da do jogador, tempo da ronda a contar; fim por KO ou aos 60s por mais vida (empate não conta); entre rondas vida repõe e posições voltam; ganhar 2 rondas fecha o combate. KO na luta já não cai na morte genérica.
- Correção de luta pelo chat nunca cai em Build Game Chat genérico, e as sugestões depois de Build Game Chat num jogo de luta já não propõem espectador/munições.

## 4. FPS noturno escuro de verdade
A noite só escurecia o céu (hemi 0.75, sol 1.0 — paredes/chão claros demais). Agora hemi 0.32, sol 0.38, exposição 0.62 e fog mais escuro: escurece de forma visível sem ficar preto total.

## Testes
- `tsc --noEmit` limpo; build Vite OK; tester **230 ✅, 0 ❌** (inclui check v311 com asserção anti-comentário no HUD).
- Validadores: blueprint, rondas de luta, negações/puro, HUD essencial e bases de género todos verdadeiros.
- Varredura de cenas sem regressão: FPS 23, sobrevivência 26, futebol puro 43, luta 16, triplo 76, Subway 120, Minecraft 35, pesca 36, kart 32, plataformas 14, cidade 116. Diagnósticos restantes são sugestões pré-existentes (materiais/orientação), não regressões desta versão.

## Por provar
Cabeçalho v311 servido pelo Pages; no telemóvel: futebol puro à primeira depois de um híbrido, luta com Ronda 1/3 + duas barras + KO/tempo a avançar rondas, HUD sem texto interno, arena noturna escura mas legível — com feedback dentro da app.
