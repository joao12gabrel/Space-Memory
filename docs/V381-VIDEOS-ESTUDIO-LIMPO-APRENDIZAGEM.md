# v381 — Estúdio limpo + aprendizagem com o open source

Joao 2026-12-17 02:06/02:07: os três presets/modelos logo diretos no
ecrã ficam maus; sem zoom; open source + o nosso próprio a aprender
também com o open source.

Estúdio mobile limpo: modo texto/imagem, foto, prompt e
**Criar vídeo real** primeiro. Presets (Rápido/Equilibrado/Qualidade),
modelos, licenças, roadmap on-device e detalhes recolhidos em
**Opções avançadas**; variantes/sugestões/segundos recolhidos em
Mais opções do prompt. Funções mantidas, alvos ≥48dp.

Aprendizagem visível e honesta: cartão «O nosso aprende com o open
source» mostra Fixe = exemplos bons, Não fixe = correções, por validar.
Cada clipe validado guarda prompt/modelo/preset/modo e pode ser
descarregado como lições JSONL para o dataset de destilação.
Isto ainda não é treino feito nem modelo próprio.

Placa fraca automático: 256×448, 17 frames, 6–8 passos conforme
WebGPU/RAM/buffer detetados, quantização GGUF/INT8 e offload
sequencial CPU↔GPU quando aplicável, estimativa honesta (minutos,
qualidade baixa) e fallback Kaggle/Colab sem fingir.
