# v321 — Chat/estúdio/pré-visualização sincronizados; correção fica no projeto aberto

Defeito (teste browser v298): em correções pelo chat a cena/código trocavam
de projeto/género (FPS→Futebol, Cidade→Pesca, Cidade dividida em
Metro+Corrida, estúdio a mostrar Terror enquanto o chat dizia Luta, título
da pré-visualização de outro jogo). HUD/luta já corrigidos em v311/v314/v315
— verificados sem regressão pelos validadores existentes.

## Causas
1. `parseMultiPartGameRequest` dividia com mera menção de dois géneros
   (metro+pesca, metro+corrida…), incluindo verbos de correção.
2. «Corrige…» com outro género caía nas rotas de criação e substituía o
   projeto aberto.
3. Híbrido só detetava título/menu herdados de shooter, não dessincronia
   geral nome/menu × plano.

## Correções
- Multi-parte só explícita: «e/mais/também um jogo de…», «dois jogos»,
  «jogos separados». Correção/menção de dois géneros nunca divide.
- `isOpenGameCorrection`: correção aplica refinamento à cena aberta
  (snapshot antes) ou diz honestamente que não aplicou, mantendo projeto,
  título e género. Outro jogo só com pedido explícito («cria outro jogo»,
  «jogo novo», «do zero», «e um jogo de…»). Exceção v311: corrigir a luta
  aberta recria a luta com rondas (mesmo género).
- Criação nova atómica (já era nome/menu do plano em
  `applyBlueprintToProject`) + `originPrompt` guardado no blueprint
  (histórico mostra o prompt que criou a cena), preservado na sanitização.
- Híbrido `heranca-genero`: nome do projeto ou menu/pré-visualização
  dessincronizados do título do plano em qualquer género → um clique
  sincroniza. Stamp de ressincronização v321 corrige identidade herdada.

## Testes
Validadores multi-parte/correção/híbrido/blueprint com asserções novas
(correção mantém projeto, título sincronizado), tsc, build, tester.
Prova no telemóvel do Joao: cabeçalho v321, corrigir sem trocar de jogo,
criar outro só quando explícito.
