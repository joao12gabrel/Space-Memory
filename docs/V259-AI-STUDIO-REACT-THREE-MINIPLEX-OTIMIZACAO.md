# v259 — AI Studio aplicado à stack real

Ideias do Google AI Studio adaptadas a React + Three.js + Miniplex + Android (não Unreal).

- Câmara centralizada: colisão existente + roll 0 + suavização exponencial independente de FPS no ThreeViewport.
- Fontes: deduplicação por URL normalizada e ranking por relevância, imagem e origem licenciada/jogo; Wikipédia como complemento.
- Tokens: fontes com orçamento total por modo (antes era por fonte), histórico recente + resumo antigo compacto; local/sandbox primeiro.
- Galeria: imagens lazy + decoding async nas capas/grelha.
- Chat/tarefas: ids idempotentes no serviço de otimização para evitar duplicados.
- Skill e testador das Definições atualizados; `validateOptimizationFlow()`.

Limite honesto: prova final de toque/FPS/som continua no Android do Joao.
