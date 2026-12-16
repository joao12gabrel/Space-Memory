# v301 — Gerar mapa à vontade, vida nos mapas fechados, texturas, sem placeholders

Pedido do Joao (2026-12-16): «a pessoa clica gerar mapa e gera um mapa todo
diferente», «dar mais vida» aos mapas fechados, «tirar os círculos, bolas e
quadrados sem textura nem função», «melhorar as texturas — uma parede, um
chão, a IA entender formas e texturas de cada coisa».

## O que estava errado

- Os objetos tinham `material` nos dados, mas o viewport Three.js **não
  aplicava textura nenhuma** — só cor lisa. Parede/chão pareciam quadrados
  sem textura porque eram mesmo quadrados lisos.
- Não havia maneira de gerar um layout novo do mesmo jogo: «Novo mapa»
  trocava o terreno genérico, não o mapa fechado do género.
- Formas genéricas de template (ex.: na cena kart) ficavam no meio da cena
  sem nome real, função nem textura, e o híbrido não as detetava.

## O que mudou

- **`mapLife.ts` novo** (`gerar-mapa-vida-texturas-sem-placeholder-v301`):
  - `generateClosedMap(project, seed)`: layout novo dentro do género atual.
    Estrutura jogável intacta (paredes/campo/ringue/pista/balizas/bola/
    formações/rotas ficam); coberturas, props, itens e inimigos mudam de
    sítio por seed determinística, dentro dos limites reais do chão da
    cena, inimigos ≥9,5 m do spawn e virados para o jogador. Vida do
    género entra com nome/material/função (barris/caixas/cartazes/fardos
    na arena, cones/bandeiras/banco no campo, saco de treino na luta,
    pneus/cones na pista, tochas/cristais no labirinto, banca/banco na
    cidade); vida gerada anterior sai para não acumular. Teto de objetos
    respeitado (cidade 116 → +2; endless 120 → move, não acrescenta).
  - `isPlaceholderObject`/`cleanPlaceholders`: primitiva com nome genérico
    (cubo/esfera/círculo…), sem papel jogável, sem objetivo e sem
    material/textura. Bola, spawn marcado, moedas e alvos têm função e
    nunca saem.
  - `materialForObjectName`/`applyGenreMaterials`: inteligência de
    materiais pelo nome — chão/parede da arena → betão, parede → tijolo,
    campo/relva → relva, rua/pista → asfalto, ringue/lona → lona, cais →
    madeira, areia → areia. Só onde falta material ou está liso; nunca
    personagens/bola/GLB/textura real importada.
- **Materiais novos** em `materials3d.ts`: `concrete` (betão com grão +
  juntas de placa), `asphalt`, `canvas` (lona), `sand` — procedurais
  próprios, sem downloads nem licenças de terceiros.
- **ThreeViewport**: textura procedural leve por material (canvas 128px em
  cache, tiling pela escala do objeto, anisotropia ≤4) aplicada aos
  objetos primitivos — parede parece parede, chão parece chão, sem pesar
  no Android. Assinatura de rebuild inclui material/textureScale.
- **Botão «🎲 Gerar mapa»** no painel Jogo jogável e **pedido por chat**
  («gera outro mapa»): snapshot antes, resumo honesto do que mudou,
  «voltar atrás» desfaz. Criação de jogo novo continua a vencer.
- **Híbrido**: novas sugestões `formas-placeholder` e `materiais-genero`
  (um clique remove/aplica). **Visão**: a pergunta à fotografia da cena
  passou a incluir formas placeholder, parede/chão sem a textura do
  género e personagem virado de lado.

## Testes

- `validateMapLife` true: 3 seeds → 3 layouts diferentes, inimigos longe
  do spawn, placeholders removidos (bola fica), parede intacta, betão
  aplicado, vida com material, sem acumular ao gerar outra vez.
- Varredura 9 cenas (FPS 23, sobrevivência, futebol 43, luta, kart 32,
  labirinto, cidade 116, triplo 76, Subway 120, pesca 36, Minecraft 35):
  gerar 3× produz sempre 3 assinaturas diferentes; diagnóstico híbrido
  depois de gerar limpo (exceto `camara-enquadramento` pré-existente no
  labirinto). A cena kart tinha placeholder real — detetado e removido.
- `tsc --noEmit` limpo; build Vite OK (marcador v301 no bundle
  `index-6d4YLfvo.js`); tester **224 ✅ 0 ❌** (inclui trabalho v300
  SerpApi/HUD/acessórios ainda por publicar em separado — entra neste
  snapshot para não ficar código sem build).

## Falta provar no telemóvel do Joao

Cabeçalho v301 quando o Pages propagar; tocar «🎲 Gerar mapa» num FPS e
num futebol e ver layout diferente com texturas (betão/relva), sem formas
genéricas; «gera outro mapa» no chat; «voltar atrás» a restaurar; fluidez
no Android com as texturas novas.
