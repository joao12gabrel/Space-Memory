# v449 — Escala/densidade em paisagem

Screenshots reais do Joao (v448, Android paisagem): layout lateral
resolvido, mas o conteúdo dentro da página estava muito grande para
~360–430px de altura — cartão Vídeos a ocupar metade do ecrã,
contadores e botões Texto→Vídeo gigantes, cabeçalho alto, Entrar
grande, compositor alto com o teclado aberto a tapar quase tudo.

Correção: escala compacta só em paisagem baixa (altura ≤560px):
fonte base 14px, títulos/paddings/margens menores, cartões e
botões mais baixos, contadores/chips compactos, cabeçalho fino,
Entrar pequeno, compositor baixo, rail mais estreita com o
conteúdo deslocado em sincronia. Alvos de toque ≥40px — compacta-se
por padding/fonte, não pelo alvo. Objetivo: ver muito mais
conteúdo de uma vez sem scroll excessivo, sem sobreposições/cortes.
Retrato aprovado e desktop intactos. Prova final: Android do Joao.
