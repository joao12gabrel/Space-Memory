# v117 — Teclado não tapa compositor

- `visualViewport` mede a altura do teclado; `--kb` encolhe a app (`calc(100dvh - var(--kb))`) para o compositor ficar acima do teclado no iOS, sem dupla subtração no Android (onde o dvh já encolhe).
- Com teclado aberto (`body.kb-open`): navegação inferior e linha de memória/disclaimer escondidas; textarea máx. 96px.
- Foco em textarea/input marca teclado aberto mesmo antes da medição; ao sair, repõe.
- Última mensagem faz scroll para ficar visível quando o teclado abre/fecha.
- Inclui v116 chat estilo ChatGPT.
