# v417 — Três modos de imagem, fila Kaggle a sério, ecrãs limpos

Pedido do Joao (2026-12-17 18:14–18:21, screenshots v415/v416): layout
péssimo/sobreposto, coisas a mais (A/B, PDF, botões), o aluno Kaggle
não gerava (só o FLUX), e daqui para a frente testar tudo antes de
entregar — chat, galeria, telemóvel e computador.

## Três modos (chat e Imagens, mesmo seletor guardado)
- **🎨 FLUX** — só professor (Cloudflare, rápido, ~57/dia).
- **🎨 A nossa** — só aluno Kaggle, sem gastar quota FLUX, para ver
  como a nossa ferramenta está.
- **🎨 Ambas** — mesmo prompt dos dois lados, lado a lado, julgamento
  Fixe/Não fixe vira dataset de comparação.
- No prompt manda mais: «só com a nossa», «só com o FLUX», «com as duas».

## Fila Kaggle (a causa de «a outra não gera»)
Antes o pedido do aluno ficava só no telemóvel e esperava notebook
manual. Agora a app enfileira no Render `POST /image/requests` (mesmo
RENDER_TOKEN, sem duplicados); o notebook do aluno
(`training/fila-kaggle/aluno-fila.ipynb`), uma vez ligado no Kaggle,
ouve `GET /image/requests`, gera cada pedido (SD1.5) e envia PNG raw
para `/image/inbox?requestId=…`, o que fecha o pedido; a Galeria
importa sozinha (v415). Honesto: a app não arranca o Kaggle sozinha —
a sessão tem de estar ligada uma vez; com ela ligada é automático.
Sem URL/token, a app diz que não foi para o Kaggle (nunca finge).

## Limpeza
- Sem botão A/B nem PDF no chat: PDF e A/B só quando pedidos no chat
  («cria um PDF para a escola sobre…», «compara duas respostas»).
- Galeria: cabeçalho em duas linhas (título largura total, ações em
  grelha que quebra), sem botão Kaggle manual, sem «··· Mais»/GLB→Jogo,
  pastas compactas, Importar curto. Nada sobreposto a 360px nem desktop.
- Imagens: fora Rápido/Qualidade, rota Cloudflare redundante, toggle
  roxo de comparação, Notebook/Procurar manuais; negativo/formato/
  CFG/seed/melhorar recolhidos em «⚙️ Avançado».

## Prova (antes de entregar)
- API local com token de teste: enqueue 201, duplicado não duplica,
  lista pendentes, imagem no inbox fecha o pedido, sem token 401.
- `tsc --noEmit`, build Vite, `tests/tester.mjs`, testes Python.
- Prova final no Android do Joao: três modos, galeria sem sobreposição,
  e com a sessão Kaggle ligada a imagem do aluno a entrar na Galeria.
