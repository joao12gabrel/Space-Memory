# v370 — Harness: variantes, comparação e lição (vídeo + imagem)

Joao (2026-12-17 00:21 WET) enviou reel sobre Harness2 (Google
Research): o agente corre a mesma tarefa com várias versões de
instruções, compara, fica com a melhor e guarda a lição — sem mexer
no modelo. Pediu essa função na app, no vídeo e na imagem.

## O que mudou (implementação própria, sem copiar código)
- Novo `harnessLoop.ts` + `HarnessPanel.tsx`, ligado ao composer de
  Vídeos e ao composer de Imagens.
- Botão «🔁 Comparar variantes»: 4 versões do mesmo prompt
  (Original; Câmara/Composição; Luz + emoção; Completa).
- Comparação visível: pontuação /100, barra, critérios ✓/✗
  (clareza, sujeito/ação, câmara/composição, luz, emoção/estilo,
  movimento/detalhe), 🏆 na melhor.
- Fixe/Não fixe por variante manda mais que os critérios (+30/−30)
  e reordena; «Usar esta» mete a variante no prompt.
- Lição guardada localmente (runs + lições, máx. 30) e mostrada na
  próxima vez («💡 Lição da última vez»).

## Honestidade
Não treina nem muda o modelo, não gera vídeo/imagem. A pontuação é
por critérios locais de escrita (não é IA); o voto do Joao decide.

## Testes
`validateHarnessLoop`, tsc limpo, build Vite OK (marcador v370 no
bundle), tester completo verde. Prova pendente no telemóvel:
cabeçalho v370, comparar variantes em Vídeos e Imagens, Fixe numa
variante, lição na vez seguinte, feedback dentro da app.
