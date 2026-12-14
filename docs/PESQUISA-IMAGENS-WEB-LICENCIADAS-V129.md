# Pesquisa de imagens na web licenciadas — v129

Pedido: pesquisar imagens fora da app (tipo Google Imagens), selecionar dentro da app,
guardar na biblioteca/dataset para treinar, editar e desenhar por cima.

## Decisão legal
Sem raspar Google Imagens/Bing (imagens de terceiros, sem licença clara para reutilizar/treinar).
Só APIs públicas de fontes licenciadas:
- **Openverse** (`api.openverse.org/v1/images/?license=cc0,by,by-sa`) — CC0/CC BY/CC BY-SA.
- **Wikimedia Commons** (`commons.wikimedia.org/w/api.php`, generator=search + imageinfo/extmetadata)
  — filtrado para CC0/CC BY/CC BY-SA/domínio público; NC/ND/GFDL/fair-use rejeitados no parser.

## UX (Imagens → ··· → 🌐 Pesquisar imagens web)
- Termo + fontes ligáveis (Openverse/Wikimedia), resultados em grelha intercalados por fonte.
- Cada cartão: miniatura, licença, atribuição completa (título — autor, licença, via fonte: URL), link da fonte, badge "Na biblioteca" se já importada.
- Selecionar várias → **Importar selecionadas**; por imagem: **Importar**, **Editar** (importa e abre editor), **Desenhar** (importa e abre estúdio com a imagem como referência/trace).
- Importação entra na pasta ativa como `sourceKind:'imported'`, `learningStatus:'pending'`, com
  `sourceUrl/creator/license/attribution` guardados → visão aprende e entra no dataset/Kaggle com atribuição.
- Falha de uma fonte não bloqueia a outra; erro mostrado honestamente.

## Serviço
`app/src/services/imageWebSearch.ts`: `searchLicensedImages`, parsers puros
`parseOpenverseResults`/`parseWikimediaResults`, `isAllowedLicense`, dedupe por URL.
Testado unitariamente (NC/ND/GFDL rejeitados) e ao vivo nas duas APIs ("Lisbon tram": 12 resultados).
