# v258 — Fontes/assets, feedback/storage, versão/cache, câmara voxel/shooter

- Fontes: query curta EN por género (Subway→metro train endless runner), scoring FreeToGame com termos EN, detalhe do melhor jogo para screenshot real, Openverse `license=cc0,by,by-sa` e fallback Wikimedia Commons quando Openverse falha/limita. Routing põe fontes com imagem primeiro; cache de pesquisa versionada e nunca guarda resultado vazio.
- Assets: `imageUrl`/licença/atribuição preservados até blueprint/Estúdio; screenshots só referência, nunca copiar assets/nome/arte.
- Feedback: guardado separadamente da lição; em quota encolhe 80→30→8 feedback e 160→80→30 lições, e UI só diz Guardado se realmente guardou.
- Versão/cache: cabeçalho estava preso em v255 — agora v258; CURRENT/version.json/SW v258.
- Câmara shooter/voxel: `normalizeCamera` perdia `firstPerson`, forçava pitch≥12 e zoom 0.22 do Three encolhia o mundo canvas. Agora 1ª pessoa pitch -55..55 (0 normal), zoom focal ≥0.9 e near-plane próprio; Three mantém olhos acima do chão/roll 0.

Testes: validate fontes/câmara true; pesquisa real Subway devolveu FreeToGame com imagem (incl. Rail Nation) e shooter Overwatch/Combat Arms + Openverse, todos com imagem; tsc limpo; build Vite OK.
Prova Android: cabeçalho v258, criar Subway/tiros e ver fontes com imagem no Estúdio, feedback, shooter voxel/Realista sem mundo encolhido/debaixo do chão.
