# v177 — Chat explica a galeria + trocar fundo/ambiente (-fundo)

Pedido (04:34): explicar dentro da app a nova função chat↔galeria com
exemplos para testar; procurar fundos nas fontes licenciadas pelo chat
(`-fundo`/`-ambiente`), trocar o ambiente da foto (ex.: carro de dia →
noite) com adaptação realista (efeitos/camadas), e o resultado ficar
guardado no chat e na galeria/pasta.

## Explicação na app
- Cartão inicial **Chat ↔ Galeria** (`/myphotos · @foto · -fundo noite`)
  que abre a ajuda; `/ajuda`, `-fundo` sozinho e "como uso o chat com a
  galeria?" mostram a explicação passo a passo com exemplos completos.
- Chips do compositor ganham `-fundo noite`; placeholder menciona-o.

## Trocar ambiente pelo chat
- Comandos: `-fundo noite`, `-ambiente praia`, `/background cidade` e
  linguagem natural ("Troca o fundo de @carro para noite e guarda na
  pasta Editadas", "Mete @gato num ambiente de praia"). Sem `@`, usa a
  foto mais recente/anexada.
- Fluxo: recorta o sujeito com a IA leve U²-Netp (mesma do editor;
  reserva por cor das bordas), procura um fundo real nas bibliotecas
  licenciadas (Openverse/Wikimedia sem chave; Pexels/Pixabay/Unsplash
  com a chave do João, atribuição guardada) e compõe com harmonização:
  brilho/contraste/cor do sujeito adaptados à luminância e ao humor do
  ambiente (noite escurece/arrefece, pôr do sol aquece), sombra de
  contacto, fundo ligeiramente desfocado, banho de cor e vinheta.
- Se as bibliotecas não responderem, usa gradiente próprio do ambiente
  e diz isso honestamente (nunca finge foto real).
- Resultado: cartão no chat + cópia nova na galeria (pasta se pedida),
  original intacto, camadas nomeadas **Fundo ambiente: X** (bloqueada) +
  sujeito (nome da camada se dado no pedido), editáveis no editor.

## Testes
- Parser unitário (tsx): -fundo/-ambiente//background, troca natural com
  @carro+pasta, @gato num ambiente, fundo de pôr do sol, -fundo→ajuda,
  "como uso…"→ajuda, remover fundo continua edição, conversa normal não
  é roubada; preset noite e harmonização noite/bright — ENV CHAT OK.
- `tsc --noEmit` limpo; build Vite OK (`index-DKsL2lXp.js`, v177 no
  bundle); testador automático tudo verde (novo check v177);
  `py_compile` OK.

## Limite honesto / teste no telemóvel
Sem Android nem chaves do João aqui; a composição real (recorte U²-Netp
+ fundo licenciado) prova-se no telemóvel: abrir v177 → cartão
**Chat ↔ Galeria** (lê a explicação) → `/myphotos` → `@carro` →
`-fundo noite` e confirmar o cartão no chat, a cópia na galeria e as
camadas em Editar → Camadas. O recorte é o da IA leve (não é
segmentação pixel-perfect) e a harmonização é por código — melhora
muito a integração, mas não é geração IA da cena inteira.
