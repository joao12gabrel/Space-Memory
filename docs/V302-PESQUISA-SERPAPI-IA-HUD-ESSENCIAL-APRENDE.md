# v302 — Pesquisa SerpApi ligada às IAs + HUD essencial + pesquisa que aprende

Pedido do Joao (2026-12-16): o motor de busca dele (SerpApi, chave só nas
Definições do telemóvel) ligado às IAs para estudo/análise de cada jogo;
HUD só com o essencial do género; pesquisa/análise guardada e aprendida
com feedback. Construído sobre v298/v299/v300/v301 sem reverter nada
(colisão de numeração em paralelo: esta entrou como v302).

## Pesquisa ligada à IA
- `researchMemory.ts`: consultas objetivas por género (regras, HUD
  essencial, controlos, o que NÃO pertence) via `objectiveResearchQueries`.
- As três rotas de criação (plano, jogo do zero, chat criador) usam
  `researchForGame`: com chave SerpApi, `searchWebWithSources` junta
  SerpApi · Google às fontes grátis; sem chave, só fontes grátis e a
  mensagem diz isso. Fontes filtradas por relevância do género
  (`validateGamePlan`); principal/crítico Super recebem a pesquisa
  guardada no prompt de validação e descartam fontes fracas.
- Nunca se pede/mostra a chave; nunca se inventa fonte.

## HUD essencial por género
- `gameHud.ts`: `essentialHudElements` por género/variante (FPS:
  vida+munições; sobrevivência: +ondas; futebol: placar+relógio;
  Subway: pontos+moedas; etc.), `foreignHudElements` deteta taça/moedas/
  munições/vida/ondas/bomba genérica fora do género, `cleanHudForGenre`
  limpa. Blueprint e ressincronização de projeto antigo nascem limpos.
- Híbrido: nova regra `hud-fora-do-genero` — deteta e remove num clique
  (inclui variáveis onda/bomba fora do género).

## Pesquisa que aprende
- Guardada por género (fontes, consultas, usos) em localStorage.
- Feedback «Fixe» confirma → próxima criação do género reutiliza sem
  pesquisar tudo de novo («Reutilizei a pesquisa aprendida de X»).
- «Não fixe» invalida com nota → força pesquisa/validação nova.
- Sem confirmação: «Pesquisei agora… Dá Fixe se acertou».

## Testes
- Validadores `validateEssentialHud`, `validateResearchMemory`,
  `validateSerpApiResearch` verdadeiros (fixtures/parser; SerpApi real
  só prova com a chave dele no telemóvel).
- Varredura 10 géneros: diagnóstico híbrido vazio em todos; HUD FPS
  vida+munições sem taça/moedas; sobrevivência sem taça; Subway
  pontos+moedas sem vida; futebol sem vida/munições.
- `tsc --noEmit` limpo; build Vite OK (marcador v302 no bundle);
  tester completo verde.
- Por provar no telemóvel: cabeçalho v302, criação com chave SerpApi
  (fontes SerpApi · Google), reutilização após «Fixe», HUD limpo no jogo.
