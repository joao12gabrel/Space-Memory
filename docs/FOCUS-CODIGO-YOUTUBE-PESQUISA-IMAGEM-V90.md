# Foco código/YouTube/pesquisa/imagem v90 (2026-12-14)

Problemas encontrados e corrigidos:
- Sandbox: timeout contava como sucesso. Agora timeout é erro honesto "sandbox não confirmou execução".
- Crítico: resposta corrigida podia perder o bloco de código. Agora só substitui se mantiver código quando o original tinha.
- YouTube: sem fallback de título e `window.setTimeout` quebrava fora do browser. Fallback noembed + timers globais; título/canal reais verificados. Transcrição continua dependente de legendas públicas.
- Pesquisa: Render `/search` devolvia 404. Implementado na API (Wikipedia PT/EN com fontes); app já tinha fallback Wikipedia e fontes reais verificadas.
- Imagem real: OVH excedeu 120s neste IP e erro era vago. Timeout honesto v89, espera OVH 90s e reserva Kavel/AI Horde 150s. Desenho por código verificado (gato+cão, gato astronauta, casa).

Limites: sem chaves do Joao nem browser real de telemóvel aqui; geração de código por modelo real e imagem OVH no IP do telemóvel só se provam no aparelho dele. Render só serve /search v90 após redeploy do serviço.
