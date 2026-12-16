# v323 — Base de dados de jogos/referências + mais vida + assets licenciados

Pedido do Joao (2026-12-16): «colocar uma base de dados de jogos já,
base de dados de como é que cada jogo é, buscando na internet
referências e tudo mais e alimentar a nossa ferramenta de inteligência
artificial» + «dê um pouco mais vida ao jogo» + mais assets.

## O que entrou (`app/src/services/gameDatabase.ts`, novo)

1. **Base de dados por categoria** (15 géneros): registo estruturado
   do que cada jogo é — regras, movimento, o que mata/perde/ganha,
   HUD sim/não, controlos, animações, acessórios, câmara (v319),
   mapa/texturas do género, vida ambiente, assets licenciados,
   referências guardadas da pesquisa aprendida (v302) e das
   referências visuais (v306), exemplos confirmados e correções.
   Dedupe por URL/nota, tetos curtos — cresce sem inchar.
2. **Alimenta a IA**: a nota da base de dados entra no prompt da
   validação Super (`aiGameValidation.ts`), junto às regras v319 e à
   pesquisa v302 — blueprint/híbrido/pesquisa aprendida já liam as
   mesmas fontes; agora há um registo único por género.
3. **Cresce com feedback**: «Fixe» guarda exemplo confirmado,
   «Não fixe» guarda correção (nas duas rotas de feedback do chat),
   sem duplicar; «Mais ou menos» continua neutro.
4. **Mais vida com critério**: por género, sons espaciais leves,
   rotinas simples de NPCs (peões nos passeios, carros no vermelho,
   monstro a patrulhar, rival a aquecer) e props vivos nomeados —
   somados à vida ambiente já existente (pássaros/animais por bioma,
   zero na arena/ringue/campo). Sem efeitos constantes, sem peso
   novo no Android (é conhecimento/planos, não partículas).
5. **Catálogo de assets licenciados** pesquisável por género:
   KayKit (CC0), Kenney (CC0), Poly Haven (CC0), three.js
   Xbot/Soldier, Openverse/Wikimedia (por ficheiro), FreeToGame só
   como referência — fonte/licença/URL guardadas, nunca assets
   comerciais nem copiados.
6. **Exportável**: `exportGameDatabaseJsonl()` — JSONL limpo por
   género para o pacote de treino Kaggle/Colab, sem chaves nem dados
   pessoais (asserção no validador).

Referências novas continuam a vir das rotas existentes: fontes
licenciadas/grátis e SerpApi com a chave dele nas Definições em uso
real (v289/v302/v306/v322); testes sem chave usam fixtures.

## Testes

`validateGameDatabase` (15 registos completos, endless sem barra de
vida e com comboios texturados, assets com licença/URL, JSONL sem
chaves), check nas Definições, tsc limpo, build Vite OK, tester verde.

## Falta provar no telemóvel

Cabeçalho v323; criar dois géneros e dar Fixe/Não fixe vendo a nota
da base de dados; referências SerpApi reais a entrarem no registo.
