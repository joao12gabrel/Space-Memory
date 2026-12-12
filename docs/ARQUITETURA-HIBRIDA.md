# Arquitetura híbrida do Space Memory

> Ideia do João (2026-12-12): uma IA própria construída sobre modelos abertos,
> sem APIs pagas. As percentagens abaixo são uma **meta de desenho** — quanto
> do comportamento queremos controlar nós — e não uma mistura literal de
> pesos de modelos. Não se "fundem" 30% de um modelo com 70% de outro; constrói-se
> uma camada própria à volta de modelos de fundação abertos.

## A divisão alvo

### ~30% camada própria (o que é mesmo nosso)
- **Memória**: factos, tarefas, skills, regras e histórico guardados por
  utilizador, com apagar/editar e exportação (JSON de treino).
- **Feedback**: 👍/👎 com motivo em respostas e imagens; percentagem positiva
  e motivos mais comuns alimentam o painel de aprendizagem.
- **Folha de estilo**: cores, legendas, ritmo e estética bloqueada do mascote
  (boné verde, lenço laranja, fundo preto espacial, verde-lima).
- **Routing**: decidir que motor responde a cada pedido (local, chat, imagem,
  vídeo, transcrição) conforme custo, latência e disponibilidade.
- **Personalidade**: tom, língua (pt-PT), regras de conversa e limites do
  Space Memory — vive em prompts de sistema e dados curados, não nos pesos.

### ~60–70% modelos de fundação abertos (o motor)
- **Chat/raciocínio**: modelos abertos tipo Llama ou NVIDIA Nemotron (ou
  equivalentes), escolhidos por licença, tamanho e qualidade em português.
- **Vídeo**: Wan 2.2 (Apache 2.0) quantizado, para caber em GPUs modestas.
- **Imagem**: modelo de imagem aberto compatível com a folha de estilo e com
  imagens de referência do mascote.
- **Voz/legendas**: Whisper (transcrição) e TTS gratuito (ex.: Edge TTS com
  moderação) para narrações secundárias.

## Como a nossa camada "aprende" com os grandes
Não é treino do zero nem cópia de pesos. É **curadoria de dados ao estilo
destilação**:
1. Recolher pares pergunta → resposta/imagem com feedback humano (👍/👎 + motivo).
2. Guardar os melhores exemplos como conjunto de referência (exportação JSON
   já existe na aba Análise IA).
3. Usar esse conjunto para: prompts com exemplos (few-shot), afinação leve
   (LoRA) quando houver GPU, e testes de regressão antes de trocar de modelo.
4. Referências da internet só entram **curadas e validadas** — fontes com
   nome, data e revisão. Sem filtro, a IA aprende lixo e erros.

## Onde corre (sem pagar)
- **Telemóvel/browser**: camada própria, memória local, editor de camadas,
  feedback, ideias de vídeo. Funciona offline em modo local.
- **Kaggle**: treino e testes em lote (GPU T4 gratuita, ~30 h/semana, sessões
  limitadas). Serve para experiências e afinação, **não** como servidor
  permanente da app.
- **Servidor gratuito** (quando existir): routing para os modelos abertos,
  com fila e limites honestos em vez de promessas de "ilimitado".

## Licenças — verificar sempre, com atenção à UE
- Preferir licenças permissivas (Apache 2.0, MIT) e ler os termos de cada
  modelo antes de construir em cima dele.
- Exemplo de armadilha: há modelos de vídeo populares cuja licença
  comunitária **exclui a União Europeia** — inutilizáveis legalmente em
  Portugal, por muito bons que sejam.
- Registar aqui, para cada modelo adotado: nome, versão, licença, data da
  verificação e link dos termos.

| Modelo | Uso | Licença | Verificado em |
|---|---|---|---|
| Wan 2.2 | Vídeo | Apache 2.0 | 2026-12-12 |
| (a escolher) | Chat | — | — |
| (a escolher) | Imagem | — | — |

## Ordem de construção
1. Camada própria sólida na app (memória, feedback, painel, exportação). ✅
2. Testar Wan 2.2 quantizado no Kaggle com uma cena real; medir tempo e
   consistência antes de prometer geração na app.
3. Escolher modelo de chat aberto e ligar via routing, com a memória e a
   personalidade por cima.
4. Folha de estilo + Estúdio de Reels (legendas sincronizadas por Whisper).
5. Só depois: contas, sincronização e servidor permanente.
