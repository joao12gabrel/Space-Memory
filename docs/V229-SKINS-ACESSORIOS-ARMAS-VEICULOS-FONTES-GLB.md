# v229 — Skins, acessórios, armas com pega, veículos, barra GTA, fontes GLB

Pedido do Joao (2026-12-15): menu de skins de qualidade (não quadrados/mal
feitos), acessórios e armas com pega real, transportes (carros,
helicópteros…), barra de vida estilo GTA e mais sites/fontes GLB
licenciadas; skill/dataset/chat atualizados para a IA saber usar tudo.

## Feito
- **Menu de skins** (Estúdio Jogo 3D → workspace 👕 Skins): 12 skins vestem
  o herói articulado que anda — Herói, Ninja, Polícia, Futebolista, Pirata,
  Astronauta, Cavaleiro, Motoqueiro, Praia, Robô, Rei, Explorador. Cada uma
  muda camisola/calças/pele/cabelo/sapatos + acessório, com amostras de cor.
- **Acessórios**: boné, chapéu, capacete, coroa, óculos de sol, mochila,
  capa, escudo, auscultadores (nunca tapam os olhos).
- **Armas com pega real**: espada/pistola/varinha na mão direita,
  espingarda/arco a duas mãos, apontadas para a frente — removido o objeto
  de arma flutuante; a arma nasce na mão e nunca atravessa o corpo.
- **Veículos conduzíveis**: carro, carro de polícia (luzes), helicóptero
  (rotor a girar, voa), barco (vela, flutua), mota, bicicleta, camião.
  Rodas giram; no jogo Y/Interagir entra e sai, D-pad conduz com a
  velocidade do veículo, física sem atravessar.
- **Barra de vida estilo GTA**: barrinha segmentada 0..100% que baixa com o
  dano, fantasma branco do dano recente, percentagem ao lado, cor
  personalizável (ou corações/número).
- **Mais fontes GLB licenciadas** na pesquisa unificada: Khronos glTF
  Sample Assets + three.js examples (Robot Expressive, Xbot, Michelle,
  Soldier, animais, ToyCar…), licença por modelo a confirmar, além de
  Poly Haven/ambientCG/Gobkit/Sketchfab/Openverse e catálogo
  Kenney/Quaternius/OpenGameArt/Poly Pizza. GLB importado = NPC/inimigo/prop.
- **Chat executa**: "veste o herói de ninja", "mete um chapéu", "mete um
  helicóptero/carro/barco", "barra de vida estilo GTA verde". Perguntas não
  executam. Skill + conhecimento + lição seed/dataset atualizados.

## Testes
- Unitário parser/apply/sanitize/fontes + movimento frente/trás/lado/
  salto/aterragem — `SKINS VEICULOS FONTES MOVIMENTO V229 OK` (bug apanhado
  e corrigido: "chapéu no herói" vestia skin Herói).
- `tsc --noEmit` limpo; build Vite OK; check v229 no tester automático.
- Prova final visual/toque/condução no Android do Joao.
