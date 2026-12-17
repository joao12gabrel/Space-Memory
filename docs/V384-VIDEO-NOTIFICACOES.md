# v384 — Notificações de vídeo

Pedido do Joao: aviso para saber quando o vídeo vai gerar/ficar pronto.

- Cartão 🔔 em Vídeos: **Ativar notificações** pede permissão ao browser/telemóvel; estados ligado/bloqueado/não suportado ditos claramente; botão Testar aviso.
- Estados sempre visíveis: ⏳ Na fila → 🎬 Gerando no Kaggle/Colab → ✅ Importado na Biblioteca (cartão de notificações + cada pedido nos Rascunhos).
- Tempo estimado honesto por modelo/segundos/resolução em cada pedido (referência provada: CogVideoX-2B 6s 480p ≈ 6m37s de geração no T4; estimativa ≈6–11 min + envio).
- Notifica: pedido guardado na fila, geração começada no Kaggle/Colab, clipe chegado pela caixa do servidor e importado na Biblioteca, importação manual.
- Tocar na notificação abre/foca a app (service worker `notificationclick`).
- Honesto: sem servidor push. A app procura na caixa ao abrir e de minuto a minuto; fechada de vez, avisa ao reabrir/procurar. Clipe fica na caixa até 7 dias.
