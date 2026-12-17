# v424 — Chat: modelos ocupados, retry e rotas

Problema (browser v419/v420): «Os modelos das tuas chaves estão ocupados neste
minuto» e o retry manual caía nos cooldowns dos fornecedores (30–180s), por
isso tocar outra vez falhava sem sequer tentar uma rota.

Correção em `app/src/services/aiRouter.ts` (`chat-retry-rotas-v424`):

- **2ª passagem automática**: se a 1ª passagem falhar por ocupação/quota/
  timeout (429/503/502/504/sem resposta), espera curta (1,5s; respeita
  `retryDelay` do fornecedor até 6s; delay longo de quota não trava o chat),
  limpa cooldowns transitórios, estende o prazo (+espera+12s) e tenta outra
  vez com as **rotas rodadas** (quem falhou primeiro vai para o fim).
  Estado visível: «Modelos ocupados neste minuto: a tentar outra vez por
  outra rota…».
- **Retry manual funciona**: se todas as rotas estiverem em cooldown
  transitório, um novo envio limpa esses cooldowns e tenta a sério. Cooldown
  de auth (chave errada, 401/403) mantém-se 180s e não há 2ª passagem inútil
  quando só há falhas de auth/sem chave.
- **Cooldowns transitórios curtos**: capacidade 15s, resto 30s (antes 30–60s).
- **Nenhuma rota come o orçamento todo**: prazo por rota limitado a ~60% do
  perfil (mín. 12s), sobrando tempo para outras rotas e para a 2ª passagem.

Testes: `validateChatRetryV424` (helpers puros) + teste comportamental com
fetch simulado — tudo 503 na 1ª passagem e Groq a responder na 2ª (1,5s de
espera, estado de retry visível); retry manual imediato apesar dos cooldowns;
401 sem 2ª passagem. Sem respostas enlatadas: continua a exigir modelo real.
Prova final: Android do Joao (chat com as chaves dele).
