/* v57: Muse Ember 1.1 free (OpenRouter meta/muse-ember-1.1:free).
   Cérebro texto/visão/código-arte: gera o SVG do desenho a partir da
   frase; sem chave/erro/limite -> parser local v56. Promoção grátis até
   15 dez 23:59 PT; OpenRouter :free = 50 pedidos/dia (contador local).
   Chave OpenRouter só no aparelho (sm_providers), nunca no chat. */
(()=>{'use strict';
window.__SM_VERSION='v57';
const MODEL='meta/muse-ember-1.1:free';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
function key(){const c=load('sm_providers',{});return c.openrouterKey||''}
function usage(){const today=new Date().toISOString().slice(0,10);
 let u=load('sm_ember_usage',{date:today,n:0});if(u.date!==today)u={date:today,n:0};return u}
function bump(){const u=usage();u.n++;save('sm_ember_usage',u);return u}
async function chat(messages,opts){
 opts=opts||{};const k=key();
 if(!k)throw new Error('sem chave OpenRouter (Definições → chave OpenRouter grátis)');
 if(usage().n>=50)throw new Error('limite grátis OpenRouter de hoje atingido (50/dia)');
 const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),opts.timeout||90000);
 let r;try{r=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',
  headers:{'Content-Type':'application/json','Authorization':'Bearer '+k,
   'HTTP-Referer':'https://joao12gabrel.github.io/Space-Memory/','X-Title':'Space Memory'},
  body:JSON.stringify({model:MODEL,messages:messages,max_tokens:opts.maxTokens||8192,temperature:opts.temperature==null?0.7:opts.temperature}),
  signal:ctl.signal});}finally{clearTimeout(to)}
 bump();
 if(!r.ok){let detail='';try{const j=await r.json();detail=(j.error&&j.error.message)||''}catch(e){}
  throw new Error('Ember '+r.status+(detail?': '+String(detail).slice(0,140):''));}
 const j=await r.json();
 const txt=j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content;
 if(!txt||!String(txt).trim())throw new Error('Ember respondeu vazio');
 return String(txt).trim();
}
function sanitizeSVG(raw){
 let s=String(raw||'');
 const m=s.match(/<svg[\s\S]*<\/svg>/i);if(!m)throw new Error('Ember não devolveu SVG válido');
 s=m[0];
 s=s.replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi,'')
  .replace(/<iframe[\s\S]*?<\/iframe>/gi,'').replace(/<image[^>]*>/gi,'')
  .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'')
  .replace(/(href|xlink:href)\s*=\s*("[^"]*"|'[^']*')/gi,'')
  .replace(/url\(\s*(?!#)[^)]*\)/gi,'none');
 if(!/^<svg[\s>]/i.test(s)||/<script|javascript:/i.test(s))throw new Error('SVG recusado por segurança');
 if(!/viewBox=/i.test(s))s=s.replace('<svg','<svg viewBox="0 0 1024 1024"');
 if(!/\swidth=/i.test(s))s=s.replace('<svg','<svg width="1024" height="1024"');
 return s;
}
async function svgFromPrompt(prompt,w,h){
 const txt=await chat([
  {role:'system',content:'És um ilustrador que desenha só com código SVG. Responde APENAS com um único <svg> completo e válido, sem markdown nem explicação. '+
   'Canvas '+w+'x'+h+', viewBox="0 0 '+w+' '+h+'". Desenho vetorial limpo e bonito estilo ilustração infantil moderna: fundo completo, '+
   'TODOS os sujeitos pedidos bem visíveis lado a lado, formas simples com cores vivas, sem texto salvo se pedido, sem imagens externas, sem script.'},
  {role:'user',content:'Desenha: '+prompt}],{maxTokens:8192,temperature:0.8});
 return sanitizeSVG(txt);
}
async function vision(imageDataUrl,question){
 return chat([{role:'user',content:[
  {type:'text',text:question||'Descreve esta imagem em português europeu, curto: o que se vê, cores e um ponto a melhorar.'},
  {type:'image_url',image_url:{url:imageDataUrl}}]}],{maxTokens:4096});
}
window.__smEmber={MODEL,chat,svgFromPrompt,vision,sanitizeSVG,usage};
function enhance(){
 const panel=$('v56code');if(!panel||panel.querySelector('#v57ember'))return;
 const row=document.createElement('div');
 row.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:10px 0';
 row.innerHTML='<button type="button" class="btn" id="v57ember" style="min-height:52px">🧠 Desenhar com Ember 1.1 (grátis)</button>'+
  '<button type="button" class="btn secondary" id="v57look" style="min-height:52px">👁 Ember vê o desenho</button>';
 const preview=$('v56preview');panel.insertBefore(row,preview);
 const note=document.createElement('p');note.className='small';note.id='v57note';
 const u=usage();
 note.innerHTML='🧠 <b>Muse Ember 1.1 free</b> (Meta via OpenRouter) desenha o SVG a partir da tua frase e vê imagens. '+
  'Grátis até <b>15 dez</b>, limite OpenRouter <b>50/dia</b> — hoje usaste '+u.n+'. '+
  (key()?'Chave OpenRouter ligada ✅':'Sem chave OpenRouter uso o desenho local.')+
  ' Se falhar, cai para o parser local sem perderes nada.';
 panel.insertBefore(note,preview);
 let emberSVG='';
 function download(name,href){const a=document.createElement('a');a.download=name;a.href=href;a.click();}
 function pngOf(svg){return new Promise((res,rej)=>{const img=new Image();
  img.onload=()=>{const c=document.createElement('canvas');c.width=1024;c.height=1024;
   c.getContext('2d').drawImage(img,0,0,1024,1024);res(c.toDataURL('image/png'));};
  img.onerror=rej;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);});}
 row.querySelector('#v57ember').onclick=async()=>{
  const prompt=($('v56prompt').value||'').trim()||'um gato e um cão';
  const msg=$('v56msg');msg.textContent='🧠 Ember a desenhar “'+prompt+'”…';
  try{
   emberSVG=await svgFromPrompt(prompt,1024,1024);
   preview.innerHTML=emberSVG.replace('<svg ','<svg style="width:100%;height:auto;display:block" ');
   msg.innerHTML='✅ Desenho do <b>Ember 1.1</b> pronto. '+
    '<button type="button" class="btn secondary" id="v57save" style="min-height:44px">💾 Guardar</button> '+
    '<button type="button" class="btn secondary" id="v57png" style="min-height:44px">⬇ PNG</button> '+
    '<button type="button" class="btn secondary" id="v57svg" style="min-height:44px">⬇ SVG</button>';
   $('v57svg').onclick=()=>download('space-memory-ember.svg','data:image/svg+xml;charset=utf-8,'+encodeURIComponent(emberSVG));
   $('v57png').onclick=async()=>download('space-memory-ember.png',await pngOf(emberSVG));
   $('v57save').onclick=async()=>{const url=await pngOf(emberSVG);
    if(window.__smAddToLibrary)window.__smAddToLibrary(url,'[desenho Ember] '+prompt,'Ember 1.1 🧠');
    msg.textContent='✅ Guardado na galeria (desenho Ember).';};
   note.textContent='🧠 Ember hoje: '+usage().n+'/50 pedidos grátis.';
  }catch(e){
   const make=$('v56make');if(make)make.click();
   msg.textContent='⚠️ Ember não deu ('+e.message+'). Desenhei com o parser local.';
  }};
 row.querySelector('#v57look').onclick=async()=>{
  const msg=$('v56msg');msg.textContent='👁 Ember a ver o desenho…';
  try{
   const svg=emberSVG||(preview.querySelector('svg')?new XMLSerializer().serializeToString(preview.querySelector('svg')):'');
   if(!svg)throw new Error('desenha primeiro');
   const png=await pngOf(svg);
   const out=await vision(png);
   msg.textContent='👁 Ember: '+out.slice(0,420);
   const L=load('sm_learnings',[]);L.push({kind:'visao',text:'Ember viu desenho: '+out.slice(0,240)});save('sm_learnings',L.slice(-60));
  }catch(e){msg.textContent='⚠️ Ember visão não deu ('+e.message+').';}};
}
function mount(){
 enhance();
 document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v57')el.textContent='· v57';});
 const st=$('status');if(st&&/v\d+/.test(st.textContent)&&!st.textContent.includes('v57'))st.textContent=st.textContent.replace(/v\d+/g,'v57');
}
if(typeof document!=='undefined'&&document.getElementById){mount();setInterval(mount,3000);}
try{const L=load('sm_learnings',[]);
 if(!L.some(x=>(x.text||x).includes('v57 ember'))){
  L.push({kind:'regra',text:'v57 ember: Muse Ember 1.1 free via OpenRouter meta/muse-ember-1.1:free (promo gratis ate 15 dez 23:59 PT, 50 pedidos/dia) como cerebro texto/visao/codigo-arte que gera SVG da frase; sem chave/erro/limite cai para parser local v56; SVG sanitizado sem script/externos; chave OpenRouter so no aparelho.'});
  save('sm_learnings',L.slice(-60));}}catch(e){}
})();
