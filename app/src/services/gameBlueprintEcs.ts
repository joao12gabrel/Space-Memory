// ecs-blueprint-fontes-sistemas-em-falta-v252 + blueprint-manda-cena-v253:
// prompt + fontes -> blueprint verificavel (Miniplex ECS). Na v253 o
// blueprint MANDA na cena: reconstrói objetos/mapa/câmara/paleta e liga só
// os sistemas daquele jogo (Subway sem armas/inventário; pesca sem comboios
// nem floresta antiga). Mecânica em falta vira variável/sistema seguro.
import { speedProfileFor } from './movementLife'; // v303
import { World } from 'miniplex';
import { normText, pureGenreAsk, stripNegatedTerms } from './chatGalleryTasks'; // v311 género puro nasce limpo // v266 negacoes
import { DEFAULT_GAME3D, DEFAULT_GAME_LOGIC, makeDefaultGlbPlayer, makeObject3D, makeTrafficCrossing, makeVehicleObject, sanitizeGame3DConfig, sanitizeGameLogic, sanitizeStudio3DProject, type Object3D, type Studio3DProject } from './studio3d';
import { normalizeWorld3D, type WorldEnvironment } from './terrain3d';
import { validateGamePlan } from './gameGenreBases';
import { CITY_ROADS, CITY_SHOPS, carRoutePoints } from './cityLife'; // v297 cidade viva // v285 fontes filtradas pelo genero (PSO2/Battlefield fora da pesca)
import { cleanHudForGenre } from './gameHud'; // v302 HUD só essencial do género
import { applyLearnedDefaults, validateBlueprintSchema } from './blueprintEditor'; // v305 esquema + defaults aprendidos
import { SHOP_ITEMS, loadShopWallet } from './horrorTower'; // v317 skin equipada na loja aplica ao criar
import { applySkinToObject } from './studio3d';
import { defaultSkinForGenre } from './gameSkins'; // v320 personagem do género
import { ENDLESS_OPENING, genreCameraFix, genreGlbFile, genreGlbSource, glbHasVisibleWeapon, humanActorScale, signSideSpot } from './visualFixes'; // v327 falhas visuais; v352 GLB sem armas fora de combate
import { cleanPlayerAccessory, cleanWorldPatch, foreignSceneObjects, validateCleanGenreScene } from './cleanGenreScene'; // v352 cena limpa por género

export const gameBlueprintEcsVersion = 'endless-runner-logicas-genero-v318 terror-camaras-casa-esconde-esconde-loja-skins-v317 terror-tower-defense-v316 luta-rondas-genero-puro-hud-limpo-noite-v311 cidade-viva-transito-npc-v297 rotulos-ambiente-real-sobrevivencia-ondas-sem-perguntas-v295 arena-fps-mapa-genero-hibrido-v293'; // v295 rótulos do ambiente real + ondas
export interface BlueprintSource { title: string; url: string; origin: string; snippet?: string; imageUrl?: string; license?: string; attribution?: string } // v257
export interface BlueprintEntity { id: string; name: string; components: string[] }
export interface BlueprintSystem { id: string; name: string; trigger: string; variable: string; delta: number; created: boolean; description: string }
export interface GameBlueprint {
  version: string; title: string; genre: string; environment: string; objective: string;
  entities: BlueprintEntity[]; systems: BlueprintSystem[]; variables: Record<string, number>;
  missingSystems: string[]; sources: BlueprintSource[]; attempt: number; learnedFromPrevious: string[];
  sceneKind: string; layout: string; variant?: string; seed?: number; // v288 penalty|full11|sandbox-voxel; v295 survival-waves + seed da arena
  camera: { mode: string; yaw: number; pitch: number; zoom: number };
  palette: { sky: string; ground: string; accent: string; menu: string };
  relevant: Record<string, boolean>;
  defaultsNote?: string; // v305 defaults aprendidos aplicados (ditos na mensagem)
  originPrompt?: string; // v321 prompt que criou a cena (histórico sincronizado)
}
type EcsEntity = { id: string; name: string; position: { x: number; z: number }; velocity?: { x: number; z: number }; health?: { current: number }; collectible?: true; obstacle?: true; custom?: Record<string, number> };
const LEARN_KEY = 'sm_blueprint_attempts_v252';
const KNOWN = new Set(['movimento','salto','moedas','inimigos','npc','missoes','menu','hud','audio','fisica','camera','veiculos','semaforos','casas','animais','armas','cheats','gps','minimapa','espectador','inventario','comboios-faixas','voltas-cronometro','futebol-golos','blocos-construcao']);
const MECHANICS: Array<[RegExp,string,string,string,number]> = [
  [/comboio|metro|faixas|subway|endless/, 'comboios-faixas', 'Comboios e 3 faixas', 'distancia_m', 0],
  [/volta|circuito|pista|corrida|carro/, 'voltas-cronometro', 'Voltas e cronómetro', 'voltas', 0],
  [/porta(l|is)|teleport/, 'portais', 'Portais de teletransporte', 'portais_usados', 0],
  [/gravidade|planeta|lua|espaco/, 'gravidade-variavel', 'Gravidade variável', 'gravidade_extra', 0],
  [/pesca|peixe|anzol/, 'pesca', 'Pesca e captura', 'peixes', 0],
  [/futebol|soccer|baliza|golo|penalti/, 'futebol-golos', 'Futebol: passe, remate e golos', 'golos', 0],
  [/minecraft|voxel|sandbox|blocos|construir mundo/, 'blocos-construcao', 'Blocos: partir, recolher e colocar', 'blocos_colocados', 0],
  [/plantar|colheita|fazenda|quinta|agricultura/, 'cultivo', 'Cultivo e colheita', 'colheitas', 0],
  [/ritmo|musica|nota|batida/, 'ritmo', 'Notas no ritmo', 'notas_certas', 0],
  [/torre|defesa|ondas de inimigos/, 'torres-ondas', 'Torres e ondas', 'onda', 1],
  [/craft|construir itens|receita|forjar/, 'crafting', 'Crafting/receitas', 'itens_criados', 0],
  [/magia|mana|feitico|varinha/, 'magia-mana', 'Magia e mana', 'mana', 100],
  [/combustivel|gasolina|bateria/, 'combustivel', 'Combustível/bateria', 'combustivel', 100],
  [/oxigenio|mergulho|debaixo de agua/, 'oxigenio', 'Oxigénio', 'oxigenio', 100],
  [/temperatura|congelar|calor extremo/, 'temperatura', 'Temperatura corporal', 'temperatura', 37],
  [/\bcombo\b|sequencia de golpes/, 'combo', 'Combo de golpes', 'combo', 0],
  [/furtivo|esconder|detecao|alarme/, 'detecao', 'Deteção furtiva', 'detecao', 0],
  [/economia|loja|vender|comprar|preco/, 'economia', 'Economia/loja', 'saldo', 50],
  [/clima|chuva|neve|tempestade/, 'clima', 'Clima dinâmico', 'clima_nivel', 0],
  [/dia e noite|ciclo.*dia|noite.*dia/, 'ciclo-dia-noite', 'Ciclo dia/noite', 'hora_do_dia', 12],
];
function slug(s: string) { return normText(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'sistema'; }
function readAttempts(): Array<{ sig: string; attempt: number; missing: string[]; ok: boolean; at: number }> {
  try { const raw = JSON.parse(localStorage.getItem(LEARN_KEY) || '[]'); return Array.isArray(raw) ? raw.slice(-40) : []; } catch { return []; }
}
export function blueprintSignature(prompt: string, genre = '') { return slug(`${genre} ${prompt}`); }
export function recordBlueprintAttempt(prompt: string, genre: string, missing: string[], ok: boolean) {
  try {
    const sig = blueprintSignature(prompt, genre); const all = readAttempts();
    const attempt = all.filter((a) => a.sig === sig).length + 1;
    localStorage.setItem(LEARN_KEY, JSON.stringify([...all, { sig, attempt, missing: missing.slice(0, 12), ok, at: Date.now() }].slice(-40)));
    return attempt;
  } catch { return 1; }
}
const ENVS: WorldEnvironment[] = ['plains','forest','mountains','desert','snow','island','city','canyon','arena']; // v293
function presentationFor(sceneKind: string, genre: string, env: string, t: string, variant?: string) { // v290 variante manda nas etiquetas/sistemas
  const night = /\b(noite|noturno|noturna|madrugada)\b/.test(t);
  const base = {
    sceneKind, layout: 'Mapa do género com objetivo, obstáculos e recompensas próprios.',
    camera: { mode: 'behind', yaw: 0, pitch: 24, zoom: 1.35 },
    palette: { sky: night ? '#0b1026' : '#79b8ec', ground: '#334155', accent: '#10b981', menu: '#10b981' },
    relevant: { coins:false, health:true, ammo:false, weapons:false, inventory:false, shop:false, settings:true, minimap:false, gps:false, chat:false, spectator:false, teams:false, killFeed:false, powerups:false, missions:false, stamina:false, cover:false, nameplates:true, score:true, checkpoint:false } as Record<string, boolean>,
  };
  if (sceneKind === 'endless-metro-shooter') return { ...base,
    layout: 'MAPA FECHADO híbrido Subway + tiros: só 3 lugares (esquerda/meio/direita), paredes laterais e arcos de túnel dos dois lados, carris/comboios/moedas E inimigos nas faixas; sem mapa aberto/cidade à volta, sem inventário/GPS/espectador.',
    camera: { mode:'behind', yaw:0, pitch:25, zoom:1.08 },
    palette: { sky:'#79b8ec', ground:'#3f4756', accent:'#facc15', menu:'#dc2626' },
    relevant: { ...base.relevant, coins:true, health:true, ammo:true, weapons:true, score:true, nameplates:true, powerups:true } }; // v300 power-ups endless
  if (sceneKind === 'endless-metro') return { ...base,
    layout: 'MAPA FECHADO de metro: só 3 lugares (esquerda/meio/direita), paredes laterais junto à 1.ª e 3.ª faixa, arcos/teto de túnel, plataformas e luzes; carris/travessas, comboios compridos no meio do caminho, barreiras, barras baixas, moedas e power-ups do género (íman, foguete/jetpack, super salto, prancha, multiplicador). Nunca mapa aberto nem prédios à volta.',
    camera: { mode:'behind', yaw:0, pitch:24, zoom:0.95 }, // v354 afastada/menos de cima: 3 faixas, jogador à escala
    palette: { sky:'#79b8ec', ground:'#3f4756', accent:'#facc15', menu:'#2563eb' },
    relevant: { ...base.relevant, coins:true, health:false, score:true, nameplates:false, powerups:true, missions:true } }; // v318 puro sem barra de vida; tropeçar/perseguidor/missões/recorde
  if (sceneKind === 'fishing') return { ...base,
    layout: 'Margem/cais sobre água: cana e bóia, barco, peixes visíveis a saltar, balde de captura; sem comboios, sem armas, sem floresta do jogo anterior.',
    camera: { mode:'behind', yaw:0, pitch:22, zoom:1.05 }, // v355 pescador visível, sem diagonal a tapar
    palette: { sky:'#8fd3f4', ground:'#ecd28a', accent:'#0ea5e9', menu:'#0284c7' },
    relevant: { ...base.relevant, health:false, score:true, nameplates:false } };
  if (genre === 'city') return { ...base, // v297 cidade viva
    layout: 'Cidade em grelha: ruas com faixas e passadeiras, passeios, prédios e lojas nomeadas, semáforos funcionais por eixo, carros NPC em rotas que param no vermelho e travam por peões, peões nos passeios, comboio elevado decorativo e o teu carro para entrar (Y) e conduzir; sem armas/equipas.',
    camera: { mode:'behind', yaw:0, pitch:24, zoom:1.6 },
    palette: { sky:night?'#0b1026':'#79b8ec', ground:'#475569', accent:'#f59e0b', menu:'#f59e0b' },
    relevant: { ...base.relevant, health:true, minimap:true, gps:true, nameplates:true, score:false, coins:false, ammo:false, weapons:false, teams:false, killFeed:false } };
  if (genre === 'racing') return { ...base,
    layout: /kart/.test(t) ? 'Pista de kart fechada com zebras, grelha, karts rivais, checkpoints, voltas e meta; sem armas/inventário.' : 'Pista fechada com cones, checkpoints, voltas e meta; sem armas/inventário.',
    camera: { mode:'behind', yaw:0, pitch:20, zoom:1.5 },
    palette: { sky:night?'#0b1026':'#79b8ec', ground:'#1f2937', accent:'#fb923c', menu:'#ea580c' },
    relevant: { ...base.relevant, health:false, coins:/moeda/.test(t), nameplates:false, minimap:true, checkpoint:true } };
  if (sceneKind === 'sandbox-voxel' || genre === 'sandbox') return { ...base,
    layout: variant === 'sandbox-football-shooter' ? 'HÍBRIDO TRIPLO Minecraft + futebol + shooter: mundo voxel (blocos/base/crafting), campo ao lado (linhas, duas balizas com redes, bola, equipas, placar) E arena shooter do outro lado (cobertura, inimigos longe do spawn, caixa de munições); pistola/munições/minimapa ligados, sem GPS/moedas endless.'
      : variant === 'sandbox-football' ? 'HÍBRIDO Minecraft + futebol: mundo voxel (blocos, árvores, base/crafting) com campo ao lado — linhas/círculo, duas balizas com redes, bola, equipas, guarda-redes e placar; sem armas/GPS.'
      : /castelo/.test(t) ? 'Planície voxel com castelo de pedra completo: chão, muralhas, quatro torres, porta/portão, ameias e telhados; árvores e blocos recolhíveis, sem futebol.' : 'Mundo voxel de blocos: terra/relva/pedra/madeira, árvores, base completa com chão/paredes/porta/telhado, mesa de crafting e baú; sem campo/equipas/placar de futebol.',
    camera: { mode:'behind', yaw:0, pitch:16, zoom:1.05 }, // v354 voxel atrás afastada, personagem não tapa a vista
    palette: { sky:night?'#0b1026':'#79b8ec', ground:'#65a30d', accent:'#22c55e', menu:'#65a30d' },
    relevant: { ...base.relevant, health:true, inventory:true, nameplates:variant === 'sandbox-football-shooter' || variant === 'sandbox-castle-monsters', score:variant === 'sandbox-football' || variant === 'sandbox-football-shooter', coins:false, ammo:variant === 'sandbox-football-shooter', weapons:variant === 'sandbox-football-shooter', teams:variant === 'sandbox-football' || variant === 'sandbox-football-shooter', killFeed:variant === 'sandbox-football-shooter', spectator:false, gps:false, minimap:variant === 'sandbox-football-shooter', cover:variant === 'sandbox-football-shooter', stamina:variant === 'sandbox-football-shooter' } }; // v292 triplo liga shooter sem apagar futebol/blocos
  if (genre === 'sports') return { ...base,
    layout: variant === 'penalty' ? 'Área de penálti focada: marca de penálti, meia-lua, uma baliza com postes/travessão/rede, bola na marca e guarda-redes; sem equipas completas nem apito final.'
      : variant === 'full11' ? 'Campo completo 11 contra 11: 22 jogadores (tu + 10 da tua equipa contra 11), linhas/círculo/áreas, duas balizas, bola no centro, placar e tempo de 180s.'
      : 'Campo de futebol 5 contra 5: 10 jogadores no total, relva com linhas/círculo central/áreas, duas balizas com postes, travessão e redes, bola junto ao centro; placar+tempo ligados, sem armas/munições/inventário/GPS.',
    camera: { mode:'behind', yaw:0, pitch:32, zoom:2.05 },
    palette: { sky:'#79b8ec', ground:'#22c55e', accent:'#f8fafc', menu:'#16a34a' },
    relevant: { ...base.relevant, health:false, teams:variant !== 'penalty', nameplates:false, score:variant === 'penalty', coins:false, ammo:false, weapons:false, inventory:false, gps:false, killFeed:false, spectator:false } }; // v290 penáltis sem equipas
  if (genre === 'platform') return { ...base,
    layout: 'Plataformas 3D com vãos para saltar, escadas/rampas, moedas/estrelas, checkpoint a meio e bandeira/meta no fim; sem armas/equipas/GPS.',
    camera: { mode:'behind', yaw:-12, pitch:24, zoom:1.7 },
    palette: { sky:'#8fd3f4', ground:'#65a30d', accent:'#facc15', menu:'#65a30d' },
    relevant: { ...base.relevant, health:false, coins:/moeda/.test(t), checkpoint:true, nameplates:false, score:true, weapons:false, ammo:false } }; // v347 plataformas: só estrelas/checkpoint, sem moedas/corações/taça por defeito
  if (genre === 'fps' || genre === 'survival') return { ...base,
    layout: variant === 'survival-waves' ? 'Arena fechada de sobrevivência por ondas: chão de betão, 4 paredes, spawn marcado, coberturas, portão de entrada das ondas e reabastecimento (munições/vida) entre ondas; onda 1 com 3 inimigos longe do spawn, cada onda seguinte repõe inimigos mais resistentes e soma no contador de onda do HUD; sem árvores/água dentro.' // v295 ondas reais, não molde FPS renomeado
      : 'Arena fechada FPS: chão de betão, 4 paredes, spawn do jogador marcado, coberturas, caixa de munições e inimigos longe do spawn; sem árvores, água nem terreno genérico dentro — armas/munições só aqui.', // v293 o texto descreve objetos que a cena cria mesmo
    camera: { mode:genre==='fps'?'first':'behind', yaw:0, pitch:genre==='fps'?0:18, zoom:genre==='fps'?1:1.15 }, // v264 shooter 1a pessoa coerente
    palette: { sky:night?'#0b1026':'#9db8d2', ground:'#475569', accent:'#ef4444', menu:'#dc2626' },
    relevant: { ...base.relevant, ammo:true, weapons:true, inventory:true, spectator:true, teams:genre==='fps', killFeed:true, powerups:true, cover:true, stamina:true, minimap:true } };
  if (genre === 'fighting') return { ...base, // v311 rondas melhor de 3
    layout: 'Ringue fechado frente a frente: lona, cordas e dois lutadores; melhor de 3 rondas de 60s, vitórias dos dois e duas barras de vida no HUD; sem armas de fogo, espectador nem GPS.',
    camera: { mode:'side', yaw:90, pitch:18, zoom:0.92 }, // v327 lateral afastada: dois lutadores+ringue inteiro
    palette: { sky:'#312e81', ground:'#44403c', accent:'#facc15', menu:'#7c3aed' },
    relevant: { ...base.relevant, health:true, score:true, weapons:false, ammo:false, spectator:false, stamina:true, teams:false, killFeed:false, coins:false, inventory:false, gps:false, minimap:false } };
  if (genre === 'horror' && !variant) return { ...base, // v332 variante manda; generico nao tapa cameras/casa
    layout: 'Casa/corredor escuro fechado: paredes e portas, 3 chaves escondidas, saída trancada, pilhas para a lanterna e monstro a patrulhar longe do spawn; sem gore nem armas por defeito.',
    camera: { mode:'behind', yaw:0, pitch:20, zoom:1.25 },
    palette: { sky:'#05070f', ground:'#1f2937', accent:'#facc15', menu:'#111827' },
    relevant: { ...base.relevant, health:true, score:true, stamina:true, nameplates:true, weapons:false, ammo:false, coins:false, teams:false, killFeed:false, minimap:false, gps:false, inventory:false } };
  if (genre === 'horror' && variant === 'horror-cameras') return { ...base, // v317 posto de câmaras
    layout: 'Posto de vigilância: monitores das 5 salas da casa (cozinha, corredor, biblioteca, quarto, entrada), câmaras nomeadas e monstro a andar entre salas em direção ao posto; flash de luz com bateria, sem gore nem armas.',
    camera: { mode:'behind', yaw:0, pitch:18, zoom:1.2 },
    palette: { sky:'#05070f', ground:'#111827', accent:'#38bdf8', menu:'#0f172a' },
    relevant: { ...base.relevant, health:true, score:true, stamina:false, nameplates:true, weapons:false, ammo:false, coins:false, teams:false, killFeed:false, minimap:false, gps:false, inventory:false } };
  if (genre === 'horror' && variant === 'horror-house') return { ...base, // v317 casa abandonada
    layout: 'Casa abandonada escura: divisões e móveis velhos, monstro escondido/disfarçado na parede, lanterna com bateria como defesa e porta de saída para fugir; sem gore nem armas.',
    camera: { mode:'behind', yaw:0, pitch:20, zoom:1.25 },
    palette: { sky:'#05070f', ground:'#292524', accent:'#f59e0b', menu:'#1c1917' },
    relevant: { ...base.relevant, health:true, score:true, stamina:true, nameplates:true, weapons:false, ammo:false, coins:false, teams:false, killFeed:false, minimap:false, gps:false, inventory:false } };
  if (genre === 'hide') return { ...base, // v317 esconde-esconde prop
    layout: 'Quarto/casa com objetos para te transformares (cadeira, vaso, caixa, candeeiro, planta, barril) e caçador NPC a procurar com visão limitada; HUD tempo e estado escondido/detetado, sem armas.',
    camera: { mode:'behind', yaw:0, pitch:24, zoom:1.45 },
    palette: { sky:'#17122e', ground:'#44403c', accent:'#facc15', menu:'#7c3aed' }, // v332 interior, nunca ceu azul diurno
    relevant: { ...base.relevant, health:false, score:true, stamina:true, nameplates:false, weapons:false, ammo:false, coins:false, teams:false, killFeed:false, minimap:false, gps:false, inventory:false } };
  if (genre === 'tower') return { ...base, // v316 tower defense
    layout: 'Mapa tower defense: caminho em S dos monstros até à base, portão de entrada, base com vidas e torres rápida/forte/gelo colocadas; HUD moedas/vidas/onda.',
    camera: { mode:'top', yaw:0, pitch:58, zoom:2.1 },
    palette: { sky:'#79b8ec', ground:'#4d7c0f', accent:'#f59e0b', menu:'#92400e' },
    relevant: { ...base.relevant, coins:true, score:true, health:true, nameplates:true, weapons:false, ammo:false, teams:false, killFeed:false, minimap:false, gps:false, inventory:false } };
  if (genre === 'puzzle') return { ...base,
    layout: 'Labirinto visto de topo com meta; sem vida/armas/HUD de combate.',
    camera: { mode:'top', yaw:0, pitch:64, zoom:1.9 },
    palette: { sky:'#c7d2fe', ground:'#64748b', accent:'#38bdf8', menu:'#4f46e5' },
    relevant: { ...base.relevant, health:false, nameplates:false } };
  return { ...base, layout: 'Exploração com objetivo e recompensas do pedido; sistemas de combate só se o pedido os trouxer.', // v290 sem etiqueta interna do ambiente
    relevant: { ...base.relevant, coins:/moeda|tesouro|loja/.test(t), missions:/missao|objetivo/.test(t), stamina:/correr|folego|subir/.test(t), minimap:/minimapa|mapa/.test(t), gps:/gps|objetivo/.test(t) } };
}
export function buildGameBlueprint(prompt: string, genre: string, environment: string, sources: BlueprintSource[] = []): GameBlueprint {
  const promptT = stripNegatedTerms(prompt); // v266 termos negados não ativam género/sistemas
  const pureGenre = pureGenreAsk(prompt); // v311 «futebol puro» nasce limpo à primeira, sem herdar híbrido anterior
  if (pureGenre) genre = pureGenre;
  const sig = blueprintSignature(prompt, genre);
  const previous = readAttempts().filter((a) => a.sig === sig);
  const learned = Array.from(new Set(previous.flatMap((a) => a.missing))).slice(0, 12);
  const fishing = /pesca|peixe|anzol|mergulho/.test(promptT);
  // v290: género claro no pedido nunca cai em aventura genérica só
  // porque a rota passou adventure (ex.: «cria shooter FPS…»).
  if (/esconde[- ]?esconde|prop hunt|transformar.*objeto|virar objeto/.test(promptT)) genre = 'hide'; // v317 antes de furtivo/terror
  else if (/tower defense|defesa da torre|defender a base/.test(promptT)) genre = 'tower'; // v316 antes de ondas/sobrevivência
  else if (/terror|horror|assombrad|lanterna|camaras da casa|vigiar as camaras|casa abandonada/.test(promptT)) genre = 'horror'; // v316+v317 antes de fps/monstro
  if (!genre || genre === 'adventure') {
    if (/shooter|\bfps\b|primeira pessoa|1a pessoa/.test(promptT)) genre = 'fps';
    else if (/cidade|mundo aberto|transito|peoes|semaforos?/.test(promptT) && !/kart|corrida|racing|pista/.test(promptT)) genre = 'city'; // v297 cidade viva
    else if (/kart|corrida|racing/.test(promptT)) genre = 'racing';
    else if (/plataforma|platformer/.test(promptT)) genre = 'platform';
    else if (/puzzle|labirinto/.test(promptT)) genre = 'puzzle';
    else if (/luta|fighting|ringue/.test(promptT)) genre = 'fighting';
    else if (fishing) genre = 'fishing';
  }
  if (/\bkart\b|corrida de karts?/.test(promptT)) genre = 'racing'; // v286 kart nunca adventure/generico
  if (/plataforma|platformer|saltar entre plataformas/.test(promptT)) genre = 'platform'; // v286 plataformas com cena propria
  // v288 Minecraft×futebol: primeira menção positiva manda; o negado já
  // saiu em promptT («Minecraft sem futebol» sandbox; «futebol sem
  // Minecraft» sports; «futebol estilo Minecraft» sports voxel).
  const mcAt = promptT.search(/minecraft|voxel|sandbox|blocos|construir mundo/);
  const footAt = promptT.search(/futebol|penaltis?|baliza|golo|guarda-redes|11 contra 11|11v11/);
  const sandboxFootball = !pureGenre && mcAt >= 0 && footAt >= 0; // v291 os dois positivos = híbrido; v311 puro nunca híbrido
  const shooterAskEarly = /tiros?|dispar\w*|shooter|fps|pistola|arma de fogo|inimigos? armados?/.test(promptT); // v292 positivo (negado já saiu)
  const tripleHybrid = sandboxFootball && shooterAskEarly; // v292 Minecraft+futebol+shooter
  const survivalWaves = genre !== 'tower' && genre !== 'horror' && !pureGenre && !sandboxFootball && !/subway|endless|comboio|metro/.test(promptT) && /sobrevivencia|ondas|vagas|zumbis|zombies/.test(promptT) && (genre === 'fps' || genre === 'survival' || shooterAskEarly); // v295 sobrevivência com tiros = ondas, não FPS renomeado
  const sandbox = pureGenre ? pureGenre === 'sandbox' : mcAt >= 0;
  if (pureGenre) genre = pureGenre;
  else if (genre === 'tower' || genre === 'horror' || genre === 'hide') { /* v316+v317 género próprio manda */ }
  else if (sandbox) genre = 'sandbox';
  else if (footAt >= 0) genre = 'sports';
  if (survivalWaves && genre !== 'fps') genre = 'survival'; // v295
  const variant = genre === 'horror' && /camara|camera|vigiar|vigilancia|posto de|monitor/.test(promptT) ? 'horror-cameras' // v317
    : genre === 'horror' && /casa abandonada|abandonada|disfarcad|escondido na parede|na parede|fugir de casa|sair de casa/.test(promptT) ? 'horror-house' // v317
    : survivalWaves ? 'survival-waves' : tripleHybrid ? 'sandbox-football-shooter'
    : genre === 'sports' && /penaltis?|livre direto|bola parada/.test(promptT) ? 'penalty'
    : genre === 'sports' && /11 contra 11|11v11|onze contra onze|equipas completas|duas equipas de 11/.test(promptT) ? 'full11'
    : sandboxFootball ? 'sandbox-football'
    : sandbox ? (/castelo/.test(promptT) && /monstros?|zombies?|zumbis?|creepers?/.test(promptT) ? 'sandbox-castle-monsters' : /castelo/.test(promptT) ? 'sandbox-castle' : /monstros?|zombies?|zumbis?|creepers?/.test(promptT) ? 'sandbox-monsters' : 'sandbox-voxel') : undefined; // v290 castelo não vira casa
  const endless = pureGenre ? pureGenre === 'endless' : genre === 'endless' || /subway|endless|comboio|metro/.test(promptT);
  // v261 híbrido: Subway/endless E tiros no mesmo pedido não se anulam.
  // «sem armas/tiros» continua a ser Subway puro.
  const shooterAsk = /tiros?|dispar\w*|shooter|fps|pistola|arma de fogo|inimigos? armados?/.test(promptT); // v266 promptT já sem negações («sem pistola» = Subway puro)
  const hybrid = !pureGenre && endless && (shooterAsk || genre === 'fps'); // v311 puro sem híbrido
  const sceneKind = hybrid ? 'endless-metro-shooter' : endless ? 'endless-metro' : fishing && !sandbox ? 'fishing' : sandbox ? 'sandbox-voxel' : genre || 'adventure';
  // v293: FPS/sobrevivência NUNCA herda o ambiente do projeto anterior
  // (planície/floresta/ilha/cidade) — o mapa do género é a arena fechada.
  const env: WorldEnvironment = endless || genre === 'city' ? 'city' : fishing && !sandbox ? 'island' // v297
    : (genre === 'fps' || genre === 'survival' || genre === 'fighting' || genre === 'horror' || genre === 'hide') && !sandbox ? 'arena' // v295 ringue/arena planos, sem ambiente herdado
    : (genre === 'sports' || genre === 'platform' || genre === 'puzzle' || genre === 'tower') && !sandbox ? 'plains' // v295 campo/plataformas/labirinto nunca «ilha/lago» herdado
    : sandbox && !ENVS.includes(environment as WorldEnvironment) ? 'plains'
    : ENVS.includes(environment as WorldEnvironment) ? environment as WorldEnvironment : 'plains';
  const systems: BlueprintSystem[] = [
    { id: 'movimento', name: 'Movimento e câmara', trigger: 'input', variable: 'distancia_m', delta: 0, created: false, description: 'Controlos do género + câmara do blueprint, sem ir debaixo do terreno.' },
    { id: 'objetivo', name: 'Objetivo e vitória', trigger: 'score', variable: 'objetivo_progresso', delta: 0, created: false, description: 'Progresso do objetivo principal do blueprint.' },
  ];
  const variables: Record<string, number> = { objetivo_progresso: 0, distancia_m: 0 };
  const missing: string[] = [];
  for (const [re, id, name, variable, initial] of MECHANICS) {
    if (!re.test(promptT) || systems.some((s) => s.id === id)) continue;
    const created = !KNOWN.has(id);
    const trigger = id === 'comboios-faixas' || id === 'oxigenio' || id === 'ciclo-dia-noite' ? 'timer' : 'interact';
    const delta = id === 'comboios-faixas' ? 6 : id === 'oxigenio' ? -2 : id === 'magia-mana' || id === 'combustivel' ? -1 : 1;
    systems.push({ id, name, trigger, variable, delta, created, description: created ? `Sistema criado do zero para este jogo: variável ${variable}, entidade própria e regra segura.` : 'Sistema já existente na aba Jogo 3D.' });
    variables[variable] = initial;
    if (created) missing.push(name);
  }
  if (fishing && !systems.some((s) => s.id === 'pesca')) {
    systems.push({ id:'pesca', name:'Pesca e captura', trigger:'interact', variable:'peixes', delta:1, created:true, description:'Interagir junto à água/cais apanha peixe e soma peixes.' });
    variables.peixes = 0; missing.push('Pesca e captura');
  }
  if (hybrid && !systems.some((s) => s.id === 'tiros-hibrido')) {
    systems.push({ id:'tiros-hibrido', name:'Tiros enquanto corres', trigger:'interact', variable:'inimigos_abatidos', delta:1, created:false, description:'X/J dispara para a frente na faixa; munições/recarregar ligados, sem inventário.' });
    variables.inimigos_abatidos = 0; variables.municoes = 12;
  }
  if (tripleHybrid && !systems.some((s) => s.id === 'tiros-arena')) { // v292 shooter do triplo como sistema próprio
    systems.push({ id:'tiros-arena', name:'Shooter: pistola, munições e arena', trigger:'interact', variable:'inimigos_abatidos', delta:1, created:false, description:'F/RT dispara (X continua a chutar); munições/recarregar, cobertura e inimigos só na arena, longe do spawn.' });
    variables.inimigos_abatidos = 0; variables.municoes = 12;
  }
  if (variant === 'survival-waves') { // v295 sistema de ondas próprio e visível
    if (!systems.some((s) => s.id === 'ondas-sobrevivencia')) systems.push({ id:'ondas-sobrevivencia', name:'Ondas de sobrevivência', trigger:'interact', variable:'onda', delta:1, created:false, description:'Derrotar todos os inimigos da onda avança a onda (contador no HUD), repõe inimigos mais resistentes pelo portão e reabastece munições/vida entre ondas.' });
    variables.onda = 1; variables.inimigos_restantes = 3; variables.inimigos_abatidos = 0; variables.municoes = 12;
  }
  if (genre === 'racing') { variables.voltas = 0; variables.checkpoints = 0; }
  if (genre === 'fighting') { // v311 rondas melhor de 3, 60s/ronda
    if (!systems.some((s) => s.id === 'rondas-luta')) systems.push({ id:'rondas-luta', name:'Rondas de luta (melhor de 3)', trigger:'timer', variable:'ronda', delta:1, created:false, description:'Ronda 1/3 no HUD com vitórias dos dois e duas barras de vida; 60s por ronda, fim por KO ou por mais vida no tempo; quem ganhar 2 rondas vence.' });
    variables.ronda = 1; variables.vitorias_jogador = 0; variables.vitorias_rival = 0; variables.tempo_ronda = 60;
    delete variables.onda; delete variables.municoes; delete variables.golos;
  }
  if (genre === 'horror') { // v316 lanterna/chaves/monstro
    if (!systems.some((x) => x.id === 'terror-lanterna')) systems.push({ id:'terror-lanterna', name:'Terror: lanterna, chaves e monstro', trigger:'interact', variable:'chaves', delta:1, created:false, description:'Lanterna com bateria que gasta, 3 chaves para recolher, monstro que patrulha e persegue; escapar vence, ser apanhado perde.' });
    variables.chaves = 0; variables.chaves_total = 3; variables.bateria = 100; variables.sanidade = 100;
    delete variables.municoes; delete variables.onda; delete variables.golos;
  }
  if (genre === 'horror' && variant === 'horror-cameras') { // v317 câmaras/flash
    if (!systems.some((x) => x.id === 'terror-camaras')) systems.push({ id:'terror-camaras', name:'Terror: posto de câmaras e flash de luz', trigger:'interact', variable:'flashes_certos', delta:1, created:false, description:'Alternar câmaras das salas, monstro avança entre salas; flash na sala certa faz recuar, 3 acertos e foge; chegar ao posto apanha-te de surpresa.' });
    variables.flashes_certos = 0; variables.bateria = 100; variables.camara_atual = 1; delete variables.chaves;
  }
  if (genre === 'horror' && variant === 'horror-house') { // v317 monstro na parede
    if (!systems.some((x) => x.id === 'terror-casa')) systems.push({ id:'terror-casa', name:'Terror: casa abandonada e monstro na parede', trigger:'interact', variable:'sustos', delta:1, created:false, description:'Monstro disfarçado na parede salta se passares perto sem luz; luz apontada atordoa; objetivo sair/fugir da casa.' });
    variables.sustos = 0; variables.bateria = 100; delete variables.chaves;
  }
  if (genre === 'hide') { // v317 esconde-esconde prop
    if (!systems.some((x) => x.id === 'esconde-esconde')) systems.push({ id:'esconde-esconde', name:'Esconde-esconde: transformar em objeto', trigger:'interact', variable:'tempo_escondido', delta:1, created:false, description:'Tocar num objeto transforma-te nele (forma/cor); caçador com visão limitada procura; sobreviver ao tempo vence, trocar de objeto tem recarga.' });
    variables.tempo_escondido = 0; variables.tempo_restante = 90; variables.detetado = 0;
    delete variables.municoes; delete variables.onda; delete variables.golos;
  }
  if (genre === 'tower') { // v316 torres/ondas/base
    if (!systems.some((x) => x.id === 'tower-defense')) systems.push({ id:'tower-defense', name:'Tower defense: torres, ondas e base', trigger:'interact', variable:'onda', delta:1, created:false, description:'Colocar/melhorar/vender torres rápida/forte/gelo com moedas; monstros seguem o caminho em ondas crescentes; cada um que passa tira vida à base.' });
    variables.moedas = 150; variables.vidas_base = 10; variables.onda = 1; variables.ondas_total = 5; variables.monstros_restantes = 6;
    delete variables.municoes; delete variables.golos;
  }
  if (sandbox) { variables.blocos = 12; variables.blocos_colocados = 0; if (sandboxFootball) variables.golos = 0; else delete variables.golos; if (!tripleHybrid) { delete variables.municoes; delete variables.inimigos_abatidos; } } // v292 triplo conta blocos+golos+abates
  if (variant === 'penalty') { variables.golos = 0; variables.tentativas = 0; }
  if (genre === 'platform') { variables.checkpoints = 0; variables.estrelas = 0; }
  const custom = promptT.match(/\b(?:sistema|mecanica|regra) de ([a-z0-9 ]{3,28})/);
  const customName = custom?.[1].trim().split(/\b(?:com|e|para|endless|runner|jogo)\b/)[0].trim();
  if (custom && customName && !systems.some((s) => normText(s.name).includes(customName) || s.variable.includes(slug(customName).replace(/-/g, '_')))) {
    const name = customName; const variable = slug(name).replace(/-/g, '_');
    systems.push({ id: `custom-${slug(name)}`, name: `Sistema de ${name}`, trigger: 'interact', variable, delta: 1, created: true, description: `Variável ${variable} criada do zero; interagir faz avançar e o HUD/Estúdio mostram o valor.` });
    variables[variable] = 0; missing.push(`Sistema de ${name}`);
  }
  for (const name of learned) if (!missing.includes(name)) missing.push(name);
  const entities: BlueprintEntity[] = endless
    ? [{id:'jogador',name:hybrid?'Corredor armado':'Corredor',components:['position','velocity','health','input']},{id:'comboios',name:'Comboios',components:['position','obstacle']},{id:'carris',name:'Carris e travessas',components:['position']},{id:'moedas',name:'Moedas',components:['position','collectible']},{id:'barreiras',name:'Barreiras/barras',components:['position','obstacle']},{id:'paredes-tunel',name:'Paredes laterais e arcos do túnel (mapa fechado)',components:['position','obstacle']},
       ...(hybrid?[{id:'inimigos',name:'Inimigos nas faixas',components:['position','health','obstacle']},{id:'arma',name:'Pistola e munições',components:['custom']}]:[])]
    : fishing
      ? [{id:'jogador',name:'Pescador',components:['position','velocity','input']},{id:'cais',name:'Cais',components:['position','obstacle']},{id:'barco',name:'Barco',components:['position']},{id:'peixes',name:'Peixes',components:['position','collectible']},{id:'cana',name:'Cana e bóia',components:['position','custom']}]
      : sandbox
        ? [{id:'jogador',name:'Construtor voxel',components:['position','velocity','health','input']},{id:'blocos',name:'Blocos terra/relva/pedra/madeira',components:['position','obstacle']},{id:'base',name:/castelo/.test(promptT)?'Castelo de pedra (muralhas, torres, porta e telhados)':'Base completa (chão, paredes, porta e telhado)',components:['position','obstacle']},{id:'crafting',name:'Mesa de crafting e baú',components:['position','custom']},{id:'arvores',name:'Árvores voxel',components:['position']},...(/monstro|zombie|zumbi|creeper/.test(promptT)?[{id:'monstros',name:'Monstro voxel',components:['position','health','obstacle']}]:[]),...(sandboxFootball?[{id:'campo',name:'Campo de futebol voxel com linhas',components:['position']},{id:'bola',name:'Bola de futebol',components:['position','velocity']},{id:'balizas',name:'Duas balizas com redes',components:['position','obstacle']},{id:'equipas',name:'Companheiros, adversários e guarda-redes',components:['position','velocity']},{id:'placar',name:'Placar do campo',components:['custom']}]:[]),...(tripleHybrid?[{id:'arena',name:'Arena shooter com cobertura',components:['position','obstacle']},{id:'inimigos-shooter',name:'Inimigos shooter da arena',components:['position','health','obstacle']},{id:'arma',name:'Pistola, mira e munições',components:['custom']}]:[])] // v292 entidades dos três
      : variant === 'penalty'
        ? [{id:'jogador',name:'Marcador do penálti',components:['position','velocity','input']},{id:'bola',name:'Bola na marca de penálti',components:['position','velocity']},{id:'baliza',name:'Baliza com rede',components:['position','obstacle']},{id:'gr',name:'Guarda-redes',components:['position','health']}]
      : variant === 'full11'
        ? [{id:'jogador',name:'Tu (equipa azul)',components:['position','velocity','input']},{id:'equipa-azul',name:'Tua equipa: 9 companheiros + guarda-redes',components:['position','velocity']},{id:'equipa-vermelha',name:'Equipa adversária: 10 jogadores + guarda-redes',components:['position','velocity']},{id:'bola',name:'Bola no centro',components:['position','velocity']},{id:'balizas',name:'Duas balizas com redes',components:['position','obstacle']},{id:'campo',name:'Campo completo com linhas e bandeiras',components:['position']}] // v290 22 jogadores nas entidades
      : genre === 'sports'
        ? [{id:'jogador',name:'Tu (equipa azul)',components:['position','velocity','input']},{id:'equipa-azul',name:'Tua equipa: 3 companheiros + guarda-redes',components:['position','velocity']},{id:'equipa-vermelha',name:'Equipa adversária: 4 jogadores + guarda-redes',components:['position','velocity']},{id:'bola',name:'Bola junto ao centro',components:['position','velocity']},{id:'balizas',name:'Duas balizas com redes',components:['position','obstacle']},{id:'campo',name:'Campo com linhas e bandeiras',components:['position']}] // v290 5 contra 5 equilibrado
      : genre === 'city' // v297 entidades = objetos reais da cena
        ? [{id:'jogador',name:'Morador da cidade',components:['position','velocity','health','input']},{id:'ruas',name:'Ruas em grelha com passadeiras e passeios',components:['position']},{id:'lojas',name:'Prédios e lojas nomeadas',components:['position','obstacle']},{id:'semaforos',name:'Semáforos funcionais por eixo',components:['position','custom']},{id:'carros-npc',name:'Carros NPC em rotas (param no vermelho)',components:['position','velocity']},{id:'peoes',name:'Peões nos passeios',components:['position','velocity']},{id:'carro-jogador',name:'O teu carro (entrar/sair e conduzir)',components:['position','velocity']},{id:'comboio',name:'Comboio elevado decorativo',components:['position']}]
      : genre === 'racing'
        ? [{id:'jogador',name:'Piloto kart',components:['position','velocity','input']},{id:'pista',name:'Pista fechada',components:['position','obstacle']},{id:'karts',name:'Karts rivais',components:['position','velocity']},{id:'checkpoints',name:'Checkpoints e voltas',components:['position','custom']},{id:'meta',name:'Meta',components:['position','collectible']}]
      : genre === 'fps' || genre === 'survival'
        ? [{id:'jogador',name:'Jogador (1ª pessoa)',components:['position','velocity','health','input']},{id:'arena',name:'Arena fechada (chão de betão e 4 paredes)',components:['position','obstacle']},{id:'spawn',name:'Spawn do jogador',components:['position']},{id:'inimigos',name:variant==='survival-waves'?'Inimigos da onda 1 (repõem a cada onda)':'Inimigos da arena',components:['position','health','obstacle']},{id:'cobertura',name:'Coberturas da arena',components:['position','obstacle']},{id:'municoes',name:variant==='survival-waves'?'Reabastecimento entre ondas (munições e vida)':'Caixa de munições e kit de vida',components:['position','collectible']},{id:'arma',name:'Arma, mira e munições',components:['custom']},...(variant==='survival-waves'?[{id:'ondas',name:'Ondas: contador de onda e inimigos restantes no HUD',components:['custom']},{id:'portao',name:'Portão de entrada das ondas',components:['position','obstacle']}]:[])] // v293+v295 entidades = objetos reais
      : genre === 'fighting' // v311 entidades = ringue + 2 lutadores + rondas
        ? [{id:'jogador',name:'Tu (lutador)',components:['position','velocity','health','input']},{id:'rival',name:'Rival',components:['position','health','obstacle']},{id:'ringue',name:'Ringue com lona e cordas',components:['position','obstacle']},{id:'rondas',name:'Rondas melhor de 3: Ronda 1/3, vitórias e 60s no HUD',components:['custom']}]
      : genre === 'horror' // v316 entidades = cena real
        ? variant === 'horror-cameras'
          ? [{id:'jogador',name:'Vigia no posto de câmaras',components:['position','health','input']},{id:'monitores',name:'Monitores das 5 salas',components:['position','custom']},{id:'camaras',name:'Câmaras da cozinha, corredor, biblioteca, quarto e entrada',components:['position','custom']},{id:'monstro',name:'Monstro entre salas',components:['position','health','velocity']},{id:'flash',name:'Flash de luz com bateria',components:['custom']}]
          : variant === 'horror-house'
          ? [{id:'jogador',name:'Sobrevivente com lanterna',components:['position','velocity','health','input']},{id:'casa',name:'Casa abandonada (divisões e móveis velhos)',components:['position','obstacle']},{id:'monstro-parede',name:'Monstro escondido na parede',components:['position','health','obstacle']},{id:'saida',name:'Porta de saída para fugir',components:['position','obstacle']},{id:'lanterna',name:'Lanterna com bateria (luz atordoa)',components:['custom']}]
          : [{id:'jogador',name:'Sobrevivente com lanterna',components:['position','velocity','health','input']},{id:'casa',name:'Casa escura (paredes e portas)',components:['position','obstacle']},{id:'chaves',name:'3 chaves escondidas',components:['position','collectible']},{id:'saida',name:'Saída trancada',components:['position','obstacle']},{id:'monstro',name:'Monstro que patrulha e persegue',components:['position','health','obstacle']},{id:'lanterna',name:'Lanterna com bateria',components:['custom']}]
      : genre === 'hide' // v317 entidades = objetos reais + caçador
        ? [{id:'jogador',name:'Tu (transformado em objeto)',components:['position','velocity','input']},{id:'objetos',name:'Objetos para te transformares (cadeira, vaso, caixa, candeeiro, planta, barril)',components:['position','obstacle']},{id:'cacador',name:'Caçador que procura',components:['position','velocity','health']},{id:'tempo',name:'Tempo para sobreviver e estado escondido/detetado no HUD',components:['custom']}]
      : genre === 'tower' // v316 entidades = cena real
        ? [{id:'jogador',name:'Comandante das torres',components:['position','input']},{id:'caminho',name:'Caminho em S dos monstros',components:['position']},{id:'base',name:'Base com vidas',components:['position','health']},{id:'torres',name:'Torres rápida, forte e de gelo',components:['position','custom']},{id:'monstros',name:'Monstros da onda 1',components:['position','health','velocity']},{id:'portao',name:'Portão de entrada dos monstros',components:['position','obstacle']}]
      : genre === 'platform'
        ? [{id:'jogador',name:'Saltador',components:['position','velocity','health','input']},{id:'plataformas',name:'Plataformas e vãos',components:['position','obstacle']},{id:'checkpoint',name:'Checkpoint',components:['position','custom']},{id:'estrelas',name:'Moedas/estrelas',components:['position','collectible']},{id:'meta',name:'Bandeira/meta',components:['position','collectible']}]
      : [{ id: 'jogador', name: 'Jogador', components: ['position','velocity','health','input'] },
         { id: 'objetivo', name: 'Objetivo', components: ['position','collectible'] },
         { id: 'obstaculo', name: 'Obstáculo/desafio', components: ['position','obstacle','health'] },
         ...systems.filter((s) => s.created).map((s) => ({ id: `sistema-${s.id}`, name: s.name, components: ['position','custom'] }))];
  const pres = presentationFor(sceneKind, genre, env, promptT, variant);
  // v314 pedido explícito manda sempre: «sem vida/corações/árvores/
  // munições» desliga mesmo que o género/defaults aprendidos liguem.
  {
    const raw = normText(prompt);
    const rel = pres.relevant as Record<string, boolean>;
    if (/sem vida|sem coracoes|sem barra de vida|nada de vida/.test(raw)) rel.health = false;
    if (/sem municoes|sem balas/.test(raw)) { rel.ammo = false; rel.weapons = false; }
    if (/sem moedas/.test(raw)) rel.coins = false;
    if (/sem minimapa/.test(raw)) rel.minimap = false;
    if (/sem gps/.test(raw)) rel.gps = false;
  }
  const built: GameBlueprint = {
    version: gameBlueprintEcsVersion,
    title: hybrid ? 'Metro Infinito: Tiros' : endless ? 'Metro Infinito' : fishing && !sandbox ? 'Pesca na margem' : sandbox ? (variant === 'sandbox-football-shooter' ? 'Minecraft + Futebol + Shooter (híbrido triplo)' : variant === 'sandbox-football' ? 'Minecraft + Futebol (híbrido)' : /castelo/.test(promptT) ? 'Sandbox voxel com castelo' : /monstro|zombie|zumbi|creeper/.test(promptT) ? 'Sandbox voxel com monstros' : 'Sandbox voxel (estilo Minecraft)') : variant === 'penalty' ? 'Penáltis 3D' : variant === 'full11' ? 'Futebol 11 contra 11' : genre === 'sports' ? 'Futebol 3D' : genre === 'racing' ? (/kart/.test(promptT)?'Kart 3D':'Corrida 3D') : genre === 'city' ? 'Cidade Viva 3D' : genre === 'platform' ? 'Plataformas 3D' : variant === 'survival-waves' ? 'Sobrevivência FPS — ondas' : genre === 'fps' ? 'Shooter FPS' : genre === 'survival' ? 'Sobrevivência' : genre === 'puzzle' ? 'Puzzle / labirinto' : genre === 'fighting' ? 'Luta 3D' : genre === 'hide' ? 'Esconde-Esconde — Virar Objeto' : variant === 'horror-cameras' ? 'Terror — Posto de Câmaras' : variant === 'horror-house' ? 'Terror — Casa Abandonada' : genre === 'horror' ? 'Terror — Escapar no Escuro' : genre === 'tower' ? 'Tower Defense — Defender a Base' : 'Aventura 3D', // v290 título PT, sem género interno
    genre: endless ? 'endless' : fishing && !sandbox ? 'fishing' : genre || 'adventure', environment: env, variant, // v274 pesca nao herda adventure; v288 variant
    objective: hybrid ? 'Corre nas 3 vias entre comboios, apanha moedas e dispara (X/J) nos inimigos das faixas; recarrega quando precisares.' : endless ? 'Corre nas 3 vias: muda de faixa, salta barreiras, agacha nas barras e apanha moedas entre comboios.'
      : fishing ? 'Pesca no cais: lança a cana (X), espera a bóia mexer e recolhe (Y) quando o peixe morde; contador de peixes no HUD.'
      : sandbox ? (variant === 'sandbox-football-shooter' ? 'Híbrido triplo: constrói com blocos (A colocar, B remover), joga futebol no campo (Y passar, X chutar, golos antes do apito) e dispara nos inimigos da arena (F/RT, L recarregar).' : variant === 'sandbox-football' ? 'Híbrido Minecraft + futebol: constrói com blocos (A colocar, B remover) e joga no campo ao lado — passa (Y), chuta (X), marca golos antes do apito; placar ligado.' : /castelo/.test(promptT) ? 'Sandbox voxel com castelo: explora as muralhas/torres, recolhe blocos e constrói (colocar A, remover X, usar Y).' : 'Sandbox voxel: explora, recolhe blocos e constrói a tua base completa (colocar A, remover X, usar Y); monstros só se pedires.')
      : variant === 'penalty' ? 'Penáltis: aponta e remata (X) da marca de penálti; o guarda-redes tenta defender e cada golo conta.'
      : variant === 'full11' ? 'Futebol 11 contra 11: duas equipas completas jogam entre si; passa (Y), remata (X) e marca golos antes do apito final.'
      : genre === 'sports' ? 'Futebol: corre com a bola, passa aos companheiros (Y), remata à baliza (X) e marca golos antes do fim do tempo; guarda-redes e adversários defendem.'
      : genre === 'city' ? 'Cidade viva: anda pelos passeios, entra no teu carro (Y) e conduz pelas ruas; os carros NPC param nos semáforos vermelhos e travam por peões, e os peões andam nos passeios. Explora as lojas nomeadas.' // v297
      : genre === 'racing' ? 'Kart/corrida: acelera, curva sem sair da pista, passa checkpoints e completa as voltas no melhor tempo.'
      : genre === 'platform' ? 'Plataformas: corre, salta os vãos, apanha moedas/estrelas, ativa o checkpoint e chega à bandeira.'
      : variant === 'survival-waves' ? 'Sobrevivência por ondas: derrota os 3 inimigos da onda 1; a onda seguinte entra pelo portão mais resistente, o contador de onda sobe no HUD e munições/vida reabastecem entre ondas. Sobrevive o máximo de ondas.'
      : genre === 'fps' ? 'Shooter FPS: move-te pela arena, usa cobertura, mira e dispara nos inimigos; recarrega quando precisares.'
      : genre === 'hide' ? 'Esconde-esconde: toca num objeto para te transformares nele (cadeira, vaso, caixa…), fica quieto e sobrevive 90s sem o caçador te apanhar; trocar de objeto tem recarga.'
      : variant === 'horror-cameras' ? 'Terror nas câmaras: alterna as câmaras das salas, encontra o monstro e aponta o flash de luz (Y) na sala certa para ele recuar — 3 acertos e foge. Se chegar ao posto, és apanhado de surpresa.'
      : variant === 'horror-house' ? 'Casa abandonada: explora com a lanterna e foge pela saída; o monstro escondido na parede salta se passares perto sem luz apontada — aponta a luz para o atordoar.'
      : genre === 'horror' ? 'Terror: explora a casa escura com a lanterna (Y liga/desliga, bateria gasta), recolhe as 3 chaves escondidas, foge ou esconde-te do monstro que patrulha e persegue, e escapa pela saída. Ser apanhado perde.'
      : genre === 'tower' ? 'Tower defense: coloca torres rápida/forte/gelo junto ao caminho em S (custam moedas), melhora ou vende, e impede os monstros das 5 ondas de chegar à base. Cada monstro que passa tira 1 vida à base.'
      : genre === 'fighting' ? 'Luta 1 contra 1: melhor de 3 rondas de 60s — soco (X), pontapé (Y), defende e ganha 2 rondas por KO ou por mais vida no tempo.'
      : 'Cumpre o objetivo deste jogo e avança só os sistemas que ele tem.',
    entities, systems: systems.slice(0, 16), variables,
    missingSystems: Array.from(new Set(missing)).slice(0, 12),
    sources: validateGamePlan(prompt, sources).sources.filter((s) => sources.some((x) => x.url === s.url)).map((s) => sources.find((x) => x.url === s.url)!).filter((s, i, all) => /^https?:\/\//.test(s.url) && all.findIndex((x) => x.url.replace(/\/$/,'') === s.url.replace(/\/$/,'') || (normText(x.title) === normText(s.title) && x.origin === s.origin)) === i).slice(0, 6).map((s) => ({ ...s, imageUrl: /^https:\/\//.test(s.imageUrl || '') ? s.imageUrl : undefined })),
    attempt: previous.length + 1, learnedFromPrevious: learned, originPrompt: String(prompt||'').slice(0,240), // v321 seed: [...promptT].reduce((a,c)=>a+c.charCodeAt(0)*7,0) % 997, // v295 disposição da arena varia com o pedido
    ...pres,
  };
  const withDefaults = applyLearnedDefaults(built); // v305 Fixe anterior manda nos defaults do género
  return { ...withDefaults.bp, defaultsNote: withDefaults.note || undefined };
}
export function simulateBlueprintEcs(bp: GameBlueprint): { ok: boolean; entities: number; variables: Record<string, number>; detail: string } {
  const world = new World<EcsEntity>();
  bp.entities.forEach((e, i) => world.add({
    id: e.id, name: e.name, position: { x: i * 2, z: -i },
    ...(e.components.includes('velocity') ? { velocity: { x: 0, z: -1 } } : {}),
    ...(e.components.includes('health') ? { health: { current: 100 } } : {}),
    ...(e.components.includes('collectible') ? { collectible: true as const } : {}),
    ...(e.components.includes('obstacle') ? { obstacle: true as const } : {}),
    ...(e.components.includes('custom') ? { custom: { ...bp.variables } } : {}),
  }));
  const moving = world.with('position', 'velocity');
  for (let tick = 0; tick < 30; tick++) for (const e of moving) { e.position.x += e.velocity.x / 30; e.position.z += e.velocity.z / 30; }
  const variables = { ...bp.variables };
  for (const s of bp.systems) variables[s.variable] = (variables[s.variable] || 0) + s.delta;
  const ok = world.entities.length >= 3 && moving.entities.length >= 1 && Object.values(variables).every(Number.isFinite)
    && !!bp.camera && !!bp.palette && !!bp.relevant;
  return { ok, entities: world.entities.length, variables, detail: `Simulação verificada: ${world.entities.length} grupos de entidades, ${bp.systems.length} sistemas e ${Object.keys(variables).length} variáveis; câmara ${bp.camera.mode === 'first' ? '1ª pessoa' : bp.camera.mode === 'side' ? 'lateral' : bp.camera.mode === 'top' ? 'de topo' : 'atrás do jogador'}.` }; // v290 sem etiquetas internas
}
function obj(kind: Object3D['kind'], name: string, color: string, p: Partial<Object3D>): Object3D {
  const o = makeObject3D(kind, name, color);
  return { ...o, collection: 'Blueprint · Cena', role: 'prop', animation: 'none', ...p };
}
function uniqueObjectNames(objects: Object3D[]): Object3D[] {
  // v290: painel/outliner legível — nomes repetidos ganham número
  // (Bandeira de canto 1..4, Tronco voxel 1..3, Junco 1..5…).
  const seen = new Map<string, number>(); const totals = new Map<string, number>();
  for (const o of objects) totals.set(o.name, (totals.get(o.name) || 0) + 1);
  return objects.map((o) => {
    if ((totals.get(o.name) || 0) < 2) return o;
    const n = (seen.get(o.name) || 0) + 1; seen.set(o.name, n);
    return { ...o, name: `${o.name} ${n}` };
  });
}
/** v293 objetos reais da arena FPS fechada (chão, 4 paredes, spawn,
 * coberturas, munições/vida, alvo e inimigos longe do spawn). O híbrido
 * visual+código reutiliza isto para construir a arena num clique quando
 * um projeto FPS antigo ainda está sobre terreno genérico. */
export function fpsArenaObjects(seed = 0, survival = false): Object3D[] { // v295 seed varia coberturas/inimigos; sobrevivência ganha portão+reabastecimento
  const layout = Math.abs(seed) % 3; // 3 disposições: mesmo género, molde não idêntico
  const coverShift = layout === 1 ? 1.6 : layout === 2 ? -1.6 : 0;
  const foeShift = layout === 1 ? -1.8 : layout === 2 ? 1.8 : 0;
  const out: Object3D[] = [];
  out.push(obj('cube', 'Chão da arena FPS', '#475569', { x:0, y:-1.0, z:-7, sx:18, sy:0.1, sz:24, material:'stone', objective:'Chão de betão da arena fechada — sem relva, árvores nem água' }));
  out.push(obj('cube', 'Linha central da arena', '#f8fafc', { x:0, y:-0.94, z:-7, sx:16, sy:0.04, sz:0.22, emissive:0.3, objective:'Linha central da arena' }));
  out.push(obj('cube', 'Parede fundo da arena', '#334155', { x:0, y:0.65, z:-19, sx:18.6, sy:3.4, sz:0.6, material:'stone', objective:'Parede da arena fechada — bloqueia tiros e saída' }));
  out.push(obj('cube', 'Parede trás do spawn da arena', '#334155', { x:0, y:0.65, z:5, sx:18.6, sy:3.4, sz:0.6, material:'stone', objective:'Parede atrás do spawn — arena fechada' }));
  out.push(obj('cube', 'Parede esquerda da arena', '#3f4c63', { x:-9, y:0.65, z:-7, sx:0.6, sy:3.4, sz:24.6, material:'stone', objective:'Parede lateral da arena fechada' }));
  out.push(obj('cube', 'Parede direita da arena', '#3f4c63', { x:9, y:0.65, z:-7, sx:0.6, sy:3.4, sz:24.6, material:'stone', objective:'Parede lateral da arena fechada' }));
  for (const [x, z] of [[-9,-19],[9,-19],[-9,5],[9,5]] as const)
    out.push(obj('cube', 'Canto reforçado da arena', '#1e293b', { x, y:0.85, z, sx:1.1, sy:3.8, sz:1.1, material:'metal', metallic:0.4, objective:'Canto reforçado da arena' }));
  out.push(obj('cylinder', 'Spawn do jogador', '#22c55e', { x:0, y:-0.93, z:0, sx:2.2, sy:0.07, sz:2.2, emissive:0.55, objective:'Nasces aqui, longe dos inimigos, com graça de spawn' }));
  out.push(obj('cube', 'Cobertura esquerda da arena', '#64748b', { x:-3.2 + coverShift, y:-0.35, z:-4.5, sx:2.6, sy:1.4, sz:0.7, material:'stone', objective:'Cobertura: bloqueia tiros' }));
  out.push(obj('cube', 'Cobertura direita da arena', '#64748b', { x:3.2 - coverShift, y:-0.35, z:-5.5, sx:2.6, sy:1.4, sz:0.7, material:'stone', objective:'Cobertura: bloqueia tiros' }));
  out.push(obj('cube', 'Cobertura central da arena', '#7488a3', { x:coverShift, y:-0.35, z:-8.5, sx:3.2, sy:1.4, sz:0.7, material:'stone', objective:'Cobertura central: avança por aqui' }));
  out.push(obj('cube', 'Cobertura fundo da arena', '#64748b', { x:-4.6, y:-0.35, z:-13, sx:2.6, sy:1.4, sz:0.7, material:'stone', objective:'Cobertura do fundo, perto dos inimigos' }));
  out.push(obj('cube', 'Cobertura alta da arena', '#7488a3', { x:5.2, y:0.05, z:-11, sx:1.6, sy:2.2, sz:1.6, material:'stone', objective:'Bloco alto: esconde-te atrás dele' }));
  out.push(obj('cube', 'Caixa de munições da arena', '#166534', { role:'item', collection:'Blueprint · Munições', x:2.4, y:-0.55, z:-1.6, sx:0.65, sy:0.55, sz:0.65, material:'metal', emissive:0.35, objective:'Munições: recarrega (L/R) e continua' }));
  out.push(obj('cube', 'Kit de vida da arena', '#dc2626', { role:'item', collection:'Blueprint · Vida', x:-2.4, y:-0.55, z:-1.6, sx:0.6, sy:0.5, sz:0.6, emissive:0.35, objective:'Kit de vida da arena' }));
  out.push(obj('cube', 'Alvo da arena FPS', '#dc2626', { x:0, y:0.35, z:-18.2, sx:1.2, sy:1.7, sz:0.25, emissive:0.3, objective:'Alvo de treino no fundo da arena' }));
  // v283 spawn shooter: inimigos visíveis à frente mas FORA do alcance de
  // tiro inicial — antes disparavam no spawn e matavam sem jogar.
  out.push(obj('character', 'Guarda inimigo', '#ef4444', { role:'enemy', x:0, y:0, z:-11.5, ry:0, animation:'walk', behavior:'patrol', objective:'À frente: patrulha e persegue' }));
  out.push(obj('character', 'Inimigo esquerda', '#f97316', { role:'enemy', x:-4.2 + foeShift, y:0, z:-14.5, ry:-16, animation:'walk', behavior:'patrol', objective:'Flanco esquerdo da arena' }));
  out.push(obj('character', 'Inimigo direita', '#a855f7', { role:'enemy', x:4.2 - foeShift, y:0, z:-14.5, ry:16, animation:'walk', behavior:'patrol', objective:'Flanco direito da arena' }));
  if (survival) { // v295 objetos próprios das ondas (visíveis no painel)
    out.push(obj('cube', 'Portão de entrada das ondas', '#7c2d12', { x:0, y:0.9, z:-18.6, sx:3.4, sy:3.6, sz:0.35, material:'metal', metallic:0.5, emissive:0.25, objective:'As ondas seguintes entram por aqui, longe do spawn' }));
    out.push(obj('cube', 'Reabastecimento entre ondas (munições)', '#166534', { role:'item', collection:'Blueprint · Ondas', x:3.6, y:-0.55, z:-1.6, sx:0.65, sy:0.55, sz:0.65, material:'metal', emissive:0.4, objective:'Entre ondas: munições reabastecem' }));
    out.push(obj('cube', 'Kit de vida entre ondas', '#dc2626', { role:'item', collection:'Blueprint · Ondas', x:-3.6, y:-0.55, z:-1.6, sx:0.6, sy:0.5, sz:0.6, emissive:0.4, objective:'Entre ondas: vida reabastece' }));
  }
  return out;
}
/** v297 cidade viva: grelha de ruas/passeios, lojas nomeadas, semáforos,
 * carros NPC em rotas, peões, comboio elevado e carro do jogador.
 * Exportado para o híbrido reconstruir num clique. */
export function cityObjects(): Object3D[] {
  const out: Object3D[] = [];
  const { nsX, ewZ } = CITY_ROADS;
  for (const x of nsX) out.push(obj('cube', `Rua vertical ${x < 0 ? 'oeste' : 'este'}`, '#1f2937', { x, y:-1.0, z:1, sx:6.4, sy:0.1, sz:36, material:'stone', objective:'Rua da cidade com faixas — carros NPC circulam aqui' }));
  for (const z of ewZ) out.push(obj('cube', `Rua horizontal ${z < 0 ? 'sul' : 'norte'}`, '#1f2937', { x:0, y:-0.99, z, sx:36, sy:0.1, sz:6.4, material:'stone', objective:'Rua da cidade com faixas — carros NPC circulam aqui' }));
  for (const x of nsX) for (let i = 0; i < 9; i++) out.push(obj('cube', `Linha da rua V${x < 0 ? 'O' : 'E'}${i + 1}`, '#f8fafc', { x, y:-0.93, z:-15 + i * 4, sx:0.16, sy:0.04, sz:1.8, emissive:0.25 }));
  for (const z of ewZ) for (let i = 0; i < 9; i++) out.push(obj('cube', `Linha da rua H${z < 0 ? 'S' : 'N'}${i + 1}`, '#f8fafc', { x:-16 + i * 4, y:-0.92, z, sx:1.8, sy:0.04, sz:0.16, emissive:0.25 }));
  // Passadeiras nos 4 cruzamentos + passeios do quarteirão central
  for (const x of nsX) for (const z of ewZ) for (let i = 0; i < 4; i++)
    out.push(obj('cube', `Passadeira ${x < 0 ? 'O' : 'E'}${z < 0 ? 'S' : 'N'}${i + 1}`, '#f8fafc', { x:x - 2.1 + i * 1.4, y:-0.91, z:z + (z < 0 ? -3.9 : 3.9), sx:0.8, sy:0.04, sz:1.1, emissive:0.2, objective:'Passadeira: peões atravessam aqui' }));
  out.push(obj('cube', 'Passeio do quarteirão central', '#94a3b8', { x:0, y:-0.96, z:1, sx:13.6, sy:0.14, sz:7.6, material:'stone', objective:'Passeio: peões andam aqui, fora das ruas' }));
  out.push(obj('cube', 'Praça central da cidade', '#a8a29e', { x:0, y:-0.9, z:1, sx:6, sy:0.08, sz:4, material:'stone', objective:'Praça central entre as lojas' }));
  const shopPos: Array<[number, number, number, string]> = [
    [-4.6, -1.2, 0, '#f59e0b'], [0, -1.4, 0, '#0ea5e9'], [4.6, -1.2, 0, '#8b5cf6'],
    [-4.6, 3.4, 180, '#22c55e'], [0, 3.6, 180, '#ef4444'], [4.6, 3.4, 180, '#ec4899'],
  ];
  CITY_SHOPS.forEach((name, i) => {
    const [x, z, ry, color] = shopPos[i];
    out.push(obj('cube', `Loja ${name}`, color, { x, y:0.9, z, ry, sx:3.6, sy:3.8, sz:2.2, material:'stone', objective:`Loja nomeada da cidade: ${name}` }));
    out.push(obj('cube', `Letreiro ${name}`, '#fef3c7', { x, y:2.2, z:z + (ry ? -1.16 : 1.16), ry, sx:3.2, sy:0.6, sz:0.12, emissive:0.8, objective:`Letreiro da loja ${name}` }));
  });
  const towers: Array<[number, number, number, string]> = [[-15, -13, 9, '#64748b'], [15, -13, 12, '#475569'], [-15, 15, 11, '#78716c'], [15, 15, 8, '#5b7a99'], [0, -14.5, 14, '#6d7f95'], [0, 16.5, 10, '#7c6a58']];
  towers.forEach(([x, z, h, color], i) => out.push(obj('cube', `Prédio da cidade ${i + 1}`, color, { x, y:h / 2 - 1, z, sx:4.4, sy:h, sz:4.4, material:'stone', objective:'Prédio da cidade — colisão sólida, não atravessas' })));
  for (const x of nsX) for (const z of ewZ)
    out.push(...makeTrafficCrossing(x, z).map((o, i) => ({ ...o, name: `Semáforo ${x < 0 ? 'O' : 'E'}${z < 0 ? 'S' : 'N'}${i + 1}`, collection: 'Blueprint · Cidade' })));
  const route = carRoutePoints(true);
  const carColors = ['#dc2626', '#2563eb', '#f59e0b', '#10b981'];
  route.forEach((pt, i) => {
    const car = makeVehicleObject('car', pt.x, pt.z);
    out.push({ ...car, name: `Carro NPC ${i + 1}`, color: carColors[i], role: 'npc', collection: 'Blueprint · Trânsito', behavior: 'patrol', animation: 'none', objective: 'Trânsito NPC: segue a rota, pára no vermelho e trava por peões/jogador' });
  });
  const mine = makeVehicleObject('car', 3.2, -4.4);
  out.push({ ...mine, name: 'O teu carro', color: '#facc15', role: 'prop', collection: 'Blueprint · Cidade', ry: 90, objective: 'O teu carro: Y entra/sai, depois conduz pelas ruas' });
  const pedNames = ['Peão Ana', 'Peão Bruno', 'Peão Carla', 'Peão Diogo', 'Peão Eva', 'Peão Filipe'];
  const pedColors = ['#f472b6', '#38bdf8', '#a3e635', '#fb923c', '#c084fc', '#facc15'];
  pedNames.forEach((name, i) => {
    const x = -12 + i * 4.8, z = i % 2 ? 11.4 : -2.6;
    out.push(obj('character', name, pedColors[i], { role: 'npc', x, y:0, z, ry: i % 2 ? 270 : 90, animation: 'walk', behavior: 'wander', objective: 'Peão da cidade: anda nos passeios e atravessa nas passadeiras' }));
  });
  // Comboio elevado decorativo (norte, por cima da rua)
  out.push(obj('cube', 'Via do comboio elevado', '#334155', { x:0, y:4.6, z:14.5, sx:34, sy:0.35, sz:1.8, material:'metal', metallic:0.5, objective:'Via elevada do comboio da cidade' }));
  for (let i = 0; i < 6; i++) out.push(obj('cylinder', `Pilar do comboio elevado ${i + 1}`, '#64748b', { x:-15 + i * 6, y:1.7, z:14.5, sx:0.5, sy:5.4, sz:0.5, material:'stone' }));
  out.push(obj('cube', 'Comboio elevado da cidade', '#0ea5e9', { x:-6, y:5.5, z:14.5, sx:9, sy:1.5, sz:1.6, material:'metal', metallic:0.4, emissive:0.25, objective:'Comboio elevado decorativo a passar por cima da cidade' }));
  for (const [x, z] of [[-6.8, -2.6], [6.8, -2.6], [-6.8, 4.6], [6.8, 4.6]] as const)
    out.push(obj('cylinder', `Candeeiro da cidade ${x < 0 ? 'O' : 'E'}${z < 0 ? 'S' : 'N'}`, '#fde68a', { x, y:1.2, z, sx:0.18, sy:4.4, sz:0.18, emissive:0.7, material:'metal' }));
  return out;
}


/** v316 terror: casa/corredor escuro, 3 chaves, saída trancada, pilhas
 * e monstro a patrulhar longe do spawn. Sem gore, sem placeholders. */
export function horrorObjects(): Object3D[] {
  const out: Object3D[] = [];
  out.push(obj('cube', 'Chão da casa escura', '#1f2937', { x:0, y:-1.0, z:-7, sx:18, sy:0.1, sz:24, material:'wood', objective:'Chão da casa assombrada — escuro, a lanterna é a tua luz' }));
  out.push(obj('cube', 'Parede fundo da casa', '#111827', { x:0, y:0.65, z:-19, sx:18.6, sy:3.4, sz:0.6, material:'stone', objective:'Parede da casa fechada' }));
  out.push(obj('cube', 'Parede trás do spawn da casa', '#111827', { x:0, y:0.65, z:5, sx:18.6, sy:3.4, sz:0.6, material:'stone', objective:'Parede atrás de ti' }));
  out.push(obj('cube', 'Parede esquerda da casa', '#1f2937', { x:-9, y:0.65, z:-7, sx:0.6, sy:3.4, sz:24.6, material:'stone', objective:'Parede lateral da casa' }));
  out.push(obj('cube', 'Parede direita da casa', '#1f2937', { x:9, y:0.65, z:-7, sx:0.6, sy:3.4, sz:24.6, material:'stone', objective:'Parede lateral da casa' }));
  // divisórias com portas: esconderijos e voltas ao monstro
  out.push(obj('cube', 'Divisória do corredor esquerdo', '#374151', { x:-4.5, y:0.65, z:-6, sx:0.5, sy:3.4, sz:9, material:'wood', objective:'Divisória: esconde-te do monstro' }));
  out.push(obj('cube', 'Divisória do corredor direito', '#374151', { x:4.5, y:0.65, z:-11, sx:0.5, sy:3.4, sz:9, material:'wood', objective:'Divisória: esconde-te do monstro' }));
  out.push(obj('cube', 'Mesa da sala escura', '#5b3a1e', { x:-6.5, y:-0.55, z:-2, sx:2.2, sy:0.9, sz:1.2, material:'wood', objective:'Mesa antiga da casa' }));
  out.push(obj('cube', 'Armário para esconder', '#4a2f18', { x:7.8, y:0.1, z:-3, sx:1.6, sy:2.4, sz:0.9, material:'wood', objective:'Armário: agacha aqui quando o monstro passar' }));
  out.push(obj('cube', 'Estante da biblioteca escura', '#3f2a14', { x:-7.8, y:0.1, z:-14, sx:1.4, sy:2.4, sz:3.2, material:'wood', objective:'Estante velha da casa' }));
  out.push(obj('cube', 'Saída trancada', '#7c2d12', { x:0, y:0.1, z:-18.6, sx:2.2, sy:2.6, sz:0.35, material:'metal', metallic:0.4, emissive:0.2, objective:'Saída trancada: abre com as 3 chaves e escapa' }));
  out.push(obj('sphere', 'Luz fraca da saída', '#fde68a', { x:0, y:1.9, z:-18.3, sx:0.3, sy:0.3, sz:0.3, emissive:0.9, animation:'bounce', objective:'A luz da saída — o teu objetivo' }));
  const keys: Array<[number, number, string]> = [[-6.5, -2, 'Chave da mesa'], [7.2, -13, 'Chave do fundo direito'], [-6.8, -16.5, 'Chave da estante']];
  keys.forEach(([x, z, name]) => out.push(obj('sphere', name, '#facc15', { role:'item', collection:'Blueprint · Terror', x, y:-0.25, z, sx:0.34, sy:0.34, sz:0.34, emissive:0.9, animation:'spin', objective:'Chave escondida: recolhe as 3 para abrir a saída' })));
  for (const [x, z] of [[2.5, -4], [-2.5, -12]] as const)
    out.push(obj('cylinder', 'Pilha para a lanterna', '#22c55e', { role:'item', collection:'Blueprint · Terror', x, y:-0.7, z, sx:0.28, sy:0.5, sz:0.28, emissive:0.5, objective:'Pilha: repõe a bateria da lanterna' }));
  out.push(obj('character', 'Monstro da casa', '#111827', { role:'enemy', x:0, y:0, z:-14.5, ry:0, animation:'walk', behavior:'patrol', actorHealth:30, objective:'Monstro: patrulha a casa e persegue quando te vê — foge ou esconde-te' }));
  return out;
}
/** v316 tower defense: caminho em S, base, portão, torres dos 3 tipos
 * e monstros da onda 1 com placa de vida. */
export function towerObjects(): Object3D[] {
  const out: Object3D[] = [];
  out.push(obj('cube', 'Relva do mapa tower', '#4d7c0f', { x:0, y:-1.02, z:-6, sx:22, sy:0.08, sz:26, objective:'Mapa tower defense: coloca torres junto ao caminho' }));
  // caminho em S: três troços horizontais ligados por curvas
  const seg = (name: string, x: number, z: number, sx: number, sz: number) =>
    out.push(obj('cube', name, '#a16207', { x, y:-0.97, z, sx, sy:0.06, sz, material:'stone', objective:'Caminho dos monstros até à base' }));
  seg('Caminho dos monstros entrada', -5, -16, 12, 2.4);
  seg('Caminho dos monstros curva esquerda', -10, -11, 2.4, 12.4);
  seg('Caminho dos monstros meio', 0, -6, 22.4, 2.4);
  seg('Caminho dos monstros curva direita', 10, -1, 2.4, 12.4);
  seg('Caminho dos monstros saída para a base', 4, 4, 14.4, 2.4);
  out.push(obj('cube', 'Portão de entrada dos monstros', '#7c2d12', { x:-10.8, y:0.7, z:-16, sx:0.6, sy:3.2, sz:3.4, material:'metal', metallic:0.4, emissive:0.2, objective:'Os monstros entram por aqui, onda a onda' }));
  out.push(obj('cube', 'Base a defender', '#2563eb', { x:-3.4, y:0.35, z:4, sx:3.2, sy:2.7, sz:3.2, material:'stone', emissive:0.25, objective:'A tua base: 10 vidas — monstro que chega tira 1' }));
  out.push(obj('cone', 'Telhado da base', '#1e40af', { x:-3.4, y:2.35, z:4, sx:3.8, sy:1.4, sz:3.8, material:'wood', objective:'Telhado da base' }));
  const tower = (name: string, color: string, x: number, z: number, objective: string) => {
    out.push(obj('cylinder', name, color, { x, y:-0.1, z, sx:1.5, sy:1.9, sz:1.5, material:'stone', objective }));
    out.push(obj('cone', `Topo ${name}`, color, { x, y:1.25, z, sx:1.7, sy:0.9, sz:1.7, material:'wood', emissive:0.3, objective }));
  };
  tower('Torre rápida', '#38bdf8', -6, -12.8, 'Torre rápida (50 moedas): dispara depressa');
  tower('Torre forte', '#f97316', 3, -9.2, 'Torre forte (100 moedas): dano alto, lenta');
  tower('Torre de gelo', '#a5f3fc', 6.5, -2.8, 'Torre de gelo (75 moedas): abranda os monstros');
  for (const [x, z] of [[-6, -3], [0, 0.5], [-3, -12.8]] as const)
    out.push(obj('cylinder', 'Espaço para torre', '#facc15', { x, y:-0.93, z, sx:1.6, sy:0.07, sz:1.6, emissive:0.45, objective:'Espaço livre: coloca aqui uma torre com moedas' }));
  const foes: Array<[number, number, string]> = [[-8, -16, 'Monstro da onda 1'], [-5.5, -16, 'Monstro da onda 2'], [-3, -16, 'Monstro da onda 3']];
  foes.forEach(([x, z, name]) => out.push(obj('character', name, '#65a30d', { role:'enemy', x, y:0, z, ry:90, animation:'walk', behavior:'patrol', actorHealth:5, objective:'Monstro da onda: segue o caminho até à base — as torres disparam nele' })));
  return out;
}

/** v317 posto de câmaras: monitores das 5 salas, câmaras nomeadas e
 * monstro entre salas. Flash de luz é a defesa; sem gore/armas. */
export function horrorCamerasObjects(): Object3D[] {
  const out: Object3D[] = [];
  out.push(obj('cube', 'Chão do posto de câmaras', '#111827', { x:0, y:-1.0, z:-7, sx:18, sy:0.1, sz:24, material:'wood', objective:'Posto de vigilância da casa' }));
  out.push(obj('cube', 'Parede dos monitores', '#0f172a', { x:0, y:0.65, z:-19, sx:18.6, sy:3.4, sz:0.6, material:'stone', objective:'Parede com os monitores das salas' }));
  out.push(obj('cube', 'Parede trás do posto', '#0f172a', { x:0, y:0.65, z:5, sx:18.6, sy:3.4, sz:0.6, material:'stone', objective:'Parede atrás de ti — o monstro vem por aqui se não o travares' }));
  for (const side of [-1, 1] as const)
    out.push(obj('cube', side < 0 ? 'Parede esquerda do posto' : 'Parede direita do posto', '#1f2937', { x:side * 9, y:0.65, z:-7, sx:0.6, sy:3.4, sz:24.6, material:'stone', objective:'Parede lateral do posto' }));
  const rooms = ['Cozinha', 'Corredor', 'Biblioteca', 'Quarto', 'Entrada'];
  rooms.forEach((room, i) => {
    const x = -6.4 + i * 3.2;
    out.push(obj('cube', `Monitor da câmara CAM ${i + 1} · ${room}`, '#164e63', { x, y:1.15, z:-18.55, sx:2.6, sy:1.7, sz:0.16, material:'glass', emissive:0.55, objective:`CAM ${i + 1} · ${room}: alterna câmaras e vigia o monstro nesta sala` })); // v332 monitor etiquetado, nunca vazio
    out.push(obj('cube', `Etiqueta CAM ${i + 1} · ${room}`, '#facc15', { x, y:2.18, z:-18.5, sx:1.7, sy:0.34, sz:0.1, emissive:1, objective:`Etiqueta visível: CAM ${i + 1} — ${room}` }));
    out.push(obj('sphere', `Câmara ${room}`, '#facc15', { x, y:2.55, z:-18.4, sx:0.3, sy:0.3, sz:0.3, emissive:0.9, animation:'bounce', objective:`Câmara de vigilância da ${room}` }));
  });
  out.push(obj('cube', 'Mesa do posto de vigilância', '#374151', { x:0, y:-0.55, z:-15.5, sx:7, sy:0.9, sz:1.4, material:'wood', objective:'Mesa do posto: daqui alternas câmaras e disparas o flash' }));
  out.push(obj('cylinder', 'Flash de luz do posto', '#fef9c3', { role:'item', collection:'Blueprint · Terror', x:2.2, y:-0.05, z:-15.5, sx:0.3, sy:0.55, sz:0.3, emissive:1, objective:'Flash de luz (Y): apontado à sala certa faz o monstro recuar' }));
  for (const [x, z] of [[-3, -12], [3.5, -9]] as const)
    out.push(obj('cylinder', 'Pilha para o flash', '#22c55e', { role:'item', collection:'Blueprint · Terror', x, y:-0.7, z, sx:0.28, sy:0.5, sz:0.28, emissive:0.5, objective:'Pilha: repõe a bateria do flash' }));
  out.push(obj('character', 'Monstro entre salas', '#111827', { role:'enemy', x:6.4, y:0, z:-16.5, ry:0, animation:'walk', behavior:'patrol', actorHealth:30, objective:'Monstro: anda entre salas em direção ao posto — flash na sala certa faz recuar' }));
  return out;
}
/** v317 casa abandonada: monstro disfarçado na parede + saída para fugir. */
export function horrorHouseObjects(): Object3D[] {
  const out = horrorObjects().filter((o) => !/^Chave |^Saída trancada$|^Monstro da casa$/.test(o.name))
    .map((o) => o.name === 'Chão da casa escura' ? { ...o, name:'Chão da casa abandonada', objective:'Chão da casa abandonada — foge para a saída' } : o);
  out.push(obj('cube', 'Monstro escondido na parede', '#1c1917', { role:'enemy', x:-8.55, y:0.45, z:-9, sx:0.55, sy:2.6, sz:1.7, material:'stone', objective:'Monstro disfarçado na parede: salta se passares perto sem luz apontada' }));
  out.push(obj('sphere', 'Olhos do monstro na parede', '#ef4444', { x:-8.15, y:1.35, z:-9, sx:0.34, sy:0.3, sz:0.85, emissive:1.4, animation:'bounce', objective:'Olhos brilhantes na parede — monstro escondido; aponta a luz para atordoar, salta só se passares perto sem luz' })); // v332 escondido, nunca no meio
  out.push(obj('cube', 'Porta de saída da casa abandonada', '#7c2d12', { x:0, y:0.1, z:-18.6, sx:2.2, sy:2.6, sz:0.35, material:'metal', metallic:0.4, emissive:0.45, objective:'SAÍDA: foge por aqui e vences' }));
  out.push(obj('cube', 'Placa SAÍDA iluminada', '#22c55e', { x:0, y:1.85, z:-18.35, sx:1.9, sy:0.42, sz:0.12, emissive:1.3, objective:'Placa SAÍDA iluminada sobre a porta — foge por aqui' }));
  return out;
}
/** v317 esconde-esconde: objetos para te transformares + caçador. */
export function hideObjects(): Object3D[] {
  const out: Object3D[] = [];
  out.push(obj('cube', 'Chão do quarto do esconde-esconde', '#44403c', { x:0, y:-1.0, z:-7, sx:18, sy:0.1, sz:24, material:'wood', objective:'Quarto do esconde-esconde: toca num objeto e transforma-te nele' }));
  out.push(obj('cube', 'Parede fundo do quarto', '#312e81', { x:0, y:0.65, z:-19, sx:18.6, sy:3.4, sz:0.6, material:'stone', objective:'Parede do quarto fechado' }));
  out.push(obj('cube', 'Parede trás do spawn do quarto', '#312e81', { x:0, y:0.65, z:5, sx:18.6, sy:3.4, sz:0.6, material:'stone', objective:'Parede atrás de ti' }));
  for (const side of [-1, 1] as const)
    out.push(obj('cube', side < 0 ? 'Parede esquerda do quarto' : 'Parede direita do quarto', '#3730a3', { x:side * 9, y:0.65, z:-7, sx:0.6, sy:3.4, sz:24.6, material:'stone', objective:'Parede lateral do quarto' }));
  const props: Array<[string, string, number, number, number, number]> = [
    ['Cadeira para transformar', '#92400e', -6, -4, 0.9, 1.1], ['Vaso para transformar', '#b45309', 6, -5, 0.8, 1.2],
    ['Caixa para transformar', '#a16207', -5, -11, 1.2, 1.2], ['Candeeiro para transformar', '#f59e0b', 5.5, -12, 0.7, 1.7],
    ['Planta para transformar', '#16a34a', -6.5, -16, 0.9, 1.4], ['Barril para transformar', '#475569', 6.5, -16.5, 1.0, 1.3],
  ];
  for (const [name, color, x, z, sx, sy] of props) {
    out.push(obj(name.startsWith('Vaso') || name.startsWith('Barril') ? 'cylinder' : 'cube', name, color, { x, y:-1 + sy / 2, z, sx, sy, sz:sx, material:'wood', objective:'Toca (Y) para te transformares neste objeto — forma e cor iguais' }));
    // v332 parte reconhecível + etiqueta: nunca bloco abstrato sem nome
    const part = name.startsWith('Cadeira') ? ['Encosto da cadeira', 'cube', y0(sy) + 0.55] : name.startsWith('Vaso') ? ['Gargalo do vaso', 'cylinder', y0(sy) + 0.25]
      : name.startsWith('Caixa') ? ['Tampa da caixa', 'cube', y0(sy) + 0.12] : name.startsWith('Candeeiro') ? ['Abajur do candeeiro', 'cone', y0(sy) + 0.35]
      : name.startsWith('Planta') ? ['Folhas da planta', 'sphere', y0(sy) + 0.4] : ['Aro do barril', 'cylinder', y0(sy) - 0.1];
    function y0(h: number) { return -1 + h; }
    out.push(obj(part[1] as never, part[0] as string, color, { x, y:part[2] as number, z, sx:sx * 0.92, sy:0.55, sz:sx * 0.92, material:'wood', emissive:name.startsWith('Candeeiro') ? 0.8 : 0.12, objective:`Parte reconhecível: ${name.replace(' para transformar', '')}` }));
    out.push(obj('cube', `Etiqueta ${name.replace(' para transformar', '')}`, '#facc15', { x, y:-1 + sy + 0.85, z, sx:1.15, sy:0.3, sz:0.1, emissive:0.9, objective:`Etiqueta visível do objeto para transformar: ${name.replace(' para transformar', '')}` }));
  }
  out.push(obj('cube', 'Mesa do quarto', '#5b3a1e', { x:0, y:-0.55, z:-9, sx:3.4, sy:0.9, sz:1.6, material:'wood', objective:'Mesa do quarto — esconde-te atrás ou transforma-te' }));
  out.push(obj('character', 'Caçador do esconde-esconde', '#7c3aed', { role:'enemy', x:0, y:0, z:-17, ry:0, animation:'walk', behavior:'patrol', actorHealth:100, objective:'Caçador: procura com visão limitada — quieto e disfarçado passas despercebido' }));
  return out;
}

function sceneObjects(bp: GameBlueprint, player: Object3D): Object3D[] {
  // v290 spawn junto da ação: futebol perto da bola no centro,
  // penáltis mesmo atrás da bola na marca (antes nascia longe).
  const spawn = bp.variant === 'penalty' ? { x:0, z:-13.1 } : bp.variant === 'sandbox-football' || bp.variant === 'sandbox-football-shooter' ? { x:9.6, z:-3.4 } : bp.genre === 'sports' ? { x:-0.9, z:-4.7 } : bp.genre === 'city' ? { x:0, z:1 } : bp.genre === 'tower' ? { x:0, z:1.5 } : bp.genre === 'fighting' ? { x:0, z:-0.6 } : bp.sceneKind === 'fishing' ? { x:0, z:-0.6 } : { x:0, z:0 } // v347 pescador nasce no cais // v297 nasce na praça; // v291 nasce junto à bola do campo voxel
  const shopSkin = (() => { try { const w = loadShopWallet(); const item = SHOP_ITEMS.find((i) => i.id === (w.equippedByGenre[bp.genre] || w.equippedByGenre.todos) && i.skinId); return item?.skinId; } catch { return undefined; } })();
  const equippedSkin = shopSkin || defaultSkinForGenre(bp.genre); // v317 loja manda; v320 sem escolha, personagem do género
  const genrePlayer = (() => { const base = equippedSkin ? applySkinToObject(player, equippedSkin) : player;
    // v327 sem cavaleiro gigante fora do género: GLB animado do género
    // (corredor/lutador/soldado) à escala humana; loja equipada manda.
    if (!shopSkin && base.kind === 'glb' && base.glb && glbHasVisibleWeapon(base.glb.fileName || '')) {
      const src = genreGlbSource(bp.genre); // v352 futebol/Voxel sem arco/espada no modelo
      if (src.fileName !== base.glb.fileName) return { ...base, glb: { ...base.glb, fileName: src.fileName, sourceUrl: src.sourceUrl, bounds: [0.85, 1.82, 0.85] as [number, number, number] } };
    }
    return base; })();
  const pScale = humanActorScale(genrePlayer.sx, genrePlayer.sy, genrePlayer.sz);
  const out: Object3D[] = [{ ...genrePlayer, x:spawn.x, z:spawn.z, y:0, rx:0, ry:180, rz:0, sx:pScale.sx, sy:pScale.sy, sz:pScale.sz, visible:true,
    animation: bp.sceneKind.startsWith('endless-metro') ? 'run' : 'idle',
    accessory: (bp.sceneKind === 'endless-metro-shooter' ? 'cap' : cleanPlayerAccessory(player.accessory, bp.genre, bp.sceneKind, bp.variant || '')) as typeof player.accessory, // v352 sem escudo no futebol
    objective: bp.objective }];
  if (bp.genre === 'city') { out.push(...cityObjects()); return out; } // v297 cidade viva
  if (bp.genre === 'horror') { out.push(...(bp.variant === 'horror-cameras' ? horrorCamerasObjects() : bp.variant === 'horror-house' ? horrorHouseObjects() : horrorObjects())); return uniqueObjectNames(out); } // v316+v317
  if (bp.genre === 'hide') { out.push(...hideObjects()); return uniqueObjectNames(out); } // v317
  if (bp.genre === 'tower') { out.push(...towerObjects()); return uniqueObjectNames(out); } // v316
  if (bp.sceneKind.startsWith('endless-metro')) {
    for (const lane of [-1, 0, 1]) {
      const x = lane * 1.7;
      out.push(obj('cube', `Via ${lane + 2} · balastro`, '#2f3742', { x, y:-1.0, z:-20, sx:1.5, sy:0.1, sz:52, material:'stone' }));
      for (const side of [-0.45, 0.45]) out.push(obj('cube', `Carril ${lane + 2}${side < 0 ? 'E' : 'D'}`, '#cbd5e1', { x:x + side, y:-0.9, z:-20, sx:0.09, sy:0.09, sz:52, material:'metal', metallic:0.85 }));
      for (let i = 0; i < 4; i++) out.push(obj('cube', `Travessa ${lane + 2}.${i + 1}`, '#6b4423', { x, y:-0.95, z:3 - i * 12, sx:1.35, sy:0.07, sz:0.3, material:'wood' })); // v327 menos duplicados: moedas/power-ups/perseguidor não são cortados pelo limite de objetos
    }
    // v265 MAPA FECHADO: paredes junto à 1.ª/3.ª faixa + arcos de túnel,
    // plataformas e luzes. Não é cidade aberta: o corredor é o mapa.
    for (const side of [-1, 1] as const) {
      const wx = side * 3.25;
      for (const cz of [-38, -20, -2]) { // segmentos: sanitize limita sz<=24
        out.push(obj('cube', side < 0 ? 'Parede esquerda do túnel' : 'Parede direita do túnel', '#475569', { x:wx, y:0.55, z:cz, sx:0.38, sy:3.5, sz:18.2, material:'stone', objective:'Parede do mapa fechado — só 3 faixas dentro' }));
        out.push(obj('cube', side < 0 ? 'Plataforma esquerda' : 'Plataforma direita', '#94a3b8', { x:side * 2.82, y:-0.78, z:cz, sx:0.55, sy:0.28, sz:18.2, material:'stone' }));
        out.push(obj('cube', side < 0 ? 'Faixa amarela esquerda' : 'Faixa amarela direita', '#facc15', { x:side * 2.58, y:-0.62, z:cz, sx:0.12, sy:0.06, sz:18.2, emissive:0.35 }));
      }
      for (let i = 0; i < 7; i++) {
        out.push(obj('cube', `Painel da parede ${side < 0 ? 'E' : 'D'}${i + 1}`, i % 2 ? '#0ea5e9' : '#f97316', { x:side * 3.03, y:0.75, z:2 - i * 7.2, sx:0.08, sy:1.15, sz:2.6, emissive:0.22, objective:'Cartaz/painel da estação no túnel fechado' }));
        out.push(obj('cube', `Luz do túnel ${side < 0 ? 'E' : 'D'}${i + 1}`, '#fef9c3', { x:side * 3.02, y:1.95, z:-1 - i * 7.2, sx:0.1, sy:0.16, sz:1.5, emissive:1.1 }));
      }
    }
    for (let i = 0; i < 7; i++) {
      const z = 2 - i * 7.2;
      // v276 arco segmentado (nao viga retangular): ombros inclinados + topo
      for (const [ax, ay, rz, sx] of [[-2.45,2.18,-24,2.6],[0,2.66,0,2.6],[2.45,2.18,24,2.6]] as const)
        out.push(obj('cube', `Arco do túnel ${i + 1}`, '#334155', { x:ax, y:ay, z, rz, sx, sy:0.34, sz:0.42, material:'metal', metallic:0.45, objective:'Arco segmentado do túnel — mapa fechado' }));
      const signSpot = signSideSpot(i); // v327 sinal na parede lateral, nunca sobre as vias/à frente da câmara
      out.push(obj('cube', `Sinal do metro ${i + 1}`, '#16a34a', { x:signSpot.x, y:signSpot.y, z:z - 0.28, ry:signSpot.ry, sx:signSpot.sx, sy:signSpot.sy, sz:1.5, emissive:0.55, objective:'Sinal da estação na parede lateral' }));
    }
    const train = (lane: number, z: number, color: string, name: string) => {
      // v320 comboio reconhecível: textura desenhada (janelas/faixa/portas),
      // frente com para-brisas de vidro e faróis — nunca caixa lisa.
      out.push(obj('cube', name, color, { x:lane * 1.7, y:-0.08, z, sx:1.45, sy:1.95, sz:7.6, material:'train', metallic:0.45, textureStrength:0.9, objective:'Comboio comprido numa faixa — muda de faixa' }));
      out.push(obj('cube', `${name} · frente para-brisas`, '#bae6fd', { x:lane * 1.7, y:0.32, z:z + 3.86, sx:1.15, sy:0.62, sz:0.12, material:'glass', emissive:0.3 }));
      out.push(obj('sphere', `${name} · farol esquerdo`, '#fef9c3', { x:lane * 1.7 - 0.42, y:-0.42, z:z + 3.88, sx:0.2, sy:0.2, sz:0.1, emissive:1.2 }));
      out.push(obj('sphere', `${name} · farol direito`, '#fef9c3', { x:lane * 1.7 + 0.42, y:-0.42, z:z + 3.88, sx:0.2, sy:0.2, sz:0.1, emissive:1.2 }));
      out.push(obj('cube', `${name} · janelas`, '#bae6fd', { x:lane * 1.7, y:0.42, z:z + 1.2, sx:1.5, sy:0.42, sz:4.6, material:'glass', emissive:0.25 }));
      out.push(obj('cube', `${name} · teto`, '#334155', { x:lane * 1.7, y:0.98, z, sx:1.3, sy:0.16, sz:7.4, material:'metal', objective:'Teto do comboio' })); // v351 comboio reconhecível
      out.push(obj('cube', `${name} · faixa lateral`, '#facc15', { x:lane * 1.7, y:-0.28, z:z + 1.2, sx:1.5, sy:0.2, sz:5.2, emissive:0.35, objective:'Faixa lateral do comboio' }));
    };
    train(-1, -17, '#2563eb', 'Comboio azul');
    train(1, -31, '#dc2626', 'Comboio vermelho');
    out.push(obj('cube', 'Barreira para saltar', '#f8fafc', { x:0, y:-0.62, z:-9, sx:1.3, sy:0.85, sz:0.42, material:'hazard', textureStrength:0.95, objective:'Salta (A/Espaço)' }));
    out.push(obj('cube', 'Barreira alta para agachar', '#f8fafc', { x:1.7, y:0.55, z:-13, sx:1.35, sy:0.42, sz:0.42, material:'hazard', textureStrength:0.95, objective:'Agacha/desliza (C/▼)' }));
    out.push(obj('cube', 'Barreira para saltar · pés', '#1f2937', { x:0, y:-0.98, z:-9, sx:1.45, sy:0.12, sz:0.7, material:'metal', objective:'Pés da barreira listrada' })); // v351 barreira reconhecível
    out.push(obj('cube', 'Barreira alta · postes', '#1f2937', { x:1.7, y:-0.35, z:-13, sx:1.45, sy:1.3, sz:0.14, material:'metal', objective:'Postes da barra alta para agachar' }));
    if (bp.sceneKind === 'endless-metro-shooter') {
      // Inimigos visíveis nas faixas, longe da linha de moedas central inicial.
      out.push(obj('character', 'Inimigo da faixa', '#ef4444', { role:'enemy', x:1.7, y:0, z:-15, ry:-6, animation:'walk', behavior:'patrol', objective:'Dispara com X/J enquanto corres' }));
      out.push(obj('character', 'Inimigo do túnel', '#a855f7', { role:'enemy', x:-1.7, y:0, z:-24, ry:4, animation:'walk', behavior:'patrol', objective:'Segundo alvo nas faixas' }));
      out.push(obj('cube', 'Caixa de munições', '#166534', { role:'item', collection:'Blueprint · Munições', x:0, y:-0.55, z:-19, sx:0.55, sy:0.45, sz:0.55, material:'metal', emissive:0.35, objective:'Munições para continuar a disparar' }));
    }
    // v300 acessórios do género visíveis na cena: power-ups nas faixas
    out.push(obj('sphere', 'Power-up íman de moedas', '#ef4444', { role:'item', collection:'Blueprint · Power-ups', x:ENDLESS_OPENING.magnet.x, y:ENDLESS_OPENING.magnet.y, z:ENDLESS_OPENING.magnet.z, sx:ENDLESS_OPENING.magnet.size, sy:ENDLESS_OPENING.magnet.size, sz:ENDLESS_OPENING.magnet.size, emissive:0.9, animation:'spin', objective:'Íman: atrai moedas das faixas vizinhas' }));
    out.push(obj('cone', 'Power-up foguete jetpack', '#f97316', { role:'item', collection:'Blueprint · Power-ups', x:ENDLESS_OPENING.rocket.x, y:ENDLESS_OPENING.rocket.y, z:ENDLESS_OPENING.rocket.z, sx:ENDLESS_OPENING.rocket.size, sy:1.05, sz:ENDLESS_OPENING.rocket.size, emissive:0.7, animation:'bounce', objective:'Foguete: voa por cima dos obstáculos' }));
    out.push(obj('cube', 'Power-up prancha hoverboard', '#38bdf8', { role:'item', collection:'Blueprint · Power-ups', x:0, y:-0.55, z:-18.5, sx:0.55, sy:0.12, sz:1.1, emissive:0.6, animation:'bounce', objective:'Prancha: protege de uma batida' }));
    for (let i = 0; i < 6; i++) out.push(obj('cylinder', `Moeda ${i + 1}`, '#facc15', { role:'item', collection:'Blueprint · Moedas', x:0, y:0.05, z:ENDLESS_OPENING.coinStartZ - i * ENDLESS_OPENING.coinStep, sx:ENDLESS_OPENING.coinSize, sy:ENDLESS_OPENING.coinSize, sz:0.12, emissive:0.95, animation:'spin', objective:'Moeda visível da linha central nos primeiros metros' }));
    out.push(obj('character', 'Perseguidor do metro', '#1d4ed8', { role:'npc', x:ENDLESS_OPENING.chaser.x, y:0, z:ENDLESS_OPENING.chaser.z, ry:180, animation:'run', behavior:'chase', objective:'Perseguidor: tropeçar aproxima-o, segundo tropeço seguido apanha-te' })); // v327 visível no arranque, ao lado sem tapar
    return uniqueObjectNames(out);
  }
  if (bp.sceneKind === 'fishing') {
    // v347 lago visível sob o cais: antes o cais/peixes ficavam em terra
    // e a água só no horizonte (mundo herdado). Lago próprio + margem.
    out.push(obj('cube', 'Lago de pesca', '#0e8fd0', { x:0, y:-0.82, z:-9.5, sx:17, sy:0.08, sz:17, material:'glass', opacity:0.88, emissive:0.25, objective:'Lago: lança a cana para a água e espera a bóia mexer' }));
    out.push(obj('cube', 'Margem de areia', '#ecd28a', { x:0, y:-0.78, z:2.6, sx:17, sy:0.12, sz:4.5, material:'sand', objective:'Margem atrás do cais' }));
    out.push(obj('cube', 'Cais de madeira', '#8b5a2b', { x:0, y:-0.72, z:-4.2, sx:3.2, sy:0.2, sz:7, material:'wood', objective:'Cais para pescar sobre a água' }));
    for (const [x, z] of [[-1.4,-1.2],[1.4,-1.2],[-1.4,-7],[1.4,-7]] as const)
      out.push(obj('cylinder', 'Estaca do cais', '#6b4423', { x, y:-1.05, z, sx:0.22, sy:1.1, sz:0.22, material:'wood' }));
    out.push(obj('vehicle', 'Barco de pesca', '#f59e0b', { x:4.2, y:-0.72, z:-7.5, ry:-24, vehicleKind:'boat', objective:'Barco ancorado junto ao cais' }));
    out.push(obj('cylinder', 'Cana de pesca', '#334155', { x:0.85, y:0.35, z:-1.3, sx:0.05, sy:1.7, sz:0.05, rx:38, rz:-12, material:'wood', objective:'Interage (Y) para pescar' }));
    out.push(obj('sphere', 'Bóia', '#ef4444', { x:0.9, y:-0.7, z:-3.4, sx:0.22, sy:0.22, sz:0.22, emissive:0.35, animation:'bounce', objective:'Bóia na água: recolhe (Y) quando mexer' }));
    out.push(obj('cylinder', 'Linha da cana', '#e2e8f0', { x:0.72, y:0.15, z:-2.3, sx:0.02, sy:1.9, sz:0.02, rx:38, objective:'Linha da cana até à bóia' }));
    out.push(obj('cylinder', 'Carreto da cana', '#f59e0b', { x:0.42, y:0.28, z:-0.95, sx:0.16, sy:0.1, sz:0.16, rz:90, material:'metal', objective:'Carreto: recolher (Y) na mordida' }));
    out.push(obj('cylinder', 'Balde de peixes', '#0ea5e9', { x:-1.15, y:-0.72, z:0.7, sx:0.55, sy:0.65, sz:0.55, material:'metal', objective:'Peixes apanhados' }));
    // v278 cais com vida: tabuas, juncos, pedras, nenufares, lanternas
    for(let i=0;i<6;i++) out.push(obj('cube',`Tabua do cais ${i+1}`,'#a06a35',{x:0,y:-0.6,z:-1.4-i*1.05,sx:3.2,sy:0.06,sz:0.12,material:'wood'}));
    for(const [x,z] of [[-2.2,-3],[-2.5,-6],[2.3,-8.5],[-2,-10],[2.6,-2.2]] as const) out.push(obj('cone','Junco da margem','#22c55e',{x,y:-0.45,z,sx:0.5,sy:1.3,sz:0.5,animation:'bounce'}));
    for(const [x,z] of [[-3,-4.5],[3.4,-6],[-2.8,-8]] as const) out.push(obj('sphere','Pedra da margem','#94a3b8',{x,y:-0.8,z,sx:0.9,sy:0.55,sz:0.8,material:'stone'}));
    for(const [x,z] of [[-1.6,-5],[1.8,-7],[-1.2,-11]] as const) out.push(obj('cylinder','Nenufar','#16a34a',{x,y:-0.66,z,sx:0.7,sy:0.05,sz:0.7,animation:'bounce'}));
    for(const x of [-1.45,1.45]){out.push(obj('cylinder','Poste lanterna','#5b3a1e',{x,y:0.1,z:-6.8,sx:0.12,sy:1.7,sz:0.12,material:'wood'}));out.push(obj('sphere','Lanterna do cais','#fde68a',{x,y:1.05,z:-6.8,sx:0.3,sy:0.3,sz:0.3,emissive:0.9,animation:'bounce'}));}
    const fishAt: Array<[number, number, string]> = [[-2.6,-5.5,'#38bdf8'],[2.4,-4.6,'#fb923c'],[-1.8,-9,'#a78bfa'],[3.2,-10.5,'#34d399'],[0.6,-12,'#f472b6']];
    fishAt.forEach(([x, z, color], i) => {
      out.push(obj('capsule', `Peixe ${i + 1}`, color, { role:'item', collection:'Blueprint · Peixes', x, y:-0.68, z, sx:0.75, sy:0.34, sz:0.34, rz:0, ry:i * 37, emissive:0.3, animation:'bounce', objective:'Peixe na água do lago — lança a cana (X) e recolhe (Y) na mordida' }));
      out.push(obj('cone', `Cauda do peixe ${i + 1}`, color, { x:x - 0.48, y:-0.68, z, sx:0.34, sy:0.5, sz:0.1, rz:90, ry:i * 37, emissive:0.25, animation:'bounce', objective:'Cauda do peixe a saltar na água' })); // v347 peixe reconhecível, na água
    });
    return uniqueObjectNames(out);
  }
  if (bp.sceneKind === 'sandbox-voxel' || bp.genre === 'sandbox') {
    // v288 mundo voxel proprio: blocos, arvores, base, crafting, bau.
    // Sem campo/balizas/equipas; monstro so se o objetivo o disser
    // (pedido positivo — «sem monstros» ja saiu nas negacoes).
    const block=(name:string,color:string,x:number,y:number,z:number,mat='stone')=>out.push(obj('cube',name,color,{x,y,z,sx:1,sy:1,sz:1,material:mat as never,objective:'Bloco voxel: recolhe e coloca onde quiseres'}));
    for(let i=0;i<5;i++){ block(`Bloco de relva ${i+1}`,'#22c55e',-4+i*2,-0.5,-6,'grass'); block(`Bloco de terra ${i+1}`,'#8b5a2b',-4+i*2,-0.5,-8,'dirt'); } // v333 relva/terra pixel
    block('Bloco de pedra','#64748b',3.4,-0.5,-3); block('Bloco de pedra alto','#64748b',3.4,0.5,-3);
    block('Bloco de madeira','#a06a35',-3.4,-0.5,-3,'wood'); block('Bloco de madeira alto','#a06a35',-3.4,0.5,-3,'wood');
    for(const [x,z] of [[-5,-11],[5,-12],[4.5,-6]] as const){
      out.push(obj('cube','Tronco voxel','#6b4423',{x,y:0.2,z,sx:0.55,sy:2.2,sz:0.55,material:'log',objective:'Árvore voxel: recolhe madeira'})); // v333 tronco bloco
      out.push(obj('cube','Copa voxel','#16a34a',{x,y:1.9,z,sx:1.9,sy:1.4,sz:1.9,material:'leaves',objective:'Folhas em blocos'})); out.push(obj('cube','Copa voxel topo','#22c55e',{x,y:2.85,z,sx:1.2,sy:0.8,sz:1.2,material:'leaves',objective:'Folhas em blocos'})); // v333 copa empilhada
    }
    // v290 base/castelo completos: chão, paredes dos 4 lados, porta
    // aberta e telhado — antes era só parede de trás + telhado a flutuar.
    const slab=(name:string,color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,mat='wood')=>out.push(obj('cube',name,color,{x,y,z,sx,sy,sz,material:mat as never,objective:'Parte da construção voxel: podes recolher e reconstruir'}));
    if ((bp.variant || '').includes('castle')) {
      slab('Chão do castelo','#78716c',0,-0.95,-15,7,0.25,6,'stone');
      slab('Muralha de trás do castelo','#64748b',0,0.35,-17.8,7,2.7,0.55,'stone');
      slab('Muralha esquerda do castelo','#64748b',-3.25,0.35,-15,0.55,2.7,6,'stone');
      slab('Muralha direita do castelo','#64748b',3.25,0.35,-15,0.55,2.7,6,'stone');
      slab('Muralha da frente esquerda do castelo','#64748b',-2.15,0.35,-12.2,2.7,2.7,0.55,'stone');
      slab('Muralha da frente direita do castelo','#64748b',2.15,0.35,-12.2,2.7,2.7,0.55,'stone');
      slab('Lintel do portão do castelo','#475569',0,1.55,-12.2,1.7,0.55,0.6,'stone');
      slab('Portão aberto do castelo','#92400e',-0.95,-0.05,-11.75,0.12,1.9,0.85,'wood');
      for (const [tx,tz,label] of [[-3.25,-17.8,'trás esquerda'],[3.25,-17.8,'trás direita'],[-3.25,-12.2,'frente esquerda'],[3.25,-12.2,'frente direita']] as const) {
        out.push(obj('cylinder',`Torre ${label} do castelo`,'#94a3b8',{x:tx,y:0.85,z:tz,sx:1.45,sy:3.7,sz:1.45,material:'stone',objective:'Torre do castelo'}));
        out.push(obj('cone',`Telhado da torre ${label}`,'#7c2d12',{x:tx,y:3.15,z:tz,sx:1.8,sy:1.15,sz:1.8,material:'wood',objective:'Telhado cónico da torre'}));
      }
      for (let i=0;i<6;i++) slab(`Ameia do castelo ${i+1}`,'#94a3b8',-2.6+i*1.05,1.95,-12.2,0.55,0.5,0.55,'stone');
      slab('Telhado central do castelo','#7c2d12',0,2.15,-15.8,4.6,0.35,3.2,'wood');
      out.push(obj('cube','Estandarte do castelo','#dc2626',{x:0,y:1.15,z:-11.85,sx:0.85,sy:1.25,sz:0.08,emissive:0.25,objective:'Estandarte sobre o portão'}));
    } else {
      slab('Chão da base','#a16207',0,-0.95,-15,5.4,0.25,4.6,'wood');
      slab('Parede de trás da base','#b45309',0,0.25,-17.1,5.4,2.5,0.45,'wood');
      slab('Parede esquerda da base','#b45309',-2.55,0.25,-15,0.45,2.5,4.6,'wood');
      slab('Parede direita da base','#b45309',2.55,0.25,-15,0.45,2.5,4.6,'wood');
      slab('Parede da frente esquerda da base','#b45309',-1.75,0.25,-12.9,2.1,2.5,0.45,'wood');
      slab('Parede da frente direita da base','#b45309',1.75,0.25,-12.9,2.1,2.5,0.45,'wood');
      slab('Lintel da porta da base','#92400e',0,1.25,-12.9,1.5,0.5,0.5,'wood');
      slab('Porta aberta da base','#78350f',-0.82,-0.1,-12.45,0.1,1.8,0.8,'wood');
      slab('Telhado esquerdo da base','#7c2d12',-1.35,1.85,-15,3.1,0.32,5.1,'wood');
      slab('Telhado direito da base','#7c2d12',1.35,1.85,-15,3.1,0.32,5.1,'wood');
      slab('Cumeeira da base','#5b21b6',0,2.08,-15,0.45,0.3,5.1,'wood');
    }
    out.push(obj('cube','Mesa de crafting','#92400e',{x:1.8,y:-0.65,z:-1.8,sx:0.9,sy:0.7,sz:0.9,material:'wood',objective:'Crafting simples: transforma blocos'}));
    out.push(obj('cube','Baú de blocos','#78350f',{x:-1.8,y:-0.7,z:-1.8,sx:0.9,sy:0.6,sz:0.7,material:'wood',objective:'Guarda blocos e itens'}));
    out.push(obj('sphere',(bp.variant || '').includes('castle')?'Tocha do castelo':'Tocha da base','#fde68a',{x:0,y:0.4,z:-11.7,sx:0.28,sy:0.28,sz:0.28,emissive:0.9,animation:'bounce',objective:'Luz da construção'}));
    if (bp.variant === 'sandbox-football' || bp.variant === 'sandbox-football-shooter') {
      // v291/v292 campo voxel ao lado da base (x≈11): linhas, círculo, 2
      // balizas com redes, bola, equipas, guarda-redes e placar —
      // objetos visíveis/editáveis, não só texto nos sistemas.
      const cx=11, line=(name:string,x:number,z:number,sx:number,sz:number)=>out.push(obj('cube',name,'#f8fafc',{x,y:-0.97,z,sx,sy:0.05,sz,emissive:0.25,objective:'Linha do campo voxel'}));
      out.push(obj('cube','Relva do campo voxel','#16a34a',{x:cx,y:-1.0,z:-6,sx:13,sy:0.08,sz:22,objective:'Campo de futebol dentro do mundo voxel'}));
      line('Linha de meio-campo voxel',cx,-6,12,0.18); line('Lateral esquerda do campo voxel',cx-6,-6,0.18,20); line('Lateral direita do campo voxel',cx+6,-6,0.18,20);
      line('Linha de fundo ataque voxel',cx,-16,12,0.18); line('Linha de fundo defesa voxel',cx,4,12,0.18);
      for(let i=0;i<16;i++){const a=i/16*Math.PI*2;out.push(obj('cube',`Círculo central voxel ${i+1}`,'#f8fafc',{x:cx+Math.cos(a)*2.2,y:-0.97,z:-6+Math.sin(a)*2.2,sx:0.95,sy:0.05,sz:0.2,ry:-a*57.3,emissive:0.3}));} // v351 círculo fechado
      const goal=(z:number,label:string)=>{for(const px of[-2.4,2.4])out.push(obj('cube',`Poste voxel ${label} ${px<0?'E':'D'}`,'#f8fafc',{x:cx+px,y:0.1,z,sx:0.35,sy:2.2,sz:0.35,material:'stone',objective:'Poste em blocos da baliza'}));
        out.push(obj('cube',`Travessão voxel ${label}`,'#f8fafc',{x:cx,y:1.25,z,sx:5.2,sy:0.35,sz:0.35,material:'stone',objective:'Travessão em blocos'}));
        out.push(obj('cube',`Rede ${label} voxel`,'#e2e8f0',{x:cx,y:0.05,z:z+(z<-6?-0.7:0.7),sx:4.8,sy:2.1,sz:0.12,opacity:0.3,material:'smooth',objective:'Rede — bola aqui dentro é golo'}));};
      goal(-16,'ataque'); goal(4,'defesa');
      out.push(obj('ball','Bola de futebol','#f8fafc',{role:'item',collection:'Blueprint · Futebol',x:cx,y:-0.62,z:-6,sx:0.62,sy:0.62,sz:0.62,animation:'none',objective:'Bola no centro do campo voxel: passa (Y), chuta (X), marca golo'}));
      out.push(obj('cube','Placar do campo voxel','#0f172a',{x:cx,y:1.6,z:5.2,sx:3.4,sy:1.1,sz:0.25,emissive:0.5,objective:'Placar: golos e tempo do híbrido'}));
      const mate=(name:string,x:number,z:number)=>out.push(obj('character',name,'#2563eb',{role:'npc',x,y:0,z,ry:180,animation:'walk',behavior:'patrol',objective:'Companheiro voxel: apoia e recebe passes'}));
      const foe=(name:string,x:number,z:number)=>out.push(obj('character',name,'#dc2626',{role:'enemy',x,y:0,z,ry:0,animation:'walk',behavior:'chase',objective:'Adversário voxel: pressiona quem tem a bola (sem matar)'}));
      mate('Companheiro voxel esquerdo',cx-3,-8); mate('Companheiro voxel direito',cx+3,-8);
      foe('Adversário voxel esquerdo',cx-2.6,-11); foe('Adversário voxel direito',cx+2.6,-11);
      out.push(obj('character','Guarda-redes voxel adversário','#f59e0b',{role:'enemy',x:cx,y:0,z:-15.2,ry:0,animation:'idle',behavior:'guard',objective:'Guarda a baliza de ataque'}));
      out.push(obj('character','Guarda-redes voxel da tua equipa','#0ea5e9',{role:'npc',x:cx,y:0,z:3.2,ry:180,animation:'idle',behavior:'guard',objective:'Guarda a tua baliza'}));
    }
    if (bp.variant === 'sandbox-football-shooter') {
      // v292 arena shooter do outro lado (x≈-11), longe do spawn no
      // campo: cobertura, inimigos shooter e munições visíveis/editáveis.
      const ax=-11;
      out.push(obj('cube','Chão da arena shooter','#475569',{x:ax,y:-1.0,z:-6,sx:11,sy:0.08,sz:20,material:'stone',objective:'Arena shooter do híbrido triplo'}));
      out.push(obj('cube','Cobertura arena esquerda','#64748b',{x:ax-2.5,y:-0.35,z:-4,sx:2.6,sy:1.4,sz:0.7,material:'stone',objective:'Cobertura: bloqueia tiros'}));
      out.push(obj('cube','Cobertura arena direita','#64748b',{x:ax+2.5,y:-0.35,z:-8,sx:2.6,sy:1.4,sz:0.7,material:'stone',objective:'Cobertura: bloqueia tiros'}));
      out.push(obj('cube','Cobertura arena fundo','#64748b',{x:ax,y:-0.35,z:-13,sx:3.4,sy:1.4,sz:0.7,material:'stone',objective:'Cobertura do fundo da arena'}));
      out.push(obj('character','Inimigo shooter da arena','#ef4444',{role:'enemy',x:ax,y:0,z:-11.5,ry:0,animation:'walk',behavior:'patrol',objective:'Inimigo shooter: dispara com F/RT, usa cobertura'}));
      out.push(obj('character','Inimigo shooter esquerda','#f97316',{role:'enemy',x:ax-3.4,y:0,z:-14.5,ry:-13,animation:'walk',behavior:'patrol',objective:'Flanco esquerdo da arena'}));
      out.push(obj('character','Inimigo shooter direita','#a855f7',{role:'enemy',x:ax+3.4,y:0,z:-14.5,ry:13,animation:'walk',behavior:'patrol',objective:'Flanco direito da arena'}));
      out.push(obj('cube','Caixa de munições da arena','#166534',{role:'item',collection:'Blueprint · Munições',x:ax,y:-0.55,z:-2,sx:0.6,sy:0.5,sz:0.6,material:'metal',emissive:0.35,objective:'Munições para a pistola (L recarrega)'}));
      out.push(obj('cube','Alvo da arena shooter','#dc2626',{x:ax,y:0.4,z:-16,sx:1.1,sy:1.6,sz:0.25,emissive:0.3,objective:'Alvo de treino da arena'}));
    }
    if ((bp.variant || '').includes('monsters'))
      out.push(obj('character','Monstro voxel','#16a34a',{role:'enemy',x:4.6,y:0,z:-10.5,ry:-24,animation:'walk',behavior:'patrol',objective:'Monstro pedido: patrulha fora da construção'}));
    return uniqueObjectNames(out);
  }
  if (bp.genre === 'racing') {
    // v286 pista kart fechada legivel: asfalto, zebras, grelha, rivais, checkpoints
    out.push(obj('cube','Pista de kart','#1f2937',{x:0,y:-0.98,z:-8,sx:7,sy:0.12,sz:24,material:'stone',objective:'Pista fechada: acelera e curva dentro dos limites'}));
    for(const side of[-3.6,3.6]) for(let i=0;i<8;i++) out.push(obj('cube',`Zebra ${side<0?'E':'D'}${i+1}`,i%2?'#f8fafc':'#dc2626',{x:side,y:-0.9,z:2-i*3,sx:0.45,sy:0.14,sz:2.6,material:'stone'}));
    out.push(obj('vehicle', 'Kart do jogador', '#dc2626', { x:1.6, y:-0.55, z:1.8, ry:180, vehicleKind:'car', objective:'Kart para conduzir: acelerar/travar/virar/turbo' }));
    out.push(obj('vehicle', 'Kart rival azul', '#2563eb', { x:-1.6, y:-0.55, z:-1.5, ry:180, vehicleKind:'car', objective:'Rival na grelha de partida' }));
    out.push(obj('vehicle', 'Kart rival verde', '#16a34a', { x:1.6, y:-0.55, z:-4.5, ry:180, vehicleKind:'car', objective:'Rival a ultrapassar' }));
    out.push(obj('cube', 'Meta quadriculada', '#f8fafc', { x:0, y:-0.88, z:-13, sx:7, sy:0.16, sz:0.8, material:'stone', objective:'Meta: completa voltas' }));
    for(let i=0;i<4;i++) out.push(obj('cube',`Checkpoint kart ${i+1}`,'#facc15',{x:0,y:-0.86,z:-5-i*4,sx:6.4,sy:0.1,sz:0.35,emissive:0.5,objective:'Checkpoint da volta'}));
    for (let i = 0; i < 6; i++) out.push(obj('cone', `Cone ${i + 1}`, '#f97316', { x:i % 2 ? 2.9 : -2.9, y:-0.65, z:-3 - i * 2.2, sx:0.45, sy:0.8, sz:0.45 }));
    return uniqueObjectNames(out);
  }
  if (bp.genre === 'platform') {
    // v286 plataformas reais com vaos/checkpoint/meta (antes caia no objetivo generico)
    const plat=(name:string,x:number,y:number,z:number,sx=3,sz=3)=>out.push(obj('cube',name,'#65a30d',{x,y,z,sx,sy:0.45,sz,material:'grass',textureStrength:0.9,objective:'Plataforma de relva: salta os vãos sem cair'})); // v344 textura do que é
    plat('Plataforma inicial',0,-0.95,1,4,4); plat('Plataforma 2',0,-0.55,-4); plat('Plataforma 3',-2.6,-0.1,-8); plat('Plataforma 4',1.8,0.35,-12); plat('Plataforma checkpoint',0,0.8,-16,4,3.4); plat('Plataforma final',0,1.25,-21,4.4,4);
    out.push(obj('cube','Escada plataformas','#a16207',{x:-1.2,y:-0.35,z:-6,sx:1.2,sy:0.3,sz:2.4,rx:-18,material:'wood',objective:'Rampa/escada entre plataformas'}));
    out.push(obj('cylinder','Checkpoint plataformas','#38bdf8',{x:0,y:1.45,z:-16,sx:0.18,sy:1.5,sz:0.18,emissive:0.7,objective:'Checkpoint: cair volta aqui'}));
    out.push(obj('cylinder','Mastro da meta','#e2e8f0',{x:0,y:2.1,z:-21,sx:0.09,sy:1.9,sz:0.09,material:'metal',objective:'Mastro da meta'}));
    out.push(obj('cube','Bandeira meta plataformas','#facc15',{x:0.42,y:2.75,z:-21,sx:0.85,sy:0.5,sz:0.06,emissive:0.6,animation:'bounce',objective:'Bandeira da meta das plataformas'})); // v347 bandeira, não cone
    out.push(obj('cube','Bandeira checkpoint','#38bdf8',{x:0.34,y:2.0,z:-16,sx:0.7,sy:0.42,sz:0.06,emissive:0.6,animation:'bounce',objective:'Bandeira do checkpoint'}));
    for(const [x,z] of [[-3.4,-4],[3.6,-12]] as const) out.push(obj('cone','Árvore das plataformas','#16a34a',{x,y:0.1,z,sx:1.5,sy:2.6,sz:1.5,material:'leaves',textureStrength:0.9,objective:'Árvore com copa de folhas ao lado das plataformas'})); // v347 copa texturada, tronco no render
    [[0,-4],[-2.6,-8],[1.8,-12],[0,-16]].forEach(([x,z],i)=>out.push(obj('sphere',`Estrela plataforma ${i+1}`,'#facc15',{role:'item',collection:'Blueprint · Plataformas',x,y:0.45+i*0.45,z,sx:0.42,sy:0.42,sz:0.42,emissive:0.8,animation:'spin',objective:'Estrela da plataforma: apanha as 4 estrelas'})));
    return uniqueObjectNames(out);
  }
  if (bp.genre === 'sports') {
    // v272 futebol completo: campo com linhas, 2 balizas, equipas e GR.
    const penaltyScene = bp.variant === 'penalty'; // v290 penáltis focados na área, sem campo inteiro/equipas
    out.push(obj('cube','Relva do campo','#16a34a',{x:0,y:-1.02,z:penaltyScene?-14.5:-6,sx:18,sy:0.08,sz:penaltyScene?10:26,material:'grass',textureStrength:0.9,objective:'Relva plana do campo de futebol — sem floresta nem relevo'})); // v352 campo é campo
    const line = (name:string,x:number,z:number,sx:number,sz:number)=>out.push(obj('cube',name,'#f8fafc',{x,y:-0.97,z,sx,sy:0.05,sz,emissive:0.25,objective:'Linha do campo'}));
    if (penaltyScene) {
      line('Linha de fundo do penálti',0,-18,16,0.18);
      line('Linha da grande área',0,-11.5,11,0.16);
      line('Lateral esquerda da grande área',-5.5,-14.75,0.16,6.5);
      line('Lateral direita da grande área',5.5,-14.75,0.16,6.5);
      line('Linha da pequena área',0,-15.2,6,0.16);
      line('Lateral esquerda da pequena área',-3,-16.6,0.16,2.8);
      line('Lateral direita da pequena área',3,-16.6,0.16,2.8);
      for (let i=0;i<7;i++){const a=Math.PI*(0.15+i*0.117);out.push(obj('cube',`Meia-lua do penálti ${i+1}`,'#f8fafc',{x:Math.cos(a)*2.2,y:-0.97,z:-14.5+Math.sin(a)*2.2,sx:0.65,sy:0.05,sz:0.16,ry:-a*57.3,emissive:0.25}));}
    } else {
      line('Linha de meio-campo',0,-6,16,0.18); line('Linha lateral esquerda',-8,-6,0.18,24); line('Linha lateral direita',8,-6,0.18,24);
      line('Linha de fundo ataque',0,-18,16,0.18); line('Linha de fundo defesa',0,6,16,0.18);
      line('Área de ataque',0,-15.5,9,0.16); line('Área de defesa',0,3.5,9,0.16);
      for (let i=0;i<16;i++){const a=i/16*Math.PI*2;out.push(obj('cube',`Círculo central ${i+1}`,'#f8fafc',{x:Math.cos(a)*2.4,y:-0.97,z:-6+Math.sin(a)*2.4,sx:1.05,sy:0.05,sz:0.2,ry:-a*57.3,emissive:0.3}));} // v351 linhas inteiras
      out.push(obj('sphere','Marca central','#f8fafc',{x:0,y:-0.95,z:-6,sx:0.35,sy:0.08,sz:0.35,emissive:0.4}));
    }
    const goal=(z:number,label:string)=>{
      for(const px of[-2.6,2.6]) out.push(obj('cylinder',`Poste ${label} ${px<0?'E':'D'}`,'#f8fafc',{x:px,y:0.15,z,sx:0.16,sy:2.3,sz:0.16,material:'metal',objective:'Poste da baliza'}));
      out.push(obj('cylinder',`Travessão ${label}`,'#f8fafc',{x:0,y:1.28,z,sx:0.16,sy:5.4,sz:0.16,rz:90,material:'metal',objective:'Travessão da baliza'}));
      out.push(obj('cube',`Rede ${label}`,'#e2e8f0',{x:0,y:0.1,z:z+(z<0?-0.7:0.7),sx:5.2,sy:2.2,sz:0.12,opacity:0.3,material:'smooth',objective:'Rede — bola aqui dentro é golo'}));
    };
    goal(-18,'ataque'); if (!penaltyScene) goal(6,'defesa');
    for(const [x,z] of (penaltyScene ? [[-8,-18],[8,-18]] : [[-8,-18],[8,-18],[-8,6],[8,6]]) as Array<[number,number]>) out.push(obj('cone','Bandeira de canto','#facc15',{x,y:-0.55,z,sx:0.35,sy:0.9,sz:0.35,emissive:0.3}));
    const penalty = bp.variant === 'penalty';
    out.push(obj('ball', 'Bola de futebol', '#f8fafc', { role:'item', collection:'Blueprint · Futebol', x:0, y:-0.62, z:penalty?-14.5:-6, sx:0.62, sy:0.62, sz:0.62, animation:'none', objective:penalty?'Bola na marca de penálti: remata (X) para a baliza':'Bola no centro: passa (Y), remata (X), marca golo' }));
    if (penalty) out.push(obj('sphere','Marca de penálti','#f8fafc',{x:0,y:-0.95,z:-14.5,sx:0.4,sy:0.08,sz:0.4,emissive:0.4,objective:'Marca de penálti'}));
    const mate=(name:string,x:number,z:number)=>out.push(obj('character',name,'#2563eb',{role:'npc',x,y:0,z,ry:180,animation:'walk',behavior:'patrol',objective:'Companheiro: apoia e recebe passes'}));
    const foe=(name:string,x:number,z:number)=>out.push(obj('character',name,'#dc2626',{role:'enemy',x,y:0,z,ry:0,animation:'walk',behavior:'chase',objective:'Adversário: pressiona quem tem a bola'}));
    if (bp.variant === 'full11') {
      // v288 11 contra 11 a serio: jogador + 9 companheiros + GR contra
      // 10 adversarios + GR, em formacao (defesa/meio/ataque).
      const mates:[number,number][]=[[-6,2],[-2,2.5],[2,2.5],[6,2],[-5,-3],[-1.5,-3.5],[2,-3.5],[5.5,-3],[-2.5,-9]];
      const foes:[number,number][]=[[-6,-15],[-2,-15.5],[2,-15.5],[6,-15],[-5,-11],[-1.5,-10.5],[2,-10.5],[5.5,-11],[-2.5,-7.5],[3,-7]];
      mates.forEach(([x,z],i)=>mate(`Companheiro ${i+1}`,x,z));
      foes.forEach(([x,z],i)=>foe(`Adversário ${i+1}`,x,z));
    } else if (!penalty) {
      // v290 5 contra 5 equilibrado: tu+3 companheiros+GR contra
      // 4 adversários+GR (antes era 5 contra 4).
      mate('Companheiro esquerdo',-3.5,-8); mate('Companheiro direito',3.5,-8); mate('Companheiro avançado',0,-12);
      foe('Adversário esquerdo',-3,-11); foe('Adversário direito',3,-11); foe('Adversário central',0,-14.5); foe('Adversário recuado',-1.8,-9.5);
    }
    out.push(obj('character','Guarda-redes adversário','#f59e0b',{role:'enemy',x:0,y:0,z:-17.2,ry:0,animation:'idle',behavior:'guard',objective:'Guarda a baliza de ataque'}));
    if (!penalty) out.push(obj('character','Guarda-redes da tua equipa','#0ea5e9',{role:'npc',x:0,y:0,z:5.2,ry:180,animation:'idle',behavior:'guard',objective:'Guarda a tua baliza'}));
    return uniqueObjectNames(out);
  }
  if (bp.genre === 'fps' || bp.genre === 'survival') {
    // v293 ARENA A SÉRIO: antes eram só 3 inimigos + 2 coberturas sobre o
    // terreno genérico (planície/cidade com árvores/água) enquanto o
    // texto prometia «arena fechada com paredes, cobertura e spawns».
    out.push(...fpsArenaObjects(bp.seed || 0, bp.variant === 'survival-waves')); // v295
    return uniqueObjectNames(out);
  }
  if (bp.genre === 'fighting') { // v311 ringue a sério + rival com vida de ronda
    out.push(obj('character', 'Rival', '#7c3aed', { role:'enemy', x:0, y:0, z:-3.8, ry:0, animation:'idle', behavior:'chase', actorHealth:10, sx:1, sy:1, sz:1, objective:'Rival: ganha rondas por KO ou por mais vida aos 60s' }));
    out.push(obj('cube', 'Lona do ringue', '#334155', { x:0, y:-0.98, z:-2.2, sx:7, sy:0.14, sz:7, material:'canvas', objective:'Lona do ringue: luta frente a frente' }));
    for (const [px,pz] of [[-3.4,1.2],[3.4,1.2],[-3.4,-5.6],[3.4,-5.6]] as Array<[number,number]>)
      out.push(obj('cylinder', `Poste do ringue ${px<0?'E':'D'} ${pz>0?'frente':'fundo'}`, '#dc2626', { x:px, y:0.1, z:pz, sx:0.16, sy:2.2, sz:0.16, material:'metal', objective:'Poste do ringue' }));
    for (const ry of [0.55,0.95,1.35]) {
      out.push(obj('cube', `Corda fundo ${ry}`, '#f8fafc', { x:0, y:ry, z:-5.6, sx:6.8, sy:0.06, sz:0.06, objective:'Cordas do ringue' }));
      out.push(obj('cube', `Corda esquerda ${ry}`, '#f8fafc', { x:-3.4, y:ry, z:-2.2, sx:0.06, sy:0.06, sz:6.8, objective:'Cordas do ringue' }));
      out.push(obj('cube', `Corda direita ${ry}`, '#f8fafc', { x:3.4, y:ry, z:-2.2, sx:0.06, sy:0.06, sz:6.8, objective:'Cordas do ringue' }));
    }
    return uniqueObjectNames(out);
  }
  if (bp.genre === 'puzzle') {
    for (let i = 0; i < 8; i++) out.push(obj('cube', `Parede labirinto ${i + 1}`, '#64748b', { x:-6 + (i % 4) * 4, y:-0.3, z:-4 - Math.floor(i / 4) * 5, sx:3, sy:1.5, sz:0.6, material:'stone' }));
    out.push(obj('sphere', 'Meta do labirinto', '#38bdf8', { role:'item', x:6, y:-0.2, z:-13, sx:0.55, sy:0.55, sz:0.55, emissive:0.8, animation:'spin' }));
    return uniqueObjectNames(out);
  }
  out.push(obj('sphere', 'Objetivo', '#facc15', { role:'item', x:3, y:-0.1, z:-5, sx:0.5, sy:0.5, sz:0.5, emissive:0.7, animation:'bounce' }));
  return uniqueObjectNames(out);
}
export function applyBlueprintToProject(project: Studio3DProject, bp: GameBlueprint): Studio3DProject {
  if (!validateBlueprintSchema(bp).ok) return project; // v305 nenhum blueprint inválido chega à cena
  const sim = simulateBlueprintEcs(bp);
  if (!sim.ok) return project;
  const logic = sanitizeGameLogic(project.game?.logic);
  const rel = bp.relevant || {};
  // v284: blueprint novo = jogo novo. Regras/missoes/cheats/variaveis/
  // HUD/sistemas do genero anterior NAO herdam (so jogador escolhido).
  const rules: typeof logic.rules = [];
  for (const s of bp.systems.filter((x) => x.created).slice(0, 8)) {
    rules.push({ id:`ecs_${s.id}`.slice(0, 60), name:`${s.name}: ${s.variable}`, trigger:s.trigger === 'timer' ? 'timer' : 'interact',
      threshold:s.trigger === 'timer' ? 5 : undefined, action:'message', value:s.delta,
      message:`${s.name} · ${s.variable}`, enabled:true });
  }
  const foundPlayer = project.objects.find((o) => o.role === 'player');
  // v280: jogo novo nasce com jogador GLB animado (nao boneco JS); bola/
  // sprite/GLB escolhido pela pessoa mantem-se.
  const player = !foundPlayer ? makeDefaultGlbPlayer()
    : foundPlayer.kind === 'character'
      ? { ...makeDefaultGlbPlayer(), id: foundPlayer.id, name: foundPlayer.name || 'Personagem', x: foundPlayer.x, y: foundPlayer.y, z: foundPlayer.z, ry: foundPlayer.ry }
      : foundPlayer;
  const arenaWorld = bp.environment === 'arena'; // v293
  const world = normalizeWorld3D({ ...project.world, enabled:true, environment:bp.environment as WorldEnvironment,
    ...(arenaWorld ? { height:0, treeDensity:0, waterLevel:-1, ambientFx:'off' as const } : {}), // v293 arena: nada de colinas/árvores/água herdadas
    ...(bp.sceneKind === 'fishing' ? { height:0.35, treeDensity:0.15, waterLevel:0.3, volcano:false } : {}), // v347 lago junto ao cais, nunca água só no horizonte nem vulcão herdado
    ...(bp.genre === 'platform' ? { height:0.5, treeDensity:0.12, waterLevel:-1, volcano:false } : {}), // v347 plataformas acima do chão, sem lago/vulcão herdados
    ...cleanWorldPatch(bp.genre, bp.sceneKind, bp.variant || ''), // v352 cena limpa: sem floresta/relevo/água herdados no mapa do género
    biomes:[], mode:bp.sceneKind.startsWith('endless-metro') ? 'endless' : 'finite',
    size:bp.sceneKind.startsWith('endless-metro') ? 64 : 48, loopLength:48, lanes:3,
    autoRunSpeed:bp.sceneKind.startsWith('endless-metro') ? 6.5 : undefined,
    obstacleDensity:bp.sceneKind.startsWith('endless-metro') ? 0.62 : undefined,
    volcano:false, weather:'clear', timeOfDay: bp.genre === 'horror' || bp.genre === 'hide' || ['#0b1026','#05070f','#17122e'].includes(bp.palette?.sky || '') ? 'night' : 'day', // v332 terror/esconde sempre interior escuro/noite; v274 futebol/pesca nao herdam noite do jogo anterior (ecra preto)
    mapName:bp.title, mapDescription:bp.layout,
    seed:19415 + (bp.title.length * 131 + bp.genre.length * 17) }); // v284 seed do genero, nao do jogo anterior
  const nextLogic = sanitizeGameLogic({ ...DEFAULT_GAME_LOGIC, feedbackLog:[],
    coinsEnabled: !!rel.coins, coinValue:10, coinTarget:bp.sceneKind.startsWith('endless-metro') ? 30 : 10,
    menuEnabled:true, menuTitle:bp.title, menuSubtitle:bp.objective,
    menuStyle:bp.genre === 'racing' ? 'racing' : bp.genre === 'fps' || bp.sceneKind === 'endless-metro-shooter' || bp.variant === 'sandbox-football-shooter' ? 'neon' : bp.sceneKind === 'fishing' ? 'minimal' : 'classic',
    menuColor:bp.palette.menu, shopEnabled:!!rel.shop, settingsEnabled:rel.settings !== false,
    minimapEnabled:!!rel.minimap, gpsEnabled:!!rel.gps, chatEnabled:!!rel.chat,
    perspective:bp.genre === 'fps' ? 'first' : 'third', nameplates:rel.nameplates !== false,
    coverEnabled:!!rel.cover, staminaEnabled:!!rel.stamina, enemyAlertEnabled:bp.genre === 'horror' || bp.genre === 'hide' || bp.genre === 'tower' || bp.genre === 'fps' || bp.genre === 'survival' || bp.sceneKind === 'endless-metro-shooter' || bp.variant === 'sandbox-football-shooter',
    missions:[], cheats:{ ...DEFAULT_GAME_LOGIC.cheats, enabled:false, active:[] } as typeof logic.cheats,
    rules:rules.slice(-96), variables:{ ...bp.variables }, blueprint:bp, blueprintSyncedFor:undefined, // v267 novo blueprint ressincroniza painel/controlos/skill
    systems:{ ...DEFAULT_GAME_LOGIC.systems,
      spectatorEnabled:!!rel.spectator, spectatorOnDeath:!!rel.spectator,
      respawnEnabled:bp.genre === 'fps' || bp.genre === 'survival' || bp.sceneKind.startsWith('endless-metro') || bp.variant === 'sandbox-football-shooter',
      checkpointEnabled:!!rel.checkpoint||!!rel.gps, ammoEnabled:!!rel.ammo, inventoryEnabled:!!rel.inventory,
      killFeedEnabled:!!rel.killFeed, scoreboardEnabled:!!rel.teams && bp.variant !== 'penalty', teamsEnabled:!!rel.teams && bp.variant !== 'penalty', // v288 penaltis sem equipas completas
      roundTimerSeconds:bp.genre === 'hide' ? 90 : bp.genre === 'fighting' ? 60 : (bp.genre === 'sports' && bp.variant !== 'penalty') || bp.variant === 'sandbox-football' || bp.variant === 'sandbox-football-shooter' ? 180 : bp.genre === 'racing' ? 120 : 0, // v311 luta 60s/ronda // v292 triplo apito do futebol
      powerupsEnabled:!!rel.powerups,
      magazineSize:rel.ammo?12:0, reserveAmmo:rel.ammo?48:0 }, // v275 municoes nao herdam
    hud:cleanHudForGenre(bp.genre, bp.variant || '', bp.sceneKind, { ...DEFAULT_GAME_LOGIC.hud, scoreEnabled:rel.score !== false, coinsEnabled:!!rel.coins,
      healthEnabled:!!rel.health, ammoEnabled:!!rel.ammo,
      healthMax:100, healthIcon:'❤️', healthIconUrl:'' }), // v302 HUD só o essencial do género (FPS sem taça/moedas; ondas só sobrevivência)
    presentation:{ ...DEFAULT_GAME_LOGIC.presentation,
      deathStyle:bp.genre === 'racing' ? 'racing' : bp.genre === 'fps' || bp.sceneKind === 'endless-metro-shooter' || bp.variant === 'sandbox-football-shooter' ? 'neon' : bp.sceneKind === 'fishing' ? 'minimal' : 'classic',
      countdown:bp.genre === 'racing' || bp.genre === 'fighting' || bp.genre === 'sports' || bp.variant === 'sandbox-football' || bp.variant === 'sandbox-football-shooter',
      deathAnim:true, deathDrama:1, // v313 queda ao morrer ligada de nascença
      crowdSounds:bp.genre === 'sports' || bp.genre === 'fighting' || bp.variant === 'sandbox-football' || bp.variant === 'sandbox-football-shooter' },
  });
  const cleanObjects = (() => { const all = sceneObjects(bp, { ...player, role:'player',
      accessory: cleanPlayerAccessory(player.accessory, bp.genre, bp.sceneKind, bp.variant || '') as typeof player.accessory }); // v352
    const foreign = new Set(foreignSceneObjects(all, bp.genre, bp.sceneKind, bp.variant || '').map((o) => o.id));
    const kept = all.filter((o) => !foreign.has(o.id));
    // v354 futebol completo garantido: 5v5 com duas balizas visíveis no
    // outliner — se algo faltar (corte/herança), repõe sem duplicar.
    if (bp.genre === 'sports' && bp.variant !== 'penalty') {
      const has = (re: RegExp) => kept.some((o) => re.test(o.name));
      const count = (re: RegExp) => kept.filter((o) => re.test(o.name)).length;
      const goal = (z: number, label: string) => {
        for (const px of [-2.6, 2.6]) kept.push(obj('cylinder', `Poste ${label} ${px < 0 ? 'E' : 'D'}`, '#f8fafc', { x: px, y: 0.15, z, sx: 0.16, sy: 2.3, sz: 0.16, material: 'metal', objective: 'Poste da baliza' }));
        kept.push(obj('cylinder', `Travessão ${label}`, '#f8fafc', { x: 0, y: 1.28, z, sx: 0.16, sy: 5.4, sz: 0.16, rz: 90, material: 'metal', objective: 'Travessão da baliza' }));
        kept.push(obj('cube', `Rede ${label}`, '#e2e8f0', { x: 0, y: 0.1, z: z + (z < 0 ? -0.7 : 0.7), sx: 5.2, sy: 2.2, sz: 0.12, opacity: 0.3, material: 'smooth', objective: 'Rede — bola aqui dentro é golo' }));
      };
      if (!has(/Rede ataque/)) goal(-18, 'ataque');
      if (!has(/Rede defesa/)) goal(6, 'defesa');
      if (!has(/Bola de futebol/)) kept.push(obj('ball', 'Bola de futebol', '#f8fafc', { role: 'item', collection: 'Blueprint · Futebol', x: 0, y: -0.62, z: -6, sx: 0.62, sy: 0.62, sz: 0.62, animation: 'none', objective: 'Bola no centro: passa (Y), remata (X), marca golo' }));
      const mateSpots: Array<[string, number, number]> = [['Companheiro esquerdo', -3.5, -8], ['Companheiro direito', 3.5, -8], ['Companheiro avançado', 0, -12]];
      for (const [name, x, z] of mateSpots) if (count(/Companheiro/) < 3 && !has(new RegExp(name)))
        kept.push(obj('character', name, '#2563eb', { role: 'npc', x, y: 0, z, ry: 180, animation: 'walk', behavior: 'patrol', objective: 'Companheiro: apoia e recebe passes' }));
      const foeSpots: Array<[string, number, number]> = [['Adversário esquerdo', -3, -11], ['Adversário direito', 3, -11], ['Adversário central', 0, -14.5], ['Adversário recuado', -1.8, -9.5]];
      for (const [name, x, z] of foeSpots) if (count(/Adversário(?!.*Guarda)/) < 4 && !has(new RegExp(name)))
        kept.push(obj('character', name, '#dc2626', { role: 'enemy', x, y: 0, z, ry: 0, animation: 'walk', behavior: 'chase', objective: 'Adversário: pressiona quem tem a bola' }));
      if (!has(/Guarda-redes adversário/)) kept.push(obj('character', 'Guarda-redes adversário', '#f59e0b', { role: 'enemy', x: 0, y: 0, z: -17.2, ry: 0, animation: 'idle', behavior: 'guard', objective: 'Guarda a baliza de ataque' }));
      if (!has(/Guarda-redes da tua equipa/)) kept.push(obj('character', 'Guarda-redes da tua equipa', '#0ea5e9', { role: 'npc', x: 0, y: 0, z: 5.2, ry: 180, animation: 'idle', behavior: 'guard', objective: 'Guarda a tua baliza' }));
    }
    return kept; })(); // v352 só o género; v354 futebol completo 5v5
  return sanitizeStudio3DProject({ ...project, name:bp.title, world,
    objects:cleanObjects,
    game:sanitizeGame3DConfig({ ...DEFAULT_GAME3D, gamepadLayout:project.game?.gamepadLayout, enabled:true, objective:bp.objective,
      controlProfile:bp.genre==='sandbox'?'simulation':bp.genre==='horror'?'horror':bp.genre==='hide'?'hide':bp.genre, // v316+v317 // v288 blocos colocar/remover cameraFollow:true, cameraFollowMode:(bp.camera.mode==='first'?'behind':bp.camera.mode) as 'behind'|'front'|'side'|'top', // v264 first=perspetiva, follow continua behind
      cameraYaw:bp.camera.yaw, cameraPitch:bp.camera.pitch, cameraZoom:bp.camera.zoom,
      cameraMode:bp.camera.mode === 'first' ? '1ª pessoa' : bp.camera.mode === 'side' ? 'lateral' : bp.camera.mode === 'top' ? 'de topo' : 'atrás do jogador', // v290 etiqueta PT
      moveSpeed:speedProfileFor(bp.sceneKind.startsWith('endless-metro') ? 'endless' : bp.genre).walk, // v303 velocidade viva por genero
      customRules:[`Plano do jogo manda: ${bp.layout}`], logic:nextLogic }),
    updatedAt:Date.now() });
}
const GENRE_LABEL_PT: Record<string,string> = { endless:'Corrida infinita no metro', fishing:'Pesca', sandbox:'Sandbox voxel', sports:'Futebol', racing:'Corrida/kart', platform:'Plataformas 3D', fps:'Shooter FPS', survival:'Sobrevivência', fighting:'Luta', puzzle:'Puzzle/labirinto', adventure:'Aventura', city:'Cidade / mundo aberto', horror:'Terror', tower:'Tower Defense', hide:'Esconde-Esconde' }; // v316+v317
const ENV_LABEL_PT: Record<string,string> = { plains:'planície/campo de relva', forest:'floresta', mountains:'montanhas', desert:'deserto', snow:'neve', island:'ilha/lago', city:'cidade', canyon:'cânion', arena:'arena fechada' }; // v293
const SYSTEM_LABEL_PT: Record<string,string> = { coins:'moedas', health:'vida', ammo:'munições', weapons:'armas', inventory:'inventário', shop:'loja', settings:'definições', minimap:'minimapa', gps:'GPS', chat:'chat do jogo', spectator:'espectador', teams:'equipas', killFeed:'feed de abates', powerups:'power-ups', missions:'missões', stamina:'fôlego', cover:'cobertura', nameplates:'nomes sobre personagens', score:'pontos/contador', checkpoint:'checkpoint' };
export function blueprintMessage(bp: GameBlueprint, project?: Studio3DProject): string {
  // v290: etiquetas em português e contagens da cena FINAL aplicada
  // (objetos/papéis), separadas dos grupos de entidades do plano.
  const sim = simulateBlueprintEcs(bp);
  const on = Object.entries(bp.relevant).filter(([, v]) => v).map(([k]) => SYSTEM_LABEL_PT[k] || k).join(', ');
  const off = Object.entries(bp.relevant).filter(([, v]) => !v).map(([k]) => SYSTEM_LABEL_PT[k] || k).join(', ');
  const cameraLabel = bp.camera.mode === 'first' ? '1ª pessoa' : bp.camera.mode === 'side' ? 'lateral' : bp.camera.mode === 'top' ? 'de topo' : 'atrás do jogador';
  let counts = `Grupos de entidades do plano: ${bp.entities.length} (a contagem final de objetos aparece depois de aplicar a cena).`;
  if (project?.objects?.length) {
    const objs = project.objects;
    const role = (r:string)=>objs.filter((o)=>o.role===r).length;
    const players = role('player') + role('npc') + role('enemy');
    const detail = bp.genre === 'sports'
      ? bp.variant === 'penalty' ? `${players} pessoas em cena (tu + guarda-redes)`
        : bp.variant === 'full11' ? `${players} jogadores (11 contra 11)`
        : `${players} jogadores (5 contra 5)`
      : `${role('npc')} NPCs · ${role('enemy')} inimigos/monstros · ${role('item')} itens`;
    counts = `Cena final aplicada: ${objs.length} objetos no painel (nomes únicos) · ${detail} · ${bp.entities.length} grupos de entidades do plano.`;
  }
  // v293: a mensagem só afirma o que existe MESMO na cena aplicada —
  // contagem real de objetos da arena, não a promessa do plano.
  let verified = '';
  if (project?.objects?.length && (bp.genre === 'fps' || bp.genre === 'survival')) {
    const names = project.objects.map((o) => o.name);
    const walls = names.filter((n) => /^Parede .* da arena$/.test(n)).length;
    const covers = names.filter((n) => /^Cobertura .* da arena$/.test(n)).length;
    const playerObj = project.objects.find((o) => o.role === 'player');
    const foes = project.objects.filter((o) => o.role === 'enemy' && o.visible);
    const minFoe = playerObj && foes.length ? Math.min(...foes.map((o) => Math.hypot(o.x - playerObj.x, (o.z || 0) - (playerObj.z || 0)))) : 0;
    const mark = (ok: boolean) => ok ? '✓' : '✗ falta';
    verified = `• Verificado na cena aplicada: chão da arena ${mark(names.includes('Chão da arena FPS'))} · ${walls}/4 paredes · spawn ${mark(names.includes('Spawn do jogador'))} · ${covers} coberturas · munições ${mark(names.some((n) => /munições da arena/.test(n)))} · ${foes.length} inimigos (mais perto a ${minFoe.toFixed(0)} m do spawn) · ambiente ${normalizeWorld3D(project.world).environment === 'arena' ? 'arena fechada, sem árvores/água ✓' : 'NÃO é arena ✗'}.`;
  }
  // v295: rótulo nasce da cena/género reais, nunca do ambiente herdado
  const sceneEnvLabel = bp.variant === 'survival-waves' ? 'arena fechada de sobrevivência (ondas)' : bp.genre === 'fps' || bp.genre === 'survival' ? 'arena fechada' : bp.genre === 'sports' ? 'campo de relva' : bp.sceneKind === 'fishing' ? 'lago/cais' : bp.sceneKind.startsWith('endless-metro') ? 'túnel de metro fechado' : bp.genre === 'sandbox' ? 'mundo voxel' : bp.genre === 'racing' ? 'pista fechada' : bp.genre === 'platform' ? 'plataformas' : bp.genre === 'fighting' ? 'ringue' : bp.genre === 'puzzle' ? 'labirinto' : bp.genre === 'city' ? 'cidade viva com trânsito' : bp.variant === 'horror-cameras' ? 'posto de câmaras da casa' : bp.variant === 'horror-house' ? 'casa abandonada escura' : bp.genre === 'hide' ? 'quarto de objetos para te transformares' : bp.genre === 'horror' ? 'casa escura com lanterna' : bp.genre === 'tower' ? 'mapa de torres e caminho dos monstros' : ENV_LABEL_PT[bp.environment] || 'cenário do género';
  const cityVerified = bp.genre === 'city' && project?.objects?.length ? (()=>{const names=project.objects.map((o)=>o.name);const cars=project.objects.filter((o)=>/Carro NPC/.test(o.name)).length;const peds=project.objects.filter((o)=>/^Peão/.test(o.name)).length;const lights=project.objects.filter((o)=>o.kind==='traffic-light').length;const shops=CITY_SHOPS.filter((n)=>names.some((x)=>x.includes(n))).length;return `• Cidade verificada na cena: ruas em grelha ${names.some((n)=>/Rua /.test(n))?'✓':'✗ falta'} · ${shops} lojas nomeadas · ${lights} semáforos · ${cars} carros NPC em rotas (param no vermelho, travam por peões) · ${peds} peões nos passeios · comboio elevado ${names.some((n)=>/Comboio elevado/.test(n))?'✓':'✗ falta'} · o teu carro ${names.some((n)=>/O teu carro/.test(n))?'✓ (Y entra/sai)':'✗ falta'}.`;})() : ''; // v297 só o verificado
  const horrorVerified = bp.genre === 'horror' && project?.objects?.length ? `• Terror verificado na cena: casa escura ${project.objects.some((o)=>o.name==='Chão da casa escura')?'✓':'✗ falta'} · ${project.objects.filter((o)=>/^Chave /.test(o.name)).length}/3 chaves · saída trancada ${project.objects.some((o)=>o.name==='Saída trancada')?'✓':'✗ falta'} · monstro a patrulhar ${project.objects.some((o)=>o.name==='Monstro da casa')?'✓ longe do spawn':'✗ falta'} · lanterna com bateria no HUD, sem armas.` : ''; // v316
  const horrorVariantVerified = bp.genre === 'horror' && bp.variant && project?.objects?.length ? (bp.variant === 'horror-cameras'
    ? `• Câmaras verificadas na cena: ${project.objects.filter((o)=>/^Monitor da câmara/.test(o.name)).length}/5 monitores · ${project.objects.filter((o)=>/^Câmara /.test(o.name)).length}/5 câmaras nomeadas · monstro entre salas ${project.objects.some((o)=>o.name==='Monstro entre salas')?'✓':'✗ falta'} · flash de luz com bateria, sem armas.`
    : `• Casa abandonada verificada na cena: chão ${project.objects.some((o)=>o.name==='Chão da casa abandonada')?'✓':'✗ falta'} · monstro escondido na parede ${project.objects.some((o)=>o.name==='Monstro escondido na parede')?'✓':'✗ falta'} · porta de saída ${project.objects.some((o)=>/Porta de saída/.test(o.name))?'✓':'✗ falta'} · luz atordoa, sem armas.`) : ''; // v317 só o verificado
  const hideVerified = bp.genre === 'hide' && project?.objects?.length ? `• Esconde-esconde verificado na cena: ${project.objects.filter((o)=>/para transformar$/.test(o.name)).length}/6 objetos para te transformares · caçador ${project.objects.some((o)=>o.name==='Caçador do esconde-esconde')?'✓ a procurar':'✗ falta'} · tempo/estado escondido-detetado no HUD, sem armas.` : ''; // v317
  const towerVerified = bp.genre === 'tower' && project?.objects?.length ? `• Tower verificado na cena: caminho em S ${project.objects.some((o)=>/Caminho dos monstros/.test(o.name))?'✓':'✗ falta'} · base ${project.objects.some((o)=>o.name==='Base a defender')?'✓ (10 vidas)':'✗ falta'} · torres ${['Torre rápida','Torre forte','Torre de gelo'].filter((n)=>project.objects.some((o)=>o.name===n)).length}/3 tipos · ${project.objects.filter((o)=>o.role==='enemy').length} monstros da onda 1 · HUD moedas/vidas/onda.` : ''; // v316
  const wavesVerified = bp.variant === 'survival-waves' && project?.objects?.length ? `• Ondas verificadas na cena: sistema de ondas ligado · onda ${bp.variables.onda ?? 1} · ${project.objects.filter((o) => o.role === 'enemy' && o.visible).length} inimigos da onda · portão das ondas ${project.objects.some((o) => o.name === 'Portão de entrada das ondas') ? '✓' : '✗ falta'} · reabastecimento entre ondas ${project.objects.some((o) => /entre ondas/.test(o.name)) ? '✓' : '✗ falta'} · contador de onda/inimigos restantes no HUD.` : '';
  return [
    `🧩 **${bp.title} · ${GENRE_LABEL_PT[bp.genre] || 'Jogo'} em ${sceneEnvLabel}** — plano aplicado à cena · tentativa ${bp.attempt}: ${sim.detail}`,
    `• Mapa do plano: ${bp.layout}`,
    verified, wavesVerified, cityVerified, bp.variant ? horrorVariantVerified : horrorVerified, hideVerified, towerVerified,
    `• Câmara ${cameraLabel} · objetivo: ${bp.objective}`,
    `• ${counts}`,
    `• Só sistemas deste jogo ligados: ${on || 'nenhum extra'}. Desligados: ${off}.`,
    `• Entidades do plano: ${bp.entities.map((e) => e.name).join(' · ')}`,
    `• Sistemas: ${bp.systems.map((s) => `${s.name}${s.created ? ' (criado do zero)' : ''}`).join(' · ')}`,
    bp.missingSystems.length ? `• Não existia na aba e foi criado: ${bp.missingSystems.join(' · ')}.` : '• Todos os sistemas já existiam na aba Jogo 3D.',
    bp.learnedFromPrevious.length ? `• Aprendido da tentativa anterior: ${bp.learnedFromPrevious.join(' · ')}.` : '',
    bp.defaultsNote ? `• ${bp.defaultsNote}` : '', // v305
    bp.sources.length ? `• Fontes relevantes usadas: ${bp.sources.map((s, i) => `[${i + 1}] ${s.title} (${s.origin}) ${s.url}${s.attribution ? ` · ${s.attribution}` : ''}`).join(' · ')}` : '• Fontes: nenhuma fonte relevante deste género voltou (irrelevantes fora); plano pela base do género, sem inventar referências.',
  ].filter(Boolean).join('\n');
}
export const BLUEPRINT_ECS_KNOWLEDGE = 'ROTULOS AMBIENTE REAL SOBREVIVENCIA ONDAS SEM PERGUNTAS v295 (rotulos-ambiente-real-sobrevivencia-ondas-sem-perguntas-v295): titulo/resumo/plano nascem do ambiente REAL da cena aplicada (FPS=arena fechada, futebol=campo de relva, pesca=lago/cais), nunca do ambiente herdado (floresta/ilha do jogo anterior); audio segue hora do dia real (noite=tenso escuro, arena=tensa, nunca aventura leve luminosa a noite); FPS de sobrevivencia/ondas/zumbis liga sistema de ondas proprio (variavel onda + inimigos_restantes no HUD, portao das ondas, reabastecimento municoes/vida entre ondas, inimigos repostos mais resistentes) e a disposicao da arena varia com a seed do pedido; cria ja/sem perguntas suprime perguntas de refinamento em todos os generos e diz os defaults assumidos. ARENA FPS MAPA GENERO HIBRIDO v293 (arena-fps-mapa-genero-hibrido-v293): shooter FPS nasce em arena fechada a serio — chao de betao, 4 paredes, spawn marcado, coberturas, caixa de municoes/kit de vida, alvo e inimigos longe do spawn, ambiente arena plano sem arvores/agua/terreno generico e sem herdar ambiente do projeto anterior; texto so afirma objetos verificados na cena aplicada; hibrido visual+codigo compara cena com blueprint (FPS sem arena e equivalentes de genero sem mapa) logo na criacao, antes da mensagem final, e corrige num clique. HIBRIDO TRIPLO MINECRAFT FUTEBOL SHOOTER v292 (hibrido-triplo-minecraft-futebol-shooter-v292): Minecraft+futebol+shooter positivos = UM jogo triplo (nunca multi-parte nem duplo sem armas): mundo voxel + campo/balizas/bola/equipas/placar 180s + arena shooter com cobertura/inimigos longe do spawn/municoes; sistemas ammo/weapons/killFeed/minimap/cover ligados so no triplo, negado fora (sem tiros=duplo); controlos A colocar X chutar Y passar B remover F/RT disparar L recarregar. HIBRIDO MINECRAFT FUTEBOL v291 (hibrido-minecraft-futebol-cena-controlos-fontes-v291): Minecraft+futebol positivos = um so jogo hibrido com mundo voxel (blocos/base/crafting/inventario) E campo ao lado (linhas/circulo/2 balizas/redes/bola/equipas/guarda-redes/placar), controlos A colocar bloco X chutar Y passar B remover, fontes dos dois generos validadas; negado continua fora (Minecraft sem futebol=sandbox puro, futebol sem Minecraft=futebol puro). ETIQUETAS CONTAGENS PERGUNTAS MINECRAFT FUTEBOL v290 (etiquetas-contagens-perguntas-minecraft-futebol-v290): etiquetas PT sem genero/ambiente/sistema crus, perguntas so do que falta, contagem final de objetos separada de grupos de entidades e codigo-semente; Minecraft base/castelo completos com nomes unicos e monstro nas entidades; futebol 5v5 equilibrado, 11v11 22 jogadores, penaltis focados sem equipas/apito e spawn junto da bola. BLUEPRINT SEM HERANCA v284 (blueprint-sem-heranca-genero-v284). SISTEMAS GENERO/PAINEL SINCRONIZADO v267 (sistemas-genero-painel-sincronizado-v267): sistemas tradicionais, loja, GPS/minimapa, moedas e municoes HUD DESLIGADOS por omissao; so o genero/blueprint ou pedido explicito liga. Blueprint sincroniza uma vez controlos, skill/referencia, sistemas, HUD e perspetiva (fps/city nunca fica com skill Tower defense nem tudo ON); interruptores manuais depois persistem. Inimigo/NPC nunca parado sem objetivo. Jogador em pe com proporcoes humanas. Seletor de mapa no Estudio: aberto, fechado tunel metro, arena FPS, lago pesca. MAPA SUBWAY FECHADO/COMBINADO/NEGACOES v266 (mapa-subway-fechado-combinado-negacoes-v266): «cria um mapa fechado tipo Subway/tunel/3 faixas» e criar o JOGO endless fechado, nunca mapa generico aberto; mapa de aldeia continua mapa. Negacoes mandam: sem pistola/nao quero tiros = Subway puro, tiros sem metro = FPS sem comboios, sem imagem = sem capa, sem casas/moedas/aberto nao cria isso. Combinado aceita mapa Subway + imagem e «+ imagem». MAPA FECHADO SUBWAY v265 (mapa-fechado-subway-paredes-tunel-v265): Subway/endless e MAPA FECHADO, nunca aberto: so 3 lugares esquerda/meio/direita, paredes laterais junto a 1a e 3a faixa, arcos/teto de tunel, plataformas/luzes/sinais, comboios no meio do caminho; runtime recicla paredes/arcos/carris com a distancia e sem predios/decoracao da cidade a volta. BLUEPRINT MANDA CENA v253 (blueprint-manda-cena-v253): blueprint reconstrói mapa/objetos/câmara/paleta e liga só sistemas relevantes do género; Subway=3 vias carris/travessas comboios moedas pequenas sem armas/inventário/GPS; pesca=ilha/cais/barco/peixes/cana sem comboios/floresta antiga, oxigénio desce e peixes sobem no HUD. ECS BLUEPRINT FONTES v252: pesquisa referências sem copiar assets, Miniplex simula, mecânica em falta criada do zero, segunda tentativa aprende.';
// pesca-plataformas-formas-v347: cais sobre lago visível, peixes na água,
// plataformas só estrelas/checkpoint/bandeira, formas reconhecíveis.
export function validateGenreSceneFixes(): boolean {
  const base = sanitizeStudio3DProject({ name:'teste', objects:[], durationFrames:96, fps:24, shading:'solid', updatedAt:0 } as Studio3DProject);
  const fish = applyBlueprintToProject(base, buildGameBlueprint('cria já, sem perguntas, um jogo de pesca no lago', 'fishing', 'island', []));
  const lake = fish.objects.find((o) => o.name === 'Lago de pesca');
  const dock = fish.objects.find((o) => o.name === 'Cais de madeira');
  const fishes = fish.objects.filter((o) => /^Peixe \d+$/.test(o.name));
  const player = fish.objects.find((o) => o.role === 'player');
  const plat = applyBlueprintToProject(base, buildGameBlueprint('cria já, sem perguntas, um jogo de plataformas com estrelas', 'platform', 'plains', []));
  const stars = plat.objects.filter((o) => /^Estrela plataforma/.test(o.name));
  const dirtyBase = sanitizeStudio3DProject({ ...base, world: { ...base.world, environment: 'forest', height: 2.2, treeDensity: 0.9, waterLevel: 0.4 } } as Studio3DProject); // v352 floresta herdada
  const foot = applyBlueprintToProject(dirtyBase, buildGameBlueprint('cria já, sem perguntas, um jogo de futebol puro', 'sports', 'forest', []));
  const footWorld = normalizeWorld3D(foot.world);
  const footPlayer = foot.objects.find((o) => o.role === 'player');
  const voxel = applyBlueprintToProject(dirtyBase, buildGameBlueprint('cria já, sem perguntas, um mundo Minecraft voxel de blocos', 'sandbox', 'forest', []));
  const voxelWorld = normalizeWorld3D(voxel.world);
  return !!lake && !!dock && !!player
    && Math.abs(dock.x) < lake.sx / 2 && (dock.z || 0) > (lake.z || 0) - lake.sz / 2 && (dock.z || 0) < (lake.z || 0) + lake.sz / 2 // cais sobre o lago
    && fishes.length === 5 && fishes.every((f) => (f.rz || 0) === 0) && fishes.every((f) => Math.abs(f.x) < lake.sx / 2 && (f.z || 0) > (lake.z || 0) - lake.sz / 2 && f.y > lake.y) // peixes na água
    && fish.objects.some((o) => o.name === 'Linha da cana') && fish.objects.some((o) => o.name === 'Bóia')
    && normalizeWorld3D(fish.world).waterLevel >= 0.25 && normalizeWorld3D(fish.world).volcano === false
    && fish.game?.logic?.hud.healthEnabled === false && fish.game?.logic?.hud.ammoEnabled === false && fish.game?.logic?.systems.ammoEnabled === false
    && player.accessory === 'hat'
    && stars.length === 4 && plat.objects.some((o) => o.name === 'Bandeira meta plataformas' && o.kind === 'cube')
    && plat.objects.some((o) => /Árvore das plataformas/.test(o.name) && o.material === 'leaves')
    && plat.game?.logic?.hud.coinsEnabled === false && plat.game?.logic?.hud.healthEnabled === false
    && plat.game?.controlProfile === 'platform'
    && validateCleanGenreScene() // v352 cena limpa por género
    && footWorld.treeDensity === 0 && footWorld.height === 0 && footWorld.waterLevel === -1
    && foot.objects.some((o) => o.name === 'Relva do campo') && foot.objects.some((o) => o.name === 'Bola de futebol')
    && foreignSceneObjects(foot.objects, 'sports', 'sports').length === 0
    && footPlayer?.accessory === 'none' && !glbHasVisibleWeapon(footPlayer?.glb?.fileName || '')
    && voxelWorld.treeDensity === 0 && voxelWorld.height === 0
    && foreignSceneObjects(voxel.objects, 'sandbox', 'sandbox-voxel', 'sandbox-voxel').length === 0
    && voxel.objects.some((o) => /Bloco de relva/.test(o.name));
}
export function validateBlueprintEcs(): boolean {
  const src = [{ title:'Endless runner', url:'https://en.wikipedia.org/wiki/Endless_runner', origin:'Wikipedia EN', snippet:'lanes trains coins weapons' }];
  const bp = buildGameBlueprint('cria jogo endless tipo Subway Surfers com comboios e sistema de portais', 'endless', 'city', src);
  const sim = simulateBlueprintEcs(bp);
  const base = sanitizeStudio3DProject({ name:'teste', objects:[], durationFrames:96, fps:24, shading:'solid', updatedAt:0 } as Studio3DProject);
  const subway = applyBlueprintToProject(base, bp);
  const names = subway.objects.map((o) => o.name).join(' ');
  const fishBp = buildGameBlueprint('cria um jogo de pesca com oxigénio', 'adventure', 'forest', [{title:'PSO2',url:'https://example.com/pso2',origin:'FreeToGame',snippet:'sci-fi action rpg'},{title:'Battlefield REDSEC',url:'https://example.com/bf',origin:'FreeToGame',snippet:'shooter battle royale'},{title:'Fishing lake',url:'https://example.com/fish',origin:'FreeToGame',snippet:'fishing rod lake boat fish'}]); // v285 fontes irrelevantes fora
  const fish = applyBlueprintToProject(subway, fishBp);
  const fishNames = fish.objects.map((o) => o.name).join(' ');
  return sim.ok && bp.systems.some((s) => s.id === 'comboios-faixas')
    && bp.missingSystems.some((x) => /porta(l|is)/i.test(x)) && bp.variables.portais_usados === 0
    && /Comboio/.test(names) && /Carril/.test(names) && /Parede esquerda do túnel/.test(names) && /Parede direita do túnel/.test(names) && /Arco do túnel/.test(names) && subway.objects.filter((o) => /Parede .* do túnel/.test(o.name)).length >= 6 && subway.objects.filter((o) => /Parede .* do túnel/.test(o.name)).every((o) => Math.abs(o.x) >= 3.1 && o.sz >= 18) && subway.objects.filter((o) => /^Moeda/.test(o.name)).length===6 && subway.objects.filter((o) => /^Moeda/.test(o.name)).every((o) => o.sx <= 0.5 && (o.z||0)>-11) && subway.objects.some((o)=>/Perseguidor/.test(o.name))
    && subway.game?.logic?.systems.ammoEnabled === false && subway.game?.logic?.systems.inventoryEnabled === false
    && normalizeWorld3D(fish.world).environment === 'island' && normalizeWorld3D(fish.world).mode === 'finite'
    && /Peixe/.test(fishNames) && /Cais/.test(fishNames) && !/Comboio|Carril/.test(fishNames)
    && fish.game?.logic?.variables.peixes === 0 && fish.game?.logic?.variables.oxigenio === 100
    && fishBp.genre==='fishing' && fishBp.environment==='island' && fishBp.sources.length===1 && fishBp.sources[0].title.includes('Fishing') && blueprintMessage(fishBp, fish).includes('Pesca na margem · Pesca em lago/cais') && blueprintMessage(fishBp, fish).includes(`${fish.objects.length} objetos`) && !/fishing em island|killFeed|nameplates/.test(blueprintMessage(fishBp, fish)) && !blueprintMessage(fishBp).includes('PSO2') && fish.game?.logic?.systems.ammoEnabled === false && normalizeWorld3D(fish.world).timeOfDay==='day' && fish.game?.controlProfile==='fishing'
    && (()=>{const hy=applyBlueprintToProject(base,buildGameBlueprint('cria jogo tipo Subway Surfers com tiros, pistola e inimigos nas faixas','endless','city',[]));const hn=hy.objects.map(o=>o.name).join(' ');return hy.game?.logic?.blueprint?.sceneKind==='endless-metro-shooter'&&/Comboio/.test(hn)&&hy.objects.filter(o=>o.role==='enemy').length>=2&&hy.game?.logic?.systems.ammoEnabled===true&&hy.game?.logic?.systems.inventoryEnabled===false&&hy.game?.logic?.hud.ammoEnabled===true&&normalizeWorld3D(hy.world).mode==='endless'&&hy.game?.controlProfile==='endless';})()
    && buildGameBlueprint('cria jogo Subway sem pistola','endless','city',[]).sceneKind==='endless-metro'
    && buildGameBlueprint('cria Subway Surfers sem disparar alvos','endless','city',[]).sceneKind==='endless-metro'
    && (()=>{const f=applyBlueprintToProject(base,buildGameBlueprint('cria jogo de futebol completo com equipas balizas e guarda-redes','sports','plains',[]));const fn=f.objects.map(o=>o.name).join(' ');return /Bola de futebol/.test(fn)&&/Rede ataque/.test(fn)&&/Rede defesa/.test(fn)&&/Guarda-redes/.test(fn)&&f.objects.filter(o=>/Companheiro/.test(o.name)).length>=3&&f.objects.filter(o=>/Adversário/.test(o.name)).length>=3&&f.game?.logic?.systems.teamsEnabled===true&&f.game?.logic?.systems.scoreboardEnabled===true&&f.game?.logic?.systems.roundTimerSeconds===180&&f.game?.logic?.systems.ammoEnabled===false&&f.game?.logic?.variables.golos===0&&normalizeWorld3D(f.world).timeOfDay==='day'&&f.game?.controlProfile==='sports';})()
    && buildGameBlueprint('cria jogo Subway, não quero tiros','endless','city',[]).sceneKind==='endless-metro'
    && buildGameBlueprint('cria jogo de tiros sem metro nem comboios','fps','city',[]).sceneKind==='fps'
    && (()=>{const f2=applyBlueprintToProject(applyBlueprintToProject(base,buildGameBlueprint('shooter fps arena tiros','fps','city',[])),buildGameBlueprint('jogo de futebol equipas balizas','sports','plains',[]));return f2.game?.logic?.hud.ammoEnabled===false&&f2.game?.logic?.systems.ammoEnabled===false&&f2.game?.logic?.systems.magazineSize===0;})() // v275 sem heranca HUD/municoes
    && (()=>{const polluted=applyBlueprintToProject(base,buildGameBlueprint('shooter fps arena tiros missoes','fps','city',[]));const dirty={...polluted,game:{...polluted.game!,scoreTarget:999,lives:9,logic:{...polluted.game!.logic!,rules:[{id:'velha',name:'regra shooter',trigger:'attack' as const,action:'ammo' as const,value:5,enabled:true}],variables:{municoes:99,golos:7},missions:[{id:'m1',title:'missao velha',kind:'defeat',target:3,reward:10,enabled:true}] as never,cheats:{...polluted.game!.logic!.cheats,enabled:true} as never}}};const foot=applyBlueprintToProject(dirty as never,buildGameBlueprint('jogo de futebol equipas balizas','sports','plains',[]));const fl=foot.game!.logic!;const fish2=applyBlueprintToProject(foot,buildGameBlueprint('jogo de pesca no lago','fishing','island',[]));return fl.rules.every(r=>String(r.id).startsWith('ecs_'))&&fl.variables.municoes===undefined&&fl.variables.golos===0&&(fl.missions||[]).length===0&&fl.cheats?.enabled===false&&foot.game!.scoreTarget===30&&foot.game!.lives===3&&fish2.game!.logic!.variables.golos===undefined&&fish2.game!.logic!.variables.peixes===0&&fish2.game!.logic!.systems.teamsEnabled===false;})() // v284 sem heranca regras/variaveis/missoes/cheats/scoreTarget
    && (()=>{const kart=applyBlueprintToProject(base,buildGameBlueprint('cria jogo de kart com pista voltas checkpoints','adventure','forest',[]));const kn=kart.objects.map(o=>o.name).join(' ');return kart.game?.controlProfile==='racing'&&/Pista de kart/.test(kn)&&/Kart rival/.test(kn)&&/Checkpoint kart/.test(kn)&&kart.game?.logic?.systems.checkpointEnabled===true&&kart.game?.logic?.variables.voltas===0;})() // v286 kart
    && (()=>{const plat=applyBlueprintToProject(base,buildGameBlueprint('cria jogo de plataformas saltar entre plataformas checkpoint','adventure','forest',[]));const pn=plat.objects.map(o=>o.name).join(' ');return plat.game?.controlProfile==='platform'&&/Plataforma inicial/.test(pn)&&/Checkpoint plataformas/.test(pn)&&/Bandeira meta/.test(pn)&&plat.game?.logic?.systems.checkpointEnabled===true&&plat.game?.logic?.systems.ammoEnabled===false;})() // v286 plataformas
    && (()=>{const mc=applyBlueprintToProject(base,buildGameBlueprint('cria jogo estilo Minecraft sem futebol nem monstros','adventure','forest',[]));const mn=mc.objects.map(o=>o.name).join(' ');return mc.game?.controlProfile==='simulation'&&/Bloco de relva/.test(mn)&&/Mesa de crafting/.test(mn)&&!/Bola de futebol|Baliza|Companheiro|Monstro/.test(mn)&&mc.game?.logic?.systems.teamsEnabled===false&&mc.game?.logic?.variables.blocos_colocados===0&&mc.game?.logic?.variables.golos===undefined;})() // v288 minecraft sem futebol/monstros
    && (()=>{const fb=applyBlueprintToProject(base,buildGameBlueprint('cria futebol sem Minecraft','sandbox','plains',[]));const fn=fb.objects.map(o=>o.name).join(' ');return fb.game?.controlProfile==='sports'&&/Bola de futebol/.test(fn)&&!/Bloco de relva|crafting/.test(fn);})() // v288 futebol sem minecraft
    && (()=>{const p11=applyBlueprintToProject(base,buildGameBlueprint('futebol 11 contra 11 duas equipas completas','sports','plains',[]));return p11.objects.filter(o=>o.role==='npc').length===10&&p11.objects.filter(o=>o.role==='enemy').length===11&&p11.game?.logic?.systems.roundTimerSeconds===180;})() // v288 11v11
    && (()=>{const pen=applyBlueprintToProject(base,buildGameBlueprint('jogo de penáltis com guarda-redes sem Minecraft','adventure','forest',[]));const pn=pen.objects.map(o=>o.name).join(' ');return pen.game?.controlProfile==='sports'&&/Marca de penálti/.test(pn)&&pen.objects.filter(o=>/Companheiro|Adversário/.test(o.name)).length===0&&pen.game?.logic?.systems.teamsEnabled===false&&pen.game?.logic?.systems.roundTimerSeconds===0&&pen.game?.logic?.variables.tentativas===0;})() // v288 penaltis
    && buildGameBlueprint('Minecraft com campo de futebol','sports','plains',[]).genre==='sandbox'
    && buildGameBlueprint('futebol estilo Minecraft','sandbox','plains',[]).variant==='sandbox-football'
    && (()=>{const foot=applyBlueprintToProject(base,buildGameBlueprint('jogo de futebol equipas balizas','sports','plains',[]));return foot.game?.cameraZoom===2.05&&foot.game?.cameraPitch===32&&foot.game?.logic?.hud.scoreEnabled===false&&foot.game?.logic?.nameplates===false&&foot.game?.logic?.variables.golos===0;})() // v286 futebol camara/HUD limpo
    && (()=>{const fps=applyBlueprintToProject(base,buildGameBlueprint('cria shooter FPS primeira pessoa arena fechada','adventure','plains',[]));const foes=fps.objects.filter(o=>o.role==='enemy'&&o.visible);return fps.game?.logic?.blueprint?.genre==='fps'&&foes.length>=3&&foes.every(o=>Math.hypot(o.x||0,o.z||0)>10)&&fps.game?.logic?.perspective==='first'&&fps.game?.logic?.blueprint?.camera?.mode==='first'&&fps.game?.logic?.blueprint?.camera?.pitch===0&&fps.game?.logic?.systems.ammoEnabled===true;})() // v290 FPS sem palavra jogo/género genérico
    && (()=>{const castleBp=buildGameBlueprint('cria Minecraft com monstros e castelo','adventure','plains',[]);const castle=applyBlueprintToProject(base,castleBp);const cn=castle.objects.map(o=>o.name);const msg=blueprintMessage(castleBp,castle);return castleBp.variant==='sandbox-castle-monsters'&&castleBp.entities.some(e=>/Monstro/.test(e.name))&&cn.some(n=>/Muralha de trás do castelo/.test(n))&&cn.filter(n=>/^Torre /.test(n)).length===4&&cn.some(n=>n==='Monstro voxel')&&new Set(cn).size===cn.length&&msg.includes(`${castle.objects.length} objetos`)&&msg.includes('Sandbox voxel')&&!/sandbox em plains|killFeed|nameplates/.test(msg);})() // v290 castelo+monstro+nomes únicos+contagem final
    && (()=>{const hyBp=buildGameBlueprint('cria Minecraft + futebol com blocos campo bola balizas marcador','adventure','plains',[{title:'Voxel sandbox building',url:'https://example.com/a',origin:'FreeToGame',snippet:'minecraft voxel block crafting'},{title:'Soccer stadium',url:'https://example.com/b',origin:'FreeToGame',snippet:'soccer football ball stadium'}]);const hy=applyBlueprintToProject(base,hyBp);const hn=hy.objects.map(o=>o.name);const pl=hy.objects.find(o=>o.role==='player')!;const bl=hy.objects.find(o=>o.name==='Bola de futebol')!;return hyBp.variant==='sandbox-football'&&hyBp.sources.length===2&&hn.some(n=>/Bloco de relva/.test(n))&&hn.includes('Bola de futebol')&&hn.some(n=>/Rede ataque/.test(n))&&hn.some(n=>/Placar/.test(n))&&hyBp.relevant.teams&&hyBp.relevant.inventory&&Math.hypot(pl.x-bl.x,pl.z-bl.z)<3&&new Set(hn).size===hn.length;})() // v291 híbrido cena+fontes
    && (()=>{const baseMc=applyBlueprintToProject(base,buildGameBlueprint('cria Minecraft criativo sem monstros com casa','adventure','plains',[]));const bn=baseMc.objects.map(o=>o.name);return ['Chão da base','Parede de trás da base','Parede esquerda da base','Parede direita da base','Porta aberta da base','Telhado esquerdo da base'].every(n=>bn.includes(n))&&new Set(bn).size===bn.length;})() // v290 base completa
    && (()=>{const footBp=buildGameBlueprint('cria futebol completo','adventure','plains',[]);const foot=applyBlueprintToProject(base,footBp);const player=foot.objects.find(o=>o.role==='player')!;const ball=foot.objects.find(o=>o.name==='Bola de futebol')!;const msg=blueprintMessage(footBp,foot);return foot.objects.filter(o=>['player','npc','enemy'].includes(o.role||'')).length===10&&Math.hypot(player.x-ball.x,player.z-ball.z)<2&&footBp.entities.some(e=>/5|Tua equipa/.test(e.name))&&msg.includes('10 jogadores (5 contra 5)')&&!/sports em plains|killFeed|nameplates/.test(msg)&&new Set(foot.objects.map(o=>o.name)).size===foot.objects.length;})() // v290 futebol 5v5 spawn junto à bola
    && (()=>{const triBp=buildGameBlueprint('cria Minecraft + futebol + shooter com blocos campo bola balizas arena pistola inimigos','adventure','plains',[{title:'Voxel sandbox building',url:'https://example.com/a',origin:'FreeToGame',snippet:'minecraft voxel block crafting'},{title:'Soccer stadium',url:'https://example.com/b',origin:'FreeToGame',snippet:'soccer football ball stadium'},{title:'Arena shooter FPS',url:'https://example.com/c',origin:'FreeToGame',snippet:'shooter fps arena gun pistola'}]);const tri=applyBlueprintToProject(base,triBp);const tn=tri.objects.map(o=>o.name);const pl=tri.objects.find(o=>o.role==='player')!;const foes=tri.objects.filter(o=>/Inimigo shooter/.test(o.name));return triBp.variant==='sandbox-football-shooter'&&triBp.sources.length===3&&tn.includes('Bola de futebol')&&tn.some(n=>/Bloco de relva/.test(n))&&tn.some(n=>/Arena shooter|arena shooter/.test(n))&&foes.length===3&&foes.every(o=>Math.hypot(o.x-pl.x,(o.z||0)-(pl.z||0))>10)&&triBp.relevant.ammo&&triBp.relevant.weapons&&triBp.relevant.teams&&triBp.relevant.inventory&&tri.game?.controlProfile==='sandbox-sports-shooter'&&tri.game?.logic?.systems.ammoEnabled===true&&tri.game?.logic?.systems.teamsEnabled===true&&tri.game?.logic?.systems.roundTimerSeconds===180&&tri.game?.logic?.variables.golos===0&&tri.game?.logic?.variables.inimigos_abatidos===0&&new Set(tn).size===tn.length;})() // v292 triplo cena/sistemas/controlos
    && (()=>{const fpsBp=buildGameBlueprint('cria um jogo de tiro FPS arena fechada','adventure','forest',[]);const fps=applyBlueprintToProject(applyBlueprintToProject(base,buildGameBlueprint('jogo de pesca no lago','fishing','island',[])),fpsBp);const fn=fps.objects.map(o=>o.name);const msg=blueprintMessage(fpsBp,fps);const w=normalizeWorld3D(fps.world);return fpsBp.genre==='fps'&&fpsBp.environment==='arena'&&fn.includes('Chão da arena FPS')&&fn.filter(n=>/^Parede .* da arena$/.test(n)).length===4&&fn.includes('Spawn do jogador')&&fn.filter(n=>/^Cobertura .* da arena$/.test(n)).length>=4&&fn.some(n=>/Caixa de munições da arena/.test(n))&&fps.objects.filter(o=>o.role==='enemy').every(o=>Math.hypot(o.x,o.z||0)>10)&&w.environment==='arena'&&w.height===0&&w.treeDensity===0&&w.waterLevel===-1&&msg.includes('Verificado na cena aplicada')&&msg.includes('4/4 paredes')&&msg.includes('arena fechada')&&new Set(fn).size===fn.length;})() // v293 arena FPS real, sem herdar floresta/ilha
    && (()=>{const cityBp=buildGameBlueprint('cria já, sem perguntas, uma cidade viva com carros, trânsito, semáforos e peões','adventure','forest',[]);const city=applyBlueprintToProject(base,cityBp);const cn=city.objects.map(o=>o.name);const msg=blueprintMessage(cityBp,city);return cityBp.genre==='city'&&cityBp.environment==='city'&&city.game?.controlProfile==='city'&&cn.filter(n=>/^Carro NPC/.test(n)).length===4&&cn.filter(n=>/^Peão/.test(n)).length===6&&city.objects.filter(o=>o.kind==='traffic-light').length===16&&cn.some(n=>n==='O teu carro')&&cn.some(n=>/Comboio elevado/.test(n))&&cn.some(n=>/Loja Padaria Sol/.test(n))&&city.game?.logic?.systems.ammoEnabled===false&&city.game?.logic?.systems.teamsEnabled===false&&msg.includes('Cidade verificada na cena')&&msg.includes('cidade viva com trânsito')&&!msg.includes('floresta')&&new Set(cn).size===cn.length;})() // v297 cidade viva
    && buildGameBlueprint('cria Minecraft + futebol sem tiros','adventure','plains',[]).variant==='sandbox-football'
    && (()=>{const penBp=buildGameBlueprint('cria penáltis com guarda-redes','adventure','plains',[]);const pen=applyBlueprintToProject(base,penBp);const player=pen.objects.find(o=>o.role==='player')!;const ball=pen.objects.find(o=>o.name==='Bola de futebol')!;const msg=blueprintMessage(penBp,pen);return penBp.relevant.teams===false&&pen.objects.filter(o=>/Rede /.test(o.name)).length===1&&pen.objects.filter(o=>['player','npc','enemy'].includes(o.role||'')).length===2&&Math.abs(player.z-(ball.z+1.4))<0.01&&msg.includes('tu + guarda-redes')&&!/equipas completas.*ligados|killFeed/.test(msg);})() // v290 penáltis focados
    && (()=>{const fpsBp=buildGameBlueprint('cria já, sem perguntas, um jogo de tiro FPS à noite','adventure','forest',[]);const fps=applyBlueprintToProject(base,fpsBp);const msg=blueprintMessage(fpsBp,fps);const footBp=buildGameBlueprint('cria já, sem perguntas, um jogo de futebol','adventure','island',[]);const foot=applyBlueprintToProject(base,footBp);const fmsg=blueprintMessage(footBp,foot);return msg.includes('em arena fechada')&&!msg.includes('floresta')&&footBp.environment==='plains'&&fmsg.includes('em campo de relva')&&!fmsg.includes('ilha/lago');})() // v295 rótulos do ambiente real
    && (()=>{const svBp=buildGameBlueprint('cria já, sem perguntas, um FPS de sobrevivência com ondas de inimigos','adventure','forest',[]);const sv=applyBlueprintToProject(base,svBp);const sn=sv.objects.map(o=>o.name);const msg=blueprintMessage(svBp,sv);const a=fpsArenaObjects(1).find(o=>o.name==='Cobertura central da arena')!;const b=fpsArenaObjects(2).find(o=>o.name==='Cobertura central da arena')!;return svBp.variant==='survival-waves'&&svBp.title.includes('ondas')&&svBp.systems.some(s=>s.id==='ondas-sobrevivencia')&&sv.game?.logic?.variables.onda===1&&sv.game?.logic?.variables.inimigos_restantes===3&&sn.includes('Portão de entrada das ondas')&&sn.some(n=>/entre ondas/.test(n))&&sv.objects.filter(o=>o.role==='enemy').length===3&&msg.includes('Ondas verificadas')&&msg.includes('arena fechada de sobrevivência')&&a.x!==b.x&&new Set(sn).size===sn.length;})() // v295 ondas + arena varia com seed
    && (()=>{const tri=applyBlueprintToProject(base,buildGameBlueprint('cria Minecraft + futebol + shooter com blocos campo bola pistola','adventure','plains',[]));const pureBp=buildGameBlueprint('cria já, sem perguntas, um jogo de futebol puro','sandbox-sports-shooter','plains',[]);const pure=applyBlueprintToProject(tri,pureBp);const pn=pure.objects.map(o=>o.name).join(' ');return pureBp.genre==='sports'&&!pureBp.variant&&pure.game?.controlProfile==='sports'&&/Bola de futebol/.test(pn)&&!/Bloco|crafting|Inimigo shooter|Caixa de munições/.test(pn)&&pure.game?.logic?.systems.ammoEnabled===false&&pure.game?.logic?.hud.healthEnabled===false&&pure.objects.length<60;})() // v311 futebol puro à primeira a partir do triplo
    && (()=>{const fightBp=buildGameBlueprint('cria já, sem perguntas, um jogo de luta 1 contra 1 com barra de vida e rondas','adventure','forest',[]);const fight=applyBlueprintToProject(base,fightBp);const fn=fight.objects.map(o=>o.name);return fightBp.genre==='fighting'&&fightBp.systems.some(x=>x.id==='rondas-luta')&&fightBp.variables.ronda===1&&fightBp.variables.vitorias_jogador===0&&fightBp.variables.vitorias_rival===0&&fightBp.variables.tempo_ronda===60&&fn.includes('Lona do ringue')&&fn.includes('Rival')&&fn.some(n=>/Corda/.test(n))&&fight.game?.controlProfile==='fighting'&&fight.game?.logic?.systems.roundTimerSeconds===60&&fight.game?.logic?.systems.ammoEnabled===false&&fight.game?.logic?.systems.spectatorEnabled===false&&fight.game?.logic?.hud.healthEnabled===true;})() // v311 luta com rondas melhor de 3
    && (()=>{const hBp=buildGameBlueprint('cria já, sem perguntas, um jogo de terror puro com lanterna e monstro','adventure','forest',[]);const h=applyBlueprintToProject(base,hBp);const hn=h.objects.map(o=>o.name);const msg=blueprintMessage(hBp,h);return hBp.genre==='horror'&&hBp.environment==='arena'&&h.game?.controlProfile==='horror'&&hn.includes('Saída trancada')&&hn.filter(n=>/^Chave /.test(n)).length===3&&hn.includes('Monstro da casa')&&h.objects.filter(o=>o.role==='enemy').every(o=>Math.hypot(o.x,o.z||0)>10)&&h.game?.logic?.systems.ammoEnabled===false&&h.game?.logic?.variables.chaves===0&&h.game?.logic?.variables.bateria===100&&msg.includes('Terror verificado')&&msg.includes('casa escura com lanterna')&&new Set(hn).size===hn.length;})() // v316 terror puro
    && (()=>{const tBp=buildGameBlueprint('cria já, sem perguntas, um tower defense com torres e ondas de monstros','adventure','forest',[]);const t=applyBlueprintToProject(base,tBp);const tn=t.objects.map(o=>o.name);const msg=blueprintMessage(tBp,t);return tBp.genre==='tower'&&!tBp.variant&&t.game?.controlProfile==='tower'&&tn.includes('Base a defender')&&['Torre rápida','Torre forte','Torre de gelo'].every(n=>tn.includes(n))&&tn.some(n=>/Caminho dos monstros/.test(n))&&t.objects.filter(o=>o.role==='enemy').length===3&&t.game?.logic?.variables.moedas===150&&t.game?.logic?.variables.vidas_base===10&&t.game?.logic?.variables.onda===1&&t.game?.logic?.systems.ammoEnabled===false&&msg.includes('Tower verificado')&&new Set(tn).size===tn.length;})() // v316 tower defense
    && (()=>{const cBp=buildGameBlueprint('cria já, sem perguntas, um jogo de terror a vigiar as camaras da casa e apontar a luz ao monstro','adventure','forest',[]);const c=applyBlueprintToProject(base,cBp);const cn=c.objects.map(o=>o.name);const msg=blueprintMessage(cBp,c);return cBp.genre==='horror'&&cBp.variant==='horror-cameras'&&cn.filter(n=>/^Monitor da câmara/.test(n)).length===5&&cn.filter(n=>/^Câmara /.test(n)).length===5&&cn.includes('Monstro entre salas')&&cn.includes('Flash de luz do posto')&&c.game?.logic?.variables.flashes_certos===0&&c.game?.logic?.systems.ammoEnabled===false&&msg.includes('Câmaras verificadas')&&msg.includes('posto de câmaras')&&new Set(cn).size===cn.length;})() // v317 terror câmaras
    && (()=>{const hBp=buildGameBlueprint('cria já, sem perguntas, um jogo de terror na casa abandonada com monstro escondido na parede para fugir','adventure','forest',[]);const h=applyBlueprintToProject(base,hBp);const hn=h.objects.map(o=>o.name);const msg=blueprintMessage(hBp,h);return hBp.genre==='horror'&&hBp.variant==='horror-house'&&hn.includes('Chão da casa abandonada')&&hn.includes('Monstro escondido na parede')&&hn.some(n=>/Porta de saída/.test(n))&&!hn.some(n=>/^Chave /.test(n))&&h.game?.logic?.variables.sustos===0&&msg.includes('Casa abandonada verificada')&&new Set(hn).size===hn.length;})() // v317 casa abandonada
    && (()=>{const pBp=buildGameBlueprint('cria já, sem perguntas, um jogo de esconde-esconde puro a transformar-me num objeto da cena','adventure','forest',[]);const p=applyBlueprintToProject(base,pBp);const pn=p.objects.map(o=>o.name);const msg=blueprintMessage(pBp,p);return pBp.genre==='hide'&&p.game?.controlProfile==='hide'&&pn.filter(n=>/para transformar$/.test(n)).length===6&&pn.includes('Caçador do esconde-esconde')&&p.game?.logic?.variables.tempo_restante===90&&p.game?.logic?.systems.roundTimerSeconds===90&&p.game?.logic?.systems.ammoEnabled===false&&p.game?.logic?.hud.healthEnabled===false&&msg.includes('Esconde-esconde verificado')&&new Set(pn).size===pn.length;})() // v317 esconde-esconde prop
    && (()=>{const cBp=buildGameBlueprint('cria já, sem perguntas, um jogo de terror a vigiar as camaras da casa','adventure','forest',[]);const c=applyBlueprintToProject(base,cBp);const cn=c.objects.map(o=>o.name);const hBp=buildGameBlueprint('cria já, sem perguntas, um jogo de terror na casa abandonada com monstro escondido na parede','adventure','forest',[]);const h=applyBlueprintToProject(base,hBp);const hn=h.objects.map(o=>o.name);const pBp=buildGameBlueprint('cria já, sem perguntas, um jogo de esconde-esconde a transformar-me num objeto','adventure','forest',[]);const p=applyBlueprintToProject(base,pBp);const pn=p.objects.map(o=>o.name);return cBp.palette.sky==='#05070f'&&normalizeWorld3D(c.world).timeOfDay==='night'&&cn.filter(n=>/^Etiqueta CAM [1-5] ·/.test(n)).length===5&&cBp.title==='Terror — Posto de Câmaras'&&normalizeWorld3D(h.world).timeOfDay==='night'&&hn.includes('Placa SAÍDA iluminada')&&hn.includes('Olhos do monstro na parede')&&!hn.includes('Monstro da casa abandonada')&&hBp.title==='Terror — Casa Abandonada'&&normalizeWorld3D(p.world).timeOfDay==='night'&&pn.filter(n=>/^Etiqueta (Cadeira|Vaso|Caixa|Candeeiro|Planta|Barril)$/.test(n)).length===6&&pBp.title==='Esconde-Esconde — Virar Objeto';})() // v332 noite/etiquetas/titulos
    && (()=>{const eBp=buildGameBlueprint('cria já, sem perguntas, um jogo estilo Subway Surfers puro com moedas e foguete','adventure','forest',[]);const e=applyBlueprintToProject(base,eBp);return eBp.genre==='endless'&&eBp.sceneKind==='endless-metro'&&e.game?.logic?.hud.healthEnabled===false&&e.game?.logic?.hud.coinsEnabled===true&&e.game?.logic?.systems.ammoEnabled===false;})(); // v318 endless puro sem vida/tiros
}
