# Correção sem repetição — v80

Problema: pedir correção de jogo Snake (teclado não funciona no telemóvel) devolvia a mesma resposta/erro.

Causas: citação só levava 240 caracteres; sandbox só apanhava erros de execução, não falta de controlos táteis; nada rejeitava resposta igual à anterior.

Correções:
- Citação ↩ leva conteúdo completo (até 16k) para a IA.
- Deteção de pedido de correção com código anterior completo + problema reportado no contrato ao modelo.
- Anti-repetição por similaridade do código (>=0.92 rejeita) e por falta de toque quando pedido mobile.
- Resposta repetida vai a segundo modelo com temperatura maior; se continuar igual e for mobile, patch determinístico adiciona botões táteis + swipe que despacham setas.
- Sandbox simula Arrow keys, clique/pointer em botões e touchstart/touchend; jogo só com teclado reprova quando toque é obrigatório.
- Segundo modelo crítico verifica todas as correções e só aceita corrigido diferente e aprovado na sandbox.

Testes: tsc limpo, fixture Snake teclado-only (repetição rejeitada, patch tátil aceite), build Vite OK.
