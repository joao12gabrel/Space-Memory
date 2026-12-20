# v447 — Cabeçalho safe-area + toque ≥44px

Joao: botões do topo (Entrar/login, sino/definições) cortados no topo.
Correção: cabeçalho com `padding-top: max(safe-area-inset-top, .5rem)`
e altura mínima que comporta botões de 44px, retrato e paisagem;
rail lateral com safe-area; alvos de toque ≥44px também compactando
(padrões responsive por altura: ≤480px uma barra fixa, rail lateral
na paisagem, 100dvh, grelhas ganham colunas sem crescer em altura).
