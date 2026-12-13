/* Space Memory v40: limpeza final + correções da inspeção ao vivo.
   Texto: Groq + OpenRouter Nemotron. Imagem: Cloudflare/HF grátis,
   stickman/arte programada/SVG sem chave. Ollama opcional PC. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
/* migração: apaga chave antiga removida, mantém Groq/OpenRouter */
try{const c=load('sm_providers',{});let changed=false;
  if('nvidiaKey' in c){delete c.nvidiaKey;changed=true;}
  if(c.provider==='nvidia'||(c.provider==='ollama'&&localStorage.getItem('sm_ollama_detected')!=='1')){c.provider='';changed=true;}
  if(changed)save('sm_providers',c);
}catch(e){}
const css=document.createElement('style');
css.textContent=[
 '#smMenuBtn,#gearBtn{z-index:55!important}',
 'body.sm-overlay-open #smMenuBtn,body.sm-overlay-open #gearBtn{display:none!important}',
 '#settingsSheet,#imgModal,#smDrawer{z-index:120!important}',
 '#smMenuOverlay{z-index:119!important}',
 '#settingsSheet .sheet{margin-top:calc(18px + env(safe-area-inset-top))!important}',
 '#imgModal{padding-top:calc(18px + env(safe-area-inset-top))!important;box-sizing:border-box}',
 '#smDrawer{box-sizing:border-box;width:min(88vw,340px)!important}',
 '#smDrawer h2,#smDrawer .smDrawerSub{padding-right:58px;overflow-wrap:anywhere}',
 'main{padding-bottom:calc(280px + env(safe-area-inset-bottom))!important}',
 '#libGrid,#images{margin-bottom:24px}',
 'nav{z-index:70!important}',
 '#v40stickBtn{min-height:48px;border-radius:999px;margin:8px 0}',
 '#v34stick{scroll-margin-top:84px}'
].join('\n');
document.head.appendChild(css);
function visible(el){
  if(!el) return false;
  const st=getComputedStyle(el);
  return st.display!=='none'&&st.visibility!=='hidden'&&el.getClientRects().length>0;
}
function overlayState(){
  const open=visible($('settingsSheet'))&&$('settingsSheet').classList.contains('open')||
    visible($('imgModal'))&&($('imgModal').classList.contains('open')||$('imgModal').style.display==='block')||
    ($('smDrawer')&&$('smDrawer').classList.contains('open'))||
    [...document.querySelectorAll('.v14editor,#v14editor,[role="dialog"]')].some(el=>visible(el)&&el.id!=='settingsSheet'&&el.id!=='imgModal'&&el.closest('#images')===null);
  document.body.classList.toggle('sm-overlay-open',!!open);
}
/* stickman desenhado por código para prompts */
function stickmanData(prompt){
  const c=document.createElement('canvas');c.width=720;c.height=900;
  const x=c.getContext('2d');
  const p=String(prompt||'').toLowerCase();
  const beach=/praia|mar|areia/.test(p),space=/espaço|espaco|lua|estrela/.test(p),lisbon=/lisboa|tram|elétrico|eletrico/.test(p);
  const g=x.createLinearGradient(0,0,0,900);
  if(beach){g.addColorStop(0,'#7dd3fc');g.addColorStop(.62,'#fef3c7');g.addColorStop(1,'#fde68a');}
  else if(space){g.addColorStop(0,'#020617');g.addColorStop(1,'#172554');}
  else{g.addColorStop(0,'#0f172a');g.addColorStop(1,'#1e293b');}
  x.fillStyle=g;x.fillRect(0,0,720,900);
  if(space){x.fillStyle='#fff';for(let i=0;i<130;i++){x.beginPath();x.arc((i*83)%720,(i*137)%620,2,0,7);x.fill();}
    x.fillStyle='#e5e7eb';x.beginPath();x.arc(590,130,58,0,7);x.fill();}
  if(beach){x.fillStyle='#38bdf8';x.fillRect(0,470,720,170);x.fillStyle='#facc15';x.beginPath();x.arc(610,120,55,0,7);x.fill();}
  if(lisbon){x.fillStyle='#334155';[40,150,520,620].forEach((bx,i)=>x.fillRect(bx,430-(i%2)*70,90,300));
    x.fillStyle='#facc15';x.fillRect(470,600,190,90);x.fillStyle='#111';x.fillRect(490,620,42,42);x.fillRect(550,620,42,42);}
  x.fillStyle=beach?'#fde68a':space?'#334155':'#14532d';x.fillRect(0,730,720,170);
  const cx=330,cy=430;
  x.strokeStyle='#111';x.lineWidth=18;x.lineCap='round';x.lineJoin='round';
  x.beginPath();x.moveTo(cx,cy+55);x.lineTo(cx,cy+190);x.stroke(); /* tronco */
  x.beginPath();x.moveTo(cx,cy+190);x.lineTo(cx-85,cy+320);x.moveTo(cx,cy+190);x.lineTo(cx+95,cy+320);x.stroke(); /* pernas */
  x.beginPath();x.moveTo(cx,cy+90);x.lineTo(cx-105,cy+35);x.moveTo(cx,cy+90);x.lineTo(cx+115,cy-55);x.stroke(); /* braços a acenar */
  x.fillStyle='#fff';x.beginPath();x.arc(cx,cy,62,0,7);x.fill();x.lineWidth=10;x.stroke();
  x.fillStyle='#dc2626';x.beginPath();x.arc(cx,cy-48,58,Math.PI,0);x.fill();x.fillRect(cx-72,cy-55,144,16);
  x.beginPath();x.arc(cx,cy-112,17,0,7);x.fill();
  x.fillStyle='#111';x.beginPath();x.arc(cx-22,cy-5,7,0,7);x.arc(cx+22,cy-5,7,0,7);x.fill();
  x.lineWidth=7;x.beginPath();x.arc(cx,cy+18,28,.15*Math.PI,.85*Math.PI);x.stroke();
  x.strokeStyle='#0f766e';x.lineWidth=34;x.beginPath();x.moveTo(cx,cy+70);x.lineTo(cx,cy+180);x.stroke();
  x.fillStyle='#dc2626';x.beginPath();x.ellipse(cx-92,cy+330,42,16,0,0,7);x.ellipse(cx+102,cy+330,42,16,0,0,7);x.fill();
  return c.toDataURL('image/jpeg',.92);
}
window.__smStickmanData=stickmanData;
/* prompt stickman nunca vira arte abstrata */
if(window.__smGenerateImage&&!window.__smGenerateImage.__v40){
  const prev=window.__smGenerateImage;
  const wrapped=async(prompt,seed)=>{
    if(/stickman|boneco de pau|boneco palito/i.test(String(prompt||''))) return stickmanData(prompt);
    return prev(prompt,seed);
  };
  wrapped.__v40=true;window.__smGenerateImage=wrapped;
}
function ensureStickman(){
  const bar=document.querySelector('#images .createBar');
  if(bar&&!$('v40stickBtn')){
    const b=document.createElement('button');b.id='v40stickBtn';b.type='button';b.className='chip';
    b.textContent='🧍 Stickman por código';
    b.onclick=()=>{
      const panel=$('v34stick');
      if(panel){panel.scrollIntoView({behavior:'smooth',block:'start'});return;}
      const prompt=($('libPrompt')&&$('libPrompt').value.trim())||'stickman em Lisboa';
      const url=stickmanData(prompt);
      if(window.__smAddToLibrary)window.__smAddToLibrary(url,'Stickman: '+prompt,'stickman código');
    };
    bar.after(b);
  }
}
function clean(){
  ensureStickman();overlayState();
  /* versão uma só vez */
  const st=$('status');
  if(st){const nv=st.textContent.replace(/\s*·\s*v\d+\s*$/,'').replace(/\s+v\d+\s*$/,'');if(nv!==st.textContent)st.textContent=nv;}
  document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v51')el.textContent!== '· v51' && (el.textContent='· v51');});
  /* etiquetas de gerador limpas */
  const gen=$('genProvider');
  if(gen&&![...gen.options].some(o=>o.value==='auto')){
    gen.innerHTML='<option value="auto">🎨 Gerador: Automático grátis (Cloudflare/HF)</option><option value="stickman">🧍 Gerador: Stickman por código</option><option value="programmed">🎨 Gerador: Arte programada</option>';
    gen.value='auto';localStorage.setItem('sm_gen_provider','auto');
  }
  const model=$('v28model');
  if(model&&![...model.options].some(o=>o.value==='auto')){
    model.innerHTML='<option value="auto">Automático grátis (Cloudflare/HF)</option><option value="stickman">Stickman por código</option><option value="programmed">Arte programada</option>';
    model.value='auto';
  }
  /* Definições coerentes */
  document.querySelectorAll('#settingsSheet .keyRow').forEach(row=>{
    if(/Nossa API/.test(row.textContent)){
      const small=row.querySelector('.small');
      if(small&&small.textContent!=='URL guardado') small.textContent='URL guardado';
    }
  });
  const guide=$('v37guide');
  if(guide&&guide.dataset.v40!=='1'){
    guide.dataset.v40='1';
    guide.innerHTML='<h3>🔑 APIs — o essencial</h3>'+
    '<p class="small"><b>Texto:</b> Automático = <b>Groq Llama</b> primeiro, <b>OpenRouter Nemotron</b> de reserva.</p>'+
    '<p class="small"><b>Imagem:</b> <b>Cloudflare</b> e <b>Hugging Face</b> com chave grátis; sem chave, stickman, arte programada e SVG. Gemini fica como texto de reserva — a imagem Gemini na API não tem free tier, por isso não está ligada.</p>'+
    '<p class="small"><b>Ollama:</b> opcional, só num PC. Chaves ficam neste aparelho; nunca as envies no chat.</p>'+
    '<p class="small"><b>Render:</b> space-memory-api → Environment: <code>GROQ_API_KEY</code>, <code>OPENROUTER_API_KEY</code>, <code>GEMINI_API_KEY</code>.</p>';
  }
  const img=$('v36imgKeys');
  if(img&&img.dataset.v40!=='1'){
    img.dataset.v40='1';
    const cfg=load('sm_providers',{});const st2=ok=>ok?'✅ chave guardada':'⚪ sem chave';
    img.innerHTML='<h3>🎨 Imagem — chaves grátis</h3><p class="small">Cloudflare Leonardo '+st2(!!(cfg.cfAccount&&cfg.cfToken))+' · Hugging Face SDXL '+st2(!!cfg.hfKey)+'.</p><p class="small">Sem chave: stickman, arte programada e SVG sempre funcionam.</p>';
  }
}
clean();
let queued=false;
new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;clean();});})
 .observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style']});
document.addEventListener('click',()=>setTimeout(clean,80),true);
try{const L=load('sm_learnings',[]);
 if(!L.some(x=>(x.text||x).includes('v40 limpeza'))){
  L.push({kind:'direcao',text:'v40 limpeza: texto Groq+OpenRouter Nemotron; imagem Cloudflare/HF gratis + stickman/programada/SVG; Gemini imagem API sem free tier nao ligar; Ollama opcional PC; stickman sempre visivel e prompt stickman desenha stickman.'});
  save('sm_learnings',L.slice(-60));}
}catch(e){}
window.__smCleanV40=clean;
})();
