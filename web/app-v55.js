/* v55: rotas grátis primeiro; arte por código além do stickman.
   Gerador procedural SVG a partir do prompt: paisagem/cidade/espaço/
   animal/personagem/objeto/padrão/poster. Camadas/cores/texto editáveis,
   export PNG/SVG, guardar na galeria. Honesto: arte por código, não foto IA. */
(()=>{'use strict';
window.__SM_VERSION='v55';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
/* cartão falhou: Meta desligado, grátis manda */
try{const b=load('sm_meta_budget',{});if(b.enabled){b.enabled=false;save('sm_meta_budget',b);}}catch(e){}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const PALETTES={
 esmeralda:['#07140d','#10b981','#38bdf8','#f59e0b','#f8fafc'],
 porSol:['#1b1035','#f97316','#ec4899','#facc15','#fff7ed'],
 oceano:['#041826','#0ea5e9','#22d3ee','#34d399','#ecfeff'],
 neon:['#090014','#a855f7','#ec4899','#22d3ee','#fef9c3'],
 pastel:['#1f2430','#f9a8d4','#93c5fd','#86efac','#fffbeb'],
 mono:['#0b0e14','#e2e8f0','#94a3b8','#38bdf8','#ffffff']};
function themeOf(p){p=p.toLowerCase();
 if(/cidade|lisboa|rua|prédio|predio|skyline|urbano/.test(p))return'cidade';
 if(/espaço|espaco|planeta|lua|estrela|galáxia|galaxia|astronauta|foguete/.test(p))return'espaco';
 if(/gato|cão|cao|pássaro|passaro|peixe|animal|raposa|urso|leão|leao|cavalo/.test(p))return'animal';
 if(/personagem|menina|menino|homem|mulher|robô|robo|herói|heroi|mascote/.test(p))return'personagem';
 if(/padrão|padrao|pattern|geométrico|geometrico|mandala|abstrato/.test(p))return'padrao';
 if(/poster|cartaz|capa|logo|título|titulo/.test(p))return'poster';
 if(/carro|bicicleta|barco|avião|aviao|objeto|relógio|relogio|câmara|camera/.test(p))return'objeto';
 return'paisagem';}
function animalKind(p){p=p.toLowerCase();if(/cão|cao/.test(p))return'cao';if(/pássaro|passaro/.test(p))return'passaro';
 if(/peixe/.test(p))return'peixe';if(/raposa/.test(p))return'raposa';return'gato';}
function buildSVG(o){
 const W=o.w,H=o.h,p=PALETTES[o.palette]||PALETTES.esmeralda,R=rng(o.seed);
 const [bg,c1,c2,c3,ink]=p;let L={fundo:'',meio:'',assunto:'',efeitos:'',texto:''};
 const night=/noite|lua|estrela/.test(o.prompt.toLowerCase())||o.theme==='espaco';
 L.fundo='<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+bg+'"/><stop offset="1" stop-color="'+c1+'" stop-opacity=".55"/></linearGradient></defs><rect width="'+W+'" height="'+H+'" fill="url(#g)"/>';
 if(night||o.theme==='cidade'){for(let i=0;i<90;i++)L.fundo+='<circle cx="'+(R()*W).toFixed(0)+'" cy="'+(R()*H*.65).toFixed(0)+'" r="'+(1+R()*2.4).toFixed(1)+'" fill="#fff" opacity="'+(.35+R()*.65).toFixed(2)+'"/>'}
 const sunX=W*(.18+R()*.64),sunY=H*(.16+R()*.18);
 L.meio+='<circle cx="'+sunX+'" cy="'+sunY+'" r="'+Math.min(W,H)*.09+'" fill="'+c3+'" opacity=".95"/><circle cx="'+sunX+'" cy="'+sunY+'" r="'+Math.min(W,H)*.14+'" fill="'+c3+'" opacity=".18"/>';
 if(o.theme==='paisagem'||o.theme==='animal'||o.theme==='personagem'){
  for(let k=0;k<3;k++){let d='M0 '+H;for(let x=0;x<=W;x+=W/8)d+=' L'+x+' '+(H*(.58+k*.11)+Math.sin(x/W*6+k+o.seed%5)*H*.035);d+=' L'+W+' '+H+' Z';
   L.meio+='<path d="'+d+'" fill="'+[c2,c1,bg][k]+'" opacity="'+(.45+k*.22)+'"/>'}
  for(let i=0;i<14;i++){const x=R()*W,y=H*(.72+R()*.2),s=14+R()*30;
   L.meio+='<path d="M'+x+' '+y+' l'+s*.45+' '+(-s)+' l'+s*.45+' '+s+' Z" fill="'+c1+'"/><rect x="'+(x+s*.36)+'" y="'+y+'" width="'+s*.18+'" height="'+s*.35+'" fill="#5b3a1e"/>'}
 }
 if(o.theme==='cidade'){let x=0;while(x<W){const bw=W*(.07+R()*.1),bh=H*(.28+R()*.45);
   L.meio+='<rect x="'+x+'" y="'+(H-bh)+'" width="'+bw+'" height="'+bh+'" fill="'+bg+'" stroke="'+c2+'" stroke-opacity=".35"/>';
   for(let wy=H-bh+18;wy<H-24;wy+=34)for(let wx=x+10;wx<x+bw-14;wx+=26)if(R()>.45)L.meio+='<rect x="'+wx+'" y="'+wy+'" width="12" height="16" fill="'+c3+'" opacity="'+(.5+R()*.5)+'"/>';
   x+=bw+6}L.meio+='<rect y="'+(H-26)+'" width="'+W+'" height="26" fill="#020617"/>'}
 if(o.theme==='espaco'){for(let i=0;i<5;i++){const x=W*(.12+R()*.76),y=H*(.15+R()*.55),r=Math.min(W,H)*(.045+R()*.09);
   L.meio+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+[c1,c2,c3][i%3]+'"/><ellipse cx="'+x+'" cy="'+y+'" rx="'+r*1.7+'" ry="'+r*.38+'" fill="none" stroke="'+ink+'" stroke-width="5" opacity=".7" transform="rotate(-18 '+x+' '+y+')"/>'}
  L.assunto='<g transform="translate('+(W*.5)+' '+(H*.58)+') rotate(18)"><path d="M0 -150 C55 -80 55 55 0 125 C-55 55 -55 -80 0 -150Z" fill="'+ink+'"/><circle cy="-45" r="30" fill="'+c2+'"/><path d="M-48 55 L-105 135 L-30 105Z M48 55 L105 135 L30 105Z" fill="'+c3+'"/><path d="M-24 125 Q0 205 24 125 Q0 150 -24 125Z" fill="#f97316"/></g>'}
 if(o.theme==='animal'){const k=animalKind(o.prompt),cx=W/2,cy=H*.58,s=Math.min(W,H)/520;
  if(k==='peixe')L.assunto='<g transform="translate('+cx+' '+cy+') scale('+s+')"><path d="M-190 0 Q-60 -130 130 -70 Q225 0 130 70 Q-60 130 -190 0Z" fill="'+c2+'"/><path d="M-175 0 L-285 -105 L-255 0 L-285 105Z" fill="'+c3+'"/><circle cx="105" cy="-28" r="17" fill="#020617"/><path d="M-30 -82 Q35 -150 95 -78" fill="'+c1+'"/></g>';
  else if(k==='passaro')L.assunto='<g transform="translate('+cx+' '+cy+') scale('+s+')"><ellipse rx="145" ry="105" fill="'+c2+'"/><circle cx="105" cy="-82" r="72" fill="'+c1+'"/><path d="M168 -82 L245 -58 L168 -32Z" fill="'+c3+'"/><circle cx="122" cy="-98" r="13" fill="#020617"/><path d="M-55 -25 Q45 -105 95 15 Q10 65 -55 -25Z" fill="'+c3+'" opacity=".9"/><path d="M-135 25 L-250 -45 L-215 70Z" fill="'+c1+'"/></g>';
  else L.assunto='<g transform="translate('+cx+' '+cy+') scale('+s+')"><path d="M-118 -95 L-88 -205 L-18 -132Z M118 -95 L88 -205 L18 -132Z" fill="'+c1+'"/><ellipse rx="155" ry="138" fill="'+c1+'"/><ellipse cy="52" rx="82" ry="58" fill="'+ink+'" opacity=".92"/><circle cx="-58" cy="-35" r="17" fill="#020617"/><circle cx="58" cy="-35" r="17" fill="#020617"/><path d="M-16 18 Q0 34 16 18 L0 48Z" fill="'+c3+'"/><path d="M-150 28 H-235 M-145 58 L-225 82 M150 28 H235 M145 58 L225 82" stroke="'+ink+'" stroke-width="7" stroke-linecap="round"/></g>'}
 if(o.theme==='personagem'){const cx=W/2,cy=H*.56,s=Math.min(W,H)/540;
  L.assunto='<g transform="translate('+cx+' '+cy+') scale('+s+')"><path d="M-95 245 Q-80 55 0 35 Q80 55 95 245Z" fill="'+c1+'"/><circle cy="-72" r="105" fill="#f2c9a4"/><path d="M-108 -82 Q-70 -205 25 -185 Q118 -165 102 -70 Q55 -132 -8 -118 Q-72 -105 -108 -82Z" fill="'+bg+'"/><circle cx="-38" cy="-72" r="12" fill="#111"/><circle cx="38" cy="-72" r="12" fill="#111"/><path d="M-34 -22 Q0 8 34 -22" fill="none" stroke="#111" stroke-width="9" stroke-linecap="round"/><circle cx="-68" cy="-35" r="17" fill="#f9a8d4" opacity=".75"/><circle cx="68" cy="-35" r="17" fill="#f9a8d4" opacity=".75"/><path d="M-88 92 Q-175 145 -145 225 M88 92 Q175 145 145 225" fill="none" stroke="'+c1+'" stroke-width="42" stroke-linecap="round"/></g>'}
 if(o.theme==='objeto'){const cx=W/2,cy=H*.6,s=Math.min(W,H)/620;
  L.assunto='<g transform="translate('+cx+' '+cy+') scale('+s+')"><path d="M-255 55 Q-220 -45 -95 -58 L-35 -132 Q95 -150 165 -58 Q260 -38 255 55Z" fill="'+c1+'"/><path d="M-72 -68 L-28 -118 Q72 -128 128 -68Z" fill="'+c2+'"/><circle cx="-145" cy="72" r="52" fill="#020617"/><circle cx="150" cy="72" r="52" fill="#020617"/><circle cx="-145" cy="72" r="22" fill="'+ink+'"/><circle cx="150" cy="72" r="22" fill="'+ink+'"/><rect x="-250" y="18" width="500" height="18" rx="9" fill="'+c3+'"/></g>'}
 if(o.theme==='padrao'){for(let y=0;y<8;y++)for(let x=0;x<8;x++){const cx=(x+.5)*W/8,cy=(y+.5)*H/8,r=Math.min(W,H)/15;
   L.assunto+='<g transform="translate('+cx+' '+cy+') rotate('+((x+y)*15+o.seed%30)+')"><circle r="'+r+'" fill="none" stroke="'+[c1,c2,c3][(x+y)%3]+'" stroke-width="7"/><path d="M0 '+(-r)+' L'+r*.8+' '+r*.65+' L'+(-r*.8)+' '+r*.65+'Z" fill="'+[c2,c3,c1][(x+y)%3]+'" opacity=".55"/></g>'}}
 if(o.theme==='poster'){L.meio+='<circle cx="'+W*.78+'" cy="'+H*.24+'" r="'+Math.min(W,H)*.24+'" fill="'+c2+'" opacity=".85"/><rect x="'+W*.08+'" y="'+H*.58+'" width="'+W*.55+'" height="14" fill="'+c3+'"/><rect x="'+W*.08+'" y="'+H*.63+'" width="'+W*.38+'" height="10" fill="'+ink+'" opacity=".8"/>'}
 for(let i=0;i<26;i++)L.efeitos+='<circle cx="'+(R()*W)+'" cy="'+(R()*H)+'" r="'+(2+R()*7)+'" fill="'+ink+'" opacity="'+(.12+R()*.35)+'"/>';
 const title=(o.text||'').trim();
 if(title)L.texto='<text x="'+(W/2)+'" y="'+(H*.9)+'" text-anchor="middle" font-family="system-ui,sans-serif" font-size="'+Math.round(Math.min(W,H)*.062)+'" font-weight="800" fill="'+ink+'" stroke="'+bg+'" stroke-width="6" paint-order="stroke">'+esc(title.slice(0,42))+'</text>';
 const order=['fundo','meio','assunto','efeitos','texto'];
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">'+
  order.filter(k=>o.layers[k]).map(k=>'<g id="camada-'+k+'">'+L[k]+'</g>').join('')+'</svg>';
}
function panel(){
 const d=document.createElement('section');d.id='v55code';d.className='card';
 d.innerHTML='<h3>🧩 Arte por código — além do stickman</h3>'+
 '<p class="small">Cria <b>paisagens, cidade, espaço, animais estilizados, personagens, objetos, padrões e posters</b> com SVG programado. '+
 'Grátis e ilimitado, editável por camadas/cores/texto. <b>Honesto: é arte por código, não foto IA.</b> '+
 'Para foto real, as rotas grátis OVH/Cloudflare Eco são as principais.</p>'+
 '<label style="display:block">Descreve a imagem<input id="v55prompt" placeholder="Ex.: gato laranja numa paisagem ao pôr do sol" style="width:100%;min-height:48px"></label>'+
 '<label style="display:block;margin-top:8px">Texto na imagem (opcional)<input id="v55text" placeholder="Ex.: Space Memory" style="width:100%;min-height:48px"></label>'+
 '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0">'+
 '<label>Tema<select id="v55theme" style="width:100%;min-height:48px"><option value="auto">Automático do pedido</option><option value="paisagem">Paisagem</option><option value="cidade">Cidade</option><option value="espaco">Espaço</option><option value="animal">Animal</option><option value="personagem">Personagem</option><option value="objeto">Objeto</option><option value="padrao">Padrão</option><option value="poster">Poster</option></select></label>'+
 '<label>Cores<select id="v55palette" style="width:100%;min-height:48px">'+Object.keys(PALETTES).map(k=>'<option>'+k+'</option>').join('')+'</select></label>'+
 '<label>Formato<select id="v55format" style="width:100%;min-height:48px"><option value="1024x1024">Quadrado</option><option value="900x1200">Retrato</option><option value="1280x720">Paisagem 16:9</option></select></label>'+
 '<label>Variação<input id="v55seed" type="number" value="1" min="1" style="width:100%;min-height:48px"></label></div>'+
 '<fieldset style="border:1px solid #334155;border-radius:12px"><legend>Camadas</legend>'+
 ['fundo','meio','assunto','efeitos','texto'].map(k=>'<label style="display:inline-flex;gap:6px;align-items:center;margin:6px;min-height:40px"><input type="checkbox" data-v55layer="'+k+'" checked style="width:22px;height:22px">'+k+'</label>').join('')+'</fieldset>'+
 '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0">'+
 '<button type="button" class="btn" id="v55make" style="min-height:48px">✨ Criar por código</button>'+
 '<button type="button" class="btn secondary" id="v55var" style="min-height:48px">🎲 Outra variação</button>'+
 '<button type="button" class="btn secondary" id="v55save" style="min-height:48px">💾 Guardar na galeria</button>'+
 '<button type="button" class="btn secondary" id="v55png" style="min-height:48px">⬇ PNG</button>'+
 '<button type="button" class="btn secondary" id="v55svg" style="min-height:48px">⬇ SVG</button></div>'+
 '<div id="v55preview" style="border-radius:16px;overflow:hidden;background:#020617"></div>'+
 '<p class="small" id="v55msg"></p>';
 let current='';
 function opts(){const [w,h]=$('v55format').value.split('x').map(Number);
  const prompt=$('v55prompt').value.trim()||'paisagem espacial';
  const layers={};d.querySelectorAll('[data-v55layer]').forEach(c=>layers[c.dataset.v55layer]=c.checked);
  return{w,h,prompt,text:$('v55text').value,palette:$('v55palette').value,
   theme:$('v55theme').value==='auto'?themeOf(prompt):$('v55theme').value,
   seed:hash(prompt+'|'+$('v55seed').value+'|'+$('v55palette').value),layers};}
 function render(){const o=opts();current=buildSVG(o);
  $('v55preview').innerHTML=current.replace('<svg ','<svg style="width:100%;height:auto;display:block" ');
  $('v55msg').textContent='✅ Arte por código pronta · tema '+o.theme+' · camadas editáveis no SVG.';
  return o;}
 function download(name,href){const a=document.createElement('a');a.download=name;a.href=href;a.click();}
 function pngURL(){return new Promise((res,rej)=>{const o=opts();const img=new Image();
  img.onload=()=>{const c=document.createElement('canvas');c.width=o.w;c.height=o.h;
   c.getContext('2d').drawImage(img,0,0,o.w,o.h);res(c.toDataURL('image/png'));};
  img.onerror=rej;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(current||buildSVG(o));});}
 d.querySelector('#v55make').onclick=render;
 d.querySelector('#v55var').onclick=()=>{$('v55seed').value=(+$('v55seed').value||1)+1;render();};
 d.querySelectorAll('select,input').forEach(el=>el.addEventListener('change',()=>{if(current)render();}));
 d.querySelector('#v55svg').onclick=()=>{render();download('space-memory-arte-codigo.svg',
  'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(current));};
 d.querySelector('#v55png').onclick=async()=>{render();download('space-memory-arte-codigo.png',await pngURL());};
 d.querySelector('#v55save').onclick=async()=>{const o=render();const url=await pngURL();
  const prompt='[arte por código] '+o.prompt;
  if(window.__smAddToLibrary)window.__smAddToLibrary(url,prompt,'arte por código 🧩');
  else{const items=load('sm_library',[]);items.unshift({id:Date.now()+'',url,prompt,date:new Date().toISOString(),source:'arte por código 🧩'});
   save('sm_library',items.slice(0,200));if(window.__smRenderLibrary)window.__smRenderLibrary();}
  $('v55msg').textContent='✅ Guardada na galeria como arte por código.';};
 return d;
}
function mount(){const images=$('images');
 if(images&&!images.querySelector('#v55code'))images.prepend(panel());
 document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v55')el.textContent='· v55';});
 const st=$('status');if(st&&/v\d+/.test(st.textContent))st.textContent=st.textContent.replace(/v\d+/g,'v55');}
mount();setInterval(mount,3000);
try{const L=load('sm_learnings',[]);
 if(!L.some(x=>(x.text||x).includes('v55 arte codigo'))){
  L.push({kind:'regra',text:'v55 arte codigo: cartao Meta falhou verificacao, Joao escolheu rotas gratis OVH/Cloudflare eco principais e Meta desligado; painel cria imagens por programacao alem do stickman (paisagem/cidade/espaco/animal/personagem/objeto/padrao/poster SVG procedural, camadas/cores/texto, PNG/SVG/galeria), sempre rotulado arte por codigo nao foto IA.'});
  save('sm_learnings',L.slice(-60));}}catch(e){}
})();
