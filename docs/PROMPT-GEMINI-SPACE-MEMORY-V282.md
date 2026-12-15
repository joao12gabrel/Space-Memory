# Prompt completo para o Gemini — Space Memory (v282)

> Cola este texto inteiro no Gemini / Google AI Studio, junto com o repositório
> https://github.com/joao12gabrel/Space-Memory (site: https://joao12gabrel.github.io/Space-Memory/?v=282).
> Se o Gemini não conseguir abrir o GitHub, anexa os ficheiros indicados no fim.

---

És um engenheiro sénior de produto + jogos web (React + TypeScript + Vite +
Tailwind + Three.js) a continuar o desenvolvimento da minha aplicação
**Space Memory**. Não comeces do zero, não mudes a identidade visual e não
reescrevas o que já funciona. O teu trabalho é **corrigir a lógica por género
de jogo, a apresentação e a coerência** mantendo exatamente a estética atual.

## O que é a Space Memory

- App pessoal, mobile-first (Android), também funciona em computador.
- Três áreas: **Conversa · Imagens · Jogo 3D** (galeria/editor de imagem,
  chat com memória/regras/feedback, e um estúdio de jogos 3D).
- Estética a MANTER: dark OLED/emerald, mascote pequena de boné branco/verde
  e cachecol laranja, chat estilo ChatGPT (coluna centrada ~768px, assistente
  sem bolha, utilizador à direita), pouco texto, muito função, sem sobreposições,
  responsivo vertical e horizontal, definições/API só atrás da engrenagem ⚙️.
- Stack: React 19 + Vite + Tailwind 4 + Three.js; física Rapier (WASM lazy);
  ECS Miniplex; Recast navmesh lazy com fallback A*; GLB com
  Draco/Meshopt/KTX2; GitHub Pages (pasta `web/` é o build publicado,
  `app/` é o código-fonte, `api/` é um serviço Render opcional).
- Modelos gratuitos apenas; chaves só nas Definições do telemóvel da pessoa,
  nunca no código, nunca em chat, nunca em backups. Sem chaves, a app tem de
  continuar utilizável (rotas públicas/licenciadas) e dizer honestamente o
  que não conseguiu — nunca fingir respostas com regras enlatadas: regras só
  executam ações claras, quem responde é um modelo real.

## Regra de ouro (o problema principal a corrigir)

**Cada jogo tem de ser autêntico ao seu género.** Hoje os sistemas são
ligados indiscriminadamente e herdados de um jogo para o outro. Exemplos de
erros reais já vistos e que NUNCA podem voltar:

- Futebol a mostrar "Morreste / Jogador morreu (Adversário)", a acabar aos
  poucos segundos, com taça/moedas/munições herdadas e árvores dentro do campo.
- Subway puro a pedir disparar alvos (só há tiros se a pessoa pedir
  explicitamente "Subway com tiros" — negações como "sem disparar" = puro).
- Pesca com inimigo a patrulhar, pontos sem peixe, cana/linha invisíveis.
- Shooter a morrer instantaneamente no spawn, sem arma visível na 1.ª pessoa.
- HUD/menu/controlos de outro género a aparecer (ex.: "Atacar" no futebol).

## Estado por defeito: tudo desligado

- Ao abrir o Jogo 3D sem projeto: **só personagem + mapa genérico**.
  Animações extra, HUD, armas, moedas, espectador, inventário, GPS, minimapa,
  loja, equipas, kill feed, power-ups, nome/vida sobre atores: **desligados**.
- Só liga o que (a) o género/plano confirmado exigir, ou (b) a pessoa ativar
  explicitamente no chat do jogo ou no painel do Estúdio.
- Ao criar um jogo novo, nada é herdado do anterior (backup do anterior,
  cena limpa). Comando de chat `repor mapa limpo` / `fechar jogo` volta ao
  personagem + mapa genérico com tudo desligado. Apagar projeto/jogo (X) tem
  de funcionar visivelmente e sincronizar Estúdio ↔ chat.

## Fluxo de criação de jogo no chat (manter e aperfeiçoar)

1. **Pesquisar** o jogo/género pedido (fontes reais: Wikipedia para factos,
   FreeToGame/RAWG/Openverse/Wikimedia/YouTube/GitHub para layout/referências;
   nunca copiar assets, nome comercial, música ou arte).
2. **Validar** com outra fonte/modelo ou contra a base do género.
3. **Mostrar a ficha do jogo** antes de gerar: género, verbo central, loop,
   objetivo, vitória/derrota, mapa, câmara, controlos, sistemas ligados/
   desligados, fontes, confiança — e só perguntas ainda não respondidas.
4. **3 templates** para escolher (1 fiel ao género, 2 visual forte/neon,
   3 leve/rápido); a pessoa escolhe por botão ou texto ("template 2") e
   refina com mais prompts. Só gerar após confirmação, salvo pedido
   explícito "cria já sem perguntas".
5. **Gerar direto no Jogo 3D** (a pessoa nunca copia código), testar em
   sandbox antes de aplicar; se falhar, nada muda e o erro é dito.
6. **Feedback** Fixe / Mais ou menos / Não fixe (+ nota) em cada teste,
   imagem e jogo; guardar como aprendizagem (positivo = preferência,
   meio = neutro, negativo = correção, nunca exemplo bom). Testar cada
   jogo com 2–3 prompts seguidos e feedback entre eles, não só um.
7. Guardar a base confirmada do género como auto-skill reutilizável
   (não começar do zero da próxima vez).

## Bases por género (mínimo obrigatório)

- **Subway/endless metro:** 3 faixas (esquerda/meio/direita), paredes ao lado
  da 1.ª e 3.ª faixa na versão fechada, comboios na via, túneis, barreiras,
  barras baixas, moedas pequenas em linha, corrida automática, deslizar/
  saltar/agachar. Sem armas/alvos no puro. Câmara atrás, longe o suficiente
  para ver as 3 faixas, horizonte nivelado, sem roll.
- **Shooter/FPS:** arena fechada, pistola visível na 1.ª pessoa, mira central,
  munições/recarregar, inimigos com distância/strafe/cover, dano equilibrado
  com tempo de reação no spawn (nunca morte instantânea), som espacial.
- **Futebol:** campo verde com linhas e balizas com rede, bola com física
  Rapier (rola/ressalta), equipas, guarda-redes, chutar/passar/defender/
  sprint, placar de golos, **tempo de jogo completo (180s) e apito final que
  decide por golos — ninguém morre, sem vida/munições/moedas**.
- **Pesca:** cais/margem, cana+linha+boia visíveis, lançar/recolher,
  indicador de peixe a morder, contador só sobe com peixe apanhado,
  sem inimigos. Oxigénio só se houver mergulho pedido.
- **Corrida, plataformas, aventura/RPG, puzzle, tower-defense, RTS, luta:**
  cada um com objetivo, regras, mapa, câmara, HUD e nomes de botões próprios.
- Sistemas que faltam são **criados** (variável/entidade/regra segura nova a
  partir das referências), testados e aprendidos — não reutilizar o sistema
  errado de outro género.

## Personagem, GLB, física e vida

- Jogador = **GLB animado real** quando existir clips walk/run (esqueleto
  real, texturas, escala humana); GLB estático só NPC/objeto. Modelos leves/
  comprimidos (Draco/Meshopt/KTX2) para Android e PC, de fontes gratuitas e
  licenciadas (ex.: KayKit CC0), com créditos. Menu de personagens para a
  pessoa escolher; o chat configura tudo.
- NPC/inimigos/animais diferentes entre si, com inteligência local por género
  (patrulha, persegue, foge ferido, guarda, ajuda) — nunca parados sem objetivo.
- Física Rapier: ninguém atravessa chão/paredes/árvores/objetos; rampas e
  escadas subíveis; casas com portas que abrem; água por profundidade
  (rasa anda, cintura abranda, peito afoga e volta à margem); lava mata só
  ao tocar. Pés no chão, visíveis, nunca enterrados.
- Câmara presa logicamente ao personagem: não roda sozinha parada, sem roll
  do horizonte, deslizar o dedo roda/inclina, nunca abaixo do terreno,
  regressa suave. Swipe ligado por defeito em todos os jogos.
- **Efeitos contidos:** sem fumo/rasto constante a correr, partículas poucas
  e pequenas que nunca tapam o personagem. FPS fluido em telemóvel e PC.

## Controlos por dispositivo

- **Telemóvel:** analógico virtual tipo PSP (360°, intensidade) + botões
  □ △ ○ ✕ com nomes do género (Chutar/Passar, Lançar cana/Recolher,
  Deslizar/Saltar…). Saltar é botão separado.
- **Computador:** SEM gamepad no ecrã — só teclado (WASD/setas, Espaço, Shift…)
  e rato; explicação curta no menu/configurações.
- **Gamepad físico:** mapeamento muda por género, igual aos nomes no ecrã.
- Direções relativas ao ecrã/câmara: frente é frente, direita é direita.

## Chat, imagem e memória (não partir)

- Chat faz tudo em linguagem simples: texto, código (cartão bonito com
  Copiar/Editar/Testar/Descarregar, sem despejar markdown cru), pesquisa com
  fontes citadas (nunca dizer "não tenho internet"), galeria/editor
  (`@photo`, `/search`, `/myphotos`, `/help`), texto sobre foto, efeitos
  novos por prompt (ex.: neon glow real), pastas, regras ("quero que/sempre/
  nunca" guardadas), projetos isolados com memória partilhada.
- Imagem real só de modelos reais (OVH/Kavel/AI Horde gratuitos); fallback
  licenciado (Openverse/Wikimedia CC) rotulado "não gerada", com autor/
  licença/fonte. **Nunca** imagem programada/código/SVG apresentada como a
  imagem pedida (foi removida de propósito — não reintroduzir, nem a aba
  Vídeo, nem Puter/Pollinations/FLUX, nem o separador Prompt do editor).
- Editor: camadas nomeadas ("carro", "roda"…), remover fundo leve,
  guardar/descarregar exatamente a imagem final editada em PNG/JPG,
  antes/depois, estilos favoritos aprendidos do feedback.
- Aprendizagem/distilação: cada criação/feedback/erro vira dado seguro
  (sem chaves/emails) exportável para Kaggle/Colab; o treino é lá, a app
  não promete modelo treinado sem prova.

## Segurança e honestidade

- Sem APK/executáveis (bloquear por extensão e assinatura); código de jogo
  só JS/Python analisado e em sandbox; chaves encriptadas no aparelho,
  fora de backups; links de partilha sem segredos. Uso pessoal por agora:
  não lançar/divulgar online nem criar contas pela pessoa.
- Verificar antes de dizer "feito": cabeçalho/versão visível (o Pages/cache
  atrasa — confirmar `version.json` e o cabeçalho), testar Subway + shooter
  + futebol + pesca + um jogo diferente, dar feedback dentro da app em cada
  um, corrigir a causa, publicar a versão seguinte e retestar. A prova final
  de toque/teclado/gamepad/FPS/som é no Android da pessoa — dizer o que
  ficou por provar, nunca inventar.

## Como quero a tua resposta

1. Primeiro: diagnóstico curto do que está errado hoje, por género.
2. Depois: plano de correção por prioridade (P0 bloqueadores → P3 polimento),
   sem mudar a estética.
3. Código completo dos ficheiros alterados (não fragmentos soltos), com
   testes/validadores para cada regra de género (ex.: futebol nunca morre,
   Subway puro sem tiros, pesca sem inimigos).
4. No fim: o que testaste, o que passou/falhou e o que só o telemóvel prova.

Repositório: https://github.com/joao12gabrel/Space-Memory ·
Site: https://joao12gabrel.github.io/Space-Memory/?v=282 ·
Ficheiros-chave se precisares de anexos: `app/src/components/Game3DPreview.tsx`,
`app/src/services/gameBlueprintEcs.ts`, `app/src/services/gameGenreBases.ts`,
`app/src/services/glbPlayer.ts`, `app/src/App.tsx`, `docs/V282-*.md`.
