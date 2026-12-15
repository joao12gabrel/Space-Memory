# v284 — Blueprint sem herança + feedback primeiro + Knight ranking

- Blueprint novo nasce de `DEFAULT_GAME_LOGIC`/`DEFAULT_GAME3D`: regras, missões, cheats, variáveis, HUD, sistemas, apresentação, `scoreTarget`/`lives`/timer/seed do género anterior não vazam. Só se preserva o jogador GLB escolhido e o layout de gamepad. Validador encadeia FPS poluído → futebol → pesca.
- Projetos guardados ressincronizam (stamp v284) podando variáveis fora do blueprint atual.
- `feedback: ...` e `/feedback ...` são tratados no início do envio: guardam lição local (Fixe/Mais ou menos/Não fixe; meio nunca positivo), sem chave/modelo, e nunca caem em sandbox/código, Build Game Chat ou criação de jogo. Guardas também nos parsers.
- Pesquisa de assets: ranking global por título exato + animado/direto/CC0; «Knight» devolve KayKit Knight primeiro, props (escudo/mesa) e token não escondem o personagem; catálogos KayKit/extra sem fallback irrelevante.

Prova final: Android do Joao — cabeçalho v284, criar FPS depois futebol/pesca sem sistemas herdados, enviar `feedback: teste` e pesquisar Knight em Assets → Personagem.
