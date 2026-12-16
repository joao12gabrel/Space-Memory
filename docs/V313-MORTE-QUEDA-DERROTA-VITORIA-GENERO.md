# v313 — Morte/queda, derrota e vitória com vida por género

Pedido do Joao (2026-12-16): inimigos caem para o chão com animação ao
morrer; jogador cai e tem ecrã de derrota; ganhar celebra — cada jogo
diferente para fazer sentido.

## O que entrou
- Novo `deathWinLife.ts` (lógica pura): `endLifeFor` por género,
  `fallPose` (tombar com aceleração, ressalto ao bater, deitado breve,
  desaparece; KO mais rápido e mais tempo; tropeçar curto no Subway),
  `celebrateHop` (saltinhos de comemoração), `deathDramaFromChat`.
- Preview: inimigo derrotado tomba (placa nome/vida sai com ele, v312),
  rival cai KO por ronda e jogador cai no KO, jogador tomba ao morrer,
  ecrã final de vitória/derrota com título do género e «Tentar outra
  vez»; ao ganhar, jogador/equipa comemoram a saltar.
- Por género: FPS/sobrevivência arena limpa/derrotado; luta KO;
  futebol apito final sem morte; pesca troféu sem derrota por morte;
  Subway tropeçar/bater; plataformas meta/caíste; corrida pódio.
- Apresentação: `deathAnim` + `deathDrama` no blueprint; chat «morte
  mais dramática» / «queda suave» / «sem animação de morte».
- Híbrido: regra `sem-animacao-morte` — género de combate com a queda
  desligada é divergência corrigível num clique.

Sem gore, sem efeitos constantes, animações procedurais leves.

## Por provar no telemóvel
Cabeçalho v313; derrotar inimigo e ver tombar; morrer e ver queda +
ecrã de derrota; ganhar futebol/luta e ver comemoração; feedback.
