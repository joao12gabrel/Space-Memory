# 🚀 Space Memory

**Assistente pessoal com memória persistente** — conversa, análise IA e imagens,
a funcionar no telemóvel e num servidor gratuito, **sem dependências pagas**.
Foco em criação de conteúdo (vídeo/imagem stickman), programação, estudo e
organização do dia a dia, em **português de Portugal**.

> Mascote: robô branco pequeno, boné verde e cachecol/lenço laranja.
> Tema espacial escuro. A estética não muda sem o utilizador pedir.

## O que já está programado

| Parte | Ficheiro | O que faz |
|---|---|---|
| Servidor | `server/app.py` | Python 3.11+ só com biblioteca padrão. SQLite, API completa, fila sequencial (um pedido de conversa de cada vez), deduplicação, token opcional, IA externa opcional |
| Interface | `web/index.html` | 1 ficheiro, 3 abas (**Conversa · Análise IA · Imagens**), mascote SVG, fila offline no telemóvel, ditado de voz pt-PT com confirmação, feedback 👍/👎, prévia stickman PNG |
| Memória inicial | `data/seed.json` | Regras, skills, memória, ideias, referências e tarefas de arranque |
| Treino IA | `training/kaggle_train.py` | Classificador de intenção (TF-IDF + regressão logística), métricas honestas e dataset JSONL para LoRA futuro |
| Notebook | `training/space_memory_kaggle.ipynb` | Importar no Kaggle e **Run All** (CPU chega) |
| AI Studio | `ai-studio/PROMPT.md` | Prompt completo para colar em *System instructions* + prompts de arranque |
| Ideias/arquitectura | `docs/IDEIAS_E_ARQUITETURA.md` | Decisões, roadmap e opções de servidor gratuito |
| Arquitetura híbrida | `docs/ARQUITETURA-HIBRIDA.md` | Camada própria (~30%) + modelos abertos (~70%), Kaggle, licenças UE |
| Testes | `tests/test_server.py` | `python -m unittest discover -s tests -v` |
| Deploy | `Dockerfile`, `render.yaml` | Docker ou Render (free tier) |

## Arrancar em 1 minuto

```bash
python server/app.py
# abre http://localhost:8000  (no telemóvel: http://IP-do-computador:8000)
```

Não é preciso `pip install`: o servidor usa apenas a biblioteca padrão.
A base de dados SQLite é criada em `data/space_memory.db` (fora do Git).

## Como usar

Na aba **Conversa**, escreve normalmente ou usa comandos para guardar:

```text
lembra: gosto de vídeos de espaço
tarefa: gravar o próximo shorts
regra: responder sempre curto
skill: roteiro stickman em 4 cenas
ideia: planeta de gelado
```

- Sem internet, as mensagens ficam **na fila do telemóvel** e são enviadas
  depois, **uma de cada vez**, sem duplicar.
- **Análise IA**: contagens da memória, temas, % de feedback positivo,
  guardar itens e **exportar/importar** a memória em JSON.
- **Imagens**: prompt em português e inglês (9:16, sem texto na imagem) +
  prévia stickman descarregável em PNG, gerada no telemóvel sem custos.
- 🎤 Ditado em pt-PT: o texto aparece primeiro para confirmares antes de enviar.

## Servidor gratuito

1. **Em casa**: `python server/app.py` e acede pelo IP local.
2. **Render (free)**: *New → Blueprint* → este repositório (`render.yaml`).
3. **Docker** (Railway/Fly.io/Hugging Face Spaces/VPS):
   `docker build -t space-memory . && docker run -p 8000:8000 space-memory`

⚠️ Em alojamento público define sempre um token e nunca publiques a base
de dados nem chaves:

```bash
SPACE_MEMORY_TOKEN=um-segredo-teu python server/app.py
```

A app pede o token uma vez e guarda-o no telemóvel. Em planos gratuitos o
disco pode ser efémero: **exporta a memória regularmente** (aba Análise IA).

## Ligar uma IA externa (opcional)

Sem IA externa, o Space Memory responde localmente com as regras e a memória
guardadas. Para respostas de um modelo, define no servidor (nunca no Git):

```bash
AI_API_URL=https://.../v1/chat/completions   # endpoint compatível com OpenAI
AI_API_KEY=a-tua-chave
AI_MODEL=nome-do-modelo
python server/app.py
```

Se a IA externa falhar, o servidor cai automaticamente para a resposta local.

## Treino de IA no Kaggle (grátis)

1. Na app, **Análise IA → Exportar memória** (`space-memory-export.json`).
2. No Kaggle: *New Notebook → File → Import Notebook* →
   `training/space_memory_kaggle.ipynb`.
3. (Opcional) *Add Data* com a exportação. **Run All**.
4. Resultados em `/kaggle/working/outputs`: `intent_model.pkl`,
   `metrics.json` e `dataset_lora.jsonl`.

Começa pelo classificador leve; fine-tuning LoRA de um modelo pequeno só com
dados próprios/consentidos, revistos e avaliados antes de usar.
Destilação (IA grande ensina a pequena) é o caminho para baixar custos.

## Google AI Studio

Abre [`ai-studio/PROMPT.md`](ai-studio/PROMPT.md), copia o bloco para
*System instructions*, cola este README (e a exportação da memória, se
quiseres) como contexto e usa os prompts de arranque incluídos.
Nunca coles chaves, palavras-passe nem dados pessoais de terceiros.

## API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/health` | Estado do servidor |
| GET | `/api/state` | Itens da memória + últimas mensagens |
| POST | `/api/chat` | `{message, client_id}` → resposta (sequencial, sem duplicar) |
| POST | `/api/items` | Guardar memória/tarefa/regra/skill/ideia/referência |
| DELETE | `/api/items?id=N` | Apagar item |
| POST | `/api/feedback` | `{message_id, rating}` (+1/−1) |
| POST | `/api/analysis` | Contagens, temas e feedback |
| POST | `/api/image-prompt` | `{idea}` → prompt PT/EN + negativo |
| GET | `/api/export` | Exportação completa em JSON |
| POST | `/api/import` | Importar exportação |

## Regras do projecto

- Português de Portugal, prático e directo; **grátis primeiro**.
- Não inventar factos nem dizer que se viu a internet sem ver.
- Referências só públicas/legais ou do próprio utilizador, com fonte e licença;
  nunca copiar obras.
- Pedidos um de cada vez; nada de pedidos simultâneos que bloqueiem a app.
- A memória é do utilizador: exportável, importável e fora do Git.

## Contexto e história

Base guardada em 2026-12-12 a partir do espaço Muse **Space Memory**
(slug `ia-criacao-de-conteudo`), com 3 abas (Conversa, Análise IA, Imagens).
Na altura existiam 11 skills, 5 memórias, 8 regras, 22 referências/datasets,
40 tarefas e 3 imagens; a exportação completa chamava-se
`space-memory-dados-vps-2026-12-12.json` e pode ser importada na aba
**Análise IA** (formato de itens compatível). Este repositório transforma essa
base num projecto completo e executável: servidor, interface, treino Kaggle
e prompt de AI Studio.

## Roadmap

Ver [`docs/IDEIAS_E_ARQUITETURA.md`](docs/IDEIAS_E_ARQUITETURA.md):
lembretes, modo estudo com flashcards, gerador de roteiros por série,
embeddings locais, voz de saída, PWA instalável e, mais tarde, LoRA.


## Link de teste

👉 **https://joao12gabrel.github.io/Space-Memory/**

Abre no telemóvel e testa as perguntas e as imagens. Nesse link, sem servidor, a app funciona em **modo local**: responde a perguntas simples, guarda memórias neste aparelho e gera a prévia bonita da imagem no navegador, com prompt PT/EN para o Google AI Studio. Para a IA completa e a memória partilhada, liga o servidor (`python server/app.py`).

Perguntas de teste: `Olá! Quem és tu?` · `lembra: gosto de imagens espaciais bonitas` · `O que lembras de mim?` · `ajuda`


## Aprendizagem com vídeos de referência

Ver [docs/APRENDIZAGEM-VIDEOS.md](docs/APRENDIZAGEM-VIDEOS.md): fila de referências por tema na app e pipeline de estudo (metadados, legendas, transcrição, destilação) com worker backend/Kaggle.
