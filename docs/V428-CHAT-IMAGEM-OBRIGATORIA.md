# v428 — imagem pedida no chat aparece dentro do chat

Bug Android v427: «Crie uma imagem simples de um homem» / «homem» em
contexto, com Ambas selecionado, caía no chat de texto e o modelo
fingia gerar («Aqui está a imagem gerada… !Homem simples Prompt
usado:…») sem imagem na conversa.

Causa: detetor só aceitava «cria/gera/faz» informais; «crie/crie-me/
gere/faça», «imagem/foto de…» e sujeito curto em contexto escapavam;
seletor SDXL/Ambas não forçava imagem; chegada SDXL só entrava na
Galeria, sem preencher bolha do chat.

Correção:
- Detetor alargado (case-insensitive): cria/crie/crie-me/gera/gere/
  faz/faça/desenha/desenhe/mostra/mostre + imagem/foto/desenho de,
  «imagem de…», com FLUX/SDXL/Kaggle/a nossa, sujeito curto em
  contexto de imagem ou com seletor SDXL/Ambas.
- FLUX: imagem na bolha do chat + Galeria (já existia, mantido).
- A nossa/SDXL: bolha pendente no chat com queueRequestId; app importa
  a inbox mesmo na Conversa (12s) e preenche a bolha quando chega,
  além da Galeria. Erro honesto se token/fila falhar (estado erro).
- Ambas: FLUX no chat + bolha SDXL pendente que se preenche à chegada.
- Markdown quebrado de imagem (!alt sem URL) removido do chat.

Limite honesto: SDXL só gera com sessão Kaggle ouvinte ligada; sem ela
fica pendente na fila, dito na bolha. Prova no Android do Joao é final.

- Botão **Copiar prompt** (bloco Prompt usado e imagem gerada), tocar no bloco copia com feedback «Copiado», e texto das mensagens selecionável parcialmente no telemóvel.

- Qualquer modelo (FLUX/A nossa/Ambas) mostra imagem no chat e, por baixo, **Prompt usado** copiável. Pedir só melhor prompt/dica (imagem/vídeo/conteúdo) não gera: responde com dicas + bloco Prompt usado copiável.
