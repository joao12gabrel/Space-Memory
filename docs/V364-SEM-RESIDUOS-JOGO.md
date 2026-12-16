# v364 — Sem resíduos de jogo na UI/chat

Joao (2026-12-16 23:44 WET, captura v362): o chat ainda mostrava
atalhos de jogo — «Criar jogo 3D», «Pré-visualizar jogo»,
«Game Studio AI», «Datasets jogos» — e texto a programar o jogo 3D.
Foco é vídeo; backup do jogo mantém-se fora da app
(`backup/jogo-3d-v357/`), sem reverter v362/v363.

## O que saiu
- Chat: atalhos de jogo substituídos por «Criar vídeo»,
  «Imagem → Vídeo» e «Biblioteca de vídeos»; banner sem jogo,
  aponta para Vídeos → Rascunhos/Biblioteca.
- Guarda `noGameResidue.ts` (`sem-residuos-jogo-v364`): comandos/
  atalhos antigos de jogo no chat não executam nem são sugeridos;
  responde backup fora da app + foco Conversa·Imagens·Vídeos.
  Perguntas informativas e pedidos de imagem/vídeo não são roubados.
- Feedback: sugestões antigas de jogo removidas.
- Definições: bloco «Fontes de jogos» (RAWG/Giant Bomb/Poly Pizza)
  fora da UI; SerpApi descrito para imagem/vídeo.
- Identidade: nunca sugerir atalhos/comandos de jogo.
- Boas-vindas: dados locais = conversas/memória/imagens/vídeos.

Código dormente do jogo e backup não foram apagados.
Testes: `validateNoGameResidue`, tsc, build, tester completo.
Prova pendente no telemóvel: cabeçalho v364, chat sem atalhos de jogo.
