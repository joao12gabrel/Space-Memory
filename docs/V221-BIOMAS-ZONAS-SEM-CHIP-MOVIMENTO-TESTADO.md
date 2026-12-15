# v221 — Biomas por zonas, sem mensagem do personagem, movimento testado

Pedido do Joao (2026-12-15 07:45–07:46): vários biomas/ambientes no mesmo
jogo (floresta/deserto/neve/cidade… como no Minecraft, nunca sempre o mesmo
verde), pelo chat ou na aba do jogo; testar se o personagem anda mesmo antes
de entregar; remover a mensagem do personagem no topo do estúdio.

## Biomas por zonas (`biomas-zonas-sem-chip-v221`)
- `World3DConfig.biomes`: 2–4 ambientes no mesmo mapa. `biomeAt(world,x,z)`:
  2 = metades, 3 = faixas, 4 = quadrantes, fronteira ondulada por ruído da
  seed. Spawn fica no 1.º bioma.
- Altura do terreno, cores (Three.js por vértice + voxel por célula) e
  decorações seguem a zona: prédios/ruas na cidade, cactos no
  deserto/cânion, palmeiras na ilha, pinheiros no resto.
- Chat: “cria um mapa com biomas de floresta, deserto e neve”, “vários
  ambientes”, “tira os biomas”. Skill do criador conhece os biomas.
- Aba Jogo 3D → Mundo: chips “🗺️ Biomas no mesmo mapa (toca 2–4)” +
  “✕ Sem biomas”. Novo mapa volta a um só ambiente.

## Sem mensagem no topo
- Chip “Garden Gnome · Jogador · câmara viva…” removido de vez do viewport
  (estado, efeito e render). Ecrã limpo.

## Movimento testado antes de entregar (simulação, tsx)
- Anda para a frente (z 0→−6.3), para trás (volta a −0.2), para o lado
  (x→4.7), salta +1.37 acima do chão e aterra sem atravessar.
- Pernas opostas (42° vs −42°), braço oposto à perna do mesmo lado, fase
  da passada por distância com 2 apoios por ciclo.
- Biomas: oeste floresta / centro deserto / este neve; quadrantes com
  cidade; parse do chat e “tira os biomas” (bug apanhado e corrigido).
- `BIOMAS MOVIMENTO V221 OK` · tsc limpo · build Vite OK · tester verde.

Limite honesto: prova visual/toque/som final é no Android do Joao; gnomo
estático anima corpo inteiro (braços/pernas só em GLB rigado/articulada).
