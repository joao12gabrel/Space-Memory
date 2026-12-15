# v201 — Controlos/géneros, fontes de jogo na app, animação IA

Pedido do Joao (prints v199): mais controlos pré-definidos e mais géneros;
texturas/assets/fundos não devem vir de bancos de fotos (Pexels/Pixabay/
Unsplash não combinam com jogo); fontes melhores, pesquisáveis e
importáveis dentro do site como API/dados públicos gratuitos; importar
GLB e animação, ou a IA refazer a animação; tudo pelo chat/site, a pessoa
só diz como quer o jogo.

## Controlos e géneros (5 → 14 perfis)
Plataformas, Aventura/RPG, FPS/Arena, Corrida, Puzzle + Endless Runner,
Luta/Fighting, Desporto/Bola, Sobrevivência/Horror, Furtivo/Stealth,
Tower Defense, Estratégia/RTS, Ritmo/Música, Simulação/Construção.
Cada perfil: descrição, teclado, toque (A/X/Y/câmara com nomes do género)
e gamepad standard. `controlProfileFromText` reconhece PT/EN.
Skill 3D ganhou referências jogáveis para os 8 géneros novos (regras,
câmara, objetivo, props, perguntas); endless liga o mundo em loop.

## Fontes de jogo dentro da app (`gameSources.ts`)
- **Poly Haven CC0** — API pública sem chave: `/search` texturas/modelos/
  HDRI, `/files` resolve Diffuse 1k JPG, glTF 1k (+buffer) e tonemapped.
- **ambientCG CC0** — API v3 pública: materiais PBR, mapa de cor direto.
- **Gobkit CC0** — catálogo `/api/free`: personagens GLB rigados/animados
  diretos, sem conta/chave; pesquisa local no catálogo.
- **Sketchfab CC** — pesquisa pública downloadable CC0/CC-BY/CC-BY-SA
  (animados para personagem/animação); download exige token gratuito do
  utilizador colado no painel (localStorage, fora de backups); arquivo
  ZIP descompactado na app e glTF/GLB importado.
- Kenney/Quaternius/OpenGameArt/Poly Pizza/itch.io continuam no catálogo
  de datasets (packs/GLB para importar).
- Pexels/Pixabay/Unsplash: fotos, só fundo opcional; fora das fontes de
  jogo e fora de treino IA.
- Painel Assets: resultados de jogo primeiro, importar com um toque
  (textura aplica, personagem/animação vira jogador, asset entra na cena),
  licença/atribuição guardadas. Chat `/assets …` faz o mesmo e importa o
  melhor resultado direto, listando alternativas.

## GLB/glTF e animação IA
- Parser refatorado: `parseGltfData(json, buffers)` reutilizado por GLB,
  Poly Haven glTF e Sketchfab ZIP (`.glb` ou `.gltf`+`.bin`).
- “cria/refaz uma animação de correr realista com IA”: receita IA escolhe
  animação, velocidade e amplitude pelo estilo (realista/suave/lenta/
  rápida/exagerada/pesada), cruza com clips dentro do GLB, abre preview
  fullscreen e guarda feedback/dataset. Botão ✨ IA refazer animação no
  painel Game Studio AI.
- Limite honesto: skinning/esqueleto e texturas embebidas ainda não são
  reproduzidos no render canvas; geometria real amostrada + animação do
  estúdio afinada. Sketchfab sem token não descarrega (regra da fonte).

## Testes
Unitário: perfis/géneros, parsers Poly Haven/ambientCG/Gobkit/Sketchfab,
pick de ficheiros, receita de animação IA, parser de comandos e conversa
normal não roubada. `tsc --noEmit`, build Vite e testador automático.
