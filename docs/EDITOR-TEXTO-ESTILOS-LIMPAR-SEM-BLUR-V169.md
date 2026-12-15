# v169 — Estilos de texto + Limpar sem blur

Pedido (2026-12-15 03:58): tipos/efeitos de texto (clássico, X, Y) e apagar
texto/logo sem desfocar — o Limpar antigo deixava blur pouco profissional.

## Limpar (aba Limpar → Apagar texto/logo)
- Causa do blur: difusão (média dos vizinhos) a ≤1024px.
- Novo modo predefinido **✨ Textura real · sem blur**: exemplar-based
  (estilo Criminisi/Content-Aware) à resolução total do editor — copia
  píxeis reais de remendos vizinhos parecidos (estrada/erva/pele), com
  prioridade por confiança+estrutura, fonte inteiramente conhecida (nunca
  copia as próprias letras) e dilatação de 2px para apagar o halo.
- **Fundo liso · céu/parede**: difusão antiga, para fundos uniformes.
- Guia na UI: marcar só as letras/logo, pincel menor; aviso se a zona for
  grande (>18%) com risco de textura repetida. Desfazer volta atrás.
- Serviço: `app/src/services/cleanInpaint.ts` (`inpaintPixels`).

## Texto (aba Texto)
- 12 estilos de um toque: Normal, Clássico, Impacto, ✨ Neon, 👑 Ouro,
  Sombra 3D, Contorno, Caixa, Manuscrito, 🎬 Cinema, Retro, Minimal —
  aplicam ao texto selecionado ou ao próximo a adicionar, com prévia no botão.
- Lista dos textos da imagem para selecionar; alinhamento esquerda/centro/
  direita, Negrito, Itálico, tamanho até 110, fontes e contorno (v168).
- Render no canvas: gradiente dourado, brilho neon, sombra 3D, caixa
  arredondada, offset retro, letter-spacing e maiúsculas por estilo —
  igual na prévia, Guardar e PNG/JPG.
- Serviço: `app/src/services/textStyles.ts` (`TEXT_STYLES`, `applyTextStyle`).

## Testes
- Unitário sintético (estrada texturada + logo branco no canto): textura
  preencheu tudo, 0 píxeis brancos restantes, energia de detalhe 15,0 vs
  7,2 do modo liso (sem mancha desfocada); 12 estilos, neon aplica cor.
- `tsc --noEmit`, build Vite e testador automático (check v169).
- Limite honesto: sem Android/chaves aqui; prova final no telemóvel —
  marcar um texto/logo com Textura real e aplicar Neon/Ouro/Cinema.
