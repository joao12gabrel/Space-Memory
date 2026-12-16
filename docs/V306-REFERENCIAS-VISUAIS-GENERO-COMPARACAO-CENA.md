# v306 — Referências visuais do género + comparação com a cena

Pedido do Joao (2026-12-16): além de texto/fontes, a IA ver imagens do
género (pesquisa de imagem) e vídeos YouTube como referência, comparar
com a cena fotografada e melhorar estética/divergências.

## O que entrou (`app/src/services/visualGameReferences.ts`)

1. **Recolha de referências visuais** na criação de jogo (dentro da
   validação Super, `aiGameCheckNote`), no máximo 4, leves:
   - Screenshots de referência FreeToGame (sem chave) / RAWG (chave da
     pessoa) via `searchGameReferenceSources` já existente;
   - Imagens licenciadas Openverse/Wikimedia CC (sem chave) + stock
     Pexels/Pixabay/Unsplash só com a chave da pessoa nas Definições
     (referência/edição, nunca treino) via `searchLicensedImages`;
   - YouTube leve via SerpApi (engine `youtube`, chave da pessoa):
     título/canal/duração/miniatura pública. Vídeo nunca descarregado.
2. **Comparação visual**: o modelo de visão já roteado recebe a
   fotografia reduzida da cena aplicada + descrição textual das
   referências (título/fonte/descrição) e devolve JSON com divergências
   estéticas concretas (paleta, layout, HUD, câmara), o que falta e o
   que está a mais — apresentado como sugestão de correção um
   clique/chat («corrige: …» / Jogo 3D → Jogo jogável → Híbrido).
3. **Aprendizagem por género** (como a pesquisa de texto v302):
   referências + lições guardadas por género; «Fixe» confirma e
   reutiliza sem pesquisar de novo, «Não fixe» invalida e força nova
   pesquisa. Mensagem diz reutilizei vs recolhi agora.
4. **UI leve**: lista pequena na mensagem de criação com título ligado à
   fonte, origem e licença. Sem galeria pesada, sem tapar o jogo.

## Limites honestos / direitos

- **Sem scraping Google/Bing Images** (regra dura). Só APIs licenciadas
  já ligadas; nenhuma biblioteca/repositório novo foi preciso — Openverse
  e as rotas existentes chegam; scraping e «pesquisa de imagem grátis
  sem licença» foram descartados por direitos.
- Referências são **só para comparar**: nunca copiar assets, arte,
  logótipos ou nome comercial para dentro do jogo.
- As **miniaturas das referências não são enviadas ao modelo** (só
  título/fonte/descrição), por direitos e peso no telemóvel. A visão
  compara a nossa cena fotografada com o que as referências descrevem —
  não faz comparação pixel a pixel com screenshots de terceiros.
- **YouTube sem chave SerpApi**: não há pesquisa YouTube grátis honesta
  (oEmbed só serve para link conhecido; frames públicos v247 continuam
  para links que a pessoa cola). A mensagem diz isso.
- Sem fotografia da cena ou sem modelo de visão/chave: diz honestamente
  que só comparou dados × plano, sem fingir visão.
- Chaves só nas Definições do telemóvel, nunca em chat/logs/fontes.

## Testes

- `validateVisualGameReferences` (fixtures: parse YouTube SerpApi com
  rejeição de não-YouTube, parse JSON da comparação, notas honestas,
  URL engine youtube) + check nas Definições + linha no tester.
- tsc/build/tester e varredura: ver relatório da versão.
- Por provar no telemóvel do Joao: cabeçalho v306, referências reais
  com a chave SerpApi dele, comparação com visão real e feedback.
