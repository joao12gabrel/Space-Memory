# v33 — Hotfix congelamento + novo gerador de imagem

## Causa raiz (reproduzida em DOM com todos os scripts)
O `clarify()` do v27 reescrevia o texto "sem URL" das Definições a cada
mutação do DOM. Cada reescrita gerava nova mutação -> ciclo infinito de
MutationObserver -> página congelada: menu ☰/⚙️ nunca apareciam, botões
antigos voltavam ao fluxo, loading infinito. Corrigido: clarify idempotente
(só reescreve texto exato "sem chave"/"sem URL") + guardas v33 (overlay
preso limpo, cartões de APIs movidos para a folha visível, loading >90s
vira erro honesto com retry, composer com espaço reservado).

## Gerador de imagem novo (pedido do Joao: sem o antigo)
1. Nano Banana (Gemini 2.5 Flash Image) via Puter.js — principal, sem
   chave, allowance grátis da conta Puter, Android/browser. Script Puter
   já não bloqueia o arranque (async + timeout).
2. NVIDIA SD3.5 Large (chave NVIDIA, protótipo grátis).
3. Cloudflare Workers AI Leonardo Phoenix (conta+token, 10k Neurons/dia).
4. Hugging Face SDXL (token).
5. Arte programada por código (sempre funciona, rotulada).
Meta: Muse Image API é paga sem free tier -> não ligada (só grátis).
Timeouts honestos por rota; biblioteca guarda imagem real, nunca token.
