# Editor: objeto auto — selecionar e pintar por objeto/cor (v162)

Pedido (03:32, gato no editor/Pincel): selecionar um objeto (copo, carro,
pele) e pintar/mudar a cor só dele, com pincel automático que identifica
a região e a cor.

## Implementado
- Pincel ganha o modo **🎯 Objeto auto** (ao lado de Pincel livre/Borracha).
- Tocar no objeto seleciona a **região ligada de cor parecida** (flood com
  cor média móvel para gradientes de pele/pelo/carroceria), limitada à
  **caixa da visão** mais pequena que contém o toque quando existe.
- Seleção a rosa na prévia, com nome do objeto, % da imagem e cor tocada.
- **Pincel automático:** cada toque soma a região à seleção (partes do
  mesmo objeto com cores diferentes entram uma a uma).
- Pintar com presets ou cor própria: só a máscara muda, preservando luz,
  sombra e textura (`recolorMaskedPixels` sobre o recolor v160); desfazer
  volta atrás; sliders de tolerância da cor e intensidade.
- Trabalho a ≤1024px como o remover fundo leve (não encrava o telemóvel).

## Testes
- Unitário: copo azul com gradiente sobre fundo verde selecionado exato
  (168/168), pintado de vermelho, fundo intacto; pele bege exata; caixa
  da visão mais pequena escolhida — OBJECT PAINT OK.
- tsc limpo, build Vite, testador automático com check v162.

## Limite honesto
Seleção por cor ligada + caixa da visão, não segmentação IA pixel-perfect:
objetos com a mesma cor do fundo ligados a ele podem vazar (baixar
tolerância) e partes de outra cor precisam de um toque extra para somar.
