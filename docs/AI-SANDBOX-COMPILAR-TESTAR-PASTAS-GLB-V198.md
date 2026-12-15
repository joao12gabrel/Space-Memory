# v198 — Sandbox da IA: compilar, testar e atualizar + pastas pelo chat + GLB Imagens→Jogo

- **Sandbox própria** (`aiSandbox.ts`): compila (parse JS) → executa em iframe
  sandbox isolado (sem acesso à app/chaves) com `world/player/game/assert/console`
  → simula andar/saltar → só se passar aplica config validada/limitada
  (gravidade, velocidade, salto, inimigo, vidas, pontos, objetivo, tamanho/modo
  do mundo) ao painel do jogo. Se falhar, o jogo fica intacto e o erro é dito.
- **Chat**: `/sandbox` ou “compila e testa o jogo na sandbox”; pode colar
  código ```js const config={gravity:10,moveSpeed:4} ```. Passos numerados
  com a ferramenta de cada passo e relatório final.
- **Estúdio 3D**: botão “🤖 Compilar + testar + atualizar jogo” junto ao
  código do mundo, com relatório por passos.
- **Pastas pelo chat**: `add folder teste`, `add pasta Viagens`,
  `pasta: Animais`, “adiciona uma pasta chamada GLB” (além de “cria a pasta X”).
  A pasta nasce na galeria e pode receber imagens/gerações a seguir.
- **GLB Imagens → Jogo**: botão “🧍 GLB → Jogo” no topo das Imagens importa
  .glb (≤30 MB), guarda pendente local e abre o Game Studio já como jogador.
- Honesto: compilar = parse+execução JS no browser; não é compilador nativo
  nem Godot/Blender completos. Código nunca corre no contexto da app.
