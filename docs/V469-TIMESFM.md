# v469 — Previsão TimesFM (previsao-timesfm-v469)

Pedido do Joao (2026-12-22): usar o TimesFM no nosso sistema — chat com
números → previsão explicada, ajuda em estudos/dados e prever
quota/custos.

## O que é
TimesFM (Time Series Foundation Model), da Google Research: modelo
pré-treinado que prevê os próximos valores de uma série numérica
(vendas, acessos, notas, gastos) a partir do histórico, sem treinar
nada por série. Devolve previsão pontual + quantis (intervalo provável).

Licença verificada 2026-12-22 no repositório oficial
(github.com/google-research/timesfm): código Apache-2.0; pesos até à
versão 2.5 Apache-2.0; pesos 3.0 sob licença não-comercial separada.
**Usamos a 2.5** (`google/timesfm-2.5-200m-pytorch`) para ficar
Apache-2.0 também nos pesos, incluindo uso comercial futuro.

## O que ficou real na app (v469)
- Ferramenta `dados.prever_serie` no registo MCP v443, permissão
  **livre**, sem segredos (só o nome RENDER_TOKEN, opcional).
- Chat: «prevê os próximos 3 meses: 120, 135, 128, 150, 162, 158»
  extrai a série, chama `POST /forecast` no Render configurado
  (URL + RENDER_TOKEN das Definições, como as outras rotas) e mostra
  tabela + barras + intervalo + tendência em pt-PT.
- Sem servidor a responder: **estimativa simples local** (regressão
  linear + média móvel, intervalo pelos resíduos) claramente rotulada
  «estimativa simples local — TimesFM ainda não ligado no servidor».
  Nunca se finge que é TimesFM.
- Sem números (ou menos de 3): pede o histórico, não inventa.
  Saudação/conversa normal não dispara a ferramenta.

## Ligar no servidor (pendente de deploy/RAM)
Endpoint já está em `api/app.py`: `POST /forecast` com token
(scope chat), valida série 3–1024 números finitos e horizonte 1–256,
carrega o modelo uma vez e devolve
`{ok, model:"timesfm-2.5-200m", forecast:[...], low:[...], high:[...]}`
(low/high = quantis 10%/90%). Sem o pacote instalado devolve 503
honesto `timesfm_not_installed` e a app cai para a estimativa local.

Para ligar: no serviço Render, instalar `pip install timesfm[torch]`
(build command) e fazer redeploy. Aviso honesto: o modelo 200M com
PyTorch pede vários GB de RAM — o plano free do Render provavelmente
não chega; alternativas são um plano com mais RAM ou correr o
endpoint numa sessão Kaggle/Colab. Até lá, a previsão local rotulada
é o comportamento real.

Payload de exemplo:
```json
POST /forecast
X-Space-Token: <RENDER_TOKEN>
{"series":[120,135,128,150,162,158],"horizon":3}
```

## Limites
- Precisa de histórico; sem dados não há previsão (pede, não inventa).
- Previsão é estimativa com intervalo, não certeza; acontecimentos
  novos (promoções, feriados, mudanças) não estão no histórico.
- Séries muito curtas (3–5 pontos) dão intervalos largos — honesto.
