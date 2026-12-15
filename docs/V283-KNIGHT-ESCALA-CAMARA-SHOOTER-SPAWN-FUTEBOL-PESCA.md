# v283 — Knight escala/câmara + spawn shooter + futebol + pesca

Correções a partir do loop v281/v282:

- **Knight escala/câmara:** GLB ator (jogador/NPC/inimigo) normalizado para
  altura humana 1,72–1,95 m mesmo com bounds guardados errados; escala
  sx/sy/sz saneada para proporções humanas. Câmara mais longe:
  enquadramento base maior (futebol ≈4,14 m, pesca ≈4,42 m em vez de
  ≈3,1–3,3 m), zoom alto continua a permitir close-up.
- **Shooter spawn:** inimigos do blueprint nascem a >10 m (fora do
  alcance de tiro inicial de 7,5 m); cenas guardadas empurram inimigos
  de combate para ≥8,5 m do jogador; graça de spawn 3,5 s, primeiro
  tiro atrasado 2,5 s e cooldown de tiro inimigo 2,2 s.
- **Futebol fim:** projetos antigos ressincronizam (stamp v283) com
  temporizador 180 s e contador `golos`; só o apito final termina
  (sem morte/pontos herdados, v282). Chutar (X) e passar (Y) são ações
  do género sobre a bola Rapier, sem dano a adversários; golo real na
  baliza de ataque soma `golos`, celebra e repõe a bola ao centro.
- **Pesca contador:** X lança a cana, a bóia morde com janela de
  reação de 2,6 s, Y recolhe e só aí `peixes` +1 e pontos +10.
  Recolher cedo assusta o peixe; peixes/bola já não são itens
  genéricos apanháveis por toque (pontos sem peixe acabou).
- Prova final no Android do Joao: cabeçalho v283, Knight inteiro no
  ecrã com analógico, shooter sem morte no spawn, futebol até ao
  apito com golo a contar, pesca X→mordida→Y com contador a subir.
