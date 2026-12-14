# NVIDIA Nemotron 3 Ultra direto v93 (2026-12-14)

Pedido do Joao: o slot NVIDIA faltava nas Definições.

## Como obter a chave (grátis)
1. Abrir https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b
2. Sign in / NVIDIA Developer Program (grátis, sem cartão; pode pedir
   verificação por telemóvel).
3. Get API Key / Generate API Key, ou
   https://build.nvidia.com/settings/api-keys
4. Nome `Space Memory`, gerar e copiar a chave `nvapi-...` (pode ser mostrada
   uma vez).
5. Colar só em Definições → Chave NVIDIA e tocar Testar. Nunca no chat.

## Integração
- Modelo fixo `nvidia/nemotron-3-ultra-550b-a55b` (550B MoE/55B ativos,
  contexto 1M, text-only, OpenMDW-1.1).
- A API NVIDIA não envia CORS para chamadas diretas do browser, por isso a app
  chama o nosso Render `POST /nvidia/chat`; o Render encaminha para
  `https://integrate.api.nvidia.com/v1/chat/completions` e não guarda nem
  regista a chave. A chave fica só no telemóvel e fora dos backups.
- Crítico: Nemotron direto primeiro se houver chave; sem chave ou se falhar,
  OpenRouter `nvidia/nemotron-3-ultra-550b-a55b:free` é o fallback.
- Reserva de geração depois de Zro e antes do Render; preferência manual
  "NVIDIA Nemotron 3 Ultra direto primeiro (trial)" disponível.
- Dual AI Economizar Gemma ~30%, memória/regras/lições e anti-repetição intactos.

## Limites e privacidade
- Trial grátis só para prototipagem/teste interno/avaliação, não produção;
  produção exige subscrição NVIDIA AI Enterprise ou fornecedor terceiro.
- A NVIDIA não publica o limite exato por modelo. Relatos de até ~40
  pedidos/min partilhados; o teto da conta aparece no topo de
  build.nvidia.com depois do login. Pode mudar ou ser removido sem garantia.
- OpenRouter :free fallback: 20/min e 50/dia partilhados (1.000/dia após
  comprar pelo menos 10 créditos).
- Não enviar dados confidenciais/pessoais. Pelos NVIDIA API Trial Terms, a
  NVIDIA pode registar e usar conteúdo/respostas para melhorar produtos e
  modelos e para segurança/fraude/abuso.

Honesto: a resposta real com a chave do Joao e o redeploy do Render só se
provam no telemóvel dele com Testar.
