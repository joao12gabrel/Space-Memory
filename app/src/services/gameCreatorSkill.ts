// skill-criador-jogos-zero-fontes-datasets-imagem-v217
// Chat normal = criador de jogos do zero: linguagem natural ou imagem ->
// blueprint completo (genero/ambiente/personagem/regras/controlos/camara/
// audio/efeitos/fontes/datasets) -> codigo DSL -> sandbox valida -> aplica
// no Estudio 3D. Feedback fica registado (auto-evolucao local honesta:
// memoria/licoes, nao retreino de pesos).
import { normText, pureGenreAsk, stripNegatedTerms } from './chatGalleryTasks'; // v311 puro/luta // v288 negações
import { applyCreatorCommand, parseCreatorCommand } from './chatCreator';
import type { Studio3DProject } from './studio3d';
import { applyGameChatCommand, GAME_CHAT_KNOWLEDGE } from './gameChatLogic'; // v218
import { directCreationDefaults, openQuestions, validateGamePlan } from './gameGenreBases'; // v290+v295 defaults sem perguntas

export const gameCreatorSkillVersion = 'etiquetas-contagens-perguntas-minecraft-futebol-v290'; // v290
const EVO_KEY = 'sm_game_creator_evolution_v217';

export const GAME_STRUCTURE_KNOWLEDGE = [
  'ESTRUTURA COMPLETA QUE A SKILL CONHECE E USA:',
  '1) Cena/SceneDocument: objetos nomeados, papeis (player/enemy/npc/item), transform, material/textura, animacao, snapshot/undo (CommandBus).',
  '2) Mundo: terreno procedural (planicie/floresta/montanhas/deserto/neve/ilha/cidade/canion), tamanho 24-96, agua, arvores, endless loop, mapa por descricao, BIOMAS por zonas no mesmo jogo (2-4 ambientes lado a lado/quadrantes, cores/decorações/altura por zona; chat: «mapa com biomas de floresta, deserto e neve», «tira os biomas»). Agua com fisica (ondas/ripples/salpicos, flutuar/nadar ao entrar), vulcao com lava/fogo/brasas (ilha/montanhas ou chat «mete um vulcao com lava»), cristais de gelo na neve e poeiras ambientais calor/frio/brasas/polen (chat «poeira de calor», «sem poeiras») — agua-fisica-lava-vulcao-gelo-poeiras-v222.',
  '3) Personagem: articulada por codigo (anda frente/tras/lados, bracos/pernas/pes, agacha/corre/salta), bola, sprite real, GLB original Three.js (texturas PBR/skinning/clips) — estatico nunca inventa ossos.',
  '4) Regras/fisica: gravidade, salto com coyote/buffer, colisao AABB sem atravessar, vidas/pontos/objetivo, inimigos/NPC/itens, 14 generos com controlos toque/teclado/gamepad.',
  '5) Camara: segue atras/frente/lado/topo, 45 graus, close-up, nunca debaixo do terreno; preview fullscreen horizontal.',
  '6) Audio/efeitos: buses musica/ambiente/efeitos/UI com ducking, eventos salto/moeda/dano/vitoria, particulas explosao/queda/confete.',
  '7) Fontes licenciadas dentro da app: Poly Haven CC0 (texturas/modelos/HDRI), ambientCG CC0 (PBR), Gobkit CC0 (GLB rigado), Sketchfab CC (token do utilizador), Openverse CC0/CC BY (sons/musica), Kenney/Quaternius/OpenGameArt/Poly Pizza (catalogo). Stock fotos so fundo opcional; NC/ND nunca automatico.',
  '8) Datasets/referencias: generos e mecanicas genericas (sem copiar assets), feedback boa/artificial/lenta/realista, licencas por item, export JSON/Kaggle sem chaves.',
  '9) Sandbox: codigo compila, personagem em pe, limites finitos, fisica simulada; falhou = nada muda e erro dito. Dual AI cria/critica/verifica quando ha chaves.',
  '11) Build Game Chat v218: ' + 'logica composta ilimitada, moedas, menu inicial/pausa, GPS/minimapa, objetivos e posicoes editaveis falando ou na aba.',
  '12) Sistemas tradicionais v224 (modo-espectador-sistemas-tradicionais-v224): espectador estilo CS (morrer -> ver os outros em campo, setas anterior/seguinte, camara livre), respawn/checkpoint, municoes/carregador/recarregar, inventario/hotbar 1-6, kill feed, placar/equipas, temporizador de ronda e power-ups — configuraveis no painel e pelo chat («liga modo espectador», «respawn em 5 segundos», «ronda de 90 segundos»), guardados no projeto; regras disparam em morte/respawn/recarregar/power-up/espectador.',
  '14) Soco/fisica/HUD v227 (soco-fisica-sem-atravessar-vida-hud-opcional-v227): soco com mao a frente e volta a guarda; NADA atravessa chao/paredes/arvores/predios/rochas/personagens — jogador, NPC, balas e espada param na primeira superficie (AABB+raycast, decoracao solida nos mesmos pontos do render). Vida estilo GTA 0..100 barra/coracoes/numero personalizavel (cor/icone/imagem galeria). HUD opcional por jogo: taca/moedas/vida/municoes so quando a pessoa pede ou a ideia/genero pede (inferido na criacao); chat «tira a taca e as moedas do HUD», «barra de vida vermelha 100», «mostra so a vida», «sem HUD».',
  '13) Chat dentro do jogo v226: OPCIONAL e desligado por omissao — so entra se a pessoa pedir para aquele jogo (multiplayer/amigos/NPC-policia a falar). Sem pedido, nunca meter chat. GLB so NPC/inimigo (nunca jogador/trocavel); heroi articulado e o jogador, bracos fora do corpo; deslizar o dedo roda a camara em TODOS os jogos por omissao com inercia (so desliga a pedido); CASAS/ESCADAS/FOLEGO/MISSOES/PROJETO v237 (casas-portas-escadas-subterraneo-folego-missoes-projeto-v237): casa entravel porta abre ao aproximar/Y paredes solidas interior mesa/cama/luz (chat «mete uma casa»); escadas/buraco descem para baixo da terra com pes a seguir degraus/rampa; correr/subir gasta folego barra+som uff+abranda cansado, recupera parado (chat «sem folego»); inimigo perto avisa «esta ali!» nome/distancia uma vez sem spam; missoes por prompt «missao: apanha 5 moedas/fala com o Aldeao/derrota 2 inimigos/entra na casa/desce as escadas» com progresso HUD e recompensa, ou geradas da ideia do jogo. Consistencia: prompts seguintes editam o MESMO projeto sem apagar casas/NPC/missoes; jogo novo/do zero avisa para guardar e faz backup automatico do anterior na Biblioteca; apagar so quando a pessoa abandona/apaga de proposito (confirmacao). VIDA DO MUNDO v236 (swipe-animais-semaforos-som-espacial-v236): deslizar o dedo roda a camara em TODOS os jogos por omissao com inercia (so desliga a pedido «sem deslize»); soco/espada/faca com antecipacao->impacto->recuperacao desde o ataque, braco alterna, tronco/anca rodam, faca arma propria. Animais vivos cao/gato/cavalo/coelho/raposa/passaro vagueiam/voam/interagem (chat «mete um cao»). Semaforos de cruzamento com logica real verde/amarelo/vermelho eixos opostos; NPC/animais param no vermelho (chat «mete semaforos»). Sons variados por ambiente/ocorrencia e espaciais por distancia/lado/abafamento: tiro longe baixo/abafado, perto alto/nitido; nunca o mesmo som classico repetido. Se um jogo precisar de um sistema que nao existe, cria a logica do zero em JS 3D e implementa — nao fiques limitado as mecanicas prontas.  tocar na lava do vulcao mata na hora, perto so avisa; agua funda avisa/tira vida so la dentro, margem seca nunca avisa; heroi com cara. (glb-npc-inimigo-heroi-bracos-swipe-camara-v228)',
  '15) Skins/acessorios/armas/veiculos/fontes v229 (skins-acessorios-armas-veiculos-fontes-glb-v229): menu de skins (workspace Skins) veste o heroi que anda — ninja/policia/futebolista/pirata/astronauta/cavaleiro/motoqueiro/praia/robo/rei/explorador + acessorios (bone/chapeu/capacete/coroa/oculos/mochila/capa/escudo/auscultadores); armas com pega real na mao (duas maos espingarda/arco), nunca atravessam o corpo. Veiculos conduziveis carro/policia/helicoptero/barco/mota/bicicleta/camiao (Y entra/sai, rodas/rotor giram, heli voa, barco flutua). Barra de vida estilo GTA segmentada 0..100% com fantasma de dano. Mais fontes GLB licenciadas na pesquisa: Khronos Sample Assets + three.js examples (licenca por modelo) alem de Poly Haven/ambientCG/Gobkit/Sketchfab/Openverse/Kenney/Quaternius/OpenGameArt/Poly Pizza. Chat executa: «veste o heroi de ninja», «mete um chapeu», «mete um helicoptero», «barra de vida estilo GTA».',
  '16) Rapier/KayKit/Kenney v233 (rapier-kaykit-kenney-v233): fisica profissional Rapier Rust/WASM (Apache-2.0, chunk lazy so no preview) — props dinamicos reais (caixas/bolas/cilindros/cones/capsulas/torus nao bloqueados) caem, tombam, rolam, empurram-se e colidem com terreno/arvores/paredes/objetos e entre si; andar contra eles e atacar empurra com impulso. Jogador/NPC mantem controlador proprio testado (andar/saltar/rampas/agua/afogar); se WASM falhar, jogo continua sem props dinamicos (dizer, nao fingir). Fontes CC0 diretas na pesquisa: KayKit Adventurers personagens rigados/animados GLB (Knight/Barbarian/Mage/Rogue/Rogue Hooded, NPC/inimigo/prop, nunca jogador) e Kenney catalogo pesquisavel 1883 GLB (carros/cidade/natureza/props, thumbnails) — «/assets personagem knight», «/assets carro» importa dentro da app sem chave.',
  '17) Pes/personagens/export v234 (pes-chao-personagens-variados-export-pwa-apk-v234): sola exatamente no chao; personagens variados/personalizados (homem/mulher/idade/alien/peixe/anime/robo/gato/cabelo/roupa) e NPC/inimigos diferentes; exportar HTML jogavel offline + ZIP PWA + ZIP Capacitor p/ APK (compilar Android Studio/CI).',
  '10) Auto-evolucao: cada criacao/feedback vira licao+registo local reutilizavel (genero/ambiente/gosto); nao e retreino de pesos nem magia.',
].join('\n');

export interface GameBlueprint {
  title: string; genre: string; environment: string; character: string;
  objective: string; controls: string; camera: string; audio: string; effects: string;
  sources: string[]; questions: string[]; fromImage: boolean;
}
export function parseGameFromZero(raw: string, hasImage = false): { instruction: string; fromImage: boolean } | null {
  const t = normText(raw || '');
  if (/^\/(jogo-zero|cria-jogo|game-zero)\b/.test(t)) return { instruction: raw, fromImage: hasImage };
  const create = /\b(cria|criar|faz|fazer|constroi|construir|gera|gerar|inventa|monta)\b/.test(t);
  const game = /\b(jogo|game|mundo|mapa|nivel|fase|futebol|penaltis?|minecraft|shooter|fps|subway|plataformas?|kart|pesca|luta|ringue|terror|horror|tower defense)\b/.test(t); // v316 terror/tower // v290 género claro sem palavra jogo
  const zero = /do zero|de raiz|completo|inteiro|a partir|baseado|igual a|tipo|como (esta|essa|na) (imagem|foto|cena)|subway|endless|moedas.*(menu|gps|minimapa)|(menu|gps|minimapa).*moedas/.test(t); // v251 // v250 referencia Subway cria jogo completo
  if (create && game && (zero || hasImage || /futebol|penaltis?|minecraft|shooter|fps|subway|plataformas?|kart|pesca|luta|ringue|terror|horror|tower defense/.test(t))) return { instruction: raw, fromImage: hasImage || /imagem|foto|cena/.test(t) };
  if (hasImage && create && /\b(isto|isso|esta cena|essa cena)\b/.test(t)) return { instruction: raw, fromImage: true };
  return null;
}
export function buildBlueprint(instruction: string, fromImage = false, imageHint = ''): GameBlueprint {
  const t = stripNegatedTerms(`${instruction} ${imageHint}`); // v288 «sem futebol»/«sem Minecraft» nunca escolhe género
  const pure = pureGenreAsk(instruction); // v311 puro manda, sem híbrido herdado
  const mcFirst = !pure && /minecraft|voxel|sandbox|blocos/.test(t) && (!/futebol|penalti/.test(t) || t.search(/minecraft|voxel|sandbox|blocos/) < t.search(/futebol|penalti/));
  const genre = pure === 'sports' ? 'desporto/bola' : pure === 'fighting' ? 'luta' : pure === 'fishing' ? 'pesca' : pure === 'sandbox' ? 'sandbox voxel' : pure === 'fps' ? 'FPS/arena' : pure === 'endless' ? 'endless runner' : pure === 'racing' ? 'corrida' : pure === 'platform' ? 'plataformas' : pure === 'puzzle' ? 'puzzle' : pure === 'horror' ? 'terror' : pure === 'tower' ? 'tower defense'
    : /tower defense|defesa da torre|defender a base/.test(t) ? 'tower defense' : /terror|horror|assombrad|lanterna/.test(t) ? 'terror' // v316
    : /luta|fighting|ringue|boxe|1 contra 1|1v1/.test(t) ? 'luta' // v311 luta antes de genérico
    : /infinito|endless|subway|surfer|metro|comboio|runner/.test(t) ? 'endless runner' // v250 antes de corrida
    : /pesca|peixe|fishing|cana|anzol/.test(t) ? 'pesca' // v285 nunca aventura/floresta
    : mcFirst ? 'sandbox voxel' : /futebol|penalti|bola|desporto/.test(t) ? 'desporto/bola' : /tiros?|disparos?|atirador|shooter|fps|armas?|guerra/.test(t) ? 'FPS/arena'
    : /corrida|carro|kart|racing/.test(t) ? 'corrida' : /luta|boxe/.test(t) ? 'luta' : /zumbi/.test(t) ? 'sobrevivencia'
    : /puzzle|labirinto/.test(t) ? 'puzzle'
    : /plataforma|platformer/.test(t) ? 'plataformas' : 'aventura';
  const environment = genre === 'pesca' ? 'lago/cais' : genre === 'desporto/bola' ? 'campo de relva' : genre === 'sandbox voxel' ? 'planície voxel' : genre === 'FPS/arena' ? (/sobrevivencia|ondas|vagas|zumbis|zombies/.test(t) ? 'arena fechada de sobrevivência (ondas)' : 'arena fechada') : genre === 'sobrevivencia' ? 'arena fechada de sobrevivência (ondas)' : genre === 'luta' ? 'ringue' : genre === 'terror' ? 'casa escura com lanterna' : genre === 'tower defense' ? 'mapa de torres e caminho dos monstros' : genre === 'puzzle' ? 'labirinto' : genre === 'plataformas' ? 'plataformas' : /subway|metro|comboio|cidade|urbano|rua/.test(t) ? 'cidade' : /praia|ilha|mar/.test(t) ? 'ilha/praia' // v295 ambiente do género real, nunca floresta herdada
    : /deserto|areia/.test(t) ? 'deserto' : /neve|gelo/.test(t) ? 'neve' : /montanha/.test(t) ? 'montanhas'
    : /canion/.test(t) ? 'canion' : 'floresta';
  const character = /robo/.test(t) ? 'robo articulado' : /ninja/.test(t) ? 'ninja articulado'
    : /bola/.test(t) ? 'personagem bola' : fromImage ? 'personagem inspirada na imagem (articulada; GLB rigado opcional nos Assets)' : 'heroi articulado';
  const variantTitle = /penalti|livre direto/.test(t) ? 'Penáltis 3D — área de penálti'
    : /11 contra 11|11v11|equipas completas/.test(t) ? 'Futebol 11 contra 11 — campo de relva (22 jogadores)'
    : genre === 'sandbox voxel' && /castelo/.test(t) ? 'Sandbox voxel com castelo — planície voxel'
    : genre === 'sandbox voxel' && /monstro|zombie|zumbi/.test(t) ? 'Sandbox voxel com monstros — planície voxel'
    : genre === 'corrida' && /kart/.test(t) ? `Kart 3D — ${environment}`
    : genre === 'plataformas' ? `Plataformas 3D — ${environment}`
    : `Jogo ${genre} — ${environment}`;
  return {
    title: variantTitle, genre, environment, character, fromImage,
    objective: genre === 'pesca' ? 'Lança a cana (X), espera a bóia mexer, recolhe (Y) na mordida e conta peixes'
      : genre === 'sandbox voxel' ? (/castelo/.test(t) ? 'Explora o castelo voxel, recolhe blocos e constrói (sem futebol/equipas)' : 'Explora o mundo de blocos, recolhe recursos e constrói a base completa (sem futebol/equipas)')
      : genre.includes('endless') ? 'Corre sem fim entre comboios: 3 faixas, salta/agacha e apanha moedas'
      : /penalti|livre direto/.test(t) ? 'Aponta e remata (X) da marca de penálti; guarda-redes tenta defender, sem equipas nem apito'
      : /11 contra 11|11v11|equipas completas/.test(t) ? '11 contra 11: passa (Y), remata (X) e marca golos antes do apito (22 jogadores)'
      : genre.includes('bola') ? 'Futebol 5 contra 5: passa (Y), chuta (X), marca golos e defende a baliza'
      : genre.includes('FPS') ? 'Mira, dispara e sobrevive na arena' : genre === 'corrida' ? 'Acelera, curva dentro da pista, passa checkpoints e completa voltas'
      : genre === 'plataformas' ? 'Salta os vãos, apanha estrelas, ativa o checkpoint e chega à bandeira'
      : genre === 'luta' ? 'Luta 1 contra 1: melhor de 3 rondas de 60s, duas barras de vida, KO ou decisão por vida no tempo' : genre === 'terror' ? 'Recolhe as 3 chaves com a lanterna e escapa do monstro' : genre === 'tower defense' ? 'Coloca torres rápida/forte/gelo e defende a base das 5 ondas' : 'Explora, apanha estrelas/moedas e chega à meta',
    controls: genre === 'sandbox voxel' ? 'Sandbox voxel: analógico move · A colocar bloco · X remover bloco · Y usar/abrir · deslizar câmara'
      : genre === 'desporto/bola' ? 'Futebol: analógico move · X chutar/rematar · Y passar · sprint/defender · deslizar câmara'
      : genre === 'pesca' ? 'Pesca: analógico move no cais · X lançar cana · Y recolher na mordida · câmara'
      : genre.includes('endless') ? 'Metro infinito: ◀ ▶ muda faixa · A/Espaço salta · C/▼ agacha · gamepad direcionais/A/B'
      : genre === 'corrida' ? 'Corrida/kart: acelerar · travar · virar · turbo (teclado/rato no computador, analógico+botões no telemóvel)'
      : genre === 'plataformas' ? 'Plataformas: analógico move · A saltar · X/Y interagir · câmara atrás'
      : genre.includes('FPS') ? 'Shooter FPS: mover · deslizar para mirar · X disparar · Y recarregar/interagir · A saltar'
      : genre === 'luta' ? 'Luta: analógico move · X soco · Y pontapé · defender · A saltar · agachar'
      : 'Analógico/botões do género no telemóvel; teclado/rato no computador',
    camera: genre.includes('FPS') ? '1ª pessoa com mira central, nunca debaixo do terreno' : 'Segue atrás do jogador (deslizar roda a câmara), nunca debaixo do terreno',
    audio: /\b(noite|noturno|noturna|madrugada)\b/.test(t) ? 'Música/ambiente noturno tenso e escuro + sons do género (Openverse CC0/CC BY ou síntese própria)' : genre === 'FPS/arena' || genre === 'sobrevivencia' ? 'Música/ambiente tenso de arena + sons de tiros/recarregar (Openverse CC0/CC BY ou síntese própria)' : 'Música/ambiente do tema + sons do género (Openverse CC0/CC BY ou síntese própria)', // v295 áudio segue hora do dia/género reais
    effects: 'Efeitos leves só nos eventos do género (sem rasto constante)',
    sources: ['Poly Haven CC0', 'ambientCG CC0', 'Gobkit CC0 GLB', 'Sketchfab CC', 'Openverse CC0/CC BY', 'KayKit CC0', 'Kenney CC0', 'Quaternius/OpenGameArt'],
    questions: openQuestions(validateGamePlan(instruction, [])), // v290 nunca pergunta o já dito
  };
}
export interface EvolutionEntry { at: number; title: string; genre: string; environment: string; fromImage: boolean; ok: boolean }
export function loadEvolution(): EvolutionEntry[] {
  try { const v = JSON.parse(localStorage.getItem(EVO_KEY) || '[]'); return Array.isArray(v) ? v.slice(-40) : []; } catch { return []; }
}
export function recordEvolution(e: EvolutionEntry): EvolutionEntry[] {
  const next = [...loadEvolution(), e].slice(-40);
  try { localStorage.setItem(EVO_KEY, JSON.stringify(next)); } catch { /* quota */ }
  return next;
}
export function createGameFromZero(project: Studio3DProject, instruction: string, fromImage = false, imageHint = '') {
  const bp = buildBlueprint(instruction, fromImage, imageHint);
  const cmd = parseCreatorCommand(`cria um jogo ${bp.genre} ${bp.environment}`) || { kind: 'game' as const, instruction };
  const original = parseCreatorCommand(instruction); // v251 género/ambiente/noite do prompt original mandam
  const baseApplied = applyCreatorCommand(project, { ...cmd, kind: 'game', instruction,
    genre: original?.genre || cmd.genre, environment: original?.environment || cmd.environment,
    timeOfDay: original?.timeOfDay || cmd.timeOfDay });
  // v218: jogo do zero ja nasce com moedas/menu/GPS/minimapa + regra de vitoria
  const wantsCoins = /moeda|dinheiro|tesouro|loja/.test(stripNegatedTerms(instruction)) || /aventura|plataformas|endless/.test(bp.genre); // v250+v288 sandbox/futebol sem moedas genéricas
  // v251: endless não leva GPS/minimapa por cima (loop/faixas/moedas já
  // estão aplicados); outros géneros ganham menu/moedas sem perder perfil.
  const enriched = baseApplied.ok && !bp.genre.includes('endless') && bp.genre !== 'pesca' && bp.genre !== 'sandbox voxel' && bp.genre !== 'desporto/bola' && bp.genre !== 'terror' && bp.genre !== 'tower defense' // v316 sem GPS/minimapa genéricos sem menu/GPS/minimapa genéricos nestes géneros
    ? applyGameChatCommand(baseApplied.project, { kind: 'build', instruction: `cria jogo ${bp.genre} ${wantsCoins ? 'com 12 moedas ' : ''}menu gps minimapa logica ${instruction}`, count: wantsCoins ? 12 : 0 })
    : baseApplied;
  const didEnrich = enriched !== baseApplied;
  const applied = enriched.ok && didEnrich ? { ...enriched, message: `${baseApplied.message}\n${wantsCoins ? '🪙 Moedas + ' : ''}Menu inicial + minimapa/GPS + HUD só com o que este jogo pede ligados.` } : baseApplied; // v290 não anuncia GPS/menu que não ligou
  const evo = recordEvolution({ at: Date.now(), title: bp.title, genre: bp.genre, environment: bp.environment, fromImage, ok: applied.ok });
  const message = [
    `🎮 **${bp.title} — criado do zero pelo chat**${fromImage ? ' a partir da imagem/cena indicada' : ''}.`,
    `• Personagem: ${bp.character} · Objetivo: ${bp.objective}`,
    `• Controlos: ${bp.controls} · Câmara: ${bp.camera}`,
    `• Áudio: ${bp.audio} · Efeitos: ${bp.effects}`,
    `• Fontes/datasets que posso buscar dentro da app: ${bp.sources.join(' · ')} (licença verificada; sem copiar assets de jogos).`,
    applied.message,
    `🧬 Auto-evolução: registo ${evo.length} guardado (género/ambiente/gosto reutilizáveis; lição na memória). Feedback “boa/artificial/mais lenta/mais realista” afina a próxima versão.`,
    bp.questions.length ? `❓ Só falta saber: ${bp.questions.join(' ')}` : /sem perguntas|cria ja|faz logo|sem confirmar|cria logo/.test(normText(instruction)) ? `✓ Sem perguntas (pediste direto) — defaults assumidos: ${directCreationDefaults(instruction)}.` : '✓ Sem perguntas redundantes — já disseste o essencial deste género.', // v295
    'Diz “pré-visualizar jogo”, “procura personagem robô animado nos assets”, “cria música de batalha” ou descreve a próxima mudança em linguagem natural.',
  ].join('\n');
  return { project: applied.project, ok: applied.ok, blueprint: bp, message };
}
export const GAME_CREATOR_HELP = [
  '🎮 **Skill criador de jogos do zero**',
  GAME_STRUCTURE_KNOWLEDGE,
  GAME_CHAT_KNOWLEDGE,
  'Usa: “cria um jogo do zero de futebol na praia”, anexa imagem + “cria um jogo a partir desta imagem”, ou /jogo-zero aventura na floresta.',
].join('\n');

export function validateGameCreatorSkill(): boolean {
  const foot = buildBlueprint('cria futebol 11 contra 11 duas equipas completas');
  const fps = buildBlueprint('cria shooter FPS 1ª pessoa arena fechada');
  const mc = buildBlueprint('cria Minecraft com monstros e castelo');
  const plat = buildBlueprint('cria plataformas fácil com estrelas');
  const kart = buildBlueprint('cria kart na cidade 3 voltas');
  const fpsNight = buildBlueprint('cria já, sem perguntas, um jogo de tiro FPS à noite');
  const footDirect = buildBlueprint('cria já, sem perguntas, um jogo de futebol');
  return foot.title.includes('22 jogadores') && foot.questions.length === 0 && foot.controls.includes('Y passar')
    && fpsNight.environment === 'arena fechada' && !fpsNight.title.includes('floresta') && fpsNight.audio.includes('noturno') && fpsNight.questions.length === 0 // v295 rótulos/áudio reais
    && footDirect.environment === 'campo de relva' && footDirect.questions.length === 0 // v295 sem perguntas
    && fps.questions.length === 0 && fps.camera.includes('1ª pessoa')
    && mc.title.includes('castelo') && mc.questions.length === 0 && mc.controls.includes('A colocar bloco') && mc.controls.includes('X remover bloco')
    && plat.questions.length === 0 && kart.questions.length === 0
    && !!parseGameFromZero('cria futebol 11 contra 11 duas equipas completas')
    && !!parseGameFromZero('cria shooter FPS primeira pessoa arena fechada');
}
