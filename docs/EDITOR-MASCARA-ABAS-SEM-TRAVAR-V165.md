# Editor: máscara e abas sem travar v165

Queixa (03:43): sistema da máscara não funcionava para selecionar objeto
(manual incluído); em certos pontos das abas do editor dava erro ou
travava a aplicação toda.

## Causas encontradas na auditoria

1. **Erros silenciosos**: máscara/pintar/criar camada/remover fundo/detetar/
   separar/lasso só tinham `try/finally`, sem `catch`. Um `getImageData`
   em canvas "tainted" (imagem remota sem CORS) rebentava a promessa sem
   qualquer mensagem — a máscara parecia morta.
2. **Máscara lia a camada errada**: a seleção era feita só sobre a camada
   fundo/base. Depois de separar objetos ou ocultar o fundo, tocar no
   sujeito selecionava a partir da camada onde ele já não estava
   (transparente) e nada acontecia.
3. **Render paralelo**: a coalescência da v164 gerava timers e renders em
   paralelo (recolorir + PNG ao mesmo tempo), saturando a thread ao mexer
   em sliders/abas.
4. **Pincel**: `toDataURL` de até 1536px + render a cada `pointermove`.
5. **Lasso manual**: `setState` + render completo a cada ponto.
6. **Limpar (inpainting)**: 30 passagens sobre a imagem inteira à
   resolução total, síncrono.
7. **Modos presos entre abas**: máscara/lasso/pan continuavam ativos ao
   trocar de aba, fazendo as outras abas parecerem mortas. O estado
   (`objectStatus`) só era visível na aba Objetos com a folha expandida —
   com a folha recolhida (máscara ativa) as mensagens ficavam escondidas.
8. **Flood da máscara**: `sqrt` + array de vizinhos por píxel até 1024px.
9. **Testador**: `pass/fail` era calculado antes dos checks v153+, por
   isso falhas recentes não contavam para o resultado.

## Correções

- `failStatus`: todo o erro do editor aparece em português (com explicação
  CORS quando é o caso) e garante "nada foi apagado".
- Máscara/objeto auto trabalham sobre a **composição visível**
  (imagem + objetos) a ≤1024px — o que o João vê é o que seleciona.
  Pintar/separar/apagar substitui imagem+objetos compostos por uma base
  nova, mantém pincel/texto, desfazer volta atrás.
- Render **single-flight** com dirty flag: um de cada vez, repete uma vez
  com o estado mais recente; falha de prévia mantém a última imagem boa.
- Pincel sincroniza 1×/frame e faz flush no fim do traço; lasso guarda
  pontos em ref e atualiza 1×/frame.
- Inpainting por **BFS** a ≤1024px.
- Trocar de aba limpa máscara/lasso/pick/pan e estado de ponteiros;
  faixa de estado visível com folha recolhida e nas outras abas.
- Flood com distâncias ao quadrado, pilha tipada e vizinhos inline
  (~2× mais rápido no benchmark 1024×768).
- Testador conta pass/fail só no fim.

## Testes

- Unitário máscara (gato branco/preto sobre verde): seleção exata sem
  vazar, soma de toques, bounds, recorte/resto, pintar só seleção,
  transparente=0, benchmark flood — OK.
- `tsc --noEmit` limpo; build Vite OK; testador automático tudo verde
  (novo check v165); `py_compile` OK.

## Teste no telemóvel do João

Abrir v165 → Editar o gato → Objetos → 🎭 Ativar máscara → tocar no gato
(seleção rosa + estado visível) → tocar na mancha preta para somar →
nome → Criar camada nomeada. Depois percorrer as abas
(Limpar/Camadas/Pincel/Luz/Efeitos) a mexer em sliders e desenhar:
nada deve travar nem ficar transparente.
