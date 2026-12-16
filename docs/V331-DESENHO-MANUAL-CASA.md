# v331 — Desenho manual no sítio certo

Lembrete do Joao (2026-12-16): o redesenho da app não pode esconder
o desenho manual da pessoa.

Auditoria: o estúdio existia em Imagens (botão Desenhar, Trace por
imagem), mas faltava entrada pelo chat, o rótulo «Trace» era confuso
e os alvos de toque estavam a 40/44dp, abaixo dos 48dp da v330.

Correções:
1. **Casa certa** — desenho manual vive em Imagens; guardado fica na
   Galeria (fonte de verdade da v330).
2. **Entrada pelo chat** — «quero desenhar» / «abre o estúdio de
   desenho» / «desenhar por cima» abre Imagens com o estúdio
   (`drawingHome.ts`, intenção clara, não rouba geração de imagem).
3. **Rótulo claro** — «Trace» passa a «Desenhar por cima» em cada
   imagem e referência.
4. **Toque** — botões do estúdio e entradas sobem para ≥48dp.
5. Mantidos: referência por baixo, camadas de traço, ferramentas
   inativas por defeito, desfazer/refazer no topo, ecrã inteiro
   vertical. Nunca geração por código (removida, não volta).

Testes: tsc, build e tester verdes com check v331.
Falta provar no telemóvel: cabeçalho v331, «quero desenhar» no chat,
desenhar com o dedo sem falhar alvos, guardar e ver na Galeria.
