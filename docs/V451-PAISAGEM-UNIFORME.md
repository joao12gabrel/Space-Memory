# v451 — Paisagem: aplicação inteira diminuída por igual

Screenshots reais do Joao (v450, Android paisagem) e correcao dele:
nao e encolher o topo/fundo um bocadinho nem so um lado — a
aplicacao INTEIRA tem de estar diminuida em paisagem, tudo igual para igual, pequeno e visivel ao virar o ecra. O container do meio
inteiro (cartoes, botoes, compositor, Criar imagem, modos, chips,
cartao Videos) e tambem cabecalho e rail encolhem na mesma
proporcao.

Correcao so em paisagem baixa (altura <=560px): zoom global 0.75
na raiz da app (0.84 com texto grande), largura/altura
compensadas para encher o ecra sem cortes nem scroll horizontal,
rail fixa com altura dvh compensada, login na mesma escala. Os
tamanhos internos voltam perto do normal para o resultado final
ser ~75% do retrato — proporcional, legivel e tocavel, com muito
mais conteudo visivel que a v450. Retrato aprovado e desktop
intactos. Prova final: Android do Joao em paisagem.
