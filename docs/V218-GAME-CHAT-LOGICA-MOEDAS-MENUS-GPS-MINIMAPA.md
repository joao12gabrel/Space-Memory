# v218 — Build Game Chat: logica ilimitada, moedas, menus, GPS/minimapa

O chat normal passa a construtor/configurador completo do jogo (estilo Unreal/Blender/Godot no Android): conversa ou codigo de referencia -> instrucoes/regras/dados da skill -> sandbox valida -> aplica no Estudio 3D e no preview.

- Logica composta por regras gatilho->acao (inicio/moeda/item/inimigo/ataque/salto/interagir/tempo/pontos/GPS -> pontos/moedas/vidas/mensagem/ganhar/perder/velocidade/salto/spawn/efeito), com limiares e variaveis saneadas; regras editaveis ON/OFF/apagar na aba.
- Moedas apanhaveis reais na cena (valor/objetivo/contador HUD), menu inicial e de pausa jogavel, minimapa com jogador/itens/inimigos/NPC e GPS com alvo/distancia/seta.
- Posicoes editaveis falando ("move Caixa para x=3 z=-2", "move o inimigo 2 para a esquerda") ou na aba (sliders mundo inteiro, numeros X/Y/Z, setas).
- Jogo do zero nasce com moedas/menu/GPS/minimapa + regra de vitoria. Perguntas e conversa normal nao executam.
- Honesto: logica e grafo de regras do motor web (Three.js), nao Unreal/Blender completos; teto de seguranca 96 regras/120 objetos por projeto no telemovel.

Testes: unitario parser/logica/moedas/GPS/move/sanitize/jogo-zero, tsc, build Vite, tester automatico.
