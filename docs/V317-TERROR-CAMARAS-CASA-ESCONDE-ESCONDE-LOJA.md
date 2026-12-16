# v317 — Terror câmaras/casa, esconde-esconde e loja de skins

Pedido do Joao (2026-12-16): vigiar câmaras e apontar a luz ao monstro,
casa abandonada com monstro escondido/disfarçado na parede e objetivo
sair/fugir, jogo esconde-esconde transformando-se num objeto da cena, e
menu/loja para trocar personagem/skin e comprar skate com moedas.

## O que entrou
- **Terror — Posto de Câmaras** (variante `horror-cameras`): monitores
  das 5 salas (cozinha, corredor, biblioteca, quarto, entrada), câmaras
  nomeadas, monstro a andar entre salas em direção ao posto. Flash de
  luz com bateria: acertar na sala certa faz recuar, 3 acertos e foge
  de vez; flash na sala errada gasta bateria; chegar ao posto sem o
  travares = apanhado de surpresa. Sem gore, sem armas.
- **Terror — Casa Abandonada** (variante `horror-house`): monstro
  escondido/disfarçado na parede (olhos visíveis), salta se passares
  perto sem luz apontada; luz apontada atordoa e dá tempo para fugir
  pela porta de saída. Objetivo sair/fugir sem ser apanhado.
- **Esconde-Esconde (prop)** (género `hide`): quarto com cadeira, vaso,
  caixa, candeeiro, planta e barril para te transformares (forma/cor),
  caçador NPC com visão limitada, HUD tempo + estado
  escondido/detetado, trocar de objeto com recarga. Sobreviver 90s
  vence; ser apanhado perde.
- **Loja no menu de skins** (Studio → Mais ferramentas → Skins):
  skins, skate/hoverboard (Subway) e armas cosméticas compradas com
  **moedas ganhas a jogar** (moedas apanhadas no preview entram na
  carteira guardada no telemóvel). Sem dinheiro real, sem contas, sem
  vantagem paga — cosmético apenas. Escolha guardada por género e a
  skin equipada aplica ao criar jogo novo.

## Integração
Bases de género, blueprint (variantes/sistemas/variáveis/entidades/
título/objetivo), objetos de cena nomeados, controlos próprios
(esconde-esconde: Y transformar), HUD essencial (tempo/estado),
híbrido cena×blueprint com necessidades por variante/género e
reconstrução pelo prompt certo, texto só do verificado na cena,
género puro limpo à primeira, defaults ditos com «sem perguntas».

## Testes
Validadores novos `validateHorrorVariantsShop` + bases/blueprint/
híbrido/controlos; tsc, build e tester nas Definições (check v317).
Falta prova no telemóvel do Joao: cabeçalho v317, alternar câmaras e
flash, monstro na parede, transformar em objeto, comprar/equipar na
loja com moedas ganhas, feedback dentro da app.
