/* v47: imagem real corrigida.
   - HF: stabilityai/stable-diffusion-3-medium-diffusers é o modelo text-to-image
     servido por hf-inference (SDXL só está em fal-ai; a rota antiga falhava sempre).
   - Cloudflare: api.cloudflare.com não tem CORS (OPTIONS 405) — vai pela nossa
     API no Render (/image), que chama Cloudflare/HF no servidor.
   - Erro exato visível + Tentar outra vez. Fallback NUNCA guardado como sucesso. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const failedUrls=new Set(); window.__smFailedGenUrls=failedUrls;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function toast(html,ms){let t=$('smToast47');if(!t){t=document.createElement('div');t.id='smToast47';
 t.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(170px + env(safe-area-inset-bottom));z-index:99;background:#1a0f05;border:1px solid #f59e0b;color:#fff;border-radius:16px;padding:12px 14px;font-size:14px;line-height:1.45;max-height:45vh;overflow:auto';
 document.body.appendChild(t);}t.innerHTML=html;t.style.display='block';
 clearTimeout(t._h);if(ms!==0)t._h=setTimeout(()=>t.style.display='none',ms||12000);return t;}
async function errText(r){let b='';try{b=await r.text()}catch(e){}
 let msg=b;try{const j=JSON.parse(b);msg=j.error&&(j.error.message||j.error)||j.message||JSON.stringify(j).slice(0,300)}catch(e){}
 return r.status+' '+String(msg||r.statusText).slice(0,300);}
const blobToData=b=>new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(b);});
async function viaHF(prompt,key){
 for(let attempt=0;attempt<3;attempt++){
  const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),120000);
  let r;try{r=await fetch('https://router.huggingface.co/hf-inference/models/stabilityai/stable-diffusion-3-medium-diffusers',
   {method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
    body:JSON.stringify({inputs:prompt})});}catch(e){clearTimeout(to);
    throw new Error('Hugging Face rede/CORS: '+(e.name==='AbortError'?'timeout 120s':e.message));}
  clearTimeout(to);
  if(r.ok){const b=await r.blob();
   if(!/^image\//.test(b.type))throw new Error('Hugging Face respondeu sem imagem ('+(b.type||'sem tipo')+')');
   return blobToData(b);}
  const txt=await errText(r);
  if(r.status===503&&attempt<2){toast('⏳ Hugging Face a carregar o modelo… nova tentativa em 8s.');await sleep(8000);continue;}
  throw new Error('Hugging Face '+txt+(r.status===401||r.status===403?' — token precisa da permissão Inference':'')
   +(r.status===402||r.status===429?' — crédito/limite grátis esgotado por agora':''));
 }
 throw new Error('Hugging Face ocupado (503 repetido)');
}
function trackQuota(j){try{const day=new Date().toISOString().slice(0,10);let q=load('sm_cf_quota',{day,neurons:0,images:0});
 if(q.day!==day)q={day,neurons:0,images:0};q.neurons+=+(j.neuronsEstimate||0);q.images++;q.model=j.model||'';q.cached=!!j.cached;save('sm_cf_quota',q);
 window.dispatchEvent(new CustomEvent('sm-quota'));}catch(e){}}
async function viaRender(prompt,cfg){
 const base=(cfg.ownApiUrl||'https://space-memory-api.onrender.com').replace(/\/+$/,'');
 const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),120000);
 let r;try{r=await fetch(base+'/image',{method:'POST',signal:ctl.signal,
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({prompt,quality:localStorage.getItem('sm_image_quality')||'eco',cfAccount:cfg.cfAccount||'',cfToken:cfg.cfToken||'',hfKey:cfg.hfKey||''})});}
 catch(e){clearTimeout(to);throw new Error('Nossa API (Render) rede: '+(e.name==='AbortError'?'timeout 120s (servidor a acordar?)':e.message));}
 clearTimeout(to);
 if(!r.ok)throw new Error('Nossa API (Render) '+await errText(r));
 const j=await r.json().catch(()=>({}));
 if(!j.url||!/^data:image\//.test(j.url))throw new Error('Nossa API (Render): '+(j.note||j.error||'sem imagem na resposta'));
 window.__smLastImageMeta=j;trackQuota(j);return j.url;
}
async function generateReal(prompt){
 const cfg=load('sm_providers',{});
 const routes=[];
 if(cfg.cfAccount&&cfg.cfToken)routes.push(['Cloudflare '+(localStorage.getItem('sm_image_quality')==='alta'?'Leonardo alta':'eco SDXL-Lightning/Phoenix 512')+' (via nossa API)',()=>viaRender(prompt,cfg)]);
 if(cfg.hfKey)routes.push(['Hugging Face SD3',()=>viaHF(prompt,cfg.hfKey)]);
 const errors=[];
 for(const[name,fn]of routes){
  try{toast('🎨 A criar imagem real com '+name+'…',0);const url=await fn();
   toast('✅ Imagem real criada com '+name);return url;}
  catch(e){errors.push(e.message||String(e));}
 }
 const err=new Error(errors.join(' · ')||'sem chave de imagem');
 err.routes=errors;throw err;
}
function honestFallback(prompt){
 const p=String(prompt||'').toLowerCase();
 if(/stickman|boneco de pau|boneco palito/.test(p)&&window.__smStickmanData)return window.__smStickmanData(prompt);
 if(/mascote|robô|robo|robot/.test(p)&&window.__smMascotData)return window.__smMascotData(prompt);
 if(/gato|gata|cat|felino/.test(p)&&window.__smCatData)return window.__smCatData(prompt);
 const c=document.createElement('canvas');c.width=720;c.height=900;const x=c.getContext('2d');
 x.fillStyle='#111827';x.fillRect(0,0,720,900);x.fillStyle='#f59e0b';x.font='bold 40px system-ui';x.textAlign='center';
 x.fillText('⚠️ Geração real falhou',360,380);x.fillStyle='#fff';x.font='26px system-ui';
 x.fillText('Isto NÃO é a imagem pedida.',360,440);x.fillText('Vê o erro e toca Tentar outra vez.',360,490);
 return c.toDataURL('image/jpeg',.92);
}
function friendly(e){let m=String(e&&e.message||e);
 if(/10000 neurons|daily free allocation|AiError/i.test(m))return 'Quota Cloudflare de hoje esgotada (10000 neurons). Repõe às 00:00 UTC (01:00 em Lisboa no inverno). O modo Eco novo gasta muito menos; imagens repetidas são reutilizadas sem gastar.';
 if(/402|pre-paid credits|Purchase/i.test(m))return 'Crédito grátis Hugging Face esgotado. Cloudflare Eco continua a ser a rota principal; repõe conforme a conta HF.';
 return m.slice(0,500);}
async function generate(prompt,seed){
 const norm=String(prompt||'').trim().toLowerCase();
 const hit=load('sm_library',[]).find(i=>i&&i.url&&String(i.prompt||'').trim().toLowerCase()===norm);
 if(hit&&!/varia|outra versão|nova versão/.test(norm)){toast('♻️ Imagem reutilizada da galeria — 0 créditos gastos. Pede “variação” para gerar outra.');return hit.url;}
 const cfg=load('sm_providers',{});
 const hasKeys=!!((cfg.cfAccount&&cfg.cfToken)||cfg.hfKey);
 if(!hasKeys){const u=honestFallback(prompt);failedUrls.add(u);
  toast('🎨 Sem chave de imagem: desenho por código identificado, <b>não guardado como imagem IA</b>. Cola HF (Inference) ou Cloudflare grátis em <b>Imagens</b>.');return u;}
 try{return await generateReal(prompt);}
 catch(e){
  const u=honestFallback(prompt);failedUrls.add(u);
  const t=toast('😕 <b>Imagem real falhou.</b><br>'+friendly(e).replace(/</g,'&lt;')+
   '<br><button type="button" id="smRetry47" class="chip" style="margin-top:8px;min-height:44px">🔄 Tentar outra vez</button> '+
   '<button type="button" id="smClose47" class="chip" style="margin-top:8px;min-height:44px">Fechar</button>',0);
  const rb=$('smRetry47'),cb=$('smClose47');
  if(cb)cb.onclick=()=>t.style.display='none';
  if(rb)rb.onclick=async()=>{rb.disabled=true;rb.textContent='⏳ A tentar…';
   try{const real=await generateReal(prompt);
    document.querySelectorAll('img').forEach(im=>{if(failedUrls.has(im.src))im.src=real;});
    if(window.__smAddToLibrary)window.__smAddToLibrary(real,prompt,'imagem IA (retry)');
    t.style.display='none';}
   catch(e2){toast('😕 <b>Outra vez falhou.</b><br>'+friendly(e2).replace(/</g,'&lt;'),0);}};
  return u;
 }
}
generate.__v47=true;window.__smGenerateImage=generate;
/* re-intercepta sm-gen.local: o v33 chamava o gerador antigo (SDXL/CF direto) */
const desc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
if(desc&&desc.set&&!desc.set.__v47){
 const prevSet=desc.set,prevGet=desc.get;
 const setter=function(v){const url=String(v||'');
  if(!url.startsWith('https://sm-gen.local/')){prevSet.call(this,v);return;}
  const img=this;let prompt='imagem',seed='';
  try{const u=new URL(url);prompt=u.searchParams.get('p')||prompt;seed=u.searchParams.get('seed')||'';}catch(e){}
  if(img.loading==='lazy'){prevSet.call(img,honestFallback(prompt));return;}
  generate(prompt,seed).then(real=>{img.dataset.smRealUrl=real;prevSet.call(img,real);})
   .catch(()=>img.dispatchEvent(new Event('error')));};
 setter.__v47=true;
 Object.defineProperty(HTMLImageElement.prototype,'src',{configurable:true,enumerable:desc.enumerable,
  get(){return prevGet.call(this);},set:setter});
}
/* fallback nunca entra na biblioteca como sucesso */
if(window.__smAddToLibrary&&!window.__smAddToLibrary.__v47){
 const prevAdd=window.__smAddToLibrary;
 const wrapped=function(url,prompt,source){
  if(failedUrls.has(url))return null;
  return prevAdd(url,prompt,source);};
 wrapped.__v47=true;window.__smAddToLibrary=wrapped;
}
/* guia: token HF tem de ser Inference, não Read */
function fixGuide(){
 document.querySelectorAll('p,li,div').forEach(el=>{
  if(el.children.length===0&&/New token \(Read\)/.test(el.textContent))
   el.textContent=el.textContent.replace('New token (Read)','New token → preset Inference');
 });
 document.querySelectorAll('#statusBtn .small').forEach(el=>el.textContent!== '· v53' && (el.textContent='· v53'));
 const st=$('status');if(st){const nv=st.textContent.replace(/v\d+/g,'v53');if(nv!==st.textContent)st.textContent=nv;}
}
fixGuide();setInterval(fixGuide,2000);
/* atualização: SW novo assume e recarrega uma vez, sem ficar na v41 */
if('serviceWorker' in navigator){
 let reloaded=false;
 /* v51: sem reload em controllerchange (evita loop de carregamento) */
 navigator.serviceWorker.getRegistration().then(r=>{if(r)r.update();}).catch(()=>{});
}
try{const L=load('sm_learnings',[]);
 if(!L.some(x=>(x.text||x).includes('v47 imagem real'))){
  L.push({kind:'correcao',text:'v47 imagem real: HF SD3 Medium em hf-inference (SDXL so fal-ai, rota antiga falhava); Cloudflare sem CORS no browser, vai pela nossa API Render /image; erro exato+retry; fallback nunca guardado como sucesso; token HF precisa preset Inference.'});
  save('sm_learnings',L.slice(-60));}}catch(e){}
})();
