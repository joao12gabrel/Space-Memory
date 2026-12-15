# v227 — Soco, física sem atravessar, vida GTA, HUD opcional

Pedido do Joao (2026-12-15): animação de soco (mão à frente e volta);
objetos/armas não atravessam pessoas, árvores nem paredes; balas não
atravessam parede; vida estilo GTA 0..100 com barra personalizável
(coração/asset); taça e dinheiro só quando a pessoa pede ou a ideia do
jogo pede — cada funcionalidade é opcional por jogo; skill atualizada.

## Soco
- `punchExtension(t)`: guarda → mão sai rápido → impacto → volta → guarda.
- Pose: braço/cotovelo esticam, outra mão guarda a cara, tronco/anca rodam,
  pernas em base de luta. Punho é a arma por omissão (FPS continua pistola);
  animação do soco dura 560ms para se ver sair e voltar.

## Física sem atravessar
- `decorSpots()` é a fonte única: ThreeViewport desenha e a física cria
  colisores nos mesmos pontos — árvores/palmeiras/cactos (tronco), prédios
  (caixa inteira), rochas (baixas, dá para subir) são sólidos.
- Jogador (AABB sub-passos), NPC/inimigos (resolução de colisão ao mover)
  não atravessam decoração nem objetos.
- `firstSegmentHit()` raycast: bala/espada/soco param na primeira
  parede/árvore/objeto («bateu em Árvore — não atravessa»), sem acertar
  quem está atrás. Inimigo só dispara com linha de vista livre.
- Água: rotação da malha estava dentro de um comentário (plano vertical);
  agora horizontal com ondas nos vértices.

## Vida + HUD opcional
- Vida em pontos 0..100 (máx. 10..1000), barra/coracoes/número, cor e
  ícone (emoji ou imagem galeria/assets) personalizáveis. Dano: toque 18,
  tiro 14, obstáculo 22; power-up +35, loja +50; 0 = morte/espectador.
- HUD por jogo (`logic.hud`): taça/pontos, moedas, vida, munições são
  interruptores. Jogo novo infere da ideia (`inferHudForIdea`): moedas só
  em jogo de moedas/loja, taça só com pontos/objetivo, munições só em
  tiro, exploração calma sem taça nem dinheiro. Sem moedas pedidas, nem
  moedas são criadas.
- Chat: «tira a taça e as moedas do HUD», «mete barra de vida vermelha de
  100», «vida em corações», «mostra só a vida», «sem HUD». Painel Jogo 3D
  → ❤️ HUD e vida. Skill/conhecimento atualizados.

Testes: unitário soco/raycast/árvore/movimento/HUD/chat OK; tsc limpo;
build Vite OK; tester automático tudo verde com check v227.
Prova final visual/toque: telemóvel do Joao (v227 no cabeçalho, Jogar,
X soco, andar contra árvore, disparar contra parede, HUD).
