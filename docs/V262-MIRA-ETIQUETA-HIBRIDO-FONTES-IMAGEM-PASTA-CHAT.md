# v262 — Mira/etiqueta híbrido, fontes relevantes, imagem pasta/chat

## Causas
- Mira/arma só apareciam em primeira pessoa; híbrido Subway+tiros joga atrás do corredor (3ª pessoa), logo disparava sem mira nem etiqueta clara.
- Fontes FreeToGame vinham da lista popular sem limiar: jogo popular irrelevante entrava só por ter imagem/origem.
- Preview de imagem no chat dizia apenas “galeria do projeto”, sem nome real da pasta, e a imagem não era clicável.

## Correções
- Mira central sempre que há armas e menu fechado; 1ª pessoa mantém viewmodel, 3ª pessoa mostra etiqueta arma+munições. Cabeçalho do híbrido: “Metro Infinito: Tiros · híbrido Subway + shooter”.
- Fontes exigem termos relevantes do pedido (score ≥2); imagem/origem só desempatam, nunca salvam irrelevância.
- `generatedImage.folderName` populado na geração e edição; preview mostra 📁 pasta real, imagem clicável abre na galeria, sem esticar.

## Testes
- `validateBlueprintEcs()`, `validateGameReferenceSources()` (inclui irrelevante fora) e `validateImageRoutePrecedence()` verdadeiros via tsx.
- `tsc --noEmit` limpo; build Vite OK; check v262 nas Definições.
- Prova Android: cabeçalho v262; Subway com tiros → mira/etiqueta; fontes relevantes; imagem no chat mostra pasta e abre na galeria.
