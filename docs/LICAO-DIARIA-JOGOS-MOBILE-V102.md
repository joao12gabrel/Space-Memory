# Space Memory v102 — lição diária de jogos mobile injetada

Data: 2026-12-14

O Joao aprovou explicitamente injetar a lição da execução diária e fazer push.

## O que mudou

- Nova seed verificada em `app/src/services/seededLessons.ts`, com id estável
  `seed_daily_2026_12_14_mobile_games`.
- `loadLessons()` faz seed-merge por id sobre `sm_lessons_v2`: a lição entra
  nas lições guardadas no telemóvel sem apagar as existentes e sem duplicar
  em aberturas seguintes. Importar um backup também reaplica o merge.
- `selectLessonsForPrompt()` coloca lições relevantes para o pedido antes das
  apenas recentes. Em pedidos de jogo/código/canvas/mobile, a lição diária
  entra no prompt mesmo com muitas lições mais novas.
- Versão visível e API alinhadas para v102.

## Lição

Jogos/apps HTML mobile-first devem usar Pointer Events
(`pointerdown/move/up/cancel` + `setPointerCapture`), tratar `pointercancel`
como levantar o dedo e manter botões táteis visíveis ≥44×44px além de
setas/WASD. A área de jogo/canvas usa `touch-action: none`; botões/menus usam
`touch-action: manipulation`; a superfície de jogo usa
`overscroll-behavior: none` e `user-select: none`, sem confiar em
`user-scalable=no`. O canvas usa tamanho CSS do viewport visível, buffer
CSS×`devicePixelRatio` com teto 2 e `ctx.setTransform(dpr,0,0,dpr,0,0)`;
só redimensiona o buffer quando o tamanho muda, faz relayout em
resize/orientação (ResizeObserver quando possível) e nunca estica
sprites/hitboxes. Na sandbox, simula toque nos botões e confirma mudança de
estado; se não confirmar, diz honestamente que não confirmou.

Fontes registadas na execução diária:

- https://www.vibestackweekly.com/touch-controls-for-html5-games/
- https://frontrow.games/guides/make-your-browser-game-work-on-a-phone/
- https://html5gamesstudio.com/guides/html5-game-scaling
- https://web.dev/articles/canvas-hidipi
