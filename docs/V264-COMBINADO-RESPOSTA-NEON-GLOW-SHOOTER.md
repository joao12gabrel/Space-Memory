# v264 — Combinado sem espera, neon glow, shooter

## Causas
- Combinado jogo+imagem só existia na rota creator; a rota do zero perdia a
  imagem. E mesmo na creator, a resposta só saía depois da fila de imagem
  (minutos) — parecia «sem resposta».
- «neon glow» caía em neon-linhas e perdia o brilho.
- Shooter: blueprint dizia câmara behind/pitch 8 mas perspetiva first.

## Correções
- `runCombinedGameImage()`: resposta do jogo sai já; imagem chega depois em
  mensagem própria com preview/pasta, ou erro honesto sem perder o jogo.
  Ligado nas rotas creator E do zero.
- Efeito real `neon-glow` (foto reconhecível + bloom neon arestas/luzes) no
  editor/galeria, alias chat «neon glow/brilho neon» e receita nova.
- Shooter blueprint câmara `first`, pitch 0; follow continua behind.

## Testes
- Validators combinado/custom/blueprint + parse neon-glow; tsc limpo; build.
- Prova Android: cabeçalho v264; «cria jogo shooter e mostra uma imagem»
  responde logo e imagem vem a seguir; «aplica neon glow nesta foto»;
  shooter 1ª pessoa mira/arma/inimigos.
