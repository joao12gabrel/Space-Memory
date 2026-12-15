# v235 — Imagem→personagem, nome+vida, 1ª/3ª pessoa, cover, preview/feedback, repos

Marcador: `imagem-personagem-nome-vida-primeira-terceira-cover-preview-feedback-v235`

## Feito
- **Imagem → personagem**: anexar imagem no chat + “cria personagem desta imagem chamado X” lê cores (topo/meio/baixo) e nome, redesenha no herói articulado que anda, editável no chat/Skins. Honesto: não é reconstrução fotorealista; malha real = TripoSR/InstantMesh/TRELLIS em GPU/Kaggle + importar GLB.
- **Nome+vida por cima** de jogador/NPC/inimigos (online/offline), projetado na câmara; chat/estúdio liga/desliga.
- **1ª/3ª pessoa por jogo**: botão no preview, toggles no Estúdio, chat “mete primeira pessoa”. Tiro/furtivo/sobrevivência nascem em 1ª se nada foi escolhido. Corpo escondido em 1ª para não tapar.
- **Encostar à parede (cover)**: botão 🧱 procura parede/objeto mais perto, encosta de costas agachado, câmara acompanha sem atravessar; tocar outra vez sai. Opcional por jogo.
- **Preview/feedback**: Jogar em ecrã inteiro/nova aba (existente) + “feedback: mapa pequeno, inimigos demais” guarda lição/dataset e aplica ajustes (mapa/inimigos/dificuldade/velocidade/luz/áudio).
- **Pesquisa de repositórios integrada** (`REPO_RESEARCH` + skill/chat): TripoSR (MIT, GPU ~6GB), InstantMesh (Apache-2.0), TRELLIS (MIT), recast-navigation-js (MIT/zlib, navmesh — próximo passo), Yuka (MIT, IA JS), three-mesh-bvh (MIT), KayKit/Kenney/Quaternius CC0 e Rapier já integrados.

## Testes
Unitário parser/cover/imagem/nameplate/feedback/apply — `IMAGEM PERSONAGEM NOME VIDA VISTA COVER FEEDBACK V235 OK`; `tsc` limpo; build Vite OK; tester automático 🎉 tudo verde com check v235.
