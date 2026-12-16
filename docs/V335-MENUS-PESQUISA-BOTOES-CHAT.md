# v335 — Menus, pesquisa e botões do chat profissionais

Pedido do Joao (2026-12-16): menu de três pontinhos e listas mal
feitos, pesquisa a aparecer em cima mal feita, botões a verificar.

Auditoria: cabeçalho do chat sem menu ⋯, alvos de 36–44dp no
cabeçalho/compositor/menu lateral, pesquisa sem contagem nem limpar.

Correções:
- Menu ⋯ no cabeçalho do chat, lista agrupada Conversa/Projeto/
  Ferramentas com ícone+rótulo, alvos ≥48dp, fecha ao tocar fora,
  largura contida no ecrã (vertical/horizontal).
- Pesquisa na conversa: campo 48dp com ícone, contagem de
  resultados, botão limpar 48dp e estado vazio honesto.
- Botões do chat a 48dp: anexar, internet, ideias, raciocínio,
  microfone, enviar (parar/feedback já estavam); menu lateral com
  todos os alvos ≥48dp. Sem retirar funções.
- `validateChatMenus` + check v335 nas Definições.

Testes: tsc/build/tester (ver relatório). Prova pendente: cabeçalho
v335 servido e abertura visual no telemóvel.
