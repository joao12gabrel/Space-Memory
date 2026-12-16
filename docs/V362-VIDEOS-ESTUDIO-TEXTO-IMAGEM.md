# v362 — Vídeos: estúdio Texto→Vídeo / Imagem→Vídeo

Joao (2026-12-16 23:40 WET): testar vídeo na app, opção de colocar
imagem (image-to-video) e texto-para-vídeo claras, design profissional
estilo estúdio de vídeo tipo Google Flow. Sem jogos, sem reverter
v357–v361.

## O que entrou
- **Estúdio de Vídeo** com escolha segmentada clara:
  **Texto → Vídeo** (descreve a cena) ou **Imagem → Vídeo** (foto ganha
  movimento), com explicação de cada modo.
- Imagem→Vídeo: **foto própria** carregada do telemóvel ou da Galeria,
  preview grande com nome; modo imagem exige foto.
- Modelos honestos: Ecto/Wan e LTX-Video fazem imagem→vídeo;
  CogVideoX-2B é só texto→vídeo e a app avisa/bloqueia esse uso.
- Notebook image-to-video (LTX/Wan I2V) pede a foto na sessão
  Kaggle/Colab como `referencia.jpg`; pacote JSON traz o modo.
- Estados claros: **⏳ Ainda não gerado — na fila**,
  **📓 Notebook descarregado — ainda não gerado**,
  **✅ Gerado — na Biblioteca**. Nada finge gerar dentro da app.
- Rascunhos/Biblioteca, retenção leve, Fixe/Não fixe e sequência
  mantidos; responsive ≥48dp.

## Testes
`validateVideoModeStudio` (modos, foto obrigatória, CogVideoX recusado
em imagem, notebook I2V com referencia.jpg, estados) dentro de
`validateVideoStudio`; fluxo pedido→notebook→clipe→Biblioteca→Fixe no
validador; tsc, build e tester completo.
Prova pendente no telemóvel: cabeçalho v362, trocar Texto/Imagem,
carregar foto própria, criar pedido e feedback dentro da app.
