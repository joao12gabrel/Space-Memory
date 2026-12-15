# v270 — Apagar projeto/jogo no X, feedback «mais ou menos», fontes/pesca/painel

Problemas (screenshots/feedback do Joao): X do projeto não parecia funcionar
(confirmação nascia no topo do menu, fora do ecrã; imagens mudavam de pasta
em vez de apagar), sem criar projeto no menu, jogo anterior difícil de fechar,
feedback só Fixe/Não fixe, fontes do plano fracas (termos PT contra fontes EN),
pesca sem confirmação parte a parte, painel Mundo dessincronizado do blueprint.

Correção:
- Menu: secção Projetos sempre visível com **Novo projeto**; X de conversa/
  projeto/jogo abre confirmação profissional ao centro (44px+, visível).
  Apagar projeto apaga conversas **e imagens desse projeto** + memória do
  projeto. Apagar jogo sai de Projetos de jogos/Estúdio/menu/chat.
- Estúdio: confirmação inline logo abaixo do jogo; **✕ Fechar jogo atual**
  com backup se houver alterações por guardar, cena limpa a seguir.
- Feedback **Fixe / Mais ou menos / Não fixe** no chat e no preview do jogo:
  meio = neutro (parte certa, parte a melhorar), score intermédio, nunca
  treina como exemplo positivo nem entra como par bom na destilação.
- Fontes do plano: termos PT+EN por género, só fontes relevantes ficam
  (irrelevantes fora), confiança pela relevância real.
- Pesca: plano confirma cana e bóia, lançar/recolher, peixe morde com reação,
  contador de peixes, oxigénio só a mergulhar; sem comboios/munições/GPS.
- Painel: blueprint sincroniza também Mundo (ambiente/loop/faixas/nome) e
  etiqueta de pesca; ajustes manuais depois persistem.

Testes: tsc, build Vite, validateGameGenreBases (pesca+fontes),
validateGenrePanelSync (fps + pesca stale cidade/endless), check v270 nas
Definições. Prova final no Android do Joao: cabeçalho v270, X projeto/jogo,
Novo projeto, Mais ou menos, plano de pesca com fontes.
