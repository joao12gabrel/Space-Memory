# v415 — Galeria: selecionar tudo/apagar + imagens Kaggle automáticas

Pedido do Joao (2026-12-17 18:08): a Galeria devia poder ficar vazia com
botão de selecionar e selecionar tudo para apagar as imagens todas.
E o gato gerado no Kaggle estava na caixa do recetor Render mas não
apareceu na Galeria dele — porque a importação só existia no botão
manual «Procurar imagem Kaggle» dentro da comparação FLUX vs Kaggle.

## O que mudou
- Galeria: botão **☑️ Selecionar** no topo. Em modo seleção, tocar numa
  imagem marca/desmarca (anel azul + ✓ grande, alvo 48px).
- Barra de seleção: **Selecionar tudo** (as que estão a mostrar),
  Limpar seleção, **🗑️ Apagar selecionadas (n)** com confirmação
  (sem desfazer, dito no popup) e Cancelar. Apagar em massa usa
  `onDeleteItems` (marca apagadas p/ não voltarem da sincronização).
- **Auto-import Kaggle** (`app/src/services/imageInbox.ts`): ao abrir
  Imagens, a cada 30s com a app visível e ao voltar ao separador, a app
  vai a `GET /image/inbox` com o RENDER_TOKEN, descarrega as imagens
  novas, mete-as na Galeria e apaga-as da caixa. IDs estáveis
  (`img_kaggle_<id>`) — nunca duplica. Botão **📥 Kaggle** p/ forçar já.
  Sem URL/token nas Definições não faz nada; erro só avisa no manual.

## Prova
- `validateImageInboxAutoImportV415` + check nas Definições e no testador.
- Prova final é o telemóvel do Joao: abrir Imagens v415 e o gato Kaggle
  que está na caixa entrar sozinho na Galeria; Selecionar → Selecionar
  tudo → Apagar deixar a galeria vazia.
