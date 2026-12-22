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

## Análise desportiva (analise-desportiva-v469)
Ferramenta `dados.analisar_dados` no registo MCP (confirmação, porque
pesquisa na rede): resultados/estatísticas de equipas e jogos usam a
pesquisa web que a app já tem (Render /search, SerpApi com a chave da
pessoa se existir, Wikipedia) e a resposta só afirma o que está nas
fontes, com link e data. **Sem fonte, não inventa resultado** — pede
equipa/competição/data. Séries com padrão (forma, golos nos últimos
jogos) recebem tendência/probabilidade com intervalo, **nunca certeza**.

Regra honesta obrigatória: casino/roleta/cartas/slots são **sorte
independente** — cada jogada não depende das anteriores, não dá para
prever e a app não cria sistemas de aposta. Futebol tem padrão
parcial (forma, plantel, casa/fora), por isso probabilidade faz
sentido; certeza, nunca.

### Fontes gratuitas possíveis (verificar licença/termos antes de ligar)
Nenhuma conta nem chave nova foi ligada; isto é só o mapa:
- Pesquisa web existente da app (já ligada): Render /search,
  Wikipedia/Wikidata (CC), SerpApi com chave da pessoa (250/mês).
- football-data.org: plano grátis permanente, 12 competições
  (incl. Primeira Liga), resultados com atraso, 10 pedidos/min;
  precisa de registo/chave e os termos limitam uso comercial.
- API-Football (API-Sports): grátis 100 pedidos/dia, todas as
  competições; precisa de registo/chave; verificar termos.
- TheSportsDB: API grátis com consultas limitadas (30/min), dados
  comunitários (podem vir incompletos/atrasados; não serve para
  apostas/liquidação); livescores só no plano pago.
- openfootball (GitHub): datasets abertos de calendários/resultados,
  licença por repositório — confirmar antes de usar/treinar.
Antes de ligar qualquer uma: confirmar licença, limites e se o uso
(comercial futuro incluído) é permitido; chave só nas Definições da
pessoa, nunca no código/chat.

## Bibliotecas de pesquisa por assunto (pesquisa-focada-v469)
Classificador simples de assunto no chat: futebol/resultados,
produto/preço em Portugal, comida/receita, tecnologia, viagem.
Pedido de pesquisa/preço/receita (ou foto + «o que é isto/quanto
custa») dispara pesquisa focada nesse domínio (query com termos do
domínio, ex.: «preço Portugal comprar loja €») usando a pesquisa web
existente, com fontes visíveis (título, excerto, link, data). Foto
anexada: a visão (chave Google da pessoa) identifica produto/assunto
primeiro; sem visão disponível diz isso e pede o nome — nunca inventa
marca, modelo, preço nem resultado. Preço só vale o que a fonte
mostra, na data dela.

Casino (roleta, bacará, fantan, cartas, slots): estudar sim —
probabilidades, margem da casa e porque é que estratégias conhecidas
não mudam a média; prometer previsão nunca: sorte independente,
nada garantido, sem sistemas de aposta, demo sem dinheiro real.

### Fases seguintes (documentado, não ligado)
1. Bibliotecas por domínio com fontes próprias verificadas:
   desporto (football-data.org/API-Football/TheSportsDB, licença e
   limites confirmados), preços PT (comparadores com termos claros),
   comida (datasets de receitas com licença), tecnologia (fichas
   técnicas), viagem (horários oficiais). Chave só da pessoa, nas
   Definições; nada de contas novas criadas pela app.
2. Identificação por foto mais forte: OCR de etiquetas/códigos de
   barras no aparelho + visão, com confirmação da pessoa antes de
   pesquisar preço.
3. Séries guardadas por assunto (forma da equipa, preço do produto
   ao longo do tempo) a alimentar a previsão TimesFM/local com
   histórico real recolhido com fonte e data.
4. Alertas honestos (preço baixou, jogo amanhã) só com dados de
   fonte e consentimento; nunca promessas de ganho.

## Modo Validar — conselho + perfis (modo-validar-v469)
Versão leve nossa, inspirada em enxames de agentes (MiroFish):
«valida isto: …» chama um conselho de 3 olhares — céptico, prático e
especialista do assunto — pelas rotas gratuitas existentes (crítico,
Gemini Flash-Lite, juiz), cada um a criticar antes de entregar.
«simula 30 perfis para testar o preço: …» junta um termómetro de
20–50 perfis simulados por segmentos (poupador, curioso, prático,
céptico) com motivos legíveis. É termómetro, **não oráculo**: não é
inquérito real e não garante vendas. Só dispara em «valida isto»/
simulação/teste de ideia-preço-título; conversa simples continua
rápida, sem conselho. Sem modelo disponível (sem chaves), responde
com checklist local claramente rotulada — nunca finge três IAs.

### Fases seguintes
1. Conselho com memória do projeto (criticar contra decisões e
   feedback Fixe/Não fixe guardados) e 5 olhares em pedidos grandes.
2. Perfis aprendidos do público real (com consentimento): segmentos
   a partir de comentários/feedback verdadeiros, não inventados.
3. Simulação de vídeo/título com miniatura e primeiros 3 segundos,
   motivos por segmento e variantes A/B para o Joao escolher.
4. Registo de validações: ideia, críticas, decisão do Joao e
   resultado depois — para aprender que conselhos acertaram.

## Memória por janela/projeto (memoria-janela-v469)
Visão do Joao: cada conversa/projeto X/Y guarda contexto,
preferências e estado do trabalho; ao voltar ao projeto a IA lembra
sem perguntar outra vez — respostas mais rápidas e certas. O Modo
Validar ajuda anti-alucinação/raciocínio só nos complexos, sem tornar
o chat lento.

Desenho implementado (leve, local, sem custo):
- Por janela (projeto+conversa), neste telemóvel: preferências e
  decisões detetadas nas frases da pessoa («prefiro…», «nunca…»,
  «decidimos…»), temas recentes, último pedido e nº de pedidos.
  Nunca guarda segredos (filtro existente).
- Resumo automático curto injetado como contexto só dessa janela
  nas respostas do chat — a frase nova da pessoa manda sobre o
  resumo. Conversa simples não chama modelo extra: não abranda.
- «O que lembras deste projeto?» mostra a memória da janela.
- Separação: memória da janela ≠ memória geral da pessoa ≠ diário
  exato de projeto (v238) — cada uma com o seu âmbito.

### Fases seguintes
1. Resumo por modelo (grátis) ao fechar conversa longa: estado,
   pendentes e próximo passo, editável/apagável pela pessoa.
2. Preferências por projeto visíveis nas Definições (ver, corrigir,
   apagar por janela) e exportação no backup.
3. Recuperação semântica só dentro do projeto (embeddings locais)
   para projetos grandes, com fontes/datas do que foi dito.
4. Modo Validar a usar a memória da janela como prova: criticar
   contra decisões/preferências guardadas, assinalando contradições.
