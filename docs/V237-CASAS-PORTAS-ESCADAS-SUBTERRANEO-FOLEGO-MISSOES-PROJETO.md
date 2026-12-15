# v237 — Casas/portas, escadas/subterrâneo, fôlego, inimigo perto, missões, consistência de projeto

Marcador: `casas-portas-escadas-subterraneo-folego-missoes-projeto-v237`
Site: https://joao12gabrel.github.io/Space-Memory/?v=237

## O que entrou
- **Casa que se entra** (`house`): paredes sólidas reais (5 colisores + porta), porta abre ao aproximar ou com Y (som de porta, animação suave), fechada bloqueia; interior com chão de madeira, mesa, cama, tapete, janelas com luz quente, candeeiro, telhado e chaminé. Chat: “mete uma casa”. Botão no Estúdio (Jogo) e no + objeto.
- **Escadas/buraco para baixo da terra** (`stairs`/`hole`): chão físico desce degrau a degrau (8 degraus) ou por rampa no buraco; pés/corpo/NPC seguem o chão descendente; sala subterrânea com luz quente no fundo das escadas. Chat: “escadas para baixo da terra”, “buraco no mapa”. Honesto: o terreno não é cortado por boolean — boca escura/paredes do poço desenhadas sobre o terreno, chão físico desce de verdade.
- **Fôlego**: correr muito ou subir gasta (barra 😮‍💨 só quando <99%), som “uff” respirado, cansado abranda (×0.58), recupera parado/a andar. Chat: “liga/sem fôlego”. Interruptor no Estúdio.
- **Inimigo perto**: “⚠️ Está ali! {nome} perto de ti ({m}m)” uma vez (cooldown 12s, sem spam), vibração, kill feed e chat do jogo se ligado. Chat: “avisa quando o inimigo estiver perto”.
- **Missões por prompt**: “missão: apanha 5 moedas”, “missão fala com o Aldeão”, “missão derrota 2 inimigos”, “missão entra na casa”, “missão desce as escadas”, chegar ao GPS/pontos. HUD 🎯 com progresso, recompensa ao completar, próxima missão continua. Exemplos/lista ON-OFF/apagar no Estúdio. Missão de moedas/casa/escadas cria o que falta no mapa.
- **Consistência de projeto**: prompts seguintes editam o MESMO jogo (casas/NPC/inimigos/animais/veículos/missões preservados). “Novo jogo/do zero” substitui a cena mas avisa para guardar e faz **backup automático** do anterior não guardado em Biblioteca › Backups (fingerprint de conteúdo). Biblioteca mostra aviso “alterações por guardar” + Guardar agora; abrir outro jogo faz backup do atual; apagar jogo guardado pede 2.º toque de confirmação — só apaga quando abandonas de propósito.
- Skill/chat/criador atualizados em tempo real (GAME_HOME_KNOWLEDGE) para o chat principal criar/configurar tudo isto depois.

## Testes
- Dirigidos (tsx): casa fechada 6 colisores/aberta 5, entrar pela porta aberta até ao interior, porta fechada bloqueia, parede lateral sólida; escadas topo≈chão→fundo subterrâneo progressivo, buraco rampa; simulação de movimento a descer escadas com pés no chão físico até −2.88; fôlego esgota a correr a subir, abranda cansado, recupera parado; alerta com cooldown; parse/progresso de missões; chat casa/escadas/sem fôlego; mesmo projeto preserva casa+missão, novo do zero substitui com aviso; fingerprint estável.
- `tsc --noEmit` limpo; build Vite; tester automático v237.
- Prova final no telemóvel do Joao: entrar na casa, descer escadas, fôlego/som, alerta, missões, aviso de guardar (confirmar cabeçalho v237).
