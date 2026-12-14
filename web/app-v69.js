/* v69: imagem real OVH direto do telemovel (CORS *, quota por IP do Joao,
   nao o IP partilhado do Render que da 429). Reserva: servidor Kavel/Horde.
   Sem Cloudflare/HF/Meta no composer. Codigo continua v68 local. */
(function(){
'use strict';if(window.__smV69)return;window.__smV69=true;
var busy=false;
function mode(){var b=document.querySelector('#v64mode button.on');return b&&/c.digo/i.test(b.textContent)?'code':'real';}
function toast(msg,retry){var t=document.getElementById('sm68toast');if(t)t.remove();
 t=document.createElement('div');t.id='sm68toast';
 t.style.cssText='position:fixed;left:12px;right:12px;bottom:150px;z-index:99999;background:#141923;color:#F1F5F9;border:1px solid #2A3346;border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.45;box-shadow:0 8px 30px rgba(0,0,0,.5)';
 t.textContent=msg;
 var x=document.createElement('button');x.textContent='✕';x.style.cssText='float:right;background:none;border:0;color:#94A3B8;font-size:16px;margin-left:8px';
 x.onclick=function(){t.remove();};t.appendChild(x);
 if(retry){var r=document.createElement('button');r.textContent='Tentar outra vez';
  r.style.cssText='display:block;margin-top:10px;background:#10B981;color:#04120C;border:0;border-radius:9999px;padding:10px 18px;font-weight:700;font-size:14px';
  r.onclick=function(){t.remove();retry();};t.appendChild(r);}
 document.body.appendChild(t);setTimeout(function(){if(t.parentNode&&!retry)t.remove();},9000);}
function compress(url){return new Promise(function(res){if(!url||url.length<380000)return res(url);
 var im=new Image();im.onload=function(){try{var s=Math.min(1,1024/Math.max(im.width,im.height));
  var c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',0.85));}catch(e){res(url);}};
 im.onerror=function(){res(url);};im.src=url;});}
function saveShow(url,prompt,source){return compress(url).then(function(u){
 if(window.__smAddToLibrary)window.__smAddToLibrary(u,prompt,source);
 var lib=[];try{lib=JSON.parse(localStorage.getItem('sm_library')||'[]');}catch(e){}
 var found=lib.some(function(i){return i&&(i.url===u||i.prompt===prompt);});
 if(!found){lib.unshift({id:'sm'+Date.now(),url:u,prompt:prompt,source:source,ts:Date.now(),fav:false});
  while(lib.length>40)lib.pop();
  try{localStorage.setItem('sm_library',JSON.stringify(lib));}
  catch(e){lib=lib.filter(function(i,ix){return ix===0||i.fav||!(i.url||'').startsWith('data:')||i.url.length<200000;});
   localStorage.setItem('sm_library',JSON.stringify(lib));}}
 if(window.__smRenderLibrary)window.__smRenderLibrary();
 setTimeout(function(){var cards=document.querySelectorAll('#libGrid > *, .lib-card, [data-lib-id]');
  if(cards.length){cards[0].scrollIntoView({behavior:'smooth',block:'center'});
   cards[0].style.outline='2px solid #10B981';setTimeout(function(){cards[0].style.outline='';},2500);}},350);
 return u;});}
function fetchT(url,opt,ms){var ctl=new AbortController();var id=setTimeout(function(){ctl.abort();},ms);
 opt.signal=ctl.signal;return fetch(url,opt).finally(function(){clearTimeout(id);});}
function ovhDirect(prompt){
 return fetchT('https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/images/generations',
  {method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({model:'stable-diffusion-xl-base-v10',prompt:prompt,n:1,size:'1024x1024',response_format:'b64_json'})},150000)
 .then(function(r){return r.text().then(function(tx){var j={};try{j=JSON.parse(tx);}catch(e){}
   if(!r.ok)throw new Error('OVH HTTP '+r.status+' '+((j.message||j.error&&j.error.message||tx)||'').toString().slice(0,160));
   var d=(j.data||[])[0]||{};var url=d.b64_json?'data:image/png;base64,'+d.b64_json:(d.url||j.url||'');
   if(!url)throw new Error('OVH sem imagem na resposta');
   return {url:url,model:'SDXL base (OVHcloud grátis, direto do telemóvel)'};});});}
function serverFree(prompt){
 var base=(localStorage.getItem('sm_api_url')||'https://space-memory-api.onrender.com').replace(/\/+$/,'');
 return fetchT(base+'/image',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({prompt:prompt,quality:'eco',ovh:false,kavel:true,freeOnly:true})},260000)
 .then(function(r){return r.text().then(function(tx){var j={};try{j=JSON.parse(tx);}catch(e){}
   if(!r.ok||!j.url)throw new Error(j.error||('servidor HTTP '+r.status));
   return j;});});}
function generateReal(prompt){
 if(busy)return;busy=true;
 var btn=document.getElementById('v59go')||document.getElementById('libCreate');
 if(btn){btn.disabled=true;btn.dataset.old=btn.textContent;btn.textContent='…';}
 toast('🖼️ A criar imagem real grátis (OVH direto)… pode demorar até 2 min.');
 ovhDirect(prompt).catch(function(e0){if(!/429/.test(String(e0.message||e0)))throw e0;
   toast('OVH ocupado (2/min). A repetir em 35s…');
   return new Promise(function(r){setTimeout(r,35000);}).then(function(){return ovhDirect(prompt);});})
 .catch(function(e1){
   toast('OVH direto falhou ('+String(e1.message||e1).slice(0,120)+'). A tentar reserva Kavel/Horde…');
   return serverFree(prompt).catch(function(e2){
     throw new Error('OVH direto: '+(e1.message||e1)+' · Reserva: '+(e2.message||e2));});})
 .then(function(j){return saveShow(j.url,prompt,'imagem IA · '+(j.model||'grátis')).then(function(){
   toast('✅ Imagem real criada ('+(j.model||'grátis')+'). Guardada na galeria.');});})
 .catch(function(e){toast('❌ Imagem real falhou: '+String(e.message||e).slice(0,320),
   function(){generateReal(prompt);});})
 .finally(function(){busy=false;if(btn){btn.disabled=false;btn.textContent=btn.dataset.old||'➤';}});}
window.__smGenerateImage=function(prompt){return ovhDirect(prompt).catch(function(){return serverFree(prompt);});};
function handler(ev){
 var t=ev.target.closest&&ev.target.closest('#v59go,#libCreate');
 var enter=ev.type==='keydown'&&ev.key==='Enter'&&ev.target&&(ev.target.id==='v59prompt'||ev.target.id==='libPrompt');
 if(!t&&!enter)return;
 if(mode()!=='real')return; /* codigo: v68 trata */
 var inp=document.getElementById('v59prompt')||document.getElementById('libPrompt');
 var prompt=inp?inp.value.trim():'';
 if(!prompt)return;
 ev.preventDefault();ev.stopImmediatePropagation();ev.stopPropagation();
 generateReal(prompt);}
window.addEventListener('click',handler,true);
window.addEventListener('keydown',handler,true);
})();
