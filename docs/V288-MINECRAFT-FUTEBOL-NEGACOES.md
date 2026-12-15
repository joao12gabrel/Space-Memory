# v288 — Minecraft vs futebol: negações e primeira menção mandam

Problema: «Minecraft sem futebol», «futebol sem Minecraft», «não é futebol,
é Minecraft» e «penáltis» caíam em géneros herdados/genéricos (aventura,
plataformas, referência voxel por ordem da lista).

Correções:
- `stripNegatedTerms` percebe negações encadeadas e nomeadas: «sem X nem Y»,
  «não quero X, quero Y», «não é X, é Y», «nada de X», «X não, Y sim» — para
  Minecraft/voxel/blocos/monstros, futebol/penáltis/golos/guarda-redes/
  equipas, plataformas, karts e os termos antigos.
- Género = primeira menção positiva: «futebol estilo Minecraft» é futebol;
  «Minecraft com campo de futebol» é sandbox voxel. Vale na base de género,
  blueprint, controlos, referência, criador do chat, jogo-do-zero e
  multi-parte (Minecraft+futebol é um jogo só, salvo «e um jogo de …»).
- Nova base `sandbox-voxel`: blocos relva/terra/pedra/madeira, árvores
  voxel, base/casa de blocos com telhado, mesa de crafting, baú, tocha,
  inventário de blocos e vida; futebol/equipas/placar, armas/munições,
  kill feed, moedas endless e GPS desligados. Monstro voxel só se pedido
  («sem monstros» não cria nenhum). Controlos simulation (colocar/remover).
- Penáltis: variante própria — bola na marca, guarda-redes, sem equipas
  completas, sem temporizador de 180 s, variáveis golos/tentativas.
- 11 contra 11: jogador + 9 companheiros + guarda-redes próprio contra
  10 adversários + guarda-redes, em formação, 180 s por golos.
- Híbrido visual+código: inventário de blocos é legítimo no sandbox (não é
  contaminação shooter); equipas/placar no sandbox são contaminação e o
  fix de um clique desliga-os mantendo o inventário; penáltis não são
  forçados a base de futebol completo.
- Perguntas abertas já não repetem o que foi dito (criativo/sobrevivência/
  monstros, tipo de base, penálti/livre, 11v11, equipas, duração).

Validação: validadores de negações, bases, blueprint, controlos,
referências, híbrido, rota do criador e multi-parte a passar; tsc limpo.
Prova final de toque/FPS/Android continua no telemóvel do Joao.
