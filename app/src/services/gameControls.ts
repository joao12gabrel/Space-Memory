// sem-mensagem-obstaculo-afogar-peito-teclado-heroi-rampas-v231 preview-fullscreen-controlos-v190 + controles-generos-fontes-jogo-animacao-ia-v201: perfis por género.
// Teclado + toque + gamepad standard; o género/referência escolhe o perfil.
export type GameAction = 'left'|'right'|'up'|'down'|'jump'|'crouch'|'run'|'attack'|'shoot'|'interact'|'camera'|'pause'|'restart'|'weapon'|'switch'|'spectator'|'reload'|'scoreboard'; // v292 shoot separado de attack (chutar ≠ disparar no triplo)
export type ControlProfileId = 'platform'|'adventure'|'fps'|'racing'|'puzzle'|'endless'|'fighting'|'sports'|'survival'|'stealth'|'tower'|'strategy'|'rhythm'|'simulation'|'fishing'|'sandbox-sports'|'sandbox-sports-shooter'|'city'|'horror'|'hide'; // v316 // v292 perfil triplo
export interface ControlProfile {
  id: ControlProfileId; name: string; icon: string; description: string;
  keyboard: Record<GameAction, string[]>; gamepad: Record<GameAction, string>;
  touch: Array<{action:GameAction;label:string;hint:string}>; runHint:string; crouchHint:string; // v273 nomes por género (chutar/defender, lançar/recolher…)
}
const pad = (jump='A / ✕',attack='X / □',interact='Y / △',camera='RB / R1'): Record<GameAction,string> => ({
  left:'D-pad ◀ / analógico',right:'D-pad ▶ / analógico',up:'D-pad ▲ / analógico',down:'D-pad ▼ / analógico',
  jump,attack,shoot:'RT / R2',interact,camera,crouch:'B / ○',run:'LT / L2 (segurar)',pause:'Start / Options',restart:'Back / Share',weapon:'LB / L1',switch:'R3 / clique analógico direito',spectator:'L3 / clique analógico esquerdo',reload:'botão 🧨 / L',scoreboard:'botão 🏆 / B',
});
const keys = (over:Partial<Record<GameAction,string[]>>={}):Record<GameAction,string[]>=>({
  left:['ArrowLeft','a'],right:['ArrowRight','d'],up:['ArrowUp','w'],down:['ArrowDown','s'],
  jump:[' ','Spacebar'],crouch:['c','Control'],run:['Shift'],attack:['j','f'],shoot:['f'],interact:['e','Enter'],
  camera:['q'],pause:['p','Escape'],restart:['r'],weapon:['Tab','v'],switch:['t','g'],spectator:['o'],reload:['l'],scoreboard:['b'],...over,
});
const touch=(a:string,b:string,x:string,y:string)=>[
 {action:'jump' as const,label:'A',hint:a},{action:'attack' as const,label:'X',hint:b},
 {action:'interact' as const,label:'Y',hint:x},{action:'camera' as const,label:'📷',hint:y}];
import { stripNegatedTerms } from './chatGalleryTasks'; // v273 «sem tiros» não escolhe FPS
export const CONTROL_PROFILES: ControlProfile[]=[
 {id:'platform',name:'Plataformas',icon:'🕹️',description:'Andar, profundidade, saltar vãos, impulso, agachar e correr até à bandeira.',
  keyboard:keys(),gamepad:pad(),touch:touch('Saltar','Impulso','Checkpoint','Câmara'),runHint:'Correr',crouchHint:'Agachar'}, // v347 sem «Atacar» fora do género
 {id:'adventure',name:'Aventura / RPG',icon:'⚔️',description:'Explorar em 4 direções, falar/interagir, atacar e câmara.',
  keyboard:keys({jump:[' '],attack:['j'],interact:['e'],camera:['q']}),gamepad:pad('A / ✕','X / □','Y / △'),touch:touch('Saltar','Espada','Falar','Câmara'),runHint:'Correr',crouchHint:'Agachar'},
 {id:'fps',name:'FPS / Arena',icon:'🎯',description:'Mover WASD/setas, disparar, interagir, correr e câmara rápida.',
  keyboard:keys({jump:[' '],attack:['f','j'],interact:['e'],camera:['q'],crouch:['c']}),gamepad:pad('A / ✕','RT / R2','Y / △','RB / R1'),touch:touch('Saltar','Disparar','Usar','Mirar'),runHint:'Sprint',crouchHint:'Agachar'},
 {id:'racing',name:'Corrida',icon:'🏎️',description:'Direção, acelerar/travão, turbo, câmara e reiniciar.',
  keyboard:keys({jump:[' '],attack:['Shift'],interact:['e'],camera:['c'],run:['Shift'],crouch:['Control']}),gamepad:pad('A / ✕','RT / R2','Y / △','RB / R1'),touch:touch('Turbo','Acelerar','','Câmara'),runHint:'Turbo',crouchHint:'Travar'},
 {id:'puzzle',name:'Puzzle / Estratégia',icon:'🧩',description:'Cursor em 4 direções, confirmar, cancelar, câmara e pausa.',
  keyboard:keys({jump:['Enter',' '],attack:['Backspace'],interact:['e','Enter'],camera:['q']}),gamepad:pad('A / ✕','B / ○','Y / △'),touch:touch('Confirmar','Cancelar','Usar','Câmara'),runHint:'—',crouchHint:'—'},
 // controles-generos-fontes-jogo-animacao-ia-v201: mais géneros jogáveis.
 {id:'endless',name:'Endless Runner',icon:'♾️',description:'Corre sozinho: ◀ ▶ faixas, saltar barreiras, agachar por baixo, apanhar moedas.',
  keyboard:keys({jump:[' '],crouch:['c','Control']}),gamepad:pad(),touch:touch('Saltar','','','Câmara'),runHint:'—',crouchHint:'Deslizar'},
 {id:'fighting',name:'Luta / Fighting',icon:'🥊',description:'Aproximar/afastar, saltar, murro, especial, bloquear/agachar e rondas.',
  keyboard:keys({attack:['j'],interact:['k'],crouch:['c','Control']}),gamepad:pad('A / ✕','X / □','Y / △'),touch:touch('Saltar','Murro','Especial','Câmara'),runHint:'Avançar',crouchHint:'Bloquear'},
 {id:'sports',name:'Desporto / Bola',icon:'⚽',description:'Mover, sprint, chutar/rematar, passe/interagir e câmara do campo.',
  keyboard:keys({attack:['j'],interact:['e'],run:['Shift']}),gamepad:pad('A / ✕','X / □','Y / △'),touch:touch('Saltar','Chutar','Passar','Câmara'),runHint:'Sprint',crouchHint:'Defender'},
 {id:'survival',name:'Sobrevivência / Horror',icon:'🌲',description:'Explorar devagar, recolher, atacar/defender, agachar/furtivo e gerir vida.',
  keyboard:keys({attack:['j','f'],interact:['e'],crouch:['c','Control']}),gamepad:pad(),touch:touch('Saltar','Defender','Recolher','Olhar'),runHint:'Correr',crouchHint:'Furtivo'},
 {id:'stealth',name:'Furtivo / Stealth',icon:'🥷',description:'Agachar, andar devagar, distrair/interagir, ataque silencioso e câmara.',
  keyboard:keys({attack:['j'],interact:['e'],crouch:['c','Control'],run:['Shift']}),gamepad:pad(),touch:touch('Saltar','Silencioso','Distrair','Câmara'),runHint:'—',crouchHint:'Esconder'},
 {id:'tower',name:'Tower Defense',icon:'🏰',description:'Cursor no mapa, colocar/melhorar/vender torres, iniciar onda e pausa.',
  keyboard:keys({jump:['Enter',' '],attack:['j'],interact:['e','Enter']}),gamepad:pad('A / ✕','X / □','Y / △'),touch:touch('Colocar torre','Melhorar','Vender/Iniciar onda','Mapa'),runHint:'—',crouchHint:'Vender'}, // v316
 {id:'horror',name:'Terror / Escapar',icon:'🔦',description:'Explorar no escuro com lanterna, recolher chaves, fugir/esconder do monstro.',
  keyboard:keys({attack:['j'],interact:['e'],camera:['q'],crouch:['c','Control'],run:['Shift']}),gamepad:pad('A / ✕','X / □','Y / △'),touch:touch('Saltar','Recolher/Abrir','Lanterna','Olhar'),runHint:'Correr (fôlego)',crouchHint:'Furtivo'}, // v316
 {id:'strategy',name:'Estratégia / RTS',icon:'♟️',description:'Cursor, selecionar, ordenar mover/atacar, construir e câmara do mapa.',
  keyboard:keys({jump:['Enter',' '],attack:['j'],interact:['e','Enter']}),gamepad:pad('A / ✕','X / □','Y / △'),touch:touch('Selecionar','Ordenar','Construir','Mapa'),runHint:'—',crouchHint:'—'},
 {id:'rhythm',name:'Ritmo / Música',icon:'🎵',description:'Setas no tempo, confirmar notas, especial e pausa; precisão conta pontos.',
  keyboard:keys({jump:[' '],attack:['j'],interact:['e','Enter']}),gamepad:pad('A / ✕','X / □','Y / △'),touch:touch('Nota','Especial','Confirmar','Câmara'),runHint:'—',crouchHint:'—'},
 {id:'simulation',name:'Simulação / Construção',icon:'🏗️',description:'Mover câmara/personagem, colocar, remover, interagir e guardar.',
  keyboard:keys({jump:[' '],attack:['Backspace'],interact:['e','Enter']}),gamepad:pad('A / ✕','B / ○','Y / △'),touch:touch('Colocar','Remover','Usar','Câmara'),runHint:'—',crouchHint:'—'},
 {id:'sandbox-sports',name:'Híbrido Minecraft + Futebol',icon:'🧱⚽',description:'Construir com blocos e jogar futebol: colocar, chutar, passar, remover.',
  keyboard:keys({jump:[' '],attack:['j'],interact:['e'],crouch:['c','Control'],run:['Shift']}),gamepad:pad('A / ✕','X / □','Y / △'),touch:touch('Colocar bloco','Chutar','Passar/Usar','Câmara'),runHint:'Sprint',crouchHint:'Remover bloco'},
 {id:'sandbox-sports-shooter',name:'Híbrido triplo Minecraft + Futebol + Shooter',icon:'🧱⚽🎯',description:'Blocos + futebol + shooter: colocar, chutar, passar, remover e disparar (F/RT) sem confundir ações.',
  keyboard:keys({jump:[' '],attack:['j'],shoot:['f'],interact:['e'],crouch:['c','Control'],run:['Shift']}),gamepad:pad('A / ✕','X / □','Y / △'),touch:touch('Colocar bloco','Chutar','Passar/Usar','Câmara'),runHint:'Sprint',crouchHint:'Remover bloco'},
 {id:'hide',name:'Esconde-Esconde',icon:'🪑',description:'Transformar em objeto da cena, ficar quieto e fugir do caçador.',
  keyboard:keys({attack:['j'],interact:['e'],camera:['q'],crouch:['c','Control']}),gamepad:pad('A / ✕','X / □','Y / △'),touch:touch('Saltar','Ficar quieto','Transformar em objeto','Câmara'),runHint:'Fugir',crouchHint:'Quieto'}, // v317
 {id:'city',name:'Cidade / Mundo aberto',icon:'🏙️',description:'Andar, sprint, entrar/sair do carro, conduzir pelas ruas e câmara.',
  keyboard:keys({attack:['j'],interact:['e','Enter'],run:['Shift']}),gamepad:pad('A / ✕','X / □','Y / △'),touch:touch('Saltar','Buzinar','Entrar/Sair carro','Câmara'),runHint:'Sprint/Acelerar',crouchHint:'Travar'},
 {id:'fishing',name:'Pesca',icon:'🎣',description:'Mover no cais, lançar a cana, recolher quando o peixe morde.',
  keyboard:keys({attack:['j'],interact:['e']}),gamepad:pad(),touch:touch('Saltar','Lançar cana','Recolher','Câmara'),runHint:'Andar no cais',crouchHint:'Agachar'}, // v347 cana lançar/recolher, sem armas
];
export const controlProfile=(id?:string)=>CONTROL_PROFILES.find(p=>p.id===id)||CONTROL_PROFILES[0];
export function controlProfileFromText(text:string):ControlProfileId|null{
 const t=stripNegatedTerms(text); // v273 termos negados fora
 if(/\b(esconde[- ]?esconde|prop hunt)\b/.test(t))return'hide'; // v317 antes de furtivo
 if(/\b(tower defense|defesa da torre|defender a base)\b/.test(t))return'tower'; // v316 antes de ondas
 if(/\b(terror|horror|assombrad\w*|lanterna)\b/.test(t))return'horror'; // v316
 if(/\b(cidade|mundo aberto|transito|peoes|semaforos?)\b/.test(t)&&!/\b(kart|corrida|racing|pista)\b/.test(t))return'city'; // v297 cidade antes de corrida/carro
 if(/\b(pesca|peixe|fishing|cana de pesca)\b/.test(t))return'fishing';
 if(/\b(endless|runner|subway|sem fim|corre sozinho)\b/.test(t))return'endless';
 if(/\b(luta|fighting|combate|murro|versus|1v1)\b/.test(t))return'fighting';
 const mcAt=t.search(/\b(minecraft|voxel|sandbox|blocos)\b/), footAt=t.search(/\b(futebol|penaltis?|baliza|golo|guarda-redes)\b/); // v288 primeira mencao
 const shooterAt=t.search(/\b(shooter|fps|tiros?|dispar\w*|pistola)\b/);
 if(mcAt>=0&&footAt>=0&&shooterAt>=0)return'sandbox-sports-shooter'; // v292 triplo: + disparar F/RT
 if(mcAt>=0&&footAt>=0)return'sandbox-sports'; // v291 híbrido: blocos + chutar/passar
 if(mcAt>=0)return'simulation'; // colocar/remover blocos
 if(/\b(desporto|esporte|futebol|penaltis?|baliza|bola|basquetebol|tenis|golo)\b/.test(t))return'sports';
 if(/\b(sobrevivencia|survival|zumbis|zombies)\b/.test(t))return'survival';
 if(/\b(furtivo|stealth|ninja|escondido|silencioso)\b/.test(t))return'stealth';
 if(/\b(defender base)\b/.test(t))return'tower';
 if(/\b(estrategia|rts|exercito|tropas|tabuleiro)\b/.test(t))return'strategy';
 if(/\b(ritmo|musica|musical|notas)\b/.test(t))return'rhythm';
 if(/\b(simulacao|construcao|construir cidade|fazenda|gestao)\b/.test(t))return'simulation';
 if(/\b(fps|arena|tiros?|disparos?|disparar|atirador|shooter)\b/.test(t))return'fps'; // v254 tiros plural
 if(/\b(corrida|carro|racing|kart)\b/.test(t))return'racing';
 if(/\b(puzzle|labirinto|quebra cabeca)\b/.test(t))return'puzzle';
 if(/\b(rpg|aventura)\b/.test(t))return'adventure'; // v288 minecraft=sandbox/simulation acima
 if(/\b(plataforma|platformer|saltar)\b/.test(t))return'platform';
 return null;
}
export function actionForKey(profile:ControlProfile,key:string):GameAction|null{
 const k=key.length===1?key.toLowerCase():key;
 for(const [action,list] of Object.entries(profile.keyboard) as Array<[GameAction,string[]]>)
  if(list.some(x=>(x.length===1?x.toLowerCase():x)===k))return action;
 return null;
}
/** Gamepad standard mapping (Xbox/PlayStation): axes + botões. */
export function readGamepadActions(padState:Gamepad|null,profileId?:string):Set<GameAction>{ // v292 RT=disparar no triplo, X continua chutar
 const out=new Set<GameAction>(); if(!padState)return out;
 const ax=Number.isFinite(padState.axes[0])?padState.axes[0]:0, ay=Number.isFinite(padState.axes[1])?padState.axes[1]:0, dead=0.28;
 if(ax<-dead)out.add('left'); if(ax>dead)out.add('right');
 if(ay<-dead)out.add('up'); if(ay>dead)out.add('down');
 const b=(i:number)=>!!padState.buttons[i]?.pressed;
 if(b(14))out.add('left'); if(b(15))out.add('right'); if(b(12))out.add('up'); if(b(13))out.add('down');
 if(b(0))out.add('jump'); if(b(1))out.add('crouch'); if(b(2))out.add('attack'); if(b(3))out.add('interact');
 if(b(5))out.add('camera'); if(b(6))out.add('run'); if(b(7))out.add(profileId==='sandbox-sports-shooter'?'shoot':'attack'); if(b(4))out.add('weapon'); if(b(11))out.add('switch'); if(b(10))out.add('spectator'); // v223 LB/R3 · v224 L3 espectador
 if(b(9))out.add('pause'); if(b(8))out.add('restart');
 return out;
}
export const controlsSummary=(id?:string)=>{const p=controlProfile(id);const parts=[`${p.icon} ${p.name}: D-pad/WASD/setas mover`,`A/Espaço ${p.touch[0].hint}`];
 if(p.touch[1].hint)parts.push(`X/J ${p.touch[1].hint}`); if(p.touch[2].hint)parts.push(`Y/E ${p.touch[2].hint}`);
 if(p.runHint!=='—')parts.push(`Shift/LT ${p.runHint.toLowerCase()}`); if(p.crouchHint!=='—')parts.push(`C/B ${p.crouchHint.toLowerCase()}`);
 parts.push('Q câmara','P pausa','R reiniciar');
 if(p.id==='fps')parts.push('Tab/V trocar arma','L recarregar','segurar Q/RB mirar','C/B agachar','encostar à parede/cobertura no botão do preview','O espectador','B placar'); // v298 FPS com vida
 if(p.id==='sandbox-sports-shooter')parts.push('F/RT disparar','L recarregar','Tab/V trocar arma'); // v292
 if(p.id==='horror')parts.push('Y/E lanterna','X/J recolher/abrir','C/B furtivo'); // v316
 if(p.id==='tower')parts.push('A colocar torre','X melhorar','Y vender/iniciar onda'); // v316
 if(p.id==='hide')parts.push('Y/E transformar em objeto','X/J ficar quieto','C/B quieto'); // v317
 return parts.join(' · ')+ ' · gamepad standard';}; // v273 só controlos deste género
export function validateGameControls():boolean{
 const sports=controlProfile('sports'),fish=controlProfile('fishing'),endless=controlProfile('endless');
 return sports.touch[1].hint==='Chutar'&&sports.touch[2].hint==='Passar'&&sports.crouchHint==='Defender'
  &&fish.touch[1].hint==='Lançar cana'&&fish.touch[2].hint==='Recolher'
  &&controlProfile('platform').touch[1].hint==='Impulso'&&!controlsSummary('platform').includes('Atacar')&&controlsSummary('fishing').includes('Lançar cana') // v347
  &&endless.touch[1].hint===''&&endless.crouchHint==='Deslizar'
  &&controlProfileFromText('jogo de pesca sem comboios')==='fishing'
  &&controlProfileFromText('não quero um jogo de tiros, quero futebol')==='sports'
  &&controlProfileFromText('jogo estilo Minecraft sem futebol')==='simulation'
  &&controlProfileFromText('futebol sem Minecraft')==='sports'
  &&controlProfileFromText('não é futebol, é Minecraft')==='simulation'
  &&controlProfileFromText('penáltis com guarda-redes')==='sports'
  &&controlProfileFromText('Minecraft + futebol com blocos e balizas')==='sandbox-sports'
  &&controlProfile('sandbox-sports').touch[0].hint==='Colocar bloco'&&controlProfile('sandbox-sports').touch[1].hint==='Chutar'&&controlProfile('sandbox-sports').crouchHint==='Remover bloco'
  &&controlProfileFromText('Minecraft + futebol + shooter com pistola')==='sandbox-sports-shooter'
  &&controlProfileFromText('Minecraft + futebol sem tiros')==='sandbox-sports'
  &&actionForKey(controlProfile('sandbox-sports-shooter'),'f')==='shoot'&&actionForKey(controlProfile('sandbox-sports-shooter'),'j')==='attack'
  &&controlsSummary('sandbox-sports-shooter').includes('F/RT disparar')
  &&controlProfileFromText('jogo de terror com lanterna')==='horror'&&controlProfileFromText('tower defense com ondas')==='tower'&&controlProfile('tower').touch[0].hint==='Colocar torre'&&controlProfile('horror').touch[2].hint==='Lanterna' // v316
  &&controlProfileFromText('jogo de esconde-esconde prop')==='hide'&&controlProfile('hide').touch[2].hint==='Transformar em objeto' // v317
  &&!controlsSummary('sports').includes('recarregar')&&controlsSummary('fps').includes('recarregar')&&controlsSummary('fps').includes('mirar')&&controlsSummary('fps').includes('agachar');
}
