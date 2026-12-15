# v209 — Efeitos explosão/queda, música livre comercial, modelação por código

Data: 2026-12-15

## 💥 Efeitos especiais realistas (efeitos-explosao-queda-particulas-v209)
- Novo `gameEffects.ts`: partículas físicas leves (gravidade, arrasto,
  ricochete no chão, vida/alpha, crescimento de fumo/poeira, teto 420).
- Preview jogável: explosão + onda de choque + tremor de câmara ao bater
  em obstáculo/inimigo; poeira durante queda rápida e onda+poeira ao
  aterar (escala com o impacto); faíscas ao atacar; confete em
  moeda/item/vitória; fumo na derrota; rasto ao correr.
- Projeção com a mesma câmara da cena (`projectPoint3D`), sem quota.

## 🎵 Música grátis comercial/jogos (musica-livre-comercial-fontes-v209)
- Dentro da app: Openverse CC0/CC BY (pesquisa/importação/atribuição já
  existiam; verificado ao vivo: "adventure music" devolve resultados CC BY).
- Catálogo no painel 🔊 Áudio e no chat `/fontes-musica`: Kevin MacLeod
  CC BY 4.0, Free Music Archive (CC por faixa), Pixabay Music, Uppbeat
  free, Kenney Audio CC0, OpenGameArt, BandLab (criar a própria música e
  importar o export — não é biblioteca livre com API).
- `isCommercialSafeLicense`: CC0/CC BY/Pixabay sim; NC/ND nunca.

## 🧱 Modelação por código estilo Sculta (modelacao-codigo-sculta-v209)
- Conceito do Sculta (Blender sem interface para IA modelar por código)
  adaptado ao telemóvel: DSL curto → objetos reais da cena.
- `cubo Caixa size=2,1,1 pos=0,1,0 cor=azul repeat=3 step=2.2,0,0`
  Formas PT/EN, size/pos/rot/cor/material/anim/brilho/repeat+step.
- Presets: foguete (5 linhas), casa, árvore, carro, castelo.
- Chat: "modela um foguete por código", /modela castelo, colar DSL.
  Painel Game Studio AI: presets, editor, executar, código da cena,
  exportar código. Conversa normal não é roubada.
- Honesto: não corre o Sculta Rust/MCP do PC nem substitui GLB detalhado.

## Testes
- Unitário tsx: explosão determinística, partículas nunca abaixo do chão,
  teto, tremor decai, foguete 7 objetos, repeat/step, erro forma
  desconhecida, parsers chat, licença comercial, fontes/BandLab —
  EFEITOS MUSICA MODELACAO V209 OK.
- tsc limpo, build Vite OK, tester automático verde com check v209.
- Prova final no Android: v209 no cabeçalho, Jogar e bater/cair/atacar,
  chat "modela um foguete por código", /fontes-musica.
