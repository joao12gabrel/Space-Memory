# v418 — Segunda opinião A/B automática, sem botão

Loop testar → corrigir → validar (pedido do Joao, 2026-12-17 18:21):
o A/B já não tinha botão (v417), mas «segunda opinião» ainda não
disparava — caía numa resposta normal. Corrigido:

- Gatilhos no chat: «segunda opinião: …», «outra opinião sobre …»,
  «duas opiniões», «compara respostas», «compara duas respostas», «A/B».
- Sem gatilho, sem A/B: pergunta normal = uma resposta (não gasta o
  dobro). Pergunta informativa («o que é uma segunda opinião médica?»)
  e negação («não quero segunda opinião») também não disparam.
- A pergunta vai limpa para A (uma IA) e B (Dual), sem o gatilho;
  a pessoa escolhe a melhor e a preferência aprende (v409).
- Sem botão A/B nem PDF na barra do chat (confirmado no bundle).

Prova: tsc, testador completo, testes Python, build Vite, bundle sem
`data-ab-toggle`, Pages/Render verificados depois de publicar.
Prova final no Android do Joao: escrever «segunda opinião: …» e ver
A/B; escrever pergunta normal e ver uma resposta só.
