# v414 — RENDER_TOKEN igual em todo o lado

A API (`api/app.py`) e o servidor (`server/app.py`) aceitam a variável de ambiente **RENDER_TOKEN** — o mesmo nome na app, Kaggle, Colab e Render, com o mesmo valor. O nome antigo SPACE_MEMORY_TOKEN continua aceite como reserva. Headers aceites: `X-Render-Token`, `X-Space-Token` (reserva) e `Authorization: Bearer`. Corrige o 503 quando o Render só tem RENDER_TOKEN definido. `render.yaml` declara RENDER_TOKEN nos dois serviços. Textos da app atualizados: já não dizem para manter o nome antigo no Render.
