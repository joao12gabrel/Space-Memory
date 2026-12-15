# Antes/depois + download exato v182 (2026-12-15)

Pedido do João: ver antes/depois no chat e na galeria, imagens corretas
(nunca esticadas/descomprimidas/longas falhadas), download direto pelo chat
e pela galeria, exatamente como guardado, tudo organizado.

- Componente partilhado `BeforeAfterCompare`: slider ANTES/DEPOIS com
  `object-contain` (proporção real, sem esticar) no chat (resultado de
  edição e tarefa de galeria com 1 foto editada) e na galeria (substitui o
  comparador inline; feedback gostei/não gostei mantém-se).
- `exactImage.ts`: download PNG/JPG exato — se o formato é o da imagem,
  bytes originais tal e qual; se muda, converte no tamanho natural
  (JPG achata transparência em branco). Recusa imagem vazia. Nome limpo
  `space-memory-<nome>.png/.jpg`, estado visível no botão.
- Chat: anexos e imagem gerada deixam `object-cover` (cortava) e passam a
  `object-contain`; miniaturas da tarefa idem. Botões ⬇ PNG/JPG no cartão.
- Galeria: botões PNG/JPG em cada cartão (editado ou não); exportar usa o
  mesmo download exato.
- Tipos: `generatedImage.originalUrl` e `galleryTask.items[].originalUrl`
  preenchidos no App a partir do `originalUrl` já guardado.

Limite honesto: imagem remota sem CORS pode falhar a conversão PNG↔JPG
(erro dito, nada fingido); o formato original descarrega sempre que o
fetch passa. Prova final no telemóvel do João.
