# v307 — Painel Studio: só o essencial, profissional e funcional

Pedido do Joao (2026-12-16): rever o painel Studio, apagar o que
interfere com a evolução/uso da app e deixar só o essencial.

## Auditoria (o que interferia)

- A cena/viewport estava depois de ajuda longa, Câmara viva e Mundo:
  no telemóvel era preciso rolar muito para ver o jogo.
- Menu hambúrguer duplicava os separadores de navegação e tinha
  «Ajuda no chat» a apontar para Exportar (enganador).
- Botão ⛶ Estúdio duplicado (cabeçalho + viewport).
- Presets de câmara duplicados (Câmara viva + Outliner).
- Texto de ajuda longo antes do jogo.

## O que mudou (`Studio3DView.tsx`, marcador painel-studio-essencial-v307)

- Ordem essencial: cabeçalho → cena (viewport/outliner/propriedades)
  → Jogo jogável (híbrido, blueprint, voltar atrás/refazer, feedback)
  → Projetos → Mundo → Câmara viva → adicionar objeto → resto
  (animação, skins, assets, áudio, Game Studio AI, sprites, cheats,
  personagem/exportar) → ajuda curta no fim.
- Fora: menu hambúrguer duplicado, ⛶ Estúdio do cabeçalho, presets
  de câmara do Outliner (fica Câmara viva; wireframe/zoom ficam).
- Ajuda resumida a 6 linhas no fim do painel.
- Nada do que ele pediu foi apagado: híbrido, snapshot/rollback,
  blueprint editável, gerar mapa, feedback, cheats opcionais e
  remix continuam, organizados.

- Radical (reforço do Joao): painel mínimo por defeito — cabeçalho
  (gerar mapa/jogar), cena, Jogo jogável e Projetos. Mundo, Câmara
  viva, adicionar objeto, animação, skins, assets, áudio, Game Studio
  AI, sprites, cheats e personagem/exportar ficam escondidos atrás de
  um único «▾ Mais ferramentas»; separadores para essas secções abrem
  o Mais automaticamente. O híbrido/chat resolve o resto.

## Por provar no telemóvel

Cabeçalho v307, cena visível sem rolar muito a 360–430px vertical e
horizontal, sem sobreposições, e feedback dentro da app.
