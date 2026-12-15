# Pesquisa web em português + painel sem sobreposição — v135

Problema (captura 00:11): pesquisar "Carro" dizia 34 resultados mas não se
viam — painel curto com texto longo, erros de chaves stock a ocupar o ecrã,
galeria com gatos atrás e compositor por cima.

Correções:
- Tradução PT→EN automática dos termos comuns (`translatePortugueseImageQuery`):
  carro→automobile, cão→dog, avião→airplane, casa→house, praia→beach,
  flor→flower, carro vermelho→red automobile, etc. Aviso mostra a tradução.
- Painel de pesquisa ocupa o espaço todo com scroll próprio; enquanto está
  aberto, pastas, galeria (gatos antigos) e compositor ficam escondidos.
- Resultados antigos limpos ao escrever/pesquisar; ao chegarem, o painel
  rola até eles.
- Bancos stock sem chave não são tentados (sem erros longos); aviso curto.
- Introdução curta; placeholder em português.

Testes ao vivo (Openverse/Wikimedia, sem chaves): ver relatório da entrega.
Sem raspar Google Imagens/Bing; atribuição/licença guardadas como antes.
