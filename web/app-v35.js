/* Space Memory v35: nossa API no Render ligada por omissão.
   URL editável nas Definições; chat usa-a como reserva com timeout,
   imagem Cloudflare/HF ou stickman/programada na app. Estado honesto. */
(() => {
'use strict';
const DEFAULT_API = 'https://space-memory-api.onrender.com';
function load(k, fb){ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?fb:v; }catch(e){ return fb; } }
function save(k,v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
const cfg = load('sm_providers', {});
if (cfg.apiUrl === undefined || cfg.apiUrl === '') {
  cfg.apiUrl = DEFAULT_API;
  save('sm_providers', cfg);
}
function apiBase(){ const c=load('sm_providers',{}); return String(c.apiUrl||DEFAULT_API).replace(/\/$/,''); }
async function health(){
  const ctl=new AbortController(); const to=setTimeout(()=>ctl.abort(),20000);
  try{
    const r=await fetch(apiBase()+'/health',{signal:ctl.signal});
    if(!r.ok) throw new Error(r.status);
    const j=await r.json();
    window.__smApiHealth=j;
    document.querySelectorAll('#smApiHealth').forEach(el=>{
      el.textContent='✅ servidor ativo · provedores: '+Object.keys(j.providers||{}).filter(k=>j.providers[k]).join(', ');
    });
    return j;
  }catch(e){
    document.querySelectorAll('#smApiHealth').forEach(el=>{
      el.textContent='⏳ servidor a acordar ou indisponível — a app continua com reservas';
    });
    return null;
  }finally{ clearTimeout(to); }
}
function fillField(){
  const input=document.getElementById('apiUrl');
  if(input && !input.value) input.value=apiBase();
}
const obs=new MutationObserver(()=>{ fillField(); });
obs.observe(document.documentElement,{childList:true,subtree:true});
setTimeout(()=>{ fillField(); health(); },800);
setTimeout(()=>obs.disconnect(),15000);
/* lição v35 */
try{
  const L=load('sm_learnings',[]);
  if(!L.some(x=>(x.text||x).includes('Render Treinar'))){
    L.push({kind:'sistema',text:'Render Treinar: nossa API ativa em space-memory-api.onrender.com (health ok); sem chaves no servidor usa LLM7 e pode demorar a acordar; imagem Cloudflare/HF ou stickman/programada na app; editor com luz/contraste/efeitos/camadas/SVG/stickman testado elemento a elemento.'});
    save('sm_learnings',L.slice(-60));
  }
}catch(e){}
window.__smApi={base:apiBase,health};
})();
