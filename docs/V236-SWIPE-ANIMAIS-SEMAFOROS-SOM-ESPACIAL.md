# v236 — Deslize em todos os jogos, soco/espada/faca reais, animais, semáforos e som espacial

Marcador: `swipe-animais-semaforos-som-espacial-v236`

## O que o Joao pediu (2026-12-15 08:58)
- Não conseguia deslizar o ecrã para esquerda/direita no jogo — problema sério.
- Soco irrealista e de baixa qualidade; andar/correr/espada/faca/soco mais naturais.
- Mais personagens/animais (ex.: cão) a interagir com pessoas/NPC.
- A ferramenta deve criar do quase-zero o que o jogo precisa (ex.: semáforos): entender como funciona, criar a lógica e implementar em JS 3D.
- Sons diferentes por ambiente/jogo/objeto, nunca o mesmo som clássico repetido e alto; volume conforme a distância (tiro longe baixo, perto alto).

## Causa do deslize
Desde a v230 o deslize era "opcional por género": ligava em FPS/aventura/corrida/etc. e **desligava por omissão em plataformas/puzzle/endless** (perfil por omissão = platform). Agora: **ligado em todos os jogos por omissão**, com inércia ao soltar o dedo; só desliga se a pessoa escolher Desligado no Estúdio ou disser "sem deslize" para aquele jogo.

## Animações de combate
Causa do soco irrealista: a pose usava o relógio global, por isso o golpe começava a meio do ciclo. Agora cada golpe tem linha do tempo própria desde o ataque (`strikePhase`): antecipação (puxa atrás) → disparo → impacto → recuperação, com passo, rotação de tronco/anca e braço a alternar (direito/esquerdo). Espada: levanta na diagonal → corta em arco pelo corpo → segue → recupera. **Faca nova** no inventário (hotbar): agacha, estocada curta e rápida, recolhe; pega/render próprios na mão.

## Animais
Novo tipo de objeto `animal`: cão, gato, cavalo, coelho, raposa e pássaro, articulados (corpo/cabeça/orelhas/focinho/cauda/4 pernas a andar; asas no pássaro). Têm cérebro local (vagueiam/voam, reagem), nome/diálogo/objetivo, Y interage, fazem o seu som na posição deles. Chat: "mete um cão", "adiciona 3 pássaros", "mete animais". Botões no Estúdio (Skins). Nunca são o jogador/trocáveis.

## Semáforos (criados do zero)
Novo tipo `traffic-light` com lógica de cruzamento real: verde 6s → amarelo 1,5s → vermelho, ciclo 16s, eixos opostos desfasados meia volta (nunca dois verdes ao mesmo tempo, com tudo-vermelho de segurança). Render: poste + caixa + 3 luzes emissivas pelo eixo. "mete semáforos" cria cruzamento de 4 sincronizados. NPC/animais param no vermelho/amarelo quando avançam para ele; a conduzir, abranda suave com aviso raro.

## Som variado e espacial
`playGameAudio` aceita fonte/ouvinte: ganho por distância inversa, pan estéreo pelo lado e filtro passa-baixo (longe = baixo e abafado; perto = alto e nítido). Sons externos atribuídos também respeitam distância. Novos eventos sintetizados: tiro, soco, espada, faca, animal. Tom varia por evento/ambiente/ocorrência (`soundVariation`) — nunca o mesmo som clássico repetido. Tiro do inimigo nasce na posição dele; animais ouvem-se onde estão.

## Testes
- Unitários dirigidos (tsx): deslize ligado em platform/puzzle e off explícito respeitado, inércia, fases do golpe, braço alterna, poses espada≠faca, parse de animais, ciclo do semáforo sem dois verdes, parar no vermelho, ganho/pan/abafamento por distância, variação de som, chat aplica cão + cruzamento e sanitize guarda — todos passam.
- `tsc --noEmit` limpo; `vite build` ok; tester automático atualizado para v236.
- Prova final no Android do Joao: deslize no jogo dele, soco/espada/faca, animais, semáforos e som com auscultadores.
