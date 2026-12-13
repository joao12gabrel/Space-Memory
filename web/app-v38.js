/* Space Memory v38: Render cold start sem parecer carregamento infinito.
   Pré-aquece o servidor ao abrir (sem bloquear), chat responde pela
   rota direta em corrida e o Render aprende em fundo. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let waking=false;
async function prewarm(){
  if(waking) return; waking=true;
  const cfg=load('sm_providers',{});
  const base=String(cfg.apiUrl||'https://space-memory-api.onrender.com').replace(/\/$/,'');
  const st=$('status');
  const slow=setTimeout(()=>{ if(st) st.textContent='⏳ A acordar o servidor… a app responde já pela rota direta.'; },3000);
  try{
    const ctl=new AbortController(); const to=setTimeout(()=>ctl.abort(),50000);
    const r=await fetch(base+'/health',{signal:ctl.signal}); clearTimeout(to);
    if(r.ok && st) st.textContent='IA ligada · servidor acordado · v38';
  }catch(e){
    if(st) st.textContent='IA ligada · rota direta (servidor a acordar em fundo) · v38';
  }finally{ clearTimeout(slow); waking=false; }
}
setTimeout(prewarm,600);
document.addEventListener('visibilitychange',()=>{ if(!document.hidden) prewarm(); });
document.querySelectorAll('.small').forEach(el=>{if(/· v\d+$/.test(el.textContent.trim()))el.textContent='· v38';});
try{
  const L=load('sm_learnings',[]);
  if(!L.some(x=>(x.text||x).includes('cold start Render'))){
    L.push({kind:'sistema',text:'cold start Render ~38s: nunca bloquear chat; rota direta responde em corrida, servidor acorda e aprende em fundo, progresso visivel a acordar o servidor.'});
    save('sm_learnings',L.slice(-60));
  }
}catch(e){}
window.__smPrewarm=prewarm;
})();
