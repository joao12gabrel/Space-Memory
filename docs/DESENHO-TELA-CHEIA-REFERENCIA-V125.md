# Desenho v125 — tela cheia, formatos, tamanhos, referência

- **Tela cheia / horizontal**: botão no topo e na secção Formato. Pede fullscreen e
  tenta bloquear a orientação em paisagem (`screen.orientation.lock`, só onde o
  navegador permite); sem fullscreen fica o modo largo na página: painéis escondidos,
  folha o maior possível e barra essencial (ferramentas, tamanho, foto %, desfazer).
- **Formatos da folha**: Quadrado 1024², Paisagem 16:9 (1280×720), Vertical 9:16
  (720×1280). Mudar de formato escala os traços proporcionalmente, não apaga.
  Export PNG/SVG usa o formato escolhido.
- **Tamanho por ferramenta**: lápis/caneta/pincel/borracha guardam tamanhos próprios
  (1–60px), slider com prévia do ponto e presets Fino/Médio/Grosso/Muito grosso.
- **Imagem de referência (trace)**: opacidade **0–100%** com presets 0/25/50/75/100
  (0% = invisível, desenhar de memória), remover referência, opacidade das linhas
  extraídas 0–100%. Ao guardar/exportar, por defeito sai **só o desenho** (a foto e
  as linhas não entram); toggle "Foto incluída ao guardar" para o contrário.
- **Assistente IA (local, sem quota)**: reconhece composições — rosto (forma redonda
  com detalhes dentro), casa (base + telhado), cena em construção — além das formas
  isoladas; botão **✨ Aperfeiçoar forma** troca o último traço pela forma perfeita
  reconhecida (círculo/quadrado/triângulo/estrela), desfazer volta atrás.
  Continua honesto: heurística geométrica local, sugere e o utilizador decide.

## v126 — assistente mais capaz, sem sobreposições
- 🎨 **Pintar forma** (preenche a última forma com a cor atual, alternável),
  ⊙ **Centrar e ajustar** à folha, 🧹 **Limpar pontinhos** acidentais,
  🌅 **Completar cena** (chão+sol+brilhos) e **paletas por tema**
  (sol/céu, casa, rosto, mar, flor) com um toque na cor.
- Cabeçalho do estúdio com scroll horizontal e botões sem encolher: sem
  sobreposição no telemóvel; texto do assistente encurtado.
