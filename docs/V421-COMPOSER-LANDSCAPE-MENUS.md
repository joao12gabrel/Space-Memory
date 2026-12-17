# v421 — Composer, landscape e menus na rotação

Capturas v420 do Joao (2026-12-17 18:56–18:58):

1. **Composer estendido**: a barra de botões quebrava e o Enviar ficava
   sozinho na segunda linha, caixa alta demais. Agora `sm-composer-bar`
   numa só linha: ícones 44px (40px <400px), pílulas Médio/FLUX encolhem
   com reticências, microfone + Enviar sempre à direita, textarea 44px.
2. **Landscape imagens grandes**: grelha da Galeria passa a 4 colunas
   (5 a partir de 900px), imagem 4/3 com altura máxima 34dvh, cartões
   compactos, faixa Continuar escondida para a página caber.
3. **Menus desapareciam na rotação**: `md:hidden` escondia a navegação
   em landscape largo (≥768px) e `kb-open` preso do teclado escondia-a
   também. Em landscape (≥600px, altura ≤700px) a nav lateral
   Conversa/Imagens/Vídeos está sempre visível, mesmo com teclado;
   `orientationchange` repõe baseline/--kb.

Prova final: Android do Joao — composer numa linha, rodar
vertical→horizontal sem perder menus, galeria landscape compacta.
