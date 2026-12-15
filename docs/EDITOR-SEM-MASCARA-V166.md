# Editor sem máscara de objeto v166

Pedido (03:49, capturas do Audi): a máscara não vale a pena — ao tocar no
carro selecionava 98% da imagem e não sabia que era o carro, apesar de a
descrição/título da visão já o dizer. Remover fundo já existe e funciona.

## Removido

- Painel "🎭 Máscara de objeto" da aba Objetos (ativar, nome, tolerância,
  Criar camada nomeada / Separar da imagem / Apagar objeto / Só este objeto).
- Estado `maskMode`/`maskName`, handler `handleMaskObjectLayer`, ramo de
  toque da máscara e mensagens que a sugeriam (agora sugerem Remover fundo
  IA leve / Marcar à volta / objetos identificados).
- `maskObject.ts` reduzido à guarda `isSafeSubjectCoverage` do Ocultar
  fundo; `extractMaskedPixels`/`maskBounds`/`normalizeMaskName` apagados.

## Fica (como pedido)

- **Objetos identificados pela visão** na aba Objetos (nome, %, partes/cores,
  Selecionar / Só este / Remover-Mostrar) e "Separar objetos da visão em
  camadas" — é a visão que diz o que é o carro/copo/roda.
- **Nome de cada camada** em Camadas: campo "Nome da camada" visível
  (ex.: carro, copo, roda) para dividir/editar cada coisa pelo nome.
- Remover fundo IA leve/por cor, Ocultar/Mostrar fundo, Marcar à volta
  (lasso manual), Objeto auto no Pincel e recolorir camada selecionada.

## Testes

- `tsc --noEmit` limpo; build Vite OK; testador automático tudo verde
  (novo check v166: sem máscara no editor, camadas nomeadas e objetos da
  visão presentes); `py_compile` OK.

## Teste no telemóvel do João

Abrir v166 → Editar o Audi → Objetos: já não há painel da máscara;
"Objetos identificados" continua com Selecionar/Só este; Remover fundo IA
leve continua. Camadas → selecionar uma camada → mudar o "Nome da camada".
