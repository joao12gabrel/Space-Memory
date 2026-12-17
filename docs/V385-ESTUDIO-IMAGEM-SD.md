# v385 — SD integrado no chat + Imagens/Galeria (sem área nova)

Pedido do Joao (2026-12-17): analisar https://stablediffusion.fr/webui e adaptar a ideia à nossa ferramenta de imagens/chat.

## O que o site faz (analisado)
- Prompt em inglês + negativo opcional, 3 formatos (quadrado 512×512, retrato 512×768, paisagem 768×512), CFG (defeito 5), seed (-1 aleatória).
- Modelo fixo SD1.5 · 20 passos · Euler a, 512px no lado curto, na GPU deles, segundos, limites por visitante (2/min, 42/h, 1000/dia), sem conta; conta grátis abre SDXL/mais passos/samplers.
- Não é AUTOMATIC1111; é UI leve própria deles.

## O que adaptámos (sem copiar site/código/textos)
- **Imagens existentes → compositor → 🎨 SD open source** (dentro do mesmo compositor, sem área/aba nova); chat principal também cria o pedido: prompt EN, negativo (defeito blurry/deformed hands/watermark…), os 3 formatos, CFG 1–15 (defeito 5), seed (-1 aleatória, reutilizável para refinar uma coisa de cada vez).
- Notebook próprio Kaggle/Colab: SD1.5 via diffusers, EulerAncestral (Euler a), 20 passos, imprime seed usada e tempo, guarda `imagem.png`.
- **Recetor de imagem** no Render existente: `POST/GET/DELETE /image/inbox` (token, scope image, só PNG/JPEG verdadeiro por magic bytes, máx 10MB, 20 imagens/7 dias). Notebook envia raw com token getpass+strip; app procura ao abrir Imagens e importa para a Galeria/Biblioteca com prompt/seed/formato/licença, apaga da caixa.
- **Chat**: só pedidos explícitos («gera uma imagem no SD de…») criam pedido no Estúdio; não rouba pesquisa de referências licenciadas. Resposta honesta: ainda não gerado.
- Estados visíveis: fila → notebook descarregado → na Galeria.

## Licenças (claras)
- SD1.5: **CreativeML OpenRAIL-M** — uso livre com restrições de uso responsável; não é Apache/MIT. Saídas podem ser usadas dentro dessas restrições.
- diffusers: Apache-2.0. O nosso código/UI: nosso, ideia adaptada, nada copiado do site.
- Geração de imagem continua opt-in neste estúdio; referências licenciadas/Fixe continuam como estavam.

## Honesto
- Lá volta em segundos porque a GPU é deles; aqui gera na GPU aberta do Joao (Kaggle/Colab, minutos com download do modelo na 1ª vez) e volta pelo recetor. Não é geração instantânea no telemóvel nem modelo próprio treinado.
- Servidor Render precisa do deploy deste código para `/image/inbox` existir (push dispara; confirmar /health version 385).

## v386 — português natural
- Pessoa escreve português natural no chat principal ou no compositor de Imagens existente; um toque **✨ traduzir/melhorar** e a IA devolve prompt EN melhorado + **negative prompt automático à medida do pedido**, ambos editáveis. Sem modelo, negativo automático local por tipo de pedido e prompt fica como escrito (dito honestamente). Simples para inexperientes, sem área nova.
