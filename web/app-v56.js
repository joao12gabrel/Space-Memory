/* v56: arte por código a partir da frase — vários sujeitos.
   "quero um gato e um cão" desenha gato + cão lado a lado.
   Parser: sujeitos/animais/objetos, quantidades, cores, ações e fundo.
   SVG procedural editável por camadas. Honesto: desenho por código. */
(()=>{'use strict';
window.__SM_VERSION='v56';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const COLORS={laranja:'#f97316',castanho:'#92400e',preto:'#1f2937',branco:'#f8fafc',cinzento:'#94a3b8',cinza:'#94a3b8',
 vermelho:'#ef4444',azul:'#38bdf8',verde:'#22c55e',amarelo:'#facc15',rosa:'#f9a8d4',roxo:'#a855f7',dourado:'#f59e0b'};
const SUBJECTS=[
 ['gato',/\bgat[oa]s?\b/,'#f59e0b'],['cao',/\b(cao|caes|cachorr[oa]s?)\b/,'#b45309'],
 ['passaro',/\b(passaro|passaros|ave|aves)\b/,'#38bdf8'],['peixe',/\bpeixe?s?\b/,'#22d3ee'],
 ['raposa',/\braposas?\b/,'#ea580c'],['urso',/\burs[oa]s?\b/,'#92400e'],
 ['leao',/\b(leao|leoes|leoa)\b/,'#d97706'],['cavalo',/\bcaval[oa]s?\b/,'#78350f'],
 ['coelho',/\bcoelh[oa]s?\b/,'#e2e8f0'],['tartaruga',/\btartarugas?\b/,'#22c55e'],
 ['borboleta',/\bborboletas?\b/,'#ec4899'],['robo',/\brobos?\b/,'#94a3b8'],
 ['menina',/\b(menina|mulher|rapariga)\b/,'#ec4899'],['menino',/\b(menino|homem|rapaz)\b/,'#38bdf8'],
 ['personagem',/\b(personagem|mascote|heroi|heroina)\b/,'#10b981'],
 ['carro',/\bcarros?\b/,'#ef4444'],['bicicleta',/\b(bicicleta|bike)s?\b/,'#38bdf8'],
 ['barco',/\b(barco|navio)s?\b/,'#f8fafc'],['aviao',/\b(aviao|avioes)\b/,'#e2e8f0'],
 ['foguete',/\bfoguetes?\b/,'#f8fafc'],['casa',/\bcasas?\b/,'#f59e0b'],
 ['arvore',/\barvores?\b/,'#22c55e'],['flor',/\b(flor|flores)\b/,'#ec4899'],
 ['bola',/\bbolas?\b/,'#ef4444'],['coracao',/\b(coracao|coracoes)\b/,'#ef4444'],
 ['estrela',/\bestrelas?\b/,'#facc15'],['livro',/\blivros?\b/,'#a855f7'],
 ['relogio',/\brelogios?\b/,'#facc15'],['camera',/\b(camera|camara|maquina fotografica)s?\b/,'#334155']];
const NUM={um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5};
function parse(prompt){
 const p=norm(prompt);const found=[];
 for(const [kind,re,def] of SUBJECTS){
  const m=re.exec(p);if(!m)continue;
  const before=p.slice(Math.max(0,m.index-22),m.index);
  const after=p.slice(m.index,m.index+34);
  let count=1;const nm=before.match(/\b(\d+|um|uma|dois|duas|tres|quatro|cinco)\s+(?:\w+\s+)?$/);
  if(nm)count=Math.min(5,NUM[nm[1]]||parseInt(nm[1],10)||1);
  let color=def;for(const c in COLORS){if(new RegExp('\\b'+c+'\\b').test(after)||new RegExp('\\b'+c+'\\s+\\w{0,3}$').test(before)){color=COLORS[c];break}}
  found.push({kind,count,color,at:m.index});
 }
 found.sort((a,b)=>a.at-b.at);
 const subjects=[];found.forEach(f=>{for(let i=0;i<f.count;i++)subjects.push({kind:f.kind,color:f.color})});
 const astronaut=/astronauta|cosmonauta/.test(p);
 const bg=astronaut?'espaco':/praia|mar|oceano/.test(p)?'praia':/cidade|lisboa|rua|predio/.test(p)?'cidade':
  /espaco|planeta|galaxia|lua/.test(p)?'espaco':/floresta|bosque/.test(p)?'floresta':
  /neve|inverno/.test(p)?'neve':/campo|jardim|parque|paisagem/.test(p)?'campo':'campo';
 const mood=astronaut||/noite|lua|estrelas/.test(p)?'noite':/por do sol|entardecer|sunset/.test(p)?'pordosol':'dia';
 const action=/dormir|a dormir|sono/.test(p)?'dormir':/saltar|pular/.test(p)?'saltar':
  /correr|a correr/.test(p)?'correr':/voar|a voar/.test(p)?'voar':/nadar|a nadar/.test(p)?'nadar':
  /brincar|a brincar|jogar/.test(p)?'brincar':/abrac/.test(p)?'abracar':/beij/.test(p)?'beijar':'';
 return{subjects:subjects.slice(0,6),bg,mood,action,astronaut};
}
/* ---- desenhos (origem no centro, chão em y=150, largura ~320) ---- */
function eyes(x,y,gap){return '<circle cx="'+(x-gap)+'" cy="'+y+'" r="11" fill="#111827"/><circle cx="'+(x+gap)+'" cy="'+y+'" r="11" fill="#111827"/>'}
function draw(kind,c){
 const ink='#f8fafc',dark='#111827';
 switch(kind){
 case 'gato':return '<path d="M95 60 Q185 20 175 -75" fill="none" stroke="'+c+'" stroke-width="26" stroke-linecap="round"/>'+
  '<ellipse cx="0" cy="72" rx="105" ry="82" fill="'+c+'"/><path d="M-78 -88 L-58 -168 L-6 -112Z M78 -88 L58 -168 L6 -112Z" fill="'+c+'"/>'+
  '<circle cy="-62" r="86" fill="'+c+'"/><ellipse cy="-28" rx="46" ry="34" fill="'+ink+'" opacity=".9"/>'+eyes(0,-78,34)+
  '<path d="M-10 -44 Q0 -32 10 -44 L0 -24Z" fill="#ec4899"/><path d="M-82 -40 H-138 M-78 -18 L-130 2 M82 -40 H138 M78 -18 L130 2" stroke="'+ink+'" stroke-width="6" stroke-linecap="round"/>'+
  '<ellipse cx="-58" cy="148" rx="38" ry="16" fill="'+c+'"/><ellipse cx="58" cy="148" rx="38" ry="16" fill="'+c+'"/>';
 case 'cao':return '<path d="M105 45 Q185 -5 160 -85" fill="none" stroke="'+c+'" stroke-width="24" stroke-linecap="round"/>'+
  '<ellipse cx="0" cy="72" rx="112" ry="82" fill="'+c+'"/><ellipse cx="-88" cy="-62" rx="34" ry="78" fill="'+dark+'" opacity=".55" transform="rotate(14 -88 -62)"/>'+
  '<ellipse cx="88" cy="-62" rx="34" ry="78" fill="'+dark+'" opacity=".55" transform="rotate(-14 88 -62)"/>'+
  '<circle cy="-62" r="84" fill="'+c+'"/><ellipse cy="-22" rx="50" ry="38" fill="'+ink+'"/>'+eyes(0,-82,34)+
  '<ellipse cy="-38" rx="17" ry="12" fill="'+dark+'"/><path d="M0 -26 V-8 M-18 2 Q0 16 18 2" stroke="'+dark+'" stroke-width="6" fill="none" stroke-linecap="round"/>'+
  '<path d="M-14 12 Q0 52 14 12Z" fill="#f472b6"/><ellipse cx="-60" cy="148" rx="40" ry="16" fill="'+c+'"/><ellipse cx="60" cy="148" rx="40" ry="16" fill="'+c+'"/>';
 case 'passaro':return '<path d="M-95 35 L-185 -35 L-160 70Z" fill="'+c+'"/><ellipse rx="112" ry="92" cy="35" fill="'+c+'"/>'+
  '<circle cx="78" cy="-48" r="60" fill="'+c+'"/><path d="M132 -48 L198 -26 L132 -4Z" fill="#f59e0b"/>'+eyes(88,-62,0).replace('cx="88"','cx="88"')+
  '<path d="M-48 -2 Q38 -72 78 32 Q6 78 -48 -2Z" fill="'+ink+'" opacity=".55"/><path d="M-25 122 V152 M35 122 V152" stroke="#f59e0b" stroke-width="8" stroke-linecap="round"/>';
 case 'peixe':return '<path d="M-105 0 L-195 -82 L-172 0 L-195 82Z" fill="'+c+'"/><path d="M-125 0 Q-20 -105 105 -58 Q178 0 105 58 Q-20 105 -125 0Z" fill="'+c+'"/>'+
  '<path d="M-25 -62 Q28 -118 78 -58" fill="'+ink+'" opacity=".6"/><circle cx="82" cy="-22" r="13" fill="'+dark+'"/>'+
  '<path d="M28 -52 Q58 0 28 52" fill="none" stroke="'+ink+'" stroke-width="7" opacity=".7"/><circle cx="150" cy="-92" r="13" fill="none" stroke="'+ink+'" stroke-width="5" opacity=".8"/><circle cx="182" cy="-128" r="9" fill="none" stroke="'+ink+'" stroke-width="5" opacity=".8"/>';
 case 'raposa':return '<path d="M80 95 Q205 80 185 -30 Q150 55 70 40Z" fill="'+c+'"/><path d="M185 -30 Q172 18 140 42 Q180 30 185 -30Z" fill="'+ink+'"/>'+
  '<ellipse cy="78" rx="100" ry="76" fill="'+c+'"/><path d="M-80 -92 L-62 -180 L-4 -116Z M80 -92 L62 -180 L4 -116Z" fill="'+c+'"/>'+
  '<circle cy="-60" r="84" fill="'+c+'"/><path d="M-84 -34 Q0 62 84 -34 Q52 38 0 44 Q-52 38 -84 -34Z" fill="'+ink+'"/>'+eyes(0,-80,34)+
  '<ellipse cy="-16" rx="14" ry="10" fill="'+dark+'"/>';
 case 'urso':return '<circle cx="-68" cy="-132" r="34" fill="'+c+'"/><circle cx="68" cy="-132" r="34" fill="'+c+'"/>'+
  '<ellipse cy="72" rx="112" ry="86" fill="'+c+'"/><ellipse cy="86" rx="62" ry="56" fill="'+ink+'" opacity=".75"/>'+
  '<circle cy="-62" r="88" fill="'+c+'"/><ellipse cy="-30" rx="46" ry="36" fill="'+ink+'"/>'+eyes(0,-84,34)+
  '<ellipse cy="-44" rx="16" ry="11" fill="'+dark+'"/>';
 case 'leao':return '<circle cy="-38" r="128" fill="#92400e"/><ellipse cy="92" rx="98" ry="66" fill="'+c+'"/>'+
  '<circle cy="-48" r="86" fill="'+c+'"/><ellipse cy="-14" rx="46" ry="36" fill="'+ink+'"/>'+eyes(0,-66,34)+
  '<path d="M-12 -32 Q0 -20 12 -32 L0 -12Z" fill="#7c2d12"/>';
 case 'cavalo':return '<path d="M-118 20 Q-185 70 -160 150" fill="none" stroke="'+dark+'" stroke-width="26" stroke-linecap="round"/>'+
  '<ellipse cx="-10" cy="42" rx="128" ry="72" fill="'+c+'"/><path d="M72 18 L128 -108 L178 -88 L118 42Z" fill="'+c+'"/>'+
  '<path d="M84 -112 Q60 -20 92 30 L66 36 Q44 -40 58 -104Z" fill="'+dark+'"/><ellipse cx="158" cy="-78" rx="42" ry="30" fill="'+c+'" transform="rotate(24 158 -78)"/>'+
  '<circle cx="118" cy="-104" r="10" fill="'+dark+'"/><circle cx="182" cy="-62" r="7" fill="'+dark+'"/>'+
  '<path d="M-92 96 V152 M-38 104 V152 M58 104 V152 M102 88 V152" stroke="'+c+'" stroke-width="24" stroke-linecap="round"/>';
 case 'coelho':return '<ellipse cx="-42" cy="-168" rx="26" ry="82" fill="'+c+'"/><ellipse cx="42" cy="-168" rx="26" ry="82" fill="'+c+'"/>'+
  '<ellipse cx="-42" cy="-168" rx="12" ry="58" fill="#f9a8d4"/><ellipse cx="42" cy="-168" rx="12" ry="58" fill="#f9a8d4"/>'+
  '<ellipse cy="82" rx="96" ry="72" fill="'+c+'"/><circle cy="-48" r="78" fill="'+c+'"/>'+eyes(0,-62,32)+
  '<path d="M-9 -32 Q0 -22 9 -32 L0 -16Z" fill="#ec4899"/><rect x="-11" y="-8" width="22" height="26" rx="5" fill="'+ink+'"/>';
 case 'tartaruga':return '<path d="M-140 92 Q-140 -48 0 -52 Q140 -48 140 92Z" fill="'+c+'"/>'+
  '<path d="M-88 92 Q-80 -18 0 -22 Q80 -18 88 92Z" fill="'+ink+'" opacity=".35"/><circle cx="168" cy="48" r="42" fill="#86efac"/>'+
  '<circle cx="182" cy="36" r="8" fill="'+dark+'"/><ellipse cx="-92" cy="128" rx="40" ry="20" fill="#86efac"/><ellipse cx="82" cy="128" rx="40" ry="20" fill="#86efac"/>';
 case 'borboleta':return '<ellipse cx="-88" cy="-48" rx="88" ry="62" fill="'+c+'" transform="rotate(-28 -88 -48)"/>'+
  '<ellipse cx="88" cy="-48" rx="88" ry="62" fill="'+c+'" transform="rotate(28 88 -48)"/>'+
  '<ellipse cx="-76" cy="58" rx="70" ry="50" fill="'+c+'" opacity=".75" transform="rotate(24 -76 58)"/>'+
  '<ellipse cx="76" cy="58" rx="70" ry="50" fill="'+c+'" opacity=".75" transform="rotate(-24 76 58)"/>'+
  '<ellipse cy="8" rx="20" ry="92" fill="'+dark+'"/><circle cy="-96" r="26" fill="'+dark+'"/>'+
  '<path d="M-10 -116 Q-58 -168 -88 -158 M10 -116 Q58 -168 88 -158" fill="none" stroke="'+dark+'" stroke-width="7" stroke-linecap="round"/>';
 case 'robo':return '<path d="M0 -168 V-128" stroke="'+c+'" stroke-width="10"/><circle cy="-182" r="16" fill="#ef4444"/>'+
  '<rect x="-88" y="-128" width="176" height="138" rx="34" fill="'+c+'"/><rect x="-64" y="-96" width="128" height="58" rx="24" fill="'+dark+'"/>'+
  '<circle cx="-32" cy="-67" r="13" fill="#22d3ee"/><circle cx="32" cy="-67" r="13" fill="#22d3ee"/>'+
  '<path d="M-34 -22 H34" stroke="'+dark+'" stroke-width="8" stroke-linecap="round"/>'+
  '<rect x="-72" y="26" width="144" height="104" rx="26" fill="'+c+'"/><circle cy="72" r="24" fill="#22d3ee"/>'+
  '<path d="M-72 48 Q-148 78 -132 138 M72 48 Q148 78 132 138" fill="none" stroke="'+c+'" stroke-width="30" stroke-linecap="round"/>';
 case 'menina': case 'menino': case 'personagem':{
  const hair=kind==='menina'?'#7c2d12':dark;
  return (kind==='menina'?'<path d="M-92 -118 Q-118 60 -72 118 L72 118 Q118 60 92 -118Z" fill="'+hair+'"/>':'')+
  '<path d="M-78 152 Q-66 28 0 12 Q66 28 78 152Z" fill="'+c+'"/><circle cy="-72" r="84" fill="#f2c9a4"/>'+
  '<path d="M-86 -84 Q-58 -178 22 -162 Q94 -148 82 -78 Q42 -128 -10 -116 Q-62 -104 -86 -84Z" fill="'+hair+'"/>'+eyes(0,-72,32)+
  '<path d="M-28 -28 Q0 -4 28 -28" fill="none" stroke="'+dark+'" stroke-width="8" stroke-linecap="round"/>'+
  '<circle cx="-56" cy="-40" r="15" fill="#f9a8d4" opacity=".8"/><circle cx="56" cy="-40" r="15" fill="#f9a8d4" opacity=".8"/>'+
  '<path d="M-70 58 Q-142 102 -118 152 M70 58 Q142 102 118 152" fill="none" stroke="'+c+'" stroke-width="34" stroke-linecap="round"/>';}
 case 'carro':return '<path d="M-190 62 Q-178 -18 -82 -30 L-30 -96 Q82 -110 132 -30 Q196 -16 190 62Z" fill="'+c+'"/>'+
  '<path d="M-58 -42 L-22 -84 Q66 -94 108 -42Z" fill="#bae6fd"/><rect x="-188" y="28" width="376" height="15" rx="7" fill="'+ink+'" opacity=".8"/>'+
  '<circle cx="-108" cy="78" r="42" fill="'+dark+'"/><circle cx="112" cy="78" r="42" fill="'+dark+'"/>'+
  '<circle cx="-108" cy="78" r="17" fill="'+ink+'"/><circle cx="112" cy="78" r="17" fill="'+ink+'"/>';
 case 'bicicleta':return '<circle cx="-105" cy="88" r="62" fill="none" stroke="'+dark+'" stroke-width="13"/><circle cx="112" cy="88" r="62" fill="none" stroke="'+dark+'" stroke-width="13"/>'+
  '<path d="M-105 88 L-18 -28 L112 88 L8 88 L-18 -28 M8 88 L-34 -52 M-58 -58 H-12 M112 88 L84 -58 M62 -66 H104" fill="none" stroke="'+c+'" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>';
 case 'barco':return '<path d="M-178 62 H178 L128 138 H-118Z" fill="#92400e"/><rect x="-8" y="-168" width="14" height="232" fill="#78350f"/>'+
  '<path d="M12 -162 L12 42 L142 42Z" fill="'+c+'"/><path d="M-20 -132 L-20 42 L-122 42Z" fill="'+ink+'" opacity=".9"/>'+
  '<path d="M-190 158 Q-120 132 -55 158 Q15 184 82 158 Q145 134 195 158" fill="none" stroke="#38bdf8" stroke-width="14" stroke-linecap="round"/>';
 case 'aviao':return '<path d="M-205 22 Q-120 -34 92 -30 Q198 -24 208 8 Q196 42 78 46 L-150 52 Q-205 48 -205 22Z" fill="'+c+'"/>'+
  '<path d="M-168 8 L-218 -82 L-148 -70 L-104 2Z" fill="#38bdf8"/><path d="M-28 38 L-92 132 L28 118 L72 40Z" fill="#38bdf8"/>'+
  [-118,-72,-26,20,66].map(x=>'<circle cx="'+x+'" cy="2" r="13" fill="#bae6fd"/>').join('');
 case 'foguete':return '<path d="M0 -205 Q72 -112 66 62 L-66 62 Q-72 -112 0 -205Z" fill="'+c+'"/><circle cy="-72" r="36" fill="#38bdf8"/>'+
  '<path d="M-62 18 L-138 122 L-48 96Z M62 18 L138 122 L48 96Z" fill="#ef4444"/>'+
  '<path d="M-32 72 Q0 178 32 72 Q0 104 -32 72Z" fill="#f97316"/><path d="M-16 78 Q0 138 16 78Z" fill="#facc15"/>';
 case 'casa':return '<rect x="-118" y="-18" width="236" height="168" fill="'+c+'"/><path d="M-148 -14 L0 -148 L148 -14Z" fill="#b45309"/>'+
  '<rect x="-34" y="52" width="68" height="98" rx="8" fill="#78350f"/><circle cx="20" cy="102" r="7" fill="#facc15"/>'+
  '<rect x="-94" y="22" width="44" height="44" fill="#bae6fd"/><rect x="52" y="22" width="44" height="44" fill="#bae6fd"/>';
 case 'arvore':return '<rect x="-17" y="22" width="34" height="130" rx="12" fill="#78350f"/>'+
  '<circle cx="-72" cy="-18" r="76" fill="'+c+'"/><circle cx="72" cy="-18" r="76" fill="'+c+'"/><circle cy="-96" r="92" fill="'+c+'"/>'+
  '<circle cx="-48" cy="-72" r="13" fill="#ef4444"/><circle cx="38" cy="-118" r="13" fill="#ef4444"/><circle cx="66" cy="-28" r="13" fill="#ef4444"/>';
 case 'flor':return '<path d="M0 152 Q-12 62 0 -8" fill="none" stroke="#22c55e" stroke-width="13" stroke-linecap="round"/>'+
  '<path d="M-4 92 Q-82 62 -96 8 Q-34 12 -4 62Z" fill="#22c55e"/>'+
  [0,60,120,180,240,300].map(a=>'<ellipse cx="0" cy="-118" rx="34" ry="58" fill="'+c+'" transform="rotate('+a+' 0 -62)"/>').join('')+
  '<circle cy="-62" r="34" fill="#facc15"/>';
 case 'bola':return '<circle cy="18" r="118" fill="'+c+'"/><path d="M-118 18 Q0 -52 118 18 M-118 18 Q0 92 118 18 M0 -100 V136" fill="none" stroke="'+ink+'" stroke-width="11" opacity=".85"/>';
 case 'coracao':return '<path d="M0 138 C-168 28 -128 -118 -52 -118 C-18 -118 0 -92 0 -70 C0 -92 18 -118 52 -118 C128 -118 168 28 0 138Z" fill="'+c+'"/>';
 case 'estrela':return '<path d="M0 -165 L44 -58 L158 -52 L68 20 L98 132 L0 68 L-98 132 L-68 20 L-158 -52 L-44 -58Z" fill="'+c+'"/>'+eyes(0,-8,30)+
  '<path d="M-26 34 Q0 56 26 34" fill="none" stroke="'+dark+'" stroke-width="8" stroke-linecap="round"/>';
 case 'livro':return '<path d="M0 -108 Q-72 -138 -138 -112 V118 Q-70 92 0 122 Q70 92 138 118 V-112 Q72 -138 0 -108Z" fill="'+c+'"/>'+
  '<path d="M0 -108 V122" stroke="'+ink+'" stroke-width="8"/><path d="M-108 -66 Q-58 -84 -22 -68 M-108 -22 Q-58 -40 -22 -24 M22 -68 Q58 -84 108 -66 M22 -24 Q58 -40 108 -22" stroke="'+ink+'" stroke-width="8" fill="none" opacity=".8"/>';
 case 'relogio':return '<circle cy="-6" r="138" fill="'+c+'"/><circle cy="-6" r="112" fill="'+ink+'"/>'+
  '<path d="M0 -6 V-78 M0 -6 L58 28" stroke="'+dark+'" stroke-width="13" stroke-linecap="round"/><circle cy="-6" r="13" fill="'+dark+'"/>';
 case 'camera':return '<rect x="-152" y="-72" width="304" height="196" rx="30" fill="'+c+'"/><rect x="-58" y="-112" width="116" height="48" rx="14" fill="'+c+'"/>'+
  '<circle cy="26" r="72" fill="'+dark+'"/><circle cy="26" r="46" fill="#38bdf8"/><circle cx="-18" cy="8" r="15" fill="'+ink+'" opacity=".85"/>'+
  '<circle cx="112" cy="-34" r="13" fill="#facc15"/>';
 default:return '<circle cy="0" r="105" fill="'+c+'"/>'+eyes(0,-22,36)+'<path d="M-38 34 Q0 66 38 34" fill="none" stroke="'+dark+'" stroke-width="9" stroke-linecap="round"/>';
 }
}
function background(o,R){
 const W=o.w,H=o.h;let s='';
 const sky=o.mood==='noite'?['#070b1d','#1e293b']:o.mood==='pordosol'?['#2b1055','#f97316']:['#7dd3fc','#e0f2fe'];
 s+='<defs><linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+sky[0]+'"/><stop offset="1" stop-color="'+sky[1]+'"/></linearGradient></defs><rect width="'+W+'" height="'+H+'" fill="url(#ceu)"/>';
 if(o.mood==='noite'||o.bg==='espaco'){for(let i=0;i<110;i++)s+='<circle cx="'+(R()*W).toFixed(0)+'" cy="'+(R()*H*.72).toFixed(0)+'" r="'+(1+R()*2.6).toFixed(1)+'" fill="#fff" opacity="'+(.4+R()*.6).toFixed(2)+'"/>'}
 if(o.bg==='espaco'){s+='<circle cx="'+W*.8+'" cy="'+H*.2+'" r="'+Math.min(W,H)*.11+'" fill="#a855f7"/><ellipse cx="'+W*.8+'" cy="'+H*.2+'" rx="'+Math.min(W,H)*.19+'" ry="'+Math.min(W,H)*.045+'" fill="none" stroke="#f8fafc" stroke-width="6" opacity=".7" transform="rotate(-16 '+W*.8+' '+H*.2+')"/>';
  s+='<path d="M0 '+H+' Q'+W*.3+' '+H*.8+' '+W*.55+' '+H*.9+' Q'+W*.82+' '+H*.78+' '+W+' '+H*.88+' L'+W+' '+H+'Z" fill="#334155"/>';
  for(let i=0;i<16;i++)s+='<ellipse cx="'+(R()*W)+'" cy="'+(H*.9+R()*H*.08)+'" rx="'+(14+R()*34)+'" ry="'+(5+R()*9)+'" fill="#1e293b" opacity=".7"/>';
  return s;}
 const sx=W*.82,sy=H*.17;
 if(o.mood==='noite')s+='<circle cx="'+sx+'" cy="'+sy+'" r="'+Math.min(W,H)*.065+'" fill="#fef9c3"/><circle cx="'+(sx-Math.min(W,H)*.032)+'" cy="'+(sy-Math.min(W,H)*.02)+'" r="'+Math.min(W,H)*.055+'" fill="'+sky[0]+'"/>';
 else s+='<circle cx="'+sx+'" cy="'+sy+'" r="'+Math.min(W,H)*.075+'" fill="#fde047"/><circle cx="'+sx+'" cy="'+sy+'" r="'+Math.min(W,H)*.115+'" fill="#fde047" opacity=".28"/>';
 for(let i=0;i<4;i++){const x=W*(.1+R()*.72),y=H*(.1+R()*.2),r=Math.min(W,H)*(.035+R()*.03);
  s+='<g fill="#ffffff" opacity="'+(o.mood==='noite'?.25:.92)+'"><ellipse cx="'+x+'" cy="'+y+'" rx="'+r*1.9+'" ry="'+r+'" /><ellipse cx="'+(x-r)+'" cy="'+(y+r*.25)+'" rx="'+r*1.25+'" ry="'+r*.75+'"/><ellipse cx="'+(x+r)+'" cy="'+(y+r*.25)+'" rx="'+r*1.35+'" ry="'+r*.8+'"/></g>'}
 if(o.bg==='cidade'){let x=-10;while(x<W){const bw=W*(.08+R()*.09),bh=H*(.3+R()*.42);
   s+='<rect x="'+x+'" y="'+(H*.86-bh)+'" width="'+bw+'" height="'+bh+'" fill="'+(o.mood==='dia'?'#64748b':'#111827')+'"/>';
   for(let wy=H*.86-bh+20;wy<H*.84;wy+=36)for(let wx=x+12;wx<x+bw-16;wx+=28)if(R()>.42)s+='<rect x="'+wx+'" y="'+wy+'" width="13" height="17" fill="#fde68a" opacity="'+(.55+R()*.45)+'"/>';
   x+=bw+7}
  s+='<rect y="'+H*.86+'" width="'+W+'" height="'+H*.14+'" fill="#1f2937"/><path d="M0 '+H*.93+' H'+W+'" stroke="#facc15" stroke-width="6" stroke-dasharray="42 30"/>';
  return s;}
 if(o.bg==='praia'){s+='<rect y="'+H*.58+'" width="'+W+'" height="'+H*.28+'" fill="#0ea5e9"/>';
  for(let i=0;i<7;i++)s+='<path d="M'+(R()*W*.8)+' '+(H*(.63+R()*.18))+' q34 -16 68 0 q34 16 68 0" fill="none" stroke="#e0f2fe" stroke-width="6" opacity=".8"/>';
  s+='<path d="M0 '+H*.84+' Q'+W*.35+' '+H*.78+' '+W+' '+H*.86+' L'+W+' '+H+' L0 '+H+'Z" fill="#fde68a"/>';
  return s;}
 const ground=o.bg==='neve'?'#f1f5f9':'#22c55e',dark=o.bg==='neve'?'#cbd5e1':'#15803d';
 s+='<path d="M0 '+H*.72+' Q'+W*.28+' '+H*.6+' '+W*.52+' '+H*.71+' Q'+W*.78+' '+H*.6+' '+W+' '+H*.7+' L'+W+' '+H+' L0 '+H+'Z" fill="'+dark+'" opacity=".75"/>';
 s+='<path d="M0 '+H*.84+' Q'+W*.35+' '+H*.76+' '+W+' '+H*.85+' L'+W+' '+H+' L0 '+H+'Z" fill="'+ground+'"/>';
 const trees=o.bg==='floresta'?16:6;
 for(let i=0;i<trees;i++){const x=R()*W,y=H*(.74+R()*.12),sc=.5+R()*.9;
  s+='<g transform="translate('+x+' '+y+') scale('+sc+')">'+draw('arvore',o.bg==='neve'?'#e2e8f0':'#16a34a')+'</g>'}
 if(o.bg==='neve')for(let i=0;i<70;i++)s+='<circle cx="'+(R()*W)+'" cy="'+(R()*H)+'" r="'+(2+R()*4)+'" fill="#fff" opacity=".9"/>';
 else for(let i=0;i<26;i++){const x=R()*W,y=H*(.88+R()*.1);
  s+='<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+['#f472b6','#facc15','#fff'][i%3]+'"/><path d="M'+x+' '+y+' v14" stroke="#15803d" stroke-width="4"/>'}
 return s;
}
function buildSVG(o){
 const W=o.w,H=o.h,R=rng(o.seed);
 const parsed=parse(o.prompt);
 let subjects=parsed.subjects;
 if(!subjects.length)subjects=[{kind:'personagem',color:'#10b981'}];
 const groundY=o.bg==='espaco'?H*.9:H*.86;
 const n=subjects.length;
 const slot=W/Math.max(n,1);
 const baseScale=Math.min(slot/380,H/760)*(n===1?1.25:1);
 let body='';
 subjects.forEach((s,i)=>{
  const cx=slot*(i+.5);
  let lift=0,tilt=0;
  if(parsed.action==='saltar')lift=-H*.07*(i%2?0.55:1);
  if(parsed.action==='voar')lift=-H*.22;
  if(parsed.action==='nadar')lift=-H*.05;
  if(parsed.action==='correr')tilt=i%2?-7:7;
  const flip=n>1&&i>=Math.ceil(n/2)?-1:1;
  const sc=baseScale*(['flor','bola','coracao','estrela','livro','relogio'].includes(s.kind)?.72:1);
  body+='<ellipse cx="'+cx+'" cy="'+(groundY+8)+'" rx="'+150*sc+'" ry="'+20*sc+'" fill="#020617" opacity=".22"/>';
  if(parsed.action==='correr')body+='<path d="M'+(cx-190*sc)+' '+(groundY-90*sc)+' h-90 M'+(cx-180*sc)+' '+(groundY-160*sc)+' h-120" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".75"/>';
  const suit=parsed.astronaut?'<rect x="-132" y="-58" width="42" height="150" rx="18" fill="#cbd5e1"/><ellipse cy="86" rx="92" ry="70" fill="#f8fafc" opacity=".94"/><rect x="-42" y="48" width="84" height="58" rx="14" fill="#e2e8f0"/><circle cx="-20" cy="68" r="10" fill="#ef4444"/><circle cx="12" cy="68" r="10" fill="#38bdf8"/><rect x="-28" y="88" width="56" height="10" rx="5" fill="#94a3b8"/><circle cy="-62" r="118" fill="#bae6fd" opacity=".20" stroke="#f8fafc" stroke-width="13"/><path d="M-72 -142 Q-28 -172 34 -158" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".85"/>':'';
  body+='<g id="sujeito-'+s.kind+'-'+(i+1)+'" transform="translate('+cx+' '+(groundY-150*sc+lift)+') rotate('+tilt+') scale('+(flip*sc)+' '+sc+')">'+draw(s.kind,s.color)+suit+'</g>';
  if(parsed.action==='dormir')body+='<text x="'+(cx+120*sc)+'" y="'+(groundY-330*sc)+'" font-family="system-ui" font-size="'+Math.round(64*sc)+'" font-weight="800" fill="#e0f2fe">Z z z</text>';
 });
 if(parsed.action==='brincar'&&!subjects.some(s=>s.kind==='bola'))
  body+='<g transform="translate('+(W/2)+' '+(groundY-70*baseScale)+') scale('+(baseScale*.55)+')">'+draw('bola','#ef4444')+'</g>';
 if(parsed.action==='abracar'||parsed.action==='beijar')
  body+='<g transform="translate('+(W/2)+' '+(groundY-390*baseScale)+') scale('+(baseScale*.62)+')">'+draw('coracao','#ef4444')+'</g>';
 const title=(o.text||'').trim();
 const text=title?'<text x="'+W/2+'" y="'+H*.955+'" text-anchor="middle" font-family="system-ui,sans-serif" font-size="'+Math.round(Math.min(W,H)*.058)+'" font-weight="800" fill="#fff" stroke="#020617" stroke-width="7" paint-order="stroke">'+esc(title.slice(0,42))+'</text>':'';
 return{svg:'<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">'+
  '<g id="camada-fundo">'+background(Object.assign({},o,parsed),R)+'</g>'+
  '<g id="camada-sujeitos">'+body+'</g><g id="camada-texto">'+text+'</g></svg>',
  parsed,subjects};
}
function panel(){
 const old=$('v55code');if(old)old.remove();
 const d=document.createElement('section');d.id='v56code';d.className='card';
 d.innerHTML='<h3>🧩 Desenhar por código — escreve o que queres</h3>'+
 '<p class="small">Escreve a imagem e ela é <b>desenhada com programação</b>, como o stickman mas com muitos sujeitos: '+
 '“<b>quero um gato e um cão</b>”, “dois coelhos na neve”, “menina e robô na cidade à noite”, “gato laranja a brincar na praia”. '+
 'Grátis e ilimitado. <b>Honesto: desenho por código, não foto IA.</b></p>'+
 '<label style="display:block">Descreve a imagem<input id="v56prompt" value="quero um gato e um cão" style="width:100%;min-height:52px"></label>'+
 '<label style="display:block;margin-top:8px">Texto na imagem (opcional)<input id="v56text" placeholder="Ex.: Os meus amigos" style="width:100%;min-height:48px"></label>'+
 '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0">'+
 '<label>Formato<select id="v56format" style="width:100%;min-height:48px"><option value="1024x1024">Quadrado</option><option value="900x1200">Retrato</option><option value="1280x720">Paisagem 16:9</option></select></label>'+
 '<label>Variação<input id="v56seed" type="number" value="1" min="1" style="width:100%;min-height:48px"></label></div>'+
 '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0">'+
 '<button type="button" class="btn" id="v56make" style="min-height:52px">✨ Desenhar</button>'+
 '<button type="button" class="btn secondary" id="v56var" style="min-height:52px">🎲 Outra variação</button>'+
 '<button type="button" class="btn secondary" id="v56save" style="min-height:52px">💾 Guardar na galeria</button>'+
 '<button type="button" class="btn secondary" id="v56png" style="min-height:52px">⬇ PNG</button>'+
 '<button type="button" class="btn secondary" id="v56svg" style="min-height:52px">⬇ SVG</button></div>'+
 '<div id="v56preview" style="border-radius:16px;overflow:hidden;background:#020617"></div>'+
 '<p class="small" id="v56msg"></p>';
 let current='';
 function opts(){const q=id=>d.querySelector('#'+id);const [w,h]=q('v56format').value.split('x').map(Number);
  const prompt=q('v56prompt').value.trim()||'um gato e um cão';
  return{w,h,prompt,text:q('v56text').value,seed:hash(prompt+'|'+q('v56seed').value)};}
 function render(){const o=opts();const r=buildSVG(o);current=r.svg;
  d.querySelector('#v56preview').innerHTML=current.replace('<svg ','<svg style="width:100%;height:auto;display:block" ');
  d.querySelector('#v56msg').textContent='✅ Desenhei: '+r.subjects.map(s=>s.kind).join(' + ')+' · fundo '+r.parsed.bg+
   (r.parsed.action?' · ação '+r.parsed.action:'')+'.';
  return o;}
 function download(name,href){const a=document.createElement('a');a.download=name;a.href=href;a.click();}
 function pngURL(){return new Promise((res,rej)=>{const o=opts();const img=new Image();
  img.onload=()=>{const c=document.createElement('canvas');c.width=o.w;c.height=o.h;
   c.getContext('2d').drawImage(img,0,0,o.w,o.h);res(c.toDataURL('image/png'));};
  img.onerror=rej;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(current||buildSVG(o).svg);});}
 d.querySelector('#v56make').onclick=render;
 d.querySelector('#v56prompt').addEventListener('keydown',e=>{if(e.key==='Enter')render();});
 d.querySelector('#v56var').onclick=()=>{const sd=d.querySelector('#v56seed');sd.value=(+sd.value||1)+1;render();};
 d.querySelector('#v56svg').onclick=()=>{render();download('space-memory-desenho-codigo.svg',
  'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(current));};
 d.querySelector('#v56png').onclick=async()=>{render();download('space-memory-desenho-codigo.png',await pngURL());};
 d.querySelector('#v56save').onclick=async()=>{const o=render();const url=await pngURL();
  const prompt='[desenho por código] '+o.prompt;
  if(window.__smAddToLibrary)window.__smAddToLibrary(url,prompt,'desenho por código 🧩');
  else{const items=load('sm_library',[]);items.unshift({id:Date.now()+'',url,prompt,date:new Date().toISOString(),source:'desenho por código 🧩'});
   save('sm_library',items.slice(0,200));if(window.__smRenderLibrary)window.__smRenderLibrary();}
  d.querySelector('#v56msg').textContent='✅ Guardado na galeria como desenho por código.';};
 render();
 return d;
}
function mount(){const images=$('images');
 if(images&&!images.querySelector('#v56code'))images.prepend(panel());
 document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v56')el.textContent='· v56';});
 const st=$('status');if(st&&/v\d+/.test(st.textContent)&&!st.textContent.includes('v56'))st.textContent=st.textContent.replace(/v\d+/g,'v56');}
window.__smCodeArt={parse,buildSVG};
if(typeof document!=='undefined'&&document.getElementById){mount();setInterval(mount,3000);}
try{const L=load('sm_learnings',[]);
 if(!L.some(x=>(x.text||x).includes('v56 desenho frase'))){
  L.push({kind:'regra',text:'v56 desenho frase: Joao clarificou arte por codigo como stickman mas escrevendo o que a imagem quer (ex. quero um gato e um cao) e a ferramenta desenha com programacao; parser multi-sujeito/quantidade/cor/acao/fundo compoe SVG lado a lado, guardado rotulado desenho por codigo.'});
  save('sm_learnings',L.slice(-60));}}catch(e){}
})();
