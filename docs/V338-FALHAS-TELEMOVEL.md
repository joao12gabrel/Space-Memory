# v338 — Falhas do teste no telemóvel (v334/v335)

Falhas: Subway pré-visualização com cena preta e controlos cortados
atrás do menu; futebol sem resposta de criação na conversa; banner de
nova versão a tapar o compositor e dispensar nem sempre removia;
cortes à direita na galeria/estúdio de desenho (Guardar→Gu, camadas,
Ilustração); nota de feedback tapada pelo compositor; contadores de
lições inconsistentes entre ecrãs.

Causas e correções (sem retirar funções):
- Banner: dispensar gravava `sm-update-dismissed-<versão>` e a
  verificação lia `...-<versão>-<hash>` — nunca coincidia e o aviso
  voltava. Agora uma só chave (`updateDismissKey`, versão+hash) e o
  banner fica em fluxo, escondido com o teclado, nunca sobre o
  compositor.
- Subway: noite herdada + fundo preto = cena preta ao abrir; endless
  nasce de dia (`previewTimeOfDay`), fundo em gradiente de céu, menu
  contido com scroll próprio e controlos táteis escondidos enquanto o
  menu está aberto (`gameControlsVisible`) — nunca cortados atrás dele.
- Criação: a rota saltava para o Estúdio antes de a resposta aparecer
  e um erro na validação IA apagava a resposta. Agora fica na
  conversa, a validação tem rede e a rota tem catch com resposta
  honesta sempre na conversa.
- Galeria/desenho: cabeçalho do desenho dobra (`flex-wrap`) em vez de
  cortar Guardar; botões da galeria com quebra de texto e `min-width:0`.
- Feedback: a caixa da nota rola para vista (`scrollIntoView` +
  `scroll-padding-bottom`), input 48px/16px.
- Lições: uma só fonte (`lessonsCountOf`, dedupe + teto 120 guardado)
  no chat, menu lateral e Definições; adicionar lição respeita o teto.

Testes: tsc/build/tester (ver relatório). Prova pendente: cabeçalho
v338 servido e abertura visual no telemóvel (Subway, futebol, banner,
galeria/desenho, feedback, contadores).
