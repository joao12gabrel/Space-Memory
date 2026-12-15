# v219 — Andar realista: braços, pés, sombras, poeira, água e sons

- Passada ligada à distância percorrida (fase da marcha), não ao relógio: pés não deslizam; cada apoio de pé dispara poeira/salpico e som.
- Personagem articulada com cotovelos, joelhos, mãos e sapatos em pivôs; braços/pernas opostos, calcanhar-ponta. GLB rigado usa clips/ossos; estátua (gnomo) ganha balanço/inclinação de corpo inteiro, sem inventar ossos.
- Sombra de contacto sob o jogador (encolhe/clareia no ar) + sombras suaves do sol.
- Água corrigida (antes a folha ficava fora da cena por comentário na mesma linha), com espuma animada; passos na água salpicam.
- Sons suaves sintetizados: passo a andar, passo a correr, salpico e salto mais baixo; pesquisáveis/ligáveis no painel de áudio (Openverse CC).
- Poeira atrás ao correr e nos apoios; aterragem mantém onda/poeira.

Testes: unitário fase/apoios/pose/efeitos/áudio, tsc, build Vite, tester automático. Prova visual/toque/som final no Android do Joao.
