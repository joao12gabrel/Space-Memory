# v343 — Lista UX do teste passo a passo (v336 servido)

Correções pedidas a partir do teste passo a passo; apagar no menu ⋯
confirmado sem regressão (v337). Sem retirar funções.

- **Pesquisa na conversa**: anterior/seguinte com contador `n/total`,
  destaque das ocorrências (ativa forte, outras suaves), anel na
  mensagem ativa e scroll até ela; a conversa já não fica escondida
  pelo filtro. Lógica pura em `services/uxStepFixes.ts`
  (`conversationSearchHits`/`stepSearchHit`/`highlightSegments`).
- **Botões do compositor**: feedback visível ao tocar Anexos,
  Raciocínio e Internet (linha de estado); Internet com estado
  evidente (ligada = azul cheia + «Internet», desligada = riscada +
  «Sem internet», `aria-pressed`); Enviar desativado nunca verde
  (cinzento, cursor not-allowed), verde só pronto a enviar.
- **Imagens**: cartões no chat mais baixos (única 34dvh, candidatas
  4/3 até 26dvh, largura máx. 560px) e scroll com folga para o
  composer não sobrepor; miniaturas da galeria sem preto ao trocar
  álbum (fundo gradiente, fade-in, eager, marcas de falha limpas
  ao trocar de álbum para tentar outra vez).
- **Desenho/editor**: barra de ferramentas rápidas sempre visível no
  desenho (Lápis primeiro, no primeiro ecrã), botões sem corte à
  direita (scroll contido, `min-w-0`, grelha 2/3 colunas); barra do
  editor cabe inteira (flex-1, rótulos truncados, sem scroll escondido).
- **Pré-visualização**: botão do estúdio abre a pré-visualização
  (z-80, fica no Jogo 3D, fechar volta ao estúdio — nunca salta para
  Conversa); HUD sem sobreposições (chip topo-centro contido,
  vida/rival/minimapa abaixo do chip, fôlego/mensagem/missão em
  zonas próprias) e sem duplicação do objetivo no menu; câmara sem
  cabeça gigante (`previewCameraZoom`: zoom de 3ª pessoa com teto
  1.45, porque zoom alto aproxima; endless 1.12).
- **Títulos/menu**: títulos de conversas e jogos em 2 linhas
  (`line-clamp-2`, `title` completo) em vez de corte numa linha.
- **Ecrã largo**: coluna do chat e faixa Continuar alinhadas a
  880px (antes chat 768px estreito contra Continuar a toda a largura).

Testes: `validateUxStepFixes` + check v343 nas Definições, tsc,
build, tester. Prova pendente: cabeçalho v343 servido e teste no
telemóvel (pesquisa anterior/seguinte, botões, desenho, pré-visualização).
