# v261 — Híbrido Subway + tiros, feedback com pausa, sem botões duplicados, fontes

## Causas
- Género era uma escolha única: Subway/endless vencia tiros, blueprint desligava armas/munições e não criava inimigos — híbrido perdia metade do pedido.
- Feedback abria por cima do jogo a correr (endless continuava e morria a escrever).
- Botões duplicados: menu tinha Controlos/Som/Tela cheia/Estúdio e a barra de cima/secundária repetia-os; hotbar de armas repetia «Trocar arma»; Feedback e Chat partilhavam 💬; «Encostar» aparecia sem cobertura relevante.
- Fontes híbridas pesquisavam só metro/endless (ou categoria shooter = arena FPS) e podiam repetir URL/título/imagem.

## Correções
- Cena `endless-metro-shooter`: loop 48, 3 vias/carris/comboios/barreiras/moedas E pistola inicial, munições/recarregar, 2 inimigos visíveis nas faixas e caixa de munições; inventário/GPS/espectador/cobertura desligados. «sem armas/tiros» = Subway puro.
- Feedback ⭐ pausa ao abrir (só se estava a jogar) e «Fechar e continuar» retoma só se foi o feedback a pausar; menu/morte não são despausados.
- Menu aberto esconde Controlos/Som/Tela cheia, fila secundária, Feedback e Câmara duplicados; hotbar esconde «Trocar arma»; Encostar só com cobertura do blueprint.
- Fontes: query híbrida EN, sem categoria arena, dedupe URL/título+origem/imagem, ranking por relevância (imagem desempata); blueprint também deduplica fontes.

## Testes
- `validateBlueprintEcs()` (inclui híbrido) e `validateGameReferenceSources()` (query/categoria híbridas) verdadeiros via tsx.
- TypeScript limpo; build Vite.
- Prova Android: cabeçalho v261; «cria jogo tipo Subway com tiros e inimigos» → comboios+moedas+pistola/inimigos; abrir Feedback em corrida → pausa, fechar → continua; menu sem botões repetidos.
