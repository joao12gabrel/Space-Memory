# v312 — Placas de nome + vida em cada inimigo

Pedido do Joao (2026-12-16): «o jogo tem que ter vida, os inimigos têm
que ter barra de vida em cada um e os nomes deles no topo».

## O que já existia e o que estava mal
Havia placas genéricas (v235) sobre jogador + todos os NPCs/inimigos em
qualquer género, cor fixa por papel e vida calculada com multiplicador
inventado (`health*34`). Peões da cidade e jogadores de futebol levavam
barra de vida; a barra não mudava de cor ao baixar.

## O que entrou
- Novo `app/src/services/enemyPlates.ts` (lógica pura testável):
  - `genreWantsEnemyPlates`: FPS, sobrevivência/ondas, luta, stealth,
    aventura/RPG, endless+shooter, sandbox com monstro ou híbrido
    triplo. Fora: futebol, pesca, Subway puro, puzzle, corrida,
    plataformas, cidade (peões/carros não são inimigos).
  - `enemyPlatesFor`: só atores de combate vivos, barra =
    `health/maxHealth` real do ator, cor verde >55% → âmbar >25% →
    vermelho, desaparece ao morrer, alcance 30 m e máximo 12 placas
    mais perto (performance no Android, HTML projetado leve).
- Preview (`Game3DPreview`): placa por cima da cabeça (nome próprio do
  género — «Inimigo esquerda», «Rival», «Monstro voxel» — + barra
  arredondada com transição), sem tapar a mira, `role=meter` acessível.
  Jogador/NPC pacífico já não leva placa.
- Blueprint: sandbox com monstros liga `nameplates`; interruptor
  existente no blueprint/painel continua a mandar.
- Híbrido: regra `inimigos-sem-placa-vida` (combate sem placa num
  género que a pede → ligar num clique) e `placas-fora-do-genero`
  (placas ligadas em futebol/pesca/cidade → desligar).
- Chat: «tira os nomes dos inimigos» / «barra de vida em cada inimigo»
  liga/desliga (`parseViewChat` alargado).

## Testes
`validateEnemyPlates` (géneros certos/errados, morto/peão/jogador fora,
barra a 33% âmbar após dano, interruptor desliga), check nas
Definições e no tester, tsc/build/tester verdes.

## Falta provar no telemóvel
Cabeçalho v312 servido pelo Pages; placas legíveis sem tapar a mira no
FPS/ondas e na luta; barra a descer ao acertar; feedback na app.
