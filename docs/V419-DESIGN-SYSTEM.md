# v419 — Design system profissional próprio

Pedido do Joao: designer profissional, cada detalhe e funcionalidade
no lugar certo, telemóvel e computador; template/design system
licenciado se ajudar.

## Decisão de licenças
Sistema próprio, sem template externo copiado. O sistema é próprio
(tokens em `app/src/index.css`, validação em
`app/src/services/designSystem.ts`), sobre bases já licenciadas:
Tailwind CSS (MIT), Lucide (ISC), fontes DM Sans / Plus Jakarta Sans /
JetBrains Mono (SIL OFL). Sem custo, sem dependência nova.

## Tokens e lugares
- Espaçamento base 4px, raios 12/16/24, sombras de cartão/flutuante,
  anel de foco visível, alvos de toque ≥48px.
- Conversa: coluna centrada máx. 880px, compositor flutuante com foco.
- Imagens/Galeria: largura máx. 1152px, grelha 2→5 colunas, cartões
  com elevação; cabeçalho em duas linhas sem sobreposição.
- Vídeos: estúdio máx. 960px centrado.
- Telemóvel: navegação inferior com cartões, margens seguras;
  computador: navegação no topo, respiro maior, scroll discreto,
  hover só com rato (nunca no toque).
- Estados: active, disabled, focus-visible, reduced-motion.

Prova: tsc, testador completo, testes Python, build, bundle e
Pages/Render verificados. Prova final visual no Android do Joao.
