# v280 — Deploy leve + GLB default + analógico + futebol + banner
- Causa Pages preso v277: workflow remoto envia web/ inteira; artefacto
  github-pages 86 MB (assets antigos acumulados, nunca apagados) e o
  deploy-pages falhou "No artifacts named github-pages" (runs v278/v279).
  Correção: assets antigos nao referenciados reduzidos a stub num commit;
  artefacto volta a ~tamanho da versao atual. Workflow novo (prune +
  cancel-in-progress) continua sem permissao de push (403) — nao incluido.
- Banner repetia "Nova versao v277" ja em v277: app/index.html CURRENT
  ficou 276 desde v276. Agora CURRENT=280 (=appVersion=version.json,
  tester verifica), banner some quando atualizado/dispensado e limpa
  SW/caches ao atualizar.
- Jogador GLB por omissao: KayKit Knight CC0 leve da fonte (Draco/Meshopt/
  KTX2 ja no loader; Android/PC mesmo modelo, sem pesar Pages). Mapa
  generico e jogos novos (blueprint) nascem GLB; preview passa a controlar
  GLB (antes excluía kind glb); sanitize aceita GLB so-sourceUrl; papel
  Jogador permitido a GLB animado no Estudio/sceneDocument. Bola/sprite/
  GLB escolhido mantem-se. Sem rede: malha de reserva, nao finge.
- Analogico PSP: telemovel (pointer coarse / touch sem rato fino) mostra;
  PC com rato fino nao mostra pad, so teclado/rato.
- Futebol nao acaba cedo: adversarios pressionam mas nao tiram vida/
  matam; pontos nao terminam futebol/pesca; so apito final 180s por golos.
- Prova final Android: cabecalho v280, Knight GLB a andar/correr com
  analogico, futebol 180s sem morrer, banner some.
