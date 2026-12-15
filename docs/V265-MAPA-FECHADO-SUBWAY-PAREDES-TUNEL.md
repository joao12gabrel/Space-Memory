# v265 — Mapa fechado Subway: paredes e túnel

Problema (Joao): não havia mapa fechado estilo Subway; gerava mapa aberto/cidade. Mapa fechado = só 3 lugares (esquerda/meio/direita), paredes na 1.ª e 3.ª faixa e comboios no meio do caminho.

Causa: a cena do blueprint tinha vias/carris/comboios, mas sem paredes/túnel; e o preview jogável escondia os objetos estáticos no endless, gerando só obstáculos/moedas sobre a cidade aberta com prédios à volta.

Correção:
- Blueprint `endless-metro`/`endless-metro-shooter`: layout explícito MAPA FECHADO; cena com paredes laterais longas (x=±3,25), plataformas, faixa amarela, painéis/cartazes, luzes e 7 arcos de túnel com sinais do metro.
- Preview runtime: recicla segmentos de paredes/plataformas/luzes/painéis/arcos/sinais + balastro/carris das 3 vias com a distância (o corredor nunca acaba nem abre).
- ThreeViewport: no mapa fechado não gera decoração/prédios da cidade à volta; troca de sceneKind reconstrói o mundo.
- Mantidos combinado jogo+imagem (resposta já + imagem depois) e efeito neon glow v264.

Testes: `validateBlueprintEcs()` exige paredes esquerda/direita + arcos e moedas pequenas; check v265 nas Definições; tsc/build.
Prova final: Android do Joao — cabeçalho v265, criar Subway e ver corredor fechado com paredes/túnel/comboios, sem cidade aberta.
