# v157 — Ferramentas do trace + feedback bom/mau que vira lição

Pedido do João (02:57): o trace só tinha lápis/caneta/pincel/borracha/
conta-gotas. Faltavam ferramentas top de desenho e dizer se o trace ficou
bom ou mau para a nossa IA aprender e melhorar.

## Ferramentas novas (DrawingStudio + services/traceTools.ts)
- 🪣 **Balde de tinta**: toca dentro de uma forma com contorno fechado e
  enche com a cor atual (flood fill ligado ao ponto, na camada ativa, sem a
  foto a fechar a região). Sem contorno avisa que encheu quase a folha.
  Guardado como máscara na camada: desfazer/export PNG/JPG/SVG incluem.
- ▭ **Forma por arrastar**: linha, retângulo, círculo, triângulo, seta e
  estrela — arrasta do início ao fim, prévia ao vivo, opção Preenchida.
- 🖍️ **Marcador**: traço largo translúcido (destacar por cima do trace).
- 💨 **Spray**: pontinhos determinísticos à volta do dedo (tamanho = raio).
- 🔤 **Texto**: escreve na caixa e toca na folha onde o texto entra.
- Cada ferramenta guarda o seu tamanho; também na tela cheia vertical.
- Reconhecimento do assistente ignora balde/texto/spray (não estraga a
  adivinha da forma); simetria não duplica texto/balde.

## Feedback bom/mau → lição
- Painel **⭐ O trace ficou bom?** com 👍 Ficou bom / 👎 Ficou mau e motivos
  rápidos: linhas fracas, desalinhado, foto fraca, cores más, formas tortas.
- O voto vai logo para as **lições** da app (App: addLessonSilently com
  ferramentas usadas, trace/livre e o que o assistente percebeu): bom =
  repetir fluxo/ajustes; mau = corrigir (nunca treina como positivo) e
  entra nos pacotes de treino/Kaggle como as outras lições de feedback.
- Ajuste imediato ao votar mau: linhas fracas → linhas a 95% visíveis;
  desalinhado → grelha guia ligada; foto fraca → referência a 75%;
  cores/formas → dica de paletas/conta-gotas/formas por arrastar.
- Ao guardar, o voto também fica no cartão da galeria (feedback + nota).

## Testes
- Unitário traceTools: balde dentro do retângulo 34,8% sem vazar, fora
  62,8% sem entrar; retângulo normalizado, círculo 49 pontos, seta,
  spray dentro do raio e determinístico, lições bom/mau e ajustes — OK.
- `tsc --noEmit` limpo; build Vite OK (`index-B1P5lSXz.js`);
  testador automático tudo verde (novo check v157).

Teste no telemóvel: abrir ?v=157 → Trace → desenhar um círculo fechado →
🪣 Balde dentro dele; Forma ▭ arrastar; Spray/Marcador/Texto; votar
👎 linhas fracas e ver as linhas subirem; Guardar e confirmar na galeria.
