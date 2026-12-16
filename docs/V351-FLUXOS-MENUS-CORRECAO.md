# v351 — Fluxos: menus sem vazamentos + correção no jogo aberto

Falhas do teste de fluxos v324–v349: correção recusada ou a trocar de
projeto, menu futebol/luta com ❤️🏆 vazados e subtítulo «Arena FPS»,
bola flutuante/linhas partidas, luta menu sem ringue e botões
duplicados, endless comboios/barreiras pouco claros e moedas-esfera.
Dessincronia (v321) e pré-visualização (v343) confirmadas sem regressão.

Correções:
- `flowFixes.ts`: `menuStatsFor` só essencial do género (futebol
  golos/tempo, luta ronda/vitórias, endless moedas/pontos, pesca
  peixes, plataformas estrelas); `cleanMenuSubtitle` nunca herda outro
  género («Arena FPS» fora de futebol/luta).
- Menu do jogo: estatísticas por género, subtítulo limpo, ringue/campo
  visível no menu, separadores só quando há Loja/Config. — um só botão
  Jogar principal (tab Start duplicava).
- Correção: queixas («está mal», «não gostei», «o menu está…») são
  correção do jogo aberto, nunca criação de outro projeto; refinamentos
  novos no chat — menu sem corações/taça, bola no chão sem saltitar,
  linhas do campo refeitas inteiras com círculo fechado, ringue
  colocado se falta, comboios/barreiras/moedas reconhecíveis; «não
  tires» nunca remove (sem inverter pedidos).
- Cena: bola de futebol sem animação bounce (não flutua), círculo
  central com segmentos sobrepostos (linhas inteiras), moeda kind
  cylinder renderizada como disco dourado com aro (nunca esfera),
  comboio com teto/faixa lateral, barreira com pés/postes.

Testes: tsc/build/tester (ver relatório). Prova pendente: telemóvel.
