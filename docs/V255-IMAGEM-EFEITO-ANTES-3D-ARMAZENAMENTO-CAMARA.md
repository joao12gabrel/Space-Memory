# v255 — imagem/efeito antes 3D, armazenamento, câmara, cancelar

- Foto/imagem/@foto/efeito novo/Help executam na galeria/editor antes das rotas 3D; pedido claro de jogo continua no Estúdio.
- Galeria completa em IndexedDB; cópia localStorage compacta e sem aviso falso de armazenamento cheio quando IndexedDB guardou.
- Botão Câmara no preview com etiqueta visível.
- Editor sem Cancelar duplicado na seleção manual.

Testes: validateImageRoutePrecedence, validateGalleryStorageCompaction, tsc, build Vite. Prova Android/toque: telemóvel do Joao.
