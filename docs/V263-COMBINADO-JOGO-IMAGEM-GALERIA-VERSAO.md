# v263 — Combinado jogo+imagem, galeria resiliente, versão central

## Auditoria do Estúdio/fluxo (causas)
- Pedido combinado «cria um jogo … e uma imagem/capa …»: a rota do jogo
  vencia e a parte da imagem perdia-se (parseImageGenerationIntent recusava
  qualquer texto com «jogo»). O jogo entrava, a imagem nunca era gerada.
- Galeria «partida»: pasta ativa vazia (ex.: Jogo 3D) escondia todas as
  imagens; imagem com link expirado ficava cartão preto sem explicação.
- Versão: número solto no JSX, sem aviso — telemóvel em cache antiga
  (v255/v259/v261 vistos com ?v= novo) sem forma de saber/atualizar.

## Correções
- `parseCombinedGameImage()`: deteta jogo+imagem/capa/mostra imagem; depois
  do jogo aplicado na sandbox, gera imagem real, guarda em «Capas de jogos»
  (ou pasta pedida), preview no chat com pasta; se a imagem falhar, o jogo
  fica e o erro é dito.
- Galeria: pasta vazia + itens noutras pastas = mostrar tudo com aviso;
  `onError` marca imagem partida e mostra placeholder honesto; capa de
  pasta partida esconde-se em vez de ícone partido.
- `appVersion.ts`: APP_VERSION central no cabeçalho; fetch version.json
  no-store e banner «Nova versão pronta — toca para atualizar» (dados/chaves
  ficam); SW controllerchange recarrega uma vez para sair da cache antiga.

## Testes
- `validateCombinedGameImage()`, `validateAppVersion()`,
  `validateImageRoutePrecedence()` verdadeiros via tsx.
- `tsc --noEmit` limpo; build Vite OK; check v263 nas Definições.
- Prova Android: cabeçalho v263; «cria um jogo tipo Subway com tiros e uma
  imagem de capa do metro» faz jogo+capa; abrir Imagens com pasta vazia
  mostra tudo; banner aparece quando sair v264.
