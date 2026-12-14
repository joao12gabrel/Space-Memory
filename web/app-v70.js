/* v70: Kimi K3 streaming estudado. Nao corre no telemovel (1,56 TB SSD,
   26,5 s/token reportados). Aproveitamos o principio MoE: carregar so as
   licoes relevantes (cache de especialistas), resto fica guardado. */
(()=>{'use strict';window.__SM_VERSION='v70';
const $=id=>document.getElementById(id);
function version(){document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v70')el.textContent='· v70';});
 const st=$('status');if(st&&/v\d+/.test(st.textContent)&&!st.textContent.includes('v70'))st.textContent=st.textContent.replace(/v\d+/g,'v70');}
function words(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^a-z0-9]+/).filter(w=>w.length>3);}
/* Cache de especialistas: escolhe as licoes relevantes para o pedido,
   como o MoE escolhe especialistas. Nao apaga nada; so ordena/limita. */
window.__smExpertCache=function(query,limit){
 let all=[];try{all=JSON.parse(localStorage.getItem('sm_harness_lessons')||'[]');}catch(e){}
 const q=new Set(words(query));
 return all.map((l,i)=>{const t=(l&&l.text)||String(l||'');
   const score=words(t).reduce((a,w)=>a+(q.has(w)?1:0),0);
   return {text:t,score:score,recent:all.length-i};})
  .filter(x=>x.text)
  .sort((a,b)=>(b.score-a.score)||(b.recent-a.recent))
  .slice(0,limit||12).map(x=>x.text);};
function card(){version();const host=$('settingsSheet');if(!host||$('v70kimi'))return;
 const sheet=host.querySelector('.sheet')||host;
 const d=document.createElement('details');d.id='v70kimi';d.className='v65sec card';
 d.innerHTML='<summary>🧠 Kimi K3 streaming — estudado</summary><div class="v65body">'+
 '<p class="small">Motor <strong>kimi-k3-in-c</strong> (Apache-2.0) corre o Kimi K3 de 2,78 biliões de parâmetros com ~8,24 GB de RAM, fazendo streaming dos especialistas do SSD. Mas exige <strong>~1,7 TB de SSD</strong> e demora <strong>~26,5 s por token</strong> reportados — não cabe no telemóvel nem serve para chat diário.</p>'+
 '<p class="small">Aproveitamos a ideia: carregar só as lições relevantes por tema (cache de especialistas), como o MoE escolhe especialistas. Pesos Kimi sob licença própria; uso pessoal OK, limites só para empresas grandes.</p></div>';
 sheet.appendChild(d);}
card();setInterval(card,4000);
try{const L=JSON.parse(localStorage.getItem('sm_learnings')||'[]');
 const t='v70 kimi k3 streaming: kimi-k3-in-c Apache-2.0 corre 2,78T MoE com 8,24GB RAM via streaming SSD, mas precisa 1,7TB disco e 26,5s/token; nao e rota telemovel/chat. Principio aproveitado: cache de especialistas, carregar so licoes relevantes por tema.';
 if(!L.some(x=>((x&&x.text)||String(x)).includes('v70 kimi'))){L.push({kind:'regra',text:t});
 localStorage.setItem('sm_learnings',JSON.stringify(L.slice(-60)));}}catch(e){}
})();
