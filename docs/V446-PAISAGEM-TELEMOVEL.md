# v446 — Paisagem telemóvel

Joao (2026-12-20): retrato OK, paisagem péssimo, elementos sobrepostos.

Causas: largura paisagem ≥768px ligava modo desktop (separadores no
cabeçalho de 44px com botões de 48px a transbordar); alturas/paddings
de retrato comiam os 360–430px; alerta auto-colocado na grelha;
editor com painel de 320–400px.

Correção: bloco CSS único `paisagem-telemovel-v446`
(landscape, altura ≤500px, largura ≥600px): nav lateral 64px,
cabeçalho 42px sem separadores desktop nem transbordo, alerta na sua
linha, compositor compacto, galeria 4 colunas com cartões baixos,
vídeos com intro mínima, editor com painel de 300px e barras finas.
Retrato e desktop intactos.
