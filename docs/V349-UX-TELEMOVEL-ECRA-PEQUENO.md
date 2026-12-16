# v349 — UX telemóvel ecrã pequeno (teste v336/v341)

Por cima da v343/v345/v348 paralelas, sem retirar funções.
Lógica pura em `services/mobileUx.ts` (`validateMobileUx`).

- Menu lateral: zona de perigo fixa sem tapar itens (nav com folga);
  fixar/renomear/apagar com ícones maiores, fundo e separação;
  pesquisa explica/destaca resultados com um só «Limpar» claro.
- Chat: chips de ideias dobram sem tapar mensagem nem cortar;
  raciocínio maior e afastado do microfone; título da conversa
  nunca «Nova conversa» numa antiga (topo, renomear, confirmação
  de apagar e menu lateral).
- Imagens: menos botões antes da galeria (GLB/Rever no ···),
  pastas mais largas sem corte, apagar pasta fora da miniatura,
  álbum vazio explicado como filtro.
- Desenho: abre com lápis ativo, «Repor vista» volta à folha,
  barra superior sem corte.
- Jogo 3D: pré-visualização sem preto ao primeiro toque (fundo céu),
  câmara inicial afastada (`initialPreviewZoom` teto 1.2), sem
  navegação inferior a tapar, chips HUD sem corte, Pausa com rótulo.

Testes: `validateMobileUx` + check v349 nas Definições, tsc, build,
tester. Prova pendente: cabeçalho v349 servido e teste no telemóvel.
