# v226 — Água real, todos os GLB mexem, cara do herói, chat opcional

Pedido do Joao (2026-12-15): «Entraste na água» sem chegar à água; outros
personagens/GLB não andavam (só o herói); herói sem olhos/boca/cara; chat
dentro do jogo para jogar com mais pessoas (NPC/polícia a avisar) — **só
quando a pessoa pede; sem pedido, sem chat**. Skill atualizada.

## Água falsa corrigida
- Causa: física usava altura quantizada da célula (passos 0.42) e o terreno
  Three.js é suave — na margem a física dizia «debaixo de água» com os pés
  visíveis na areia seca. Splash de passo disparava até 0.12 acima da água.
- Agora: chão físico = terreno visual suave (`terrainHeightAt`); água só com
  profundidade > 0.14 e pés submersos > 0.09; passo/ripple só bem dentro.
  Areia seca = poeira, nunca «Entraste na água».

## Todos os personagens/GLB mexem e são controláveis
- Candidatos de troca = todos os character/GLB/sprite/bola visíveis (antes
  só player/NPC/inimigo e só os 4 primeiros botões).
- Todos têm ator + cérebro local no preview (antes GLB prop ficava estátua).
- Jogador importado (mesmo GLB estático) fica jogador; herói articulado
  junta-se como companheiro trocável em vez de o despromover.
- Clip GLB exato por ação: só ter clip idle já não bloqueia andar — sem clip
  exato, ossos procedurais ou vida do corpo inteiro. Estático sem esqueleto
  mexe o corpo inteiro (não inventa braços/pernas).

## Cara do herói
Olhos (branco/íris/brilho), sobrancelhas, nariz, boca a sorrir, orelhas,
bochechas, pescoço e cabelo atrás/cima sem tapar os olhos.

## Chat dentro do jogo — opcional, só quando pedido
- `chatEnabled` desligado por omissão; só `true` explícito. Sem pedido: sem
  botão, sem painel, sem mensagens.
- Pedir: «mete chat neste jogo», «chat com a polícia a avisar», jogo
  multiplayer/com amigos; tirar: «tira o chat do jogo». Interruptor no painel.
- Ligado: botão 💬, painel, escrever/enviar; NPC responde com
  objetivo/diálogo; polícia/inimigos avisam («suspeito localizado… venham
  ajudar») ao ver/atacar. Skill/conhecimento atualizados (skills guardadas
  recebem instruções novas).
- Honesto: chat local (jogador+NPC/inimigos). Amigos reais online precisam
  de servidor realtime/salas — não fingido.

Testes dirigidos 18/18 (margem seca, água rasa/funda, saltar por cima, chat
off/on/off, polícia, GLB jogador/prop, cérebro). Prova final: telemóvel.
