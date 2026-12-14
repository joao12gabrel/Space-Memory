# Estúdio v122 — scroll dos painéis, galeria viva, ideias dos projetos

- **Scroll preso corrigido**: Datasets/Ideias 200/Templates/Ideias dos projetos
  estavam fora da zona de scroll e o painel de ideias tinha scroll dentro de
  scroll. Agora cada painel tem uma só zona `max-h-[58dvh] overflow-y-auto
  overscroll-contain`; a galeria e o compositor ficam sempre alcançáveis.
- **Galeria mais viva/profissional**: título em gradiente, chips de estado
  (aprovadas/pastas/aprendidas/fixadas), cartões com gradiente, sombra e
  elevação ao passar, badges ✓BOM/✗MAU/📚aprendida/◐antes-depois na imagem,
  estado vazio com ícone.
- **Ideias dos teus projetos** (`projectIdeas.ts`): continuar aprovadas/fixadas,
  próxima imagem da pasta com mais trabalho, variação de estilo aprendido,
  refazer sem o erro rejeitado, transformar desenho manual em imagem real.
  Local, derivado do histórico real — sem inventar gostos.
- **Sugestões de edição** por imagem (chips no "Ajustar com prompt"), a partir
  do feedback/notas e do tipo de imagem.
- **IA aprende com o editor**: guardar no editor regista lição com o que o
  João ajustou (brilho/contraste/saturação/efeito/rotação/camadas/texto) e
  guarda antes/depois para validação.
