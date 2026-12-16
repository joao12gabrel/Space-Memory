# v299 (publicado na v304, apos v300-v303 concorrentes) — Sem efeitos de chão/constantes

Pedido do Joao (regra repetida): efeitos no chão ao andar/correr interrompem a parte visual; poucos efeitos.

## O que saiu/desligou
- Poeira dos pés, rasto, poeira de queda, anel de aterragem e fumo: `spawnEffect` devolve `[]` (`DISABLED_GROUND_EFFECTS`); chamadas removidas do preview (cair, aterar, morte/fim).
- Salpicos por passo e ao mover na água: removidos (som do passo fica; entrar na água e pescar mantêm salpico pontual).
- Partículas ambientais (pólen/calor/neve/brasas): desligadas por defeito (`ambientFxFor` auto → `off`, default do mundo `off`); só ligam se escolhidas explicitamente no Studio/chat.
- Chuva automática: só quando pedida (`weather='rain'`); sem salpicos extra da chuva.
- Brasas/fumo constantes da cratera do vulcão: removidos (lava e luz ficam).
- Núcleo de fumo da explosão removido; teto de partículas 140 → 80.

## O que fica (pontual, curto, com função)
Impacto/faíscas de tiro/ataque, confete de moeda/golo/vitória/missão, explosão/onda em bater/lava, salpico ao entrar na água/pescar. FPS viewmodel, cidade, Yuka/BVH, híbrido, Super/visão/confiança e snapshot intactos.

## Prova
`validateGameEffects` (correr/andar = 0 partículas de chão; pontuais existem; explosão sem fumo) + `validateEnvironmentFx` (auto = off) nas Definições e no tester.
