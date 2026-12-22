# v474 — Apagar objeto nítido, sem blur

Pedido do Joao (2026-12-22, teste no telemóvel, pele/mãos): a zona apagada
ficava com desfoque horrível. Não devia acontecer.

## Causa
1. Máscara grande batia no limite de 4000 remendos do exemplar e o resto
   era preenchido por difusão (média de vizinhos = blur).
2. O apagar herdava o modo «fundo liso» (difusão) se ele estivesse ativo
   em Texto/logo.

## Correção
- Apagar usa sempre textura real, com opção de qualidade: **Nítida**
  (predefinida; remendos 13×13 em máscaras grandes, procura larga, grão
  restaurado) ou **Rápida**.
- Sem limite de remendos que force difusão; fronteira incremental e
  validação de fonte O(1) para não travar o telemóvel.
- Correção de tom por remendo (offset médio alvo−fonte) e penalização de
  distância: a textura copiada casa com o gradiente local (pele).
- Detalhe/grão restaurados no interior (unsharp leve + grão medido no
  anel envolvente); suavização só na transição de 1–2px.
- Aviso honesto em zonas complexas (pele/mãos/rosto): pode ver-se
  textura repetida; apagar por partes e comparar antes/depois.

## Prova sintética (pele/textura, 1138×1536, máscara 11%)
Folha comparativa em `docs/provas-v474/comparacao-pele.jpg`
(antes / depois v473 / depois v474).
- v473: 4001 remendos (limite), resto difusão; nitidez da zona
  preenchida **13,0 vs 22,4** da envolvente (**58%**) — mancha desfocada.
- v474 nítida: 3822 remendos, `diffusionFilled: 0`; nitidez **25,9 vs
  22,4** (**116%**) — grão preservado, sem desfoque.
- v474 rápida: nitidez 25,1 (112%), também sem difusão.
- Tempo desktop da prova: ~14s nítida / ~7s rápida numa máscara muito
  grande; no telemóvel pode demorar mais (cede frames, não trava).
Limite honesto: buraco grande sobre gradiente/linhas continua a poder
deixar fantasma ténue — não é IA generativa grande. Prova final: Android
do Joao.
