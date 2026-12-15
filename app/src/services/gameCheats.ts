// horizontal-cheats-projetos-remix-v245: cheats OPCIONAIS por jogo.
export const gameCheatsVersion='horizontal-cheats-projetos-remix-v245';
export type CheatId='god'|'health'|'money'|'car'|'ammo'|'speed'|'jump';
export interface CheatConfig{enabled:boolean;codes:Partial<Record<CheatId,string>>;active?:CheatId[]}
export const CHEATS:{id:CheatId;label:string;icon:string;defaultCode:string;desc:string}[]=[
{id:'god',label:'Vida infinita',icon:'🛡️',defaultCode:'VIDA INFINITA',desc:'Não perdes vida'},
{id:'health',label:'Vida cheia',icon:'❤️',defaultCode:'CURA',desc:'Enche a vida'},
{id:'money',label:'Dinheiro/moedas',icon:'🪙',defaultCode:'DINHEIRO',desc:'+500 moedas'},
{id:'car',label:'Carro',icon:'🚗',defaultCode:'CARRO',desc:'Carro aparece ao teu lado'},
{id:'ammo',label:'Munições',icon:'🔫',defaultCode:'BALAS',desc:'Carregador cheio'},
{id:'speed',label:'Velocidade',icon:'⚡',defaultCode:'TURBO',desc:'Correr mais rápido'},
{id:'jump',label:'Salto alto',icon:'🦘',defaultCode:'SALTO',desc:'Saltar mais alto'}];
export const DEFAULT_CHEATS:CheatConfig={enabled:false,codes:{},active:[]};
const norm=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export function sanitizeCheats(raw:Partial<CheatConfig>|null|undefined):CheatConfig{
 const codes:Partial<Record<CheatId,string>>={};
 for(const c of CHEATS){const v=raw?.codes?.[c.id];if(typeof v==='string'&&v.trim())codes[c.id]=v.trim().slice(0,32);}
 return{enabled:raw?.enabled===true,codes,active:Array.isArray(raw?.active)?raw.active.filter((x):x is CheatId=>CHEATS.some(c=>c.id===x)).slice(0,7):[]};
}
export function cheatCode(cfg:CheatConfig,id:CheatId){return cfg.codes[id]||CHEATS.find(c=>c.id===id)!.defaultCode;}
export function matchCheat(cfg:CheatConfig,text:string):CheatId|null{
 if(!cfg.enabled)return null;const t=norm(text);if(!t)return null;
 return CHEATS.find(c=>norm(cheatCode(cfg,c.id))===t)?.id||null;
}
export function parseCheatChat(text:string):{enabled:boolean;only?:CheatId[]}|null{
 const t=norm(text);if(!/\b(cheats?|batotas?|codigos? secretos?|vida infinita)\b/.test(t))return null;
 if(/\b(sem|tira|remove|desliga|apaga)\b.{0,20}\b(cheats?|batotas?)\b/.test(t))return{enabled:false};
 const only=CHEATS.filter(c=>t.includes(norm(c.label))||t.includes(norm(c.defaultCode))||(c.id==='money'&&/dinheiro|moedas/.test(t))||(c.id==='car'&&/\bcarro\b/.test(t))).map(c=>c.id);
 return{enabled:true,only:only.length?only:undefined};
}
export const CHEATS_KNOWLEDGE='CHEATS OPCIONAIS v245 (horizontal-cheats-projetos-remix-v245): desligados por omissao, so quando a pessoa pede para aquele jogo («mete cheats», «cheat vida infinita e carro», «sem cheats»). Codigos personalizaveis no Estudio/preview: vida infinita, vida cheia, dinheiro/moedas, carro ao lado, municoes, turbo, salto alto. Nunca meter em todos os jogos.';
export function validateGameCheats():boolean{
 const off=sanitizeCheats(null);const on=sanitizeCheats({enabled:true,codes:{god:'SEGREDO'}});
 return off.enabled===false&&matchCheat(off,'VIDA INFINITA')===null&&matchCheat(on,'segredo')==='god'
  &&parseCheatChat('mete cheats vida infinita e carro')?.enabled===true
  &&parseCheatChat('sem cheats')?.enabled===false&&parseCheatChat('ola tudo bem')===null;
}
