# v413 — RENDER_TOKEN

Label do token na app/Kaggle/Colab renomeado para **RENDER_TOKEN** (nome que o Joao deu no Colab/Kaggle Secrets). O valor/código é exatamente o mesmo em todo o lado: app Definições, Kaggle Secrets, Colab Secrets. No servidor Render a variável continua a chamar-se SPACE_MEMORY_TOKEN (não renomear lá, senão o recetor deixa de aceitar) — só o nome visível mudou, o código não. Notebooks gerados procuram RENDER_TOKEN primeiro e aceitam o nome antigo SPACE_MEMORY_TOKEN como reserva.
