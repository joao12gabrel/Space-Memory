# Sem respostas enlatadas + anti-template — v81

- Motor local instantâneo removido do chat, do botão Local já, das Definições e do fallback de erro. localEngine.ts ficou vazio.
- Sem modelo real a responder: erro honesto com causa e pedido para verificar ligação/chaves e enviar outra vez. Nunca Recebi pedido/contexto enlatado.
- Preferência antiga local migra para ordem automática real; preferência específica tenta essa rota e depois reservas reais.
- Anti-template: contrato ao modelo para variar nome/título/textos/paleta/tipografia/layout; fingerprint de estilo deteta mesmo título, paleta, headings e similaridade.
- Estilo repetido vai a segundo modelo designer; fallback determinístico muda nome/paleta/fonte/raio/layout. Crítico verifica novidade/contexto em código com versão anterior.

Testes: fixture Snake Tático repetido detetado, versão variada sem esse título e com toque; tsc limpo; build Vite OK; bundle sem strings canned.
