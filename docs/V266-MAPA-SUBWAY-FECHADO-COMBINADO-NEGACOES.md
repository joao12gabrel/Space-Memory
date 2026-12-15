# v266 — Mapa Subway fechado, combinado e negações

Problema: «cria um mapa fechado tipo Subway…» caía na rota genérica de mapa (cidade aberta, sem paredes/túnel/comboios do blueprint); negações ativavam o recusado («sem pistola» virava híbrido, «tiros sem metro» virava endless, mapa «sem casas/moedas, não aberto» criava casas/moedas e tamanho aberto); combinado falhava com «mapa Subway + imagem».

Correção:
- `isGameCreationPrompt`: mapa/mundo/cenário + Subway/endless/metro/túnel fechado/3 faixas (sem planta/foto) é criar o jogo; `isMapBlueprintRequest` exclui o mesmo. Mapa de aldeia/floresta continua mapa genérico.
- `stripNegatedTerms` partilhado: remove «sem/não quero/nunca/nem/tira…» + termo antes de detetar género, ambiente, noite, híbrido, blueprint (género/sistemas/mecânicas) e mapa por prompt (casas/moedas/aberto-fechado; fechado vence no tamanho/resumo).
- Combinado jogo+imagem: aceita mapa Subway como jogo, «+ imagem», «com imagem»; «sem imagem»/«não mostres imagem» não gera capa.

Testes: reprodução antes/depois (11 casos), `validateCombinedGameImage`, `validateGameRoutePrecedence`, `validateBlueprintEcs`, `validateMapBlueprint`, `validateSubwayEndless`, `validateImageRoutePrecedence` verdadeiros via tsx; `tsc --noEmit` limpo; check v266 nas Definições; build Vite.
Prova final: Android do Joao — cabeçalho v266, «cria um mapa fechado tipo Subway sem tiros e com uma imagem de capa do túnel» deve dar corredor fechado sem armas + capa; «cria um jogo de tiros sem metro» deve dar FPS sem comboios.
