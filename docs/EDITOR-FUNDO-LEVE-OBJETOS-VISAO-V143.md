# v143 — Remover fundo sem encravar + objetos da visão em camadas

Problema (João, 2026-12-15 01:09): tocar "Remover fundo" bugava/sobrecarregava
a página e o site ia abaixo no telemóvel. Causa: a rota principal carregava
o RMBG-1.4 (~45MB) e corria inferência WASM na thread principal, com canvas
até 1536px e histórico de 24 snapshots com dataUrls grandes.

## Correções
- **Rota principal leve** "Remover fundo leve · manter {sujeito}": usa o
  título/caixa do objeto identificado pela visão (protegido) + cor dominante
  das bordas (flood-fill ligado às bordas). Sem descarregar modelo nenhum.
  Trabalho no máximo a 1024px; proporção preservada.
- **IA pesada opcional**: RMBG continua disponível atrás de confirmação com
  aviso (~45MB, pode encravar telemóveis fracos), agora a 512px de entrada,
  saída máx. 768px e tensor libertado.
- **Objetos da visão em camadas**: botão separa fundo (objetos tapados pela
  faixa vizinha) + uma camada por objeto identificado (título/partes/cores
  guardados). Por objeto: Selecionar / Só este / Remover (oculta a camada,
  o fundo tapado fica) / Mostrar.
- Histórico do editor: 24 → 12 snapshots (menos memória).

## Limites honestos
- Fundo complexo (foto real sem cor lisa nas bordas) pode ficar imperfeito na
  rota leve; aí a IA pesada opcional ou "Marcar à volta" são o caminho.
- Tapagem do objeto no fundo é aproximação por faixa vizinha, não inpainting IA.
- Sem browser Android neste ambiente: prova final é no telemóvel do João.

## v144 — Feedback bom/mau após remover fundo
Depois de remover (leve-cor ou IA pesada) aparece "Fundo removido — ficou
bom?" com 👍/👎 e razões (cortou o sujeito / sobrou fundo / bordas más).
Guarda `bgRemovalFeedback` na imagem (método, sujeito, cor, tolerância,
cobertura) e uma lição: bom = repetir método/tolerância; mau = subir
tolerância (sobrou fundo) ou baixar/proteger mais (cortou). Ao reabrir a
imagem, a tolerância inicial já vem ajustada pelo feedback anterior.
