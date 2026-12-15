# v150 — Desenho: erro null, zoom com dedos, auto-corrigir forma

- Erro `Cannot read properties of null (reading 'tool')`: o updater do traço provisório lia `drawingRef.current` já a null depois de levantar o dedo e inseria um traço null. Agora captura local + `validStroke` em render/export/undo/camadas.
- Zoom: pinch com 2 dedos (zoom+pan, cancela o traço), botões −/%/+/Repor, ferramenta Mão/Mover para arrastar com 1 dedo. Desenhar ampliado mantém coordenadas (rect transformado).
- ✨ Auto-corrigir forma: último traço vira linha reta (snap 15°), círculo/elipse, quadrado/retângulo ou triângulo no mesmo lugar/tamanho, mesma cor/espessura, desfazível. Geometria local em `sketchAssist.autoCorrectStroke`.
- Teste unitário sintético: círculo→círculo, retângulo→retângulo, triângulo→triângulo, linha→linha reta.
