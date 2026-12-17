# v392 — imagem direta aberta, sem Kaggle/token

Joao rejeitou gerar imagem por Kaggle/token por pedido e serviços de poucas imagens; quer open source.

Pesquisa: FLUX.1 Schnell Apache-2.0, 4 passos, mas 12B: NF4/GGUF ~12GB com encoders, ~10GB VRAM — não cabe telemóvel. WebGPU SD-Turbo ONNX q4f16 1,77GB, memória ~4,45GB, licença Stability não-comercial; fp16 2,58GB. Diffusers.js Bonsai/FLUX.2 Klein Apache-2.0 3,9GB. Servidor próprio Render/AppOnFly sem GPU não gera.

Rota defeito: SDXL aberto (CreativeML OpenRAIL++-M) direto do telemóvel via OVH AI Endpoints anónimo (2/min/IP, CORS *, sem token), reserva AI Horde anónimo (modelos abertos, fila voluntários). Bug corrigido: modelo era stable-diffusion-xl-base-1-0/768 (404/422) -> stable-diffusion-xl-base-v10/1024. Teste real: HTTP 200 em 16,6s, PNG 1024.

Enter nas Imagens e pedido no chat geram já e guardam na Galeria com destaque. Kaggle/LCM fica só opcional (imagem->imagem/avançado), não defeito.
