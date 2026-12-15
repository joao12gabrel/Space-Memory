# v204 — Áudio adaptativo por projeto + fontes unificadas + céu/sol

Pedido do Joao: sons/roteamento de áudio por cena para dar vida ao jogo,
skill de áudio que se adapta a cada projeto (aprende como o projeto funciona
e reutiliza sem refazer), sons de sites externos transferidos para dentro do
estúdio pelo chat, uma/duas fontes para tudo (personagens/fundos/assets) e
céu a sério com sol — nunca preto.

## Skill de áudio adaptativa (`gameAudio.ts`)
- Perfil por projeto guardado no telemóvel (máx. 24 projetos): ambiente,
  género, clima sonoro, volumes, atribuições evento→som, pesquisas e gosto
  aprendido. Voltar ao projeto reutiliza tudo sem refazer.
- Roteamento por buses **música / ambiente / efeitos / UI** com compressor
  master e **ducking** (música baixa no dano/vitória/derrota).
- Eventos: salto, aterragem, moeda, dano, ataque, interagir, vitória,
  derrota, UI + música e ambiente da cena.
- Síntese WebAudio própria (sem quota): efeitos por evento, ambiente
  vento/água com LFO e música generativa na escala do ambiente
  (floresta/deserto/neve/ilha/cidade…).
- Preview jogável toca nos eventos reais (salto/aterragem/moeda/dano/
  ataque/interagir/vitória/derrota), começa música+ambiente ao primeiro
  toque (regra do browser) e tem botão 🔊/🔇. Para ao sair.

## Sons externos dentro da app
- **Openverse áudio CC0/CC BY sem chave** (Freesound/Jamendo/Wikimedia
  indexados): pesquisa, ouvir, ligar ao evento, licença/atribuição guardadas
  e manifesto de créditos exportável. Filtro de licença estrito (CC0/CC BY/
  domínio público; NC fora). Ao vivo: `category=sound_effect` devolvia 0
  para coin/jump, por isso a pesquisa não usa categoria e tem fallback de
  termos. Limite anónimo do Openverse pode dar 429 — dito honestamente.
- Importar ficheiro de áudio do telemóvel (≤12 MB) ou URL direto teu
  (confirmar licença na fonte).
- Kenney/OpenGameArt (packs CC0) continuam no catálogo `/datasets jogos`.

## Fontes unificadas — uma pesquisa para tudo
Painel Assets e chat ganham **Som** e **Música** ao lado de
Textura/Asset/Fundo/Personagem/Animação:
- **Poly Haven CC0** — texturas PBR, modelos 3D, fundos/HDRI.
- **Sketchfab CC + Gobkit CC0** — personagens/assets/GLB animados.
- **Openverse CC0/CC BY** — sons, música, ambiente.
- **ambientCG CC0** — materiais extra.
Chat: `/assets som moeda`, `/assets musica aventura`, `/sons`,
“procura som de moeda para o jogo”, “mete música de aventura no jogo”,
“volume da música 40”, “liga/desliga o som do jogo”, “testa os sons do jogo”.

## Céu/sol realista (bug do céu preto corrigido)
- Causa provável: `smoothstep(0.09, 0.055, d)` com edge0 > edge1 é
  comportamento indefinido no GLSL — em drivers Android pode dar preto.
- Novo shader: azul em gradiente, horizonte claro, disco do sol com brilho,
  duas camadas de nuvens a derivar; clear color azul como rede de segurança.
- Preview jogável e nova aba: céu azul por ambiente, sol com glow e nuvens,
  em vez do gradiente escuro azul-marinho/verde.

## Limites honestos
- Áudio externo toca por streaming do URL da fonte (precisa de rede);
  ficheiro importado fica no telemóvel. Sem rede, a síntese própria toca.
- Openverse não verifica licenças por ti: a atribuição/licença guardadas são
  as da API; confirma na página da fonte antes de publicar comercialmente.
- Música generativa é um pad ambiente leve, não uma banda sonora completa;
  para isso liga uma música externa CC0/CC BY.
- Prova final de som/toque/fullscreen é no Android do Joao.

## Teste no telemóvel
1. Abrir `?v=204`, confirmar **v204** no cabeçalho.
2. Jogo 3D: céu azul com sol/nuvens (nunca preto).
3. 🔊 Áudio: testar salto/moeda/vitória, ligar música+ambiente, mexer buses.
4. Chat: “procura som de moeda para o jogo” → ouvir no painel → Jogar e
   apanhar moeda/saltar/bater (sons nos eventos, música baixa no dano).
5. `/assets musica aventura` e `/sons` para ver o perfil aprendido.
