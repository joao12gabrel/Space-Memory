# v238 — Memória semântica + Recast + mapa prompt/foto/planta + memória exata + partilha offline

Marcador: `memoria-semantica-recast-mapa-projeto-partilha-v238`

## Memória semântica local
- Embeddings leves próprios (tokens PT normalizados + sinónimos + trigramas, 256 dimensões, cosseno), privados no telemóvel, sem servidor/chave/download pesado. Honesto: não é um modelo neural grande (Transformers.js foi rejeitado pelo peso no Android).
- Recorda decisões/feedback/jogos do projeto ativo + global; nunca outros projetos nem segredos (filtro de chaves/tokens).
- Chat: `/memoria X`, “o que lembras sobre X?”, “lembra-te que …”. O router injeta recordações relevantes no prompt.

## Recast navmesh
- `@recast-navigation/core` + `@recast-navigation/generators` 0.44.0 (MIT), lazy só no preview (chunk WASM ~728 kB / 220 kB gzip).
- Navmesh de terreno + sólidos; NPC/inimigos/animais calculam caminho e contornam casas/árvores/paredes, mantendo objetivos/ataques/semáforos dos cérebros locais. Cache por ator, cleanup ao fechar.
- Fallback A* em grelha determinístico se o WASM falhar; caminho que cruze sólido é corrigido pelo A*.

## Mapa por prompt, foto ou planta
- Prompt: ambiente, casas entráveis, escadas/subterrâneo, semáforos, moedas, muros/torres, ponte, mundo aberto/fechado.
- Foto/planta anexada + “faz mapa desta planta”: grelha 24×18 de cores → paredes/água/árvores/estradas/casas/moedas editáveis.
- Preserva jogador/NPC/missões/regras. Honesto: interpretação jogável, não reconstrução arquitetónica exata.

## Memória exata de projeto
- Diário cronológico por jogo: nome, prompts, decisões, feedback, música, mapa, regras, missões.
- “chama o jogo X”, “continua o projeto X”, “o que decidimos neste projeto?”, `/projetos`. Apagar só com confirmação explícita e apaga a memória desse projeto.

## Partilhar jogo por link offline
- Botão **Partilhar jogo (link offline)** no estúdio e “partilha o jogo” no chat: jogo comprimido (gzip) no `#jogo=` do URL, sanitizado (sem segredos/imagens pesadas). Amigos abrem e jogam sozinhos, sem servidor. Importar faz backup automático do projeto atual.
- Link demasiado longo → fallback honesto HTML/PWA. Jogar juntos online precisa de servidor realtime (ex.: Colyseus no Render); não se finge multiplayer.

## Testes
- TypeScript limpo; testes dirigidos: memória semântica (recall + isolamento + segredos), A* contorna parede, **Recast real** contorna parede (4 waypoints), mapa prompt/planta, diário de projeto, partilha round-trip sem leak.
- Build Vite OK; tester completo 191/191.
- Prova final (toque/FPS/som/partilha no Android) é no telemóvel do João, confirmando **v238** no cabeçalho.
