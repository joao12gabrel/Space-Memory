# v131 — Pesquisa de imagens na internet visível na galeria

Problema (capturas 23:41): o botão 🌐 estava escondido dentro do "···" e o
chip visível "🔍 Pesquisar" era só procura local na galeria — o João não
encontrava a pesquisa na internet.

Correção:
- Botão primário sempre visível no topo do Estúdio, largura total:
  "🌐 Pesquisar imagens na internet — ex.: gato · selecionar e importar".
- Mesmo botão no estado vazio da galeria.
- Duplicado removido do menu "···"; chip local renomeado
  "🔍 Procurar na galeria" para não confundir.
- Campo de pesquisa com foco automático e placeholder "gato".

Fluxo testado ao vivo (sem chaves): pesquisar "gato" →
36 resultados licenciados Openverse/Wikimedia, selecionar 2 →
importar para a pasta ativa com atribuição (visão aprende/dataset).
Pexels/Pixabay/Unsplash continuam opcionais com chave grátis.
