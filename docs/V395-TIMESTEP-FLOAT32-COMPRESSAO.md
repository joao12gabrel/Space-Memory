# v395 — Timestep Float32, fallback direto e compressão de modelos

## Erro real no Android do Joao
`OrtRun(): Unexpected input data type. Actual: tensor(float16), expected: tensor(float)`.
Não era o telemóvel: era erro de código. O timestep do U-Net NanoDiffuser
espera **float32**, mas a v394 enviava float16.

## Correção
- `makeNanoTimestepTensor`: `new ort.Tensor('float', new Float32Array([999]), [1])`.
- Contrato validado antes do U-Net: timestep `float`/Float32Array;
  sample e encoder_hidden_states `float16`. Tipo errado falha com mensagem
  clara antes do OrtRun.
- **Fallback direto**: se o modelo leve falhar (tipo, WebGPU, download),
  tenta automaticamente a rota Direto SDXL e etiqueta a imagem como
  fallback — o Joao não fica sem imagem nem com erro seco.

## Ideia do Joao: comprimir modelo pesado para qualquer dispositivo
Avaliação honesta: sim, é o caminho — mas comprimir não é só encolher o
ficheiro; é preciso medir tamanho, RAM, tempo e qualidade em cada etapa.

1. **Quantização** (já usada: Q4/Q8 no NanoDiffuser ~382MiB): Q4/Q8/INT8/FP16
   por camada, camadas sensíveis em precisão maior. Ganho grande de tamanho
   e memória, perda pequena se bem calibrada.
2. **Pruning**: remover canais/blocos pouco usados + fine-tune curto.
   Só aceitar se a validação Fixe/Não fixe não cair.
3. **Destilação**: professor pesado ensina aluno leve de 1–4 passos
   (é assim que SDXS/LCM/Turbo nascem). Dataset certo/errado do Joao
   (Fixe = certo, Não fixe = correção) alimenta esta etapa.
4. **Qualquer dispositivo**: gate por WebGPU/RAM/espaço antes de descarregar,
   download uma vez em cache reutilizável, resolução/passos adaptados ao
   aparelho e fallback direto honesto quando não cabe.

Limites: modelo muito comprimido perde qualidade/detalhe (assumido: base
baixa para subir); treino/destilação a sério precisa GPU (Kaggle/Colab) e
muitos exemplos validados — ainda não feito, roadmap registado.

## Por provar
Geração leve real no Android do Joao após v395 (timestep corrigido) e,
se falhar, entrada pela rota Direto na Galeria.
