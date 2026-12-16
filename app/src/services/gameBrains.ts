// npc-ia-local-menus-agua-controlos-v225: cérebros locais por género.
// Sem API/tokens: máquina de estados determinística (perceber -> decidir ->
// agir) para NPC/inimigos saberem o objetivo de cada jogo e terem vida.
export const gameBrainsVersion = 'npc-ia-local-menus-agua-controlos-v225';
export type BrainState = 'help'|'wander'|'patrol'|'chase'|'strafe'|'cover'|'attack'|'flee'|'guard'|'collect'|'fly'|'return';
export interface BrainInput {
  role: 'npc'|'enemy'; behavior?: string; objective?: string; genre?: string;
  x: number; z: number; homeX: number; homeZ: number; spawnRadius?: number;
  playerX: number; playerZ: number; health?: number; seed?: number; nowMs: number;
  speed: number; goalX?: number; goalZ?: number; itemX?: number; itemZ?: number;
}
export interface BrainDecision { state: BrainState; vx: number; vz: number; attack: boolean; label: string; targetX: number; targetZ: number } // v238 destino p/ Recast
const norm=(s='')=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function toward(x:number,z:number,tx:number,tz:number,speed:number,stop=0.55){
  const dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);
  if(d<stop||d<0.001)return{vx:0,vz:0,d};
  const s=speed*Math.min(1,d/1.6);return{vx:dx/d*s,vz:dz/d*s,d};
}
export function brainForGenre(genre=''):string{
  const g=norm(genre);
  if(/fps|tiro|arena|sobreviv|stealth|furtivo/.test(g))return 'tiro: manter distância, strafear, procurar cobertura, atacar em rajadas e recuar ferido';
  if(/futebol|desporto|bola|corrida/.test(g))return 'desporto: ir à bola/objetivo, marcar espaço e voltar à posição';
  if(/terror|horror/.test(g))return 'terror: monstro patrulha a casa, persegue quando vê/ouve o jogador e perde-o quando se esconde'; // v316
  if(/tower/.test(g))return 'tower: monstros seguem o caminho até à base, torres disparam no alcance (gelo abranda)'; // v316
  if(/luta|fighting/.test(g))return 'luta: aproximar, guardar distância, atacar e recuar';
  if(/aventura|rpg|plataforma/.test(g))return 'aventura: patrulhar, ajudar/proteger a zona e perseguir quem entra';
  return 'geral: patrulhar o spawn, reagir ao jogador e cumprir o objetivo';
}
function decideBrainCore(i:BrainInput):Omit<BrainDecision,'targetX'|'targetZ'>{
  const genre=norm(i.genre), objective=norm(i.objective), beh=i.behavior||(i.role==='npc'?'talk':'patrol');
  const seed=i.seed??1, radius=Math.max(1.5,i.spawnRadius??5);
  const distP=Math.hypot(i.playerX-i.x,i.playerZ-i.z);
  const shooter=/fps|tiro|arena|sobreviv|stealth|furtivo/.test(genre)||/arma|tiro|dispar|atirar/.test(objective);
  const ballGame=/futebol|desporto|bola/.test(genre);
  if(beh==='fly'||/passaro|voa/.test(objective)){
    const r=Math.min(4,Math.max(1.4,radius)),tx=i.homeX+Math.cos(i.nowMs/900+seed)*r,tz=i.homeZ+Math.sin(i.nowMs/900+seed)*r;
    const m=toward(i.x,i.z,tx,tz,i.speed*1.25,0.15);return{state:'fly',...m,attack:false,label:'voa em círculo e vigia'};
  }
  if(i.role==='npc'){
    // NPC nunca fica estátua: passeia pela zona, aproxima-se para ajudar
    // quando o jogador está perto e volta ao seu posto (gnomo incluído).
    if(distP<4.2&&distP>1.25){const m=toward(i.x,i.z,i.playerX,i.playerZ,i.speed*0.72,1.15);return{state:'help',vx:m.vx,vz:m.vz,attack:false,label:'aproxima-se para ajudar/falar'};}
    const a=seed+Math.floor(i.nowMs/3200)*2.399;
    const tx=i.homeX+Math.cos(a)*Math.min(radius,3.4),tz=i.homeZ+Math.sin(a)*Math.min(radius,3.4);
    const m=toward(i.x,i.z,tx,tz,i.speed*0.62,0.35);
    return{state:beh==='idle'?'wander':'help',vx:m.vx,vz:m.vz,attack:false,label:'passeia pela zona e cumpre o objetivo'};
  }
  if((i.health??3)<=1&&distP<5){
    const m=toward(i.x,i.z,i.x+(i.x-i.playerX),i.z+(i.z-i.playerZ),i.speed*1.35,0.1);
    return{state:'flee',vx:m.vx,vz:m.vz,attack:false,label:'ferido: recua para recuperar'};
  }
  if(ballGame&&i.itemX!=null&&i.itemZ!=null){
    const m=toward(i.x,i.z,i.itemX,i.itemZ,i.speed*1.05,0.65);
    return{state:'collect',vx:m.vx,vz:m.vz,attack:m.d<1.1,label:'vai ao objetivo/bola'};
  }
  if(shooter&&distP<10){
    const dx=i.playerX-i.x,dz=i.playerZ-i.z,d=Math.max(0.001,distP);
    const strafeDir=Math.sin(i.nowMs/850+seed)>0?1:-1;
    const radial=distP<3.4?-0.85:distP>6.5?0.75:0.08;
    const vx=(dx/d*radial+(-dz/d)*strafeDir*0.72)*i.speed;
    const vz=(dz/d*radial+(dx/d)*strafeDir*0.72)*i.speed;
    return{state:distP<3.4?'cover':'strafe',vx,vz,attack:distP<7.5,label:'mantém distância, strafea e dispara'};
  }
  if((beh==='chase'||beh==='guard'||/persegu|ataca|protege|guarda/.test(objective))&&distP<9){
    if(distP<=0.95)return{state:'attack',vx:0,vz:0,attack:true,label:'ataca o jogador'};
    const m=toward(i.x,i.z,i.playerX,i.playerZ,i.speed*(beh==='chase'?1.12:0.95),0.8);
    return{state:'chase',vx:m.vx,vz:m.vz,attack:false,label:'persegue quem entrou na zona'};
  }
  if(Math.hypot(i.x-i.homeX,i.z-i.homeZ)>radius+1.2){
    const m=toward(i.x,i.z,i.homeX,i.homeZ,i.speed,0.5);
    return{state:'return',vx:m.vx,vz:m.vz,attack:false,label:'volta ao posto/spawn'};
  }
  const tx=i.homeX+Math.sin(i.nowMs/1500+seed)*Math.min(3.4,radius);
  const tz=i.homeZ+Math.cos(i.nowMs/1900+seed)*Math.min(2.2,radius*0.65);
  const m=toward(i.x,i.z,tx,tz,i.speed*0.82,0.3);
  return{state:beh==='guard'?'guard':'patrol',vx:m.vx,vz:m.vz,attack:false,label:'patrulha e vigia o objetivo'};
}
export const GAME_BRAINS_KNOWLEDGE=[
  'CEREBROS LOCAIS v225 (sem API/tokens): cada NPC/inimigo percebe distância/vida/objetivo e decide ajudar/passear/patrulhar/perseguir/strafear/cobertura/atacar/recuar/voar.',
  'Por género: tiro mantém distância e dispara; luta aproxima e ataca; desporto vai à bola/objetivo; aventura ajuda/protege; NPC nunca fica parado (passeia e aproxima-se para falar).',
].join('\n');

// memoria-semantica-recast-mapa-projeto-partilha-v238: o cerebro continua a
// decidir objetivo/ataque; expomos o destino para o Recast contornar solidos.
export function decideBrain(i:BrainInput):BrainDecision{
  const d=decideBrainCore(i);
  const sp=Math.hypot(d.vx,d.vz);
  const reach=sp>0.01?Math.min(14,4+sp*4):0;
  return {...d,targetX:sp>0.01?i.x+d.vx/sp*reach:i.x,targetZ:sp>0.01?i.z+d.vz/sp*reach:i.z};
}
