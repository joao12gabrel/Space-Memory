# v316 — Terror + Tower Defense (géneros novos)

Pedido do Joao (2026-12-16): o que colocar em terror e tower para ficar
interessante e viciante no bom sentido — testar um tower a seguir.

## Terror — escapar no escuro
- Casa/corredor escuro fechado: paredes, divisórias com esconderijos,
  mesa, armário, estante, **3 chaves escondidas**, **saída trancada**
  com luz fraca, pilhas e **monstro a patrulhar** longe do spawn.
- **Lanterna com bateria** que gasta (apagar poupa, mas o escuro sobe a
  tensão), **sanidade/fôlego** discreto no HUD, sustos pontuais sem
  gore, sem efeitos constantes, sem placeholders.
- Sem armas por defeito (defesa limitada só se pedida). Recolher as 3
  chaves e escapar vence; ser apanhado perde («👁️ Apanhado!»).
- Controlos próprios: mover · recolher/abrir (X) · lanterna (Y) ·
  correr/fôlego · agachar furtivo. Cérebro do monstro: patrulha e
  persegue quando vê/ouve, perde o jogador escondido.

## Tower Defense — defender a base
- **Caminho em S** dos monstros, portão de entrada, **base com 10
  vidas**, espaços para torres e monstros da onda 1 com placa de vida.
- **Torres com custo**: rápida (50, dispara depressa), forte (100, dano
  alto), gelo (75, abranda). Colocar/melhorar/vender com moedas;
  abates dão moedas; vender devolve parte.
- **5 ondas crescentes** (mais monstros e mais resistentes); HUD
  moedas/vidas da base/onda. Câmara de topo inclinada.
- Sobreviver às ondas vence («🏰 Base defendida!»); base a zero perde.

## Integração (como os outros géneros)
Base de género (mapa/câmara/controlos/sistemas/regras), blueprint com
sistemas/variáveis/entidades próprias, cena real verificada na
mensagem, HUD essencial, acessórios do género, placas de vida,
morte/vitória próprias, híbrido deteta género sem o seu mapa,
pesquisa/referências com consultas objetivas, defaults ditos com
«sem perguntas», puro nasce limpo à primeira (sem herdar híbrido),
lógica pura testável em `horrorTower.ts`.

## Prova
`validateHorrorTower` + asserções de blueprint (terror puro com
3 chaves/saída/monstro longe do spawn/sem munições; tower com
base/3 torres/caminho/moedas/vidas/onda) + check nas Definições e no
tester; tsc limpo; build Vite OK; tester verde.

## Falta provar no telemóvel do Joao
Cabeçalho v316; criar terror e tower pelo chat, abrir o jogo e ver
casa escura/lanterna/monstro e caminho/base/torres; feedback dentro
da app. Sons espaciais do terror e disparo das torres em tempo real
só o telemóvel prova.
