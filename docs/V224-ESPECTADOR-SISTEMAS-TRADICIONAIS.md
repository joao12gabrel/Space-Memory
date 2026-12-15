# v224 — Modo espectador + sistemas tradicionais de jogo

Pedido do João (2026-12-15): modo espectador tipo CS — ao morrer, ver os
outros personagens ainda em campo e trocar entre eles com setas — e rever
que outros sistemas tradicionais faltavam além de trocar arma/personagem,
ligando tudo às regras do jogo, à skill e ao chat principal.

## Espectador (estilo CS)
- Ao morrer (sem vidas) entra automaticamente em espectador, se ligado:
  câmara segue um NPC/inimigo vivo em campo; o corpo do jogador desaparece.
- Barra do espectador: **◀ anterior / ▶ seguinte** (também D-pad ◀ ▶,
  setas do teclado e gamepad), nome de quem está a ver, **🎥 Câmara livre**
  (D-pad move o foco), **♻️ Renascer** após a contagem — ou continuar a
  espectar o tempo que quiser.
- Manual: botão **👁️ Espectador**, tecla **O**, gamepad **L3**; volta ao
  jogador com o mesmo botão. Sem outros em campo → câmara livre.

## Outros sistemas tradicionais adicionados
- **Respawn + checkpoint**: contagem configurável; renasce no spawn ou no
  último checkpoint (chegar ao GPS guarda checkpoint), sem reiniciar a ronda.
- **Munições + recarregar**: carregador/reserva por arma, armas de tiro
  consomem, vazio não dispara e recarrega sozinho; botão 🧨 / tecla **L**.
- **Inventário / hotbar**: armas 1–6 tocáveis (e teclas 1–6), itens e moedas.
- **Kill feed**: derrotas, dano, morte, respawn, power-ups e ronda.
- **Placar + equipas**: jogador (🔵 Azul), inimigos (🔴 Vermelha), NPC
  (⚪ Neutro), vida/estado/quem está a ser observado; botão 🏆 / tecla **B**.
- **Temporizador de ronda**: contagem no HUD; no fim decide vitória/derrota.
- **Power-ups** apanháveis no mapa: ❤️ vida, ⚡ velocidade, 🦘 salto,
  🧨 munições (reaparecem após 20 s).

## Regras, painel, skill e chat
- Configuração guardada no projeto (`logic.systems`), painel novo em
  **Jogo 3D → Build Game Chat → Sistemas tradicionais** com interruptores
  e sliders (respawn, carregador, recarregar, reserva, ronda).
- Regras gatilho→ação ganham gatilhos **morte/respawn/recarregar/power-up/
  espectador** e ações **espectador/respawn/munições/vida**
  (ex.: “quando morrer entra em modo espectador”).
- Chat principal executa: “liga modo espectador”, “espectador quando
  morrer”, “respawn em 5 segundos”, “liga munições carregador 12
  recarregar 2 segundos”, “liga inventário e kill feed”, “placar com
  equipas”, “ronda de 90 segundos”, “liga power-ups”, “desliga o
  espectador”. Perguntas/conversa normal não são roubadas.
- Skill **Jogo 3D inteligente** e conhecimento do criador de jogos
  atualizados; sugestões do Build Game Chat incluem estes comandos.

## Testes (antes de entregar, como pedido)
- Movimento relativo ao ecrã em câmaras 0/90/180/270°: ▲ afasta, ▼ volta,
  ▶ direita do ecrã; simulação andar z −6.3 → voltar −0.0, lado x 4.2,
  salto pico 2.27 e aterra sem atravessar o chão.
- Espectador: ciclo anterior/seguinte com wrap e só vivos; entrar ao
  morrer; contagem de respawn. Munições: disparar/esvaziar/recarregar da
  reserva. Ronda, kill feed, equipas, power-ups, parser do chat
  (comandos executam, perguntas não), aplicar+sanitizar — **V224 OK**.
- TypeScript limpo, build Vite e tester automático verdes.
- Prova final de toque/gamepad/visual continua no telemóvel do João.
