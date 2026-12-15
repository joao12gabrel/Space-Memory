# v160 — Popup de apagar profissional + pintar camada + filtros + trace

## Popup de apagar (pedido directo)
- Novo `ConfirmDialog`: bottom-sheet no telemóvel, centrado em ecrãs maiores,
  fundo desfocado, ícone, título/mensagem/detalhe, Cancelar com foco seguro,
  Escape e toque fora cancelam.
- Substitui o `window.confirm` feio do navegador ao apagar imagem e pasta
  na galeria. Sem `window.confirm` em `ImagesView`.

## Pintar/recolorir só a camada selecionada
- `layerRecolor.ts`: muda a cor do objeto recortado/camada (ex.: carro
  castanho/prata → vermelho/azul) preservando luminância (luz/sombra/brilhos)
  e alfa exacto; pneus/sombras profundas e brilhos quase brancos protegidos.
- Não-destrutivo: `tintColor`/`tintStrength` na camada, original intacto,
  "Cor original" volta atrás; render e composição/export usam a versão pintada.
- UI em Camadas: 12 cores, cor personalizada, intensidade 5–100%.
- Prompt em Luz: "pinta o carro de vermelho" pinta a camada selecionada.
- Camadas ganham contraste, saturação e contorno/brilho.

## Mais filtros e prompts
- Efeitos: Cores vivas, Pôr do sol, Frio azul, Noir, Pastel, Cinema,
  Desbotado, Noite neon (além dos anteriores).
- Chips/prompt natural reconhecem estes nomes.

## Trace: mistura + estilo da ferramenta
- Modos de mistura (Normal, Multiplicar, Ecrã, Sobrepor, Escurecer, Clarear,
  Luz suave, Diferença) na foto de referência e em cada camada de desenho.
- Linhas extraídas seguem a ferramenta ativa: lápis fino/cinzento, caneta
  firme, pincel grosso/suave, marcador translúcido largo, spray pontilhado.
- Formas do assistente e auto-corrigir mantêm a ferramenta do traço.

## Testes
- Unitário recolor: castanho e prata → azul, pneu protegido, alfa intacto,
  prompt de cor parseado, "preto e branco" não é pintura — OK.
- `tsc --noEmit` limpo; build Vite OK; testador automático tudo verde
  (novo check v160); `py_compile` OK.
- Sem browser Android/chaves aqui: prova final no telemóvel (apagar imagem →
  popup; selecionar camada do carro → Pintar só esta camada; trace → mistura
  e linhas com lápis vs pincel).
