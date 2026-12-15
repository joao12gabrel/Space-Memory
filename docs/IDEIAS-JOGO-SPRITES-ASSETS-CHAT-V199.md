# v199 — Ideias/sugestões de jogo + sprites/assets pelo chat

Pedido do Joao (2026-12-15 05:44): enquanto cria um jogo X, a ferramenta
dá ideias do que adicionar a seguir (sprites, assets, ambientes, animação),
com pesquisa pelo chat em fontes licenciadas — para valer a pena.

- **Ideias contextuais** (`gameIdeas.ts`): `/ideias`, `/ideias corrida`,
  “dá ideias para este jogo”, “o que posso adicionar ao jogo?”, “como
  melhorar este jogo?”. Lê o estado real do jogo (género/referência da
  skill 3D, jogador/inimigo/itens/NPC, textura, animação, mundo) e sugere
  primeiro o que falta, depois ideias do género (sprite, inimigo, fundo,
  textura, animação, mundo infinito, sandbox, 3 IAs, guardar, preview).
- **Executável com um toque**: cada ideia é um comando de chat já suportado;
  as sugestões aparecem como chips 💡 clicáveis na mensagem (novo campo
  `suggestions` em `ChatMessage`, renderizado no ChatView).
- **Chips automáticas**: depois de criar/programar jogo, Game Studio AI,
  assets ou sprites pelo chat, a resposta traz 3 ideias seguintes.
- **Painel**: Game Studio AI mostra “💡 Ideias a seguir para este jogo”
  com o comando para dizer no chat.
- **Pesquisa unificada pelo chat** (só fontes licenciadas Openverse/
  Wikimedia + bancos com a chave do Joao; licença/atribuição guardadas;
  sem Google/Bing):
  - Assets: `game assets castelo`, `/game-assets fundo floresta`,
    `game search …`, “procura game assets de ambiente praia”,
    “pesquisa assets para o jogo: ambiente praia”, `game assets textura madeira`.
  - Sprites: `game sprites inimigo`, “cria um sprite de gato” (procura
    licenciado e entra na cena; pintar continua no painel Sprites).
- Conversa normal não é roubada (“dá ideias para um bolo” não entra).
- Honesto: ideias são regras/contexto locais da skill 3D (não um modelo
  novo); sprites/assets são imagens licenciadas importadas, não geração IA.
