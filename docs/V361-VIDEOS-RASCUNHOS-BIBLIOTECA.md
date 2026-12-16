# v361 — Vídeos: Rascunhos vs Biblioteca

Joao (2026-12-16 22:01 WET): organização tipo Galeria — Rascunhos para
pedidos/fila, Biblioteca/Vídeos gerados dentro da app para selecionar e
treinar/validar, sem gastar Google/sistema externo. Junta-se à v360
(miniatura da referência + retenção leve), sem reverter.

## O que entrou
- Duas áreas claras na aba Vídeos: **Rascunhos (n)** e **Biblioteca (n)**,
  botões ≥48dp com contagem e explicação curta de cada área.
- **Rascunhos**: modelos, novo pedido e fila com miniatura da referência,
  pacote/notebook Kaggle/Colab (v357–v360 intactos).
- **Biblioteca**: vídeos gerados guardados dentro da app; trazer clipe
  (link/ficheiro) cai direto na Biblioteca; filtros Todos / 👍 Fixe /
  👎 Não fixe / Por validar com contagens; selecionar vários clipes e
  validar em conjunto (Fixe/Não fixe alimenta aprendizagem via
  onFeedback), juntar à sequência ou apagar (incluindo Fixe pede
  confirmação); resumo de treino local (bons/a evitar/por validar).
- Retenção leve v360 na Biblioteca: manter últimos 5/10/15/20, aviso
  antes de apagar, Fixe protegidos, espaço usado visível.
- Tudo local no telemóvel: nenhum gasto de Google/sistema externo para
  guardar, selecionar ou validar.

## Testes
`validateVideoLibrary` (filtros + resumo de treino) dentro de
`validateVideoStudio`, tsc, build e tester completo verdes.
Prova pendente no telemóvel: cabeçalho v361, trocar Rascunhos/Biblioteca,
selecionar clipes e validar em conjunto, feedback dentro da app.
