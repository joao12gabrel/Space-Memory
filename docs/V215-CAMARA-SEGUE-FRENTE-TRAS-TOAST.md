# v215 — Câmara segue atrás/frente/lado/topo, nunca debaixo do terreno, toast temporário

- Modo guardado no projeto (`cameraFollowMode`: behind/front/side/top),
  botões no Estúdio (Jogo → câmara) e pelo chat: "câmara atrás do
  jogador", "câmara à frente", "câmara de lado", "câmara de topo".
- Preview jogável (tela cheia, toque/teclado/gamepad): a câmara segue a
  direção do movimento — atrás vê as costas, à frente vê a cara, lado e
  topo idem; yaw suavizado sem saltos. 📷 / Q / RB alterna
  atrás → frente → lado → topo. Endless incluído.
- Câmara nunca debaixo do terreno: pitch mínimo 12° em todo o lado
  (normalizeCamera, arrasto, Three.js, sanitize da config) + colisão
  câmara-terreno reforçada (+0.85) no Three.js. Soltar em baixo continua
  a voltar suave ao personagem.
- Ecrã limpo: chip "Garden Gnome · Jogador · câmara viva…" aparece ao
  selecionar/ativar e desaparece sozinho ao fim de ~3 s; avisos do
  Estúdio desaparecem ao fim de ~4,2 s. Nada fica a tapar o topo.

Limite honesto: prova final de toque/gamepad é no Android do Joao.
