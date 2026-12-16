# v357 — Aba Vídeos (modelos abertos)

Joao (2026-12-16 21:47): objetivo original chat/imagem/vídeo; criar
aba de vídeos com as configurações. Jogos NÃO removidos nesta versão.

- Nova área **Vídeos** (Conversa · Imagens · Vídeos · Jogo 3D),
  navegação telemóvel/computador e faixa Continuar com 4 áreas,
  alvos ≥48dp, responsive Android/iPhone/computer.
- Modelos à escolha com limites/licenças honestos: **Ecto/Wan**
  (Apache 2.0, até 5s), **CogVideoX-2B** (Apache 2.0, até 6s,
  GPU pequena), **LTX-Video** (rápido, licença comunitária nos
  pesos, até 5s). Um auxilia o outro conforme o pedido.
- Prompt + negativo + segundos/resolução dentro do limite do
  modelo + imagem de referência da Galeria.
- **Fila de pedidos** guardada no telemóvel; pacote JSON do pedido
  (sem chaves/dados pessoais) para descarregar/copiar e correr no
  **Kaggle/Colab** (GPU grátis com limites, sessões que desligam,
  clipes curtos, minutos de espera). Sem prometer geração direta
  no telemóvel, sem geração falsa.
- **Clipes validados**: trazer ficheiro (≤6MB) ou link, Fixe/Não
  fixe guardado e registado como lição para aprendizagem/destilação.
- **Sequência**: juntar clipes validados com ordem editável e
  reprodução seguida (6×5s ≈ 30s).
- Chat conhece a aba Vídeos (identidade v353 atualizada).

Testes: tsc/build/tester (ver relatório). Prova pendente: telemóvel
(cabeçalho v357, aba Vídeos, fila/pacote, clipe Fixe/Não fixe).
