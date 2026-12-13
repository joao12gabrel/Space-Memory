/* v60 auditoria noturna: acessibilidade, teclado mobile, estados vazios,
   imagens preguiçosas e aviso de armazenamento. Sem mudar fluxos que funcionam. */
(()=>{'use strict';window.__SM_VERSION='v60';
const $=id=>document.getElementById(id);
const css=document.createElement('style');css.id='v60css';css.textContent=`
button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid #38bdf8;outline-offset:2px}
#v60empty{grid-column:1/-1;text-align:center;color:#a8bbb2;padding:26px 16px;border:1px dashed #2a3d33;border-radius:18px}
#v60quota{display:none;margin:10px 4px;padding:12px;border-radius:14px;background:#2a1d08;color:#fde68a;font-size:13px}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}`;
document.head.appendChild(css);
function version(){document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v60')el.textContent='· v60';});
 const st=$('status');if(st&&/v\d+/.test(st.textContent)&&!st.textContent.includes('v60'))st.textContent=st.textContent.replace(/v\d+/g,'v60');}
function polish(){
 version();
 document.querySelectorAll('#v59chips button').forEach(b=>b.setAttribute('aria-pressed',b.classList.contains('on')?'true':'false'));
 document.querySelectorAll('#libGrid img').forEach((img,i)=>{img.loading=i<4?'eager':'lazy';img.decoding='async';});
 const grid=$('libGrid');
 if(grid&&!grid.querySelector('.libCard')&&!$('v60empty')){
  const d=document.createElement('div');d.id='v60empty';
  d.innerHTML='<strong>Ainda sem imagens</strong><br>Descreve uma ideia em baixo ou escolhe Desenho por código.';
  grid.appendChild(d);}
 if(grid&&grid.querySelector('.libCard')&&$('v60empty'))$('v60empty').remove();
 try{const used=Object.keys(localStorage).reduce((n,k)=>n+(localStorage.getItem(k)||'').length,0);
  let q=$('v60quota');const head=$('v59galHead');
  if(head&&!q){q=document.createElement('p');q.id='v60quota';head.after(q);}
  if(q){const show=used>3500000;const txt='Armazenamento quase cheio: exporta backup nas Definições e apaga imagens antigas.';
   if(q.style.display!==(show?'block':'none'))q.style.display=show?'block':'none';
   if(show&&q.textContent!==txt)q.textContent=txt;}}catch(e){}
}
function keyboard(){const c=$('v59composer');if(!c||!window.visualViewport)return;
 const vv=window.visualViewport;const lift=Math.max(0,window.innerHeight-vv.height-vv.offsetTop);
 c.style.transform=lift>80?'translateY(-'+lift+'px)':'';}
polish();setInterval(polish,4000);
if(window.visualViewport){visualViewport.addEventListener('resize',keyboard);visualViewport.addEventListener('scroll',keyboard);}
try{const L=JSON.parse(localStorage.getItem('sm_learnings')||'[]');
 if(!L.some(x=>(x.text||x).includes('v60 auditoria'))){L.push({kind:'regra',text:'v60 auditoria noturna: foco visivel, movimento reduzido, compositor sobe com teclado, galeria vazia explicada, imagens lazy, aviso armazenamento quase cheio.'});
 localStorage.setItem('sm_learnings',JSON.stringify(L.slice(-60)));}}catch(e){}
})();
