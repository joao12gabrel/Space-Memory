# v138 — Editor sem esticar + objetos identificados + remover fundo IA grátis

## Problema (capturas 00:38)
Editar contraste fazia a imagem ficar estranha/descomprimida: o editor forçava
tudo para uma tela quadrada 512×512 (canvas, guardar, exportar, máscaras,
objetos), esticando fotos paisagem/vertical e baixando a qualidade.

## Correção proporção/qualidade
- Tela do editor = proporção real da imagem (dimensões guardadas
  `editorWidth/editorHeight`, senão item, senão medição da imagem natural),
  lado maior até 1536px, suavização `imageSmoothingQuality='high'`, PNG sem perdas.
- Guardar/exportar/recorte/máscaras (fundo, inpainting, regiões), compor
  camadas, lasso, objeto semântico, sliders e arrasto usam largura/altura reais.
- Camadas antigas (tela 512×512) são escaladas proporcionalmente ao abrir.
- Histórico guarda o tamanho da tela (desfazer recorte repõe proporção).
- Guardar atualiza `width/height/editorWidth/editorHeight` do item.
- Galeria e antes/depois: `object-contain` + clip-path (imagem inteira, sem
  cortar nem esticar; mesma geometria dos dois lados).
- Ajuste rápido por prompt: atualiza dimensões reais e limpa camadas antigas.
- Deteção/decomposição de objetos: grelha e camadas com proporção real.

Limite honesto: imagens já guardadas quadradas/esticadas em versões antigas
não recuperam a proporção original (os píxeis já foram alterados); reimportar
a original resolve. Novas edições preservam.

## Objetos identificados
Lista visível em Objetos: nome (ex.: carro), confiança %, partes/cores,
**Selecionar** (separa/seleciona a camada desse objeto) e **Só este**
(apaga resto/fundo). Sem identificação: mensagem honesta a apontar
📚 Aprender na galeria ou Detetar contornos/Marcar à volta.

## Remover fundo IA grátis (pesquisa)
- Rota escolhida: **RMBG-1.4 (BRIA) no navegador via Transformers.js**
  (CDN jsDelivr, carregado só ao tocar no botão). Sem chave, sem upload,
  ~45MB na 1ª vez e depois cache. Licença do modelo: uso
  pessoal/não-comercial — adequado à app pessoal do João; não usar
  comercialmente sem acordo BRIA.
- Alternativas vistas: ORMBG (Apache-2.0, focado em pessoas), BiRefNet-lite
  (MIT, entrada quadrada 512), APIs pagas (remove.bg etc.) — fora por custo.
- Se a IA falhar (rede/memória no telemóvel), cai para o método local por
  cor e diz isso no estado. Prova final é no telemóvel (1º download + tempo).

## Testes
- Unitário `fitEditorCanvasSize`: 1600×900→1536×864, 900×1600→864×1536,
  800×600 igual, 4000×1000→1536×384 — proporção OK.
- `tsc --noEmit` limpo, build Vite OK, testador tudo verde (checks v138),
  `py_compile` OK.
