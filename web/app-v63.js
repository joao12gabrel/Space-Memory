/* v63: router imagem OVH grátis primeiro, Kavel reserva, Cloudflare depois.
   Quota Cloudflare nunca bloqueia quando OVH/Kavel funcionam. */
(()=>{'use strict';window.__SM_VERSION='v63';
const $=id=>document.getElementById(id);
function version(){document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v63')el.textContent='· v63';});
 const st=$('status');if(st&&/v\d+/.test(st.textContent)&&!st.textContent.includes('v63'))st.textContent=st.textContent.replace(/v\d+/g,'v63');}
version();setInterval(version,4000);
try{const L=JSON.parse(localStorage.getItem('sm_learnings')||'[]');
 const t='v63 colab+router: Google Colab GPU T4 gratis sessoes temporarias segunda fila GPU ao lado Kaggle, guardar fora; router imagem: OVH SDXL gratis sem chave PRIMEIRO, Kavel gratis sem chave reserva (marca agua, ~6/dia/IP), Cloudflare eco so depois; quota Cloudflare nunca bloqueia se OVH/Kavel funcionam; sessao noturna desenho codigo 8 casos OK, pesquisa Wikipedia OK, OVH 429 partilhado e Kavel real OK.';
 if(!L.some(x=>(x.text||x).includes('v63 router'))){L.push({kind:'correcao',text:t});
 localStorage.setItem('sm_learnings',JSON.stringify(L.slice(-60)));}}catch(e){}
})();
