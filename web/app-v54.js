/* v54: Meta Muse Image opcional, teto duro 2€, grátis primeiro.
   $0.01/imagem => 200 imagens no teto. Contador local + servidor recusa
   acima do teto. Confirmação antes de cada gasto. Etiqueta de versão única. */
(()=>{'use strict';
window.__SM_VERSION='v54';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
function budget(){const b=load('sm_meta_budget',{spentCents:0,capCents:200,enabled:false});
 b.capCents=Math.min(200,Math.max(0,+b.capCents||200));b.spentCents=Math.max(0,+b.spentCents||0);return b;}
function toast(html,ms){let t=$('smToast47');if(!t)return;
 t.innerHTML=html;t.style.display='block';clearTimeout(t._h);
 if(ms!==0)t._h=setTimeout(()=>t.style.display='none',ms||12000);}
function versionGuard(){
 document.querySelectorAll('#statusBtn .small').forEach(el=>{
  if(el.textContent!=='· '+window.__SM_VERSION)el.textContent='· '+window.__SM_VERSION;});
 const st=$('status');
 if(st&&/v\d+/.test(st.textContent)){const nv=st.textContent.replace(/v\d+/g,window.__SM_VERSION);
  if(nv!==st.textContent)st.textContent=nv;}
}
function metaCard(){
 const cfg=load('sm_providers',{}),b=budget();
 const d=document.createElement('section');d.id='v54meta';d.className='card';
 d.innerHTML='<h3>🖼️ Meta Muse Image — opcional, máx. 2€</h3>'+
 '<p class="small">Qualidade Meta a <b>$0.01/imagem</b> (~1 cêntimo). Teto duro <b>2,00€ ≈ 200 imagens</b>: '+
 'a app pára antes de passar e pede confirmação a cada gasto. <b>Rotas grátis primeiro</b> (OVH/Cloudflare eco); '+
 'Meta só entra se ligares abaixo e as grátis falharem.</p>'+
 '<p class="small"><b>Gasto registado: '+(b.spentCents/100).toFixed(2).replace('.',',')+'€ / '+
 (b.capCents/100).toFixed(2).replace('.',',')+'€</b> · restam ~'+Math.max(0,b.capCents-b.spentCents)+' imagens</p>'+
 '<label style="display:block;margin:10px 0">Meta Model API Key '+(cfg.metaKey?'✅':'⚪')+
 '<input id="v54metaKey" type="password" autocomplete="off" placeholder="LLM_… cola aqui (nunca no chat)" value="'+
 esc(cfg.metaKey||'')+'" style="width:100%;min-height:48px"></label>'+
 '<label style="display:flex;gap:10px;align-items:center;min-height:48px">'+
 '<input id="v54metaOn" type="checkbox" '+(b.enabled?'checked':'')+' style="width:24px;height:24px">'+
 'Usar Meta quando as rotas grátis falharem (confirmo cada 1 cêntimo)</label>'+
 '<label style="display:block;margin:8px 0">Teto (€, máx. 2)<input id="v54metaCap" type="number" min="0" max="2" step="0.5" value="'+
 (b.capCents/100)+'" style="width:100%;min-height:48px"></label>'+
 '<button type="button" id="v54metaSave" class="btn" style="min-height:48px">💾 Guardar Meta</button> '+
 '<button type="button" id="v54metaReset" class="btn secondary" style="min-height:48px">↺ Repor contador</button>'+
 '<p class="small" id="v54metaMsg"></p>'+
 '<p class="small"><b>Criar a chave (tu, 2 min):</b> 1) Abre <a href="https://dev.meta.ai" target="_blank" rel="noopener">dev.meta.ai</a> '+
 'e entra com a tua conta Meta. 2) Dashboard → API Keys → Create key. 3) Billing/pagamento: adiciona método e, se der, '+
 'limite de gasto 2€ também lá. 4) Cola a chave aqui em cima e guarda. <b>Nunca envies a chave no chat.</b> '+
 'Disponibilidade por país pode variar; se a Meta recusar, as rotas grátis continuam.</p>';
 d.querySelector('#v54metaSave').onclick=()=>{
  const c=load('sm_providers',{}),v=$('v54metaKey').value.trim();
  if(v)c.metaKey=v;else delete c.metaKey;save('sm_providers',c);
  const cap=Math.min(200,Math.round((parseFloat($('v54metaCap').value)||2)*100));
  save('sm_meta_budget',{...budget(),capCents:cap,enabled:$('v54metaOn').checked});
  $('v54metaMsg').textContent='✅ Guardado neste aparelho. Teto '+(cap/100).toFixed(2)+'€.';
  document.querySelectorAll('#v54meta').forEach(x=>x.replaceWith(metaCard()));};
 d.querySelector('#v54metaReset').onclick=()=>{
  if(!confirm('Repor contador Meta a 0? Só faz isto se confirmaste o gasto real na Meta.'))return;
  save('sm_meta_budget',{...budget(),spentCents:0});
  document.querySelectorAll('#v54meta').forEach(x=>x.replaceWith(metaCard()));};
 return d;
}
function mount(){
 const images=$('images');
 if(images&&!images.querySelector('#v54meta'))images.prepend(metaCard());
 versionGuard();
}
/* envolve o gerador v53: grátis primeiro; Meta só após falha + confirmação */
const prev=window.__smGenerateImage;
async function generate54(prompt,seed){
 try{const u=await prev(prompt,seed);
  if(window.__smFailedGenUrls&&window.__smFailedGenUrls.has(u))throw new Error('rotas grátis falharam');
  return u;}
 catch(e){
  const cfg=load('sm_providers',{}),b=budget();
  if(!cfg.metaKey||!b.enabled)throw e;
  if(b.spentCents+1>b.capCents){
   toast('🛑 <b>Teto Meta atingido</b> ('+(b.spentCents/100).toFixed(2)+'€/'+(b.capCents/100).toFixed(2)+
    '€). Não gasto mais. Rotas grátis/Kaggle continuam.',0);throw e;}
  if(!confirm('Rotas grátis falharam. Gerar com Meta Muse Image por $0.01 (~1 cêntimo)?\nGasto: '+
    (b.spentCents/100).toFixed(2)+'€ de '+(b.capCents/100).toFixed(2)+'€ (restam ~'+(b.capCents-b.spentCents)+' imagens).'))
   throw e;
  const base=(cfg.ownApiUrl||cfg.apiUrl||'https://space-memory-api.onrender.com').replace(/\/+$/,'');
  toast('🎨 Meta Muse Image…',0);
  const r=await fetch(base+'/image',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({prompt,ovh:false,useMeta:true,metaKey:cfg.metaKey,
    metaSpentCents:b.spentCents,metaCapCents:b.capCents})});
  if(!r.ok)throw new Error('Meta via nossa API '+r.status+' '+(await r.text()).slice(0,300));
  const j=await r.json();
  if(!j.url)throw new Error('Meta: sem imagem');
  save('sm_meta_budget',{...budget(),spentCents:(j.metaSpentCents!=null?j.metaSpentCents:b.spentCents+1)});
  toast('✅ Meta Muse Image criada. Gasto: '+(((j.metaSpentCents||b.spentCents+1))/100).toFixed(2)+'€/'+
   (b.capCents/100).toFixed(2)+'€');
  document.querySelectorAll('#v54meta').forEach(x=>x.replaceWith(metaCard()));
  return j.url;
 }
}
generate54.__v54=true;window.__smGenerateImage=generate54;
mount();setInterval(mount,3000);
try{const L=load('sm_learnings',[]);
 if(!L.some(x=>(x.text||x).includes('v54 Meta teto'))){
  L.push({kind:'regra',text:'v54 Meta teto: Joao aprovou Meta Muse Image max 2 euros; $0.01/img ~200 imagens; gratis primeiro, Meta opcional com confirmacao por gasto, contador local e servidor recusa acima do teto; chave criada por ele em dev.meta.ai, nunca no chat; etiqueta versao unica v54, scripts antigos sem setters de versao.'});
  save('sm_learnings',L.slice(-60));}}catch(e){}
})();
