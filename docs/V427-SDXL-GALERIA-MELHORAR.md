# v427 — SDXL visível na Galeria + Melhorar com SDXL

Pedido do Joao (2026-12-17 21:20 WET): SDXL junto da nossa ferramenta
Kaggle como ajuda intermédia — a IA normal gera e o SDXL dá o
«empurrãozinho» para melhorar a imagem. FLUX professor não sai;
contador v425 intacto.

- Imagens/Criar: «A nossa» = SDXL · sem quota FLUX; Ambas = FLUX vs
  SDXL (já v426, confirmado). Seletor do chat passa a dizer 🎨 SDXL.
- Galeria: badge 🎓 SDXL · Kaggle no cartão, provider
  «SDXL · Kaggle (aluno aberto)», álbum/filtro 🎓 SDXL · Kaggle e
  pesquisa por «SDXL» (provider/tags já pesquisáveis).
- Cada cartão tem «🎓 Melhorar com SDXL»: enfileira no Render
  (`/image/requests`, RENDER_TOKEN) nova geração SDXL a partir do
  prompt/metadados da imagem, com instrução de corrigir composição,
  anatomia/mãos/objetos e luz mantendo tema/cena. A original fica
  intacta; o resultado volta pelo inbox ligado a ela
  (`source_id` → tag `melhoria-de:<id>` + descrição).
- Chat: «melhora esta imagem com SDXL» / «só com a nossa» enfileira
  SDXL (última imagem da Galeria ou foto anexada como base de prompt).
- Ouvinte Kaggle passa `sourceId/sourceTitle` ao inbox; API guarda e
  devolve esses campos.

Honesto: ainda NÃO é img2img dos mesmos píxeis — o ouvinte SDXL atual
é text-to-image; a melhoria é nova geração guiada pelo prompt da
original, por isso a cena pode variar. Img2img fica como passo
seguinte se valer a complexidade. «A nossa» só gera com a sessão
Kaggle ligada; Android do Joao é a prova final e o Pages pode atrasar
(v425/v426 vistos no telemóvel antes da propagação).
