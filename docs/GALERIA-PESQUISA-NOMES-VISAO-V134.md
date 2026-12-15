# v134 — Galeria: pesquisa dentro/fora, nomes e visão completa

Problema (captura 00:05): botão "Pesquisar imagens na internet" cortado/comprido no topo; não era claro o que é pesquisa dentro vs fora; imagens/projetos sem nome pesquisável; prompt da visão devia trazer título, fonte e significado para validar.

- Topo: dois botões curtos lado a lado — 🌐 Internet (fora da app · ex.: gato) e 🔍 Minha galeria (dentro · nome/projeto/tag). Sem whitespace-nowrap a cortar.
- Pesquisa dentro: procura em TODOS os projetos/espaços por nome dado pelo João, título da visão/fonte, nome do projeto, tags, objetos, cores, autor/licença/fonte; sem acentos; Limpar; cartão mostra a pasta.
- Renomear imagem: ✏️ Dar nome / renomear em cada cartão (guardado, pesquisável, vira lição). Importações web/dataset já nascem com o título da fonte como nome.
- Visão (Aprender): pede e guarda title (título pt-PT), meaning (o que significa), descrição muito detalhada (cores/olhos/pose/fundo/luz) e prompt completo autónomo; recebe título/fonte/atribuição originais como contexto; já não apaga o título/prompt original.
- Validação: cartão mostra título, significado, descrição completa, composição, prompt, título original e fonte/licença com link; pontos ✓/✗ incluem título, significado e descrição.
- Exports Kaggle/DSPy/Unsloth/Axolotl levam name, vision_title e meaning.
