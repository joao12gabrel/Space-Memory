# Editor sem aba Pincel v167

Pedido (03:53, capturas do Audi): "tudo que tiver na aba pincel apaga".
Na captura, o Objeto auto tinha selecionado 66% da imagem e pintado quase
tudo de rosa/roxo — a aba não estava a servir.

## Removido do editor de foto

- Aba "Pincel" da barra inferior do editor.
- Tudo o que estava nela: Pincel livre, Objeto auto (selecionar/pintar por
  cor), Borracha, cor e espessura do pincel, tolerância/intensidade da
  seleção rosa.
- Código: estado `drawMode`/cor/espessura, handlers de pintar e de
  selecionar/pintar objeto, prévia rosa, botão "Desenhar por cima" nas
  Ideias, botão "+Pintura" em Camadas e a camada de pincel criada
  automaticamente ao abrir/recortar.
- `app/src/services/objectPaint.ts` esvaziado (só marcador
  `sem-pincel-v167`); nada o importa.

## Fica

- Objetos identificados pela visão, Remover fundo IA leve/por cor,
  Ocultar/Mostrar fundo, Marcar à volta, Limpar, Camadas (com nome de cada
  camada e "Pintar só esta camada"), Texto, Luz, Efeitos, Rodar/Cortar.
- Camadas de pintura já guardadas em edições antigas continuam a aparecer
  e a exportar (não se apaga trabalho guardado); só já não dá para criar
  novas no editor.
- O pincel do trace/desenho (DrawingStudio) não é esta aba e fica intacto.

## Testes

- `tsc --noEmit` limpo; build Vite OK (`index-DhxFVy0i.js`); bundle sem
  "Pincel livre"/"Objeto auto"/"Pincel automático" e com
  "Space Memory · v167".
- Testador automático tudo verde, incluindo novo check v167
  "Sem aba Pincel no editor"; `py_compile` OK.

## Teste no telemóvel do João

Abrir v167 → Editar o Audi → barra inferior já não tem Pincel:
Objetos · Limpar · Camadas · Texto · Luz · Efeitos · Rodar/Cortar.
