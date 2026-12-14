# NVIDIA Nemotron 3 Ultra v91 (2026-12-14)

Reel do Joao (https://www.instagram.com/reel/Dg5KGygTGza/, @felipetambara.ia):
NVIDIA Nemotron 3 Ultra com chave grátis no build.nvidia.com ligado ao OpenCode.
Texto no ecrã confirma o ID `nvidia/nemotron-3-ultra-550b-a55b`.

Verificado:
- 550B total MoE / 55B ativos por token, contexto até 1M tokens, text-only (sem imagem/áudio).
- Pesos abertos sob OpenMDW-1.1, uso comercial e não comercial permitido.
- API NVIDIA direta: endpoint grátis de prototipagem em build.nvidia.com
  (OpenAI-compatível), governado pelos NVIDIA API Trial Terms; limites de
  pedidos não publicados oficialmente (relatos ~40/min, sem garantia) e
  produção exige licença NVIDIA AI Enterprise. Não ligado direto: exigiria
  nova chave NVIDIA no telemóvel e o Joao já tem chave OpenRouter guardada.
- OpenRouter `nvidia/nemotron-3-ultra-550b-a55b:free`: $0, contexto 1M,
  limites :free partilhados 20 pedidos/min e 50/dia (1.000/dia após comprar
  pelo menos 10 créditos). Privacidade: prompts podem ser retidos e usados
  para melhorar produtos NVIDIA — nunca enviar dados confidenciais/chaves.
- Pesos locais são enormes (centenas de GB mesmo quantizados): não correm no
  telemóvel nem no Kaggle grátis; só API.

Integração v91 (pedido explícito do Joao, reabre só este modelo NVIDIA texto):
- Crítico OpenRouter nomeado: verifica código/raciocínio/factos depois do
  Gemma; se o Nemotron gerou, o Groq verifica; `openrouter/free` é fallback.
- Reserva de geração de texto na rota OpenRouter (economia Dual AI e complexo).
- Text-only: com imagem/vídeo anexado é saltado para modelo com visão.
- Dual AI Economizar Gemma ~30%, memória/regras/lições e anti-repetição intactos.
- Sem Pollinations/FLUX/Puter/Meta paga; imagem continua OVH/Kavel/AI Horde.

Honesto: resposta real com a chave OpenRouter do Joao só se prova no telemóvel dele.
