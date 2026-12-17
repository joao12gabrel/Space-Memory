# v380 — Protótipo WebGPU no processador

Joao 2026-12-17 02:04 (screenshot v379): procurar internet/YouTube/GitHub
para gerar vídeo na nossa open source/processador, texto e imagem→vídeo,
sem zoom.

Fontes/licenças em `space-memory-video/ON-DEVICE.md`: Diffusers.js
Apache-2.0 + Wan 2.1 1.3B Apache-2.0 (6,7GB, preview, CausVid NC fora);
MobileWan BSD-3-Clause-Clear+Qualcomm Responsible AI (NPU Snapdragon);
ExecuTorch BSD / LiteRT Apache-2.0 (Android NPU).

Implementado no estúdio: **Testar este telemóvel** (WebGPU/RAM/espaço) e
**Tentar no processador** só após gate+confirmação do download; plano
17 frames 256×448 12 passos, MP4 entra na Biblioteca se o modelo correr,
erro honesto se não correr. Imagem→vídeo local fica Android NPU.
Ponte GPU Kaggle/Colab continua caminho real garantido.
