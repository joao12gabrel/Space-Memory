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
