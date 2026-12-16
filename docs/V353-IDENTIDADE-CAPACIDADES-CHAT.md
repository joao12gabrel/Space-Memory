# v353 — Identidade/capacidades do chat

Capturas do Joao 2026-12-16 (v352): o chat dizia «Não consigo editar a
imagem diretamente aqui» e mandava para GIMP/Photopea/aplicativos
Android; ao «O que é que você é capaz de fazer neste chat» só falava de
jogo 3D/código/pesquisa e esquecia galeria/imagens.

Causa: o prompt de sistema (`buildSystemInstruction`) só descrevia
conversa/pesquisa/memória — o modelo não sabia o que a app faz e
preenchia com o comportamento genérico de assistente de texto.

Correção:

- Novo `appIdentity.ts`: bloco de identidade/capacidades reais que
  entra em todas as respostas do chat — conversa/pesquisa/fontes,
  imagens de referência no chat e na Galeria, editor e desenho manual
  aqui na app, jogo 3D/híbrido, memória/feedback. Proíbe negar edição
  aqui e mandar para ferramentas externas; limite concreto desta vez
  (sem modelo/quota/fontes) diz-se honestamente sem negar a capacidade.
- Geração de imagem: bloco reflete o interruptor real — desligada por
  defeito (v342) dita honestamente com o passo nas Definições; ligada,
  afirma geração real aqui.
- Perguntas de capacidades («quem és», «o que és capaz de fazer»):
  instrução de apresentar todas as áreas sem esquecer nenhuma.
- Guarda `capabilityAnswerIssues` em `finalizeAnswer`: resposta que
  negue edição, desvie para GIMP/Photopea/Canva ou esqueça áreas numa
  pergunta de capacidades é reescrita por modelo real com o bloco de
  identidade antes de chegar ao utilizador (nunca resposta enlatada
  local; sem reescrita válida mantém-se o rascunho).

Testes: validador `validateAppIdentity` (check v353 nas Definições),
tsc/build/tester (ver relatório). Prova pendente: telemóvel
(cabeçalho v353, perguntar capacidades e pedir edição de imagem).
