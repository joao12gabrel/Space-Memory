# v277 — Futebol apito final + campo sem árvores + feedback sem menu + banner

- Futebol: tempo 120s→180s; no fim, apito final decide por golos
  (won/lost), nunca mata o jogador nem acaba por scoreTarget herdado
  de outro género (causa do "acaba cedo/morre" no fim da ronda).
- Árvores: render Three + Realistic + colisores excluem o retângulo
  do campo (x ±9.5, z -19.5..7.5; linhas x±8, z-18..6) quando
  sceneKind=sports. Fora do campo continuam.
- Feedback: abrir ⭐ pausa sem mostrar o menu do jogo por cima
  (menu só com menuOpen ou pausa manual); painel centrado,
  max-height 92% com scroll (horizontal pequeno não corta).
- Banner atualização: tocar "atualizar" desregista service workers
  e limpa caches antes de recarregar (não volta em loop com bundle
  antigo); dispensar ✕ persiste em localStorage.

Testes: tsc, build, validateBlueprintEcs via tsx.
Prova final Android do Joao: cabeçalho v277, futebol sem árvores no
campo e apito final sem morte, feedback sem menu, banner some.
