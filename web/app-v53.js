/* v53: >20 imagens/dia honestas + chaves visíveis + fila Kaggle SDXL.
   Rota principal nova: OVHcloud SDXL grátis sem chave (2/min/IP, lento).
   Depois Cloudflare eco (SDXL-Lightning beta ~0 neurons), Stability 25 créditos
   uma vez, Novita voucher variável, restantes pagos sem free tier real. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const FIELDS=[
 ['cfAccount','Cloudflare Account ID','10.000 neurons/dia grátis; eco Lightning rende >20/dia'],
 ['cfToken','Cloudflare API Token','Workers AI · dash.cloudflare.com'],
 ['hfKey','Hugging Face Token (Inference)','crédito pequeno/esgotado; Spaces ZeroGPU 5 min/dia conta grátis'],
 ['stabilityKey','Stability AI API Key','25 créditos grátis UMA vez (~8 Core / ~27 SDXL)'],
 ['novitaKey','Novita API Key','voucher novo utilizador variável; SDXL barato'],
 ['togetherKey','Together API Key','sem trial atual; SDXL ~$0.0019/img pago'],
 ['replicateKey','Replicate API Token','sem free tier garantido; pago por uso'],
 ['falKey','fal.ai API Key','sem free tier; pago por uso'],
 ['segmindKey','Segmind API Key','pago, recarga mínima $10'],
 ['openrouterKey','OpenRouter API Key (imagem)','free OpenRouter é texto 50/dia; imagem é paga'],
 ['ovhKey','OVHcloud AI Key (opcional)','sem chave já funciona 2/min; chave sobe limite'],
 ['leonardoKey','Leonardo API Key','web 150 tokens/dia ≠ API grátis'],
 ['ideogramKey','Ideogram API Key','web semanal ≠ API grátis'],
 ['recraftKey','Recraft API Key','web créditos diários ≠ API grátis']];
function toast(html,ms){let t=$('smToast47');if(!t){t=document.createElement('div');t.id='smToast47';
 t.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(170px + env(safe-area-inset-bottom));z-index:99;background:#141923;border:1px solid #10B981;color:#fff;border-radius:16px;padding:12px 14px;font-size:14px;line-height:1.45;max-height:45vh;overflow:auto';
 document.body.appendChild(t);}t.innerHTML=html;t.style.display='block';
 clearTimeout(t._h);if(ms!==0)t._h=setTimeout(()=>t.style.display='none',ms||12000);return t;}
async function viaRender53(prompt){
 const cfg=load('sm_providers',{});
 const base=(cfg.ownApiUrl||cfg.apiUrl||'https://space-memory-api.onrender.com').replace(/\/+$/,'');
 const body={prompt,quality:localStorage.getItem('sm_image_quality')||'eco',ovh:true,
  cfAccount:cfg.cfAccount||'',cfToken:cfg.cfToken||'',hfKey:cfg.hfKey||''};
 FIELDS.forEach(([k])=>{if(cfg[k])body[k]=cfg[k];});
 const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),180000);
 let r;try{r=await fetch(base+'/image',{method:'POST',signal:ctl.signal,
  headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});}
 catch(e){clearTimeout(to);throw new Error('Nossa API (Render): '+(e.name==='AbortError'?'timeout 180s (OVH lento/servidor a acordar)':e.message));}
 clearTimeout(to);
 if(!r.ok){let b='';try{b=await r.text()}catch(e){}throw new Error('Nossa API (Render) '+r.status+' '+b.slice(0,400));}
 const j=await r.json().catch(()=>({}));
 if(!j.url||!/^data:image\//.test(j.url))throw new Error('Nossa API: '+(j.error||'sem imagem'));
 window.__smLastImageMeta=j;return j;
}
const prevGen=window.__smGenerateImage;
async function generate53(prompt,seed){
 const norm=String(prompt||'').trim().toLowerCase();
 const hit=load('sm_library',[]).find(i=>i&&i.url&&String(i.prompt||'').trim().toLowerCase()===norm);
 if(hit&&!/varia|outra versão|nova versão/.test(norm)){toast('♻️ Reutilizada da galeria — 0 créditos.');return hit.url;}
 toast('🎨 A criar imagem… OVH SDXL grátis pode demorar 1–2 min. Não feches.',0);
 try{const j=await viaRender53(prompt);toast('✅ Imagem real criada: '+esc(j.model||'router'));return j.url;}
 catch(e){
  toast('😕 <b>Router falhou.</b><br>'+esc(e.message).slice(0,500)+
   '<br><button type="button" id="smRetry53" class="chip" style="margin-top:8px;min-height:44px">🔄 Tentar outra vez</button> '+
   '<button type="button" id="smKaggle53" class="chip" style="margin-top:8px;min-height:44px">📦 Pôr na fila Kaggle</button>',0);
  const rb=$('smRetry53'),kb=$('smKaggle53');
  if(rb)rb.onclick=async()=>{rb.disabled=true;try{const j=await viaRender53(prompt);
    document.querySelectorAll('img').forEach(im=>{if(window.__smFailedGenUrls&&window.__smFailedGenUrls.has(im.src))im.src=j.url;});
    if(window.__smAddToLibrary)window.__smAddToLibrary(j.url,prompt,'imagem IA (retry v53)');toast('✅ Criada: '+esc(j.model));}
   catch(e2){toast('😕 '+esc(e2.message).slice(0,400),0);}};
  if(kb)kb.onclick=()=>{addKaggle(prompt);toast('📦 Guardado na fila Kaggle (Imagens → Fila Kaggle).');};
  if(prevGen)return prevGen(prompt,seed);
  throw e;
 }
}
generate53.__v53=true;window.__smGenerateImage=generate53;
/* ---- chaves visíveis ---- */
function keysCard(){
 const cfg=load('sm_providers',{});
 const d=document.createElement('section');d.id='v53keys';d.className='card';
 d.innerHTML='<h3>🔑 Chaves de imagem — todas visíveis</h3>'+
 '<p class="small"><b>Sem chave já gera:</b> OVHcloud SDXL grátis 2/min (lento) + Cloudflare eco com a tua chave rende &gt;20/dia. '+
 'Web grátis (Leonardo/Ideogram/Recraft) <b>não</b> é API grátis. Chaves ficam só neste telemóvel, nunca no chat.</p>'+
 FIELDS.map(([k,label,note])=>'<label style="display:block;margin:10px 0">'+esc(label)+
  (cfg[k]?' ✅':' ⚪')+'<input id="v53_'+k+'" type="'+(/Account|ovhKey/.test(k)?'text':'password')+
  '" autocomplete="off" placeholder="cola aqui" value="'+esc(cfg[k]||'')+'" style="width:100%;min-height:48px">'+
  '<span class="small">'+esc(note)+'</span></label>').join('')+
 '<button type="button" id="v53save" class="btn" style="min-height:48px">💾 Guardar chaves neste aparelho</button> '+
 '<span class="small" id="v53msg"></span>';
 d.querySelector('#v53save').onclick=()=>{
  const c=load('sm_providers',{});
  FIELDS.forEach(([k])=>{const v=$('v53_'+k).value.trim();if(v)c[k]=v;else delete c[k];});
  save('sm_providers',c);$('v53msg').textContent='✅ Guardado. Gera em Imagens.';
  document.querySelectorAll('#v53keys').forEach(x=>x.replaceWith(keysCard()));};
 return d;
}
function mountKeys(){
 const images=$('images');
 if(images&&!images.querySelector('#v53keys'))images.prepend(keysCard());
 document.querySelectorAll('[id*=settings],.settings,.sheet,section,div').forEach(el=>{
  if(el.querySelector&&/Definições|Configura/.test(el.textContent||'')&&el.offsetParent&&!el.querySelector('#v53keys')){
   const c=keysCard();c.id='v53keysSettings';el.appendChild(c);}});
}
/* ---- fila Kaggle SDXL (a nossa, ~30h GPU/semana) ---- */
function kaggleQueue(){return load('sm_kaggle_queue',[]);}
function addKaggle(prompt){const q=kaggleQueue();q.push({prompt:String(prompt),at:new Date().toISOString(),done:false});save('sm_kaggle_queue',q);mountKaggle(true);}
function notebook(q){
 const prompts=q.filter(x=>!x.done).map(x=>x.prompt);
 const code=[
  '!pip install -q diffusers transformers accelerate safetensors',
  'import torch, json, zipfile, os',
  'from diffusers import StableDiffusionXLPipeline',
  'PROMPTS='+JSON.stringify(prompts),
  'pipe=StableDiffusionXLPipeline.from_pretrained("stabilityai/stable-diffusion-xl-base-1.0",torch_dtype=torch.float16,use_safetensors=True).to("cuda")',
  'pipe.enable_attention_slicing(); os.makedirs("/kaggle/working/space-memory",exist_ok=True)',
  'meta=[]',
  'for i,p in enumerate(PROMPTS):',
  '    img=pipe(p,num_inference_steps=28,guidance_scale=7.5,width=1024,height=1024).images[0]',
  '    fn=f"/kaggle/working/space-memory/{i:03d}.jpg"; img.save(fn,quality=92); meta.append({"file":os.path.basename(fn),"prompt":p})',
  'json.dump(meta,open("/kaggle/working/space-memory/prompts.json","w"),ensure_ascii=False,indent=2)',
  'print("Feito:",len(meta),"imagens em /kaggle/working/space-memory — descarrega e importa na Space Memory")'].join('\n');
 return {cells:[{cell_type:'markdown',metadata:{},source:['# Space Memory — fila SDXL Kaggle\n','Accelerator: GPU T4 x2 · Internet: On · Run All']},
  {cell_type:'code',execution_count:null,metadata:{},outputs:[],source:code.split('\n').map(l=>l+'\n')}],
  metadata:{kernelspec:{display_name:'Python 3',language:'python',name:'python3'}},nbformat:4,nbformat_minor:5};
}
function mountKaggle(force){
 const images=$('images');if(!images)return;
 let d=$('v53kaggle');
 if(d&&!force)return;
 if(!d){d=document.createElement('section');d.id='v53kaggle';d.className='card';images.appendChild(d);}
 const q=kaggleQueue(),pend=q.filter(x=>!x.done).length;
 d.innerHTML='<h3>📦 Fila Kaggle SDXL — a nossa</h3>'+
 '<p class="small">GPU grátis ~30h/semana (T4 x2): lotes de dezenas/centenas de imagens para treinar a nossa. Não é instantâneo: exporta o notebook, corre no Kaggle, importa as imagens.</p>'+
 '<p class="small"><b>'+pend+'</b> prompt(s) em fila · '+q.length+' total</p>'+
 '<div style="display:flex;gap:8px;flex-wrap:wrap">'+
 '<input id="v53kprompt" placeholder="prompt para a fila" style="flex:1;min-height:48px;min-width:160px">'+
 '<button type="button" id="v53kadd" class="btn secondary" style="min-height:48px">➕ Fila</button>'+
 '<button type="button" id="v53knb" class="btn" style="min-height:48px">⬇️ Notebook Kaggle</button>'+
 '<label class="btn secondary" style="min-height:48px;display:inline-flex;align-items:center;padding:0 14px">📥 Importar imagens<input id="v53kimp" type="file" accept="image/*" multiple hidden></label></div>'+
 '<p class="small" id="v53kmsg"></p>';
 $('v53kadd').onclick=()=>{const v=$('v53kprompt').value.trim();if(v)addKaggle(v);};
 $('v53knb').onclick=()=>{
  const blob=new Blob([JSON.stringify(notebook(kaggleQueue()),null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='space-memory-kaggle-sdxl.ipynb';a.click();
  $('v53kmsg').textContent='Notebook descarregado. Kaggle → New Notebook → Import → GPU T4 x2 → Run All.';};
 $('v53kimp').onchange=e=>{
  const files=[...e.target.files];let n=0;
  files.forEach((f,i)=>{const fr=new FileReader();fr.onload=()=>{
    if(window.__smAddToLibrary)window.__smAddToLibrary(fr.result,q[i]?q[i].prompt:f.name,'Kaggle SDXL (nossa)');
    if(++n===files.length){const qq=kaggleQueue();qq.forEach(x=>x.done=true);save('sm_kaggle_queue',qq);
     $('v53kmsg').textContent='✅ '+n+' imagem(ns) importadas para a galeria.';mountKaggle(true);}};
   fr.readAsDataURL(f);});};
}
function boot(){mountKeys();mountKaggle(false);
 document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v53')el.textContent='· v53';});}
boot();setInterval(boot,3000);
try{const L=load('sm_learnings',[]);
 if(!L.some(x=>(x.text||x).includes('v53 imagem >20'))){
  L.push({kind:'correcao',text:'v53 imagem >20/dia: OVH SDXL gratis sem chave 2/min lento ate 2027-02-10; Cloudflare eco Lightning beta ~0 neurons; Stability 25 creditos uma vez; Novita voucher variavel; Together/Replicate/fal/Segmind/OpenRouter-imagem sem free tier real; Leonardo/Ideogram/Recraft web gratis nao e API; Kaggle SDXL ~30h GPU/semana lotes para treinar a nossa; chaves visiveis Definições/Imagens so no aparelho.'});
  save('sm_learnings',L.slice(-60));}}catch(e){}
})();
