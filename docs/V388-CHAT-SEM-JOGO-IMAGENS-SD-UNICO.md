# v388 — Chat sem jogo/Build Game + Imagens com compositor único SD

Capturas do Joao (v386/v387, 2026-12-17): «Cria uma imagem de um gato» no
chat respondeu **Build Game Chat** com código de jogo; nas Imagens, o
compositor de cima pesquisava referências licenciadas (erro vermelho) e o
gerador SD estava em baixo — os dois ao mesmo tempo, Enter não criava imagem.

## Chat: nunca respostas de jogo
- Gate central `GAME_CHAT_ROUTES_ENABLED = false`: todas as rotas locais de
  jogo no chat (Build Game Chat, criar jogo/plano/multi-parte/do zero,
  criador, Game Studio AI, Jogo 3D, assets/sprites/modelação/estúdio 3D,
  mapa/blueprint/arma/cena, áudio/ideias/sandbox de jogo, snapshot/reset/
  correção de jogo, partilha de jogo) nunca executam, mesmo que um parser
  antigo reconheça o texto.
- Pedidos imperativos de jogo caem na guarda sem-resíduos: backup fora da
  app, foco Conversa · Imagens · Vídeos. Perguntas informativas e ajuda de
  código/ideias em texto continuam para o modelo real.
- Skills de jogo (Jogo 3D inteligente, áudio de jogo, tema Jogos) removidas
  dos defaults e filtradas das guardadas no telemóvel — fora do prompt do
  modelo. A skill de código deixou de trazer instruções de jogo.
- Feedback Fixe/Não fixe já não dispara validação/aprendizagem de jogo.
- «Cria uma imagem de um gato» cria pedido SD (português natural, v387) e
  nunca chega aos parsers de jogo.

## Imagens: um compositor, modos separados
- Abre em **🎨 Gerar imagem** (SD open source): um só compositor em
  português + painel SD. **Enter ou seta cria já o pedido de imagem**
  (guarda pedido + descarrega notebook Kaggle/Colab pronto; foto anexada =
  imagem→imagem). Nunca pesquisa referências neste modo.
- **🌐 Referências** (pesquisar imagens licenciadas fora) e **🔍 Minha
  galeria** (procurar dentro) são modos separados: ao abrir um, o
  compositor SD desliga/esconde — nunca os dois ao mesmo tempo.
- Erro/progresso da antiga pesquisa de referências já não aparece no modo
  Gerar; chip de referência duplicado removido (o painel SD mostra a foto).

Honesto: gerar continua minutos na GPU aberta Kaggle/Colab e volta pelo
recetor direto à Galeria; não é instantâneo no telemóvel.

Testes: tester, tsc, build Vite. Prova no telemóvel do Joao pendente
(header v388, chat «cria uma imagem de um gato» sem Build Game, Enter nas
Imagens cria pedido SD, modos separados).
