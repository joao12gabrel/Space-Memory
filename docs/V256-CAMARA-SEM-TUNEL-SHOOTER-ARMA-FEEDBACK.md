# v256 — Câmara sem túnel, shooter direito, arma visível, feedback por teste

- Câmara (`gameCamera.ts`): colisão segmento→AABB contra parede/túnel/comboio/cobertura; pára 0,38 m antes da superfície, nunca dentro da geometria, nunca debaixo do terreno, horizonte sempre direito (roll 0, up Y).
- Shooter 1ª pessoa: olhos à altura da cabeça (pitch base 0, não inclinado), pistola inicial (antes faca por índice errado), arma visível em baixo à direita (viewmodel) + mira central + munições.
- Inimigos: blueprint FPS coloca 3 inimigos visíveis à frente do spawn (centro/esquerda/direita), coberturas aos lados sem tapar a vista.
- Feedback de cada teste: botão 💬 Feedback no preview, 👍/👎 + nota; guardado localmente e como lição (negativo = corrigir, nunca exemplo positivo).
- Testes: `validateGameCamera()` e `validateBlueprintEcs()` verdadeiros; check v256 nas Definições; `tsc --noEmit` limpo; build Vite OK.
- Prova final no Android do Joao: cabeçalho v256, criar jogo de tiros, ver pistola+mira+inimigos, encostar a parede/túnel sem a câmara entrar, dar feedback.
