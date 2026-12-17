# v412 — Preferências de prompt/design por tipo de projeto

Pedido do Joao (2026-12-17): a IA adaptar-se a cada situação de prompt
engineering — aplicação, jogo, site ou app web avançada — perceber as
regrinhas de cada tipo e aprender as preferências/referências de como a
pessoa trabalha, para da próxima vez, no mesmo tipo de coisa, já saber.

## Como ficou

- **Tipos reconhecidos** (`app/src/services/projectPrefs.ts`):
  site, landing page, loja, dashboard, portfólio, jogo, aplicação web,
  script/código — cada um com regrinhas próprias que entram no prompt
  (ex.: jogo = jogável ao toque primeiro; dashboard = KPIs/filtros/
  estados; loja = preço/carrinho/CTA).
- **Aprende das escolhas reais**, três sinais:
  1. o estilo dito no próprio pedido («site escuro minimalista verde»);
  2. **Fixe/Não fixe** na resposta (traços da resposta aprovada sobem,
     rejeitada descem);
  3. **escolha A/B** (traços da escolhida sobem; os só-da-rejeitada descem).
- **Traços aprendidos por tipo** (sem misturar tipos): tema escuro/claro,
  cores, minimalista/colorido, animações ou sem, cartões/grelha/sidebar/
  hero, cantos arredondados, mobile primeiro, botões/texto grandes,
  profissional/divertido, neon, gradientes ou sem.
- **Adaptação automática**: no próximo pedido do mesmo tipo, o bloco
  `[PREFERÊNCIAS POR TIPO DE PROJETO v412]` entra no prompt com as
  regrinhas do tipo + preferências aprendidas (saldo ≥2) + o que evitar
  (saldo ≤−2). O pedido atual manda sempre por cima da preferência antiga.
- **Visível**: Definições → verificação v412 mostra o resumo aprendido
  por tipo; dataset JSONL exportável no serviço
  (`projectPrefsDatasetJsonl`) para destilação futura.

## Honesto

Memória de preferência no telemóvel (localStorage, máx. 400 sinais) +
dataset — **não é treino de pesos** de modelo nenhum. Sem tipo
reconhecido ou sem traços, nada é registado (sem ruído). Perguntas
normais («o que é a fotossíntese?») não recebem bloco nenhum.

## Testes

- `validateProjectPrefsV412()` (tsx): classificação, aprendizagem por
  pedido/Fixe/A/B, tipos não se misturam, bloco só em pedidos de projeto.
- Build Vite + `tests/tester.mjs` (novo check v412).
- Falta: Pages propagar e teste Android do Joao — pedir «cria um site
  escuro verde minimalista», validar Fixe, depois «cria outro site» e
  confirmar que já vem escuro/verde/minimalista sem repetir.
