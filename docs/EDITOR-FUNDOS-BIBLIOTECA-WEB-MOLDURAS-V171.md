# Editor — Fundos, biblioteca web licenciada e molduras de cor (v171)

Pedido do João (2026-12-15 04:06): importar/exportar fundos, fundos de cor da própria app, buscar fundos em bibliotecas de imagem web e mudar a moldura atrás para dar mais vida à ferramenta.

## O que entrou (Editor → Fundos)
- **Fundos da app**: 12 cores/gradientes (branco, preto estúdio, esmeralda, céu, pôr do sol, oceano, rosa, roxo neon, areia, cinzento, vermelho, floresta) + gradiente com 2 cores próprias.
- **Moldura atrás**: por defeito a foto encolhe 12% uma só vez para o fundo aparecer à volta; trocar de fundo não encolhe outra vez. Desligar a opção põe o fundo só atrás (visível após remover/ocultar fundo da foto).
- **Molduras de cor por cima**: clássica, preta, ouro, neon, azul, dupla + cor própria e espessura 1–10%; remover moldura/fundo.
- **Web licenciada**: pesquisa de fundos com a rota já existente `searchLicensedImages` — Openverse/Wikimedia sem chave, Pexels/Pixabay/Unsplash só com a chave grátis do João em Definições; chips praia/cidade/floresta/céu/montanha/textura; atribuição guardada na biblioteca e mostrada ao aplicar; sem Google/Bing. Importação reduz a ≤1280px; falha de rede/CORS é honesta e não altera nada.
- **Biblioteca pessoal**: importar do dispositivo, guardar fundo atual, aplicar/apagar fundos guardados (máx. 12 neste telemóvel), exportar fundo atual como imagem, exportar biblioteca `space-memory-fundos.json` e importar esse ficheiro (validação: só data URLs de imagem, tamanho limitado).
- Fundo/moldura são camadas nomeadas e bloqueadas (`Fundo biblioteca: …`, `Moldura: …`), entram em Guardar/PNG/JPG e Desfazer volta atrás.

## Testes
- Unitário: presets, cover sem esticar, encolher só na 1ª vez, biblioteca export/import com atribuição, rejeição de URL remota — BACKGROUNDS OK.
- `tsc --noEmit` limpo; build Vite; testador automático com novo check v171.

## Limites honestos
- Sem Android/chaves do João aqui: prova final no telemóvel (Editor → Fundos → gradiente → moldura ouro → Pesquisar fundos “praia” → tocar num resultado → Guardar/PNG).
- Fundos web dependem de rede e das fontes licenciadas; alguns ficheiros podem falhar por CORS — escolhe outro.
- Biblioteca fica no armazenamento do telemóvel (não sincroniza sozinha); exportar JSON é a forma de levar para outro aparelho.
