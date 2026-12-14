/* v67: sem os 3 cartoes azul/verde/laranja no topo de Imagens.
   Topo = mascote + texto pequeno (cabecalho da app). Depois galeria.
   Editar abre dentro de cada imagem (botao Editar em cada cartao ->
   folha Editor Pro com essa imagem). Compositor objetivo em baixo. */
(()=>{'use strict';window.__SM_VERSION='v67';
const $=id=>document.getElementById(id);
const css=document.createElement('style');css.id='v67css';css.textContent=`
/* fora hero/leque/imagem grande do topo: so galeria */
#images>#v59hero{display:none!important}
#v59stage,#v59stage .fan{display:none!important}
#images{padding-top:2px!important}
#v59galHead{margin:8px 4px 8px!important}
/* editar dentro de cada imagem */
#libGrid .libCard{position:relative}
.sm67edit{position:absolute;right:8px;bottom:8px;z-index:3;border:0;border-radius:999px;
 padding:8px 12px;font-weight:800;font-size:13px;color:#06281b;background:#10B981;
 box-shadow:0 8px 22px rgba(0,0,0,.45);cursor:pointer;min-height:36px}
.sm67edit:active{transform:scale(.96)}
/* compositor objetivo, sem tapar a galeria */
#images{padding-bottom:calc(var(--sm66composer,190px) + 96px + env(safe-area-inset-bottom))!important;
 scroll-padding-bottom:calc(var(--sm66composer,190px) + 96px)}
`;
document.head.appendChild(css);
function openEditorFor(src){
 const ed=$('v52editor');if(!ed)return;
 ed.classList.add('sm64sheet');
 if(!$('v64closeEd')){const c=document.createElement('button');
  c.type='button';c.id='v64closeEd';c.className='sm64btn primary';
  c.textContent='✕ Fechar editor';
  c.onclick=()=>ed.classList.remove('sm64sheet');ed.prepend(c);}
 /* carrega esta imagem no editor: modalImg e a fonte que o editor le */
 const mi=$('modalImg');if(mi&&src)mi.src=src;
 const latest=$('v52latest');if(latest)latest.click();
 ed.scrollTop=0;
}
function addEditButtons(){
 document.querySelectorAll('#libGrid .libCard').forEach(card=>{
  if(card.querySelector('.sm67edit'))return;
  const img=card.querySelector('img');if(!img)return;
  const b=document.createElement('button');
  b.type='button';b.className='sm67edit';b.textContent='✏️ Editar';
  b.setAttribute('aria-label','Editar esta imagem');
  b.onclick=ev=>{ev.stopPropagation();ev.preventDefault();openEditorFor(img.src);};
  card.appendChild(b);
 });
}
function version(){
 document.querySelectorAll('#statusBtn .small').forEach(el=>{
  if(el.textContent!=='· v67')el.textContent='· v67';});
 const st=$('status');
 if(st&&/v\d+/.test(st.textContent)&&!st.textContent.includes('v67'))
  st.textContent=st.textContent.replace(/v\d+/g,'v67');
}
function tick(){addEditButtons();version();}
tick();setInterval(tick,1500);
const grid=$('libGrid');
if(grid&&window.MutationObserver)
 new MutationObserver(addEditButtons).observe(grid,{childList:true,subtree:true});
try{const L=JSON.parse(localStorage.getItem('sm_learnings')||'[]');
 const t='v67 sem cartoes topo: removidos os 3 cartoes azul/verde/laranja e imagem grande do topo de Imagens; topo so mascote + texto pequeno, depois galeria; Editar dentro de cada imagem abre Editor Pro com essa imagem; compositor objetivo em baixo.';
 if(!L.some(x=>(x.text||x).includes('v67 sem cartoes'))){L.push({kind:'correcao',text:t});
  localStorage.setItem('sm_learnings',JSON.stringify(L.slice(-60)));}}catch(e){}
window.__sm67={addEditButtons,openEditorFor};
})();
