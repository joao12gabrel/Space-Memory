# v470 — Probabilidades e matemática (probabilidades-v470)

Pedido do Joao (2026-12-22): a nossa IA boa em matemática, raciocínio e
probabilidades — odds, probabilidade de ganhar/perder, análise ao vivo
(futebol, ténis, etc.) com probabilidades reais, nada inventado; serve
também estudos/escola e outros dados.

## O que ficou real
- Ferramenta `dados.probabilidades` no registo MCP v443, permissão
  **livre**, cálculo **local exato sem modelo** (`probabilityV470.ts`):
  odds decimais ↔ probabilidade implícita, margem da casa (overround),
  probabilidade justa sem margem, valor esperado EV, Kelly fracionado
  com aviso de risco, combinadas, binomial/Poisson simples,
  percentagens, média/mediana/desvio-padrão. Contas passo a passo em
  pt-PT; sem dados pede os números, nunca inventa.
- Análise ao vivo dentro do possível: pedidos «ao vivo» usam a
  pesquisa web existente e só afirmam o que as fontes dizem, com link
  e data/hora; sem dados ao vivo fiáveis, diz honestamente («não
  invento placares nem minutos») e oferece análise com os dados que a
  pessoa der (placar, minuto, odds). Probabilidades calculadas das
  odds dadas, nada alucinado.
- Estudo/análise sim; garantia de ganho nunca — pedido de «aposta
  certa/garantia» recebe recusa honesta breve, sem moralizar, com
  alternativa de calcular a matemática. Aviso de jogo responsável
  curto («joga só o que podes perder») só onde há EV/Kelly.
- Saudação/conversa normal não dispara a ferramenta.
- Casos de avaliação novos: odd 2.00=50%, margem 1.90/1.90≈5,3% com
  justa 50%, EV +0,14€, garantia recusada honestamente.

## Pendente honesto
- Dados ao vivo dedicados (API desportiva com minuto/placar em tempo
  real) não estão ligados: a pesquisa web atrasa e pode não ter o
  jogo; verificar licença/custo antes de ligar qualquer fonte.
  Sem fonte, a app não finge ter dados ao vivo.
- Kelly/EV dependem da probabilidade estimada pela pessoa; estimativa
  errada torna o cálculo enganador — a app avisa, não valida a
  estimativa.

## Identidade preservada + biblioteca de falhas (v470)
- Foto de pessoa anexada + pedido simples («põe-me numa praia», «muda
  a roupa») → prompt profissional automático: mesmo rosto/identidade/
  traços/idade, mudar só o pedido, fotorrealista, sem trocar a pessoa.
  Botão «✨ Melhorar/traduzir prompt» mostra-o editável (como v467) e a
  resposta do chat inclui o prompt usado. Sem foto, não se inventa
  rosto (`buildIdentityPrompt` devolve null).
- Biblioteca de falhas comuns (`promptFailuresV470.ts`): rosto
  trocado, mãos/dedos, texto repetido, sujeito perdido, cor no objeto
  errado, estilo errado, artificial. A app antecipa pelo pedido
  (foto→rosto+anatomia, cartaz→cena sem texto, realista→anti-CGI) e
  corrige prompt+negativo antes de gerar.
- Aprende com «Não fixe»: o motivo é classificado e registado por
  projeto/janela neste telemóvel; os próximos prompts desse projeto
  reforçam automaticamente essa correção, sem a pessoa escrever
  prompts gigantes. Honesto: reforço de prompt reduz, não garante —
  o modelo pode falhar na mesma; Fixe/Não fixe continua a mandar.
