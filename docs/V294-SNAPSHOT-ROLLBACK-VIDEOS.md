# v294 — Snapshot + rollback por edição (ideias dos vídeos do Joao, 2026-12-16)

O Joao mandou três vídeos e pediu para vermos o que ajuda o projeto.
Análise (adaptar padrões, nunca copiar código/assets/texto):

## Vídeo 1 — «10 repos GitHub jogos AAA» (@cyborg_z9)
Jolt Physics, Terrain3D (Godot), Effekseer (partículas), Voxel Tools
Godot (terreno destrutível), Recast Navigation, texturas PBR, animação,
modelos leves, terreno procedural, motor próprio.
- **Já temos equivalentes web**: Rapier (física WASM), terreno procedural
  próprio, Recast Navigation real (v238), GLB com texturas/animação.
- **Não serve**: Godot/nativo não corre no browser do telemóvel; motor
  próprio do zero seria deitar fora o que funciona.
- **Jolt/Effekseer verificados** (fontes oficiais, 2026-12-16): ambos
  têm runtime web WASM e licença MIT — Jolt via pacote npm
  `jolt-physics` (WASM, interface igual ao C++), Effekseer via runtime
  WebGL oficial (MIT, efeitos de exemplo CC0; script clássico em modo
  sloppy + ficheiro .wasm). **Decisão: não trocar nem acrescentar agora.**
  Jolt duplicaria o Rapier que já está integrado e testado; Effekseer
  acrescenta peso e um motor de partículas quando o Joao pediu
  explicitamente *menos* efeitos constantes. Ficam registados como
  opções futuras se um dia faltar física/partículas específicas.

## Vídeo 2 — demo «GPT 6.3 Astra, 12h, Unreal x fal x Blender»
Cidade futurista com comboios elevados, lojas, NPCs, entrar no carro,
vários POV. Alegação não verificada; Unreal/fal não são rota grátis no
telemóvel. **Útil só como checklist de cidade viva.**
- Implementado (barato e seguro): a base de género aventura/mundo
  aberto passa a listar «cidade viva» (comboio elevado decorativo,
  lojas nomeadas, NPCs a andar na rua, entrar/sair do carro, vários
  POV) como sistemas **opcionais desligados por defeito** — só entram
  se a pessoa pedir, como manda a regra do Joao.
- **Backlog fundamentado**: objetos de cena reais para comboio/lojas/
  carro entram quando houver um género cidade dedicado com cena
  própria testada; enfiar isso agora na cena de aventura genérica
  arriscava regressões e contaminação de género (o problema da v293).

## Vídeo 3 — Baku (@matthewberman_ai)
Blender real headless controlado por agente com comandos, snapshots
contínuos da cena com rollback exato ao momento antes do erro, e uma
linguagem JS confinada que só toca na cena (Psychoscript). O Baku é
desktop e não corre no browser — mas o padrão é exatamente o híbrido
do Joao. **Implementado:**

### A. Snapshot + rollback por edição (`sceneSnapshots.ts`)
- Antes de cada edição do híbrido visual+código (um clique no painel,
  «Aplicar todas», «Corrigir jogo», seletor de mapa) e de cada edição/
  criação/substituição pelo chat (criar jogo, multi-parte, mapa,
  Build Game Chat, sandbox, repor mapa limpo), guarda-se um snapshot
  do estado completo restaurável.
- Leve para o telemóvel: sem data-URLs de imagem (ficam na galeria),
  máximo 8 snapshots, teto ~1,2 MB, antigos saem primeiro, duplicados
  iguais não enchem a pilha, quota tratada sem rebentar.
- Painel **Jogo jogável → Híbrido visual+código** mostra a linha
  «↩ Antes desta edição: <rótulo> · <hora>» com botão **↩ Voltar
  atrás** de um toque (restaura exatamente esse estado) e **↪
  Refazer** depois de desfazer.
- No chat, as mensagens de criação dizem que o estado anterior ficou
  guardado; escrever **«voltar atrás»** / **«refazer»** faz o mesmo
  sem sair da conversa. Reutiliza o backup da Biblioteca existente
  (v237) em vez de duplicar — o snapshot é o desfazer rápido, a
  Biblioteca continua o arquivo de projetos.

### B. Linguagem confinada à cena (verificado + buraco fechado)
- As edições do híbrido são transformações puras de dados sobre o
  projeto (objetos/lógica/mundo) com saneamento a seguir — por
  construção só tocam na cena, nunca em rede/storage/chaves.
- Código de jogo vindo do chat passa por `scanGameCode` (allowlist da
  API do jogo; rede/storage/DOM/eval/ofuscação bloqueados antes de
  executar) e corre num Worker terminável isolado, só devolvendo
  config validada com limites.
- **Buraco óbvio encontrado e fechado**: o scan bloqueava nomes que a
  sandbox não sombreava todos (timers, BroadcastChannel, sessionStorage,
  parent/top…) e faltavam APIs do browser na lista. Agora o scan
  bloqueia também caches/crypto/Notification/Blob/URL/OffscreenCanvas/
  áudio/clipboard/geolocalização/serviceWorker e escapes de protótipo,
  e o Worker sombreia **todos** esses nomes como parâmetros undefined
  com `'use strict'` — o `this` já não escapa para o global.

## Verificação
Validadores snapshots/guarda/híbrido/blueprint/géneros verdes (o
validador do híbrido foi corrigido: a ressincronização v293 limpava a
contaminação do fixture antes do diagnóstico — agora simula toggles
manuais pós-sync, que é o que o híbrido tem de apanhar). Varredura de
cenas sem regressão: FPS arena 23 objetos, triplo 76, Subway 119,
futebol 43, Minecraft 35, pesca 36, kart 32, plataformas 14 — todos
com diagnóstico híbrido vazio. TypeScript limpo, build Vite, tester
completo com check v294. Prova final no telemóvel do Joao: cabeçalho
v294, editar pelo híbrido/chat e tocar «Voltar atrás»/escrever
«voltar atrás», refazer, toque/FPS/som e SerpApi com a chave dele.
