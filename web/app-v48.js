/* v48: imagem real aparece na galeria.
   Causa v47: o interceptor novo gerava a imagem real mas não preenchia a
   genCache da v33; addToLibrary recebia o token sm-gen.local e devolvia null.
   Resultado: "guardada" no painel, mas nada na biblioteca.
   v48: cache própria token->real, compressão antes de guardar (data URL
   grande rebentava a quota do localStorage em silêncio), poda de antigas
   pesadas sem tocar na mais nova, prévia imediata + scroll/highlight. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const genCache=new Map(),pending=new Map();
window.__smGenCache48=genCache;

/* comprime data URL grande p/ caber no localStorage (máx 1024px, JPEG) */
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
  img.onerror=()=>res(url);
  img.src=url;
 });
}

/* poda: se biblioteca pesada, remove data: antigas (nunca a 1ª/mais nova nem favoritas) */
function prune(){
 let items=load('sm_library',[]);
 if(!Array.isArray(items))return;
 let total=(localStorage.getItem('sm_library')||'').length;
 const LIMIT=2600000;
 if(total<=LIMIT)return;
 const kept=[];
 items.forEach((it,i)=>{
  const heavy=typeof it.url==='string'&&it.url.startsWith('data:')&&it.url.length>100000;
  if(i>0&&heavy&&!it.fav&&total>LIMIT){total-=JSON.stringify(it).length;return;}
  kept.push(it);
 });
 if(kept.length!==items.length)save('sm_library',kept);
}

/* prévia imediata + scroll para a mais nova + destaque */
function showNewest(item){
 if(window.__smRenderLibrary)window.__smRenderLibrary();
 const grid=$('libGrid');if(!grid)return;
 const first=grid.querySelector('.libCard');
 if(first){
  const im=first.querySelector('img');if(im)im.loading='eager';
  first.style.outline='3px solid #a6f750';first.style.outlineOffset='2px';
  setTimeout(()=>{first.scrollIntoView({behavior:'smooth',block:'center'});},80);
  setTimeout(()=>{first.style.outline='';},6000);
 }
 let prev=$('smNewest48');
 if(!prev){prev=document.createElement('div');prev.id='smNewest48';
  prev.style.cssText='margin:10px 0;border:2px solid #a6f750;border-radius:16px;padding:10px;background:#101a05';
  grid.parentNode.insertBefore(prev,grid);}
 prev.innerHTML='<p style="margin:0 0 8px;font-weight:700">✅ Imagem nova — toca para abrir</p>';
 const im=document.createElement('img');
 im.src=item.url;im.alt=item.prompt||'imagem nova';
 im.style.cssText='width:100%;border-radius:12px;display:block;cursor:pointer';
 im.onclick=()=>{const f=grid.querySelector('.libCard');if(f)f.click();};
 prev.appendChild(im);
}

/* addToLibrary: substitui token pela real; se ainda a gerar, espera e guarda */
if(window.__smAddToLibrary&&!window.__smAddToLibrary.__v48){
 const prevAdd=window.__smAddToLibrary;
 const wrapped=function(url,prompt,source){
  const finish=real=>{
   if(!real||String(real).startsWith('https://sm-gen.local/'))return null;
   if(window.__smFailedGenUrls&&window.__smFailedGenUrls.has(real))return null;
   prune();
   const item=prevAdd(real,prompt,source);
   /* se quota ainda assim falhou, poda agressiva e tenta outra vez */
   if(!load('sm_library',[]).some(i=>i.url===real)){
    const items=load('sm_library',[]).filter((it,i)=>i===0||it.fav||!(typeof it.url==='string'&&it.url.startsWith('data:')));
    save('sm_library',items);
    const retry=prevAdd(real,prompt,source);
    if(retry){showNewest(retry);return retry;}
    return item;
   }
   if(item)showNewest(item);
   return item;
  };
  if(genCache.has(url))return finish(genCache.get(url));
  if(pending.has(url)){pending.get(url).then(finish);return null;}
  return finish(url);
 };
 wrapped.__v48=true;window.__smAddToLibrary=wrapped;
}

/* interceptor: gera, comprime, cacheia token->real, mostra */
const desc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
if(desc&&desc.set&&!desc.set.__v48){
 const prevSet=desc.set,prevGet=desc.get;
 const setter=function(v){
  const url=String(v||'');
  if(!url.startsWith('https://sm-gen.local/')){prevSet.call(this,v);return;}
  const img=this;let prompt='imagem',seed='';
  try{const u=new URL(url);prompt=u.searchParams.get('p')||prompt;seed=u.searchParams.get('seed')||'';}catch(e){}
  if(img.loading==='lazy'&&img.closest('.libCard')){
   /* miniatura antiga guardada como token: sem real, não fingir */
   prevSet.call(img,genCache.get(url)||'data:image/svg+xml;utf8,'+encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#1a0f05"/><text x="300" y="290" fill="#f59e0b" font-size="30" text-anchor="middle" font-family="sans-serif">⚠️ imagem antiga</text><text x="300" y="335" fill="#fff" font-size="24" text-anchor="middle" font-family="sans-serif">gera outra vez</text></svg>'));
   return;
  }
  if(genCache.has(url)){prevSet.call(img,genCache.get(url));return;}
  const gen=window.__smGenerateImage;
  if(!gen){prevSet.call(this,v);return;}
  const p=Promise.resolve(gen(prompt,seed)).then(shrink).then(real=>{
   genCache.set(url,real);pending.delete(url);
   img.dataset.smRealUrl=real;prevSet.call(img,real);
   return real;
  }).catch(e=>{pending.delete(url);img.dispatchEvent(new Event('error'));throw e;});
  pending.set(url,p);
 };
 setter.__v48=true;
 Object.defineProperty(HTMLImageElement.prototype,'src',{configurable:true,enumerable:desc.enumerable,
  get(){return prevGet.call(this);},set:setter});
}

function fixVersion(){
 document.querySelectorAll('#statusBtn .small').forEach(el=>el.textContent='· v48');
 const st=$('status');if(st)st.textContent=st.textContent.replace(/v\d+/g,'v48');
}
fixVersion();setInterval(fixVersion,2000);
if('serviceWorker' in navigator){
 let reloaded=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(reloaded||sessionStorage.getItem('smV48Reload'))return;
  sessionStorage.setItem('smV48Reload','1');reloaded=true;location.reload();});
 navigator.serviceWorker.getRegistration().then(r=>{if(r)r.update();}).catch(()=>{});
}
try{const L=load('sm_learnings',[]);
 if(!L.some(x=>(x.text||x).includes('v48 galeria'))){
  L.push({kind:'correcao',text:'v48 galeria: interceptor tem de cachear token sm-gen->imagem real senao addToLibrary devolve null e nada guarda; comprimir data URL antes do localStorage (quota silenciosa); previa imediata+scroll p/ mais nova; poda nunca apaga mais nova.'});
  save('sm_learnings',L.slice(-60));}}catch(e){}
})();
