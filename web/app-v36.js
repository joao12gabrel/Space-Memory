/* Space Memory v36: foco imagem + conversa normal.
   Sem aba Vídeo, sem geradores removidos. Imagem: Gemini direto,
   NVIDIA SD3.5, Cloudflare Leonardo, HF SDXL (chaves grátis do
   utilizador) + arte programada/stickman/SVG sempre. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function removeVideoUI(){
  document.querySelectorAll('nav button[data-tab="video"]').forEach(b=>b.remove());
  const panel=$('video'); if(panel) panel.remove();
  const nav=document.querySelector('nav'); if(nav) nav.style.gridTemplateColumns='1fr 1fr';
  if(document.body.dataset.tab==='video'){
    document.body.dataset.tab='chat';
    document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
    const chat=$('chat'); if(chat) chat.classList.add('active');
    const btn=document.querySelector('nav button[data-tab="chat"]'); if(btn) btn.classList.add('active');
  }
}
removeVideoUI();
const obs=new MutationObserver(()=>removeVideoUI());
obs.observe(document.documentElement,{childList:true,subtree:true});
setTimeout(()=>obs.disconnect(),12000);
/* cartão chaves imagem nas Definições */
function injectKeys(){
  const body=$('sheetBody'); if(!body||$('v36imgKeys')) return;
  const cfg=load('sm_providers',{});
  const card=document.createElement('div');
  card.id='v36imgKeys'; card.className='card'; card.style.cssText='border:2px solid var(--lime)';
  const st=(ok)=>ok?'✅ chave guardada':'⚪ sem chave';
  card.innerHTML='<h3>🎨 Imagem — chaves grátis</h3>'+
   '<p class="small">Foco: <b>imagem + conversa</b>. Geradores: Gemini imagem '+st(!!cfg.geminiKey)+' · NVIDIA SD3.5 '+st(!!cfg.nvidiaKey)+' · Cloudflare Leonardo '+st(!!(cfg.cfAccount&&cfg.cfToken))+' · Hugging Face SDXL '+st(!!cfg.hfKey)+'.</p>'+
   '<p class="small">Sem nenhuma chave, arte programada, stickman e SVG funcionam sempre no Android. Chaves grátis: aistudio.google.com · build.nvidia.com · dash.cloudflare.com (Workers AI) · huggingface.co/settings/tokens. Ficam só neste aparelho.</p>';
  body.appendChild(card);
}
injectKeys(); setInterval(injectKeys,2000);
document.querySelectorAll('.small').forEach(el=>{if(/· v\d+$/.test(el.textContent.trim()))el.textContent='· v36';});
const st=$('status'); if(st) st.textContent=st.textContent.replace(/v\d+/,'v36');
try{
  const L=load('sm_learnings',[]);
  if(!L.some(x=>(x.text||x).includes('foco imagem + conversa'))){
    L.push({kind:'direcao',text:'foco imagem + conversa normal; sem aba Video; geradores imagem Gemini/NVIDIA/Cloudflare/HF com chave gratis + programada/stickman/SVG; stickman e galeria sao a parte final aprovada.'});
    save('sm_learnings',L.slice(-60));
  }
}catch(e){}
})();
