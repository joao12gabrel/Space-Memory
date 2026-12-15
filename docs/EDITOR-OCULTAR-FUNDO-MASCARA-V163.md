# Editor: Ocultar fundo seguro + Máscara de objeto nomeado (v163)

Pedido (03:36, gato): "Ocultar fundo" deixou o ecrã todo transparente e a
app sem responder; o João perguntou pelo Contorno e propôs uma ferramenta de
máscara para selecionar um objeto (ex.: um copo), apagá-lo/dividi-lo e dar-lhe
nome nas camadas.

## Causa do bug
A separação fundo/frente comparava cada píxel com TODAS as cores das bordas
(verde, branco, bambu…) com tolerância larga e gradiente local frouxo: o
flood vazava pelo gato inteiro, o "sujeito" ficava vazio e esconder o fundo
deixava só o xadrez de transparência. Ainda corria à resolução total
(1536px) na thread principal — daí parecer encravado.

## Correções
- Separação a ≤1024px, só clusters dominantes das bordas (≥4%), distância
  ponderada e gradiente local apertado (26).
- Guarda de cobertura (`isSafeSubjectCoverage` 3–97%): sem sujeito claro,
  devolve [] e o editor mantém o original intacto, sugerindo IA leve/Máscara.
- "Ocultar fundo" com estado ocupado, yield, botão dinâmico
  Ocultar/Mostrar fundo, e recusa esconder se não houver sujeito visível.
- Recuperação ao abrir: edição guardada sem nenhuma camada raster visível
  volta a mostrar a primeira imagem.

## 🎭 Máscara de objeto (Objetos)
- Ativar máscara → tocar no objeto: seleção rosa por cor ligada + caixa da
  visão, soma a cada toque (partes de outra cor), tolerância ajustável.
- Nome da camada dado pelo João (pré-preenchido com o rótulo da visão).
- Ações: Criar camada nomeada · Separar da imagem · Apagar objeto (fica
  camada oculta recuperável) · Só este objeto · Limpar seleção.
- Contorno explicado na UI: é só prévia visual, não apaga nada.

## Testes
- Unitário: copo azul sobre verde selecionado exato (48/48), bounds certos,
  recorte/base sem objeto exatos, guarda de cobertura e nome — MASK OBJECT OK.
- tsc limpo, build Vite, testador automático com check v163, py_compile.

## Limite honesto
Máscara por cor ligada + caixa da visão, não segmentação IA pixel-perfect:
objeto da mesma cor do fundo ligado a ele pode vazar (baixar tolerância) e
partes de outra cor pedem toque extra. Apagar deixa buraco transparente na
base (não inventa fundo); a camada oculta permite voltar atrás.
