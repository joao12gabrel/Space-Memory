/* v46: imagem real primeiro; sem chave, guia claro + desenho reconhecível/honesto. Uso pessoal. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const hasKeys=()=>{const c=load('sm_providers',{});return !!((c.cfAccount&&c.cfToken)||c.hfKey)};
function bg(x,p){const space=/espaço|espaco|lua|estrela|astronauta/.test(p);
 const g=x.createLinearGradient(0,0,0,900);
 if(space){g.addColorStop(0,'#020617');g.addColorStop(1,'#1e1b4b');}else{g.addColorStop(0,'#0f2a12');g.addColorStop(1,'#14532d');}
 x.fillStyle=g;x.fillRect(0,0,720,900);
 x.fillStyle='#fff';for(let i=0;i<120;i++){x.globalAlpha=.5+((i*37)%50)/100;x.beginPath();x.arc((i*83)%720,(i*137)%700,2,0,7);x.fill();}
 x.globalAlpha=1;
 if(space){x.fillStyle='#e5e7eb';x.beginPath();x.arc(600,130,55,0,7);x.fill();
  x.fillStyle='#38bdf8';x.beginPath();x.arc(110,760,85,0,7);x.fill();x.fillStyle='#22c55e';x.beginPath();x.arc(85,735,35,0,7);x.fill();}
 else{x.fillStyle='#166534';x.fillRect(0,740,720,160);}
}
function label(x,t){x.fillStyle='rgba(0,0,0,.72)';x.fillRect(0,820,720,80);
 x.fillStyle='#a6f750';x.font='bold 25px system-ui';x.textAlign='center';x.fillText(t,360,868);}
function mascot(prompt){const c=document.createElement('canvas');c.width=720;c.height=900;const x=c.getContext('2d');
 const p=String(prompt||'').toLowerCase();bg(x,p);
 /* corpo robô branco */
 x.fillStyle='#f8fafc';x.strokeStyle='#111827';x.lineWidth=8;
 x.beginPath();x.roundRect(245,430,230,250,55);x.fill();x.stroke();
 x.fillStyle='#a6f750';x.beginPath();x.roundRect(300,500,120,90,24);x.fill();x.stroke();
 x.fillStyle='#111827';x.beginPath();x.arc(360,545,24,0,7);x.fill();
 /* braços/pernas flutuar */
 x.strokeStyle='#f8fafc';x.lineWidth=42;x.lineCap='round';
 x.beginPath();x.moveTo(250,480);x.lineTo(145,390);x.moveTo(470,480);x.lineTo(580,375);x.stroke();
 x.beginPath();x.moveTo(305,675);x.lineTo(255,775);x.moveTo(415,675);x.lineTo(475,765);x.stroke();
 x.fillStyle='#f97316';x.beginPath();x.ellipse(245,790,48,20,-.4,0,7);x.ellipse(490,780,48,20,.4,0,7);x.fill();
 /* cabeça */
 x.fillStyle='#fff';x.strokeStyle='#111827';x.lineWidth=8;
 x.beginPath();x.roundRect(225,205,270,225,70);x.fill();x.stroke();
 x.fillStyle='#111827';x.beginPath();x.roundRect(255,265,210,105,45);x.fill();
 x.fillStyle='#a6f750';x.beginPath();x.arc(315,315,17,0,7);x.arc(405,315,17,0,7);x.fill();
 x.strokeStyle='#a6f750';x.lineWidth=8;x.beginPath();x.arc(360,335,38,.15*Math.PI,.85*Math.PI);x.stroke();
 /* boné verde */
 x.fillStyle='#22c55e';x.beginPath();x.arc(360,215,135,Math.PI,0);x.fill();
 x.fillRect(205,205,310,28);x.beginPath();x.ellipse(500,232,72,18,0,0,7);x.fill();
 x.fillStyle='#14532d';x.font='bold 30px system-ui';x.textAlign='center';x.fillText('SM',360,185);
 /* lenço laranja a dançar */
 x.fillStyle='#f97316';x.beginPath();x.moveTo(270,425);x.quadraticCurveTo(360,475,450,425);
 x.quadraticCurveTo(520,470,565,420);x.quadraticCurveTo(500,545,430,470);x.quadraticCurveTo(360,515,270,425);x.fill();
 x.beginPath();x.moveTo(430,460);x.quadraticCurveTo(540,520,600,455);x.quadraticCurveTo(545,585,455,505);x.fill();
 label(x,'Mascote desenhado por código · Space Memory');
 return c.toDataURL('image/jpeg',.92);}
function cat(prompt){const c=document.createElement('canvas');c.width=720;c.height=900;const x=c.getContext('2d');
 const p=String(prompt||'').toLowerCase();bg(x,p);
 x.fillStyle='#f59e0b';x.strokeStyle='#92400e';x.lineWidth=7;
 /* cauda */
 x.strokeStyle='#f59e0b';x.lineWidth=42;x.lineCap='round';
 x.beginPath();x.moveTo(500,690);x.quadraticCurveTo(640,650,610,500);x.stroke();
 x.strokeStyle='#92400e';x.lineWidth=10;x.beginPath();x.moveTo(585,545);x.lineTo(635,560);x.stroke();
 /* corpo */
 x.fillStyle='#fbbf24';x.strokeStyle='#92400e';x.lineWidth=7;
 x.beginPath();x.ellipse(360,650,175,150,0,0,7);x.fill();x.stroke();
 x.fillStyle='#fff7ed';x.beginPath();x.ellipse(360,680,95,105,0,0,7);x.fill();
 /* patas */
 x.fillStyle='#f59e0b';x.beginPath();x.ellipse(265,795,70,32,0,0,7);x.ellipse(455,795,70,32,0,0,7);x.fill();x.stroke();
 /* orelhas + cabeça */
 x.beginPath();x.moveTo(225,330);x.lineTo(255,190);x.lineTo(345,275);x.closePath();x.fill();x.stroke();
 x.beginPath();x.moveTo(495,330);x.lineTo(465,190);x.lineTo(375,275);x.closePath();x.fill();x.stroke();
 x.fillStyle='#fda4af';x.beginPath();x.moveTo(250,300);x.lineTo(265,225);x.lineTo(315,275);x.closePath();x.fill();
 x.beginPath();x.moveTo(470,300);x.lineTo(455,225);x.lineTo(405,275);x.closePath();x.fill();
 x.fillStyle='#fbbf24';x.strokeStyle='#92400e';x.beginPath();x.arc(360,410,165,0,7);x.fill();x.stroke();
 /* riscas */
 x.strokeStyle='#d97706';x.lineWidth=12;x.lineCap='round';
 [300,360,420].forEach(px=>{x.beginPath();x.moveTo(px,265);x.lineTo(px,315);x.stroke();});
 /* olhos, nariz, boca, bigodes */
 x.fillStyle='#14532d';x.beginPath();x.ellipse(300,405,24,34,0,0,7);x.ellipse(420,405,24,34,0,0,7);x.fill();
 x.fillStyle='#fff';x.beginPath();x.arc(308,392,8,0,7);x.arc(428,392,8,0,7);x.fill();
 x.fillStyle='#ec4899';x.beginPath();x.moveTo(338,465);x.lineTo(382,465);x.lineTo(360,490);x.closePath();x.fill();
 x.strokeStyle='#92400e';x.lineWidth=7;x.beginPath();x.arc(335,490,28,.1*Math.PI,.9*Math.PI);x.stroke();
 x.beginPath();x.arc(385,490,28,.1*Math.PI,.9*Math.PI);x.stroke();
 x.strokeStyle='#fff';x.lineWidth=5;
 [[200,455,120,435],[205,485,125,490],[520,455,600,435],[515,485,595,490]].forEach(([a,b,cc,d])=>{x.beginPath();x.moveTo(a,b);x.lineTo(cc,d);x.stroke();});
 label(x,'Gato desenhado por código · Space Memory');
 return c.toDataURL('image/jpeg',.92);}
function honestAbstract(prompt){const c=document.createElement('canvas');c.width=720;c.height=900;const x=c.getContext('2d');
 bg(x,String(prompt||'').toLowerCase());
 x.fillStyle='#fff';x.font='bold 42px system-ui';x.textAlign='center';
 x.fillText('Arte abstrata',360,360);x.font='28px system-ui';
 x.fillText('programada por código',360,410);
 x.font='24px system-ui';x.fillStyle='#fde68a';
 x.fillText('Não é uma imagem real do pedido.',360,480);
 x.fillText('Liga Cloudflare ou Hugging Face',360,525);
 x.fillText('grátis em Imagens para gerar a sério.',360,565);
 label(x,'Arte abstrata honesta · Space Memory');
 return c.toDataURL('image/jpeg',.92);}
window.__smMascotData=mascot;window.__smCatData=cat;
function toast(msg){let t=$('smToast46');if(!t){t=document.createElement('div');t.id='smToast46';
 t.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(170px + env(safe-area-inset-bottom));z-index:98;background:#101a05;border:1px solid #a6f750;color:#fff;border-radius:16px;padding:12px 14px;font-size:14px;line-height:1.45';
 document.body.appendChild(t);}t.innerHTML=msg;t.style.display='block';
 clearTimeout(t._h);t._h=setTimeout(()=>t.style.display='none',9000);}
/* geração: APIs reais primeiro; sem chave nunca fingir */
if(window.__smGenerateImage&&!window.__smGenerateImage.__v46){
 const prev=window.__smGenerateImage;
 const wrapped=async(prompt,seed)=>{
  const p=String(prompt||'').toLowerCase();
  if(/stickman|boneco de pau|boneco palito/.test(p)&&window.__smStickmanData)return window.__smStickmanData(prompt);
  if(hasKeys())return prev(prompt,seed); /* Cloudflare/HF reais */
  ensureGuide(true);
  if(/mascote|robô|robo|robot/.test(p)){toast('🎨 Sem chave de imagem ainda: desenhei a <b>mascote por código</b>. Para imagem IA real, cola a chave grátis no cartão em <b>Imagens</b>.');return mascot(prompt);}
  if(/gato|gata|cat|felino/.test(p)){toast('🎨 Sem chave de imagem ainda: desenhei um <b>gato por código</b>. Para imagem IA real, cola a chave grátis no cartão em <b>Imagens</b>.');return cat(prompt);}
  toast('🎨 Ainda sem chave de imagem: isto é <b>arte abstrata honesta</b>, não o pedido. Cola Cloudflare/HF grátis em <b>Imagens</b> para gerar a sério.');
  return honestAbstract(prompt);
 };
 wrapped.__v46=true;window.__smGenerateImage=wrapped;
}
/* cartão-guia em Imagens, um toque */
function ensureGuide(flash){
 const sec=$('images');if(!sec)return;
 let card=$('v46imgGuide');
 const cfg=load('sm_providers',{});
 const ready=hasKeys();
 if(!card){card=document.createElement('div');card.id='v46imgGuide';card.className='card';
  const bar=sec.querySelector('.createBar');
  if(bar)bar.after(card);else sec.prepend(card);}
 if(card.dataset.ready===String(ready)&&!flash)return;
 card.dataset.ready=String(ready);
 card.style.cssText='border:2px solid var(--lime,#a6f750);margin:10px 0;padding:14px;border-radius:18px';
 if(ready){card.innerHTML='<h3>✅ Imagem IA ligada</h3><p class="small">Cloudflare/Hugging Face grátis ativo neste aparelho. O gerador tenta a API real primeiro.</p>';
  return;}
 card.innerHTML='<h3>🎨 Ligar imagem IA real — grátis, 1 minuto</h3>'+
 '<p class="small">Ainda não há chave de imagem neste aparelho, por isso os pedidos viram desenho por código. Cola <b>uma</b> destas chaves grátis (uso pessoal, fica só no teu telemóvel):</p>'+
 '<p class="small"><b>1) Cloudflare Leonardo</b> — <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener">dash.cloudflare.com</a> → Workers AI → Use REST API (Account ID + Token).</p>'+
 '<label>Cloudflare Account ID<input id="v46cfAccount" placeholder="account id" value="'+(cfg.cfAccount||'')+'"></label>'+
 '<label>Cloudflare Token<input id="v46cfToken" type="password" placeholder="token…" value="'+(cfg.cfToken||'')+'"></label>'+
 '<p class="small"><b>ou 2) Hugging Face</b> — <a href="https://huggingface.co/settings/tokens" target="_blank" rel="noopener">huggingface.co/settings/tokens</a> → New token (Read).</p>'+
 '<label>Hugging Face Token<input id="v46hf" type="password" placeholder="hf_…" value="'+(cfg.hfKey||'')+'"></label>'+
 '<button class="btn" id="v46save" style="width:100%;min-height:52px">Guardar e ligar imagem real</button>'+
 '<p class="small">Nunca envies chaves no chat. Sem chave: mascote, gato e stickman desenhados por código, sempre identificados.</p>';
 const btn=$('v46save');
 if(btn)btn.onclick=()=>{const c=load('sm_providers',{});
  c.cfAccount=$('v46cfAccount').value.trim();c.cfToken=$('v46cfToken').value.trim();
  c.hfKey=$('v46hf').value.trim();save('sm_providers',c);
  card.dataset.ready='';ensureGuide(true);
  toast(hasKeys()?'✅ Imagem IA real ligada. Cria outra vez o pedido.':'⚪ Cola pelo menos uma chave completa.');};
 if(flash)card.scrollIntoView({behavior:'smooth',block:'center'});
}
/* nota uso pessoal nas Definições */
function personalNote(){
 const guide=$('v37guide');
 if(guide&&!$('v46personal')){
  const p=document.createElement('p');p.id='v46personal';p.className='small';
  p.innerHTML='<b>Uso pessoal:</b> esta ferramenta é só para ti, não é pública. As APIs correm diretamente no teu browser e as chaves ficam neste aparelho — não são divulgadas nem partilhadas.';
  guide.appendChild(p);
 }
 document.querySelectorAll('#statusBtn .small').forEach(el=>el.textContent!== '· v51' && (el.textContent='· v51'));
}
ensureGuide(false);personalNote();
let q=false;new MutationObserver(()=>{if(q)return;q=true;requestAnimationFrame(()=>{q=false;ensureGuide(false);personalNote();});})
 .observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',()=>setTimeout(()=>{ensureGuide(false);personalNote();},80),true);
try{const L=load('sm_learnings',[]);
 if(!L.some(x=>(x.text||x).includes('v46 imagem honesta'))){
  L.push({kind:'direcao',text:'v46 imagem honesta: API real Cloudflare/HF primeiro; sem chave guia em Imagens e desenho por codigo reconhecivel (mascote/gato/stickman) identificado, nunca arte abstrata como se fosse o pedido; ferramenta uso pessoal, chaves so no aparelho.'});
  save('sm_learnings',L.slice(-60));}}catch(e){}
window.__smImgGuideV46=ensureGuide;
})();
