# Editor — fundo IA leve U²-Netp + Poof opcional (v148)

## Pesquisa
- **U²-Netp**: modelo geral de objeto saliente, 4,6 MB, Apache-2.0, entrada 320×320. Corre no navegador com ONNX Runtime Web (MIT), em Web Worker, sem chave e sem upload. É a rota principal nova.
- **MODNet**: Apache-2.0 e leve, mas especializado em retratos/pessoas; não resolve carro/gato/objetos gerais.
- **BiRefNet lite**: MIT e melhor qualidade, mas ONNX fp16 ~114 MB — demasiado pesado para o telemóvel.
- **RMBG/BRIA**: qualidade alta, mas modelo pesado/non-commercial no browser e já tinha encravado; removido na v146 e não volta.
- **Poof API**: qualidade profissional, 100 créditos grátis/mês sem cartão, depois pago. Fica opcional com chave do utilizador em Definições, só no telemóvel e fora dos backups.
- **remove.bg/Photoroom/Clipdrop**: quotas grátis pequenas, uma vez ou com marca de água; piores para uso contínuo pessoal.

## Implementação
- Botão principal **Remover fundo IA leve**: descarrega runtime/modelo só ao tocar, guarda modelo em Cache API, inferência em Worker descartável com timeout, máscara suave aplicada à proporção original.
- Se a IA leve falhar/não encontrar sujeito, cai honestamente para a rota por cor das bordas.
- Botão **Poof profissional** só envia imagem se o João colar a sua chave; sem chave explica onde criar e não envia nada.
- Feedback 👍/👎 continua a guardar método/sujeito/cobertura como lição.

## Teste real
- Modelo descarregado da fonte pública (4.574.861 bytes, CORS `*`), inferência WASM em Node sobre recorte do carro da captura: máscara 320×320, cobertura ~47%, carro reconhecido/recortado; reflexo escuro pode ficar parcialmente porque faz parte do sujeito saliente.
- Build/testador/tsc executados antes de publicar. Prova final de toque/download no Android é no telemóvel do João.
