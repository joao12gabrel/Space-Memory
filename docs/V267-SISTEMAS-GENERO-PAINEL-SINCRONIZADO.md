# v267 — Sistemas por género + painel sincronizado

Problema (screenshots v265): cena genérica com espectador/munições/inventário/kill feed/equipas/power-ups/GPS/minimapa/loja todos ON; jogador RotZ 180 e EscalaX 1.7; blueprint fps/city mas skill Tower defense, controlos desencontrados, inimigo parado sem objetivo; sem seletor de mapa fechado no painel.

Correção:
- Defaults desligados: sistemas tradicionais, loja, GPS/minimapa, moedas e munições HUD só ligam por género/blueprint ou pedido explícito (sanitize só aceita `true` explícito).
- Sincronização única por blueprint (`blueprintSyncedFor`): género manda controlos, skill/referência, sistemas, HUD, perspetiva e objetivo — fps/city passa a FPS/Arena + Arena FPS. Interruptores manuais depois persistem; novo blueprint ressincroniza. Escolher referência na skill limpa blueprint antigo e liga só sistemas desse género.
- Inimigo/NPC nunca parado sem objetivo: comportamento (patrulha/persegue por género), animação walk e objetivo preenchidos sem apagar os explícitos.
- Jogador/personagem em pé com proporções humanas (rz 180→0, sx 1.7→≤1.25; sliders Rot X/Z ±40 e escala limitada só para personagem).
- Seletor «Tipo de mapa» no Mundo: Aberto · Fechado túnel metro · Arena fechada FPS · Lago/cais pesca — aplica blueprint e sincroniza tudo.
- Painel grava sempre via sanitize; feedback 👍/👎→lição mantido.

Testes: `validateGenrePanelSync` (projeto stale fps+Tower+tudo ON+inimigo parado+jogador deformado), `validateBlueprintEcs`, `tsc --noEmit`, build Vite, check v267 nas Definições.
Prova final: Android do Joao — cabeçalho v267, abrir Estúdio e confirmar sistemas só do género, skill/controlos coerentes, inimigo com objetivo, seletor de mapa fechado.

Multi-parte: «corrige o túnel fechado Subway e o jogo de pesca e gera uma imagem» faz as duas partes com blueprint próprio, guarda ambas na Biblioteca, imagem a seguir e uma só confirmação — nunca shooter genérico nem correção repetida. Híbrido Subway+tiros e jogo único mantêm a rota normal (`validateMultiPartRouting`).
