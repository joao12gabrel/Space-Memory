# v373 — Recetor de Vídeo / Render visível nas Definições

Joao (2026-12-17 00:45, screenshot): entrou em cada secção das
Definições e não encontrou onde pôr o token do recetor.

## Causa
O campo existia desde a v372, mas enterrado dentro de «Chaves API e
Ligações», depois de muitas chaves, com placeholder «O meu token
Render (smp_...)» que fazia parecer outra coisa.

## Correção
- Nova **primeira secção das Definições: «📥 Recetor de Vídeo /
  Render»**, visível logo ao abrir, com estado (URL+token guardados
  ou falta colar).
- Dentro: explicação «É aqui — token é o código/palavra-passe longa
  que inventaste em SPACE_MEMORY_TOKEN, não é o nome», campo URL
  com botão «Usar URL space-memory-api.onrender.com», campo token
  grande (≥52px) «Cola aqui o código que inventaste no Render»,
  guardado mascarado, botão «Testar servidor Render» e caminho
  seguinte Vídeos → Recetor automático → Procurar vídeos novos.
- Mesmos campos de sempre (`renderApiUrl`/`renderToken`): nada se
  perde, o cartão em Vídeos passa a configurado assim que colar.
  Campos antigos em Chaves API ficam sincronizados e apontam para
  a secção do topo; passos do cartão em Vídeos atualizados com o
  caminho exato.
- Sem jogos, sem reverter v372; gerar continua no Kaggle/Colab.

## Caminho exato para o Joao
Definições → **📥 Recetor de Vídeo / Render** (primeira secção) →
Usar URL → colar o mesmo código do Render no token → Testar →
Vídeos → Procurar vídeos novos.

Testes: tsc limpo, build Vite OK (marcador v373 no bundle), tester
completo verde com check v373. Prova pendente: cabeçalho v373 e
colar token no telemóvel dele.
