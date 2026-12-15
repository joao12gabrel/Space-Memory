# v271 — Concorrentes prompt-to-game: estudo e adaptação (sem copiar)

Fontes públicas estudadas (2026-12-15): Astrocade (conceito proposto antes de gerar, agentes especializados, painel de ajustes próprio de cada jogo, preview ao lado do chat, remix, mecânica central primeiro, edições uma de cada vez, playtest), Rosebud (prompt/template/imagem → editor com chat+preview+assets, uma mudança focada de cada vez, checkpoints/histórico, captura de ecrã para mostrar erro), GDevelop AI (lê objetos/comportamentos/variáveis/eventos do projeto, plano em passos com estado, auto-edit com aprovação, componentes reais), Ludo.ai (ficha/GDD estruturada: mecânicas, objetivos, progressão, regras, derrota; escolhas guiadas género/perspetiva/cenário).

## O que faltava no Space Memory (falhas v269/v270)
- Plano sem loop/objetivo/vitória-derrota explícitos; perguntas redundantes já respondidas.
- `game plan`/`/templates` caíam no modelo real e falhavam sem chave.
- "atualiza o jogo para Subway…" gerava cidade aberta em vez de entrar no plano do género.
- Ajustes genéricos do painel em vez de ajustes só deste jogo; edições em bloco.

## Adaptado (ideias, não cópia de texto/assets/código)
- Ficha do jogo antes de gerar: verbo central, loop, objetivo, vitória/derrota, mapa/câmara/controlos, liga/desliga, ajustes só deste jogo, regras, fontes, validação, 3 templates.
- Passos visíveis: pesquisar ✓ · validar ✓ · confirmar ⏳ · gerar ○ · testar ○, checkpoint/backup antes de substituir.
- Perguntas só do que não foi dito; comandos locais `/templates`, `game plan`, `plano do jogo` reabrem a ficha sem chave.
- `atualiza/muda/transforma … Subway/shooter/pesca/…` entra no plano desse género.
- Refinar uma coisa de cada vez; captura de erro corrige só isso.

Prova final no Android do Joao pendente (sem Android/chaves aqui).
