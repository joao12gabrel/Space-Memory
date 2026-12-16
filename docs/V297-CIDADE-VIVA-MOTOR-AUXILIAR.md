# v297 — Cidade viva, trânsito NPC e motor auxiliar (Yuka + three-mesh-bvh)

Pedido do Joao (2026-12-16): repositório/bibliotecas para dar inteligência
a colisões, NPCs/inimigos/pessoas e jogos de cidade/mundo aberto com
carros e lógica de trânsito; aprovou explicitamente **Yuka** e
**three-mesh-bvh** dentro da ferramenta, o resto programamos nós.

## Auditoria de repositórios (aceites/recusados)

| Candidato | Licença | Peso | Decisão |
|---|---|---|---|
| Yuka 0.7.8 (Mugen87/yuka) | MIT | chunk preguiçoso 119 kB (gzip ~32 kB), zero deps | **Aceite** — steering arrive/separation dos NPCs no preview, carregado só quando o jogo corre; fallback cérebros locais |
| three-mesh-bvh 0.9.15 (gkjohnson) | MIT | chunk preguiçoso ~93 kB | **Aceite** — `computeBoundsTree` + `acceleratedRaycast` ligados ao Three.js no viewport (raycast/colisão precisa em malhas GLB/props); fallback raycast normal |
| Cidade/trânsito (repo pronto) | — | — | **Não existe repo mágico web leve** — base própria `cityLife.ts` (rotas, semáforos, travagem, peões) |
| Jolt / Effekseer | MIT | WASM | Recusados (v294): Jolt duplica Rapier; Effekseer = efeitos que o Joao quer reduzir |
| Terrain3D / Voxel Tools | Godot/nativo | — | Recusados: não correm no browser/Android da app |
| Unreal/fal (vídeo) | pago/desktop | — | Recusado: não é rota grátis no telemóvel |

Compatibilidade: Three.js 0.187 atual; Yuka sem tipos TS (declaração
mínima `src/yuka.d.ts`); instalação com `--legacy-peer-deps` por
conflito pré-existente vite/esbuild (não das novas libs).

## O que entrou

- **Género cidade/mundo aberto dedicado** (`city`): base de género,
  perfil de controlos próprio (mover · sprint · entrar/sair do carro
  Y · conduzir · buzinar), blueprint com cena real — ruas em grelha
  com linhas/passadeiras, passeio/praça, 6 lojas nomeadas com
  letreiros, 6 prédios, 16 semáforos funcionais por eixo, 4 carros
  NPC em rotas, 6 peões, comboio elevado decorativo, o teu carro.
  116 objetos, diagnóstico híbrido limpo; texto só afirma o
  verificado na cena. Kart/corrida na cidade continua `racing`;
  «carro» sozinho continua corrida; negações honradas.
- **Trânsito NPC** (`cityLife.ts`): carros seguem rota retangular,
  param no vermelho do seu eixo antes do cruzamento e travam por
  peão/jogador/veículo à frente — nunca atropelam por defeito.
  Peões andam em circuito nos passeios com separação.
- **NPCs/inimigos com vida**: cérebros locais por género mantidos
  (patrulha, perseguição com distância, cobertura/strafe, fugir
  ferido, futebol à bola) + steering Yuka (chegada suave +
  separação, sem se atravessarem) por cima da decisão do cérebro;
  Recast/A* e AABB push-out intactos. Tudo local, sem API.
- **Colisões**: AABB existente mantido (paredes/props/veículos,
  pés no chão/escadas/rampas) + BVH para malhas; carros NPC travam
  em vez de atravessar pessoas.
- Híbrido: necessidade `city` em `genero-sem-mapa` (reconstrói num
  clique). Snapshot/rollback (v294) e validação Super/visão/
  confiança (v296) intactos.

## Testes

- `tsc --noEmit` verde; build verde (Yuka/BVH em chunks preguiçosos).
- Validadores: cityLife, auxEngine (Yuka+BVH reais), blueprint,
  híbrido, bases de género, controlos — todos verdadeiros.
- Tester: **220 ✅**.
- Varredura de cenas (10 pedidos): city 116, fps 23, sports 43,
  fishing 36, racing 32, platform 14, sandbox 35, triplo 76,
  endless 119, fighting 3 — **0 erros híbridos** em todos.

## Por provar no telemóvel do Joao

Cabeçalho v297, cidade a abrir sem congelar, carros a parar no
vermelho, peões nos passeios, entrar/conduzir/sair do carro (Y),
toque/FPS/som, e feedback Fixe/Mais ou menos/Não fixe dentro da app.
