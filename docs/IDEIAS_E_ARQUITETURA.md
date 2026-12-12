# Ideias e arquitectura

## Arquitectura actual

```text
Telemóvel (web/index.html, 1 ficheiro)
  │  fila sequencial + fila offline (localStorage), sem pedidos simultâneos
  ▼
Servidor Python stdlib (server/app.py) ── SQLite (memória, tarefas, regras,
  │                                        skills, ideias, mensagens, feedback)
  ├─ Resposta local (regras + memória relevante) — funciona sem IA externa
  └─ IA externa opcional (endpoint compatível com OpenAI, chave só no servidor)

Kaggle (training/) ── exportação da app ──▶ classificador de intenção
                                            + dataset JSONL para LoRA futuro
AI Studio (ai-studio/PROMPT.md) ── prompt completo + README como contexto
```

Decisões:

- **Zero dependências e zero custos** no servidor: só Python 3.11+.
- **Um pedido de conversa de cada vez** (lock no servidor + fila no telemóvel),
  com `client_id` para nunca duplicar mensagens ao reenviar.
- **Memória exportável** em JSON: o utilizador é dono dos dados.
- **Estética fixa**: tema espacial escuro, mascote robô branco com boné verde
  e cachecol laranja, 3 abas (Conversa, Análise IA, Imagens).

## Ideias por prioridade

### Já feito
- [x] Conversa com memória, regras, skills, tarefas e ideias
- [x] Comandos `lembra:` / `tarefa:` / `regra:` / `skill:` / `ideia:`
- [x] Fila offline, deduplicação, feedback 👍/👎
- [x] Análise IA: contagens, temas, % de feedback positivo
- [x] Imagens: prompt PT/EN + prévia stickman PNG gerada no telemóvel
- [x] Voz: ditado pt-PT com confirmação antes de enviar
- [x] Exportar/importar memória; token opcional de acesso
- [x] Treino Kaggle: classificador + métricas + dataset LoRA
- [x] Prompt completo para AI Studio

### A seguir (grátis)
- [ ] Lembretes com hora e notificações locais
- [ ] Modo estudo: flashcards gerados da memória
- [ ] Gerador de roteiros por série (personagens e cenários guardados)
- [ ] Embeddings locais pequenos para memória semântica
- [ ] Voz de saída (speechSynthesis pt-PT)
- [ ] PWA instalável com ícone da mascote e cache offline
- [ ] Sincronização entre telemóveis via exportação automática
- [ ] Calendário semanal de conteúdo a partir das tarefas

### Mais tarde
- [ ] Fine-tuning LoRA de modelo pequeno com dados próprios revistos
- [ ] Geração de imagem no servidor gratuito (fila sequencial)
- [ ] Multi-utilizador com contas separadas

## Servidor gratuito — opções

| Opção | Notas |
|---|---|
| Computador/telemóvel em casa | `python server/app.py`; acede pelo IP local |
| Render / Railway / Fly.io (free tier) | Usa `Dockerfile` ou `render.yaml`; disco pode ser efémero — exporta a memória |
| Hugging Face Spaces (Docker) | Bom para demo pública; define `SPACE_MEMORY_TOKEN` |
| VPS que já tenhas | `PORT=8000 python3 server/app.py` atrás de HTTPS |

Regra de ouro: em qualquer alojamento público, define
`SPACE_MEMORY_TOKEN` e nunca publiques a base de dados nem chaves.
