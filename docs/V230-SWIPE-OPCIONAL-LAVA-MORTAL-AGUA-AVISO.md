# v230 — Deslize opcional por jogo, lava mortal, água só avisa dentro

Pedido do Joao (2026-12-15): a regra de deslizar o dedo para rodar a
câmara não é para todos os jogos — a pessoa implementa se for preciso ou
a inteligência liga automaticamente quando a ideia/género pede. Não
chegar perto do mar/lava = sem mensagem; dentro da água avisa que está a
perder vida e tem de sair; tocar no vulcão/lava = morte imediata (fogo).
Qualidade sem imagem mal feita e bugs corrigidos.

## Feito
- **Deslize opcional por jogo** (`logic.swipeCamera`): automático liga em
  tiro/aventura/corrida/desporto/sobrevivência/furtivo/luta/simulação e
  desliga em plataformas/puzzle/endless/tower/ritmo/estratégia (conflita
  com os controlos). Escolha explícita ganha sempre: interruptor no
  Estúdio (Automático/Ligado/Desligado) ou chat “liga o deslize da
  câmara” / “sem deslize neste jogo”. Perguntas não executam.
- **Lava mortal**: tocar na lava da cratera ou do escoamento do vulcão
  mata na hora (explosão + vibração + espectador/respawn). Perto do
  vulcão só avisa “afasta-te, tocar mata”; longe não acontece nada.
- **Água**: aviso e perda de vida só dentro de água funda e só após
  segundos submerso (“sai ou sobe, senão perdes vida” → ~5 vida/s).
  Margem/areia seca nunca avisa nem tira vida (v226 mantido).
- Skill/criador/conhecimento do chat atualizados com as três regras.

## Testes antes de entregar
- Unitário: géneros on/off, escolha explícita ganha, direção do deslize,
  cratera mata, spawn seguro sem aviso, perto avisa sem matar, sem
  vulcão sem lava, avisos de água só em fundo, afogamento após graça,
  margem seca, parser chat on/off/pergunta, apply + sanitize —
  `SWIPE OPCIONAL LAVA MORTAL AGUA AVISO V230 OK`.
- Movimento: frente z→−6,0, trás volta a 0,15, validação física OK.
- `tsc --noEmit` limpo; build Vite OK; tester automático com check v230.
- Prova final visual/toque no Android do Joao.
