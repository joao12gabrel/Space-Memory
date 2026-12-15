# Editor v137 — zoom, objetos reais e remoção do programado

Pedido do João (2026-12-15 00:35 WET, captura do gato no editor):

- **Zoom/pan para pintar:** botões − / % / + (100–400%), mão para arrastar a imagem ampliada, pinça com dois dedos para zoom+mover, roda do rato e duplo toque/clique para alternar. O zoom é só prévia (transform CSS); o mapeamento do ponteiro usa o retângulo visual, por isso pincel/borracha/limpeza acertam no sítio ampliado e os píxeis guardados não mudam de escala.
- **Sem imagem programada:** removida a opção “Desenho por código” do compositor de Imagens, o fallback por código no erro, a geração programada pedida no chat, templates stickman/código, botão SVG/vetorizar da galeria e do editor. Imagens antigas/importadas continuam a abrir/exportar; só deixam de ser geradas por código.
- **Sem Prompt no editor:** aba Prompt removida (era ela que criava objetos programados). Também saíram “novo objeto” por texto, objetos rápidos e trocar objeto por texto. Foco nas ferramentas reais: Objetos, Limpar, Camadas, Pincel, Texto, Luz, Efeitos, Rodar/Cortar.
- **Objetos/fundo:** “Detetar contornos” separa objetos reais; contorno verde segue a silhueta/máscara do objeto selecionado (prévia, não exporta); “Marcar à volta” (lasso) permite desenhar a volta do gato/objeto e depois **Criar camada** ou **Só isto · apagar resto**; objeto selecionado tem **Só este objeto · apagar fundo/resto**; **Fundo/frente**, **Remover fundo** e **Ocultar/mostrar fundo** tratam a camada de fundo. Honesto: deteção local por cor/flood-fill e caixa da visão são aproximações; máscara exata continua a precisar de SAM/Kaggle.

Verificação: `tsc --noEmit`, build Vite, testador automático e leitura pública da versão após publicar. Toque/pinça reais só se confirmam no Android do João.
