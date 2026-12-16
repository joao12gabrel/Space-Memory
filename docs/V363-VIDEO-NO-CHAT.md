# v363 — Pedido de vídeo no chat principal

Joao (2026-12-16 23:40 WET): também no chat normal principal deve dar
para fazer vídeo. Junta-se à v362 (estúdio Vídeos texto/imagem), sem
reverter e sem jogos.

## O que entrou
- O chat reconhece pedidos de vídeo em linguagem natural:
  - **Texto → Vídeo**: «faz um vídeo de um cão a andar na rua…»,
    com modelo (Ecto/Wan por defeito, CogVideoX-2B ou LTX-Video se
    pedidos), segundos e resolução extraídos do texto e limites do
    modelo respeitados.
  - **Imagem → Vídeo**: «anima esta imagem…» com foto anexada no
    chat — a foto entra como referência com miniatura leve (160px)
    na fila; CogVideoX-2B (só texto) cai para Ecto/Wan.
- O pedido cria **rascunho na aba Vídeos → Rascunhos** (mesma fila do
  estúdio) e o chat responde com modelo/modo/segundos/prompt.
- Estado honesto: **ainda não gerado**, sem fingir geração instantânea
  no telemóvel; próximo passo é descarregar o notebook em
  Vídeos → Rascunhos e correr no Kaggle/Colab (GPU grátis), trazer o
  `clipe.mp4` para a Biblioteca e validar Fixe/Não fixe.
- Imagem → Vídeo sem foto anexada não cria rascunho: explica e pede a
  foto no chat ou na aba Vídeos.
- Perguntas informativas («o que é um vídeo?») e pedidos de jogo não
  são roubados por esta rota.

## Testes
`validateChatVideoRequest` (texto/imagem/modelo/segundos, sem foto,
informativa, jogo, resposta honesta), tsc, build e tester completo.
Prova pendente no telemóvel: cabeçalho da versão, pedir vídeo no chat
com e sem foto, ver o rascunho em Vídeos → Rascunhos.
