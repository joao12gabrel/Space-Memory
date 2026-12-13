/* Space Memory v31 — par principal: Llama (Groq) + NVIDIA.
   Llama 3.3 70B via Groq = chat rápido principal.
   NVIDIA NIM = segundo cérebro forte (planeamento/visão/reserva).
   Nemotron 3 Ultra free (OpenRouter) reforça o lado NVIDIA.
   Restantes APIs = reservas automáticas. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
new MutationObserver(()=>{
  const sheet=$('settingsSheet');if(!sheet||$('v31pair'))return;
  const cfg=load('sm_providers',{});
  const card=document.createElement('div');card.id='v31pair';card.className='card';
  card.style.cssText='border:2px solid var(--lime)';
  card.innerHTML='<h3>⭐ Par principal: Llama + NVIDIA</h3>'+
   '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'+
   '<div style="background:#16240a;border-radius:14px;padding:10px"><b>🦙 Llama 3.3 70B</b><p class="small">via Groq — chat rápido principal, responde já.</p><p class="small">'+(cfg.groqKey?'🟢 chave guardada':'⚪ sem chave')+'</p></div>'+
   '<div style="background:#101a08;border-radius:14px;padding:10px"><b>🟢 NVIDIA</b><p class="small">NIM + Nemotron 3 Ultra — segundo cérebro: planeia, raciocina, visão e reserva forte.</p><p class="small">'+(cfg.nvidiaKey?'🟢 NIM guardada':cfg.openrouterKey?'🟢 Nemotron via OpenRouter':'⚪ cola chave NVIDIA ou OpenRouter')+'</p></div></div>'+
   '<p class="small">Um responde rápido, o outro pensa fundo e faz muitas coisas. Se um falhar ou bater no limite, o outro assume; Cerebras, SambaNova, Mistral, Gemini, Hugging Face e Together ficam como reservas.</p>';
  sheet.prepend(card);
}).observe(document.body,{childList:true,subtree:true});
const lessons=load('sm_lessons',[]);
if(!lessons.some(l=>l.src==='v31')){
  lessons.push({t:'Par principal: Llama Groq rápido p/ chat; NVIDIA/Nemotron p/ planeamento e tarefas fundas; restantes APIs reservas.',at:Date.now(),src:'v31'});
  save('sm_lessons',lessons.slice(-80));
}
document.querySelectorAll('.small').forEach(el=>{if(/· v\d+$/.test(el.textContent.trim()))el.textContent='· v31';});
})();
