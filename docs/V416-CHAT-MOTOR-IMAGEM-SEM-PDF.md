# v416 — Chat: PDF automático, seletor FLUX/a nossa, barra sem sair pelo lado

Pedido do Joao (2026-12-17 18:09, screenshot v414): o botão PDF não devia
estar no chat — PDF é automático conforme o que a pessoa pede no prompt.
A barra de botões estava toda para o lado lateral (cortada à direita).
E faltava no chat a opção de qual versão faz a imagem: FLUX ou a nossa.

## O que mudou
- **Botão 📄 PDF removido** do chat e debaixo das respostas. O PDF de
  pesquisa continua **automático pelo prompt**: «cria um PDF para a escola
  sobre a fotossíntese» abre o fluxo fontes→documento (v410 intacta).
- **Seletor 🎨 FLUX / 🎨 A nossa** na barra do chat (guardado no
  telemóvel). FLUX = professor Cloudflare, imagem já no chat + Galeria.
  A nossa = Kaggle (aluno): cria o pedido na fila com aviso honesto e a
  imagem volta sozinha para a Galeria pelo recetor (auto-import v415).
  No prompt, «com a nossa»/«no Kaggle» ou «com o FLUX» manda mais que o
  seletor (`app/src/services/chatImageEngine.ts`).
- **Barra lateral corrigida**: botões do composer quebram de linha
  (`flex-wrap`), microfone encostado à direita com `ml-auto`, nada fica
  cortado fora do ecrã em telemóvel estreito.

## Prova
- `validateChatImageEngineV416` + check nas Definições e no testador
  (inclui ausência de `data-pdf-research` nos dois sítios).
- Prova final no Android do Joao: barra completa visível, sem PDF;
  «cria um gato» com 🎨 FLUX gera no chat; com 🎨 A nossa cria pedido
  Kaggle; «cria um PDF para a escola sobre…» abre o PDF sozinho.
