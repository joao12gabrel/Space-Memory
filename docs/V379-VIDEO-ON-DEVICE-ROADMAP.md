# v379 — Quebrar o impossível: gerar no processador do telemóvel

Direcção Joao 2026-12-17 02:01: texto->vídeo e imagem->vídeo gerados
pelo processador do telemóvel, não só computador; procurar fundos/
fontes/repositórios. Zoom rejeitado, não defender.

Pesquisa (fontes em `space-memory-video/ON-DEVICE.md`): Diffusers.js
Apache-2.0 corre Wan 2.1 1.3B via WebGPU no browser (6,7GB, grande
demais hoje p/ telemóvel comum; GGUF/baixa resolução é o protótipo);
MobileWan BSD-3-Clause-Clear + checkpoint HF destila Wan2.2-5B p/ NPU
Snapdragon; Neodragon/SnapGen-V provam NPU sem pesos web abertos;
ExecuTorch/LiteRT são runtimes Android NPU quantizados.

Implementado: roadmap executável visível no estúdio (details), híbrido
GPU como ponte honesta. Próximo protótipo: WebGPU 17–33 frames
256–480p poucos passos, medir RAM/tempo/calor no Android real.
