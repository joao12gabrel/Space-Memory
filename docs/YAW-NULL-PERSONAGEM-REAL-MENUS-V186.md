# Crash yaw null, personagem real e menus fáceis — v186

## Crash `yaw` null

Causa: no arrastar/pinça do viewport, `dragRef.current!.yaw` e
`pinchRef.current!.zoom` eram lidos dentro do updater do React
(`setCamera((c) => …)`), que pode executar depois de soltar o dedo — altura
em que os refs já foram limpos para `null`
(`Cannot read properties of null (reading 'yaw')`).

Correção (`yaw-null-personagem-real-menus-v186`):

- Valores de drag/pinça capturados em variáveis locais antes do `setCamera`.
- `normalizeCamera()` valida yaw/pitch/zoom (null/NaN/undefined → valores
  seguros, pitch/zoom limitados) e é aplicado no estado e em
  `projectScene`/`projectGrid`, por isso nenhuma câmara inválida chega à
  projeção.

## Imagem real da galeria → personagem 3D

- Tocar numa imagem real mete-a na cena como **Personagem real 3D** animada,
  com sombra de contacto no chão e nome por baixo, e salta para a cena.
- Cache de imagens (`imageCacheRef` + redesenho ao carregar): antes criava-se
  um `Image` novo a cada frame, o que podia deixar a personagem invisível/
  a piscar. Agora carrega uma vez, mantém a proporção real e mostra
  “A carregar imagem…”/“Imagem em falta na galeria” honestamente.
- URLs remotas da imagem ficam guardadas no objeto (`imageUrl`) como reserva
  se o id da galeria mudar; data URLs não são duplicadas no projeto (ficam na
  galeria). Export HTML/JS 3D usa a mesma reserva.
- Limite honesto: é a imagem real como personagem billboard animada na cena
  3D; para recorte sem fundo, Remover fundo IA leve no editor antes.

## Menus fáceis

- Barra fixa **Menu fácil do Estúdio 3D** em 3 passos:
  `1 · 🎬 Cena` → `2 · 🧍 Personagem real` → `🎨 Sprites` →
  `3 · ▶ Animação` → `⬇ Exportar`, com scroll suave para cada secção e a
  explicação “sem precisares dos painéis avançados”. Os painéis completos
  (outliner/propriedades/timeline) continuam abaixo para quem quer afinar.

## Testes

- Unitário: `normalizeCamera(null)`, yaw null/NaN, `projectScene`/`projectGrid`
  com câmara null sem crash, imagem real da galeria vira sprite com nome e
  URL de reserva, data URL não duplicada — **YAW NULL PERSONAGEM REAL OK**.
- `tsc --noEmit` limpo; build Vite OK (`index-COxW1H5M.js`); testador
  automático tudo verde com check v186.
- Prova final no telemóvel: orbitar/soltar depressa sem crash, tocar numa
  imagem real e vê-la como personagem na cena, usar o menu fácil 1-2-3.
