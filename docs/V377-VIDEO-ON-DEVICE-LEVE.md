# v377 — Vídeo leve só no processador do telemóvel

Joao (2026-12-17 01:39): maior problema das IAs, programar open source
leve só com processador do telemóvel, sem cloud, vídeo até 10s sem som.

- Investigação honesta (`space-memory-video/ON-DEVICE.md`): difusão de
  vídeo on-device existe em nativo — SnapGen-V 0.6B/4 passos ~4s num
  iPhone 16 Pro Max; Neodragon/MobileWan em NPU Snapdragon com
  destilação+quantização — mas sem pesos web abertos utilizáveis hoje;
  Wan/CogVideoX dão OOM no telemóvel. Não fingimos difusão local.
- Implementado o degrau leve real: **📱 Modo leve** no estúdio —
  movimento sobre a foto da pessoa (aproximar/afastar/deslizar/parallax),
  3/5/10s, 540×960 24fps, sem som, sem cloud, renderizado frame a frame
  em Canvas + MediaRecorder no processador, guardado na Biblioteca com
  Fixe/Não fixe e retenção. Deteção de capacidade (gravação/WebGPU/WASM).
- Cena nova a partir de texto continua Kaggle/Colab (GPU grátis).
- Testes: `validateVideoOnDevice` + check tester v377.
