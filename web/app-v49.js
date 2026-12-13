/* v49: estúdio profissional, geração blur progressiva, editor Photoshop-like, sem prompt instalar. */
(()=>{'use strict';const $=id=>document.getElementById(id);
const css=document.createElement('style');css.textContent=`
#smInstallCard{display:none!important}
#images{background:radial-gradient(600px 300px at 20% 0,rgba(166,247,80,.14),transparent),linear-gradient(#0b0f08,#050505);border:1px solid #26351a;border-radius:28px;padding:16px}
#images .libGrid,#libGrid{gap:12px}.libCard{border-radius:20px;overflow:hidden;box-shadow:0 12px 30px rgba(0,0,0,.45)}
#libPrompt{border-radius:999px!important;padding:16px 18px!important;background:#171717!important}
#libCreate{border-radius:999px!important;min-height:54px}
#v49gen{position:relative;aspect-ratio:1;border-radius:24px;overflow:hidden;margin:14px 0;background:linear-gradient(135deg,#26351a,#111 45%,#3a2a12);display:none}
#v49gen.on{display:block}
#v49gen:before{content:"";position:absolute;inset:-40%;background:radial-gradient(circle at 30% 30%,rgba(166,247,80,.75),transparent 35%),radial-gradient(circle at 70% 65%,rgba(255,165,0,.55),transparent 38%);filter:blur(38px);animation:v49pulse 1.6s ease-in-out infinite alternate}
#v49gen:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.22) 50%,transparent 70%);transform:translateX(-100%);animation:v49shine 1.4s infinite}
@keyframes v49pulse{to{transform:scale(1.18) rotate(8deg);opacity:.65}}
@keyframes v49shine{to{transform:translateX(100%)}}
#v49gen span{position:absolute;left:16px;bottom:14px;z-index:2;background:rgba(0,0,0,.55);padding:7px 11px;border-radius:999px;font-size:13px}
#v49pro{margin-top:14px;background:#101010;border:1px solid #2d3d1e;border-radius:22px;padding:14px}
#v49pro canvas{width:100%;aspect-ratio:1;border-radius:18px;background:#000;touch-action:none}
.v49grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.v49grid label{font-size:12px;color:#ddd}
.v49grid input,.v49grid select{width:100%;min-height:42px}
.v49row{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.v49row button{flex:1;min-height:46px}
.v49layer{display:flex;justify-content:space-between;align-items:center;background:#1b1b1b;border-radius:14px;padding:10px;margin:6px 0}
@media(max-width:520px){#images{padding:12px;border-radius:22px}.v49grid{grid-template-columns:1fr 1fr}}`;
document.head.appendChild(css);
/* sem instalar */
const killInstall=()=>{document.querySelectorAll('#smInstallCard').forEach(e=>e.remove());
 document.querySelectorAll('body *').forEach(e=>{if(e.children.length===0&&/instalar o Space Memory|instalar.*app|APK/i.test(e.textContent||'')){const t=e.closest('.toast,#toast,[role=status]');if(t)t.remove();}});};
killInstall();let _kiQ=false;new MutationObserver(()=>{if(_kiQ||!document.querySelector('#smInstallCard'))return;_kiQ=true;setTimeout(()=>{_kiQ=false;killInstall();},400);}).observe(document.body,{childList:true,subtree:true});
/* geração blur */
let gen=$('v49gen');if(!gen){gen=document.createElement('div');gen.id='v49gen';gen.innerHTML='<span>✨ A criar imagem…</span>';
 const grid=$('libGrid');if(grid)grid.before(gen);else $('images')?.appendChild(gen);}
let genTimer;
function genOn(){gen.classList.add('on');gen.scrollIntoView({behavior:'smooth',block:'center'});
 clearTimeout(genTimer);genTimer=setTimeout(()=>gen.classList.remove('on'),90000);}
function genOff(){gen.classList.remove('on');clearTimeout(genTimer);}
document.addEventListener('click',e=>{if(e.target.closest('#libCreate,#galGen'))genOn();},true);
new MutationObserver(()=>{const t=document.body.innerText;
 if(/Imagem real criada|Imagem criada e guardada|erro|falhou|crédito|Tentar outra vez/i.test(t)&&gen.classList.contains('on')){
  /* só fecha quando surgir imagem nova ou erro visível recente */
  if(document.querySelector('.v48new,#libGrid img'))setTimeout(genOff,700);}}).observe(document.body,{childList:true,subtree:true,characterData:true});
/* editor pro */
function buildPro(){const ed=$('v14editor');if(!ed||$('v49pro'))return;
 const box=document.createElement('section');box.id='v49pro';
 box.innerHTML=`<h3>🎛️ Editor Pro</h3><canvas id="v49cv" width="900" height="900"></canvas>
 <div class="v49grid">
 ${[['bri','Luz',40,180,100],['con','Contraste',40,200,100],['sat','Saturação',0,220,100],['hue','Matiz',-180,180,0],['blur','Desfoque',0,12,0],['sep','Sépia',0,100,0],['op','Opacidade camada',0,100,100],['scale','Tamanho camada',20,220,100],['x','Mover ↔',-450,450,0],['y','Mover ↕',-450,450,0]].map(a=>`<label>${a[1]}<input type="range" id="v49_${a[0]}" min="${a[2]}" max="${a[3]}" value="${a[4]}"></label>`).join('')}
 <label>Mesclagem<select id="v49blend"><option value="source-over">Normal</option><option value="multiply">Multiplicar</option><option value="overlay">Sobrepor</option><option value="screen">Ecrã</option><option value="soft-light">Luz suave</option><option value="darken">Escurecer</option><option value="lighten">Clarear</option></select></label>
 <label>Filtro<select id="v49filter"><option value="">Nenhum</option><option value="vivo">Vivo</option><option value="pb">Preto e branco</option><option value="quente">Quente</option><option value="frio">Frio</option><option value="vintage">Vintage</option></select></label></div>
 <div class="v49row"><label class="btn secondary" style="flex:1;text-align:center;padding:13px;border-radius:999px">➕ Adicionar imagem<input id="v49file" type="file" accept="image/*" hidden></label>
 <button class="btn secondary" id="v49sepBtn">✂️ Separar assunto</button></div>
 <div id="v49layers"></div>
 <div class="v49row"><button class="btn" id="v49save">💾 Guardar na galeria</button><button class="btn secondary" id="v49reset">↩️ Repor</button></div>
 <p class="small" id="v49msg">Arrasta a camada no canvas. Separar assunto cria camada central aproximada no aparelho.</p>`;
 ed.appendChild(box);
 let base=null,over=null,subject=null,show={base:true,over:true,subject:true};
 const cv=$('v49cv'),x=cv.getContext('2d');
 const val=id=>+$('v49_'+id).value;
 function layers(){ $('v49layers').innerHTML=[['base','🖼️ Fundo / imagem'],['over','🧩 Imagem adicionada'],['subject','✂️ Assunto separado']].map(([k,n])=>`<div class="v49layer"><span>${n}</span><button class="chip" data-layer="${k}">${show[k]?'👁️':'🙈'}</button></div>`).join('');
  box.querySelectorAll('[data-layer]').forEach(b=>b.onclick=()=>{show[b.dataset.layer]=!show[b.dataset.layer];layers();draw();});}
 function cover(img,op=1,blend='source-over',dx=0,dy=0,sc=1){const s=Math.max(900/img.width,900/img.height)*sc;x.save();x.globalAlpha=op;x.globalCompositeOperation=blend;
  x.drawImage(img,450-img.width*s/2+dx,450-img.height*s/2+dy,img.width*s,img.height*s);x.restore();}
 function draw(){x.clearRect(0,0,900,900);x.fillStyle='#111';x.fillRect(0,0,900,900);
  const f=$('v49filter').value;let extra=f==='pb'?' grayscale(100%)':f==='vivo'?' saturate(160%) contrast(115%)':f==='quente'?' sepia(35%) saturate(130%)':f==='frio'?' hue-rotate(18deg) saturate(115%)':f==='vintage'?' sepia(55%) contrast(90%)':'';
  x.filter=`brightness(${val('bri')}%) contrast(${val('con')}%) saturate(${val('sat')}%) hue-rotate(${val('hue')}deg) blur(${val('blur')}px) sepia(${val('sep')}%)`+extra;
  if(base&&show.base)cover(base);x.filter='none';
  if(over&&show.over)cover(over,val('op')/100,$('v49blend').value,val('x'),val('y'),val('scale')/100);
  if(subject&&show.subject)cover(subject,val('op')/100,$('v49blend').value,val('x'),val('y'),val('scale')/100);}
 function loadBase(){const src=$('modalImg')?.src||document.querySelector('#libGrid img')?.src;if(!src)return;
  const img=new Image();img.crossOrigin='anonymous';img.onload=()=>{base=img;draw();};img.onerror=()=>{const i=new Image();i.onload=()=>{base=i;draw();};i.src=src;};img.src=src;}
 box.querySelectorAll('input,select').forEach(el=>el.addEventListener('input',draw));
 $('v49file').onchange=e=>{const f=e.target.files[0];if(!f)return;const img=new Image();img.onload=()=>{over=img;show.over=true;layers();draw();$('v49msg').textContent='Camada adicionada: mexe em mesclagem, opacidade, tamanho e posição.';};img.src=URL.createObjectURL(f);};
 $('v49sepBtn').onclick=()=>{if(!base){loadBase();return;}const c=document.createElement('canvas');c.width=c.height=900;const g=c.getContext('2d');
  const s=Math.max(900/base.width,900/base.height);g.drawImage(base,450-base.width*s/2,450-base.height*s/2,base.width*s,base.height*s);
  g.globalCompositeOperation='destination-in';const rg=g.createRadialGradient(450,450,120,450,450,430);rg.addColorStop(0,'#000');rg.addColorStop(.75,'#000');rg.addColorStop(1,'transparent');g.fillStyle=rg;g.fillRect(0,0,900,900);
  const img=new Image();img.onload=()=>{subject=img;show.subject=true;layers();draw();$('v49msg').textContent='Assunto separado em camada (aproximação no aparelho).';};img.src=c.toDataURL('image/png');};
 $('v49reset').onclick=()=>{box.querySelectorAll('input[type=range]').forEach(i=>i.value=i.defaultValue);over=subject=null;layers();draw();};
 $('v49save').onclick=()=>{try{const url=cv.toDataURL('image/jpeg',.9);
   if(window.__smAddToLibrary)window.__smAddToLibrary(url,'imagem editada Pro','editor');
   $('v49msg').textContent='✅ Guardada na galeria.';}catch(e){$('v49msg').textContent='Guardar protegido pelo serviço da imagem original.';}};
 let drag=null;cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,ox:val('x'),oy:val('y')};cv.setPointerCapture(e.pointerId);});
 cv.addEventListener('pointermove',e=>{if(!drag)return;const r=cv.getBoundingClientRect();$('v49_x').value=drag.ox+(e.clientX-drag.x)*900/r.width;$('v49_y').value=drag.oy+(e.clientY-drag.y)*900/r.height;draw();});
 cv.addEventListener('pointerup',()=>drag=null);
 layers();loadBase();
 new MutationObserver(loadBase).observe($('libGrid')||document.body,{childList:true,subtree:true});
}
const iv=setInterval(()=>{buildPro();if($('v49pro'))clearInterval(iv);},600);setTimeout(()=>clearInterval(iv),20000);
document.addEventListener('click',e=>{if(e.target.closest('#galEdit,#mLayers'))setTimeout(buildPro,300);});
document.querySelectorAll('#statusBtn .small').forEach(el=>el.textContent!== '· v51' && (el.textContent='· v51'));
try{const L=JSON.parse(localStorage.getItem('sm_lessons')||'[]');
 if(!L.some(x=>(x.text||x).includes('v49 estudio')))L.push({kind:'correcao',text:'v49 estudio: sem prompt instalar; geracao blur shimmer progressiva sem overlay longo; editor pro contraste/luz/efeitos/camada imagem/blend multiply overlay screen soft-light/opacidade/mover redimensionar/camadas/assunto; galeria studio profissional mobile.'});
 localStorage.setItem('sm_lessons',JSON.stringify(L.slice(-80)));}catch(e){}
})();
