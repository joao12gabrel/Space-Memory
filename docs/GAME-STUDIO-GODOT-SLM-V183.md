# Game Studio estilo Godot + triagem SLM opcional v183 (2026-12-15)

Pedido do João (capturas Feed: painel Godot/Ziva e SLM4ALL-v1): ambiente
onde se cria o jogo com personagens desenhadas/guardadas na galeria ou
passadas pelo chat, e uma IA pequena local para triagem/tarefas simples.

- Nova aba **Jogo** (telemóvel e desktop): painel estilo Godot com
  **Scene** (árvore de nós), **viewport jogável** (canvas, setas/espaço ou
  botões de toque, estrelas/pontos, inimigo em patrulha) e **Inspector**
  (nome, papel Jogador/Inimigo/NPC/Item/Fundo, velocidade, tamanho,
  posição, script/comportamento, visível/oculto, apagar). Gravidade editável.
- **Personagens da galeria**: tocar numa imagem mete-a na cena com o papel
  escolhido; projeto guardado no telemóvel (`sm_game_studio_v183`, só ids
  da galeria — imagens resolvem-se da galeria, sem duplicar megabytes).
- **Pelo chat**: `/jogo` abre o painel; “cria um jogo com @personagem”
  mete essa foto como Jogador; “adiciona @gato ao jogo como inimigo/npc/
  fundo/item”. Conversa normal não é roubada.
- **Exportar**: GDScript para Godot 4 (nó raiz Node2D, movimento/salto/
  patrulha/pontos), HTML jogável autónomo para o telemóvel e projeto JSON.
- **Triagem local opcional (estilo SLM)**: interruptor + caixa de teste;
  classifica pedidos simples (resolvem-se no aparelho, sem quota) vs
  complexos (cérebros maiores). Honesto: nenhum modelo é descarregado —
  um SLM tipo SLM4ALL-v1 (~257 MB) pesaria demais no telemóvel; quem o
  correr localmente pode ligá-lo em Definições → Endpoint próprio/Ollama.

Limite honesto: é um estúdio 2D simples estilo Godot, não o Godot nem a
Ziva; sprites são as imagens da galeria tal e qual (sem recorte automático
de fundo — usar Remover fundo IA leve no editor antes, se quiser).
Prova final no telemóvel do João.
