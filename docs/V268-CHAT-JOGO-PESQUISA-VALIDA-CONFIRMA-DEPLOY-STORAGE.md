# v268 — Chat de jogo pesquisa→valida→confirma + deploy + storage

Deploy/cache: Pages servia v265 com v267 no GitHub. Causas: fila de
deploys com `cancel-in-progress: false` (cada versão esperava pela
anterior) e artefacto `web/` com 27 MB de assets antigos acumulados.
Correção: deploy novo cancela o pendente e o workflow prepara `_pages`
só com index/version/sw/manifest/icon + assets referenciados (seguindo
chunks lazy), sem app-v*.js nem bundles antigos.

Chat de jogo (ideia do Joao): criar jogo já não gera às cegas.
1. Pesquisa género/referências (fontes existentes, sem copiar assets).
2. Valida fontes contra a base do género (mapa/câmara/controlos/regras,
   sistemas liga/desliga sem contradição) com confiança honesta.
3. Mostra plano visual no chat com perguntas e botões
   (✅ Confirmo / corrige: … / cria já sem perguntas).
4. Só gera após confirmação; confirmação/feedback viram base aprendida
   reutilizável (`sm_genre_bases_learned_v268`, máx. 40).
Bases: endless metro fechado, híbrido Subway+tiros, FPS arena, pesca,
corrida, plataformas, aventura/RPG, desporto, puzzle — cada uma com
mapa próprio e só sistemas necessários ligados.

Storage: conversas completas passam para IndexedDB
(`space-memory-projects-v268`, gravações serializadas, hidratação antes
de gravar para não apagar a cópia completa); localStorage guarda só
cópia compacta de arranque. Backup de dados corruptos limitado a
120 KB (antes 2 MB comiam a quota).

Testes: `validateGameGenreBases`, `validateProjectsStorageV268`,
`tsc --noEmit`, build Vite, marcador v268 no bundle, check nas
Definições `chat-jogo-pesquisa-valida-confirma-bases-v268`.
Prova final: Android do Joao — cabeçalho v268, pedir um jogo e ver o
plano antes de gerar, confirmar e ver o jogo, reabrir e confirmar
conversas/galeria intactas.
