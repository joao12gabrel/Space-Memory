/* Space Memory v37: guia de APIs nas Definições.
   Quais escolher, onde buscar, onde colar (Render + app).
   Chaves nunca no chat; Joao cola ele próprio. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
function injectGuide(){
  const body=$('sheetBody'); if(!body||$('v37guide')) return;
  const card=document.createElement('div');
  card.id='v37guide'; card.className='card'; card.style.cssText='border:2px solid var(--lime)';
  card.innerHTML='<h3>🔑 Guia de APIs — quais escolher</h3>'+
  '<p class="small"><b>Regra:</b> nunca enviar chaves no chat. Entras na conta, geras a chave e colas tu. Eu guio e verifico.</p>'+
  '<p class="small"><b>1. Groq</b> (chat principal Llama) — console.groq.com → API Keys<br>'+
  '<b>2. NVIDIA</b> (segundo cérebro + imagem SD3.5) — build.nvidia.com → Get API Key<br>'+
  '<b>3. OpenRouter</b> (Nemotron free) — openrouter.ai → Keys<br>'+
  '<b>4. Gemini</b> (chat + imagem) — aistudio.google.com → Get API key<br>'+
  '<b>5. Cloudflare</b> (imagem Leonardo grátis) — dash.cloudflare.com → Workers AI<br>'+
  '<b>6. Hugging Face</b> (imagem SDXL) — huggingface.co/settings/tokens</p>'+
  '<p class="small"><b>Na app:</b> cola cada chave no campo com o mesmo nome aqui nas Definições e toca Testar. Ficam só neste telemóvel.</p>'+
  '<p class="small"><b>No Render:</b> dashboard.render.com → space-memory-api → Environment → Add Environment Variable. Nomes exatos: <code>GROQ_API_KEY</code>, <code>NVIDIA_API_KEY</code>, <code>OPENROUTER_API_KEY</code>, <code>GEMINI_API_KEY</code>, <code>CLOUDFLARE_ACCOUNT_ID</code>, <code>CLOUDFLARE_API_TOKEN</code>, <code>HF_TOKEN</code>. Save Changes e ele faz deploy sozinho.</p>'+
  '<p class="small">Confirmar: space-memory-api.onrender.com/health mostra cada provedor a true quando a chave entra.</p>';
  body.appendChild(card);
}
injectGuide(); setInterval(injectGuide,2000);
document.querySelectorAll('.small').forEach(el=>{if(/· v\d+$/.test(el.textContent.trim()))el.textContent='· v37';});
const st=$('status'); if(st) st.textContent=st.textContent.replace(/v\d+/,'v37');
})();
