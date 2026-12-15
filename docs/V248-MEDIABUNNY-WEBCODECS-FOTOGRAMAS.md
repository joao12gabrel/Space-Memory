# v248 — Mediabunny + WebCodecs: fotogramas leves de vídeo local

Pedido do Joao: instalar a biblioteca leve (não ffmpeg.wasm pesado).

## O que entrou
- `mediabunny@^1.66.7` (MPL-2.0) em `app/package.json`, carregado **lazy**
  (`import('mediabunny')`) só quando a pessoa anexa um vídeo local —
  chunk separado ~769 KB / ~197 KB gzip, fora do arranque da app.
- Novo `app/src/services/videoFramesMediabunny.ts`
  (`mediabunny-webcodecs-fotogramas-v248`):
  - Mediabunny lê o contentor (MP4/MOV/WebM/Matroska) e o **WebCodecs do
    próprio browser/telemóvel** descodifica (hardware quando existe).
  - `VideoSampleSink.samplesAtTimestamps` extrai até 4 fotogramas
    (5%/35%/65%/92%) desenhados em canvas → JPEG pequeno (≤360px, q0.62),
    iguais aos que a visão já consumia na v247.
  - Timeouts em cada etapa, samples fechadas (`sample.close()`),
    `input.dispose()` no fim. Nunca lança: devolve `null` em falha.
- `webReader.analyzeLocalVideoFile`: tenta Mediabunny primeiro; sem
  WebCodecs, codec não suportado ou erro → **fallback** anterior
  `<video>`+seek+canvas. Transcrição Groq Whisper inalterada.
- O ficheiro de vídeo nunca sai do aparelho nem é guardado no servidor.
  YouTube continua miniatura/fotogramas públicos + legendas (v247).
- Conhecimento do chat/skills atualizado; check novo no testador das
  Definições (`mediabunny-webcodecs-v248`).

## Testes
- `tsc --noEmit` limpo; build Vite OK (chunk lazy confirmado, marcador
  v248 no bundle principal).
- Dirigido: `validateMediabunnyFrames()` true, timestamps 60s →
  [3, 21, 39, 55.2], `hasWebCodecs()` false em Node (fallback correto).
- Tester completo verde ("Tudo a funcionar") com check v248.

## Honesto / prova no telemóvel
- Sem browser Android aqui: a descodificação WebCodecs real e o ganho de
  velocidade confirmam-se no telemóvel do Joao anexando um vídeo curto
  (cabeçalho **v248**). Se o codec não for suportado, o fallback assume
  sem erro visível.
- Instalação npm usou `--legacy-peer-deps` por conflito pré-existente
  esbuild/vite no projeto, não relacionado com o Mediabunny.
