# v448 — Paisagem: rail fixa + conteúdo deslocado

Screenshots reais do Joao (v447, Android paisagem): conteúdo começava
na margem esquerda e passava por baixo da rail (botão Desenhar
cortado), rail só nascia a meio do ecrã, Entrar oval gigante,
cabeçalho alto, cartão Vídeos cortado a meio, muito preto morto.

Causa: a grelha v446 dependia de colocação e perdia para regras
anteriores; baseline do teclado podia ficar preso ao rodar.
Correção: rail `position:fixed` de altura total (100dvh) e conteúdo
deslocado com `padding-left` igual à rail — estrutura que não depende
de grelha nem de ordem no DOM. Cabeçalho compacto em paisagem,
Entrar em tamanho normal (36px), conteúdo fluido a usar a largura.
Retrato e desktop intactos. Prova final: Android do Joao.
