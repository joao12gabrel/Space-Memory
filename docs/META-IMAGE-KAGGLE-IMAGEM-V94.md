# v94 — Meta Muse Image com teto duro + Kaggle imagem

## Meta Muse Image (paga, opcional, desligada por defeito)
- Modelo `muse-image-1.0`, `POST https://api.meta.ai/v1/images/generations`, preço US$0,01/imagem gerada com sucesso.
- A app contabiliza conservadoramente **€0,01/imagem** e para no primeiro limite: **200 imagens ou €2,00 estimados**.
- Reserva local antes do pedido; avisos aos 150/180/190; no limite não chama a Meta.
- Grátis primeiro por defeito (OVH/Kavel/AI Horde); Meta só se as rotas grátis falharem, ou primeiro se o Joao escolher qualidade.
- Confirmação antes de gastar (ligada por defeito). Teste nas Definições não gera imagem nem gasta.
- Chave só no telemóvel, fora dos backups; passa pelo Render só no pedido (`POST /meta-image`, modelo/destino fixos, `n=1`, chave não guardada).
- Cartão/pagamento: só o Joao trata em dev.meta.ai. Deve definir também o limite mensal €2 no painel Meta, porque o contador da app vive neste telemóvel.
- Falha confirmada liberta a reserva. Timeout/abort depois do envio mantém a reserva a contar, para retry não ultrapassar o teto.

## Galeria e exportação para treino
- Galeria até 240 itens em IndexedDB (localStorage fica como reserva parcial), para 200 imagens não se perderem ao recarregar.
- Exportação `space_memory_imagens.jsonl`: píxeis locais (data URL) ou URL de origem, prompt/caption, provider, projeto, feedback OK/Não OK, fixada, dimensões, camadas e ajustes de edição.
- `space_memory_imagem_config.json`: contagens e config LoRA.
- Notebook `train_space_memory_imagens_kaggle.ipynb` + `training/kaggle_image_train.py`: extrai imagens/captions, dedupe SHA-256, split treino/validação, aprovadas repetem x2, Não OK só como preferência negativa.
- LoRA SDXL opcional (`RUN_LORA=False` por defeito; mínimo 20 positivas): base `stabilityai/stable-diffusion-xl-base-1.0`, 768px, rank 16, lr 1e-4, 8 epochs, checkpoints em `/kaggle/working`.
- Envio direto Kaggle inclui píxeis apenas se couber no limite do pedido; pacotes grandes descarregam-se e fazem upload manual no dataset.

## Limites honestos
- Sem chave/pagamento do Joao, a Meta não foi testada ao vivo nem gastou nada.
- LoRA GPU não foi executado nesta sessão; preparação de dados foi testada localmente.
- Kaggle treina em sessões; não serve a app 24h.
