# v290 — Etiquetas, contagens, perguntas, Minecraft e futebol

Correção a partir de auditoria local da v289 (criação por chat reproduzida
em código, sem chaves): os defeitos abaixo foram confirmados antes de
corrigir e retestados depois.

## O que estava errado na v289

- `cria futebol 11 contra 11…` e `cria shooter FPS…` sem a palavra
  «jogo» não eram reconhecidos como criação direta; FPS podia cair em
  aventura genérica.
- Perguntas redundantes: «equipas completas» perguntava duração,
  «plataformas fácil» perguntava dificuldade, «kart na cidade» perguntava
  veículo/cenário, «FPS 1ª pessoa arena fechada» perguntava pessoa/arena.
  A skill de criação fazia sempre 3 perguntas genéricas.
- Etiquetas internas na mensagem: `sports em plains`, `sandbox em
  plains`, câmara `behind`, sistemas `killFeed`/`nameplates`, cadeias de
  versões antigas e `(não Plataformas)` até em plataformas. Havia ainda
  um `// v285` literal na nota de fontes.
- Contagens desencontradas: código-semente com 3–5 objetos apresentado
  como se fosse a cena; entidades em grupo (3–6) sem relação com os
  35–55 objetos finais; futebol normal 5 contra 4; entidades de futebol
  genéricas; monstro do Minecraft fora das entidades.
- Nomes repetidos no painel (troncos, copas, bandeiras, juncos…).
- Minecraft: «castelo» ignorado (casa normal), base só com parede de
  trás e telhado a flutuar.
- Futebol: jogador longe da bola; penáltis com campo inteiro, duas
  balizas e `teams` ligado no plano apesar de desligado na cena.

## Correções v290

- Criação direta por género claro sem «jogo»: futebol/penáltis,
  Minecraft, shooter/FPS, Subway, plataformas, kart, pesca. «Minecraft
  com monstros» já não cai em personagem.
- Perguntas só do que falta (`openQuestions` com 1ª/3ª pessoa
  normalizados, veículo/cenário de corrida separados, dificuldade,
  tempo, cenário de aventura); skill usa as mesmas perguntas do plano.
  Variantes penáltis/11v11/castelo+monstros não perguntam o já dito.
- Etiquetas em português em ficha, chat, skill e plano aplicado:
  «Futebol · campo de relva», «Sandbox voxel · planície», «câmara atrás
  do jogador/1ª pessoa», «vida/inventário/definições/equipas/feed de
  abates». Sem `(não Plataformas)`, sem cadeias de versão, sem `// v285`.
- Contagens honestas e separadas: código-semente (objetos-semente),
  grupos de entidades do plano e **cena final aplicada** com total de
  objetos e pessoas/jogadores. Ficha prevê a contagem (22 no 11v11,
  10 no 5v5, tu+guarda-redes nos penáltis).
- Nomes únicos no painel (repetidos ganham número).
- Minecraft: base completa (chão, 4 paredes, porta aberta, telhado);
  castelo de pedra (chão, muralhas, 4 torres com telhado, portão,
  ameias, estandarte); monstros nas entidades e na cena só quando
  pedidos.
- Futebol: 5 contra 5 equilibrado; 11 contra 11 mantém 22 jogadores;
  penáltis focados na área (uma baliza, marca, meia-lua, guarda-redes,
  sem equipas/apito); spawn junto da bola no centro e atrás da bola na
  marca de penálti.
- Controlos mostrados alinhados com o perfil real: futebol X chutar /
  Y passar; sandbox A colocar / X remover / Y usar; pesca X lançar /
  Y recolher.

## Verificação

- Auditoria local repetida: perguntas `[]` nos pedidos especificados,
  duplicados `[]`, entidades/contagens coerentes (Minecraft castelo
  49 objetos, 11v11 55 objetos/22 jogadores, penáltis 24 objetos/2
  pessoas, pesca 36 objetos com nomes únicos).
- Validadores: `validateBlueprintEcs`, `validateGameGenreBases`,
  `validateGameCreatorSkill`, `validateGameRoutePrecedence` verdadeiros;
  TypeScript limpo; build Vite; tester completo.
- Prova final continua no telemóvel do Joao (toque/FPS/som/chaves) e no
  reteste no browser pelo agente principal com feedback
  Fixe/Mais ou menos/Não fixe dentro da app.
