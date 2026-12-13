# Guia de APIs — quais escolher e onde colar

Regra de ouro: **nunca enviar chaves no chat**. O Joao entra nas contas,
gera cada chave e cola ele próprio. O Muse guia, não recebe chaves.

## Prioridade (foco imagem + conversa)

| Ordem | API | Para quê | Onde buscar a chave grátis | Render (Environment) | App (Definições) |
|---|---|---|---|---|---|
| 1 | Groq (Llama 3.3 70B) | Chat principal rápido | console.groq.com → API Keys | `GROQ_API_KEY` | Chave Groq |
| 2 | NVIDIA NIM | Segundo cérebro + imagem SD3.5 | build.nvidia.com → Get API Key | `NVIDIA_API_KEY` | Chave NVIDIA NIM |
| 3 | OpenRouter (Nemotron free) | Raciocínio/código, reserva | openrouter.ai → Keys | `OPENROUTER_API_KEY` | Chave OpenRouter |
| 4 | Gemini (Google AI Studio) | Chat reserva + imagem Gemini | aistudio.google.com → Get API key | `GEMINI_API_KEY` | Gemini (cartão APIs) |
| 5 | Cloudflare Workers AI | Imagem Leonardo Phoenix, 10k Neurons/dia | dash.cloudflare.com → Workers AI → Use REST API | `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` | Cloudflare Account ID + Token |
| 6 | Hugging Face | Imagem SDXL + chat reserva | huggingface.co/settings/tokens | `HF_TOKEN` | Hugging Face (cartão APIs) |

Reservas extra de chat já na app: Cerebras, SambaNova, Mistral, Together (trial).

## Como colar no Render (servidor Treinar)
1. dashboard.render.com → serviço **space-memory-api**.
2. **Environment** → **Add Environment Variable**.
3. Key = nome exato da tabela (ex.: `GROQ_API_KEY`), Value = chave colada.
4. **Save Changes** → o Render faz deploy sozinho.
5. Confirmar: abrir https://space-memory-api.onrender.com/health —
   o provedor passa a `true`.

## Como colar na app (telemóvel)
1. Space Memory → engrenagem ⚙️ Definições.
2. Colar cada chave no campo com o mesmo nome.
3. Guardar modelos / Guardar Cloudflare. Botão **Testar** em cada ligação.
4. Chaves ficam só neste aparelho (localStorage), nunca no Git/chat.

## O que o Muse pode fazer por ti
- Guiar passo a passo e abrir as páginas certas contigo.
- Verificar /health e dizer quais provedores já estão ativos.
- Não pode: entrar nas tuas contas, gerar nem receber as chaves.
