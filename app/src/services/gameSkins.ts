// skins-acessorios-armas-veiculos-fontes-glb-v229: menu de skins de
// qualidade para o heroi articulado (o jogador), acessorios, armas com
// pega real na mao, veiculos conduziveis e conhecimento p/ skill+dataset.
// GLB continua so NPC/inimigo/prop (v228) — skins vestem o heroi que anda.
import { normText } from './chatGalleryTasks';

export const gameSkinsVersion = 'swipe-animais-semaforos-som-espacial-v236 pes-chao-personagens-variados-export-pwa-apk-v234 skins-acessorios-armas-veiculos-fontes-glb-v229';
export const CHARACTER_SOLE_Y = -0.92; // v234 sola exatamente no centro fisico -halfHeight

export type AccessoryKind = 'none' | 'cap' | 'hat' | 'helmet' | 'crown' | 'glasses' | 'backpack' | 'cape' | 'shield' | 'headphones';
export interface SkinDef {
  id: string; name: string; icon: string; desc: string;
  shirt: string; pants: string; skin: string; hair: string; shoes: string;
  accessory: AccessoryKind; accessoryColor: string;
}
export const SKINS: SkinDef[] = [
  { id: 'heroi', name: 'Herói', icon: '🦸', desc: 'Casaco verde-azulado, calças azuis', shirt: '#0f766e', pants: '#1e3a5f', skin: '#e8b58c', hair: '#3b2a20', shoes: '#f8fafc', accessory: 'backpack', accessoryColor: '#f59e0b' },
  { id: 'ninja', name: 'Ninja', icon: '🥷', desc: 'Preto furtivo com faixa vermelha', shirt: '#1f2430', pants: '#151923', skin: '#d9a066', hair: '#0b0d12', shoes: '#111827', accessory: 'cape', accessoryColor: '#b91c1c' },
  { id: 'policia', name: 'Polícia', icon: '👮', desc: 'Uniforme azul e boné', shirt: '#1d4ed8', pants: '#172554', skin: '#c98a5a', hair: '#201612', shoes: '#0f172a', accessory: 'cap', accessoryColor: '#172554' },
  { id: 'futebol', name: 'Futebolista', icon: '⚽', desc: 'Equipamento vermelho e branco', shirt: '#dc2626', pants: '#f8fafc', skin: '#8a5a3b', hair: '#120d0a', shoes: '#16a34a', accessory: 'none', accessoryColor: '#ffffff' },
  { id: 'pirata', name: 'Pirata', icon: '🏴‍☠️', desc: 'Casaco castanho e chapéu', shirt: '#7c4a21', pants: '#3f2d1d', skin: '#e0aa7e', hair: '#2a1a10', shoes: '#292524', accessory: 'hat', accessoryColor: '#292524' },
  { id: 'astronauta', name: 'Astronauta', icon: '👨‍🚀', desc: 'Fato branco com capacete', shirt: '#e5e7eb', pants: '#cbd5e1', skin: '#e8b58c', hair: '#4a3220', shoes: '#94a3b8', accessory: 'helmet', accessoryColor: '#f8fafc' },
  { id: 'cavaleiro', name: 'Cavaleiro', icon: '🛡️', desc: 'Armadura cinzenta e escudo', shirt: '#9ca3af', pants: '#6b7280', skin: '#e8b58c', hair: '#5b3a1e', shoes: '#4b5563', accessory: 'shield', accessoryColor: '#b45309' },
  { id: 'motoqueiro', name: 'Motoqueiro', icon: '🏍️', desc: 'Couro preto e capacete', shirt: '#27272a', pants: '#18181b', skin: '#d9a066', hair: '#0f0f10', shoes: '#09090b', accessory: 'helmet', accessoryColor: '#dc2626' },
  { id: 'praia', name: 'Praia', icon: '🏖️', desc: 'Camisa clara, óculos de sol', shirt: '#38bdf8', pants: '#f59e0b', skin: '#c98a5a', hair: '#1f140d', shoes: '#f8fafc', accessory: 'glasses', accessoryColor: '#111827' },
  { id: 'robo', name: 'Robô', icon: '🤖', desc: 'Metal azul com auscultadores', shirt: '#64748b', pants: '#475569', skin: '#cbd5e1', hair: '#334155', shoes: '#334155', accessory: 'headphones', accessoryColor: '#0ea5e9' },
  { id: 'rei', name: 'Rei', icon: '👑', desc: 'Manto roxo e coroa dourada', shirt: '#7c3aed', pants: '#4c1d95', skin: '#e8b58c', hair: '#3b2a20', shoes: '#78350f', accessory: 'crown', accessoryColor: '#f59e0b' },
  { id: 'corredor', name: 'Corredor', icon: '🏃', desc: 'Fato de corrida e boné virado', shirt: '#f97316', pants: '#1e3a8a', skin: '#c98a5a', hair: '#120d0a', shoes: '#f8fafc', accessory: 'cap', accessoryColor: '#dc2626' },
  { id: 'pescador', name: 'Pescador', icon: '🎣', desc: 'Colete verde e chapéu', shirt: '#166534', pants: '#57534e', skin: '#d9a066', hair: '#3b2a20', shoes: '#292524', accessory: 'hat', accessoryColor: '#a16207' },
  { id: 'lutador', name: 'Lutador', icon: '🥊', desc: 'Calções de boxe e faixa', shirt: '#dc2626', pants: '#f8fafc', skin: '#8a5a3b', hair: '#0b0d12', shoes: '#dc2626', accessory: 'headphones', accessoryColor: '#111827' },
  { id: 'soldado', name: 'Soldado', icon: '🪖', desc: 'Camuflado e capacete', shirt: '#4d7c0f', pants: '#365314', skin: '#c98a5a', hair: '#201612', shoes: '#1c1917', accessory: 'helmet', accessoryColor: '#365314' },
  { id: 'construtor', name: 'Construtor', icon: '⛏️', desc: 'Camisa azul e mochila', shirt: '#2563eb', pants: '#0ea5e9', skin: '#e8b58c', hair: '#5b3a1e', shoes: '#78350f', accessory: 'backpack', accessoryColor: '#92400e' },
  { id: 'explorador', name: 'Explorador', icon: '🧭', desc: 'Verde selva, chapéu e mochila', shirt: '#4d7c0f', pants: '#78716c', skin: '#d9a066', hair: '#2f2118', shoes: '#57534e', accessory: 'hat', accessoryColor: '#a16207' },
];
export const skinById = (id: string | undefined): SkinDef => SKINS.find((s) => s.id === id) || SKINS[0];

export const ACCESSORIES: Array<{ id: AccessoryKind; name: string; icon: string }> = [
  { id: 'none', name: 'Sem acessório', icon: '✕' }, { id: 'cap', name: 'Boné', icon: '🧢' },
  { id: 'hat', name: 'Chapéu', icon: '🎩' }, { id: 'helmet', name: 'Capacete', icon: '⛑️' },
  { id: 'crown', name: 'Coroa', icon: '👑' }, { id: 'glasses', name: 'Óculos de sol', icon: '🕶️' },
  { id: 'backpack', name: 'Mochila', icon: '🎒' }, { id: 'cape', name: 'Capa', icon: '🦸' },
  { id: 'shield', name: 'Escudo', icon: '🛡️' }, { id: 'headphones', name: 'Auscultadores', icon: '🎧' },
];
export const sanitizeAccessory = (v: unknown): AccessoryKind =>
  ACCESSORIES.some((a) => a.id === v) ? (v as AccessoryKind) : 'none';
export const sanitizeSkinId = (v: unknown): string =>
  SKINS.some((s) => s.id === v) ? String(v) : 'heroi';

// Pega real: onde/como a mao segura cada arma (offset+rotacao na mao,
// duas maos nas armas longas). A arma nunca atravessa o corpo: nasce na
// mao direita, apontada para a frente do personagem.
export interface WeaponGrip { weaponId: string; twoHanded: boolean; grip: string; length: number }
export const WEAPON_GRIPS: Record<string, WeaponGrip> = {
  punho: { weaponId: 'punho', twoHanded: false, grip: 'punho fechado, guarda a frente da cara', length: 0 },
  faca: { weaponId: 'faca', twoHanded: false, grip: 'mao direita no cabo curto, lamina para a frente', length: 0.34 },
  espada: { weaponId: 'espada', twoHanded: false, grip: 'mao direita no cabo, lamina para a frente/cima', length: 0.85 },
  pistola: { weaponId: 'pistola', twoHanded: false, grip: 'mao direita no punho, cano para a frente', length: 0.34 },
  espingarda: { weaponId: 'espingarda', twoHanded: true, grip: 'duas maos: direita no gatilho, esquerda no cano', length: 0.95 },
  arco: { weaponId: 'arco', twoHanded: true, grip: 'esquerda segura o arco, direita puxa a corda', length: 0.8 },
  varinha: { weaponId: 'varinha', twoHanded: false, grip: 'mao direita na base, ponta para a frente', length: 0.45 },
};
export const gripForWeapon = (id: string): WeaponGrip => WEAPON_GRIPS[id] || WEAPON_GRIPS.punho;

export type VehicleKind = 'car' | 'police' | 'helicopter' | 'boat' | 'motorbike' | 'bicycle' | 'truck';
export interface VehicleDef {
  id: VehicleKind; name: string; icon: string; color: string;
  speed: number; seats: number; flies: boolean; floats: boolean; desc: string;
}
export const VEHICLES: VehicleDef[] = [
  { id: 'car', name: 'Carro', icon: '🚗', color: '#dc2626', speed: 3.2, seats: 4, flies: false, floats: false, desc: 'Carro desportivo conduzível' },
  { id: 'police', name: 'Carro de polícia', icon: '🚓', color: '#f8fafc', speed: 3.6, seats: 4, flies: false, floats: false, desc: 'Patrulha com luzes azuis/vermelhas' },
  { id: 'helicopter', name: 'Helicóptero', icon: '🚁', color: '#0ea5e9', speed: 3.8, seats: 4, flies: true, floats: false, desc: 'Voa com rotor a girar' },
  { id: 'boat', name: 'Barco', icon: '⛵', color: '#f59e0b', speed: 2.6, seats: 4, flies: false, floats: true, desc: 'Navega na água com vela' },
  { id: 'motorbike', name: 'Mota', icon: '🏍️', color: '#27272a', speed: 3.9, seats: 2, flies: false, floats: false, desc: 'Mota rápida de duas rodas' },
  { id: 'bicycle', name: 'Bicicleta', icon: '🚲', color: '#16a34a', speed: 1.7, seats: 1, flies: false, floats: false, desc: 'Bicicleta leve' },
  { id: 'truck', name: 'Camião', icon: '🚚', color: '#2563eb', speed: 2.4, seats: 3, flies: false, floats: false, desc: 'Camião de carga grande' },
];
export const vehicleById = (id: string | undefined): VehicleDef => VEHICLES.find((v) => v.id === id) || VEHICLES[0];
export const sanitizeVehicleKind = (v: unknown): VehicleKind =>
  VEHICLES.some((x) => x.id === v) ? (v as VehicleKind) : 'car';

export type SkinVehicleCommand =
  | { kind: 'skin'; skinId: string }
  | { kind: 'accessory'; accessory: AccessoryKind }
  | { kind: 'vehicle'; vehicle: VehicleKind }
  | { kind: 'health-bar'; style?: 'bar' | 'hearts' | 'number'; color?: string }
  | { kind: 'appearance'; appearance: CharacterAppearance };

const SKIN_WORDS: Array<[RegExp, string]> = [
  [/ninja/, 'ninja'], [/policia|policial/, 'policia'], [/futebol|jogador de bola/, 'futebol'],
  [/pirata/, 'pirata'], [/astronauta|espacial/, 'astronauta'], [/cavaleiro|medieval/, 'cavaleiro'],
  [/motoqueiro|motard/, 'motoqueiro'], [/praia|verao/, 'praia'], [/robo/, 'robo'],
  [/\brei\b|rainha|realeza/, 'rei'], [/explorador|selva/, 'explorador'], [/super-heroi|skin (do )?heroi|roupa (do )?heroi/, 'heroi'],
];
const ACCESSORY_WORDS: Array<[RegExp, AccessoryKind]> = [
  [/bone/, 'cap'], [/chapeu/, 'hat'], [/capacete/, 'helmet'], [/coroa/, 'crown'],
  [/oculos/, 'glasses'], [/mochila/, 'backpack'], [/\bcapa\b/, 'cape'], [/escudo/, 'shield'],
  [/auscultador|headphones|fones/, 'headphones'],
];
const VEHICLE_WORDS: Array<[RegExp, VehicleKind]> = [
  [/helicoptero/, 'helicopter'], [/carro de policia|patrulha/, 'police'], [/camiao|truck/, 'truck'],
  [/barco|navio|lancha/, 'boat'], [/\bmota\b|motocicleta/, 'motorbike'], [/bicicleta|bike/, 'bicycle'],
  [/\bcarro\b|automovel|veiculo/, 'car'],
];

/** Chat: skins/acessorios/veiculos/barra de vida. Perguntas nao executam. */
export function parseSkinVehicleChat(raw: string): SkinVehicleCommand | null {
  const t = normText(raw || '');
  if (!t || /^(como|o que|qual|quais|porque|por que|quando|onde)\b/.test(t) || /\?$/.test(String(raw || '').trim())) return null;
  if (/barra de vida|vida estilo gta|vida em barra|barrinha de vida/.test(t)) {
    const color = /vermelh/.test(t) ? '#ef4444' : /verde/.test(t) ? '#22c55e' : /azul/.test(t) ? '#38bdf8' : /roxo|violeta/.test(t) ? '#a855f7' : undefined;
    return { kind: 'health-bar', style: /coracao/.test(t) ? 'hearts' : /numero|escrito|percentagem/.test(t) ? 'number' : 'bar', color };
  }
  const appearance=parseAppearanceChat(raw); if(appearance&&(/\b(mulher|homem|crianca|idoso|idosa|alien|peixe|anime|gato|anos|cabelo)\b/.test(t)))return{kind:'appearance',appearance};
  const wantsVehicle = /(mete|coloca|adiciona|cria|poe|quero|preciso|spawn)/.test(t);
  if (wantsVehicle) {
    for (const [re, id] of VEHICLE_WORDS) if (re.test(t)) return { kind: 'vehicle', vehicle: id };
  }
  if (/(skin|roupa|fato|vestir|veste|personagem|heroi|jogador)/.test(t) || /muda.*para|troca.*para/.test(t)) {
    for (const [re, id] of SKIN_WORDS) if (re.test(t)) return { kind: 'skin', skinId: id };
  }
  if (/(mete|coloca|poe|usa|quero|adiciona)/.test(t)) {
    if (/sem acessorio|tira o acessorio|remove o acessorio/.test(t)) return { kind: 'accessory', accessory: 'none' };
    for (const [re, id] of ACCESSORY_WORDS) if (re.test(t)) return { kind: 'accessory', accessory: id };
  }
  return null;
}

// pes-chao-personagens-variados-export-pwa-apk-v234: cada personagem tem
// cara/idade/cabelo/roupa proprios. Ninguem nasce clone do heroi.
export type CharacterForm = 'man'|'woman'|'child'|'elder'|'alien'|'fish'|'anime'|'robot'|'cat';
export type HairStyle = 'short'|'long'|'bun'|'ponytail'|'spiky'|'bald'|'mohawk';
export interface CharacterAppearance {
  form: CharacterForm; age: number; hairStyle: HairStyle;
  skinTone: string; hairColor: string; eyeColor: string;
  shirt: string; pants: string; shoes: string; heightScale: number; bodyScale: number;
}
export const CHARACTER_FORMS: Array<{id:CharacterForm;name:string;icon:string}> = [
  {id:'man',name:'Homem',icon:'👨'},{id:'woman',name:'Mulher',icon:'👩'},
  {id:'child',name:'Criança',icon:'🧒'},{id:'elder',name:'Idoso/a',icon:'🧓'},
  {id:'alien',name:'Alien',icon:'👽'},{id:'fish',name:'Peixe',icon:'🐠'},
  {id:'anime',name:'Anime',icon:'🌸'},{id:'robot',name:'Robô',icon:'🤖'},
  {id:'cat',name:'Gato',icon:'🐱'},
];
const hex=(v:unknown,fb:string)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:fb;
const FORMS=new Set(CHARACTER_FORMS.map(f=>f.id));
const HAIRS=new Set<HairStyle>(['short','long','bun','ponytail','spiky','bald','mohawk']);
export function defaultAppearance(form:CharacterForm='man',age?:number):CharacterAppearance{
  const base:Record<CharacterForm,CharacterAppearance>={
    man:{form,age:27,hairStyle:'short',skinTone:'#e8b58c',hairColor:'#3b2a20',eyeColor:'#2b1c12',shirt:'#0f766e',pants:'#1e3a5f',shoes:'#f8fafc',heightScale:1,bodyScale:1},
    woman:{form,age:26,hairStyle:'long',skinTone:'#c98a5a',hairColor:'#1f140d',eyeColor:'#24130c',shirt:'#db2777',pants:'#312e81',shoes:'#f8fafc',heightScale:.97,bodyScale:.94},
    child:{form,age:9,hairStyle:'short',skinTone:'#f0c297',hairColor:'#5b3a1e',eyeColor:'#2b1c12',shirt:'#f59e0b',pants:'#2563eb',shoes:'#ef4444',heightScale:.72,bodyScale:.82},
    elder:{form,age:72,hairStyle:'bun',skinTone:'#e0aa7e',hairColor:'#d6d3d1',eyeColor:'#334155',shirt:'#6d28d9',pants:'#44403c',shoes:'#292524',heightScale:.94,bodyScale:.96},
    alien:{form,age:120,hairStyle:'bald',skinTone:'#86efac',hairColor:'#14532d',eyeColor:'#052e16',shirt:'#164e63',pants:'#0f172a',shoes:'#a3e635',heightScale:1.04,bodyScale:.88},
    fish:{form,age:5,hairStyle:'mohawk',skinTone:'#38bdf8',hairColor:'#f97316',eyeColor:'#082f49',shirt:'#0284c7',pants:'#075985',shoes:'#facc15',heightScale:.9,bodyScale:.95},
    anime:{form,age:18,hairStyle:'spiky',skinTone:'#ffd7ba',hairColor:'#2563eb',eyeColor:'#1d4ed8',shirt:'#f8fafc',pants:'#1e3a8a',shoes:'#dc2626',heightScale:.98,bodyScale:.9},
    robot:{form,age:3,hairStyle:'bald',skinTone:'#cbd5e1',hairColor:'#334155',eyeColor:'#0284c7',shirt:'#64748b',pants:'#475569',shoes:'#334155',heightScale:1.02,bodyScale:1.05},
    cat:{form,age:4,hairStyle:'short',skinTone:'#f59e0b',hairColor:'#92400e',eyeColor:'#14532d',shirt:'#f97316',pants:'#7c2d12',shoes:'#fff7ed',heightScale:.82,bodyScale:.9},
  };
  const a={...base[form]}; if(age!=null&&Number.isFinite(age))a.age=Math.max(1,Math.min(999,Math.round(age)));
  if(a.age<13&&form!=='alien'&&form!=='fish'&&form!=='cat'){a.heightScale=Math.min(a.heightScale,.55+a.age*.025);a.bodyScale=Math.min(a.bodyScale,.9);}
  if(a.age>=60&&form!=='alien'){a.hairColor='#d6d3d1';a.heightScale=Math.min(a.heightScale,.95);}
  return a;
}
export function sanitizeAppearance(v:unknown,seed=''):CharacterAppearance{
  const raw=(v&&typeof v==='object'?v:{}) as Partial<CharacterAppearance>;
  const form=FORMS.has(raw.form as CharacterForm)?raw.form as CharacterForm:variedAppearance(seed).form;
  const d=defaultAppearance(form,raw.age);
  return {...d,form,age:Math.max(1,Math.min(999,Math.round(Number.isFinite(raw.age)?raw.age!:d.age))),
    hairStyle:HAIRS.has(raw.hairStyle as HairStyle)?raw.hairStyle as HairStyle:d.hairStyle,
    skinTone:hex(raw.skinTone,d.skinTone),hairColor:hex(raw.hairColor,d.hairColor),eyeColor:hex(raw.eyeColor,d.eyeColor),
    shirt:hex(raw.shirt,d.shirt),pants:hex(raw.pants,d.pants),shoes:hex(raw.shoes,d.shoes),
    heightScale:Math.max(.55,Math.min(1.25,Number.isFinite(raw.heightScale)?raw.heightScale!:d.heightScale)),
    bodyScale:Math.max(.65,Math.min(1.35,Number.isFinite(raw.bodyScale)?raw.bodyScale!:d.bodyScale))};
}
const VARIED:CharacterAppearance[]=[
  defaultAppearance('woman',31),defaultAppearance('man',42),defaultAppearance('anime',19),
  {...defaultAppearance('woman',24),skinTone:'#8a5a3b',hairColor:'#0b0d12',hairStyle:'ponytail',shirt:'#0891b2',pants:'#111827'},
  {...defaultAppearance('man',35),skinTone:'#6b4226',hairColor:'#09090b',hairStyle:'bald',shirt:'#b45309',pants:'#292524'},
  defaultAppearance('elder',68),{...defaultAppearance('woman',45),skinTone:'#f0c297',hairColor:'#b45309',hairStyle:'bun',shirt:'#15803d'},
  {...defaultAppearance('man',22),skinTone:'#d9a066',hairColor:'#facc15',hairStyle:'spiky',shirt:'#7c3aed'},
  defaultAppearance('alien',90),defaultAppearance('fish',6),defaultAppearance('cat',4),defaultAppearance('robot',3),
];
export function variedAppearance(seed=''):CharacterAppearance{
  let h=2166136261; for(const ch of String(seed||'personagem')){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}
  return {...VARIED[Math.abs(h)%VARIED.length]};
}
const COLOR_WORDS:Record<string,string>={vermelho:'#dc2626',vermelha:'#dc2626',azul:'#2563eb',verde:'#16a34a',amarelo:'#facc15',amarela:'#facc15',rosa:'#ec4899',roxo:'#9333ea',roxa:'#9333ea',preto:'#18181b',preta:'#18181b',branco:'#f8fafc',branca:'#f8fafc',laranja:'#f97316',loiro:'#facc15',loira:'#facc15',castanho:'#5b3a1e',castanha:'#5b3a1e',ruivo:'#c2410c',ruiva:'#c2410c',cinzento:'#94a3b8',cinzenta:'#94a3b8'};
export function parseAppearanceChat(raw:string):CharacterAppearance|null{
  const t=normText(raw||'');
  if(!t||/^(como|o que|qual|quais|porque|quando|onde)\b/.test(t)||/\?$/.test(String(raw||'').trim()))return null;
  const form:CharacterForm|null=/\balien|extraterrestre/.test(t)?'alien':/\bpeixe\b/.test(t)?'fish':/\banime\b/.test(t)?'anime':/\bgato|gata\b/.test(t)?'cat':/\brobo\b/.test(t)?'robot':/\bcrianca|menino|menina\b/.test(t)?'child':/\bidoso|idosa|velho|velha|avo\b/.test(t)?'elder':/\bmulher|rapariga|heroina|jogadora\b/.test(t)?'woman':/\bhomem|rapaz|heroi|jogador\b/.test(t)?'man':null;
  const ageM=t.match(/(\d{1,3})\s*anos/); const age=ageM?Number(ageM[1]):undefined;
  const wants=/(personagem|heroi|heroina|jogador|jogadora|muda|troca|quero|mete|cria|faz|seja|ser|idade|cabelo|roupa|vestido)/.test(t)||(form!=null&&age!=null)||/\b(alien|peixe|anime)\b/.test(t);
  if(!wants||(!form&&age==null&&!/cabelo|roupa|vestido|idade/.test(t)))return null;
  const a=defaultAppearance(form||(age!=null&&age<13?'child':age!=null&&age>=60?'elder':'man'),age);
  if(/cabelo comprido|longo/.test(t))a.hairStyle='long'; else if(/cabelo curto/.test(t))a.hairStyle='short';
  else if(/rabo de cavalo|ponytail/.test(t))a.hairStyle='ponytail'; else if(/coque/.test(t))a.hairStyle='bun';
  else if(/espetado|spiky/.test(t))a.hairStyle='spiky'; else if(/careca|sem cabelo/.test(t))a.hairStyle='bald';
  else if(/moicano|mohawk/.test(t))a.hairStyle='mohawk';
  for(const [word,color] of Object.entries(COLOR_WORDS)){
    if(new RegExp(`cabelo ${word}|${word} de cabelo`).test(t))a.hairColor=color;
    if(new RegExp(`roupa ${word}|vestido ${word}|camisola ${word}|fato ${word}`).test(t))a.shirt=color;
    if(new RegExp(`calcas ${word}`).test(t))a.pants=color;
    if(new RegExp(`sapatos ${word}|tenis ${word}`).test(t))a.shoes=color;
  }
  if(/pele escura/.test(t))a.skinTone='#6b4226'; else if(/pele clara/.test(t))a.skinTone='#ffd7ba'; else if(/pele verde/.test(t))a.skinTone='#86efac';
  return sanitizeAppearance(a);
}
export const appearanceLabel=(a:CharacterAppearance)=>`${CHARACTER_FORMS.find(f=>f.id===a.form)?.icon||'🧍'} ${CHARACTER_FORMS.find(f=>f.id===a.form)?.name||a.form}, ${a.age} anos, cabelo ${a.hairStyle}`;

export const SKINS_KNOWLEDGE = [
  'PERSONAGENS VARIADOS v234 (pes-chao-personagens-variados-export-pwa-apk-v234): pes/sola exatamente no chao, nunca atravessam o terreno. Cada personagem tem cara/idade/cabelo/roupa proprios; NPC/inimigos nascem diferentes. Personalizar no chat ou Skins: homem/mulher/crianca/idoso/alien/peixe/anime/robo/gato, idade (ex.: mulher de 30 anos), cabelo comprido/curto/rabo de cavalo/coque/espetado/careca + cor, roupa/calcas/sapatos + cor. Exportar jogo: HTML jogavel offline, ZIP PWA offline e ZIP projeto Capacitor para compilar APK Android (Android Studio/CI; navegador nao compila APK assinado sozinho).',
  `SKINS/ACESSORIOS/ARMAS/VEICULOS (${gameSkinsVersion}): menu de skins no Estúdio Jogo 3D (workspace Skins) veste o herói articulado que anda — ${SKINS.map((s) => `${s.icon} ${s.name}`).join(', ')}. Cada skin muda camisola/calças/pele/cabelo/sapatos + acessório (boné, chapéu, capacete, coroa, óculos, mochila, capa, escudo, auscultadores). Chat: "veste o herói de ninja", "skin de polícia", "mete um chapéu", "tira o acessório".`,
  'Armas com pega real na mão direita (espada/pistola/varinha uma mão; espingarda/arco duas mãos), apontadas para a frente, nunca a atravessar o corpo; troca de arma anima a pega. GLB continua só NPC/inimigo/prop — skins/veículos nossos são o que o jogador usa e conduz.',
  `Veículos conduzíveis no cenário: ${VEHICLES.map((v) => `${v.icon} ${v.name}`).join(', ')} — chat "mete um carro/helicóptero/barco/mota", ou workspace Skins → Veículos. No jogo: aproxima-te e toca Y/Interagir para entrar, D-pad conduz (helicóptero voa, barco flutua), Y sai. Rodas/rotor giram, física sem atravessar paredes/árvores.`,
  'Barra de vida estilo GTA: barrinha segmentada 0..100% que baixa com o dano (fantasma branco do dano recente), número/percentagem ao lado, cor personalizável; ou corações/número. Chat: "barra de vida estilo GTA", "barra de vida verde".',
  'Fontes GLB licenciadas extra (pesquisa dentro da app): Khronos glTF Sample Assets (modelos de referência, licença por modelo), three.js examples models (MIT/créditos por modelo), Kenney/Quaternius CC0, OpenGameArt (licença por item), Poly Pizza CC — além de Poly Haven/ambientCG/Gobkit/Sketchfab/Openverse. Confirmar licença de cada item antes de uso comercial; GLB importado entra como NPC/inimigo/prop/veículo de cenário.',
].join('\n');

/** Lição/dataset: o que a ferramenta aprende sobre skins/veículos/fontes. */
export function skinVehicleDatasetLesson(): { title: string; text: string; tags: string[] } {
  return {
    title: 'Skins, acessórios, armas com pega, veículos e fontes GLB (v229)',
    text: SKINS_KNOWLEDGE,
    tags: ['jogo-3d', 'skins', 'acessorios', 'armas', 'veiculos', 'fontes-glb', 'dataset'],
  };
}

/** v320 personagem certo por género quando a loja não tem escolha equipada:
 * corredor no endless, futebolista no futebol, pescador na pesca… à escala
 * humana e orientação certa tratadas na cena; isto é só a roupa/forma. */
export const GENRE_DEFAULT_SKIN: Record<string, string> = {
  endless: 'corredor', sports: 'futebol', fishing: 'pescador', fighting: 'lutador',
  fps: 'soldado', survival: 'soldado', sandbox: 'construtor', adventure: 'explorador',
  city: 'heroi', racing: 'motoqueiro', horror: 'explorador', tower: 'cavaleiro', hide: 'ninja', puzzle: 'explorador', platform: 'corredor',
};
export const defaultSkinForGenre = (genre: string) => GENRE_DEFAULT_SKIN[genre] || 'heroi';
export function validateGenreSkins(): boolean {
  return Object.values(GENRE_DEFAULT_SKIN).every((id) => SKINS.some((s) => s.id === id))
    && defaultSkinForGenre('endless') === 'corredor' && defaultSkinForGenre('sports') === 'futebol'
    && SKINS.length >= 17;
}
