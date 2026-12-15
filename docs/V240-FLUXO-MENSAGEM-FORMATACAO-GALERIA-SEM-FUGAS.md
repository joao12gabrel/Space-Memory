# v240 — Fluxo da mensagem, formatação e galeria sem fugas

Marcador: `fluxo-mensagem-formatacao-sem-fugas-v240`

- Ecrã inicial explica: escreves → vês cada passo → recebes e fica guardado;
  chaves só neste aparelho e nunca nas mensagens.
- Ao enviar: fases Recebido → Contexto → IA/ferramenta → Verificação →
  Resposta, passos reais ao vivo com IA/ferramenta, tempo decorrido e Parar.
  Sem percentagem inventada.
- Formatação profissional: títulos 1–6, listas com marcador/check (não
  numeradas por engano), links Markdown seguros, riscado, tabelas, código em
  cartão; HTML/script nunca é executado a partir do texto da mensagem.
- Sem fugas: chaves/tokens/Bearer/api_key em URL ou atribuição e chaves
  privadas são removidos da apresentação, streaming e histórico antes de
  voltar a qualquer modelo.
- Testador nas Definições verifica fluxo/formatação e integridade da galeria
  (incompletas/duplicadas/textos com segredo) sem mostrar segredos.
- APIs: chaves continuam só nas Definições do aparelho; frontend/GitHub sem
  chaves. Prova final no Android: cabeçalho v240, enviar mensagem e ver
  fases/tempo, abrir galeria e correr o testador.
