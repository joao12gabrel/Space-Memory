# v214 — Animações por género: arma, chute, murro, vida

Sim, é possível dar vida ao personagem conforme o jogo:

1. **Clip real do GLB** — se o modelo traz clips (walk/run/aim/shoot/kick/punch...),
   o AnimationMixer usa-os, com crossfade.
2. **Esqueleto sem clip do género** — ossos reconhecidos pelo nome
   (Mixamo/Blender/Unity/PT: braço/antebraço/coxa/canela/pé/peito/cabeça...)
   e posados por código (`rigAnimation.ts`): mirar com os dois braços para a
   frente + recuo, chutar com balanço da perna e equilíbrio dos braços,
   murros alternados com guarda, andar/correr com braços/pernas opostos,
   joelhos/cotovelos a dobrar e pés calcanhar-ponta, agachar, saltar,
   dançar, nadar, acenar e idle a respirar.
3. **Sem esqueleto** (ex.: Garden Gnome estático) — corpo inteiro ganha vida:
   respiração, balanço, inclinação do chute/murro/mira. Não inventamos ossos.
4. **Personagem articulada do estúdio** — braços/pernas em pivôs no ombro/anca.

No jogo (preview), o botão de ataque segue o género: FPS/sobrevivência/
furtivo = 🎯 mirar arma; desporto = ⚽ chutar; luta = 🥊 murro;
aventura = espada. No Estúdio, a lista de animações ganhou Mirar arma /
Chutar bola / Murro. Pelo chat: "anima o personagem a mirar a arma",
"a chutar a bola", "a dar murros".

Limite honesto: pose procedural aproxima o movimento; clip real do modelo
continua a ser o mais realista. Modelo estático sem ossos não dobra
braços/pernas — só corpo inteiro.
