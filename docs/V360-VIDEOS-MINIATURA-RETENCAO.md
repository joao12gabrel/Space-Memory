# v360 — Vídeos: foto na fila + retenção leve

Joao (2026-12-16 22:00 WET, screenshot v358): a foto/referência do vídeo
não aparecia na fila; preocupação com memória/dados — se fizer 20 vídeos,
apagar os 10 antigos para não carregar a memória.

## Foto na fila
- Causa: o pedido guardava só o nome da referência, sem foto.
- Agora guarda `referenceId` + miniatura leve (máx. 160px JPEG, nunca a
  imagem inteira) e mostra-a no pedido/fila e no clipe.
- Pedidos antigos (só nome, ex. «Cão na neve») resolvem a foto pelo nome
  na Galeria; sem foto mostra estado honesto («Sem foto de referência» /
  «Foto já não está na Galeria»).

## Retenção leve
- Limite configurável: manter últimos 5/10/15/20 clipes não-Fixe
  (defeito 10). 20 vídeos com limite 10 → plano apaga os 10 antigos.
- Aviso antes de apagar: diálogo com contagem e títulos; cancelar mantém
  tudo (com aviso de acima do limite). Limpeza automática ligável/
  desligável; botão manual «Apagar antigos agora».
- Fixe protegidos: nunca entram na limpeza automática; apagar à mão pede
  confirmação própria.
- Espaço usado visível: bytes de clipes locais vs só-link e miniaturas.

## Testes
`validateVideoRetention` (20→apaga 10, Fixe antigo protegido, uso de
espaço, foto por nome), tsc, build e tester completo verdes.
Prova pendente no telemóvel: cabeçalho v360, foto do «Faz ele a sorrir»
na fila, cartão de espaço e aviso de retenção.
