# v426 — SDXL aluno junto com FLUX (FLUX não sai)

Pedido do Joao (2026-12-17 20:43 WET): adicionar SDXL ao Space Memory
JUNTO com o FLUX; o FLUX não é para tirar.

- Modos mantidos: 🎨 FLUX só (professor, Cloudflare, contador v425
  intacto) · 🎨 A nossa só (SDXL no Kaggle, sem gastar quota FLUX) ·
  🎨 Ambas (FLUX vs SDXL, mesmo prompt, comparar e julgar).
- Ouvinte `training/fila-kaggle/aluno-fila.ipynb` passa de SD1.5 para
  SDXL base aberto: `stabilityai/stable-diffusion-xl-base-1.0`,
  licença CreativeML OpenRAIL++-M verificada no model card/LICENSE.
  fp16 na T4, 1024×1024 (768×1024 / 1024×768), 28 passos DPM++ Karras,
  CFG 3–10, negative do pedido ou padrão, seed do pedido.
- Envio raw PNG para `/image/inbox?requestId=...` com RENDER_TOKEN dos
  Kaggle Secrets e metadados deste pedido (title/prompt/model=
  sdxl-kaggle-aluno/format/cfg/seed). A app usa `meta.model` para
  etiquetar «Kaggle · SDXL aberto (aluno)», licença OpenRAIL++-M e
  dimensões certas; título/alt vêm do prompt do próprio pedido —
  corrige o alt-text trocado («gaivota») de testes antigos.
- Fila enfileira `model: 'sdxl'` (chat e Imagens).
- Sem segunda conta Cloudflare, sem quota evasion, sem chaves/tokens
  em chat/memória/código.

Limites honestos: «A nossa» só gera com a sessão Kaggle ligada uma vez
(Run All no ouvinte); não é instantâneo. 1ª vez descarrega ~7GB de
pesos (minutos); depois ~1–3 min/imagem na T4. SDXL base ainda não é
modelo treinado nosso — é o aluno aberto a melhorar com feedback/
datasets/LoRA. Prova real seguinte: ligar o ouvinte SDXL no Kaggle,
pedir «A nossa» (banana numa mesa ou animal), confirmar chegada à
Galeria com etiqueta SDXL e comparar com FLUX em Ambas. Android do
Joao é a prova final.
