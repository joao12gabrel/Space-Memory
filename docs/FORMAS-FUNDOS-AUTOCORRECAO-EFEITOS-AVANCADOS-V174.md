# v174 — Formas/fundos, autocorreção de linhas e efeitos avançados

Pedidos (04:17–04:24, João confirmou "Avança"): mais formas e fundos no
trace; autocorreção que verifica a linha contra a imagem e corrige sozinha
quando sai fora do contorno; mais efeitos (metade preto/branco, autoajuste
que lê a imagem e adapta luz/contraste/cor); ideias de repositórios de
fora; configurações avançadas dentro de cada efeito (ex.: baixar a luz se
ficar exagerada).

## Pesquisa (ideias, código próprio — nada copiado)
- miniPaint (https://github.com/TanvirHafiz/miniPaint): efeitos browser
  (tilt-shift, mosaico, vinheta, grão), ajuste automático de cor.
- Photorunner (https://github.com/AndrasBogdanAndrei/Photorunner):
  auto-enhance num clique, looks com slider de força.
- Upscaler (https://github.com/Maty3k/Upscaler): cor/luz com Auto,
  receitas de edição guardadas (ideia futura: guardar o meu efeito).

## O que entrou
- **Trace → Formas · Fundo**: 15 formas por arrastar (linha, retângulo,
  círculo, triângulo, seta, estrela, coração, losango, pentágono,
  hexágono, raio, lua, nuvem, balão, cruz) — tocar ativa a forma e a
  folha sobe. 12 fundos da folha (papel, branco, escuro, céu, pôr do
  sol, oceano, floresta, rosa, neon, areia, caderno quadriculado,
  quadro) em gradiente; entram no Guardar/PNG/JPG.
- **🧲 Autocorreção de linhas** (`snapStrokeToEdges`): mapa de arestas
  Sobel da foto real; ao soltar o traço (lápis/caneta/pincel/marcador),
  cada ponto desliza para a aresta forte mais perto (raio 26px,
  suavizado) — a linha agarra-se ao contorno do carro/gato/objeto.
  Interruptor 🧲 ligado por defeito, aviso quando corrige, Desfazer
  volta atrás. O botão ✨ Auto-corrigir também tenta primeiro o
  contorno da foto e só depois a forma perfeita. Sem foto/sem aresta
  perto, o traço fica exatamente como foi desenhado (honesto).
- **Efeitos novos (29 no total)**, editor + trace, código sem quota:
  ✨ Auto-ajuste inteligente (histograma por percentis com ganho
  limitado + balanço de brancos grey-world + cor), ◐ Metade P&B /
  metade cor (divisão ajustável, transição suave), 🎯 Cor seletiva,
  🏙️ Miniatura tilt-shift, 🌇 Hora dourada, ❄️ Inverno frio,
  🌃 Neon nas linhas, 🧩 Mosaico/pixel, 🎨 Aguarela suave.
- **⚙️ Configurações avançadas do efeito** (editor e trace): Luz,
  Contraste, Cor, Calor e Divisão metade P&B, com Repor — ajusta antes
  de tocar no cartão; vale para todos os efeitos Código.

## Limites honestos
- A autocorreção agarra à aresta mais forte perto; em fundos muito
  texturados pode agarrar à aresta errada — Desfazer e o interruptor 🧲
  resolvem. Não é segmentação IA pixel-perfect.
- Auto-ajuste é estatística da foto (histograma/balanço), não IA
  generativa: melhora luz/contraste/cor, não inventa detalhe.

## Testes
- Unitário sintético: auto-ajuste clareia foto escura sem rebentar;
  metade P&B esquerda cinzenta/direita a cores; 7 efeitos novos alteram
  píxeis; Luz −50 nas avançadas escurece o Flash; 15 formas geram
  pontos; 12 fundos; snap move traço de x=22 para a aresta x≈29 —
  V174 UNIT OK.
- `tsc --noEmit` limpo; build Vite OK (`index-DaAmb23x.js`);
  testador automático tudo verde (novo check v174).

## Teste no telemóvel
Abrir v174 → Trace do carro → desenhar perto do contorno e soltar
(🧲 agarra à linha) → Formas · Fundo: coração/nuvem a arrastar, fundo
Pôr do sol → Guardar. Editor → Efeitos → ✨ Auto-ajuste; ◐ Metade P&B
com Divisão nas ⚙️ avançadas; Flash com Luz baixa nas avançadas.
