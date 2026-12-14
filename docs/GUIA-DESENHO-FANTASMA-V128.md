# Guia de desenho passo a passo + linha fantasma — v128

Pedido do João (2026-12-14 23:30): qualquer pessoa conseguir desenhar por cima
da imagem, com ferramentas de IA a auxiliar ao longo do trabalho, ajudando em
cada passo, como fazer, linhas desenhadas na imagem e sugestões úteis.

## Implementado
- `buildDrawingGuide` (sketchAssist.ts): plano de 5 passos contextual.
  - Trace: observar referência → baixar opacidade 25–35% → contornos grandes
    → detalhes por zonas → esconder/comparar (Antes/Depois).
  - Livre: forma grande → estrutura → contorno limpo → cor/sombra → rever.
  - Cada passo: instrução, porquê, ferramenta recomendada, estado feito
    derivado dos traços/referência reais, navegação anterior/seguinte e lista.
- Linha-guia fantasma: botão 👻 Guia nas sugestões e no passo atual mostra a
  sugestão tracejada ciano/violeta na folha SEM desenhar. ✓ Aceitar guia
  converte em traços reais na camada ativa (desfazível); ✕ Dispensar apaga.
  A fantasma nunca entra em Guardar/PNG/SVG (render de exportação exclui-a).
- Honesto: heurística local de geometria/contexto, sem gastar quota; sugere e
  a pessoa decide — não faz o desenho todo por ela.
