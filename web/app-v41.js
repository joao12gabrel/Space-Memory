/* Space Memory v41: olho IA, pesquisa com fontes, referências de vídeo
   e teste Gemini imagem. Sem iframe AI Studio: bloqueado/instável e
   não é API; usamos rotas reais e dizemos os limites. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function lesson(text,source){
  const L=load('sm_learnings',[]);L.push({kind:'olho-pesquisa-video',text:String(text).slice(0,900),source:source||'',at:new Date().toISOString()});save('sm_learnings',L.slice(-80));
  const H=load('sm_harness_lessons',[]);H.unshift({text:String(text).slice(0,500),source:source||'v41',at:new Date().toISOString()});save('sm_harness_lessons',H.slice(0,80));
}
async function dataUrlFromFile(file){return await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file);});}
async function toDataUrl(url){
  if(String(url).startsWith('data:'))return url;
  const r=await fetch(url);if(!r.ok)throw new Error('imagem '+r.status);
  const b=await r.blob();return await dataUrlFromFile(b);
}
function splitDataUrl(u){const m=String(u).match(/^data:([^;]+);base64,(.+)$/);if(!m)throw new Error('formato imagem');return{mime:m[1],data:m[2]};}
async function geminiVision(dataUrl,prompt){
  const cfg=load('sm_providers',{});if(!cfg.geminiKey)throw new Error('sem chave Gemini');
  const img=splitDataUrl(dataUrl);
  const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',{
    method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':cfg.geminiKey},
    body:JSON.stringify({contents:[{parts:[{text:prompt},{inline_data:{mime_type:img.mime,data:img.data}}]}]})});
  if(!r.ok)throw new Error('Gemini visão '+r.status);
  const j=await r.json();const parts=(((j.candidates||[])[0]||{}).content||{}).parts||[];
  const text=parts.map(p=>p.text||'').join(' ').trim();if(!text)throw new Error('Gemini visão vazio');
  return{text,model:'Gemini visão (chave grátis)'};
}
async function hfVision(dataUrl,prompt){
  const cfg=load('sm_providers',{});if(!cfg.hfKey)throw new Error('sem token HF');
  const r=await fetch('https://router.huggingface.co/v1/chat/completions',{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+cfg.hfKey},
    body:JSON.stringify({model:'Qwen/Qwen2.5-VL-72B-Instruct',messages:[{role:'user',content:[{type:'text',text:prompt},{type:'image_url',image_url:{url:dataUrl}}]}]})});
  if(!r.ok)throw new Error('HF visão '+r.status);
  const j=await r.json();const text=j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content;
  if(!text)throw new Error('HF visão vazio');return{text:String(text).trim(),model:'Hugging Face visão'};
}
function localStats(dataUrl){
  return new Promise(res=>{
    const img=new Image();img.onload=()=>{
      try{const c=document.createElement('canvas');c.width=64;c.height=64;const x=c.getContext('2d');x.drawImage(img,0,0,64,64);
      const d=x.getImageData(0,0,64,64).data;let r=0,g=0,b=0,n=0;
      for(let i=0;i<d.length;i+=16){r+=d[i];g+=d[i+1];b+=d[i+2];n++;}
      r=Math.round(r/n);g=Math.round(g/n);b=Math.round(b/n);
      const tone=(r+g+b)/3>170?'clara':(r+g+b)/3<80?'escura':'média';
      res({text:'Análise local: imagem '+img.width+'×'+img.height+', luz '+tone+', cor média RGB('+r+','+g+','+b+'). Para objetos/contexto a sério, cola chave Gemini grátis ou usa Identificar objetos (COCO) no editor.',model:'local'});}
      catch(e){res({text:'Análise local limitada neste browser. Usa Identificar objetos (COCO) no editor ou chave Gemini grátis.',model:'local'});}
    };img.onerror=()=>res({text:'Não consegui abrir a imagem para análise local.',model:'local'});img.src=dataUrl;
  });
}
async function analyseImage(url,label){
  const prompt='Analisa esta imagem em português europeu, curto e útil para aprender estilo: o que se vê, objetos/pessoas, cores/luz, composição, pontos fortes, pontos a melhorar e uma lição reutilizável. Não inventes texto que não se lê.';
  const dataUrl=await toDataUrl(url);
  const tries=[()=>geminiVision(dataUrl,prompt),()=>hfVision(dataUrl,prompt)];
  for(const t of tries){try{const out=await t();lesson('Olho IA ('+(label||'imagem')+', '+out.model+'): '+out.text,out.model);return out;}catch(e){}}
  const out=await localStats(dataUrl);lesson('Olho IA local ('+(label||'imagem')+'): '+out.text,'local');return out;
}
window.__smAnalyseImage=analyseImage;
async function geminiImageTest(prompt){
  const cfg=load('sm_providers',{});
  if(!cfg.geminiKey)throw new Error('cola primeiro a chave Gemini grátis nas Definições');
  const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent',{
    method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':cfg.geminiKey},
    body:JSON.stringify({contents:[{parts:[{text:prompt}]}]})});
  if(r.status===429)throw new Error('Gemini imagem respondeu 429: a API de imagem não tem quota free tier neste projeto. Não é erro teu; usa Cloudflare/HF ou stickman/programada.');
  if(!r.ok)throw new Error('Gemini imagem '+r.status);
  const j=await r.json();const parts=(((j.candidates||[])[0]||{}).content||{}).parts||[];
  const inline=parts.find(p=>p.inlineData&&p.inlineData.data);
  if(!inline)throw new Error('Gemini não devolveu imagem');
  return 'data:'+(inline.inlineData.mimeType||'image/png')+';base64,'+inline.inlineData.data;
}
window.__smGeminiImageTest=geminiImageTest;
function panel(){
  const images=$('images');if(!images||$('v41eye'))return;
  const d=document.createElement('details');d.id='v41eye';d.className='card';
  d.innerHTML='<summary style="min-height:48px;display:flex;align-items:center;cursor:pointer;font-weight:850">👁️ Olho IA + pesquisa + referências de vídeo</summary>'+
  '<p class="small">Analisa imagem enviada/gerada e guarda lições. Gemini visão com a tua chave grátis; reserva Hugging Face/local COCO no editor.</p>'+
  '<label>Enviar imagem para analisar</label><input type="file" id="v41file" accept="image/*">'+
  '<div class="actions"><button class="btn" id="v41analyseFile">👁️ Analisar enviada</button><button class="btn secondary" id="v41analyseModal">Analisar imagem aberta</button></div>'+
  '<p class="small" id="v41eyeOut" aria-live="polite"></p>'+
  '<hr><label>Pesquisa na internet com fontes</label><input id="v41query" placeholder="Ex.: como fazer stickman viral">'+
  '<button class="btn secondary" id="v41research" style="width:100%;min-height:48px">🔎 Pesquisar e aprender</button><div class="small" id="v41researchOut"></div>'+
  '<hr><label>Aprender com vídeo público (link + tema)</label><input id="v41videoUrl" placeholder="https://youtube.com/shorts/..."><input id="v41videoTheme" placeholder="Tema: stickman viral">'+
  '<button class="btn secondary" id="v41videoAdd" style="width:100%;min-height:48px">📚 Guardar referência e aprender contexto/estilo</button>'+
  '<p class="small" id="v41videoOut">Só metadados públicos e miniatura; sem descarregar nem gerar vídeo. Estudo profundo de frames/legendas fica para worker/Kaggle.</p>'+
  '<hr><button class="btn secondary" id="v41geminiTest" style="width:100%;min-height:48px">🧪 Testar Gemini imagem (pode dar 429 sem free tier)</button>'+
  '<p class="small">Teste explícito com a tua chave. Se o projeto não tiver quota de imagem, dizemos a verdade e não fingimos.</p>';
  images.appendChild(d);
  const out=$('v41eyeOut');
  $('v41analyseFile').onclick=async()=>{
    const f=$('v41file').files[0];if(!f){out.textContent='Escolhe uma imagem primeiro.';return;}
    out.textContent='👁️ A analisar…';
    try{const url=await dataUrlFromFile(f);const r=await analyseImage(url,f.name);out.textContent='✅ '+r.model+': '+r.text;}
    catch(e){out.textContent='😕 '+e.message;}
  };
  $('v41analyseModal').onclick=async()=>{
    const img=$('modalImg');if(!img||!img.src){out.textContent='Abre uma imagem da galeria primeiro.';return;}
    out.textContent='👁️ A analisar imagem aberta…';
    try{const r=await analyseImage(img.src,($('modalCap')||{}).textContent||'galeria');out.textContent='✅ '+r.model+': '+r.text;}
    catch(e){out.textContent='😕 '+e.message;}
  };
  $('v41research').onclick=async()=>{
    const q=$('v41query').value.trim(),box=$('v41researchOut');if(!q){box.textContent='Escreve o tema.';return;}
    box.textContent='🔎 A pesquisar…';
    try{const r=await window.__smSearchWeb(q);
      box.innerHTML=esc(r.text||r.answer||'Sem fontes fiáveis.').replace(/\n/g,'<br>')+
      (r.sources&&r.sources.length?'<br><b>Fontes:</b><br>'+r.sources.map(s=>'<a target="_blank" rel="noopener" href="'+esc(s.url)+'">'+esc(s.title)+'</a>').join('<br>'):'');
      lesson('Pesquisa com fontes “'+q+'”: '+String(r.text||'').slice(0,600),'pesquisa');
    }catch(e){box.textContent='😕 Pesquisa indisponível agora.';}
  };
  $('v41videoAdd').onclick=async()=>{
    const url=$('v41videoUrl').value.trim(),theme=$('v41videoTheme').value.trim(),box=$('v41videoOut');
    if(!/^https?:\/\//.test(url)){box.textContent='Cola um link válido.';return;}
    box.textContent='📚 A buscar dados públicos…';
    let meta={title:'',author:'',thumbnail:''};
    const eps=[];
    if(/youtube\.com|youtu\.be/i.test(url))eps.push('https://www.youtube.com/oembed?url='+encodeURIComponent(url)+'&format=json');
    eps.push('https://noembed.com/embed?url='+encodeURIComponent(url));
    for(const ep of eps){try{const r=await fetch(ep);if(r.ok){const j=await r.json();meta={title:j.title||'',author:j.author_name||'',thumbnail:j.thumbnail_url||''};break;}}catch(e){}}
    const id=(url.match(/(?:youtube\.com\/(?:watch\?[^#]*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/)||[])[1];
    if(!meta.thumbnail&&id)meta.thumbnail='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';
    const refs=load('sm_references',[]);
    if(!refs.some(r=>r.url===url))refs.push({url,title:meta.title,author:meta.author,thumbnail:meta.thumbnail,theme,notes:'',status:'na fila para estudar',added:new Date().toISOString()});
    save('sm_references',refs.slice(-500));
    let eye='';
    if(meta.thumbnail){try{const r=await analyseImage(meta.thumbnail,'miniatura vídeo '+(meta.title||url));eye=' Olho na miniatura: '+r.text;}catch(e){}}
    lesson('Referência vídeo '+(theme?'['+theme+'] ':'')+(meta.title||url)+(meta.author?' por '+meta.author:'')+'. Contexto/estilo a estudar: gancho, ritmo, enquadramento e legenda.'+eye,url);
    box.innerHTML='✅ Referência guardada'+(meta.title?': <b>'+esc(meta.title)+'</b>':'')+(meta.thumbnail?'<br><img src="'+esc(meta.thumbnail)+'" alt="" style="width:100%;border-radius:14px;margin-top:8px">':'')+'<br>'+esc(eye||'Lição de contexto/estilo guardada.');
  };
  $('v41geminiTest').onclick=async()=>{
    const prompt=(($('libPrompt')||{}).value||'').trim()||'um gato astronauta em Lisboa, cartoon';
    out.textContent='🧪 A testar Gemini imagem…';
    try{const url=await geminiImageTest(prompt);
      if(window.__smAddToLibrary)window.__smAddToLibrary(url,prompt,'Gemini imagem teste');
      out.textContent='✅ Gemini imagem funcionou e ficou na galeria.';
    }catch(e){out.textContent='ℹ️ '+e.message;}
  };
}
panel();
let queued=false;
new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;panel();});})
 .observe(document.body,{childList:true,subtree:true});
document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v51')el.textContent!== '· v51' && (el.textContent='· v51');});
try{lesson('v41: olho IA Gemini visao/HF/local, pesquisa com fontes, referencias video publicas com miniatura/contexto/estilo, teste Gemini imagem explicito sem iframe AI Studio.','v41');}catch(e){}
})();
