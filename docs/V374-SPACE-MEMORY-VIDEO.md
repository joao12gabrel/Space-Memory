# v374 — Space Memory Video, o nosso gerador

Joao (2026-12-17 01:15): «um gerador de vídeo também para nós, usando a
nossa AI» no fluxo Kaggle/app.

## O que é (honesto)
- **Identidade própria**: estúdio passa a «🎬 Space Memory Video — o
  nosso gerador», com pipeline visível em 5 passos: 💡 Ideia →
  🧠 Nossa AI (melhora prompt + variantes Harness) → ⚙️ GPU aberta
  (Wan/CogVideoX-2B/LTX no Kaggle/Colab) → 📥 Recetor Render →
  ▶️ Biblioteca/player (sequência, Fixe/Não fixe que ensina).
- Palco passa a «Player Space Memory Video»; pacote JSON do pedido
  traz `gerador: Space Memory Video` + pipeline; notebook Kaggle abre
  com a marca, instruções claras e aviso de minutos/quota.
- Identidade do chat atualizada para conhecer o Space Memory Video.

## Limites ditos na UI
Não é modelo próprio já treinado nem geração instantânea no
telemóvel: gerar demora minutos na GPU grátis, dentro da quota
semanal; fila honesta, recetor e Biblioteca mantidos. Sem jogos,
sem reverter v373.

Testes: `validateSpaceMemoryVideo` novo + check no tester, tsc,
build Vite e tester completo. Prova pendente: cabeçalho v374 e
primeiro clipe real a voltar à Biblioteca no telemóvel.
