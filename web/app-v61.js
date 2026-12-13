/* v61: Awesome Free Models estudado — Kavel reserva grátis honesta,
   Z-Image/ERNIE Apache-2.0 para Kaggle. Sem Pollinations/FLUX/Puter/NVIDIA. */
(()=>{'use strict';window.__SM_VERSION='v61';
const $=id=>document.getElementById(id);
function version(){document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v61')el.textContent='· v61';});
 const st=$('status');if(st&&/v\d+/.test(st.textContent)&&!st.textContent.includes('v61'))st.textContent=st.textContent.replace(/v\d+/g,'v61');}
function card(){version();const host=$('settingsSheet');if(!host||$('v61free'))return;
 const d=document.createElement('div');d.id='v61free';d.className='card';
 d.innerHTML='<h3>🆓 Awesome Free Models — estudado</h3><p class="small">Lista CC0 verificada. Útil novo: <strong>Kavel</strong> grátis sem chave, mas só cerca de 2–6 imagens/dia por IP, fila longa, marca de água e sem uso comercial — reserva, não principal. OVH/Cloudflare Eco continuam principais.</p><p class="small"><strong>Z-Image-Turbo</strong> e <strong>ERNIE-Image-Turbo</strong>: Apache-2.0, cabem quantizados na T4 do Kaggle para lotes de treino. Pollinations/FLUX continuam fora por ordem tua.</p>';
 host.appendChild(d);}
card();setInterval(card,4000);
try{const L=JSON.parse(localStorage.getItem('sm_learnings')||'[]');
 if(!L.some(x=>(x.text||x).includes('v61 awesome'))){L.push({kind:'regra',text:'v61 awesome free models: Kavel reserva gratis sem chave 2-6/dia watermark sem comercial; Z-Image-Turbo e ERNIE-Image-Turbo Apache-2.0 Kaggle T4 quantizados; OVH/Cloudflare Eco principais.'});
 localStorage.setItem('sm_learnings',JSON.stringify(L.slice(-60)));}}catch(e){}
})();
