# Auditoria autónoma v19 (2026-12-13)

Autorização: Joao pediu revisão profissional completa e correções automáticas,
testes de tudo (conversa, memória, imagem/camadas, design) e pesquisa internet
a sério para ensinar a IA. Limites: grátis/aberto, licenças/EU, sem fingir.

## Bugs encontrados e corrigidos
1. **Cartão Voz caía dentro do botão de navegação** (`app-v18.js` procurava
   `[data-tab="video"]` = botão da nav). Corrigido para `#video`; v19 garante
   a posição e junta botão "Parar voz" + validação de texto vazio.
2. **Versão visível errada** (mostrava v17 com cache v18). Agora v19 consistente.
3. **Exportações de treino vazias**: lia `sm_chat` (chave inexistente); histórico
   real é `sm_chat_v6`. Corrigido + aviso "sem dados" em vez de ficheiro vazio.
4. **Estudo autónomo não ensinava**: lições iam para `sm_lessons`, prompt lê
   `sm_harness_lessons`; temas não eram títulos Wikipedia (404 silencioso).
   v19 unifica lições (sm_lessons + sm_learnings → Harness) e o estudo usa
   pesquisa real com fontes.
5. **API fraca**: `messages` inválidas/seed inválida davam 500; URL
   `javascript:` aceite; sem limites de tamanho; gravação não-atómica.
   Agora 400 claros, só http(s), tetos (200 KB, 40 mensagens, listas com teto),
   gravação atómica.
6. **Acessibilidade**: foco visível, alvos de toque ≥44px no feedback/nav.

## Pesquisa internet (novo, v19)
`window.__smSearchWeb` substituído: Wikipedia PT (pesquisa + extratos) +
DuckDuckGo em paralelo, reserva Wikipedia EN. Resposta com citações [1][2],
lista de fontes com links e data de consulta; sem fontes → diz honestamente
que não encontrou, nunca inventa. Cada pesquisa guarda lição com fonte no
Harness (treino invisível). Só APIs públicas/metadados — sem scraping em massa,
sem paywalls/logins, sem copiar conteúdo de terceiros além de extratos curtos
com atribuição (Wikipedia CC BY-SA).

## Testes feitos
- `python3 -m unittest discover tests` → 9/9 OK.
- API ao vivo local: messages inválidas 400, seed inválida 400, URL
  `javascript:` 400, referência válida 201, /health 200.
- DOM (jsdom, todos os scripts v2→v19): cartão Voz dentro de `#video` e fora
  da nav; Definições dentro da folha da engrenagem; galeria Gerar/Abrir editor;
  versão v19; 3 abas.
- Pesquisa real: "o que é inteligência artificial" → resposta fundamentada com
  2 fontes Wikipedia e data.
- Imagem Pollinations turbo ao vivo: HTTP 200 (67 KB). LLM7 anónimo: quota
  esgotada neste IP (retry ~45 min) — reservas Groq/NVIDIA/OpenRouter/Puter
  mantêm-se; chaves são do Joao (Definições), nunca no chat.

## Limites honestos
- Separação de camadas fundo/assunto e remoção texto/objeto: aproximações no
  aparelho; perfeito pede GPU/Kaggle (Unlimited-SVG/inpainting).
- Vídeo: sem modelo grátis sem chave no browser; fila Wan/Kaggle.
- Voz clonada: PC/Kaggle (VoiceStudio/Qwen3-TTS), não no browser.
- Arquitetura de scripts em camadas (v2…v19) funciona mas pede consolidação
  futura num único app.js quando houver janela sem pressa.

## v20 — segunda vaga (auditorias galeria/editor + conversa)
- Editor antigo da mascote (.smed) continuava visível no fundo da galeria:
  escondido; fica um só editor (o da imagem do utilizador, por camadas).
- Botões de treino/estudo autónomo saíram da galeria para Definições.
- Lições Harness/estudo passam também para `sm_learnings`, que é o que o
  system prompt realmente lê — antes nunca chegavam ao modelo.
- "Nova conversa" limpa o contexto do modelo; "Apagar memória" (com
  confirmação) apaga memórias/lições/contexto, mantendo chaves.
- Histórico gravado sem bolhas "A pensar…"; Definições deixam de desaparecer
  à segunda abertura; modal não morre após "Variação"; apagar imagem confirma;
  estado inicial honesto.
