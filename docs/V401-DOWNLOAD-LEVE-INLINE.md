# v401 — download Leve inline Aceitar/Cancelar

- Substituído `window.confirm` do download NanoDiffuser (~382MiB) por cartão
  inline na app: **Aceitar download** / **Cancelar**, botões ≥48px,
  `data-testid="download-leve-aceitar"` e `"download-leve-cancelar"`.
- Vale no chat principal e em Imagens (componente montado no App, evento
  `space-memory:confirmar-download-leve-v401`).
- Cancelar continua estado próprio: não descarrega, prompt fica guardado.
- Motivo: confirm nativo era cancelado por browser/automação e parecia erro
  do modelo («Download cancelado» sem a pessoa tocar em nada).
