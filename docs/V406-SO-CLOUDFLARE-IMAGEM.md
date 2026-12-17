# v406 — imagem só ponte Cloudflare (publicada, URL Worker pré-preenchido)

Pedido do Joao (2026-12-17): usar só Cloudflare; retirar Z-Image e StableDiffusion.fr.

- Chat «cria um gato» e Imagens geram só via `generateCloudflareImage` → POST {prompt} ao Worker do Joao → JPEG → chat/Galeria.
- Definições → Imagem Cloudflare: campo URL do Worker pré-preenchido com https://space-memory-ponte.creatorpiano.workers.dev, editável e guardado neste telemóvel; nunca cai para outra ponte.
- Modelo no Worker: FLUX.1 schnell Apache 2.0, 1024×1024, ~57 imagens/dia no grátis (10.000 Neurons/dia, repõe 00:00 UTC).
- Removidos: `zImageTurbo.ts`, `sdFrBridge.ts`, botões/rotas Z-Image e StableDiffusion.fr, fallback licenciado como geração e ramo Meta na rota de imagem.
- URL real pré-preenchido; geração e header v406 servido a confirmar no teste de publicação/Android do Joao.
