# Editor responsivo v141

Pedido do João (2026-12-15): melhorar o design do editor para ser responsivo
em qualquer ecrã, sem coisas sobrepostas.

## Layout por formato
- **Retrato (telemóvel/tablet):** coluna — cabeçalho que dobra em duas filas
  em vez de cortar botões (Fixar/OK expandido incluído), barra de zoom
  própria, imagem flexível, folha de ferramentas com scroll próprio
  (31dvh; 24dvh em ecrãs baixos) e navegação de ferramentas em baixo com
  scroll horizontal.
- **Paisagem baixa (telemóvel rodado) e desktop (≥1024px):** grelha com
  imagem à esquerda e ferramentas em **painel lateral direito** (320–400px)
  com scroll próprio; navegação de ferramentas sob o painel. A imagem deixa
  de ficar esmagada entre folha e navegação.
- **Imagem dimensionada pelo espaço real** com container queries
  (`min(100cqw, 100cqh × proporção)`), sem a constante antiga
  `100dvh - 315px` que falhava em paisagem/desktop/folha recolhida.
  Proporção original sempre preservada.
- Chip do objeto selecionado em linha própria sob a imagem, nunca por cima.
- Grelhas internas adaptam-se: ideias/objetos 1 coluna em ecrãs muito
  estreitos, sliders de camadas/texto 1 coluna abaixo de 430px e 2 no
  painel lateral; linha do objeto identificado dobra em vez de empurrar
  os botões Selecionar/Só este para fora.
- Safe-areas laterais (notch em paisagem) e altura `100dvh`.

## Verificação
- Geometria simulada: 320×568, 360×740, 390×844, 768×1024, 844×390,
  740×360, 1024×768, 1366×768, 1920×1080 — imagem 16:9/1:1/9:16 cabe no
  palco em todos, sem sobreposição.
- `tsc --noEmit` limpo, build Vite OK, testador automático verde (check v141).
- Sem browser Android neste ambiente: prova final de toque/rotação no
  telemóvel do João — abrir v141, editar uma imagem em vertical, rodar
  para horizontal (painel lateral) e expandir Fixar/OK sem cortes.
