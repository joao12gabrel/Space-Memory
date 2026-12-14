# NVIDIA mesma chave — vários modelos trial v99

Verificado no catálogo oficial build.nvidia.com em 2026-12-14: todos os modelos oferecem free trial sem cartão; mesma base `integrate.api.nvidia.com/v1` e mesma chave nvapi-.

Modelos ligados (allowlist no Render):
- `nvidia/nemotron-3-ultra-550b-a55b` — texto/código/raciocínio, text-only.
- `nvidia/nemotron-3.5-super-vl-120b-a12b` — visão/código/multimodal.
- `moonshotai/kimi-k3.1-pro` — código/visão, contexto 1M.
- `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning` — visão/omni/OCR.

Seletor nas Definições: Automático recomendado ou modelo preferido. Automático troca para o próximo se falhar/quota; com imagem salta o Ultra text-only. Trial só prototipagem/teste interno, não produção; limites por modelo/conta podem mudar, relatos até ~40/min. Sem dados confidenciais.
