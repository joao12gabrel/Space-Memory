# v176 — /search, /myphotos e nome de camada pelo chat

Pedido (04:31): linguagem simples pelo chat — `/search` para busca web nas
bibliotecas licenciadas, `/myphotos` lista as fotos para selecionar com
`@nome`, e pelo chat dizer "quero remover fundo, quero colocar nome X de
camada".

## O que entrou
- **Aliases slash** na camada de tarefa (v175): `/myphotos` (também
  `/fotos`, `/galeria`) lista a galeria no chat; `/search gato` (também
  `/buscar`) pesquisa nas bibliotecas licenciadas e importa com atribuição;
  `/ajuda`/`/help` mostra os comandos; `/search` sem termo mostra a ajuda.
  Os atalhos antigos `-fotos`/`-buscar` continuam a funcionar.
- **Chips no compositor**: escrever `/` (ou `-`) mostra
  `/myphotos · /search · -fotos · -buscar · /ajuda` para tocar.
- **Nome de camada pelo chat**: "coloca nome carro na camada",
  "nome da camada: gato preto", "camada chamada roda" — nomeia a camada
  principal da foto `@nome` (cria a camada de imagem se ainda não houver
  camadas), visível depois em Editar → Camadas.
- **Combinado**: "Quero remover fundo de @carro e colocar nome carro na
  camada" executa remover fundo (cópia nova, original intacto) e nomeia a
  camada do resultado. Sem `@`, a tarefa de camada usa a foto mais recente.

## Testes
- Parser unitário (tsx): /myphotos, /search gato, /search, /ajuda, -fotos,
  -buscar; remover fundo + nome de camada combinados; "@gato nome da
  camada: gato preto"; "coloca nome roda na camada" (roda não dispara
  rodar); pergunta "como remover fundo?" não vira tarefa — SLASH LAYER OK.
- `tsc --noEmit` limpo; build Vite; testador automático com novo check v176.

## Limite honesto / teste no telemóvel
Sem Android nem chaves do João aqui. Abrir v176 → chat: `/myphotos`;
`/search praia`; depois "Remove o fundo de @carro e coloca nome carro na
camada" e confirmar a camada em Editar → Camadas.
