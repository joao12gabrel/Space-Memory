# v213 Câmara retorno + animações pés
- Pitch limitado 4–72° (nunca debaixo do terreno); arrastar invertido corrigido; ao soltar abaixo de 14° a câmara volta suave ao personagem (pitch 18°, zoom ≥1.35). Colisão câmara-terreno no Three.js.
- Nova animação walkback (Andar para trás) no estúdio/chat/preview (▼); GLB com clip real walk reproduzido ao contrário (-0.82) e crossfade 0.18s entre clips idle/walk/walkback/run/crouch/jump.
- Personagem articulada: ciclo apoio/balanço, joelho dobra no balanço, pé calcanhar-ponta com elevação, anca/ombros opostos, inclinação frente/trás, agachar mais fundo, salto com pernas assimétricas. Preview parado = idle (antes walk).
- Limite honesto: GLB sem clips (ex. Garden Gnome estátua) não ganha ossos — anima-se o grupo (bob/rotação/agachar); clips reais só onde o modelo os traz.
