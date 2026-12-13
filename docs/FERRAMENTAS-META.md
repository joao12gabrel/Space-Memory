# Ferramentas Meta na Space Memory

Uso pessoal do Joao. Chaves só no aparelho, nunca no chat.

| Ferramenta | Para quê | Custo | Estado |
|---|---|---|---|
| **Muse Ember 1.1 free** (`meta/muse-ember-1.1:free`, OpenRouter) | Cérebro texto/visão/código: chat, desenhar SVG a partir da frase, ver imagens | Grátis até 15 dez 23:59 PT; depois rota `:free` pode acabar. Limite OpenRouter: 50 pedidos/dia | ✅ Ligado (v57): seletor de modelos, botão "Desenhar com Ember", "Ember vê o desenho". Sem chave/erro/limite cai para Groq/Nemotron e parser local |
| **SAM 2** | Segmentar objetos para camadas do editor | Grátis, Apache-2.0 | Kaggle/PC (GPU); no telemóvel fica a aproximação local |
| **DINOv2** | Visão aberta: perceber imagens, ensinar a nossa IA | Grátis, Apache-2.0 | Kaggle/treino |
| **Llama** | Cérebro de texto aberto | Grátis via Groq/OpenRouter | ✅ Ligado (principal/reserva) |
| **Muse Image** (Meta Model API) | Gerar/editar imagens por API | ~1 cêntimo/imagem, pede cartão | ⏸ Opcional e desligado: cartão MB Net falhou a verificação; teto duro 2€ na app se um dia for ligado (v54) |

## Testador automático

- **Na app:** Definições → 🧪 Testador automático → "Testar tudo agora".
  Testa escrever no chat (sem enviar/gastar), desenho gato + cão, galeria,
  editor, definições, projetos e Ember. Relatório JSON + captura PNG.
- **Headless (cron diário):** `node tests/tester.mjs --out <pasta>`
  Sintaxe de todos os scripts, parser de desenho, SVG, sanitização Ember,
  index/versão e estas docs. Escreve `relatorio.json`, `relatorio.md` e
  `captura-gato-cao.svg`. Sem browser neste ambiente: o teste visual real
  é o botão na app, no telemóvel do Joao.
