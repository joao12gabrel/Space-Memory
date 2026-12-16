# v303 — Velocidade viva, deslizar natural, vida nos mapas abertos, voxel por chunks

Pedido do Joao (2026-12-16): boneco e animação muito lentos; deslizar
para a direita ia para a esquerda; mapas abertos mortos (pássaros,
animais); melhor lógica para Minecraft-like/simulação/construção.

## O que estava errado → o que mudou
1. **Velocidade**: andar era 3.2 m/s e sprint ×1.65 ≈ 5.3 m/s — lento
   em mapas de 48–96 m. Agora andar por género 4.5–5.8 m/s
   (`speedProfileFor`: FPS 5.0, futebol 5.4, sandbox/aventura/cidade
   4.9, luta 4.5, endless 5.8) e sprint ×1.8 (≈9 m/s no FPS).
   **Animação sincronizada com a velocidade real**
   (`animSpeedForVelocity`): cadência sobe com m/s, pés não deslizam
   nem ficam lentos; vale para jogador e atores.
2. **Deslizar invertido — causa encontrada**: com a câmara atrás do
   alvo, yaw positivo roda a vista para a esquerda, mas o deslize
   somava yaw positivo ao arrastar para a direita. Sinal corrigido em
   `swipeCameraDelta` (`-0.26`): direita roda a vista para a direita,
   esquerda para a esquerda, exatamente como o dedo pede, em todos os
   géneros (inércia segue o mesmo sinal).
3. **Vida nos mapas abertos** (`ambientLifeFor` + injeção runtime):
   pássaros a voar em círculos e animais a vaguear (coelho/gato/
   raposa por bioma: floresta 6+4, planície 5+3, cidade 4+2, ilha/
   lago 5+2). Zero na arena fechada, ringue, campo, pista e metro.
   Objetos visuais leves, sem efeitos constantes no chão, não pesam a
   cena guardada.
4. **Voxel/simulação/construção**: a linguagem continua
   TypeScript/Three.js — trocar de linguagem não era o ganho.
   Arquitetura nova em `movementLife.ts`: chunks 16×16, meshing sem
   faces escondidas (cubo 2×2×2 = 24 faces visíveis, não 48),
   colocar/remover devolve o chunk a remeshar (só esse), areia/
   cascalho caem com gravidade simples até apoiar. Híbridos
   Minecraft+futebol/shooter intactos.

## Testes
- `validateMovementLife` true (velocidades, cadência, vida por bioma,
  faces 24, gravidade pousa em y=0).
- `tsc --noEmit` limpo; build Vite OK; tester completo verde.
- Check nas Definições + entrada no tester v303.

## Por provar no telemóvel do Joao
Cabeçalho v303 quando o Pages propagar; sensação de andar/correr e
cadência ao toque, deslizar a seguir o dedo, FPS real com a vida
ambiente, pássaros/animais visíveis nos mapas abertos.
