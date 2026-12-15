# v154 — Múltiplas camadas de imagem (editor + trace) e ferramentas avançadas

Editor de imagem:
- **+Imagens**: adicionar várias imagens de uma vez como camadas
  (reduzidas a 1024px, WebP com alfa, para não rebentar o telemóvel).
- Lista com miniaturas, ↑/↓ reordenar, mostrar/esconder, apagar.
- Camada selecionada: renomear, duplicar, frente/trás, bloquear
  (não arrasta), espelhar, centrar, tela inteira, rodar, opacidade,
  mistura, matiz/luz/desfoque/tamanho/mover (já existiam).
- **🧩 Juntar visíveis**: funde as camadas visíveis numa só (desfazível).

Trace/desenho:
- **Camadas de imagem**: várias imagens por cima da foto base e por
  baixo dos traços, com miniaturas, reordenar, duplicar, bloquear,
  espelhar, centrar, tela inteira, mistura, opacidade, tamanho,
  rotação e mover X/Y. Guardar/PNG/JPG/SVG inclui as visíveis
  exatamente como se vê (exportação verificada da v153).
- Camadas de traço: duplicar e reordenar ↑/↓ (opacidade já existia).

Teste com imagens reais (gato + carro das capturas): composição
1024×1024 base → +camada rodada/espelhada/opacidade → +camada
multiplicar; diferenças médias de píxel 42,6 e 12,8 confirmam ordem
e efeito. tsc limpo, build Vite OK, testador automático verde.
Prova de toque no telemóvel: editor → Camadas → +Imagens (2 fotos),
reordenar/bloquear/rodar, Guardar; trace → Camadas de imagem →
+Imagens, ajustar e Guardar/PNG.
