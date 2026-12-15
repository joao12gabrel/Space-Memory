// preview-fullscreen-controlos-v190: perfis pré-definidos completos.
// Teclado + toque + gamepad standard; o género/referência escolhe o perfil.
export type GameAction = 'left'|'right'|'up'|'down'|'jump'|'crouch'|'run'|'attack'|'interact'|'camera'|'pause'|'restart';
export type ControlProfileId = 'platform'|'adventure'|'fps'|'racing'|'puzzle';
export interface ControlProfile {
  id: ControlProfileId; name: string; icon: string; description: string;
  keyboard: Record<GameAction, string[]>; gamepad: Record<GameAction, string>;
  touch: Array<{action:GameAction;label:string;hint:string}>;
}
const pad = (jump='A / ✕',attack='X / □',interact='Y / △',camera='RB / R1'): Record<GameAction,string> => ({
  left:'D-pad ◀ / analógico',right:'D-pad ▶ / analógico',up:'D-pad ▲ / analógico',down:'D-pad ▼ / analógico',
  jump,attack,interact,camera,crouch:'B / ○',run:'LT / L2 (segurar)',pause:'Start / Options',restart:'Back / Share',
});
const keys = (over:Partial<Record<GameAction,string[]>>={}):Record<GameAction,string[]>=>({
  left:['ArrowLeft','a'],right:['ArrowRight','d'],up:['ArrowUp','w'],down:['ArrowDown','s'],
  jump:[' ','Spacebar'],crouch:['c','Control'],run:['Shift'],attack:['j','f'],interact:['e','Enter'],
  camera:['q'],pause:['p','Escape'],restart:['r'],...over,
});
const touch=(a:string,b:string,x:string,y:string)=>[
 {action:'jump' as const,label:'A',hint:a},{action:'attack' as const,label:'X',hint:b},
 {action:'interact' as const,label:'Y',hint:x},{action:'camera' as const,label:'📷',hint:y}];
export const CONTROL_PROFILES: ControlProfile[]=[
 {id:'platform',name:'Plataformas',icon:'🕹️',description:'Andar, profundidade, saltar, agachar, correr e atacar.',
  keyboard:keys(),gamepad:pad(),touch:touch('Saltar','Atacar','Interagir','Câmara')},
 {id:'adventure',name:'Aventura / RPG',icon:'⚔️',description:'Explorar em 4 direções, falar/interagir, atacar e câmara.',
  keyboard:keys({jump:[' '],attack:['j'],interact:['e'],camera:['q']}),gamepad:pad('A / ✕','X / □','Y / △'),touch:touch('Saltar','Espada','Falar','Câmara')},
 {id:'fps',name:'FPS / Arena',icon:'🎯',description:'Mover WASD/setas, disparar, interagir, correr e câmara rápida.',
  keyboard:keys({jump:[' '],attack:['f','j'],interact:['e'],camera:['q'],crouch:['c']}),gamepad:pad('A / ✕','RT / R2','Y / △','RB / R1'),touch:touch('Saltar','Disparar','Usar','Mirar')},
 {id:'racing',name:'Corrida',icon:'🏎️',description:'Direção, acelerar/travão, turbo, câmara e reiniciar.',
  keyboard:keys({jump:[' '],attack:['Shift'],interact:['e'],camera:['c'],run:['Shift'],crouch:['Control']}),gamepad:pad('A / ✕','RT / R2','Y / △','RB / R1'),touch:touch('Turbo','Acelerar','Usar','Câmara')},
 {id:'puzzle',name:'Puzzle / Estratégia',icon:'🧩',description:'Cursor em 4 direções, confirmar, cancelar, câmara e pausa.',
  keyboard:keys({jump:['Enter',' '],attack:['Backspace'],interact:['e','Enter'],camera:['q']}),gamepad:pad('A / ✕','B / ○','Y / △'),touch:touch('Confirmar','Cancelar','Usar','Câmara')},
];
export const controlProfile=(id?:string)=>CONTROL_PROFILES.find(p=>p.id===id)||CONTROL_PROFILES[0];
export function controlProfileFromText(text:string):ControlProfileId|null{
 const t=text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 if(/\b(fps|arena|tiro|disparar)\b/.test(t))return'fps';
 if(/\b(corrida|carro|racing|kart)\b/.test(t))return'racing';
 if(/\b(puzzle|estrategia|tower defense)\b/.test(t))return'puzzle';
 if(/\b(rpg|aventura|minecraft|sandbox)\b/.test(t))return'adventure';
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
export function readGamepadActions(padState:Gamepad|null):Set<GameAction>{
 const out=new Set<GameAction>(); if(!padState)return out;
 const ax=padState.axes[0]||0, ay=padState.axes[1]||0, dead=0.28;
 if(ax<-dead)out.add('left'); if(ax>dead)out.add('right');
 if(ay<-dead)out.add('up'); if(ay>dead)out.add('down');
 const b=(i:number)=>!!padState.buttons[i]?.pressed;
 if(b(14))out.add('left'); if(b(15))out.add('right'); if(b(12))out.add('up'); if(b(13))out.add('down');
 if(b(0))out.add('jump'); if(b(1))out.add('crouch'); if(b(2))out.add('attack'); if(b(3))out.add('interact');
 if(b(5)||b(11))out.add('camera'); if(b(6)||b(4))out.add('run'); if(b(7))out.add('attack');
 if(b(9))out.add('pause'); if(b(8))out.add('restart');
 return out;
}
export const controlsSummary=(id?:string)=>{const p=controlProfile(id);return `${p.icon} ${p.name}: D-pad/WASD/setas mover · A/Espaço ${p.touch[0].hint} · X/J ${p.touch[1].hint} · Y/E ${p.touch[2].hint} · Shift correr · C agachar · Q câmara · P pausa · R reiniciar · gamepad standard`;};
