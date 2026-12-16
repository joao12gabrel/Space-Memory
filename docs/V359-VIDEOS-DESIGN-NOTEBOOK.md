# v359 — Vídeos: design profissional + notebook pronto

Joao (2026-12-16 21:56 WET, screenshot v358 no telemóvel): aba Vídeos
funciona e o pedido Ecto/Wan entrou na fila, mas o design estava muito
simples; pediu testes e perceber a ligação com Kaggle/Colab.

## Design
- Hero com gradiente, resumo (pedidos/fila/clipes/Fixe/Não fixe) e cartão
  de ligação honesta com botões Abrir Kaggle / Abrir Colab.
- Cartões de modelo com anel e selo «Escolhido»; passos numerados em
  cartões; fila com selo de estado + significado (Na fila / Pacote
  descarregado / Clipe recebido / Falhou); sequência com barra de
  progresso para 30s; clipes com moldura verde/vermelha conforme feedback.
- Responsive Android/iPhone/computer, alvos ≥48dp, sem jogos.

## Ligação Kaggle/Colab (honesta)
Não há ligação automática à conta do Joao nem envio direto — isso exigiria
o login dele. A app prepara: (1) pacote JSON do pedido; (2) **notebook
`.ipynb` pronto** por modelo (Wan 2.1 1.3B / CogVideoX-2B / LTX-Video via
Diffusers, sem chaves, prompt embutido, saída `clipe.mp4`). Ele abre no
Kaggle/Colab com o login dele, liga a GPU grátis, corre as células e traz
o clipe de volta para validar Fixe/Não fixe.

## Testes
Validador de fluxo pedido→pacote→notebook→clipe→Fixe
(`validateVideoFlow`), tsc, build e tester completo verdes.
Prova pendente no telemóvel: cabeçalho v359, design sem cortes, descarregar
notebook, correr no Kaggle dele e trazer o primeiro clipe real.
