# v315 — HUD shooter limpo + armas/munições por arma

Pedido do Joao (captura 2026-12-16 16:41, arena FPS no telemóvel):
«// v295 contador de onda» vazado, «Pistola 12/48» e vida sobrepostos,
barra de armas 1–7 genérica sempre igual, minimapa grande, ajuda de
teclado WASD no telemóvel, viewmodel estranho no canto. (O comentário
vazado já tinha saído na v311; esta versão redesenha o resto.)

## O que entrou
- **HUD por zonas, sem sobreposição** (`hudZonesFor` + preview): cabeçalho
  só voltar/título/pausa/⋯/tela cheia (controlos e som dentro do ⋯);
  vida/fôlego topo-esquerda; onda, placar+golos, tempo, peixes,
  pontos/moedas e power-up num único chip topo-centro conforme o género;
  arma+munições grandes baixo-centro; mira ao centro. Futebol
  placar+tempo, Subway pontos+moedas+power, luta barras+rondas, pesca
  peixes — cada género com a sua forma, não o mesmo molde.
- **Loadout real do shooter** (`loadoutForGenre`/`nextLoadoutIndex`):
  pistola 12/48, rifle 30/90 (cadência rápida), shotgun 6/24 (dano alto)
  — cada arma com carregador, reserva, cadência, dano, recuo e tempo de
  recarregar próprios; munições guardadas por arma ao trocar. Troca por
  tocar ou deslizar no painel da arma (tecla/gamepad continuam). Nada de
  barra 1–7 genérica: **hotbar/inventário só sandbox/Minecraft**.
  Chat percebe «rifle»/«shotgun»/«caçadeira».
- **Minimapa** pequeno (84px) e só corrida/cidade/GPS — fora do FPS.
- **Sem ajuda de teclado no telemóvel** (deteção de toque reforçada para
  ecrãs pequenos com toque) e sem pad no computador.
- **Viewmodel** braço/arma mais pequeno e enquadrado no canto, sem a
  etiqueta duplicada nome+munições por baixo.
- Sem texto interno/comentários/versões no HUD.

## Prova
`validateShooterHud` (loadout pistola→rifle→shotgun, carregadores
distintos, cadência/dano diferentes, zonas sem sobreposição, futebol sem
arma) + check nas Definições e no tester; tsc limpo; build Vite OK;
tester verde.

## Falta provar no telemóvel do Joao
Cabeçalho v315; arena FPS sem sobreposições a 360–430px
vertical/horizontal; trocar pistola/rifle/shotgun e ver munições de cada
uma; recarregar; hotbar ausente no FPS e presente no Minecraft.
