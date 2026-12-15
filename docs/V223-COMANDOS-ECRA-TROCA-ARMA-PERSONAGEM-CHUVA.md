# v223 — Comandos pelo ecrã, troca de arma/personagem, chuva

- Causa dos comandos invertidos: D-pad em eixos do mundo enquanto a câmara
  roda a seguir o jogador. Agora `cameraRelativeVelocity` (gameSwap.ts):
  ▲ longe no ecrã, ▼ perto, ▶ direita do ecrã em qualquer modo
  (atrás/frente/lado/topo); yaw fixo com D-pad premido, assenta ao soltar.
  Personagem vira para onde anda (faceRy).
- Troca de arma: Punho/Espada/Pistola/Espingarda/Arco/Varinha com
  dano/alcance/cooldown próprios, arma visível na mão a girar na troca.
  Botão no preview, Tab/V, gamepad LB.
- Troca de personagem estilo GTA: chips no topo, T/G, gamepad R3 —
  zoom out a ver o mundo, troca a meio, zoom in no novo personagem;
  posição do anterior fica guardada (herói/gnomo/NPCs).
- Chuva: 650 riscos a cair com vento, anéis de impacto no chão e na
  água, ripples + salpicos na água. Botão 🌧️ no preview e no Mundo,
  chat "mete chuva"/"sem chuva", auto em floresta/ilha/planície/montanha.
- Testes: simulação física ▲ z=-6.3, ▼ volta z=-0.1, ▶ x=4.7; yaws
  0/90/180; armas; fases GTA; impactos água/chão — V223 OK.
