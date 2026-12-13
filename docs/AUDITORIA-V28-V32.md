# v28–v32 — objetos/SVG/CFG, Reel, APIs, par principal, Meta

## v28 Objetos, vetores, CFG, arte programada
Ver `EDITOR-OBJETOS-SVG-CFG.md`. COCO-SSD lazy-load no editor, regiões
nomeadas pt-PT; SVG por quantização de cor com editor de código; CFG/seed/
passos (Pollinations só expõe seed+model; CFG real na fila ComfyUI/Kaggle);
arte e vídeo WebM programados, rotulados.

## v29 Reel: Nemotron 3 Ultra + OpenCode
Reel do Joao: NVIDIA Nemotron 3 Ultra grátis + OpenCode. Instalado como rota
nomeada via OpenRouter `nvidia/nemotron-3-ultra-550b-a55b:free` (precisa da
chave OpenRouter grátis; limites free 20 req/min, 50/dia partilhados).
OpenCode é agente de código open-source para PC — registado como rota de
programação, não corre no telemóvel. Imagem: FLUX.1 schnell (Apache-2.0)
rota de qualidade por omissão; Turbo rápido; SDXL/FLUX CFG na fila Kaggle.

## v30 Mais APIs grátis ao lado do Groq
Cerebras (~1M tokens/dia, contexto 8K), SambaNova (20 req/dia/modelo,
200K tokens/dia), Mistral (free com créditos mensais), Gemini AI Studio
(free tier; Google pode usar dados grátis), Hugging Face (crédito mensal
pequeno), Together (trial, não free permanente). Campos+Testar nas
Definições, chaves só no aparelho, router com reservas automáticas.
CORS pode bloquear alguns no browser — Testar diz a verdade.

## v31 Par principal Llama + NVIDIA
Llama 3.3 70B via Groq = chat rápido principal. NVIDIA NIM + Nemotron 3
Ultra = segundo cérebro (planeamento, raciocínio, visão, reserva forte).
Restantes APIs = reservas.

## v32 Meta e imagem
Llama não cria imagens. Meta tem API de imagem para programadores (Muse
Image, Meta Model API) mas é paga (~$0,01/imagem, sem free tier) — com a
regra só-grátis do Joao, não é o gerador principal. Principal grátis:
FLUX.1 schnell. Da Meta, grátis/open: Llama, SAM 2 e DINOv2 (visão, rota
Kaggle). Movie Gen nunca lançado para programadores.
