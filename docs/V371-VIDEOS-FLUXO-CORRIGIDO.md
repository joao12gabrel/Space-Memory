# v371 — Vídeos: fluxo corrigido (teste browser 2026-12-17)

Bugs do teste: «Gerar» só descarregava o notebook e abria o Kaggle
genérico sem instruções nem escolha; contadores contraditórios;
palco misturava estados; prompt não limpava; formulário não
persistia; foto duplicada e «Limpar foto» sem foto; avisos
duplicados/cortados.

## Correções
- **Folha de passos** ao tocar «▶ Gerar»: escolha Kaggle ou Colab,
  nome exato do `.ipynb`, upload/import, ligar GPU, Run All,
  descarregar `clipe.mp4`, importar na Biblioteca (Ficheiro) e
  parar a sessão. Botão descarrega o notebook e abre o site escolhido.
- **Contadores coerentes**: «por gerar» = fila + notebook
  descarregado em todo o lado (cabeçalho, banner, stats).
- **Palco com um só estado** (`videoStageState`): foto / ideia /
  último clipe / pedido / vazio — o selo descreve o que se vê.
- **Prompt limpa** ao guardar o pedido; **formulário persiste**
  (modelo, modo, prompt, negativo, segundos, resolução, referência
  e foto leve) em `sm_video_draft_v371`.
- **Foto sem duplicar**: preview grande no modo imagem, composer só
  indica; «Limpar foto» só aparece com foto.
- **Aviso único** visível nas duas áreas, com fechar e texto sem
  cortes; banner de pendentes curto e some com a folha aberta.

Sem geração falsa, sem jogos. Testes: `validateVideoFlowFixes`,
tsc limpo, build Vite OK, tester completo verde. Prova pendente no
telemóvel: cabeçalho v371, folha de passos, importar clipe real.
