# v260 — Imagem no chat: intenção, pasta, storage e relevância das fontes

## Causas encontradas
- Gerar imagem só aceitava frases começadas por poucos verbos; “Podes criar uma imagem…?” e “faz-me uma foto…” caíam fora da rota.
- “nesta foto” não era reconhecido como alvo de edição.
- Nome da pasta podia incluir a ação seguinte (“Editadas e aplica neon”) e substring ambígua podia escolher a pasta errada (“Arte” → “Arte Final”).
- Editar e guardar na pasta movia também o original; efeito novo/favorito ignoravam a pasta pedida.
- A cópia rápida compacta do localStorage podia, ao hidratar, substituir a cópia completa do IndexedDB e perder camadas/original/píxeis.
- Gravações IndexedDB rápidas não estavam serializadas.
- Fontes web e imagens licenciadas eram ordenadas com bónus de imagem/origem ou intercaladas por fonte, não por relevância real ao pedido.

## Correções
- `parseImageGenerationIntent`: linguagem natural PT, pasta extraída e removida do prompt; não rouba jogo, edição de foto existente, pesquisa nem pergunta.
- Alvo “nesta/nessa foto”, texto na foto em linguagem natural sem capturar o resto da frase.
- Pasta: nome limpo das ações seguintes; correspondência exata primeiro e substring só inequívoca.
- Edição/efeito novo/favorito/ambiente/pesquisa: resultado nasce na pasta pedida; original não é deslocado.
- Storage: merge campo a campo preserva camadas/original/ajustes/píxeis completos; fila serializada de gravações IndexedDB com geração mais recente a mandar na cópia rápida.
- Fontes: título/tags/frase/cobertura de termos mandam; imagem/origem só desempate; bónus de jogo só em pedido de jogo; duplicados por URL canónico; irrelevantes caem quando há relevantes.
- Imagens licenciadas: ranking por título/tags/cobertura (PT+EN), licença/resolução como desempate, dedupe por imagem/página/título+autor.

## Testes
- Validators: intenção/pasta, merge storage, ranking de imagens licenciadas e fluxo/fontes.
- TypeScript e build Vite.
- Prova final no Android do Joao: cabeçalho v260; “Podes criar uma imagem de um robô azul e guarda na pasta Robôs?”; “mete o texto Olá nesta foto e guarda na pasta Editadas”; reabrir e confirmar pasta/camadas/original.
