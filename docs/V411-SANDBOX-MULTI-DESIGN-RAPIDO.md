# v411 — sandbox multi-linguagem, design anti-IA, Snake rápido

Pedido do Joao (2026-12-17, captura v406): a sandbox parecia só HTML/CSS,
Python ficava em «estrutura verificada», pedidos simples (Snake) demoravam
com Dual/reparações e erravam coisas simples. Faltava skill de design para
acertar à primeira.

## Sandbox por linguagem (honesto)
- **HTML/CSS/JS**: executam isolados (iframe `allow-scripts` / Worker
  terminável), com simulação de setas, botões e toque; timeouts mais curtos
  (3s/2s) e blocos verificados em paralelo.
- **Python**: executa de verdade via **Pyodide** preguiçoso em Worker isolado
  (CDN jsDelivr, já permitido pela CSP), sem input/rede/ficheiros/sistema;
  1ª carga pode demorar — se exceder 9s, diz «estrutura OK, não confirmado
  por execução» em vez de fingir. Erros reais do Python voltam para reparação.
- **TypeScript simples**: tipos removidos e executado em Worker; TSX/JSX fica
  análise estrutural honesta (sem bundler).
- **JSON**: parse real. **Java/C/C++/C#/Go/Rust/PHP/Ruby/SQL/Bash/Kotlin/
  Swift/Dart**: análise específica (entrypoint, package, comandos, destrutivos)
  sem fingir compilação — não há compiladores destas linguagens no browser.
- Scan anti-malicioso continua antes de qualquer execução; nada corre no
  contexto da app nem no servidor.

## Design anti-IA + CSS completo
Regras injetadas no pedido de código/página/jogo e auditoria local rápida:
identidade própria (nada de gradiente roxo + Inter + cartões centrados
genéricos), CSS completo num bloco (variáveis, box-sizing, responsivo
mobile-first, estados hover/focus-visible/active/disabled, ≥48px,
prefers-reduced-motion, contraste, sem transbordo), conteúdo específico sem
lorem ipsum. A auditoria assinala viewport/título/botões pequenos/largura
fixa/canvas sem toque/CSS sem variáveis/estados/responsivo.

## Rápido para simples
Snake/joguinho/script simples (curto, sem complexidade): **um modelo +
sandbox**, sem Dual nem segunda reparação; se a sandbox passar, entrega já.
Super, correção de erro, anexos e código complexo mantêm Dual/verificação.
Controlos táteis passam a ser exigidos também no primeiro pedido de Snake,
não só em correções.

## Limites
Pyodide no Android do Joao ainda precisa do teste dele (1ª carga/rede).
Páginas servidas podem atrasar (Pages/cache): confirmar cabeçalho v411.
