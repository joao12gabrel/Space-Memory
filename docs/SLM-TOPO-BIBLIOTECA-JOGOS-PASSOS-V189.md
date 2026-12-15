# v189 — SLM visível, biblioteca de jogos, passos no chat, design 3D profissional

- **SLM API**: estava no fim da secção Chaves API (enterrado). Agora tem secção
  própria **⚡ SLM local/API — cola aqui a tua API** logo no topo das Definições
  (URL + chave + modelo + Testar SLM). O botão no Estúdio 3D abre as Definições
  já nessa secção. Chave só no telemóvel, fora dos backups.
- **📚 Biblioteca de jogos guardados** (`savedGames.ts`, local, máx. 30):
  guardar jogo em pastas com referência (câmara/regras/estilo que gostou),
  abrir/apagar no painel; pelo chat: “guarda o jogo chamado Aventura na pasta
  Favoritos”, `/jogos`, “abre o jogo Aventura”, “guarda referência: gostei da
  câmara 45 graus”. Imagens grandes não duplicam (fica o id da galeria).
- **Loading com passos no chat**: tarefas de jogo/3D mostram
  “Passo 1/5 · …” durante a execução e terminam com checklist ✓ de cada passo,
  já transferido para o Estúdio 3D.
- **Design 3D mais profissional**: barra de workspaces estilo Blender/Godot
  (Layout · Modelação · Animação · Jogo · Sprites · 📚 Biblioteca · Exportar)
  com estatísticas da cena (objetos/visíveis/frame/shading).

Honesto: continua a ser o nosso estúdio web leve (canvas), não o Godot/Blender
completos — mas com biblioteca, referências e chat a programar. Um motor
profissional completo (Godot web export) seria outro projeto pesado para o
telemóvel; o caminho é evoluir este.
