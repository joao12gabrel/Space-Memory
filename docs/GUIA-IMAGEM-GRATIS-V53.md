# Imagem grátis >20/dia — verdade das quotas (2026-12-13)

Objetivo do Joao: gerador com mais de 20 imagens/dia para treinar a nossa IA.
Conclusão honesta: **não existe API comercial com free tier generoso renovável**
além de Cloudflare/OVH/Kaggle. Web grátis ≠ API grátis.

| Rota | Grátis real | Limite | Estado na app |
|---|---|---|---|
| OVHcloud SDXL base | Sim, sem chave | 2 req/min/IP, lento (~1–2 min/img), modelo retira 2027-02-10 | ✅ principal v53, testado ao vivo |
| Cloudflare Workers AI | 10.000 neurons/dia | Leonardo Phoenix ~2.370/img (4/dia); SDXL-Lightning beta ~0 neurons → >20/dia eco | ✅ eco |
| Kaggle SDXL (nossa) | ~30h GPU/semana T4 x2 | Lotes, não instantâneo; fila de prompts → notebook → importar | ✅ fila v53 |
| Hugging Face Inference | Crédito pequeno, esgotado (402) | Spaces ZeroGPU: 5 min GPU/dia conta grátis | ✅ reserva |
| Stability AI | 25 créditos UMA vez | ~8 Core (3cr) ou ~27 SDXL (0.9cr), não renova | ✅ slot+router |
| Novita | Voucher novo utilizador variável ($0.5–$10 promoções) | SDXL barato; confirmar na conta | ✅ slot+router |
| OpenRouter | Free = texto 50 req/dia | Imagem é paga; sem modelo imagem :free | ✅ slot (pago) |
| Together | Sem trial atual, 1ª compra ≥$15 | SDXL ~$0.0019/img | ✅ slot (pago) |
| Replicate | Sem free tier garantido | Pago por uso; free runs pontuais não publicados | ✅ slot (pago) |
| fal.ai | Sem free tier | Pago, SDXL ~$0.003/MP | ✅ slot (pago) |
| Segmind | Pago, recarga mín. $10 | — | ✅ slot (pago) |
| Leonardo | Web 150 tokens/dia | API separada paga | ⚪ slot informativo |
| Ideogram | Web ~30 créditos/semana (contas elegíveis) | API paga | ⚪ slot informativo |
| Recraft | Web créditos diários, uso pessoal | API paga | ⚪ slot informativo |

Sem Pollinations/Puter/FLUX/NVIDIA, como o Joao ordenou.

## Como passar 20/dia
1. OVH sem chave já gera (2/min por IP do Render — partilhado, pode dar 429).
2. Cloudflare eco com a chave do Joao: Lightning beta quase não gasta neurons.
3. Lotes grandes para treino: fila Kaggle (dezenas/centenas por sessão GPU).
4. Stability/Novita: créditos únicos para qualidade pontual.

Chaves: coladas pelo Joao em Imagens/Definições, guardadas só no telemóvel
(localStorage), enviadas por pedido à nossa API Render que chama o provedor.
Nunca no chat, nunca no Git.
