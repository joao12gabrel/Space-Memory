/* v68: fluxo de imagem direto, sem rotas antigas.
   Causas v67: desenho renderizava no painel escondido e nao guardava;
   alerta antigo v14; imagem real caia para Cloudflare/HF (quota/402).
   Agora: codigo local desenha+guarda+mostra; real = OVH/Kavel gratis
   primeiro e so essas (freeOnly), erro exato, guarda+mostra. */
(()=>{'use strict';window.__SM_VERSION='v68';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
/* neutraliza o interceptor antigo v14 (alerta "Nao consegui desenhar") */
try{localStorage.setItem('sm_gen_provider','auto');}catch(e){}
let mode='real',busy=false;
function inferMode(){
 const on=document.querySelector('#v64mode button.on');
 if(on)mode=on.dataset.mode==='codigo'?'codigo':'real';
 return mode;
}
function toast(html,sticky){
 let t=$('smToast68');
 if(!t){t=document.createElement('div');t.id='smToast68';
  t.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(190px + env(safe-area-inset-bottom));z-index:300;background:#101a14;border:1px solid #10B981;color:#fff;border-radius:16px;padding:12px 14px;font-size:14px;line-height:1.45;max-height:42vh;overflow:auto;box-shadow:0 18px 42px rgba(0,0,0,.6)';
  document.body.appendChild(t);}
 t.innerHTML=html+' <button type="button" id="smToast68x" style="float:right;border:0;background:transparent;color:#fff;font-size:17px;cursor:pointer" aria-label="Fechar">✕</button>';
 t.style.display='block';
 const x=$('smToast68x');if(x)x.onclick=()=>t.style.display='none';
 clearTimeout(t._h);if(!sticky)t._h=setTimeout(()=>t.style.display='none',9000);
 return t;
}
function shrink(url){
 return new Promise(res=>{
  if(!/^data:image\//.test(url)||url.length<380000)return res(url);
  const img=new Image();
  img.onload=()=>{try{
   const s=Math.min(1,1024/Math.max(img.naturalWidth,img.naturalHeight));
   const c=document.createElement('canvas');
   c.width=Math.max(1,Math.round(img.naturalWidth*s));
   c.height=Math.max(1,Math.round(img.naturalHeight*s));
   c.getContext('2d').drawImage(img,0,0,c.width,c.height);
   const out=c.toDataURL('image/jpeg',.85);
   res(out.length<url.length?out:url);
  }catch(e){res(url)}};
  img.onerror=()=>res(url);img.src=url;
 });
}
async function saveShow(url,prompt,source){
 const small=await shrink(url);
 let item=null;
 if(window.__smAddToLibrary)item=window.__smAddToLibrary(small,prompt,source);
 let items=load('sm_library',[]);
 if(!items.some(i=>i&&i.url===small)){
  /* quota/duplicado: poda antigas pesadas (nunca favoritas) e guarda direto */
  items=items.filter(i=>i&&(i.fav||!(typeof i.url==='string'&&i.url.startsWith('data:')&&i.url.length>120000)));
  item={id:Date.now()+'-'+Math.random().toString(36).slice(2,7),url:small,prompt,
   date:new Date().toISOString(),source};
  items.unshift(item);
  if(!save('sm_library',items.slice(0,60))){
   items=[item,...items.filter(i=>i.fav)].slice(0,20);
   if(!save('sm_library',items))throw new Error('armazenamento do telemóvel cheio — apaga imagens antigas da galeria');
  }
 }
 if(window.__smRenderLibrary)window.__smRenderLibrary();
 const empty=$('libEmpty');if(empty)empty.hidden=true;
 const grid=$('libGrid'),first=grid&&grid.querySelector('.libCard');
 if(first){const im=first.querySelector('img');if(im)im.loading='eager';
  first.style.outline='3px solid #10B981';first.style.outlineOffset='2px';
  setTimeout(()=>first.scrollIntoView({behavior:'smooth',block:'center'}),90);
  setTimeout(()=>first.style.outline='',6000);}
 return item;
}
function svgPng(svg,w,h){
 return new Promise(res=>{
  const img=new Image();
  img.onload=()=>{try{const c=document.createElement('canvas');c.width=w;c.height=h;
   c.getContext('2d').drawImage(img,0,0,w,h);res(c.toDataURL('image/png'));}
   catch(e){res('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));}};
  img.onerror=()=>res('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 });
}
async function drawCode(prompt){
 const A=window.__smCodeArt;
 if(!A||!A.buildSVG)throw new Error('motor de desenho por código não carregou — recarrega a página');
 const seed=[...prompt].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
 const r=A.buildSVG({w:1024,h:1024,prompt,text:'',seed});
 const url=await svgPng(r.svg,1024,1024);
 await saveShow(url,'[desenho por código] '+prompt,'desenho por código 🧩');
 const names=r.subjects.map(s=>s.kind).join(' + ');
 toast('✅ Desenhei por código: <b>'+esc(names)+'</b>'+(r.parsed.astronaut?' astronauta no espaço':'')+'. Guardado na galeria.');
 return url;
}
async function realImage(prompt){
 const cfg=load('sm_providers',{});
 const base=(cfg.ownApiUrl||cfg.apiUrl||'https://space-memory-api.onrender.com').replace(/\/+$/,'');
 const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),330000);
 let r;
 try{
  r=await fetch(base+'/image',{method:'POST',signal:ctl.signal,
   headers:{'Content-Type':'application/json'},
   /* freeOnly: OVH/Kavel gratis, sem chaves Cloudflare/HF/Meta neste fluxo */
   body:JSON.stringify({prompt,quality:'eco',ovh:true,kavel:true,freeOnly:true})});
 }catch(e){clearTimeout(to);
  throw new Error(e.name==='AbortError'
   ?'timeout 330s (OVH/Kavel/AI Horde lentos ou servidor a acordar) — tenta outra vez'
   :'rede: '+e.message);}
 clearTimeout(to);
 const txt=await r.text().catch(()=>'');
 let j={};try{j=JSON.parse(txt)}catch(e){}
 if(!r.ok)throw new Error((j.error||txt||('HTTP '+r.status)).slice(0,600));
 if(!j.url||!/^data:image\//.test(j.url))throw new Error(j.error||'servidor respondeu sem imagem');
 window.__smLastImageMeta=j;
 return j;
}
async function createReal(prompt){
 toast('🎨 A criar imagem real grátis (OVH → Kavel → AI Horde)… pode demorar 1–3 min. Não feches.',true);
 const j=await realImage(prompt);
 await saveShow(j.url,prompt,'imagem IA · '+(j.model||'OVH/Kavel'));
 toast('✅ Imagem real criada: '+esc(j.model||'OVH/Kavel')+'. Guardada na galeria.');
 return j.url;
}
async function run(prompt,m){
 prompt=String(prompt||'').trim();
 if(!prompt){const pr=$('v59prompt');if(pr)pr.focus();return;}
 if(busy){toast('⏳ Já estou a criar uma imagem — espera que termine.');return;}
 busy=true;
 const go=$('v59go');if(go){go.disabled=true;go.textContent='…';}
 try{
  if(m==='codigo')await drawCode(prompt);
  else await createReal(prompt);
  const pr=$('v59prompt');if(pr){pr.value='';pr.dispatchEvent(new Event('input'));}
 }catch(e){
  const t=toast('😕 <b>Não deu desta vez.</b><br>'+esc(e.message||e)+
   '<br><button type="button" id="smRetry68" style="margin-top:9px;min-height:44px;border:0;border-radius:999px;padding:0 18px;background:#10B981;color:#04120c;font-weight:800;cursor:pointer">🔄 Tentar outra vez</button>',true);
  const rb=$('smRetry68');
  if(rb)rb.onclick=()=>{t.style.display='none';run(prompt,m);};
 }finally{
  busy=false;if(go){go.disabled=false;go.textContent='➤';}
 }
}
/* gerador global: qualquer fluxo antigo usa OVH/Kavel, nunca CF/HF */
window.__smGenerateImage=async prompt=>{
 const j=await realImage(String(prompt||''));
 return j.url;
};
window.__smGenerateImage.__v68=true;
/* compositor: captura antes dos handlers antigos v59/v64 */
document.addEventListener('click',ev=>{
 const mb=ev.target.closest&&ev.target.closest('#v64mode button');
 if(mb){mode=mb.dataset.mode==='codigo'?'codigo':'real';return;}
 const go=ev.target.closest&&ev.target.closest('#v59go');
 if(go){ev.preventDefault();ev.stopImmediatePropagation();
  const pr=$('v59prompt');run(pr?pr.value:'',inferMode());return;}
 const lc=ev.target.closest&&ev.target.closest('#libCreate');
 if(lc){ev.preventDefault();ev.stopImmediatePropagation();
  const lp=$('libPrompt');run(lp?lp.value:'',inferMode());}
},true);
document.addEventListener('keydown',ev=>{
 if(ev.key!=='Enter'||ev.shiftKey)return;
 if(ev.target&&ev.target.id==='v59prompt'){
  ev.preventDefault();ev.stopImmediatePropagation();run(ev.target.value,inferMode());}
 else if(ev.target&&ev.target.id==='libPrompt'){
  ev.preventDefault();ev.stopImmediatePropagation();run(ev.target.value,inferMode());}
},true);
function version(){
 document.querySelectorAll('#statusBtn .small').forEach(el=>{
  if(el.textContent!=='· v68')el.textContent='· v68';});
 const st=$('status');
 if(st&&/v\d+/.test(st.textContent)&&!st.textContent.includes('v68'))
  st.textContent=st.textContent.replace(/v\d+/g,'v68');
 const go=$('v59go');if(go)go.style.marginLeft='auto';
}
version();setInterval(version,2000);
try{const L=load('sm_learnings',[]);
 const t='v68 fluxo imagem direto: codigo local desenha+guarda+mostra na galeria (nunca painel escondido, nunca alerta antigo v14; gato astronauta = fato+capacete+espaco); imagem real compositor OVH/Kavel gratis freeOnly sem chaves Cloudflare/HF/Meta, erro exato+retry, guarda comprimida e mostra; rotas antigas fora do compositor.';
 if(!L.some(x=>(x.text||x).includes('v68 fluxo'))){L.push({kind:'correcao',text:t});
  save('sm_learnings',L.slice(-60));}}catch(e){}
window.__sm68={run,drawCode,createReal,realImage,saveShow};
})();
