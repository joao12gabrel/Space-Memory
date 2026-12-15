# v170 — Detetar texto/logo pequeno e apagar com textura envolvente

Pedido do João (04:01): se a foto tem um texto/logo pequeno (ex.: "VIP" à
esquerda, logo de uma IA), a app deve identificá-lo, apagá-lo e preencher
com a cor/textura restante da imagem — sem blur.

## Como funciona (Editor → Limpar → Apagar texto/logo)
- **🔎 Detetar texto/logo pequeno**: deteção local instantânea (traços de
  alto contraste nas faixas de borda/cantos, agrupados em linhas tipo texto;
  sem chave nem quota) + confirmação pela **visão IA** (OpenRouter/NVIDIA/
  Gemini/Gemma, chaves só no telemóvel) quando há chave guardada. A visão
  recebe instrução para ignorar título grande, matrícula/placas/roupa e o
  sujeito principal.
- Só marcas **pequenas** passam (largura ≤60%, altura ≤24%, área ≤11%):
  título grande nunca é apagado por esta via.
- **Prévia obrigatória**: caixas a âmbar (candidata) / verde (selecionada)
  sobre a imagem + lista com nome, fonte (visão/local), confiança e % da
  imagem. Nada é apagado sozinho; o João escolhe.
- **🧹 Apagar selecionadas**: máscara precisa só dos traços dentro da caixa
  (diferença para o fundo local estimado; se a segmentação falhar, caixa
  pequena inteira) + inpainting de **textura real** v169 (copia remendos
  vizinhos reais — estrada/erva/pele com grão, sem mancha de blur).
  Guarda: recusa se apanhar >20% da imagem. Desfazer volta atrás.
- Sem deteção ou sem chave de visão: mensagem honesta e o método manual
  continua (passar o dedo só nas letras, apaga ao levantar).

## Testes
- Sintético: "VIP" branco sobre fundo texturado — deteção local encontrou a
  caixa no canto (confiança 0,71), máscara 0,75% da imagem, inpainting
  removeu todo o branco (0 píxeis) sem tocar fora da zona.
- Parse da visão: caixa VIP 0-1000 aceite; título grande rejeitado.
- `tsc --noEmit`, build Vite e testador automático (check v170).

## Limite honesto
Deteção local é candidata (pode apanhar detalhe da cena nas bordas) — por
isso a prévia/confirmação. Prova final no telemóvel do João com uma foto
com logo real e as chaves dele para a parte da visão.
