# v368 — Vídeos: fila honesta (não gera sozinho)

Joao (2026-12-17 00:07 WET): pediu vídeo com foto do gato há >10 min e
nada veio; quer geração a funcionar na aplicação.

## Causa (investigada)
A app é estática (GitHub Pages), sem servidor nem GPU: «Criar vídeo
(fila)» só guardava o pedido em localStorage. Nada gerava, mas o
botão/palco faziam parecer que sim. Bug extra: a foto do pedido não
ia no notebook (era preciso carregá-la à mão como referencia.jpg) e
os pipelines iam todos para CUDA sem offload (risco de memória).

## Correção
- Banner de alerta com pedidos pendentes + tempo do mais antigo:
  «Não está a gerar sozinho… Só gera quando correres o notebook».
- Botão do composer: «Guardar pedido (ainda não gera)».
- Cada pedido: tempo de espera ao vivo (atualiza 30s) e ação primária
  «▶ Gerar no Kaggle/Colab» (descarrega notebook + abre Kaggle).
- Foto do pedido embutida no notebook (base64 → referencia.jpg) e
  `enable_model_cpu_offload()` nos pipelines.
- Sem geração falsa: geração real continua fora do telemóvel até
  haver servidor/API de vídeo.

## Testes
`validateVideoQueueHonesty`, tsc, build, tester completo.
Prova pendente no telemóvel: cabeçalho v368, banner/tempo no pedido
do gato, botão Gerar.
