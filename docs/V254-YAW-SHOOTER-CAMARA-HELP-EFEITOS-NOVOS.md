# v254 — yaw/shooter/câmara/Help/efeitos novos

- Blueprint antigo sem `camera` já não rebenta a ler `yaw`; câmara do preview saneada.
- “jogo de tiros/disparos/atirador/shooter” classifica FPS; perfil do preview vem do blueprint.
- Header/HUD não bloqueiam swipe da câmara; menu do jogo é folha inferior e popup de projeto não aparece em intenção preview/jogo.
- Intenção destrutiva (“apaga o jogo X e pré-visualiza”) vence preview.
- X de apagar projeto visível/clicável (44px, “Apagar?” no 2.º toque) no Estúdio e menu.
- Help imagem: `/help`, `-help` e botão 🆘 Help no editor.
- Chat cria efeitos novos: receita composta real (ex.: neon + dourada + cor/contraste/calor), aplica à foto, guarda cópia na galeria e favorito com receita reutilizável.

Testes: parsers help/custom-effect/tiros/destrutivo/preview, validateCustomEffects, tsc, build Vite. Prova Android/toque: telemóvel do Joao.
