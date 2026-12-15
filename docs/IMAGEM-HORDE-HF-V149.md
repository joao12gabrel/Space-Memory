# Imagem: AI Horde corrigido + Hugging Face honesto (v149, 2026-12-15)

Pergunta do João: porque AI Horde demora/dá erro, como funciona Hugging Face, mais geradores grátis?

## Factos verificados (fontes oficiais, 2026-12-15)
- **AI Horde** (aihorde.net/docs): rede de voluntários com GPU; fila por **kudos** (prioridade). Anónimo `0000000000` funciona com a prioridade mais baixa; não há número fixo/dia — espera depende de workers, modelo e fila. Alguns pedidos exigem saldo de kudos à cabeça; `allow_downgrade` reduz definições para caber. Registo grátis em https://aihorde.net/register dá chave própria e prioridade pelos kudos.
- **Hugging Face Inference Providers** (huggingface.co/docs/inference-providers/en/pricing): conta **Free = sem créditos mensais incluídos** (antes houve $0,10); só créditos comprados ou PRO ($2/mês incluídos). `hf-inference` foca CPU desde jul/2025. Endpoint OpenAI-compatível `router.huggingface.co/v1` é para chat; texto→imagem usa clientes HF. Logo: **não é geração grátis** para o João.
- **HF Spaces ZeroGPU** (docs HF): quota GPU/dia por quem chama — 2 min sem login, **5 min conta free**, 40 min PRO; reset 24h após 1.º uso. São demos de terceiros: sem garantia de modelo/fila/termos para usar como motor escondido da app.

## O que mudou
- AI Horde: espera até **3 min** com progresso (fila #, estimativa, tempo decorrido), cancelável (cancela também o job na fila), modelos leves SD1.5 primeiro (Deliberate/Anything Diffusion/stable_diffusion, 512px, 16 steps), `allow_downgrade:true`, `slow_workers:true`. Removidos SDXL/AlbedoBase XL desta rota (pesados, 403 kudos no anónimo). Erros 403/429/fila esgotada explicados em pt-PT sem culpar o utilizador.
- Hugging Face: **não ligado** como motor de imagem (seria pago/402 em conta free, contra a regra só-grátis). Removida função morta de Space Gradio. Definições explicam OVH principal vs AI Horde fila/kudos vs HF sem créditos free + ZeroGPU 5 min/dia; campo de token fica opcional e rotulado honestamente.
- Ordem mantém-se: OVH → Kavel/Render → AI Horde. Sem Pollinations/FLUX/Puter, sem imagem programada.

## Provas / limites
- tsc + build + testador automático + viewport telemóvel: ver relatório da sessão.
- AI Horde anónimo real a partir da máquina do Muse: bloqueado pela política de egresso em background (403 sentinel), não é prova sobre o telemóvel do João. Prova real = teste no Android dele.
- HF sem token/créditos do João: geração não provada nem prometida.
