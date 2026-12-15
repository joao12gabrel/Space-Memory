# v188 — Skill 3D inteligente: dataset, referências, câmara, nova aba

- Nova skill padrão **Jogo 3D inteligente** (`skill_3d_game_intelligent`) nas Definições/skills e no prompt: reconhece género/referência, entrega primeira versão jogável e pergunta só para afinar.
- Dataset local `gameSkill3d.ts` com 7 referências/mecânicas genéricas (sem assets/cópia): sandbox voxel estilo Minecraft, plataformas, corrida, FPS arena, RPG aventura, puzzle, tower defense. Cada uma: regras, controlos, câmara, objetivo, vidas/pontos/gravidade/velocidades, perguntas e fontes wiki para consultar.
- Chat: “faz um jogo tipo Minecraft” aplica referência + elementos na cena; link YouTube + “jogo parecido” entra como referência de contexto (pede género, não copia assets); `/skill3d` mostra ajuda.
- Câmara pelo chat: “câmara 45 graus”, topo, frente, lateral, perto/longe, segue suave — guardada no projeto e usada no preview.
- Regras próprias: “regra do jogo: …” guarda no projeto e aparece no painel.
- Painel Estúdio 3D: chips de referência tocáveis, câmara atual e regras do utilizador.
- Preview: usa câmara guardada e botão **↗ Abrir jogo em nova aba** (HTML jogável autónomo via blob, teclado+toque).
- Limite honesto: dataset local de mecânicas + fontes; não descarrega/copia jogos nem assets; pesquisa web continua pelas rotas com fontes da app.
