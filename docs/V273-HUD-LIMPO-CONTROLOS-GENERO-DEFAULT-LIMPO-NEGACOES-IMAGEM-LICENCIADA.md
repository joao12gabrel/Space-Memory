# v273 — HUD limpo, controlos por género, default limpo, negações, imagem licenciada

Pedido do Joao (screenshots 15:40–15:49): jogo cheio de bugs/HUD sobreposto,
tudo ligado por omissão, botões sempre iguais ("Atacar" para tudo).

- **Default só personagem + mapa genérico** trocável: sem NPC/inimigo/bola/caixa,
  HUD (pontos/vida/moedas/munições) desligado, menu popup desligado,
  nomes+saúde sobre personagens desligados. Só género/blueprint ou pedido liga.
- **HUD limpo no preview:** botões secundários (trocar personagem/arma,
  espectador, recarregar, placar, cheats, chat, chuva, perspetiva, encostar)
  atrás de **⋯**; feedback só ⭐; hotbar só com armas+inventário; kill feed
  máx. 2 e sem colidir com minimapa; chuva/perspetiva/cobertura só se o jogo
  as tem.
- **Controlos com nomes por género:** futebol X Chutar · Y Passar · LT Sprint ·
  Defender; pesca X Lançar cana · Y Recolher (perfil próprio); Subway sem
  X/Y, sem ▲▼, Deslizar; corrida sem Y, Travar; tower Vender/Onda; RTS
  Ordenar. Resumo de controlos só deste género (recarregar/espectador só FPS).
- **Negações em todo o matching:** `stripNegatedTerms` com mais termos
  (hud/placar/loja/chat/alvos/futebol…) e "não quero um jogo de tiros";
  `genreBaseFor`/`controlProfileFromText`/`inferHudForIdea` usam texto sem
  negações — "pesca sem comboios" já não vira Subway.
- **Imagem fallback licenciado:** motores grátis falham/fila → imagem CC0/CC BY
  Openverse/Wikimedia etiquetada **NÃO gerada**, com autor/licença/fonte no
  aviso; nunca desenho programado.

Prova final no Android do Joao: cabeçalho v273, abrir Jogo 3D limpo, jogar
futebol/pesca/Subway e ver botões próprios, pedir imagem com motores ocupados.
