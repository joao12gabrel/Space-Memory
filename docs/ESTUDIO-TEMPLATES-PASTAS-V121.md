# Estúdio v121 — templates, pastas, antes/depois e edição por prompt

Pedido do João (2026-12-14 23:04): templates de canvas tipo Canva, templates
de prompt melhores, projetos/pastas guardados com arrastar imagem para dentro,
apagar pasta e melhor visibilidade, ferramentas de edição melhores,
antes/depois com comparação e feedback ("gostei / não gostei, porquê"),
prompt em linguagem natural que edita a imagem com as ferramentas da app sem
a pessoa fazer nada, e sugestões de desenho contextuais sem chatear.
Revisão com pontos positivos e negativos, em detalhe.

## O que foi implementado

1. **Templates de canvas** (`studioTemplates.ts` + DrawingStudio): retrato,
   story/cartaz vertical, banda desenhada 4 painéis, paisagem (terços),
   logótipo, personagem 3 vistas, capa/thumbnail, objeto/produto. Linhas-guia
   azuis tracejadas sobre a folha, mostrar/esconder, prompt sugerido copiável.
   A guia **não exporta** (PNG/SVG saem limpos).
2. **Templates de prompt**: 8 curados com variáveis `{assim}` preenchíveis
   (retrato, personagem consistente, cenário, cartaz, produto, stickman,
   desenho por código, editar mantendo o resto) + guardar/apagar templates
   próprios no telemóvel (`sm_prompt_templates_custom_v121`).
3. **Pastas de projeto visíveis**: cartões com capa (1ª imagem), nome e
   contagem; pasta aberta destacada; **arrastar imagem para a pasta**
   (computador, HTML5 drag) e **"Mover"** em cada cartão (telemóvel);
   **apagar pasta** com confirmação — as imagens passam para outra pasta,
   nunca são apagadas; só a conversa do projeto é apagada (dito na confirmação).
4. **Antes/depois por imagem** (antes o cursor era partilhado por todos os
   cartões — bug corrigido): slider próprio, "Gostaste desta edição?" com
   campo "o que devia ser melhor" → feedback + lição para a IA aprender.
5. **✨ Ajustar com prompt** (`naturalEdit.ts`): linguagem natural pt-PT →
   ajustes reais no canvas (luz, escuro, contraste/nitidez aparente, cores
   vivas/menos cor, preto e branco, sépia/vintage, quente/frio, desfoque,
   vinheta, rodar, espelhar, ajuste automático). Guarda antes/depois e lição
   com o pedido. Pedidos impossíveis localmente (remover objeto, trocar
   fundo, mudar cara/roupa, texto) são ditos honestamente, sem fingir.
6. **Sugestões de desenho suaves**: só aparecem depois de ~1,4 s de pausa,
   nunca enquanto desenha; máximo 3; botão "Agora não (1 min)"; interruptor
   ON/OFF guardado no telemóvel.

## Pontos positivos

- Organização real: pastas com capa/contagem e mover por arrastar ou toque
  acabam com a galeria misturada; apagar pasta é seguro para as imagens.
- Templates reduzem a folha em branco e ensinam composição (terços, margens
  seguras, folha de modelo) sem prender o desenho — guia opcional e removível.
- Edição por prompt é instantânea, grátis e offline (canvas local), e o
  antes/depois + porquê transforma cada edição em dado de aprendizagem/Kaggle.
- Sugestões contextuais sem interrupção respeitam quem está a desenhar.

## Pontos negativos / limites honestos

- Ajuste por prompt é fotografia global (luz/cor/contraste), **não** é IA
  generativa: não remove objetos, não troca fundos, não muda cara/roupa.
  Isso continua a precisar de geração real (OVH/Kavel) ou editor por camadas.
- Arrastar no telemóvel é fraco (HTML5 drag é de rato); por isso existe o
  "Mover" em cada cartão como caminho principal no Android.
- Templates de canvas são guias quadradas 1:1; story/thumbnail desenham a
  proporção dentro do quadrado — exportação continua quadrada.
- Reconhecimento de esboço continua heurística local por geometria, não
  visão de modelo grande; pode enganar-se e o utilizador confirma.
- Apagar pasta apaga a conversa desse projeto (confirmado no diálogo);
  imagens e lições ficam.

## Testes

- Unitário: parse de prompts pt-PT (luz+cor, P&B, rodar/espelhar, auto,
  pedido impossível sinalizado) e templates (variáveis/preenchimento).
- `tsc --noEmit` limpo, build Vite OK, testador com checks v121.
- Prova final de toque/arrastar/teclado continua no telemóvel do João.
