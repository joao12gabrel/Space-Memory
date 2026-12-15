# v232 — Estilos de morte, mensagens do ambiente, contagem 3-2-1, público

Pedido do Joao (2026-12-15): sem mensagens por cima a toda a hora; ao morrer
aparece estilo de morte do jogo (WASTED estilo GTA ou outro, editável);
afogar/frio/calor/escuro interagem com mensagem que aparece uma vez e sai;
mensagens próprias configuráveis por ambiente; entrada 3-2-1-LUTA/START nos
jogos que precisam (luta/corrida/desporto); gritos/palmas/euforia/vaia.

## Feito
- `gamePresentation.ts`: config por jogo guardada no projeto
  (`logic.presentation`), sanitizada.
- Morte: WASTED (omissão), clássico, neon GAME OVER, fantasia, corrida,
  minimal + texto/subtítulo próprios. Banner grande ao morrer (mar, lava,
  inimigo, queda), sai sozinho em ~2,8 s, nunca tapa o ecrã; som grave de
  morte + vaia do público.
- Mensagens raras do ambiente: frio (neve), calor (deserto/cânion), escuro,
  afogar (água ao peito), lava, chuva, água, alto — uma vez, sai sozinha,
  cooldown 45 s por gatilho e nunca seguidas; mensagens próprias pelo chat
  («mensagem de frio: que gelo!»); desligáveis. Obstáculos continuam sem
  mensagem nenhuma (v231).
- Contagem 3-2-1: automática em luta (LUTA!), corrida (START!), desporto
  (JOGA!) e ritmo; desligada nos outros géneros salvo pedido; bloqueia o
  jogo até à palavra final; sons de contagem + gritos/palmas no arranque.
- Público sintetizado (sem API/tokens): gritos/euforia + palmas ao derrotar
  inimigo, ganhar e no LUTA/START; vaia ao morrer. Desligável pelo chat.
- Chat/skill/conhecimento atualizados: «morte estilo neon»,
  «texto de morte: CAÍSTE», «sem mensagens do ambiente»,
  «liga a contagem 3 2 1», «contagem com palavra FIGHT»,
  «sem sons de público». Perguntas não executam.

## Testes antes de entregar
- Unitário: WASTED omissão, texto próprio, contagem só nos géneros certos e
  escolha explícita ganha, sequência 3→2→1→LUTA→fim, cooldown bloqueia
  repetição e mensagens seguidas, mensagem própria, parsers do chat,
  sanitize roundtrip — `MORTE MENSAGENS CONTAGEM PUBLICO V232 OK`.
- `tsc --noEmit` limpo; build Vite OK; tester automático 🎉 tudo verde
  com check v232.
- Prova final visual/toque/som no Android do Joao.
