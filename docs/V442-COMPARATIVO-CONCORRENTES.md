# v442 — Comparativo com concorrentes e prioridades (2026-12-20)

Pedido do Joao (fase 2 autorizada): estrutura mais profissional face a
ChatGPT/Gemini/Claude (chat), Leonardo/Ideogram/Midjourney (imagem),
Canva (design) e Runway/Pika/Luma (vídeo). Regra desta fase: só
melhorias seguras — sem chaves, contas, pagamentos nem decisões de
negócio. Nada de re-adicionar removidos (jogo, OVH, Leve, zoom/Ken
Burns, Puter, Pollinations).

## Eles têm / nós (ainda) não — ou tínhamos pior

| Padrão deles | Onde se vê | Estado Space Memory antes da v442 |
|---|---|---|
| Definições agrupadas por intenção, 1 linha simples por item, estado visível | ChatGPT (Conta/Personalização/Controlos de dados), Gemini, Claude, Canva | Lista longa de secções técnicas sem índice; estado só dentro de cada secção |
| Memória editável e separada da privacidade | ChatGPT: Definições → Personalização → Memória (ver/corrigir/apagar); privacidade à parte | Memória existia e era editável, mas misturada com treino/estudo; privacidade vivia dentro de Conta |
| Pesquisa global (conversas + criações) | ChatGPT/Gemini/Claude pesquisam conversas; Leonardo/Canva pesquisam assets | Pesquisa por área (conversa, galeria) — sem uma pesquisa única |
| Estados vazios que ensinam + 1 ação | Todos: ecrã vazio explica o valor e oferece o primeiro passo (exemplos) | Conversa e Galeria já ensinavam; Vídeos dizia só «Sem pedidos ainda» / «Biblioteca vazia» |
| Onboarding por exemplos, sem tour | ChatGPT/Gemini (sugestões), Ideogram/Leonardo (prompts de exemplo) | Conversa já tinha cartões de exemplo; Galeria/Vídeos não |
| Variantes/versões com escolha | Midjourney (U/V), Leonardo/Ideogram (batch/remix), Runway/Pika (takes) | Comparação FLUX vs SDXL e harness de prompt; variantes 2–4 da mesma geração ainda não |
| Fila honesta com estado e custo | Runway/Pika/Luma (fila, créditos por segundo, ETA) | Fila de vídeo honesta (não gera sozinho) e teto de fila de imagem (v441); sem ETA/custo por pedido na UI |
| Galeria com lixo/restaurar | Canva/Leonardo (trash com retenção), Google Fotos | Apagar é definitivo (com confirmação); Fixe protegido nos vídeos; sem lixo/restaurar |
| Acessibilidade: toque ≥44px, foco visível, aria em ícones | Padrão WCAG/plataformas; Canva/ChatGPT com ajustes de acessibilidade | Base já tinha ≥44px/foco/reduced-motion, mas chips de 36–40px escapavam e não havia ajustes do utilizador |
| Conta/planos/quotas claros | Todos mostram plano, uso e limites | Uso local honesto existe; planos/pagamentos são decisão do Joao (fora desta fase) |

## Nós temos / eles não (a nossa diferença)

- **Chat + imagem + vídeo + galeria + editor num só sítio, mobile-first**:
  nenhum concorrente junta os cinco a pensar primeiro no telemóvel sem
  computador. ChatGPT/Gemini/Claude não têm galeria/editor/vídeo próprios;
  Leonardo/Ideogram/Midjourney não têm chat com memória; Runway/Pika/Luma
  não têm chat nem editor de imagem; Canva não gera vídeo por modelo aberto.
- **Professor/aluno com Fixe/Não fixe**: FLUX (Cloudflare) ensina, a nossa
  SDXL (Kaggle) aprende com o gosto da pessoa — os concorrentes aprendem
  para eles, não para um modelo nosso que fica nosso.
- **Texto com ortografia garantida por código**: imagem limpa + tipografia
  composta por código (v440/v441) — Ideogram acerta muitas vezes, nós
  acertamos sempre no texto composto, em qualquer língua.
- **Chaves e dados no telemóvel primeiro**: sem conta nada fica bloqueado,
  login ≠ consentimento, backup sem chaves. Os concorrentes exigem conta
  e guardam tudo nos servidores deles.
- **Honestidade de estado**: a app diz quando não está a gerar, quando uma
  rota está em baixo e quem respondeu — sem fingir (sem zoom como vídeo,
  sem respostas enlatadas).

## Prioridades

### P0 (feito na v442, seguro)
1. Definições por intenção com índice, âncoras e estado visível:
   Conta · Personalização · Modelos e chaves · Criação · Privacidade e
   dados · Aparência e acessibilidade · Ajuda e sobre. Secção
   RENDER_TOKEN intacta (funcionava — screenshot do Joao confirma).
2. Privacidade separada da Conta (consentimentos, exportar, memória).
3. Acessibilidade ajustável: texto maior, reduzir animações, contraste
   reforçado (guardado no telemóvel); foco visível reforçado; chips da
   Conversa a ≥44px; `aria-expanded` nas secções das Definições.
4. Estados vazios que ensinam + 1 ação em Vídeos (pedidos, biblioteca,
   filtro) e ação principal + exemplo na Galeria.
5. Versão visível nas Definições e em Ajuda e sobre.

### P1 (próximo, precisa de desenho/decisão do Joao)
- Variantes 2–4 por geração com escolha e gosto guardado — **não feito
  na v442**: cada variante FLUX gasta da quota diária (~57/dia) e a
  escolha precisa de UI de comparação sem clutter; fazer com teto
  visível («3 variantes = 3 imagens da quota») e confirmação do Joao.
- Pesquisa global única (conversas + galeria + vídeos).
- Lixo/restaurar na Galeria e Biblioteca (retenção tipo 30 dias).
- Compor texto à chegada SDXL/Kaggle (herdado da v441).
- Fila com ETA/custo estimado por pedido (sem prometer tempos falsos).

### P2 (depois)
- Versões/histórico por criação (antes/depois já existe no editor).
- Onboarding curto por exemplos na primeira abertura (sem tour forçado).
- Coleções/pastas inteligentes e partilha — só quando o Joao decidir
  abrir; nada público sem filtro de conteúdo e conta verificada.

## Fontes principais

- OpenAI Help Center — Memória no ChatGPT (Definições → Personalização →
  Memória; ver/corrigir/apagar): https://help.openai.com/pt-pt/articles/8590148-memory-in-chatgpt
- OpenAI Academy — Personalizar o ChatGPT (instruções vs memória):
  https://openai.com/pt-PT/academy/personalization/
- Ideogram/Leonardo (tipografia, batch/remix, canvas, LoRA):
  https://www.imagine.art/insights/what-is-ideogram-ai ·
  https://www.aicentralresources.com/compare/leonardoai-vs-ideogram-40
- Runway/Pika/Luma (texto→vídeo, imagem→vídeo, edição, créditos/fila):
  https://www.documentarytube.com/blog/ai-video-effects-generator/ ·
  https://www.ainav.tools/articles/runway-vs-luma-vs-pika-generative-video

Nota: preços/planos dos concorrentes mudam; este relatório compara
estrutura e padrões de UX, não preços. Verificar ao vivo antes de
qualquer decisão comercial.
