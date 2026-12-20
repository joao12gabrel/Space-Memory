# v450 — Paisagem: redução forte

Screenshots reais do Joao (v449, Android paisagem): vertical
excelente, horizontal com objetos gigantes — botões Minha
galeria/Gerar imagem/Referências enormes, compositor alto, cartão
Criar imagem grande, caixa Neurons com texto grande, comparação
com painéis vazios gigantes, Entrar ainda grande.

Causa: a v449 só encolheu a fonte raiz para 14px, mas os tamanhos
grandes são fixos em px (min-h-[56px], p-3/rounded-[28px],
aspect-square) e não seguem o rem.

Correção só em paisagem baixa (altura ≤560px): raiz 12.5px +
tetos sistemáticos — cabeçalho 36px, Entrar 28px, rail 48px,
botões de área 38px numa linha, compositor ~40px, títulos 15px,
texto 11.5–13px, chips 22px, painéis de comparação limitados a
36dvh, grelha da Galeria 5 colunas. Principais ≥36–40px tocáveis.
Objetivo: caber ~1.5–2x mais conteúdo visível que a v449, sem
cortes nem sobreposições. Retrato aprovado e desktop intactos.
Prova final: Android do Joao em paisagem.
