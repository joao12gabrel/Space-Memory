# v394 — Imagem leve no telemóvel (sem limite de API)

Pedido do Joao: modelos leves, não pesados; objetivo reutilizar, aprender e
ensinar a IA a melhorar — não imagem XPTO. APIs externas com limite = zero.

## Pesquisa (licença/tamanho reais)
- **NanoDiffuser SDXS-512 DreamShaper Q4/Q8 — escolhido**: ~382 MiB, 1 passo,
  WebGPU ONNX, CreativeML OpenRAIL++. CLIP Q4 63MiB + U-Net Q4/Q8 313MiB +
  TAESD fp16 2,4MiB. Qualidade modesta 512px assumida.
- TinySD WebGPU Q4: ~500–595MB, OpenRAIL-M, 4–8 passos + CFG — reserva.
- LCM Dreamshaper v7: repo MIT/base OpenRAIL-M, ONNX ~1–2GB — pesado telemóvel.
- SD-Turbo ONNX fp16: ~2,5GB, licença Stability não-comercial — excluído.
- Bonsai Image Diffusers.js: Apache-2.0 mas ~2,1–3,9GB — excluído telemóvel.

## Implementado
- Rota defeito **📱 Leve telemóvel** nas Imagens: Enter gera no processador
  via ONNX Runtime Web WebGPU (MIT) + Transformers.js (Apache-2.0), sessões
  sequenciais CLIP→U-Net 1 passo→TAESD p/ poupar memória.
- Primeira vez pede confirmação e descarrega ~382MiB; fica em Cache API e
  reutiliza sem descarregar, sem token, sem Kaggle, sem limite de API.
- Sem WebGPU/shader-f16: erro honesto, rota Direto SDXL continua reserva.
- **Fixe/Não fixe** no resultado: lições locais (prompt/seed/modelo/veredito)
  exportáveis JSONL para destilação. Honesto: ainda não é treino do modelo.
- Resultado cai na Galeria, enviar para chat mantém-se.

## Por provar
Geração real no Android do Joao (WebGPU/shader-f16 do aparelho, tempo e
qualidade). Não chamar provado sem esse teste.
