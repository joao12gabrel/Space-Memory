# Editor sem programados + ajuste natural v139

- Removida geração de stickers/objetos SVG por código (`svgStudio` só decompõe/deteta imagens reais e importa SVG do utilizador).
- Camadas antigas programadas guardadas (objeto SVG/fundo cenário) são filtradas ao abrir o editor.
- Luz: linguagem natural só para luz/contraste/cor/efeitos, com sugestões; adicionar/remover objetos aponta para Objetos/Marcar à volta/RMBG.
- Proporção: canvas com largura calculada pela proporção real, camada full-bleed normalizada, imagem sem tamanho desenhada contain.
- RMBG: máscara validada por cobertura e percentagem do sujeito; caixa de objeto recorta píxeis reais sem elipse/sticker.
