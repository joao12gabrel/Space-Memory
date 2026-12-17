# Concorrência vídeo mobile — pesquisa 2026-12-17

Pedido do Joao: analisar concorrentes (GitHub/internet), problemas que
a maioria não resolve, e programar a nossa solução profissional open
source: criar vídeo só pelo telemóvel, fácil, simples e rápido.

## O que os concorrentes fazem mal (fontes consultadas)

- **Créditos que acabam depressa e falhas pagas**: planos grátis são
  amostras (ex.: Runway 125 créditos uma vez, sem renovar), filas
  grátis podem passar 30 min em hora de pico e gerações falhadas
  consomem créditos — https://aigensz.com/free-ai-video-generator-2/
- **Marca de água e uso não-comercial no grátis** (Kling, Luma,
  Hailuo/Runway nos planos free) e preços de entrada a subir
  (Luma Plus ~30 USD/mês; resolução/HDR multiplica o custo por clipe)
  — https://www.toolworthy.ai/blog/luma-dream-machine-alternatives
  e https://honeyvid.ai/learn/luma-ai-alternatives/
- **Grátis = clipes curtos, 480p/720p, filas lentas, restrições**:
  nenhum deve ser tratado como produção ilimitada
  — https://www.inferse.com/867955/best-free-image-to-video-ai-generators/
- **Open-source preso ao desktop/GPU forte**: Wan 2.2 pede ~24 GB
  VRAM; LTX é o mais rápido para iterar (8–16 GB), CogVideoX o mais
  leve/maduro; interfaces típicas são ComfyUI/desktop, não telemóvel
  — https://github.com/captainit/awesome-aigc/blob/HEAD/README.en.md
  e https://skillmd.com/skills/ashikonik/text-to-video-local
  e https://www.loremotion.com/blog/best-open-source-ai-video-models-2026/

## Problema não resolvido que atacamos

Quem só tem telemóvel (sem PC/GPU, sem cartão para créditos) fica de
fora: ou paga créditos com marca de água e filas opacas, ou enfrenta
ComfyUI/notebooks pensados para desktop.

## A nossa solução (Space Memory Video, v376)

Só telemóvel, sem créditos nem marca de água:

1. Escrever ideia ou anexar foto (chat ou estúdio).
2. **Preset de 1 toque** — ⚡ Rápido (LTX 3s 480p, 25 passos),
   🎬 Equilibrado (Wan 5s 480p, 40 passos), 💎 Qualidade
   (Wan 5s 720p, 50 passos) — modelo/segundos/resolução/passos
   escolhidos sozinhos, com **estimativa honesta** de minutos/quota
   antes de gerar (nada de fila opaca).
3. Nossa AI melhora prompt/variantes (Harness); modelo aberto gera
   na GPU grátis Kaggle/Colab com os passos do preset no notebook.
4. Recetor Render devolve o clipe sozinho à Biblioteca; Fixe/Não
   fixe ensina a próxima (dados nossos, destilação futura).

**Honesto:** demora minutos (GPU grátis partilhada, quota semanal),
não é instantâneo nem modelo próprio treinado. Rapidez percebida vem
de menos passos de utilizador, preset leve por defeito para testar e
estado/estimativa claros — não de fingir geração local.
