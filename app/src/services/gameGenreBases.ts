// v268: pesquisar -> validar -> confirmar -> gerar. Bases de género
// reutilizáveis: cada modo tem mapa/câmara/controlos/sistemas próprios;
// só o necessário liga. Confirmação da pessoa vira base aprendida.
import { pureGenreAsk, stripNegatedTerms } from './chatGalleryTasks'; // v311 puro nasce limpo // v273 negações em todo o matching
export const gameGenreBasesVersion = 'terror-camaras-casa-esconde-esconde-loja-skins-v317 terror-tower-defense-v316 cidade-viva-transito-npc-v297 ia-super-confianca-verificada-v296 rotulos-ambiente-real-sobrevivencia-ondas-sem-perguntas-v295 arena-fps-mapa-genero-hibrido-v293'; // v293 texto só promete o que a cena cria e o híbrido verifica
export interface GenreBase { id: string; label: string; match: RegExp; map: string; camera: string; controls: string; systemsOn: string[]; systemsOff: string[]; rules: string[]; questions: string[] }
export const GENRE_BASES: GenreBase[] = [
  { id:'endless-metro', label:'Endless Runner fechado (metro)', match:/subway|endless|metro|comboio/i, map:'Corredor fechado: 3 faixas (esquerda/meio/direita), paredes laterais, arcos/teto de túnel, carris, comboios e barreiras no caminho', camera:'Atrás do jogador, horizonte direito', controls:'◀ ▶ mudar de faixa · saltar · agachar · deslizar câmara', systemsOn:['moedas','power-ups do género (íman, foguete/jetpack, super salto, prancha, multiplicador)','pontos/distância/multiplicador','perseguidor e tropeçar','missões e recorde','menu'], systemsOff:['armas/tiros/mira','inventário','GPS','espectador','kill feed','equipas'], rules:['Corre sozinho e acelera','Subway puro: sem disparar alvos nem armas — tiros só se a pessoa pedir explicitamente (aí vira híbrido)','Velocidade sobe com a distância; padrões justos, sempre uma faixa livre','Bater de frente termina; roçar tropeça e o guarda aproxima — segundo tropeço seguido apanha','Sem barra de vida no endless puro','Moedas em linhas nas faixas','Power-ups apanháveis nas faixas com efeito real e tempo no HUD'], questions:['Túnel fechado ou estação aberta?'] },
  { id:'fps', label:'Shooter FPS / arena', match:/shooter|fps|tiros|pistola|disparar/i, map:'Arena fechada FPS: chão de betão, 4 paredes, spawn marcado, coberturas, caixa de munições e inimigos longe do spawn; sem árvores/água/terreno genérico dentro', camera:'1ª pessoa, mira central, arma visível na mão', controls:'Mover · mirar (deslizar) · disparar · recarregar · saltar', systemsOn:['munições/recarregar','vida','inimigos com objetivo','minimapa'], systemsOff:['moedas de corrida','faixas endless','GPS'], rules:['Disparar gasta munições','Inimigos perseguem/protegem-se','Cobertura bloqueia tiros'], questions:['1ª ou 3ª pessoa?','Arena fechada ou mapa aberto?'] },
  { id:'fishing', label:'Pesca', match:/pesca|peixe|fishing|cana/i, map:'Lago/cais com água, barco, peixes visíveis, cana e bóia', camera:'Atrás/lado do pescador, vê a água e a bóia', controls:'Mover no cais · lançar cana (interagir) · recolher quando o peixe morde', systemsOn:['cana e bóia','lançar/recolher','contador de peixes','pontos','oxigénio só se mergulhar'], systemsOff:['munições','comboios','kill feed','equipas','inventário','GPS'], rules:['Lançar a cana para a água e esperar a bóia mexer','Peixe morde com tempo de reação: recolher a tempo apanha e soma no contador','Cada peixe vale pontos; sem peixe, lança outra vez'], questions:['No cais, no barco ou a mergulhar?'] },
  { id:'racing', label:'Corrida', match:/corrida|racing|carro|moto|kart/i, map:'Pista fechada com curvas, limites e meta', camera:'Atrás do veículo', controls:'Acelerar · travar · virar · turbo', systemsOn:['velocidade','voltas/tempo','minimapa'], systemsOff:['munições','inventário','faixas endless'], rules:['Voltas e tempo contam','Bater abranda'], questions:['Carro, moto ou kart?','Pista na cidade, no campo ou noutro cenário?'] },
  { id:'platform', label:'Plataformas 3D', match:/plataforma|platformer|saltar entre/i, map:'Plataformas com vãos, escadas e checkpoints', camera:'Atrás/lado, segue o jogador', controls:'Mover · saltar · impulso · agachar', systemsOn:['estrelas','checkpoint','bandeira/meta'], systemsOff:['munições','equipas','GPS'], rules:['Cair volta ao checkpoint'], questions:['Fácil ou difícil?'] },
  { id:'sandbox-voxel', label:'Sandbox voxel (estilo Minecraft)', match:/minecraft|voxel|sandbox|blocos|construir mundo|construcao livre/i, map:'Mundo voxel de blocos (terra/relva/pedra/madeira), árvores, base/casa e mesa de crafting; estilo próprio, sem assets copiados', camera:'3ª pessoa atrás, vê o jogador e os blocos à volta', controls:'Mover · saltar · colocar bloco (A) · remover bloco (X) · usar/abrir (Y) · deslizar câmara', systemsOn:['blocos colocáveis/removíveis','inventário de blocos','vida','base/casa','crafting simples'], systemsOff:['futebol/equipas/placar','armas/tiros','munições','kill feed','moedas endless','GPS'], rules:['Partir, recolher e colocar blocos constrói a base','Monstros só se a pessoa pedir (sem monstros = pacífico/criativo)','Sem futebol nem sistemas de outro jogo — extras só se a pessoa pedir','Objetivo aberto: construir e explorar'], questions:['Criativo pacífico ou sobrevivência com monstros?','Base casa, castelo ou cidade?'] },
  { id:'city', label:'Cidade / mundo aberto', match:/cidade|mundo aberto|transito|trânsito|peoes|peões|semaforo|semáforo/i, map:'Cidade em grelha: ruas com faixas e passadeiras, passeios, prédios e lojas nomeadas, semáforos funcionais, carros NPC em rotas, peões nos passeios e comboio elevado decorativo', camera:'3ª pessoa atrás, vê rua, carros e peões', controls:'Mover · sprint · entrar/sair do carro (Y) · conduzir · câmara', systemsOn:['ruas e passeios','semáforos por eixo','carros NPC em rotas (param no vermelho)','peões nos passeios','lojas nomeadas','carro do jogador (entrar/sair e conduzir)','minimapa'], systemsOff:['armas/tiros','munições','kill feed','equipas/placar','faixas endless','inventário'], rules:['Carros NPC param no vermelho e travam por peões/jogador à frente — nunca atropelam por defeito','Peões andam nos passeios e atravessam nas passadeiras','Entra no teu carro com Y, conduz pelas ruas e sai com Y','Sem armas nem sistemas de outro jogo — extras só se a pessoa pedir'], questions:['Cidade de dia ou à noite?','Com missões ou só explorar/conduzir?'] },
  { id:'adventure', label:'Aventura / RPG', match:/aventura|rpg|missao|missão|aldeia|castelo/i, map:'Mundo aberto com casas, NPCs e missões', camera:'3ª pessoa atrás', controls:'Mover · interagir · saltar', systemsOn:['missões','NPCs','vida','inventário'], systemsOff:['kill feed','faixas endless','cidade viva: comboio elevado decorativo, lojas nomeadas, NPCs a andar na rua, entrar/sair do carro, vários POV (só se a pessoa pedir)'], rules:['Falar com NPC dá missão','Completar missão dá recompensa','Cidade viva (comboio/lojas/carro/POV) só entra se a pessoa pedir — desligado por defeito'], questions:['Aldeia, floresta ou castelo?'] },
  { id:'sports', label:'Futebol / desporto de bola', match:/futebol|penaltis?|baliza|golo|guarda-redes|11 contra 11|11v11|bola|desporto|basquete|soccer/i, map:'Campo de relva fechado com linhas, círculo central, áreas, duas balizas com postes/travessão/redes e bandeiras de canto', camera:'Atrás/lado elevado, vê jogador, bola e baliza', controls:'Correr · sprint · passar (Y) · chutar/rematar (X) · deslizar câmara', systemsOn:['placar','tempo de jogo','equipas (companheiros e adversários)','guarda-redes','passe e remate','contagem decrescente e público'], systemsOff:['armas/tiros','munições','inventário','GPS','kill feed','espectador','moedas endless'], rules:['Bola com física: rola, ressalta e entra na baliza = golo no placar','Companheiros apoiam e adversários pressionam; guarda-redes guarda a baliza','Depois do golo volta ao centro; no fim do tempo o placar decide','Sem tiros nem sistemas de outros jogos — extras só se a pessoa pedir'], questions:['Contra IA ou treino livre?','Jogo curto (2 min) ou sem tempo?'] },
  { id:'fighting', label:'Luta 1 contra 1', match:/luta|fighting|ringue|boxe|murro|1 contra 1|1v1/i, map:'Ringue fechado frente a frente: lona, cordas e dois lutadores, sem armas de fogo nem GPS', camera:'Lateral, vê os dois lutadores e o ringue inteiro', controls:'Mover · soco (X) · pontapé (Y) · defender · saltar · agachar', systemsOn:['rondas melhor de 3 (Ronda 1/3)','vitórias dos dois no HUD','duas barras de vida','tempo de ronda 60s','KO ou decisão por vida no tempo'], systemsOff:['armas de fogo','munições','espectador','GPS','equipas/placar de futebol','moedas endless'], rules:['Melhor de 3 rondas: quem ganhar 2 rondas vence o combate','Ronda acaba por KO (vida a zero) ou aos 60s — quem tiver mais vida ganha a ronda','Entre rondas a vida repõe e os lutadores voltam às posições','Sem espectador/munições nem sistemas de outro género'], questions:[] },
  { id:'horror', label:'Terror — escapar no escuro', match:/terror|horror|assombrad|lanterna|medo/i, map:'Casa/corredor escuro fechado: paredes, portas, 3 chaves escondidas, saída trancada e monstro a patrulhar; sem gore', camera:'3ª pessoa atrás (ou 1ª se pedires), lanterna aponta para a frente', controls:'Mover · lanterna (Y) · recolher/abrir (X) · correr/fôlego · agachar furtivo', systemsOn:['lanterna com bateria','3 chaves para recolher','monstro que patrulha e persegue','sanidade/fôlego discreto','saída trancada até teres as chaves','sustos pontuais sem gore'], systemsOff:['armas de fogo','munições','equipas/placar','moedas endless','GPS','kill feed'], rules:['Recolhe as 3 chaves e foge pela saída','A bateria da lanterna gasta — apaga para poupar, mas o escuro sobe a tensão','O monstro patrulha e persegue quando te vê/ouve correr; agachar furtivo ajuda','Apanhado pelo monstro = derrota; escapar = vitória','Sem armas por defeito — defesa limitada só se pedires'], questions:[] }, // v316
  { id:'tower', label:'Tower Defense — defender a base', match:/tower defense|defesa da torre|defender a base|torres/i, map:'Mapa com caminho em S dos monstros até à base, grelha para torres e portão de entrada', camera:'De topo inclinada, vê caminho, torres e base', controls:'Cursor/toque colocar torre · melhorar · vender · iniciar onda · câmara', systemsOn:['caminho dos monstros','torres colocáveis com custo (rápida/forte/gelo)','moedas por abate','ondas crescentes','vidas da base','placa de vida nos monstros'], systemsOff:['armas na mão','equipas/placar','moedas endless','GPS','kill feed'], rules:['Monstros seguem o caminho até à base — cada um que passa tira 1 vida à base','Torres custam moedas: rápida dispara depressa, forte bate muito, gelo abranda','Abater monstros dá moedas para colocar/melhorar torres; vender devolve parte','Sobreviver às 5 ondas vence; base a zero perde'], questions:[] }, // v316
  { id:'hide', label:'Esconde-Esconde (prop)', match:/esconde[- ]?esconde|prop hunt|transformar.*objeto|virar objeto/i, map:'Casa/quarto com objetos para te transformares: cadeira, vaso, caixa, candeeiro, planta e barril; caçador NPC procura', camera:'3ª pessoa atrás; vês a tua forma de objeto e o caçador', controls:'Mover · tocar objeto/transformar (Y) · ficar quieto · câmara', systemsOn:['transformar em objeto da cena (forma e cor)','caçador com visão limitada','tempo para sobreviver escondido','estado escondido/detetado no HUD','trocar de objeto com recarga'], systemsOff:['armas/tiros','munições','equipas/placar','GPS','kill feed'], rules:['Toca num objeto e transformas-te nele — forma e cor iguais','Caçador deteta se te vir de perto; quieto e bem disfarçado passas despercebido','Sobreviver até ao fim do tempo vence; ser apanhado perde','Trocar de objeto tem recarga — não dá para fugir a trocar sem parar'], questions:[] }, // v317
  { id:'puzzle', label:'Puzzle / labirinto', match:/puzzle|labirinto|quebra/i, map:'Labirinto fechado com saída e chaves', camera:'Topo/atrás', controls:'Mover · interagir', systemsOn:['chaves','tempo','pontos'], systemsOff:['munições','equipas','kill feed'], rules:['Apanhar chave abre porta'], questions:['Com tempo ou sem pressa?'] },
];
const norm = (s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/1\s*[ªº]/g,'1a').replace(/3\s*[ªº]/g,'3a').replace(/\bprimeira pessoa\b/g,'1a pessoa').replace(/\bterceira pessoa\b/g,'3a pessoa'); // v290 1ª/3ª e primeira/terceira contam como dito
export function genreBaseFor(prompt:string): GenreBase {
  // v272 Subway puro: «sem disparar alvos/tiros/armas» nunca vira híbrido;
  // tiros só entram com pedido positivo explícito da pessoa.
  const t=stripNegatedTerms(prompt); // v273 «pesca sem comboios» não vira Subway; «não quero um jogo de tiros» não vira FPS
  const pure=pureGenreAsk(prompt); // v311 «futebol puro» nunca cai no híbrido anterior
  if(pure){const map:Record<string,string>={sports:'sports',fighting:'fighting',fishing:'fishing',endless:'endless-metro',sandbox:'sandbox-voxel',fps:'fps',racing:'racing',platform:'platform',puzzle:'puzzle',city:'city',horror:'horror',tower:'tower',hide:'hide'};const b=GENRE_BASES.find(x=>x.id===map[pure]);if(b)return b;}
  const endless=/subway|endless|metro|comboio/.test(t), shooter=/shooter|fps|tiros|pistola|dispar/.test(t);
  if(endless&&shooter) return {...GENRE_BASES[0],id:'endless-metro-shooter',label:'Híbrido Subway + tiros',systemsOn:[...GENRE_BASES[0].systemsOn,'pistola/munições','inimigos nas faixas','mira central'],systemsOff:['inventário','GPS','espectador','kill feed','equipas'],rules:[...GENRE_BASES[0].rules,'Disparar enquanto corre gasta munições']};
  // v291 híbrido Minecraft+futebol: os dois positivos = um só jogo com
  // mundo voxel E campo/bola/balizas/equipas (antes a 1ª menção apagava
  // o outro e a cena ficava sem bola/campo). Negado já saiu de t.
  const mc=/minecraft|voxel|sandbox|blocos|construir mundo/.test(t), foot=/futebol|penaltis?|baliza|golo|guarda-redes|11 contra 11|11v11/.test(t);
  // v292 HÍBRIDO TRIPLO: Minecraft+futebol+shooter positivos = um só
  // jogo com os três sistemas (antes o shooter caía no systemsOff do
  // híbrido duplo e a cena ficava sem arma/munições/inimigos de arena).
  if(mc&&foot&&shooter){const sb=GENRE_BASES.find(b=>b.id==='sandbox-voxel')!;return {...sb,id:'sandbox-football-shooter',label:'Híbrido triplo Minecraft + futebol + shooter',map:'Mundo voxel (blocos, árvores, base/crafting) com campo de futebol ao lado (linhas, duas balizas com redes, bola, equipas, placar) E arena shooter do outro lado (cobertura, inimigos, caixa de munições)',controls:'Analógico mover · A colocar bloco · X chutar · Y passar/usar · B remover bloco · F/RT disparar · L recarregar · Shift/LT sprint · deslizar câmara',systemsOn:['blocos colocáveis/removíveis','inventário de blocos','base/crafting','campo com linhas e duas balizas','bola com física','equipas e guarda-redes','placar e tempo 180s','pistola/mira central','munições/recarregar','inimigos de arena com cobertura','feed de abates','minimapa'],systemsOff:['moedas endless','GPS','espectador','loja'],rules:['Construir com blocos, jogar futebol e disparar nos inimigos da arena — três zonas, um mundo','Chutar (X)/passar (Y) junto à bola; disparar é F/RT (não confunde com chutar)','Adversários de futebol pressionam a bola, não matam; inimigos shooter ficam na arena, longe do spawn','Negado continua fora: «sem tiros» volta ao híbrido duplo, «sem futebol»/«sem Minecraft» não é triplo'],questions:[]};}
  if(mc&&foot){const sb=GENRE_BASES.find(b=>b.id==='sandbox-voxel')!;return {...sb,id:'sandbox-football',label:'Híbrido Minecraft + futebol',map:'Mundo voxel (blocos, árvores, base/crafting) com campo de futebol ao lado: linhas, círculo, duas balizas com redes, bola e placar',controls:'Analógico mover · A colocar bloco · X chutar · Y passar/usar · B remover bloco · Shift/LT sprint · deslizar câmara',systemsOn:['blocos colocáveis/removíveis','inventário de blocos','base/crafting','campo com linhas e duas balizas','bola com física','equipas e guarda-redes','placar e tempo 180s'],systemsOff:['armas/tiros','munições','kill feed','moedas endless','GPS/minimapa','espectador'],rules:['Construir com blocos e jogar futebol no mesmo mundo','Chutar (X) e passar (Y) junto à bola; golo soma no placar','Monstros só se pedidos; sem armas nem sistemas de outro jogo'],questions:[]};}
  // v288: a primeira menção positiva manda — «futebol estilo Minecraft»
  // é futebol voxel; «Minecraft com campo de futebol» é sandbox;
  // «Minecraft sem futebol»/«futebol sem Minecraft» já vêm sem o negado.
  let best: GenreBase | null = null; let bestAt = Infinity;
  for (const b of GENRE_BASES) { const m = b.match.exec(t); if (m && m.index < bestAt) { best = b; bestAt = m.index; } }
  return best || GENRE_BASES.find(b=>b.id==='adventure')!;
}

// v290: a ficha mostra a variante pedida (penáltis/11v11/castelo/
// monstros), não a base genérica — etiquetas, sistemas e contagens
// previstas batem com a cena que o blueprint vai aplicar.
export function presentedBaseForPrompt(prompt:string): GenreBase {
  const base=genreBaseFor(prompt); const t=norm(stripNegatedTerms(prompt));
  if(base.id==='sports'&&/penalti|livre direto|bola parada/.test(t)) return {...base,label:'Penáltis 3D',map:'Área de penálti focada: marca de penálti, meia-lua, uma baliza com postes/travessão/rede e guarda-redes',camera:'Atrás do jogador, a ver bola, marca e baliza',controls:'Apontar com deslize · rematar (X) · câmara',systemsOn:['bola com física','marca de penálti','guarda-redes','golos','tentativas'],systemsOff:['equipas completas','tempo/apito final','armas/tiros','munições','inventário','GPS','kill feed'],rules:['Rematar da marca de penálti','Guarda-redes tenta defender','Cada golo soma; tenta outra vez sem apito final'],questions:[]};
  if(base.id==='sports'&&/11 contra 11|11v11|onze contra onze|equipas completas|duas equipas de 11/.test(t)) return {...base,label:'Futebol 11 contra 11',map:'Campo completo de relva: linhas, círculo central, áreas, duas balizas e bandeiras de canto; 22 jogadores em campo',systemsOn:['22 jogadores (11 contra 11)','placar','tempo de jogo 180s','dois guarda-redes','passe e remate','contagem decrescente e público'],questions:[]};
  if(base.id==='fps'&&/sobrevivencia|ondas|vagas|zumbis|zombies/.test(t)) return {...base,label:'Sobrevivência FPS — ondas',map:'Arena fechada de sobrevivência: chão de betão, 4 paredes, spawn marcado, coberturas, portão de entrada das ondas e reabastecimento entre ondas; sem árvores/água dentro',systemsOn:['ondas de inimigos (contador de onda no HUD)','inimigos restantes no HUD','munições/recarregar','vida','reabastecimento entre ondas','minimapa'],systemsOff:['moedas de corrida','faixas endless','GPS','equipas/placar de futebol'],rules:['Derrotar todos os inimigos da onda avança a onda e repõe inimigos mais resistentes pelo portão','Entre ondas munições e vida reabastecem','Sobreviver o máximo de ondas; vida a zero termina'],questions:[]}; // v295 sobrevivência não é FPS renomeado
  if(base.id==='sandbox-voxel'){
    const castle=/castelo/.test(t), monsters=/monstro|zombie|zumbi|creeper/.test(t);
    if(castle||monsters) return {...base,label:castle?'Sandbox voxel com castelo':'Sandbox voxel com monstros',map:castle?'Planície voxel com castelo de pedra (muralhas, torres, porta e telhados), árvores e blocos recolhíveis':'Planície voxel com base completa (paredes, chão, porta e telhado), árvores, blocos recolhíveis e monstros',systemsOn:['blocos colocáveis/removíveis','inventário de blocos','vida',castle?'castelo de pedra':'base completa','crafting simples',...(monsters?['monstros']:[])],systemsOff:['futebol/equipas/placar','armas/tiros','munições','kill feed','moedas endless','GPS'],rules:['Partir, recolher e colocar blocos constrói e melhora a base',monsters?'Monstros aproximam-se do jogador; foge ou constrói proteção':'Sem monstros: pacífico/criativo','Sem futebol nem sistemas de outro jogo'],questions:castle&&monsters?[]:base.questions};
  }
  if(base.id==='horror'&&/camara|camera|vigiar|vigilancia|posto de|monitor/.test(t)) return {...base,label:'Terror — Posto de Câmaras',map:'Posto de vigilância com monitores das salas da casa (cozinha, corredor, biblioteca, quarto, entrada); monstro anda entre salas',camera:'Posto fixo: alternas câmaras e vês cada sala',controls:'Alternar câmara (◀ ▶) · flash de luz (Y) · câmara',systemsOn:['câmaras das salas para alternar','flash de luz com bateria','monstro que avança entre salas','3 flashes certos fazem o monstro fugir'],systemsOff:['armas de fogo','munições','equipas/placar','GPS','kill feed'],rules:['Vigia as câmaras: o monstro move-se entre salas em direção ao teu posto','Apontar luz/flash na sala certa faz o monstro recuar; 3 acertos e ele foge de vez','Flash na sala errada gasta bateria à toa','Se ele chegar ao posto sem o travares, és apanhado de surpresa'],questions:[]}; // v317
  if(base.id==='horror'&&/casa abandonada|abandonada|disfarcad|escondido na parede|na parede|fugir de casa|sair de casa/.test(t)) return {...base,label:'Terror — Casa Abandonada',map:'Casa abandonada escura: divisões, móveis velhos, monstro escondido/disfarçado na parede e porta de saída',systemsOn:['lanterna com bateria (luz como defesa)','monstro escondido na parede','objetivo sair/fugir da casa','sustos pontuais sem gore'],systemsOff:['armas de fogo','munições','equipas/placar','GPS','kill feed'],rules:['Explora a casa abandonada e foge pela saída','Monstro disfarçado na parede salta se passares perto sem luz apontada','Apontar a luz atordoa o monstro e dá tempo para fugir','Ser apanhado perde; sair da casa vence'],questions:[]}; // v317
  return base;
}
export function expectedSceneSummary(prompt:string):string{
  const base=presentedBaseForPrompt(prompt); const t=norm(stripNegatedTerms(prompt));
  if(base.label==='Penáltis 3D') return 'Cena prevista: 1 jogador + 1 guarda-redes + bola na marca de penálti; sem equipas completas nem apito.';
  if(base.label==='Futebol 11 contra 11') return 'Cena prevista: 22 jogadores no total (tu + 10 da tua equipa contra 11, com 1 guarda-redes em cada equipa) + bola no centro.';
  if(base.id==='sports') return 'Cena prevista: 10 jogadores no total (5 contra 5, com guarda-redes) + bola junto ao centro.';
  if(base.id==='sandbox-football-shooter') return 'Cena prevista: mundo voxel com base/crafting, campo ao lado (linhas, 2 balizas, bola, equipas, placar) E arena shooter (cobertura, inimigos longe do spawn, munições) — objetos dos três géneros visíveis no painel.';
  if(base.id==='sandbox-football') return 'Cena prevista: mundo voxel com base/crafting E campo ao lado (linhas, 2 balizas, bola, equipas, guarda-redes e placar) — objetos dos dois géneros visíveis no painel.';
  if(base.id==='sandbox-voxel') return /castelo/.test(t)?'Cena prevista: castelo voxel completo (muralhas, torres, porta e telhados), árvores e blocos com nomes únicos no painel.':'Cena prevista: base voxel completa (paredes, chão, porta e telhado), árvores e blocos com nomes únicos no painel.';
  if(base.id==='fishing') return 'Cena prevista: cais, água, barco, peixes, cana/bóia e contador de peixes; sem inimigos.';
  if(base.id==='racing') return /kart/.test(t)?'Cena prevista: pista fechada, kart do jogador, karts rivais, checkpoints, voltas e meta.':'Cena prevista: pista fechada, veículo do jogador, rivais, checkpoints, voltas e meta.';
  if(base.id==='platform') return 'Cena prevista: plataformas com vãos, escada/rampa, itens, checkpoint e bandeira/meta; sem armas.';
  if(base.label==='Sobrevivência FPS — ondas') return 'Cena prevista: arena fechada de sobrevivência com portão das ondas, 3 inimigos da onda 1 longe do spawn, reabastecimento entre ondas e contador de onda/inimigos restantes no HUD; sem árvores/água dentro.'; // v295
  if(base.id==='city') return 'Cena prevista: ruas em grelha com passadeiras, passeios, prédios/lojas nomeadas, semáforos, carros NPC em rotas, peões nos passeios, comboio elevado e o teu carro para entrar/conduzir; sem armas.'; // v297
  if(base.label==='Terror — Posto de Câmaras') return 'Cena prevista: posto com monitores das 5 salas, câmaras nomeadas, flash de luz com bateria e monstro a andar entre salas; sem armas/gore.'; // v317
  if(base.label==='Terror — Casa Abandonada') return 'Cena prevista: casa abandonada escura, monstro escondido na parede, lanterna com bateria e porta de saída para fugir; sem armas/gore.'; // v317
  if(base.id==='hide') return 'Cena prevista: quarto com cadeira, vaso, caixa, candeeiro, planta e barril para te transformares, caçador a procurar e tempo/estado no HUD; sem armas.'; // v317
  if(base.id==='horror') return 'Cena prevista: corredor/casa escura com lanterna, 3 chaves escondidas, saída trancada e monstro a patrulhar longe do spawn; sem armas/gore.'; // v316
  if(base.id==='tower') return 'Cena prevista: caminho em S, base com vidas, torres rápida/forte/gelo colocadas, monstros da onda 1 com placa de vida e HUD moedas/vidas/onda.'; // v316
  if(base.id==='fighting') return 'Cena prevista: ringue com lona/cordas, tu e o rival frente a frente, Ronda 1/3, vitórias 0–0, duas barras de vida e 60s no HUD; sem armas/espectador.';
  if(base.id==='fps') return 'Cena prevista: arena fechada com chão de betão, 4 paredes, spawn marcado, coberturas, caixa de munições e inimigos longe do spawn; sem árvores/água dentro.'; // v293
  return 'Cena prevista: mapa, câmara, controlos e sistemas só deste género.';
}
export interface PlanSource { title:string; url:string; origin:string; snippet?:string }
export interface GamePlan { prompt:string; baseId:string; label:string; sources:PlanSource[]; confidence:number; validation:string[]; createdAt:number; template?:number }
const PENDING='sm_pending_game_plan_v268', LEARNED='sm_genre_bases_learned_v268';
export function wantsDirectCreation(text:string):boolean{return /\b(direto|directo|ja|já|sem perguntas|sem confirmar|cria logo|faz logo)\b/i.test(norm(text))||/confirmo|confirmado/.test(norm(text));}
export function isPlanConfirmation(text:string):boolean{return /^(sim|confirmo|confirmado|ok|cria|faz|avanca|avança|✅)/i.test(text.trim())&&text.trim().length<60;}
export function loadPendingGamePlan():GamePlan|null{try{const p=JSON.parse(localStorage.getItem(PENDING)||'null');return p&&p.prompt?p:null;}catch{return null;}}
export function savePendingGamePlan(p:GamePlan|null):void{try{p?localStorage.setItem(PENDING,JSON.stringify(p)):localStorage.removeItem(PENDING);}catch{/* pequeno */}}
// v270: termos PT+EN por género — fontes inglesas (FreeToGame/Openverse)
// batiam zero com a base PT e o plano dizia "fontes fracas" mesmo com
// fontes boas; fontes irrelevantes saem do plano em vez de encher.
const SOURCE_TERMS: Record<string,string[]> = {
  'endless-metro':['metro','subway','endless','runner','train','comboio','tunel','tunnel','lane','faixa'],
  'endless-metro-shooter':['metro','subway','endless','runner','train','comboio','shooter','tiros','gun','pistola'],
  fps:['shooter','fps','arena','gun','tiros','pistola','first person','disparar'],
  fishing:['fishing','pesca','fish','peixe','lake','lago','boat','barco','rod','cana','dock','cais','angler'],
  racing:['racing','corrida','car','carro','kart','track','pista'],
  platform:['platform','plataforma','jump','saltar','platformer'],
  adventure:['adventure','aventura','rpg','quest','missao','village','aldeia'],
  sports:['soccer','futebol','football','ball','bola','stadium','campo','penalty','penalti'],
  'sandbox-voxel':['minecraft','voxel','sandbox','block','bloco','crafting','build','construir'],
  'sandbox-football':['minecraft','voxel','sandbox','block','bloco','crafting','soccer','futebol','football','ball','bola','stadium','campo'], // v291 fontes dos dois
  'sandbox-football-shooter':['minecraft','voxel','sandbox','block','bloco','crafting','soccer','futebol','football','ball','bola','stadium','campo','shooter','fps','arena','gun','tiros','pistola'], // v292 fontes dos três
  puzzle:['puzzle','labirinto','maze','quebra'],
  city:['city','cidade','traffic','transito','open world','mundo aberto','pedestrian','peoes','semaforo'], // v297
  fighting:['fighting','luta','ring','ringue','boxing','boxe','round','ronda','ko','versus','1v1'], // v311
  horror:['horror','terror','flashlight','lanterna','haunted','assombrado','monster','monstro','escape','escapar','dark','escuro'], // v316
  hide:['hide and seek','esconde-esconde','prop hunt','objeto','object','disguise','disfarce','hunter','cacador'], // v317
  tower:['tower defense','defesa da torre','tower','torre','waves','ondas','base','monsters','monstros'], // v316
};
export function validateGamePlan(prompt:string,sources:PlanSource[]):GamePlan{
  const base=genreBaseFor(prompt);
  const terms=[...(SOURCE_TERMS[base.id]||[]),...norm(`${base.label} ${base.map}`).split(/[^a-z0-9]+/).filter(x=>x.length>=5)];
  const scored=sources.map(s=>{const hay=norm(`${s.title} ${s.snippet||''} ${s.origin}`);
    const hits=terms.filter(term=>hay.includes(norm(term))).length;
    const gameOrigin=/freetogame|rawg|openverse|wikimedia|github/i.test(s.origin)?1:0;
    return {s,score:hits*2+gameOrigin};}).filter(x=>x.score>=3).sort((a,b)=>b.score-a.score);
  const relevant=scored.map(x=>x.s).slice(0,5);
  const validation:string[]=[];
  validation.push(relevant.length?`✓ ${relevant.length} fonte(s) relevantes batem com a base ${presentedBaseForPrompt(prompt).label} (irrelevantes fora)`:'⚠ Sem fontes relevantes agora — uso a base do género e assinalo a incerteza, sem inventar fontes');
  validation.push(base.systemsOn.some(s=>base.systemsOff.includes(s))?'✗ Sistemas contraditórios':'✓ Sistemas ligados/desligados sem contradição (só o necessário)');
  validation.push(`✓ Mapa/câmara/controlos definidos pela base do género — ao gerar, o híbrido visual+código confere a cena aplicada contra este plano antes da mensagem final e corrige o que faltar (ex.: FPS sem arena)`); // v293 sem afirmar «não herdado» sem verificar a cena
  if(base.id==='fishing') validation.push('✓ Pesca confirmada parte a parte: cana e bóia · lançar/recolher · peixe morde com reação · contador de peixes · sem comboios/munições');
  const hybrid=/hibrido|\+|mistura/.test(norm(prompt))||base.id.includes('-shooter')||base.id.includes('sandbox-')&&/futebol|shooter|tiro/.test(norm(prompt)); const confidence=20+(hybrid?12:25)+(relevant.length>=2?15:relevant.length===1?8:0); // v296 confiança verificada do plano: base+género+fontes; sobe com cena×plano e validação IA, nunca inflacionada
  return {prompt,baseId:base.id,label:presentedBaseForPrompt(prompt).label,sources:relevant,confidence,validation,createdAt:Date.now()}; // v290 variante na etiqueta do plano
}

// v271 (ideias adaptadas de concorrentes prompt-to-game, sem copiar):
// conceito/ficha antes de gerar, verbo central + loop + objetivo +
// vitoria/derrota, passos visiveis, ajustes proprios deste jogo e
// edicoes uma coisa de cada vez com checkpoint (backup).
export const CORE_LOOP: Record<string,{verb:string;loop:string;objective:string;winLose:string}> = {
  'endless-metro':{verb:'correr e desviar',loop:'correr → mudar de faixa/saltar → apanhar moedas → acelerar',objective:'ir o mais longe possível sem bater',winLose:'bater de frente termina já (sem barra de vida); tropeçar de lado avisa, 2.º seguido apanha; recorde de distância'},
  'endless-metro-shooter':{verb:'correr, desviar e disparar',loop:'correr → desviar → disparar nos inimigos → apanhar moedas/munições',objective:'sobreviver longe no túnel fechado',winLose:'bater de frente ou vida a zero termina; distância e abates contam'},
  fps:{verb:'mirar e disparar',loop:'mover → procurar cobertura → mirar/disparar → recarregar',objective:'derrotar os inimigos da arena',winLose:'vida a zero perde; limpar a arena vence a ronda'},
  fishing:{verb:'lançar e recolher',loop:'lançar a cana → esperar a bóia → recolher na mordida → contar peixe',objective:'apanhar peixes e somar pontos',winLose:'sem derrota dura: falhar a mordida perde o peixe e lança outra vez'},
  racing:{verb:'acelerar e curvar',loop:'acelerar → curvar → ultrapassar → completar voltas',objective:'terminar as voltas no melhor tempo',winLose:'bater abranda; tempo/voltas decidem'},
  platform:{verb:'saltar e explorar',loop:'mover → saltar vãos → apanhar itens → checkpoint',objective:'chegar ao fim da plataforma',winLose:'cair volta ao checkpoint; sem vida recomeça'},
  adventure:{verb:'explorar e cumprir missões',loop:'explorar → falar com NPC → missão → recompensa',objective:'completar missões e avançar a história',winLose:'vida a zero volta ao ponto seguro'},
  'sandbox-voxel':{verb:'explorar, recolher e construir',loop:'explorar → recolher blocos → colocar/construir → melhorar a base',objective:'construir a base e explorar o mundo voxel',winLose:'criativo sem derrota; sobrevivência perde vida e volta à base'},
  'sandbox-football':{verb:'construir e jogar futebol',loop:'recolher/colocar blocos → ir ao campo → passar/chutar → golo no placar',objective:'construir a base voxel e marcar golos no campo ao lado',winLose:'placar aos 180s decide o futebol; construir é livre, ninguém morre'},
  'sandbox-football-shooter':{verb:'construir, jogar futebol e disparar',loop:'recolher/colocar blocos → passar/chutar no campo → golo no placar → arena: cobertura, mirar/disparar, recarregar',objective:'base voxel + golos no campo + derrotar os inimigos da arena shooter',winLose:'placar aos 180s decide o futebol; vida a zero na arena respawn; construir é livre'},
  sports:{verb:'correr, passar e chutar',loop:'correr com a bola → passar → chutar → golo',objective:'marcar mais golos que o adversário',winLose:'placar no fim do tempo decide'},
  city:{verb:'explorar e conduzir na cidade',loop:'andar pelos passeios → entrar no carro → conduzir respeitando semáforos → explorar lojas/ruas',objective:'viver a cidade: explorar, conduzir e cumprir o objetivo pedido',winLose:'sem derrota dura por defeito; bater abranda, carros NPC travam por ti'},
  horror:{verb:'explorar no escuro e escapar',loop:'lanterna acesa → procurar chaves → fugir/esconder do monstro → abrir a saída',objective:'recolher as 3 chaves e escapar',winLose:'escapar vence; monstro apanhar-te perde'}, // v316
  hide:{verb:'esconder transformado em objeto',loop:'tocar objeto → transformar → ficar quieto → caçador passa → sobreviver ao tempo',objective:'sobreviver escondido até ao fim do tempo',winLose:'tempo a acabar escondido vence; caçador apanhar-te perde'}, // v317
  tower:{verb:'colocar torres e defender',loop:'colocar torres → onda de monstros → abates dão moedas → melhorar torres',objective:'sobreviver às 5 ondas sem a base cair',winLose:'base a zero perde; limpar a onda 5 vence'}, // v316
  fighting:{verb:'lutar ronda a ronda',loop:'aproximar → soco/pontapé → defender → KO ou tempo → próxima ronda',objective:'ganhar 2 rondas em melhor de 3',winLose:'KO ou mais vida aos 60s ganha a ronda; 2 rondas vencem o combate'},
  puzzle:{verb:'pensar e abrir caminho',loop:'explorar → apanhar chave → abrir porta → saída',objective:'sair do labirinto',winLose:'tempo a acabar (se ligado) recomeça o nível'},
};
export function coreLoopFor(plan:GamePlan){
  const base=presentedBaseForPrompt(plan.prompt);
  if(base.label==='Penáltis 3D') return {verb:'apontar e rematar',loop:'apontar → rematar da marca → guarda-redes defende ou é golo → tentar outra vez',objective:'marcar penáltis contra o guarda-redes',winLose:'sem apito final: golos e tentativas contam'};
  if(base.label==='Futebol 11 contra 11') return {verb:'correr, passar e chutar em equipa',loop:'22 jogadores em campo → passar → chutar → golo → reposição no centro',objective:'vencer com a tua equipa de 11 antes do apito',winLose:'placar aos 180s decide; ninguém morre'};
  return CORE_LOOP[plan.baseId]||CORE_LOOP.adventure;
}
// Perguntas so do que ainda nao foi dito (sem redundancia).
export function directCreationDefaults(prompt:string):string{ // v295 defaults assumidos quando «cria já/sem perguntas»
  const base=presentedBaseForPrompt(prompt);
  if(base.id==='sports') return 'contra IA, 5 contra 5, jogo de 180s com placar (penáltis/11v11 só se pedires)';
  if(base.label==='Sobrevivência FPS — ondas') return 'arena fechada, onda 1 com 3 inimigos, reabastecimento entre ondas';
  if(base.id==='fps') return '1ª pessoa, arena fechada, 3 inimigos longe do spawn';
  if(base.id==='fishing') return 'cais, cana e bóia, contador de peixes';
  if(base.id==='racing') return 'kart, pista fechada, 3 voltas';
  if(base.id==='platform') return 'dificuldade fácil, checkpoint a meio, bandeira no fim';
  if(base.id==='sandbox-voxel') return 'criativo pacífico, base casa, sem monstros (só se pedires)';
  if(base.id==='endless-metro'||base.id==='endless-metro-shooter') return 'túnel fechado, 3 faixas';
  if(base.id==='puzzle') return 'sem pressa de tempo, chaves e saída';
  if(base.id==='city') return 'cidade de dia, carros NPC com semáforos, peões nos passeios e o teu carro para conduzir'; // v297
  if(base.label==='Terror — Posto de Câmaras') return 'posto de câmaras das 5 salas, flash de luz com bateria, monstro entre salas, 3 flashes para ele fugir'; // v317
  if(base.label==='Terror — Casa Abandonada') return 'casa abandonada, monstro escondido na parede, luz atordoa, fugir pela saída'; // v317
  if(base.id==='hide') return 'transformar em objeto (cadeira/vaso/caixa), caçador com visão limitada, sobreviver 90s escondido'; // v317
  if(base.id==='horror') return 'casa escura, lanterna com bateria, 3 chaves, monstro a patrulhar, sem armas'; // v316
  if(base.id==='tower') return 'caminho em S, 150 moedas, torres rápida/forte/gelo, 5 ondas, 10 vidas da base'; // v316
  if(base.id==='fighting') return 'melhor de 3 rondas, 60s por ronda, duas barras de vida, KO ou decisão por vida no tempo'; // v311 defaults ditos
  if(base.id==='adventure') return 'aldeia com NPCs e missões';
  return 'mapa, câmara e controlos padrão do género';
}
export function openQuestions(plan:GamePlan):string[]{
  if(/sem perguntas|cria ja|faz logo|sem confirmar|cria logo/.test(norm(plan.prompt))) return []; // v295 «cria já/sem perguntas» suprime refinamento em todos os géneros
  const base=presentedBaseForPrompt(plan.prompt); const t=norm(stripNegatedTerms(plan.prompt));
  return base.questions.filter(q=>{
    const nq=norm(q);
    if(/tiros/.test(nq)&&/(tiros|pistola|dispar|sem tiros|sem armas)/.test(t)) return false;
    if(/tunel fechado|estacao aberta/.test(nq)&&/(fechado|tunel|aberta|estacao)/.test(t)) return false;
    if(/1a ou 3a/.test(nq)&&/(1a pessoa|3a pessoa|\bfps\b)/.test(t)) return false;
    if(/arena fechada|mapa aberto/.test(nq)&&/(arena|fechad|aberto)/.test(t)) return false;
    if(/cais|barco|mergulhar/.test(nq)&&/(cais|barco|mergulh)/.test(t)) return false;
    if(/carro|moto|kart/.test(nq)&&/(carro|moto|kart)/.test(t)) return false;
    if(/pista na cidade|campo ou noutro/.test(nq)&&/(cidade|campo|praia|deserto|neve|floresta|montanha)/.test(t)) return false;
    if(/facil ou dificil/.test(nq)&&/(facil|dificil|leve|normal|dificuldade)/.test(t)) return false;
    if(/com tempo|sem pressa/.test(nq)&&/(com tempo|sem tempo|sem pressa|temporizador|cronometro)/.test(t)) return false;
    if(/aldeia|floresta|castelo/.test(nq)&&base.id==='adventure'&&/(aldeia|floresta|castelo|cidade|ilha|deserto|neve)/.test(t)) return false;
    if(/criativo|sobrevivencia|monstros/.test(nq)&&/(criativo|pacifico|sem monstros|sobrevivencia|com monstros|monstro|zombie|zumbi)/.test(t)) return false;
    if(/base casa|castelo ou cidade/.test(nq)&&/(casa|castelo|cidade|base)/.test(t)) return false;
    if(/contra ia|treino livre/.test(nq)&&/(penalti|livre direto|11 contra 11|11v11|equipas|contra ia|treino)/.test(t)) return false;
    if(/jogo curto|sem tempo/.test(nq)&&/(penalti|livre direto|11 contra 11|11v11|180|3 min|sem tempo|curto)/.test(t)) return false;
    return true;
  });
}
export function isGamePlanCommand(text:string):boolean{
  return /^\/?(game plan|plano do jogo|templates|mostra(r)? (os )?templates|ver plano)\b/i.test(text.trim());
}
export function looksLikeGameUpdate(text:string):boolean{
  const t=norm(text);
  return /(atualiza|muda|transforma|converte|passa)/.test(t)&&/(subway|endless|metro|shooter|fps|tiros|pesca|corrida|futebol|penalti|minecraft|voxel|sandbox|plataforma|aventura|puzzle|tunel)/.test(t);
}

// v269: 3 templates de pré-visualização para escolher antes de gerar final.
export interface GameTemplate { n:number; name:string; desc:string; promptSuffix:string }
export function templatesFor(plan:GamePlan):GameTemplate[]{
  const base=presentedBaseForPrompt(plan.prompt);
  return [
    {n:1,name:'Fiel ao género',desc:`${base.map}. Visual clássico e claro, regras base.`,promptSuffix:'template 1 fiel ao género, visual clássico claro'},
    {n:2,name:'Visual forte / neon',desc:`Mesmo mapa e regras, estética neon/noite, luzes e contraste fortes.`,promptSuffix:'template 2 visual forte neon noite, luzes neon, contraste alto'},
    {n:3,name:'Leve e rápido',desc:`Mesmo género, menos objetos/decoração, mais leve no telemóvel e fácil.`,promptSuffix:'template 3 leve rápido, poucos objetos, fácil, leve no telemóvel'},
  ];
}
export function parseTemplateChoice(text:string):number|null{
  const t=norm(text);
  const m=t.match(/(?:template|modelo|opcao|opção|numero|número|n\.?|#)?\s*([123])\b/);
  if(/template|modelo|opcao|numero|escolho|quero o|fica o|melhor/.test(t)&&m) return Number(m[1]);
  if(/\b(um|primeiro|primeira)\b/.test(t)&&/template|modelo|opcao|escolho|quero|numero|melhor/.test(t)) return 1;
  if(/\b(dois|segundo|segunda)\b/.test(t)&&/template|modelo|opcao|escolho|quero|numero|melhor/.test(t)) return 2;
  if(/\b(tres|terceiro|terceira)\b/.test(t)&&/template|modelo|opcao|escolho|quero|numero|melhor/.test(t)) return 3;
  return null;
}
export function gamePlanMessage(plan:GamePlan):string{
  const base=presentedBaseForPrompt(plan.prompt); const core=coreLoopFor(plan); const qs=openQuestions(plan);
  return [`🎮 **Ficha do jogo — antes de gerar, confirma o plano** (confiança verificada do plano ${plan.confidence}% — sobe após cena verificada e validação IA Super)`,
  `**Passos:** ✓ pesquisar género/fontes · ✓ validar contra a base · ⏳ confirmar contigo · ○ gerar · ○ testar no Estúdio (checkpoint/backup antes de substituir)`,
  `**Tipo:** ${base.label} · **Verbo central:** ${core.verb}`,`**Loop:** ${core.loop}`,`**Objetivo:** ${core.objective}`,`**Vitória/derrota:** ${core.winLose}`,
  `**Mapa:** ${base.map}`,`**${expectedSceneSummary(plan.prompt)}**`,`**Câmara:** ${base.camera} · **Controlos:** ${base.controls}`,
  `**Liga só:** ${base.systemsOn.join(', ')}`,`**Fica desligado:** ${base.systemsOff.join(', ')}`,
  `**Ajustes deste jogo (só os dele):** ${base.systemsOn.join(' · ')} — pede um de cada vez (ex.: “mais rápido”, “menos inimigos”) e eu mudo só isso.`,
  `**Regras:** ${base.rules.join(' · ')}`,
  plan.sources.length?`🔎 **Fontes relevantes:** ${plan.sources.map(s=>`[${s.title}](${s.url}) (${s.origin})`).join(' · ')}`:'🔎 Sem fontes relevantes agora — base do género, sem inventar nem copiar assets.',
  `**Validação:**\n${plan.validation.join('\n')}`,
  qs.length?`❓ Só falta saber: ${qs.join(' ')}`:/sem perguntas|cria ja|faz logo|sem confirmar|cria logo/.test(norm(plan.prompt))?`✓ Sem perguntas (pediste direto) — defaults assumidos: ${directCreationDefaults(plan.prompt)}. Diz-me depois o que queres mudar.`:'✓ Sem perguntas redundantes — já disseste o essencial.', // v295
  `🎨 **3 templates — qual é o melhor?**\n${templatesFor(plan).map(t=>`**${t.n}. ${t.name}** — ${t.desc}`).join('\n')}`,
  'Toca num template (1/2/3), **✅ Confirmo** (usa o 1) ou corrige (ex.: “corrige: sem tiros”). Depois refinamos o escolhido uma coisa de cada vez; se algo ficar mal, mostra captura do erro e eu corrijo só isso.'].join('\n');
}
export function learnConfirmedBase(plan:GamePlan,positive=true):void{
  try{const list=JSON.parse(localStorage.getItem(LEARNED)||'[]');const next=[{baseId:plan.baseId,label:plan.label,prompt:plan.prompt.slice(0,160),positive,at:Date.now()},...(Array.isArray(list)?list:[])].slice(0,40);localStorage.setItem(LEARNED,JSON.stringify(next));}catch{/* opcional */}
}
export function validateGameGenreBases():boolean{
  const p=validateGamePlan('cria jogo Subway com tiros e comboios',[{title:'Metro endless runner',url:'https://example.com',origin:'Teste',snippet:'metro comboio endless runner'}]);
  const fish=validateGamePlan('cria um jogo de pesca no lago com cana',[
    {title:'Fishing lake boat game',url:'https://example.com/fish',origin:'FreeToGame',snippet:'fishing rod lake boat fish dock'},
    {title:'Farm Valley simulation',url:'https://example.com/farm',origin:'FreeToGame',snippet:'farm crops simulation'}]);
  return p.baseId==='endless-metro-shooter'&&p.confidence===40&&genreBaseFor('jogo de pesca no lago').id==='fishing'
    &&fish.baseId==='fishing'&&fish.sources.length===1&&fish.sources[0].title.includes('Fishing')
    &&gamePlanMessage(fish).includes('contador de peixes')&&gamePlanMessage(fish).includes('lançar/recolher')&&genreBaseFor('shooter fps arena').id==='fps'&&isPlanConfirmation('✅ Confirmo, cria o jogo')&&wantsDirectCreation('cria já sem perguntas')&&gamePlanMessage(p).includes('Fica desligado')&&gamePlanMessage(p).includes('Verbo central')&&gamePlanMessage(p).includes('Ajustes deste jogo')&&openQuestions(validateGamePlan('Subway shooter no túnel fechado com tiros',[])).length===0&&isGamePlanCommand('/templates')&&isGamePlanCommand('game plan')&&looksLikeGameUpdate('atualiza o jogo para Subway shooter no túnel fechado')&&templatesFor(p).length===3&&parseTemplateChoice('quero o template 2')===2&&parseTemplateChoice('o número dois parece melhor')===2&&genreBaseFor('cria Subway Surfers sem disparar alvos').id==='endless-metro'&&genreBaseFor('Subway, não quero tiros').id==='endless-metro'&&genreBaseFor('jogo de futebol com equipas e balizas').id==='sports'&&gamePlanMessage(validateGamePlan('jogo de futebol completo',[])).includes('guarda-redes')&&!gamePlanMessage(validateGamePlan('cria Subway no túnel fechado',[])).includes('Com tiros ou sem tiros')&&genreBaseFor('jogo de pesca sem comboios nem metro').id==='fishing'&&genreBaseFor('não quero um jogo de tiros, quero futebol').id==='sports'&&genreBaseFor('futebol sem tiros nem armas').id==='sports'&&genreBaseFor('jogo de tiros sem metro nem comboios').id==='fps'
    &&genreBaseFor('cria jogo estilo Minecraft sem futebol nem monstros').id==='sandbox-voxel'
    &&genreBaseFor('cria futebol sem Minecraft').id==='sports'
    &&genreBaseFor('não quero Minecraft, quero futebol 11 contra 11').id==='sports'
    &&genreBaseFor('não é futebol, é Minecraft').id==='sandbox-voxel'
    &&genreBaseFor('futebol estilo Minecraft com balizas').id==='sandbox-football'
    &&genreBaseFor('Minecraft com campo de futebol').id==='sandbox-football'
    &&genreBaseFor('jogo de penáltis com guarda-redes sem Minecraft').id==='sports'
    &&genreBaseFor('futebol na aldeia com equipas').id==='sports'
    &&openQuestions(validateGamePlan('Minecraft criativo sem monstros com casa',[])).length===0
    &&openQuestions(validateGamePlan('futebol 11 contra 11 equipas completas',[])).length===0
    &&openQuestions(validateGamePlan('cria plataformas fácil com estrelas',[])).length===0
    &&openQuestions(validateGamePlan('cria kart na cidade 3 voltas',[])).length===0
    &&openQuestions(validateGamePlan('cria shooter FPS 1ª pessoa arena fechada',[])).length===0
    &&openQuestions(validateGamePlan('cria Minecraft com monstros e castelo',[])).length===0
    &&openQuestions(validateGamePlan('cria já, sem perguntas, um jogo de futebol',[])).length===0&&gamePlanMessage(validateGamePlan('cria já, sem perguntas, um jogo de futebol',[])).includes('defaults assumidos')&&gamePlanMessage(validateGamePlan('cria já, sem perguntas, um jogo de futebol',[])).includes('contra IA') // v295 sem perguntas futebol
    &&openQuestions(validateGamePlan('cria já sem perguntas um shooter FPS de sobrevivência com ondas',[])).length===0&&presentedBaseForPrompt('FPS de sobrevivência com ondas').label.includes('ondas')&&gamePlanMessage(validateGamePlan('cria FPS de sobrevivência com ondas de inimigos',[])).includes('contador de onda') // v295
    &&presentedBaseForPrompt('penáltis com guarda-redes').label==='Penáltis 3D'
    &&!presentedBaseForPrompt('penáltis com guarda-redes').systemsOn.join(' ').includes('equipas')
    &&gamePlanMessage(validateGamePlan('futebol 11 contra 11 equipas completas',[])).includes('22 jogadores')
    &&gamePlanMessage(validateGamePlan('Minecraft com monstros e castelo',[])).includes('castelo de pedra')
    &&(()=>{const hy=validateGamePlan('cria Minecraft + futebol com blocos campo bola balizas',[{title:'Voxel sandbox building game',url:'https://example.com/a',origin:'FreeToGame',snippet:'minecraft voxel block crafting build'},{title:'Soccer football stadium',url:'https://example.com/b',origin:'FreeToGame',snippet:'soccer football ball stadium campo'}]);return hy.baseId==='sandbox-football'&&hy.sources.length===2&&hy.label.includes('Híbrido')&&openQuestions(hy).length===0;})() // v291 fontes dos dois géneros
    &&genreBaseFor('cria Minecraft + futebol + shooter com blocos campo bola pistola inimigos').id==='sandbox-football-shooter'
    &&genreBaseFor('shooter com futebol estilo Minecraft').id==='sandbox-football-shooter'
    &&genreBaseFor('Minecraft + futebol sem tiros nem armas').id==='sandbox-football'
    &&genreBaseFor('Minecraft + shooter sem futebol').id!=='sandbox-football-shooter'
    &&(()=>{const fpsPlan=validateGamePlan('cria um jogo de tiro FPS arena fechada',[]);const msg=gamePlanMessage(fpsPlan);return fpsPlan.baseId==='fps'&&msg.includes('4 paredes')&&msg.includes('spawn marcado')&&msg.includes('híbrido visual+código confere a cena')&&!msg.includes('não herdados de outro jogo');})() // v293 plano FPS honesto
    &&(()=>{const tri=validateGamePlan('cria Minecraft + futebol + shooter blocos campo bola arena pistola',[{title:'Voxel sandbox building',url:'https://example.com/a',origin:'FreeToGame',snippet:'minecraft voxel block crafting'},{title:'Soccer stadium',url:'https://example.com/b',origin:'FreeToGame',snippet:'soccer football ball stadium'},{title:'Arena shooter FPS',url:'https://example.com/c',origin:'FreeToGame',snippet:'shooter fps arena gun pistola'}]);return tri.baseId==='sandbox-football-shooter'&&tri.sources.length===3&&tri.label.includes('triplo')&&openQuestions(tri).length===0&&gamePlanMessage(tri).includes('F/RT disparar');})() // v292 triplo fontes/sistemas
    &&genreBaseFor('cria um jogo de terror com lanterna e monstro').id==='horror'&&genreBaseFor('cria tower defense com torres e ondas').id==='tower'&&genreBaseFor('terror puro sem armas').id==='horror'&&openQuestions(validateGamePlan('cria já, sem perguntas, um jogo de terror',[])).length===0&&openQuestions(validateGamePlan('cria já, sem perguntas, tower defense',[])).length===0&&gamePlanMessage(validateGamePlan('cria já, sem perguntas, tower defense',[])).includes('150 moedas')
    &&genreBaseFor('cria um jogo de esconde-esconde a transformar-me num objeto').id==='hide'&&presentedBaseForPrompt('terror a vigiar as camaras da casa').label==='Terror — Posto de Câmaras'&&presentedBaseForPrompt('terror na casa abandonada monstro escondido na parede').label==='Terror — Casa Abandonada'&&openQuestions(validateGamePlan('cria já, sem perguntas, esconde-esconde',[])).length===0; // v317
}
