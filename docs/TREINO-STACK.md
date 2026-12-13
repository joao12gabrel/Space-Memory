# Stack de treino Space Memory — 4 ferramentas juntas, grátis

Não é uma ferramenta só: cada uma trata de uma camada. Licenças verificadas 2026-12-13.

| Ferramenta | Licença | Papel | Onde corre |
|---|---|---|---|
| Harness² (Google) | Apache 2.0 | Lições: feedback/críticas viram regras no contexto | Browser (leve) + Kaggle (ciclo completo) |
| DSPy (Stanford) | MIT | Otimiza prompts/instruções com métrica | Kaggle/PC (Python) |
| Unsloth | Apache 2.0 (core) | LoRA/QLoRA rápido, pouca VRAM | Kaggle T4 grátis |
| Axolotl | Apache 2.0 | Fine-tuning reprodutível por YAML, DPO/GRPO | Kaggle/GPU |

## Pipeline Kaggle (grátis, ~30h GPU/semana)
1. Na app: Definições → exportar dataset (formato de cada ferramenta).
2. Kaggle notebook GPU T4: `pip install unsloth dspy` (Axolotl opcional).
3. DSPy: compilar prompts com exemplos 👍 da app (métrica = feedback).
4. Unsloth QLoRA: modelo aberto pequeno (ex. Llama/Qwen 3-8B, verificar licença do modelo base) com conversas+lições em JSONL chat.
5. Avaliar, exportar adaptador GGUF → Ollama local → router da app.
6. Harness²: variantes de instruções testadas, lições vencedoras voltam à app.

## Verdades
- Browser: só lições/exportações. Treino de pesos NÃO corre no browser.
- Licença da ferramenta ≠ licença do modelo base: verificar sempre (UE!).
- Qualidade vem dos dados: feedback e referências curadas valem mais que horas de GPU.
