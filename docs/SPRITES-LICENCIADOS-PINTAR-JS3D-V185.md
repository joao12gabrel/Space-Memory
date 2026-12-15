# Sprites licenciados, pintar, importar e JS 3D — v185

Pedido do João (04:53–04:56): sprites/sprints de fontes licenciadas visíveis,
pintar sprites com pincel, importar de fora, código JavaScript 3D pelo chat,
projetos e pastas por linguagem natural — um estúdio 3D profissional e fácil
no telemóvel, ligado ao chat e à galeria como o chat↔galeria.

## O que entrou

- **Painel 🎨 Sprites · projetos · JS 3D** dentro do Estúdio 3D
  (`SpriteStudioPanel.tsx` + `spriteStudio.ts`,
  marcador `sprites-licenciados-pintar-js3d-v185`).
- **Pesquisa licenciada**: Openverse/Wikimedia sem chave; Pexels/Pixabay/
  Unsplash só com a chave grátis do João nas Definições. A query é orientada a
  sprites (“sprite game character pixel art transparent png”) e os resultados
  são ordenados por sinais de sprite/transparência/PNG. Tocar importa para a
  galeria, pasta escolhida e cena 3D, com licença/criador/atribuição guardados.
  Sem raspar Google Imagens/Bing.
- **Pintar sprite**: grelha pixel-art 16×16, cores rápidas + personalizada,
  pintar/encher/apagar, espelhar e limpar. Guardar cria SVG/PNG na galeria e
  mete o sprite na cena 3D.
- **Importar de fora**: PNG/JPG/WebP/GIF/SVG até 12 MB; raster reduzido a
  1024px mantendo transparência; entra na galeria, pasta e cena.
- **Projetos/pastas**: biblioteca local de projetos e sprites por pasta
  (`sm_sprite_projects_v185`, `sm_sprite_assets_v185`); pelo chat também cria
  a pasta real da app. Data URLs gigantes não são duplicadas na biblioteca —
  a imagem vive na galeria.
- **Código JavaScript 3D**: gerado da cena atual (canvas 3D próprio, sem
  CDN/bibliotecas), editável no painel, prévia em iframe `sandbox`, download
  `.js` e `.html`, e guardável no projeto de sprites.
- **Chat**: `/sprites`, `/sprites gato`, “procura sprites de robô licenciados
  na pasta Personagens”, “cria um novo projeto de sprites chamado Aventura na
  pasta Personagens”, “cria uma pasta Inimigos para sprites”, “pinta um
  sprite”, “importa um sprite”, “adiciona @gato como sprite” e “gera código
  JavaScript 3D da cena”. Conversa normal não é roubada.

## Limites honestos

- As fontes licenciadas são bibliotecas gerais de imagem: nem todo o resultado
  é um sprite com fundo transparente — por isso o ranking e a prévia com
  licença; para fundo limpo, Remover fundo IA leve no editor.
- O JS 3D é um motor canvas leve gerado da cena, não Three.js/Blender; corre
  no telemóvel sem descarregar bibliotecas.
- Sem Android nem chaves do João no ambiente de teste: prova final no
  telemóvel (pesquisar, pintar, importar, gerar código e pré-visualizar).

## Testes

- Unitário (tsx): parser do chat (pesquisa/projeto/pasta/código/pintar/
  importar/@sprite, conversa normal não roubada), query/ranking de sprites,
  pintar/espelhar/encher, SVG pixel-art, validação de importação, código JS
  3D + HTML, projeto/biblioteca sem data URLs gigantes — **SPRITES JS3D OK**.
- `tsc --noEmit` limpo; build Vite OK (`index-DJ7LGEmY.js`).
- Testador automático tudo verde, incluindo o check v185.
