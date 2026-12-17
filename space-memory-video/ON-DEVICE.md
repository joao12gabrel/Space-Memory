> ⚠️ v378: Joao rejeitou zoom/parallax como gerador — removido da UI. Geração real é híbrida GPU; este ficheiro fica só investigação.

# Vídeo on-device — investigação e caminho (2026-12-17)

Problema: gerar vídeo só no telemóvel, sem cloud, leve e rápido.
É dos maiores problemas das IAs de vídeo: modelos de difusão exigem
GPU forte, muita memória e minutos por clipe.

## O que a investigação mostra
- **SnapGen-V** (CVPR 2025, arXiv:2412.10494): 0.6B parâmetros, 4 passos
  destilados, vídeo de 5s em ~4.1s num iPhone 16 Pro Max — primeiro
  text-to-video em tempo real no telemóvel, nativo.
- **Neodragon** (ICLR 2026, Qualcomm): DiT comprimido para NPU Hexagon
  (destilação do codificador de texto e do decoder, poda, poucos
  passos), 49 frames em ~6.7s.
- **MobileWan** (Qualcomm): Wan2.2-5B destilado/quantizado 8-bit em NPU
  Snapdragon 8 Gen 5, 5s 480×832 em ~20s.
- Modelos abertos atuais (Wan, CogVideoX-2B, LTX) **não cabem** na
  memória de um telemóvel comum numa web app (OOM); não há hoje pesos
  leves abertos prontos para WebGPU/WASM no browser Android.

## O que fazemos (honesto, por degraus)
1. **Já (v377): modo leve no processador** — movimento real sobre a foto
   (câmara virtual zoom/pan/parallax), até 10s, sem som, sem cloud,
   Canvas+MediaRecorder, frames reduzidos (540×960, 24fps).
2. **Cena nova de texto:** GPU grátis Kaggle/Colab + recetor (v372+).
3. **Vigiar:** pesos leves abertos (≤1B, quantizados) para WebGPU/WASM;
   quando existirem com licença clara, ligar como motor on-device real.

## Fontes/repos 2026-12-17 (v379)

| Fonte | Licença | Tamanho/alvo | Uso nosso |
|---|---|---|---|
| huggingface/diffusers.js | Apache-2.0 | Wan 2.1 1.3B, 6,7GB, WebGPU browser | Protótipo GGUF baixa res/frames |
| Qualcomm-AI-research/MobileWan + HF checkpoint | BSD-3-Clause-Clear (código) | Wan2.2-5B destilado, 480x832/81f/3 passos, NPU Snapdragon | Caminho Android NPU |
| Neodragon (Qualcomm) | investigação, código a confirmar | 640x1024/49f ~6,7s Hexagon NPU, ~3,5GB RAM | Referência destilação |
| SnapGen-V | investigação | 0,6B/4 passos, 5s iPhone 16 Pro Max | Referência tiny |
| ExecuTorch / LiteRT | BSD/Apache-2.0 (confirmar) | Android CPU/GPU/NPU quantizado INT8/W8A16 | Runtime nativo futuro |

Escolha executável: 1) protótipo WebGPU Diffusers.js Wan GGUF
17–33 frames 256–480p poucos passos com gate WebGPU/memória;
2) medir Android real; 3) Android NPU MobileWan/ExecuTorch;
4) híbrido GPU continua ponte. Sem zoom fingido.

## v380 protótipo WebGPU (2026-12-17)
Pesquisa internet/YouTube/GitHub: Diffusers.js preview Apache-2.0 corre
Wan 2.1 1.3B Apache-2.0 no browser WebGPU, download 6,7GB, CausVid LoRA
não-comercial (excluído); benchmarks em Mac M4 Max, não telemóvel.
MobileWan BSD-3-Clause-Clear + Qualcomm Responsible AI, checkpoint HF,
480×832/81f/3 passos em Snapdragon NPU, decoder otimizado não libertado.
ExecuTorch BSD e LiteRT Apache-2.0: runtimes Android CPU/GPU/NPU.
YouTube: demos Snapdragon on-device, sem código reutilizável encontrado.
Implementado: gate capacidade (WebGPU adapter/buffer, RAM, espaço,
WebCodecs) + confirmação 6,7GB + lazy Diffusers.js 17f 256×448 12 passos
texto→vídeo, MP4 p/ Biblioteca se correr; erro honesto se OOM/preview
falhar. Imagem→vídeo local = Android NPU futuro. Ponte GPU mantém-se.
