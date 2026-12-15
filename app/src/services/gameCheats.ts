// cheats-sequencia-memoria-aba-tempo-v246+horizontal-cheats-projetos-remix-v245: cheats OPCIONAIS por jogo.
export const gameCheatsVersion='cheats-sequencia-memoria-aba-tempo-v246+horizontal-cheats-projetos-remix-v245';
export type CheatId='god'|'health'|'money'|'car'|'ammo'|'speed'|'jump';
export type CheatLayout='xbox'|'playstation'|'switch'|'keyboard'|'touch';
export type CheatToken='up'|'down'|'left'|'right'|'jump'|'attack'|'interact'|'crouch'|'run'|'weapon'|'camera';
export interface CheatConfig{enabled:boolean;codes:Partial<Record<CheatId,string>>;active?:CheatId[];layout?:CheatLayout;sequences?:Partial<Record<CheatId,CheatToken[]>>;generatedByAi?:boolean}
export const CHEATS:{id:CheatId;label:string;icon:string;defaultCode:string;desc:string}[]=[
{id:'god',label:'Vida infinita',icon:'🛡️',defaultCode:'VIDA INFINITA',desc:'Não perdes vida'},
{id:'health',label:'Vida cheia',icon:'❤️',defaultCode:'CURA',desc:'Enche a vida'},
{id:'money',label:'Dinheiro/moedas',icon:'🪙',defaultCode:'DINHEIRO',desc:'+500 moedas'},
{id:'car',label:'Carro',icon:'🚗',defaultCode:'CARRO',desc:'Carro aparece ao teu lado'},
{id:'ammo',label:'Munições',icon:'🔫',defaultCode:'BALAS',desc:'Carregador cheio'},
{id:'speed',label:'Velocidade',icon:'⚡',defaultCode:'TURBO',desc:'Correr mais rápido'},
{id:'jump',label:'Salto alto',icon:'🦘',defaultCode:'SALTO',desc:'Saltar mais alto'}];
export const DEFAULT_CHEATS:CheatConfig={enabled:false,codes:{},active:[],layout:'xbox',sequences:{}};
export const CHEAT_TOKENS:CheatToken[]=['up','down','left','right','jump','attack','interact','crouch','run','weapon','camera'];
const TOKEN_LABEL:Record<CheatLayout,Record<CheatToken,string>>={xbox:{up:'⬆️',down:'⬇️',left:'⬅️',right:'➡️',jump:'A',attack:'X',interact:'Y',crouch:'B',run:'LT',weapon:'LB',camera:'RB'},playstation:{up:'⬆️',down:'⬇️',left:'⬅️',right:'➡️',jump:'✕',attack:'□',interact:'△',crouch:'○',run:'L2',weapon:'L1',camera:'R1'},switch:{up:'⬆️',down:'⬇️',left:'⬅️',right:'➡️',jump:'B',attack:'Y',interact:'X',crouch:'A',run:'ZL',weapon:'L',camera:'R'},keyboard:{up:'W/⬆️',down:'S/⬇️',left:'A/⬅️',right:'D/➡️',jump:'Espaço',attack:'J',interact:'E',crouch:'C',run:'Shift',weapon:'V',camera:'Q'},touch:{up:'⬆️',down:'⬇️',left:'⬅️',right:'➡️',jump:'A',attack:'X',interact:'Y',crouch:'AGACHAR',run:'LT',weapon:'arma',camera:'📷'}};
export const cheatLayoutLabel=(l:CheatLayout)=>({xbox:'Xbox',playstation:'PlayStation',switch:'Switch',keyboard:'teclado',touch:'toque'}[l]);
export const cheatSequenceLabel=(seq:CheatToken[]|undefined,layout:CheatLayout='xbox')=>(seq||[]).map(t=>TOKEN_LABEL[layout][t]).join(' → ');
const norm=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export function sanitizeCheats(raw:Partial<CheatConfig>|null|undefined):CheatConfig{
 const codes:Partial<Record<CheatId,string>>={};
 for(const c of CHEATS){const v=raw?.codes?.[c.id];if(typeof v==='string'&&v.trim())codes[c.id]=v.trim().slice(0,32);}
 const sequences:Partial<Record<CheatId,CheatToken[]>>={};for(const c of CHEATS){const v=raw?.sequences?.[c.id];if(Array.isArray(v)){const seq=v.filter((x):x is CheatToken=>CHEAT_TOKENS.includes(x as CheatToken)).slice(0,10);if(seq.length>=3)sequences[c.id]=seq;}}
 return{enabled:raw?.enabled===true,codes,active:Array.isArray(raw?.active)?raw.active.filter((x):x is CheatId=>CHEATS.some(c=>c.id===x)).slice(0,7):[],layout:(['xbox','playstation','switch','keyboard','touch'] as CheatLayout[]).includes(raw?.layout as CheatLayout)?raw!.layout:'xbox',sequences,generatedByAi:raw?.generatedByAi===true};
}
export function cheatCode(cfg:CheatConfig,id:CheatId){return cfg.codes[id]||CHEATS.find(c=>c.id===id)!.defaultCode;}
export function matchCheat(cfg:CheatConfig,text:string):CheatId|null{
 if(!cfg.enabled)return null;const t=norm(text);if(!t)return null;
 return CHEATS.find(c=>norm(cheatCode(cfg,c.id))===t)?.id||null;
}

export function cheatSequence(cfg:CheatConfig,id:CheatId){return cfg.sequences?.[id]||[];}
export function matchCheatSequence(cfg:CheatConfig,buffer:CheatToken[]):CheatId|null{
 if(!cfg.enabled||buffer.length<3)return null;
 for(const c of CHEATS){const seq=cheatSequence(cfg,c.id);if(seq.length>=3&&buffer.length>=seq.length&&seq.every((t,i)=>buffer[buffer.length-seq.length+i]===t))return c.id;}
 return null;
}
const TOKEN_WORDS:Record<string,CheatToken>={cima:'up',up:'up',baixo:'down',down:'down',esquerda:'left',left:'left',direita:'right',right:'right',triangulo:'interact',triangle:'interact',quadrado:'attack',square:'attack',circulo:'crouch',circle:'crouch',cruz:'jump',cross:'jump',x:'attack',y:'interact',a:'jump',b:'crouch',saltar:'jump',salto:'jump',atacar:'attack',interagir:'interact',agachar:'crouch',correr:'run',lt:'run',l2:'run',zl:'run',lb:'weapon',l1:'weapon',rb:'camera',r1:'camera',espaco:'jump',shift:'run'};
export function parseCheatSequence(text:string):CheatToken[]{
 const words=norm(text).split(' ').filter(Boolean);const out:CheatToken[]=[];
 for(const w of words){const t=TOKEN_WORDS[w];if(t)out.push(t);}
 return out.slice(0,10);
}
export function detectCheatLayout(text:string):CheatLayout|null{const t=norm(text);
 if(/playstation|ps4|ps5|dualshock|dualsense/.test(t))return'playstation';
 if(/xbox/.test(t))return'xbox'; if(/switch|nintendo|joy ?con/.test(t))return'switch';
 if(/teclado|keyboard/.test(t))return'keyboard'; if(/toque|touch|ecra/.test(t))return'touch'; return null;}
const GEN_SEQ:Record<CheatId,CheatToken[]>={god:['up','down','interact','interact'],health:['left','right','jump','jump'],money:['up','up','down','attack'],car:['right','right','left','interact'],ammo:['down','down','attack','attack'],speed:['run','right','right','jump'],jump:['jump','jump','up','interact']};
export function generateCheatSequences(layout:CheatLayout='xbox'):CheatConfig{
 return{enabled:true,codes:{},active:[],layout,sequences:{...GEN_SEQ},generatedByAi:true};
}
export function parseCheatChat(text:string):{enabled:boolean;only?:CheatId[];layout?:CheatLayout;generate?:boolean;sequence?:CheatToken[];sequenceFor?:CheatId}|null{
 const t=norm(text);if(!/\b(cheats?|batotas?|codigos? secretos?|vida infinita)\b/.test(t))return null;
 if(/\b(sem|tira|remove|desliga|apaga)\b.{0,20}\b(cheats?|batotas?)\b/.test(t))return{enabled:false};
 const only=CHEATS.filter(c=>t.includes(norm(c.label))||t.includes(norm(c.defaultCode))||(c.id==='money'&&/dinheiro|moedas/.test(t))||(c.id==='car'&&/\bcarro\b/.test(t))).map(c=>c.id);
 const sequence=parseCheatSequence(text);
 return{enabled:true,only:only.length?only:undefined,layout:detectCheatLayout(text)||undefined,generate:/\b(gera|gerar|cria|criar|inventa|inventar)\b/.test(t)||sequence.length>=3,sequence:sequence.length>=3?sequence:undefined,sequenceFor:sequence.length>=3?only[0]:undefined};
}
export const CHEATS_KNOWLEDGE='CHEATS OPCIONAIS v245 (cheats-sequencia-memoria-aba-tempo-v246+horizontal-cheats-projetos-remix-v245): desligados por omissao, so quando a pessoa pede para aquele jogo («mete cheats», «cheat vida infinita e carro», «sem cheats»). Codigos personalizaveis no Estudio/preview: vida infinita, vida cheia, dinheiro/moedas, carro ao lado, municoes, turbo, salto alto. Nunca meter em todos os jogos.';
export function validateGameCheats():boolean{
 const off=sanitizeCheats(null);const on=sanitizeCheats({enabled:true,codes:{god:'SEGREDO'}});
 return off.enabled===false&&matchCheat(off,'VIDA INFINITA')===null&&matchCheat(on,'segredo')==='god'
  &&parseCheatChat('mete cheats vida infinita e carro')?.enabled===true
  &&parseCheatChat('sem cheats')?.enabled===false&&parseCheatChat('ola tudo bem')===null
  &&matchCheatSequence(generateCheatSequences('playstation'),['up','down','interact','interact'])==='god'
  &&parseCheatChat('cheat vida infinita: cima baixo triangulo triangulo')?.sequenceFor==='god'
  &&parseCheatChat('gera cheats para PlayStation')?.layout==='playstation'
  &&cheatSequenceLabel(['up','interact'],'playstation').includes('△');
}
