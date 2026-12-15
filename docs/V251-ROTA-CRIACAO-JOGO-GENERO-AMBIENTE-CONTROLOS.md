# v251 — Rota de criação de jogo: género, ambiente, noite e controlos

Causa (browser v250): «cria jogo endless tipo Subway… apanhar moedas» caía na
rota genérica de lógica/moedas (`parseGameChatCommand` build) antes do
criador/skill, e «corrida cidade noite» não aplicava perfil/ambiente/noite —
a cena ficava no mapa anterior com controlos Plataformas e endless desligado.

Correção:
- `isGameCreationPrompt`: criar um jogo (jogo = objeto do verbo) tem
  precedência sobre lógica/moedas, mapa, áudio e ideias. «cria menu/música/
  mapa do jogo» continua a ser esse comando específico.
- Género do prompt define o perfil de controlos (endless/racing/sports/fps/
  fighting/survival/puzzle/platform/adventure), nunca Plataformas por omissão.
- Ambiente e hora do dia (`timeOfDay` day/night/sunset) aplicados ao mundo;
  noite muda céu/nevoeiro/luz no Three.js e aparece no rótulo do mundo.
- Criar um jogo substitui a cena anterior (backup/aviso) e aplica direto na
  aba Jogo 3D, sem copiar código. Endless liga loop/faixas/moedas sem GPS;
  corrida desliga endless e traz carro/cones/meta.
- Menu/moedas/minimapa como objeto principal vão às rotas próprias.

Testes: prompts Subway com moedas, corrida cidade noite com moedas/menu,
futebol praia, menu/música/mapa do jogo, regra de moedas, jogo com
moedas/menu/GPS; `validateGameRoutePrecedence` + `validateSubwayEndless`;
TypeScript e build.
