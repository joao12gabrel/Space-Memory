# Space Memory — pacote de treino Colab + Kaggle (v279)

Sem chaves neste pacote. As chaves do Joao ficam so nas Definicoes da app.

## O que treina
- Texto/chat e jogo: licoes + feedback (fixe = preferencia, mais ou menos = neutro, nao fixe = correcao, nunca exemplo positivo) exportados da app em JSONL.
- Imagem: pares prompt+imagem licenciada/propria com feedback.
- Jogo: bases de genero validadas (Subway fechado, FPS, futebol, pesca...) e regras.

## Kaggle (dataset privado ja existente)
Dataset: https://www.kaggle.com/datasets/joao12gabrel/space-memory-training
1. Na app: Definicoes -> exportar treino/backup (JSONL sem chaves).
2. No Kaggle: dataset -> New Version -> carregar o JSONL exportado.
3. Notebook: `space_memory_kaggle.ipynb` (CPU chega; GPU so para LoRA futuro).
4. Run All -> outputs em `/kaggle/working/outputs`.

## Colab
1. Abrir https://colab.research.google.com (login do Joao).
2. Carregar `space_memory_colab.ipynb` deste pacote.
3. Opcional: carregar o JSONL exportado da app.
4. Executar tudo; resultados descarregaveis no fim.

## Honesto
- Dados do telemovel do Joao (licoes/imagens locais) so entram depois de ele exportar o backup — nao estao neste pacote.
- LoRA texto/imagem so com dados de qualidade suficientes (imagem: minimo ~20 pares positivos para comecar, ~200 melhor).
- Modelo treinado ainda precisa de rota para servir na app; nao prometer data.
