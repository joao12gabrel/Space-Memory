# v324 — Fontes externas de dados de jogos auditadas

Pedido do Joao (2026-12-16): procurar na internet bases de dados/
repositórios de jogos já existentes para alimentar a nossa base
(v323) com mais informação, sem scraping proibido nem assets
comerciais, sem contas novas criadas por nós.

## Auditoria (fontes oficiais, 2026-12-16)

| Fonte | O que fornece | Chave | Limites/termos | Veredito |
|---|---|---|---|---|
| Giant Bomb concepts | taxonomia de conceitos/mecânicas + descrição | grátis opcional nas Definições | 200 pedidos/recurso/hora; não comercial | **Integrada** — alimenta regras |
| Wikidata | factos CC0 jogos/géneros (SPARQL, CORS) | sem chave | uso justo | **Integrada** |
| FreeToGame / RAWG | género/tags/screenshots referência | sem / opcional | atribuição | Já integradas (v257) |
| Quaternius | packs low-poly animados | sem (manual) | CC0 maioria; QAL em 2 kits (sem redistribuir) | Catálogo assets, licença por pack |
| OpenGameArt | arte/áudio comunidade | sem (manual) | licença por item; GPL/share-alike com obrigações | Catálogo, só CC0/CC-BY |
| Kenney / Poly Haven / KayKit | assets CC0 | sem | CC0 | Já no catálogo (v323) |
| IGDB | catálogo títulos/capas | Twitch Client ID+Secret, sem CORS (segredo não vai no browser) | 4/s; comercial por parceria | Recusada — sem regras/HUD/controlos |
| MobyGames | catálogo histórico/créditos | API paga (~$9.99/mês hobbyist) | 0.2/s | Recusada — pago e só catálogo |
| Hyprime/GameDataBase/HF/Kaggle | catálogos títulos/géneros | download pesado | ODbL partilha igual | Recusados — sem mecânicas utilizáveis |

Honesto: catálogo de títulos não alimenta regras/HUD/controlos.
O ganho real está em mecânicas (Giant Bomb concepts), factos CC0
(Wikidata) e assets licenciados verificados por item.

## O que entrou
- `gameDataSources.ts`: auditoria estruturada, parsers Giant Bomb
  concepts + Wikidata com fixtures, pesquisa ligada ao router de
  fontes (Giant Bomb só com chave dele; Wikidata sem chave).
- Campo Giant Bomb opcional nas Definições, só no cofre do aparelho.
- Quaternius/OpenGameArt no catálogo de assets da base v323.

## Testes
Fixtures/parser, validadores, tsc, build, tester verdes.
Falta provar no telemóvel: cabeçalho v324; colar chave Giant Bomb
nas Definições e ver conceitos/mecânicas nas fontes de uma criação.
