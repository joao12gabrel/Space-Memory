# v466 — Guarda sem chaves (causa real) + scroll da imagem

Teste real v465 como convidado sem chaves: «Oii» e «17+25» responderam
«Os modelos das tuas chaves estão ocupados neste minuto» — a correção
v465 não pegou no caminho real.

## Causa real (coerencia-sem-chaves-v466)
`DEFAULT_SETTINGS.ollamaUrl = 'http://localhost:11434'` e
`hasAnyChatKeyV465` contava qualquer `ollamaUrl` como rota
configurada. Logo, um convidado sem chaves parecia «com rota» e caía
na mensagem de ocupação. O validador v465 usava `ollamaUrl: ''`
(irreal) e não apanhou.

## Correção
- Ollama local por defeito em modo auto NÃO é rota. Conta só se a
  pessoa o escolheu (preferência ollama/local), preencheu URL
  não-local, ou a app corre em localhost. Render configurado conta.
- `noKeyChatGuardV466` à entrada do router: sem rota, qualquer texto
  (saudação, conta, pergunta) devolve já a mensagem verdadeira com
  caminho ☰ → Definições → chave gratuita. Com chave/rota, null e o
  comportamento normal mantém-se.
- Validador passa a usar os defaults reais (Ollama por defeito).

## Scroll (scroll-imagem-inteira-v466)
`scrollIntoView()` alinhava o marcador final ao topo e cortava o topo
da imagem. Agora desce exatamente ao fundo do contentor; mensagem
mais alta que o ecrã alinha o topo, para a imagem se ver desde o
início.
