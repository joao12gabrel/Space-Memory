# v387 — Imagens: layout limpo, SD visível, chat cria, resultado direto na Galeria

Pedido do Joao (capturas v386/v384, 2026-12-17): painel de Imagens péssimo/sobreposto, criação de imagem tem de funcionar, chat cria e mostra resultado, anexar imagem para recriar igual ou mudar o que não está bom, imagem tem de ir direta para vermos, auxiliares open source.

## Layout (mobile primeiro, nada removido)
- Criar primeiro: compositor (português natural, anexar foto) + **🎨 Criar imagem SD** abertos no topo das Imagens — já não é um cartão fechado no fundo.
- Pastas e álbuns recolhidos num só cartão («📁 Pastas e álbuns · pasta · N imagens»); Desenhar/Mais ferramentas em grelha rotulada; Internet/Minha galeria mantidos.
- Cartões da Galeria compactos: imagem, título, Fixe/Não fixe (OK/Não OK), Editar; nome/captcha/ajustar/aprender/descarregar/validação em «··· Mais opções».
- Variantes do prompt (Harness) recolhidas/opcionais, não aparecem sozinhas a tapar.

## Fluxo direto para ver
- Chat: «cria uma imagem de um gato astronauta» (português natural, sem precisar dizer SD) cria o pedido; a IA traduz/melhorar prompt EN + negative prompt automático editável.
- Foto anexada no chat ou nas Imagens + «recria esta imagem / muda o fundo para praia» = imagem→imagem (SD1.5 img2img no notebook, foto embutida, força da mudança 0,3–0,9: baixo = mais igual).
- ▶ Gerar no Kaggle/Colab descarrega o notebook pronto (também re-descarregável da lista de pedidos, incl. pedidos criados no chat); Run All + token no fim (getpass, nunca no notebook/chat).
- Recetor Render `/image/inbox`: a app procura ao abrir e de minuto a minuto; a imagem entra na **Galeria em destaque** e aparece em pré-visualização grande no painel SD — direta para ver, sem procurar.
- Honesto: o telemóvel não tem GPU para SD; gerar é minutos na GPU aberta (1ª vez descarrega o modelo), não instantâneo como site com GPU própria. Sem recetor configurado, importa `imagem.png` à mão.

## Auxiliares open source (licenças)
diffusers/transformers/accelerate Apache-2.0 · SD1.5 CreativeML OpenRAIL-M · Pillow HPND · U²-Netp Apache-2.0 (fundo/contorno na app) · Openverse/Wikimedia CC por item (referências). Listados na app em «Auxiliares open source e licenças». Sem copiar site/código de terceiros.

## Identidade do chat
Deixou de dizer «geração desligada, liga nas Definições»: afirma o SD open source no chat/Imagens, Kaggle/Colab e regresso direto à Galeria, sem prometer instantâneo.

Testes: tester, tsc, build Vite. Prova no telemóvel do Joao pendente (header v387, layout, gerar real no Kaggle e ver na Galeria dele).
