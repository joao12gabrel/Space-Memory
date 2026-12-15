# v208 — Three.js HD, chat limpo, projeto automático, galeria sem overflow

Data: 2026-12-15

## Biblioteca escolhida (pesquisa)
- **Three.js 0.187 (MIT, grátis)** vs Babylon.js: Three é mais leve para
  telemóvel, carrega só no Estúdio 3D (chunk preguiçoso ~750 KB gzip ~200 KB
  com loaders), GLTFLoader com texturas PBR, skinning, AnimationMixer,
  Draco/KTX2/Meshopt. Babylon Lite é WebGPU-only (sem fallback WebGL) —
  mau para Android variado. Babylon completo é mais pesado.
- Causa do GLB feio: o parser próprio guardava só posições/índices/cor e
  deitava fora o original (UVs, texturas, esqueleto, clips). Corrigido:
  o original fica em IndexedDB (máx. 30 MB/modelo, 12 modelos) e o
  Three.js renderiza-o como ele é. Malha leve fica de reserva/preview.
- Poly Haven: glTF reescrito com URLs absolutas do `include` (bin +
  texturas, prefere 2k). Gobkit/Sketchfab/local/chat/Imagens→Jogo:
  original guardado em todos os caminhos de importação.
- Modelos antigos sem original guardado: reimportar uma vez para ganhar
  texturas/skinning (dito na app, sem fingir).
- Se o Three.js não arrancar: cai para o WebGL leve com aviso honesto.

## Terreno HD com vida
Terreno Three.js com textura de detalhe procedural repetida + bump,
cores por altura/inclinação/bioma, água física animada com brilho,
céu/sol com halo, nuvens a derivar, pássaros a bater as asas,
árvores/cactos/prédios/rochas instanciados, sombras PCF suaves,
ACES + sRGB + ambiente PBR (RoomEnvironment). Qualidades
Leve/Realista/Ultra telemóvel mantidas.

## Chat limpo + projeto automático
- Cabeçalho: fora chips de projetos, "Novo projeto" e lápis duplicados.
  Fica projeto ativo (ícone/cor/nome, toque renomeia), + nova conversa,
  pesquisa. Menu: uma só "Nova conversa"; projetos com ícone/cor.
- Detector de tema (jogo/fotografia/imagens/código/vídeo/áudio/pesquisa):
  sinal forte ou tema repetido → cartão "Estamos a falar do projeto X.
  Queres que eu o adicione…?" Sim cria com conversa, memória, skill,
  ícone/cor e entra no menu; Não guarda recusa e não volta a chatear
  nessa conversa. Conversa normal nunca é roubada. Skill entra no
  prompt ao voltar ao projeto.

## Galeria
Cabeçalho com wrap, overflow-x contido, subtítulo escondido em ecrãs
estreitos — nada fora do lado esquerdo.

## Testes
- tsc limpo; build Vite OK (Three em chunks preguiçosos).
- Tester automático: 160/160.
- Unitário: detector (normal não rouba, jogo/foto deteta, duplicado não
  propõe) + rewriteGltfUris (bin/textura HD absolutos).
- GLB real RobotExpressive (three.js r187): 14 clips (Idle/Walking/
  Running/Punch…), 2 skins — nomes casam com o seletor de clips.
- Prova final no Android do João: confirmar v208, reimportar
  Minion/Garden Gnome, texturas/animação, terreno, chat e galeria.
