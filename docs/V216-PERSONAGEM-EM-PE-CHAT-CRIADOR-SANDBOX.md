# v216 — Personagem em pé + chat cria tudo com sandbox

## Personagem deitado (prints v215)
Causa: rotação X/Z guardada ~90° (slider/keyframe antigo) no objeto
jogador — o Three.js aplicava-a tal e qual, deitando o gnomo no estúdio
e no preview. Correção: `uprightDeg` em `studio3d.ts` saneia
jogador/personagem/GLB/sprite para em pé (|rot| > 40° → 0) ao carregar,
e o preview força rx=0/rz=0 no jogador. Props (cubos etc.) mantêm a
rotação que o utilizador quiser.

## Chat cria personagem/jogo/música/efeitos
Sim — o chat passa a ser o auxiliador de tudo, como pedido:
linguagem natural → código → sandbox valida → só então aplica.

- Novo `app/src/services/chatCreator.ts`
  (`chat-cria-personagem-jogo-musica-efeitos-sandbox-v216`).
- “cria uma personagem robô azul com chapéu chamada Bolt”, “cria um
  ninja com espada”: gera DSL de modelação com a personagem articulada
  (anda frente/trás/lados, braços/pernas/pés mexem, agacha/corre/salta)
  + acessório (chapéu/espada/pistola/mochila/capa/antena/faixa).
- “cria um jogo de futebol na praia”, “jogo de tiro na cidade”, “mundo
  infinito”: género + ambiente + jogador/estrelas/plataforma + objetivo.
- “cria música de batalha para o jogo”: procura Openverse CC0/CC BY,
  liga ao bus música do projeto, atribuição guardada.
- “cria efeitos de explosão”: foco luminoso + onda na cena; explosão/
  queda/partículas disparam no preview ao bater/cair/atacar (v209).
- Sandbox antes de aplicar: código compila (DSL), personagem em pé,
  posições finitas, física validada (`validateGamePhysics`). Falhou =
  nada muda e o erro é dito no chat. Código gerado é mostrado e
  reutilizável no painel Modelação por código.
- Perguntas (“como crio…?”) não executam; conversa normal não é roubada.

Honesto: personagem por código é a articulada do estúdio, não GLB
fotorrealista; GLB estático (gnomo) anima corpo inteiro, GLB rigado
dobra braços/pernas (v214).

## Testes
- Unitário tsx: upright rx/rz ±90 → 0, prop mantém 90, projeto deitado
  saneado, parsers personagem/jogo/música/efeitos/pergunta, sandbox
  valida Bolt + jogo futebol/praia — `CHAT CRIADOR SANDBOX EM PE V216 OK`.
- `tsc --noEmit` limpo, build Vite OK, tester automático verde (v216).
- Prova final no Android do Joao: v216 no cabeçalho, gnomo em pé no
  estúdio/preview, chat “cria uma personagem robô azul com chapéu”.
