# v402 — chat fluido sem 429 visível, snake HTML, imagem/vídeo estado

- 429 era limite anónimo OVH 2/min/IP/modelo; chat passa a rodar 8 modelos
  abertos (laguna-xs-2.1 e nemotron3-nano-30b provados HTTP 200 daqui quando
  Mistral/Llama/gpt-oss estavam 429 no IP partilhado), início aleatório.
- Erro final amigável, sem HTTP/429 visível; mensagem não se perde.
- Capacidades atualizadas: imagem Leve no chat+Galeria (download inline),
  vídeo Kaggle/Colab→Render→Biblioteca, código/mini-jogos HTML.
- «joguinho da cobra/snake» já não cai na guarda antiga: modelo entrega
  bloco html jogável no telemóvel; estúdio 3D antigo continua removido.
- Imagem: Leve local nunca cai escondido para nuvem (v399/v401 mantido);
  geração real no Android continua por provar. Vídeo: estado honesto
  fila/Kaggle/Render/Biblioteca mantido (v400).
