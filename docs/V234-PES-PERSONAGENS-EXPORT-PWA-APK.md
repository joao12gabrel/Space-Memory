# v234 — Pés no chão, personagens variados, exportar PWA/APK

Marcador: `pes-chao-personagens-variados-export-pwa-apk-v234`

## Pés
Causa: sola Three.js em -1.18 (e preview com desvio -0.12) contra centro físico -0.92 — pés ~0,26–0,38 abaixo do terreno.
Correção: pernas encurtadas para sola exatamente `CHARACTER_SOLE_Y=-0.92`, sem desvio no preview, NPC a +0.92, clamp no Estúdio/preview (nunca abaixo do terreno), canvas/export com sola -0.92.

## Personagens variados/personalizados
Cada personagem tem `appearance`: forma (homem/mulher/criança/idoso/alien/peixe/anime/robô/gato), idade, cabelo (comprido/curto/rabo/coque/espetado/careca/moicano + cor), pele, olhos, roupa/calças/sapatos, altura/corpo. NPC/inimigos nascem diferentes; projetos antigos ganham aparências variadas ao sanear. Chat: “mulher de 30 anos cabelo loiro comprido roupa vermelha”, “quero um alien”, “personagem peixe”, “anime de cabelo azul espetado”. Menu Skins: forma + idade.

## Exportar jogo
Jogo 3D → Exportar:
- 🎮 HTML jogável offline (menu, D-pad/teclado/gamepad, itens, inimigos, HUD).
- 📱 ZIP PWA offline (index/manifest/sw/icon/game.json/README) — publicar em HTTPS e instalar no Android.
- 🤖 ZIP Capacitor p/ APK (www + package.json + capacitor.config.ts + README-APK) — compilar no Android Studio/CI; navegador não compila APK assinado sozinho.

## Testes
Dirigido: sola/matemática das pernas, física pés nunca abaixo do chão, parser mulher/alien/peixe/anime, variados ≥8, defaults distintos, HTML/PWA/Capacitor/CRC/ZIP — `PES PERSONAGENS EXPORT V234 OK`. TypeScript limpo, build Vite OK, tester automático verde.
