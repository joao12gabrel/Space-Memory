# Editor ecrã preto — v145

**Causa (captura 01:14, clicar Editar → tela toda preta):** o efeito de
deteção automática da cor das bordas (v142) foi colocado **depois** do
`if (!item) return null`. Hooks depois de um return condicional violam as
regras do React: ao passar de fechado (item null) para aberto, o número de
hooks muda, o React lança erro e, sem error boundary, desmonta a app
inteira — ecrã preto total.

**Correções:**
- Efeito movido para antes do return; chama o handler via ref
  (`detectBorderRef`), sempre atualizado a cada render aberto.
- `ErrorBoundary` à volta do editor e da app: mostra o erro, guarda
  diagnóstico em `sm_last_error_v145` (mensagem, stack, URL, UA), botões
  Fechar e voltar / Tentar outra vez / Copiar diagnóstico / Recarregar.
  Dados e chaves do telemóvel não são tocados.
- Guardas para dados antigos/malformados: `layers`, `objectBoxes` e
  `objects` validados com `Array.isArray`; caixas sem coordenadas finitas
  são ignoradas (`safeObjectBoxes`).

**Teste no telemóvel:** abrir v145 → Imagens → Editar uma imagem: o editor
abre normal (sem ecrã preto), deteta a cor das bordas e fecha/guarda.
