# v161 — Pintura realista + Clone stamp + mudar cor dos traços no trace

Pedido do João (03:27): adicionar pintura ao trace — preencher de forma
realista usando a IA junto com o traceamento, avaliar bom/mau para a nossa
IA aprender, e poder mudar a cor dos traços. Também o clonar.

## 🎨 Pintura realista (local, sem quota)
- Nova ferramenta **Pintura realista**: toca dentro de uma região fechada
  (ex.: dentro do carro/gato) e ela é pintada com a cor escolhida
  preservando luminância, sombra e textura da foto de referência
  (`realisticPaintPixels` em `tracePaint.ts`), com slider de intensidade.
  Sem foto, sombreado suave por gradiente. Região aberta (>92%) é recusada
  com aviso honesto. Entra em Guardar/PNG/JPG/SVG e desfaz-se.

## 🎨 Pintura IA realista (visão)
- Painel novo: a visão (OpenRouter → NVIDIA → Gemini/Gemma, chaves só no
  telemóvel) pinta sobre o trace/foto com gradientes, luz, sombra, reflexos
  e textura, mantendo sujeito/composição (`improveSvgWithAi` style 'paint').
  Prévia + download `space-memory-pintura-ia.svg`. Sem rota/chave: aviso
  honesto, pintura local continua.

## 🧬 Clone stamp
- Nova ferramenta **Clone stamp**: primeiro toque define a origem (marcada
  com mira na folha), arrastar copia píxeis/textura reais da foto com o
  deslocamento constante origem→destino. Botão "Definir origem do clone"
  para mudar a origem. Tamanho próprio da ferramenta. Exporta em
  Guardar/PNG/JPG e no SVG local (clip de círculos sobre a foto).

## Mudar a cor dos traços
- Ferramenta **Recolorir traço**: toca em cima de um traço e ele muda para
  a cor atual. Botões em Cor e espessura: Último traço / Camada ativa /
  Todos os traços.

## Feedback
- Motivo novo no 👎: **pintura irrealista** → lição + dica imediata (baixar
  intensidade, conta-gotas da foto, clone para textura real).

## Testes
- Unitário: pintura preserva sombreado (claro 248 vs escuro 71 em vermelho),
  gradiente sem foto, offset/origem do clone, traço mais perto, recolorir
  todos/último sem tocar borracha — PAINT CLONE OK.
- `tsc --noEmit` limpo; build Vite OK; testador automático tudo verde
  (novo check v161); `py_compile` OK.
- Sem browser Android/chaves aqui: prova no telemóvel — trace do carro →
  fechar contorno → 🎨 Pintura dentro dele; 🧬 Clone origem→arrastar;
  Recolorir traço; 🎨 Pintar com IA e votar 👍/👎.
