# v34 — congelamento Definições/abas + SVG Pro + efeitos + stickman

## Causa do congelamento (reproduzida em jsdom, todos os scripts)
`classList.add/toggle` repetido gera MutationRecords mesmo sem mudança de
estado. O `clarify()` do v27 (observer de class em subtree) fazia
`body.classList.add('sm-overlay-open')` a cada mutação e o `syncOverlay()`
do v26 fazia toggle — ciclo infinito de microtasks ao abrir Definições:
timers parados, página congelada no Android.
Correções na fonte: guardas de estado em v26/v27/v33, overflow guardado
em v23, cartões das Definições preservados entre aberturas em v11
(renderSheet destruía/reinjetava cartões a cada clique), nav com guard.

## Melhorias
- SVG Pro: cores 4–32, detalhe 80–240, suavização (downscale + filtro de
  maioria), paleta median-cut, fusão vertical de faixas, grupos com nome
  de cor em pt-PT, comparar original ↔ SVG com slider.
- Efeitos diretos no modal da galeria: brilho/contraste/saturação/matiz/
  desfoque ao vivo, presets Vivo/PB/Quente/Frio, rodar/espelhar, guardar
  nova versão sem perder a original.
- Stickman por código: 6 poses, 4 cenas, efeitos, balão de fala,
  guardar PNG na galeria e vídeo WebM 3s.
- Galeria avançada: ordenar, filtrar por origem, densidade da grelha,
  estatísticas; styling dos cartões.
- Lições v34 semeadas (SVG, efeitos, stickman, anti-congelamento).

## Verificação (antes de entregar)
Matriz DOM elemento a elemento com localStorage tipo Joao (chave Groq,
biblioteca): 45/45 PASS — menu abre/fecha, abas Imagens/Vídeo/Conversa
3 ciclos, Definições abre/fecha 3x com APIs visíveis, galeria
ordenar/densidade, modal+efeitos+preset+guardar, editor+SVG Pro+comparar,
stickman guardar, vídeo ideia+voz, composer, lições. Sem congelamento
(mutações por ação <200). Testes do projeto 9/9.
