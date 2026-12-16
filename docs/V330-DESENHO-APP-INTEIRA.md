# v330 — Desenho e funções da app inteira

Segunda opinião Claude (2026-12-16); AI Studio bloqueou por permissão
sem chave. Implementado o melhor adaptado, sem partir o que funciona:

1. **Uma fonte de verdade por resultado** — imagens vivem na Galeria,
   jogos no Estúdio; o chat já mostrava cartão com miniatura e passa a
   dizer «Abrir no editor» / «Abrir na Galeria» com alvos de 48dp.
   Sem navegação tripla nova: as três áreas mantêm-se.
2. **Continuar** — faixa sob o cabeçalho com último chat, última
   imagem e jogo atual; tocar abre a área certa. Uma linha, sem
   esconder o conteúdo.
3. **Chat** — mantidos passos recolhíveis, fontes numeradas tocáveis,
   feedback Fixe/Mais ou menos/Não fixe com motivo e erro honesto;
   alvos de feedback sobem para 48dp.
4. **Imagens** — álbuns automáticos Favoritos (fixadas/aprovadas),
   Recentes (7 dias) e Editadas (com original guardado, antes/depois
   para voltar à original), além da pesquisa e pastas existentes;
   editor essencial à vista, resto em «···»/Mais.
5. **Jogo 3D** — fluxo Ideia→Plano→Gerar→Ajustar visível no cabeçalho
   do Estúdio sem tapar o canvas; snapshot/voltar atrás já visível no
   painel Jogo jogável; ações principais a 48dp.
6. **Hierarquia** — `designSystem.ts` fixa alvo ≥48dp, casa de cada
   resultado, passos do fluxo e álbuns, com validador próprio;
   Definições agrupadas mantidas.

Testes: tsc limpo, build Vite OK, tester completo verde com check
nova v330 nas Definições e no tester.

Falta provar no telemóvel: cabeçalho v330, faixa Continuar sem
apertar o ecrã, álbuns a filtrar, fluxo do Estúdio legível e
feedback dentro da app.
