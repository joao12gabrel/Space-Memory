# v296 — IA Super nos pontos certos + confiança verificada

Pedido do Joao (2026-12-16): IA a trabalhar diretamente na aplicação/jogo
como no chat, raciocínio Super (máximo) na criação de jogo, confiança alta
de verdade — não os 48/58% atuais — e sem passos que fingem modelos.

## O que estava mal (auditoria)
- Criação de jogo pelo chat era 100% local/determinística e fazia return
  antes do router de IA; o seletor Básico/Médio/Super só afetava o chat.
- Passos «Gemini percebe… Nemotron critica…» eram decorativos (setTimeout)
  sem modelo real — removidos/substituídos por passos reais honestos.
- Confiança do plano era fórmula solta (50 + 13×fontes), sem prova da cena.

## O que mudou
- Novo `aiGameValidation.ts`: decisão de quando chamar modelo, validação
  JSON estruturada, visão da cena, regras aprendidas do feedback e
  confiança verificada com breakdown.
- `callStructuredModel` no aiRouter: principal Gemini Flash-Lite
  (multimodal, chave das Definições), crítico existente Groq/Nemotron,
  juiz raro Gemini Flash (não-Lite, mesma chave) só em discordância de
  género. Sem chave/rota: null → fallback local honesto, nunca fingido.
- Perfil Super na criação de jogo: principal + crítico sempre que houver
  modelo, deadline de jogo (20s/15s), mesmo com seletor do chat em
  Básico/Médio — e a mensagem diz isso sem mudar o seletor.
- Só NÃO chama modelo quando a confiança já está verificada alta (≥85)
  por provas locais: género claro e único + ≥2 fontes do género +
  diagnóstico cena×plano limpo. Híbrido, problemas no diagnóstico, regra
  aprendida ou «Não fixe» chamam sempre.
- Confiança verificada: base 20 + género claro 25 (híbrido/ambíguo 12) +
  fontes 15/8/0 + cena×plano limpo 25 + validação IA concorda até 20 +
  visão confirma 10, teto 97. A mensagem mostra o breakdown
  («género claro e único +25 · 3 fontes +15 · cena×plano sem problemas
  +25 · validação IA concorda +18…») e «validação IA: sim/não + modelo».
  Plano antes de gerar mostra só a parte já provada (máx. 60) e diz que
  sobe após cena + IA — nunca inflacionada.
- Visão: fotografia reduzida (≤512px JPEG) do canvas Three.js aplicado
  (`data-scene-canvas` + preserveDrawingBuffer no viewport do Estúdio),
  só no momento da verificação; divergências alimentam a sugestão de
  correção por chat/um clique no híbrido. Sem captura/modelo de visão:
  diz honestamente que só comparou dados × plano.
- Feedback altera comportamento: «Não fixe» com nota gera regra persistente
  visível («🧠 Aprendi: evitar — …») aplicada nas próximas criações
  semelhantes (força validação e entra no prompt do validador); «Fixe»
  reforça padrão. Negativo nunca treina como positivo. «Não fixe» também
  dispara validação Super + visão da cena atual.
- Snapshot/rollback v294 e híbrido cena×plano v293 intactos; género
  autêntico e texto só do verificado mantidos.

## Testes
- `validateAiGameValidation()` (fixtures: decisão híbrido/limpo/confiança,
  parse JSON do modelo, confiança provada 85 vs não provada 45 vs com
  IA+visão >85 ≤97), tsc, build e tester completo — ver relatório.
- Sem chaves: caminho local continua (fallback honesto dito na mensagem).

## Por provar no telemóvel do Joao
- Cabeçalho v296; criar jogo com a chave Google nas Definições e ver
  «Validação IA: sim, perfil Super…» com modelo real e confiança a subir;
  fotografia da cena aceite pelo modelo de visão; quota/latência reais;
  regra aprendida a aparecer numa criação seguinte semelhante.
