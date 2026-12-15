# v206 — Scroll até ao fim, viewport sem compressão, auditoria
Problema (prints v204): menu hambúrguer não descia até ao fim; imagem do
estúdio comprimida/esticada no telemóvel.
Causas: header sticky com menu aberto ficava maior que o ecrã (sticky preso
ao topo esconde o fundo do menu); canvas 68dvh em retrato + FOV vertical fixo
0.92 rad estreitava o campo horizontal e esticava a personagem.
Correções: menu com scroll próprio max-h calc(100dvh-196px) + botão fechar no
fim; scroll-padding p/ âncoras não ficarem sob o header; pb-28 + cartão
"Fim do Estúdio 3D" com voltar ao topo; viewport h min(62dvh,128vw) nos dois
motores; FOV adaptativo por aspect (horizontal constante). Auditoria: âncoras
workspaces, fim alcançável, alvos >=40px mantidos, sem rotas removidas.
Limite: prova de scroll/touch final no Android do Joao.
