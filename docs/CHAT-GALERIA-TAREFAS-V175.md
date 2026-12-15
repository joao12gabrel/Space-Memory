# v175 — Chat ligado à galeria (camada de tarefa)

Pedido (04:29): usar no chat principal as mesmas coisas do editor/galeria,
em linguagem natural — falar com a imagem, gestão de ideias, criar pasta e
meter o projeto lá, importar da internet/fontes gratuitas, atalhos tipo
`-fotos` para ver as fotos da galeria e `@foto` para escolher, `-buscar`
para as outras bibliotecas. Uma camada de tarefa na página principal que
executa tarefas mais complexas ligando chat ↔ galeria.

## O que entrou
- **Camada de tarefa** (`chatGalleryTasks.ts` + executor no App): o pedido
  é dividido em passos executados em sequência com relatório honesto de
  cada passo (ex.: "cria a pasta Editadas, guarda @gato lá e aplica
  Super HD" = pasta + mover + editar).
- **Atalhos**: `-fotos`/`*fotos` lista a galeria no chat com miniaturas
  clicáveis (abrir/editar); `-buscar gato` pesquisa nas bibliotecas
  licenciadas (Openverse/Wikimedia sem chave; Pexels/Pixabay/Unsplash com
  a chave dele), importa até 4 com atribuição e pode ir direto para uma
  pasta; `-ajuda galeria` mostra os comandos.
- **@foto**: escrever `@` no compositor mostra as fotos da galeria com
  miniatura para tocar e escolher (`@"nome"`); a menção resolve por
  nome/título da visão/tags/objetos (fuzzy, diz qual escolheu se houver
  alternativas). "esta foto"/"última foto" também funcionam.
- **Editar pelo chat**: efeitos da galeria (Animé, Flash, Super HD, metade
  P&B, auto-ajuste…), ajustes naturais (mais luz, cores vivas, preto e
  branco, rodar, espelhar…), remover fundo por cor e escrever texto na
  foto. Resultado guardado como **cópia nova** na galeria/pasta, original
  intacto, cartão na conversa com Abrir/Editar. Efeitos IA (Animé IA…)
  aplicam o equivalente por código e dizem honestamente que o SVG IA se
  faz no editor/trace.
- **Organizar pelo chat**: criar pasta, mover @foto para pasta (cria se
  não existir), renomear, fixar/desafixar, marcar boa/má (feedback que
  ensina), aprender @foto (visão), abrir @foto no editor.
- **Anexo + ordem**: anexar foto e dizer "aplica flash" guarda na galeria
  e edita. **Geração + pasta**: "gera imagem de um gato e mete na pasta
  Animais" gera já para essa pasta.
- **Gestão de ideias**: cada tarefa devolve próximos pedidos clicáveis
  (Super HD, Animé, melhorar e guardar em pasta, -fotos) e vira lição.
- Conversa normal não é roubada: só pedidos claros de imagem/galeria
  entram na camada de tarefa (testado: perguntas e geração ficam fora).

## Testes
- Parser unitário (tsx): -fotos, -buscar, web+pasta, @efeito, anexo,
  melhorar, pasta+mover, multi-passo, renomear, fixar, aprender, fundo,
  texto, ajuste natural; conversa normal e geração devolvem null;
  matching @carro/@gato correto.
- `tsc --noEmit` limpo; build Vite; testador automático com novo check v175.

## Limites honestos / teste no telemóvel
Sem Android nem chaves do João aqui. Abrir v175 → no chat: `-fotos`;
escrever `@` e tocar numa foto; "Aplica Animé a @carro"; "-buscar praia
e mete na pasta Viagens"; anexar foto + "aplica flash". Edição de foto
remota sem CORS pode falhar ao obter píxeis — a app diz o erro em vez de
fingir. Apagar fotos continua só na galeria (popup de confirmação).
