# v409 — Chat A/B: uma IA vs Dual, escolha treina preferência

Ideia do Joao (2026-12-17): dois concorrentes respondem, a pessoa
escolhe a melhor, e a ferramenta aprende a preferência ao longo do tempo.

- Botão **⚖️ A/B** no compositor do chat, **desligado por defeito**
  (ligado gasta o dobro da quota — avisa ao ligar).
- Ligado e sem anexos: **A = uma IA** (`forceDual:false`) e
  **B = Dual** (`forceDual:true`, principal + crítico/fusão) respondem
  em paralelo à mesma pergunta; cartões A/B com **👍 Esta é melhor**.
- A escolha fica registada por tipo de pergunta (simples/média/complexa,
  via `classifyDualAiRoute`), vira lição de preferência e dataset
  exportável `preferencia-chat-ab-dual.jsonl` (chosen/rejected).
- **Loop fechado:** com ≥3 escolhas sem empate num tipo, a rota
  preferida passa a ser a usada por defeito nesse tipo (modo Médio;
  Básico/Super explícitos do Joao continuam a mandar). Ex.: se em
  perguntas simples ele escolher sempre uma IA, o Dual deixa de entrar
  aí; se em complexas escolher Dual, fica Dual.
- A mensagem passa a ser a resposta escolhida; dá para trocar depois
  (o registo corrige-se, não duplica).
- Honesto: isto treina a **preferência de rota** e gera o sinal
  (dataset) para destilação futura — não treina pesos de modelo nenhum.
  Se um lado falhar (quota/modelo ocupado), mostra só o que respondeu,
  sem inventar o outro. Dual sem crítico disponível diz isso na nota.
