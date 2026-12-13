/* Space Memory v39: Definições simples.
   Principal: Automático = Groq Llama + OpenRouter Nemotron.
   NVIDIA só reserva opcional via Render (chave no servidor, um dia);
   Ollama só PC opcional. Sem avisos assustadores nem cartões repetidos. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
/* Migração sem tocar nas chaves */
try{
  const c=load('sm_providers',{});
  const ollamaReady=localStorage.getItem('sm_ollama_detected')==='1';
  if(c.provider==='nvidia'||(c.provider==='ollama'&&!ollamaReady)){
    c.provider=''; save('sm_providers',c);
    localStorage.setItem('sm_provider_migrated_v39','1');
  }
}catch(e){}
const css=document.createElement('style');
css.textContent='#v29card,#v31pair,#v32meta{display:none!important}'+
 '.v39details{margin:10px 0;border:1px solid var(--line);border-radius:16px;padding:4px 12px}'+
 '.v39details>summary{min-height:48px;display:flex;align-items:center;cursor:pointer;font-weight:750}'+
 '.v39details .card{border:0!important;margin:0;padding:4px 0}';
document.head.appendChild(css);
function wrap(id,label){
  const el=$(id); if(!el||(el.parentElement&&el.parentElement.classList.contains('v39details'))) return;
  el.dataset.v39wrapped='1';
  const d=document.createElement('details'); d.className='v39details';
  const sm=document.createElement('summary'); sm.textContent=label;
  el.parentNode.insertBefore(d,el); d.appendChild(sm); d.appendChild(el);
}
function clean(){
  document.querySelectorAll('.v39details').forEach(d=>{if(!d.querySelector('.card'))d.remove();});
  /* cartões antigos repetidos/promocionais fora */
  /* escondidos por CSS: remover faria os observers antigos reinserir em ciclo */
  wrap('v30apis','Opcional: mais APIs de reserva');
  wrap('v33img','Imagem: Cloudflare (opcional)');
  wrap('v36imgKeys','Imagem: estado das chaves');
  wrap('v37guide','Guia de APIs (simples)');
  const guide=$('v37guide');
  if(guide&&!guide.dataset.v39){
    guide.dataset.v39='1';
    guide.innerHTML='<h3>🔑 APIs — o essencial</h3>'+
    '<p class="small"><b>Principal:</b> Automático = <b>Groq Llama</b> primeiro, <b>OpenRouter Nemotron</b> de reserva. É só isto que precisas no telemóvel.</p>'+
    '<p class="small"><b>Groq:</b> console.groq.com → API Keys. <b>OpenRouter:</b> openrouter.ai → Keys. Cola cada chave no campo com o mesmo nome e toca Testar. Ficam só neste aparelho; nunca as envies no chat.</p>'+
    '<p class="small"><b>Opcional:</b> Gemini/Cloudflare/Hugging Face para imagem. NVIDIA só entra um dia como reserva pela nossa API no Render, com chave no servidor — sem avisos nem bloqueios no telemóvel. Ollama só num PC.</p>'+
    '<p class="small"><b>Render:</b> space-memory-api → Environment. Nomes: <code>GROQ_API_KEY</code>, <code>OPENROUTER_API_KEY</code>, <code>GEMINI_API_KEY</code>. Confirmar em space-memory-api.onrender.com/health.</p>';
  }
  const img=$('v36imgKeys');
  if(img&&!img.dataset.v39){
    img.dataset.v39='1';
    const cfg=load('sm_providers',{});
    const st=ok=>ok?'✅ chave guardada':'⚪ sem chave';
    img.innerHTML='<h3>🎨 Imagem — chaves grátis</h3><p class="small">Gemini imagem '+st(!!cfg.geminiKey)+' · Cloudflare Leonardo '+st(!!(cfg.cfAccount&&cfg.cfToken))+' · Hugging Face SDXL '+st(!!cfg.hfKey)+'.</p>'+
    '<p class="small">Sem chave, arte programada, stickman e SVG funcionam sempre no Android.</p>';
  }
  const sel=$('provSel');
  if(sel){
    [...sel.options].forEach(o=>{ if(o.value==='nvidia') o.remove(); });
    const auto=[...sel.options].find(o=>o.value==='');
    if(auto) auto.textContent='Automático (Groq principal + Nemotron reserva)';
    const cfg=load('sm_providers',{});
    if(!cfg.provider) sel.value='';
    if(sel.value==='ollama'&&localStorage.getItem('sm_ollama_detected')!=='1') sel.value='';
  }
  const out=$('testOut');
  if(out&&/NVIDIA|CORS/.test(out.textContent)) out.textContent='';
  document.querySelectorAll('.small').forEach(el=>{if(/· v\d+$/.test(el.textContent.trim()))el.textContent='· v39';});
}
clean();
let queued=false;
new MutationObserver(()=>{
  if(queued) return; queued=true;
  requestAnimationFrame(()=>{queued=false; clean();});
}).observe(document.body,{childList:true,subtree:true});
const st=$('status'); if(st) st.textContent=st.textContent.replace(/v\d+/,'v39');
try{
  const L=load('sm_learnings',[]);
  if(!L.some(x=>(x.text||x).includes('v39 simples'))){
    L.push({kind:'direcao',text:'v39 simples: principal Automatico Groq Llama + OpenRouter Nemotron; NVIDIA so reserva opcional via Render com chave no servidor, sem aviso/bloqueio; Ollama so PC opcional recolhido; Definicoes limpas.'});
    save('sm_learnings',L.slice(-60));
  }
}catch(e){}
window.__smCleanSettingsV39=clean;
})();
