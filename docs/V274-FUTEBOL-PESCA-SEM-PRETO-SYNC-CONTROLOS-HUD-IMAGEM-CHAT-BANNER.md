# v274 — Futebol/pesca sem preto, sync controlos/HUD, imagem chat, banner

Correções sobre a v273:

- **Preto futebol/pesca:** blueprint não mandava `timeOfDay`; herdava a noite
  do jogo anterior. Agora nasce de dia (noite só se pedida no prompt) e a
  noite do viewport tem luz suficiente — nunca ecrã preto.
- **Sync controlos:** pesca tinha género `adventure`, preview usava
  Atacar/Interagir. Género passa a `fishing` e o preview deriva o perfil da
  cena (pesca→Lançar cana/Recolher, metro→endless). Projetos antigos
  ressincronizam uma vez (stamp v274): painel/controlos/HUD/mundo do género.
- **HUD:** contador de golos ⚽ visível (peixes 🐟 já estava).
- **Imagem no chat:** fallback licenciado dizia "Gerei a imagem" — agora diz
  que não conseguiu gerar e trouxe imagem licenciada não-gerada.
- **Banner de atualização:** só verificava ao abrir; agora re-verifica a
  cada 60s e ao voltar à app. SW cache `sm-static-v274`.

Prova final no Android do Joao: cabeçalho v274, criar futebol e pesca (dia,
botões próprios, HUD golos/peixes), pedir imagem com motores ocupados.
