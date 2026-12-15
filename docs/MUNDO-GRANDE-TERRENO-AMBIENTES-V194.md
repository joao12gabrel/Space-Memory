# Space Memory v194 — mundo grande, terreno, ambientes e teste de código

- Sandbox voxel maior: mundo procedural até 96×96 blocos (antes chão 7×7 e limites ±4,6), com chunks visuais leves para Android.
- Ambientes: planície voxel, floresta, montanhas, deserto, neve, ilha, cidade voxel e cânion — colinas/picos, água, árvores/cactos/prédios, rochas e spawn plano no centro.
- Estúdio 3D → 🌍 Mundo: ambiente, tamanho 24/48/64/96, altura, árvores, água, novo terreno (seed), ver mundo inteiro e jogar neste mundo.
- Preview fullscreen: limites e altura do chão seguem o terreno; câmara segue em escala maior; nova aba conhece o tamanho do mundo.
- Chat: “mundo Minecraft 64”, “ambiente montanhas”, “terreno deserto enorme”, “novo terreno”; referência Minecraft aplica mundo voxel 64×64.
- Programar/testar: painel de código JS do mundo com `world`, `player`, `assert(...)`, executado em iframe sandbox isolado (sem acesso à app/chaves); gerar/descarregar JS.
- Honesto: terreno procedural próprio em canvas, não é Minecraft/Godot/Blender completos nem assets copiados; resolução visual adaptativa para não travar o telemóvel.
