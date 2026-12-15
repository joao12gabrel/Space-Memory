# Editor — remover fundo por cor (v142)

- Cartão visível em Objetos: **Remover fundo por cor**.
- Deteta automaticamente a cor dominante das bordas ao abrir o editor e mostra nome/hex/percentagem.
- Escolher cor no seletor, tocar diretamente na cor do fundo na imagem, botão rápido **Remover branco** e slider de tolerância.
- Flood-fill ligado às bordas/ponto tocado: cores iguais dentro do sujeito não são apagadas; caixa do objeto identificado pela visão/título é protegida.
- Guardas: não aplica se apagar <0,3% ou >93% (tolerância alta demais).
- IA RMBG mais leve: modelo/máscara no máximo 1024px, timeout de carregamento, estado ocupado imediato e fallback para a cor detetada — para a página não ficar bugada/encravada.
