# v467 — Sujeito principal nas imagens (sujeito-primeiro-en-v467)

Testes reais v466: farol apareceu mas tapado por feixe de luz;
cartaz «BOM DIA» amarelo certo mas sem café e com texto extra
«BOM DIA em letras amarelas» por baixo; anime rapariga +
guarda-chuva vermelho virou ave vermelha (sujeito trocado).

## Causa
O prompt usado ia em português misturado («realista de um farol à
noite com ondas, photorealistic, at night»). O FLUX entende mal PT
e perde/troca o sujeito; os atributos sobreviviam, o sujeito não.
A fila Kaggle/SDXL ainda ia com o prompt cru, sem validação.

## Correção
- `buildImagePromptV467`: sujeito primeiro, inglês claro e completo
  (sujeito + objeto/ação + atributos + estilo + ambiente), dicionário
  PT→EN alargado (farol=lighthouse, rapariga=girl,
  guarda-chuva=umbrella, café=cup of coffee/café scene…), cor colada
  ao nome certo («red umbrella», «orange cat»). Nunca prompt só com
  atributos sem sujeito.
- `validateDirectPrompt`: prompt melhorado só fica se for inglês
  limpo E trouxer o sujeito certo; PT misturado, sujeito perdido ou
  trocado reconstrói da cena original.
- FLUX e Kaggle/SDXL usam o mesmo prompt validado.
- Texto na imagem (texto-so-pedido-v467): o texto composto é só o
  pedido («BOM DIA»); «em letras amarelas» é instrução de cor
  (#facc15), nunca texto visível. A cena do cartaz mantém o café.

## Prompts finais dos 4 casos (sem gastar FLUX)
- farol: `a lighthouse on a rocky coast, lighthouse tower clearly visible in the center, crashing ocean waves, at night, photorealistic, sharp focus, highly detailed`
- cartaz: `a cozy coffee poster scene with a steaming cup of coffee on a wooden table, warm morning light, coffee beans beside the cup, highly detailed, clear composition` + texto composto «BOM DIA» amarelo
- anime: `a girl holding a red umbrella, main subject clearly visible in the center, in the rain, wet ground with soft reflections, anime style, cel shading, detailed illustration`
- gato: `an orange cat, main subject clearly visible in the center, on the beach, at sunset, warm golden light, highly detailed, clear composition`

## Botão visível + EN vs PT (pedido Joao 02:43)
Opções do compositor → «✨ Melhorar/traduzir prompt» (imagem PT→EN):
traduz o pedido atual para prompt EN sujeito-primeiro, visível e
editável antes de enviar. Sem clutter novo no compositor.

Comparação nos 4 casos: EN fica melhor nos 4 — sujeito nomeado
primeiro em inglês (lighthouse/girl+red umbrella/orange cat/coffee
cup), atributos colados ao nome certo, zero PT misturado. Em PT o
FLUX perdeu/trocou o sujeito em 3 dos 4 testes reais v466 (farol
tapado, café ausente, ave em vez de rapariga); o gato só acertou
depois da reposição de atributos v465. Evidência: prompts EN acima,
validados por código (validatePromptSubjectV467) sem gastar FLUX;
prova visual final é gerar no telemóvel do Joao.
