# v328 — Completar contorno (remover fundo)

Backlog do Joao (2026-12-15), implementado na execução diária de 2026-12-16.
Até aqui existia só a lição (seed 2026-12-15); agora a função corre a seguir
ao recorte U²-Netp no editor e no recorte para trocar de ambiente (chat).

- `completeContour` em `app/src/services/backgroundRemoval.ts`: fecho
  morfológico do alfa (dilatar→erodir, raio 1, ou 2 a partir de 720px no
  lado menor) fecha buracos/falhas estreitos sem o objeto crescer; curva
  suave corta a franja mais fraca; feather só no alfa; banda
  semitransparente descontaminada com F=(C-(1-a)*B)/a (B dos vizinhos
  transparentes); píxeis preenchidos pelo fecho pintados com a cor
  propagada dos vizinhos opacos do objeto. Sem inventar objeto novo.
- Estado no editor mostra os píxeis de falhas fechadas; feedback 👍/👎
  continua a registar método/cobertura para treino futuro.
- Lição diária 2026-12-16 (fecho morfológico) em `seededLessons.ts`.
  Fonte: docs.opencv.org/4.13.0/d9/d61/tutorial_py_morphological_ops.html
- `tests/tester.mjs`: relatório passa a registar a versão real (estava
  fixa em v245) e nova check v328.

Verificação sem chaves: fixture sintético (objeto vermelho/fundo branco,
buraco 2px, entalhe 2px, franja rosa) — buraco fechado (alfa 255),
entalhe pintado com cor do objeto, franja descontaminada; 1536×1024 em
~1,1s nesta máquina. Testador 245 ✅ / 0 ❌, `tsc --noEmit` limpo, build OK.

Falta provar no telemóvel: remover fundo U²-Netp com fotos reais
(animal/carro/pessoa/objeto/fundo complexo), tempo no Android e toque.
