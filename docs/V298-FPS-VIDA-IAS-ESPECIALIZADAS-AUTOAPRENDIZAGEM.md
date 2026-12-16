# v298 — FPS com vida, IAs especializadas e autoaprendizagem no jogo

Pedido do Joao (2026-12-16): no jogo de tiros a arma não se via bem nem
o braço do jogador; quer primeira pessoa com braço/arma, encostar à
parede, agachar, disparar e mais vida no FPS; motor de inteligência no
sistema com raciocínio máximo/médio-máximo, cada IA a fazer o que faz
melhor; e as três ferramentas que autoaprendem dentro do jogo, para ao
refazer o mesmo jogo ela melhorar com o feedback.

## O que entrou

- **Viewmodel braço+arma** (`fpsLife.ts` + preview): primeira pessoa com
  antebraço de manga, mão e arma no canto inferior e mira ao centro.
  Animações leves por estado, sem efeitos constantes: disparar = recuo,
  recarregar = inclina/baixa, mirar (segurar câmara/Q/RB no FPS) =
  centra e aproxima, agachar = baixa, encostado à cobertura =
  espreita, espreitar+disparar = sai da cobertura a disparar, sprint/
  andar com balanço discreto. Terceira pessoa continua opção pedida.
- **Ações do género nomeadas**: disparar, recarregar, mirar, agachar
  (C/B + botão AGACHAR), encostar à parede/cobertura (botão do preview,
  só onde o género tem cover), sprint, saltar — telemóvel PSP,
  teclado e gamepad; resumo de controlos do FPS diz tudo isto.
- **IAs especializadas**: principal decide género/plano (Super),
  crítico verifica divergências (Super), visão compara a cena
  fotografada (Super), juiz raro desempata (Super), local médio-rápido
  no trivial sem gastar quota. A mensagem de validação diz
  honestamente quem fez o quê (`aiRolesNote`); sem chave/modelo, diz
  que nenhum modelo correu. Nunca se inventa participação.
- **Autoaprendizagem no ciclo de criação**: memória/lições + feedback
  Fixe/Mais ou menos/Não fixe com regras persistentes + bases de
  género/auto-skills ligadas à criação — ao refazer o mesmo género,
  a mensagem mostra «🧠 Apliquei o que aprendi do teu feedback: …» e
  mede o diagnóstico híbrido entre criações do mesmo género
  (melhorou/piorou/igual, com números). Negativo nunca treina como
  positivo; «Mais ou menos» continua neutro.

Intactos: híbrido interno sem código para copiar, snapshot/rollback
v294, validação Super/visão/confiança verificada v296, Yuka/BVH e
cidade v297, género autêntico (cover/agachar só onde pertence).

## Testes

- `tsc --noEmit` limpo; build Vite OK (marcador
  `braco-arma-fps-vida-v298` no bundle servido).
- Validadores: fpsLife, aiGameValidation, gameControls, blueprint,
  híbrido — todos verdadeiros.
- Varredura de cenas (10 pedidos): FPS 23, sobrevivência 26, futebol
  43, triplo 76, cidade 116, pesca 36, kart 32, plataformas 14,
  luta 3, Subway 119 — diagnóstico híbrido limpo em todos.
- Tester: **221 ✅, 0 ❌**.

## Por provar no telemóvel do Joao

Cabeçalho v298 quando o Pages propagar; sensação da arma/braço em
primeira pessoa ao toque (disparar, mirar a segurar, recarregar,
agachar, encostar à cobertura e espreitar), FPS/fluidez com o
viewmodel, e — com a chave Google nas Definições — papéis IA reais na
mensagem e «apliquei o que aprendi» ao refazer um género com feedback
anterior. Não afirmo ao vivo sem cabeçalho servido.
