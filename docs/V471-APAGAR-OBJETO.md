# v471 — Apagar objeto (protótipo 1)

Editor de imagem → Limpar → **🗑 Apagar objeto**: pincel rosa local
(12–140px) marca o objeto com várias passagens acumuladas; só apaga no
botão «Apagar objeto marcado». Preenchimento no aparelho com o inpaint
clássico existente (exemplar/textura real + difusão, `cleanInpaint.ts`,
código nosso — sem modelo pesado tipo RMBG, sem servidor pago, sem
chaves). Marcação acima de 45% da imagem é recusada com explicação
(apagar por partes); acima de 18% avisa textura repetida.

Depois de apagar: comparar antes/depois com cursor, Desfazer pelo
histórico, Guardar no topo fica na Galeria. Mobile retrato/paisagem:
botões ≥48px, painel na folha existente.

Limite honesto: fundos com textura (erva, estrada, parede, céu) ficam
bem; objetos grandes sobre cenas complexas podem deixar textura
repetida ou borrão — não é uma IA grande generativa (LaMa/MI-GAN
ficam como evolução possível com licença verificada).
