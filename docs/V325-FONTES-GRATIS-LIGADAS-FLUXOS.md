# v325 — Fontes grátis ligadas + auditoria de fluxos (2026-12-16)

Pedido do Joao: usar tudo o que é grátis para alimentar/melhorar a
ferramenta e rever fluxos dentro/fora da IA.

## Fontes: ligadas, não só catalogadas
- Giant Bomb concepts (chave opcional dele) + Wikidata CC0: já nas rotas
  de pesquisa (aiRouter) desde v324 — confirmado por leitura de código.
- Openverse áudio CC0/CC BY sem chave: já ligado no áudio do jogo
  (pesquisa/importação com licença/atribuição) — confirmado.
- FreeToGame/RAWG: referências desde v257. Kenney/Poly Haven/KayKit/
  Quaternius/OpenGameArt: catálogo de assets com licença por item (v323/v324).
- Novo: **Poly Pizza** integrada — pesquisa de modelos GLB com filtro
  CC0, parser que recusa NC/ND/GPL, chave grátis opcional nas
  Definições (cofre do aparelho), atribuição guardada.
- Catálogo: ambientCG (texturas PBR CC0), Kenney áudio/UI (CC0 manual).
- Recusados com evidência: Mixkit/SFXMint (licença própria/limites;
  Openverse CC0 cobre), IGDB/MobyGames/datasets de títulos (v324).

## Fluxos auditados
Dentro da IA: classificação→pesquisa (paralela, com orçamento SerpApi
v322)→blueprint→validação Super→cena→híbrido→visão→feedback→
aprendizagem (regras v319 + base v323). Gargalos provados recentes já
fechados em v311/v314/v315/v321; nenhum novo gargalo provado nesta
auditoria sem teste browser — não se inventa correção.
Fora: painel mínimo v309, HUD por zonas v315, controlos por género,
build 3,4s, dist 9,2 MB com chunks preguiçosos (Yuka/BVH/GLTF/Draco);
aviso de chunk do auxEngine é só do wrapper leve (Yuka/BVH carregam
preguiçosos dentro dele). Pages/cache: versão central + banner (v263+).

## Testes
tsc limpo, build Vite OK, validador de fontes com fixtures Poly Pizza
(CC0 aceite, NC recusado), check v325 nas Definições.
