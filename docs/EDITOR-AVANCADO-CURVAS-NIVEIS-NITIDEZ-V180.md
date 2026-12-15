# v180 — Editor avançado: curvas, níveis, nitidez, intensidade, recorte livre

Pedido (04:40): auditar o que ainda falta face a um editor avançado
(Photoshop/Canva) e preencher. A auditoria v168 tinha deixado como
lacunas: curvas/níveis, nitidez real, intensidade dos filtros e recorte
livre arrastando cantos. A intensidade já existia nos efeitos da galeria
(v173/v174), mas não nos filtros rápidos; a nitidez só existia dentro do
efeito Super HD; o recorte era só por proporção ao centro.

## O que entrou (`advancedAdjust.ts` + `ImageEditorModal.tsx`)

- **📈 Curvas** (aba Luz): sombras / meios / luzes (-50..50) com prévia
  da curva tonal em SVG. Subir sombras clareia só os escuros, baixar
  luzes escurece só os claros — LUT com interpolação suave.
- **Níveis**: ponto preto (0..120), ponto branco (135..255) e gama dos
  meios-tons (40..220%).
- **Nitidez real** (0..100): unsharp mask 3×3 sobre a cena composta,
  não um filtro CSS. Só mexe onde há imagem (alfa > 0); transparência
  do PNG mantém-se. O xadrez da prévia passou para trás
  (`destination-over`) para o pós-processamento nunca o tocar.
- **Intensidade do filtro rápido** (aba Efeitos, 0..100%): interpola
  cada função CSS para a identidade (Preto e Branco a 50% = meio P&B;
  vinheta também escala). Os efeitos da galeria já tinham intensidade.
- **✂️ Recorte livre** (aba Rodar/Cortar): modo Proporção (centro, como
  antes) ou Livre — cortar % de esquerda/direita/cima/baixo com
  retângulo azul e fora escurecido na prévia, tamanho final em px, e
  Aplicar recorte usa exatamente esse retângulo.
- Tudo entra no histórico (Desfazer), guarda-se nos `adjustments` da
  imagem e sai igual em Guardar/PNG/JPG. Repor curvas/níveis/nitidez
  sem tocar no resto.

## Ainda falta, honestamente

Segmentação IA pixel-perfect por objeto (SAM pago ou Kaggle), fontes
descarregadas, recorte livre arrastando os cantos com o dedo (hoje são
sliders com prévia, mais fiável no telemóvel), e curvas por canal RGB.

## Testes

- Unitário (`advancedAdjust`): LUT identidade, níveis esticam
  preto/branco, gama clareia meios, curva de sombras/luzes só na sua
  zona, nitidez aumenta contraste na aresta preservando alfa e
  ignorando transparente, intensidade escala grayscale/saturate/blur,
  recorte livre exato e mínimo — **ADVANCED ADJUST OK**.
- `tsc --noEmit` limpo; build Vite OK (`index-ByHjwqrE.js`);
  testador automático tudo verde (novo check v180).

**Teste no telemóvel:** abrir v180 → Editar uma foto → Luz → subir
Curva sombras e Nitidez (a prévia da curva mexe); Efeitos → Preto e
Branco com Intensidade a 50%; Rodar/Cortar → ✂️ Recorte livre, mexer
nos sliders (retângulo azul) → Aplicar recorte → Guardar/PNG igual.
