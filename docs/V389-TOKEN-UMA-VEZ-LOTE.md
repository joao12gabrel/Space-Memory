# v389 — Token um só, uma vez por sessão, lote imagem/vídeo

Pedido do Joao (2026-12-17 05:15): «cada pedido vai ter que ser um
token? … se eu tiver criado duas imagens, três, quatro, você pede-me o
token — isso não faz sentido». Tem razão.

## Explicação simples

- O token é **um só**, o mesmo para **todos** os pedidos de imagem e
  vídeo. Não é um token por pedido.
- Serve como chave da caixa do servidor (Render): prova que o
  clipe/imagem que chega é do Joao.
- Antes cada notebook pedia colar outra vez no fim. Agora cola-se
  **uma vez por sessão** do Kaggle/Colab e todos os pedidos dessa
  sessão reutilizam (cache `_SM_TOKEN` na sessão).
- Melhor: guardar uma vez nos **Kaggle Secrets** (Add-ons → Secrets →
  Label `SPACE_MEMORY_TOKEN`, Value = mesmo token, ligar o
  interruptor) ou **Colab Secrets** (🔑, mesmo nome) e nunca mais colar.

## O que mudou

- `app/src/services/receiverToken.ts` — linhas Python partilhadas
  `obter_token_recetor()`: Kaggle Secrets → Colab Secrets → ambiente →
  getpass uma vez; cache na sessão; valor nunca dentro do notebook
  nem impresso. Explicação simples + passos Secrets para a UI.
- Vídeo: célula de envio usa `obter_token_recetor()`;
  `videoBatchNotebook(pedidos)` gera vários pedidos seguidos numa
  sessão (ficheiro por pedido `clipe_<id>.mp4`, limpeza de GPU entre
  pedidos), token pedido uma vez no início.
- Imagem SD: idem, `sdBatchNotebook(pedidos)` (`imagem_<id>.png`).
- UI: Vídeos → Rascunhos e Imagens SD ganham botão **«Gerar
  todos/todas (N) numa sessão — token uma vez»** quando há >1 pedido
  por gerar; explicação curta do token nos Rascunhos e nas
  Definições → Recetor (inclui passos Kaggle/Colab Secrets).
- Chat SD e mensagens atualizadas: token um só, uma vez por sessão
  ou Secrets.
- Check interno `token-uma-vez-lote-v389` nas Definições.

## Honesto

- Sessão nova do Kaggle/Colab sem Secrets = colar uma vez nessa
  sessão (o notebook não pode guardar o token dentro dele — seria
  partilhar a chave com quem tivesse o ficheiro).
- Com Secrets ligado, zero colagens em qualquer pedido futuro.
- Lote gera um a um na GPU grátis; cada resultado volta ligado ao
  seu pedido. Tempo total = soma dos pedidos.
