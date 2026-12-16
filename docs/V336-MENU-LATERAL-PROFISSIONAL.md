# v336 — Menu lateral profissional

Pedido do Joao (2026-12-16, capturas): lista longa de «Nova conversa»
repetidas sem título útil, 30 projetos de jogos com backups repetidos
a encher o menu, secções longas, zona de perigo repetida no scroll.

Correções (sem retirar funções nem apagar dados dele):
- Conversas com título automático de apresentação a partir da
  primeira mensagem do utilizador quando o título é genérico
  («Nova conversa»); título próprio manda; conversa vazia mostra a
  data. Renomear pré-preenche o título mostrado. Nada é renomeado
  nos dados sem ele guardar.
- Conversas agrupadas: Fixadas, Hoje, Ontem, Esta semana, Este mês,
  Antigas — mais recentes primeiro.
- Projetos de jogos: principais à vista; backups (pasta Backups ou
  nome «… (backup …)») recolhidos numa secção fechada com contagem,
  abre num toque. Remix/apagar mantidos nos dois grupos.
- Secções recolhíveis com estado guardado no telemóvel: Memória e
  regras, Conversas, Projetos, Projetos de jogos, Sistema.
  Cabeçalho de secção com alvo ≥48dp, contagem e chevron.
- Pesquisa filtra tudo (título mostrado, mensagens, projetos, jogos
  e backups) e força as secções abertas enquanto pesquisa.
- Zona de perigo uma só vez, fixa no fim do menu.
- Lógica pura em `app/src/services/menuDrawer.ts` com
  `validateMenuDrawer` + check v336 nas Definições.

Testes: tsc/build/tester (ver relatório). Prova pendente: cabeçalho
v336 servido e abertura visual no telemóvel.
