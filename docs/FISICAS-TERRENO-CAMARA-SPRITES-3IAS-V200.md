# v200 — Físicas, terreno vivo, câmara perto, sprites desenhados e 3 IAs

Pedido do Joao (2026-12-15 05:47–05:48): terreno muito mexido para os lados,
câmara mais perto do jogador e menos mexida, mais vida/profissionalismo,
físicas de bater/saltar/cair, nunca atravessar chão nem paredes, sprites
criados pelo chat a partir da descrição e as 3 IAs a validar o jogo e
aprender com os dados (imagem/jogo, útil depois para vídeo).

- **Física própria** (`physics3d.ts`): corpo com velocidade, gravidade,
  velocidade terminal, salto com buffer+coyote, aterragem com impacto/
  squash, teto, degraus pequenos, aceleração/fricção e momento no ar.
  Sub-passos até 1/240s + resolução por eixo: sem tunneling em paredes,
  chão ou objetos mesmo com velocidade alta/frames lentos. Objetos sólidos
  da cena (props/inimigos/NPC/personagens) viram caixas de colisão; itens e
  plano/chão não bloqueiam. Inimigo empurra (knockback), já não teleporta.
  Preview em nova aba também tem chão/paredes sólidos.
- **Terreno**: janela viva presa à grelha à volta do jogador, altura física
  igual ao topo visual quantizado (pés assentam no bloco), saia de terra nas
  bordas (sem corte flutuante), flores/tufos/arbustos determinísticos além
  de árvores/rochas/água. Mundo lógico continua 96×96/infinito em loop.
- **Câmara perto e estável**: padrão yaw -18°/pitch 27°/zoom 1.38 (migra a
  antiga -24/18/1.05 guardada), foco suavizado no jogador no preview e no
  estúdio, respiração de vida mínima (sem balançar o mundo).
- **Sprites desenhados pelo chat**: “desenha/cria/gera um sprite de X” gera
  imagem real (OVH/Kavel/Horde/Meta opcional confirmada), guarda na
  galeria/pasta e mete como jogador. Nunca substitui por desenho
  programado. `/sprites X` e `game sprites X` continuam pesquisa licenciada;
  “pinta um sprite” continua o pintor manual.
- **3 IAs validar/aprender**: “valida o jogo/física com as 3 IAs” corre
  simulação determinística (queda, salto/aterragem, parede, limite do
  mundo, sólidos) e pede revisão real à rota IA configurada/Dual com os
  três papéis; se a rota falhar, diz honestamente e a prova local mantém-se.
  Resultado guardado em feedback/dataset (com `physicsValidation` no export)
  e como lição. Botão “🧪 Validar física · 3 IAs” no painel Game Studio AI.
- Honesto: física AABB leve própria no browser, não motor Godot/Blender;
  sprite gerado pode trazer fundo claro (pedido fundo branco liso), não é
  transparência garantida; revisão IA depende das chaves/rotas do Joao.
