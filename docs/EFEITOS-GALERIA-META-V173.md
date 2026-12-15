# v173 — Galeria de efeitos estilo Meta (editor + trace)

Pedido (04:16, captura da Meta): efeitos como Super HD, Flash, Foco suave,
Filme de desenho, Esboço com marcador, Animé, Realçar, Película a preto e
branco, Transforma em noite — dentro do editor e do trace, por código e
com as APIs/visão que já temos.

## O que entrou
- Novo `app/src/services/effectsGallery.ts`: 20 efeitos em 4 categorias
  como na captura — **Para ti · Spotlight · Film Effects · Ilustração** —
  com prévia na própria foto do João (CSS filter aproximado no cartão).
- **Código (sem quota/chave, píxeis reais no telemóvel):** Super HD
  (unsharp real + contraste/cor), Flash (luz ao centro), Foco suave,
  Realçar (spotlight), Esboço a lápis (arestas Sobel reais), Esboço com
  marcador, Animé e Desenho animado (posterização + contornos), Película
  P&B/cores (grão determinístico), Noite, Fundo de estúdio, Cromo
  líquido, Duotone, Vintage. Slider de intensidade 20–100%.
- **IA (visão OpenRouter → NVIDIA → Gemini/Gemma, chave só no telemóvel):**
  Animé IA, Filme 3D IA, Marcador IA, Noite IA — a visão recria em SVG
  com o estilo pedido (`improveSvgWithAi` style `effect`), prévia +
  download. Honesto: ilustração vetorial, não fotografia; sem chave,
  aviso claro e os efeitos Código continuam.
- **Editor → Efeitos:** galeria com cartões; código aplica como camada
  nova "Efeito: X" por cima (ocultar/apagar em Camadas ou Desfazer volta
  atrás; Guardar/PNG/JPG sai com o efeito). Filtros rápidos antigos ficam
  por baixo.
- **Trace → painel ✨ Efeitos:** código aplica na foto de referência
  (Guardar/PNG/JPG/SVG com o efeito; Original repõe a foto); IA recria a
  folha em SVG. Feedback 👍/👎 continua a virar lição.

## Limites honestos
- Animé/cartoon por código é posterização+arestas: bom e instantâneo,
  mas não é o modelo generativo da Meta. Para o aspeto Meta a sério são
  os efeitos IA (SVG ilustrado) ou importar imagem feita na Meta AI e
  usar Aprender.
- Super HD melhora nitidez percebida; não inventa detalhe que a foto não
  tem (isso seria IA generativa paga/limitada).

## Testes
- Unitário sintético: os 15 efeitos código alteram píxeis de verdade,
  intensidade mistura com o original — EFFECTS OK.
- `tsc --noEmit` limpo; build Vite OK (`index-BMHMWofw.js`, v173 no
  bundle); testador automático tudo verde (novo check v173).

## Teste no telemóvel
Abrir v173 → Editar uma foto → Efeitos → Super HD / Flash / Esboço;
Ilustração → Animé (código) e Animé IA (chave). Trace → painel ✨
Efeitos → aplicar na foto → Guardar/PNG com o efeito; Original repõe.
