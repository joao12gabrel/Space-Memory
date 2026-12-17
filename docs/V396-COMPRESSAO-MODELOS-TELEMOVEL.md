# v396 — Compressão de modelos para telemóvel

Melhor opção atual: NanoDiffuser SDXS-512, destilado 1 passo, Q4+INT8+TAESD, ~382MiB, OpenRAIL++, ONNX Runtime Web (MIT) + Transformers.js (Apache-2.0). TinySD ~500MB/4-8 passos reserva; LCM ~1-2GB pesado; Diffusers.js Apache-2.0 mas Bonsai ~3.9GB, reserva computador. Pipeline futuro: quantização Q4/Q8/INT8, pruning estruturado, destilação professor→aluno com Fixe/Não fixe. Gate v396 decide cache/download/sem WebGPU/sem espaço e fallback direto honesto.
