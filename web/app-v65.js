/* v65: painel objetivo estilo Google Flow / Recraft.
   Uma superfície por ecrã: Conversa = mensagens + compositor.
   Imagens = resultado + galeria + compositor (prompt).
   Avançado/ferramentas/chaves só nas Definições, colapsado.
   Editor só como folha por cima. Texto mínimo. */
(()=>{'use strict';window.__SM_VERSION='v65';
const $=id=>document.getElementById(id);
const css=document.createElement('style');css.id='v65css';css.textContent=`
/* ---- global: menos texto, menos ruído ---- */
.hint,.composerHint,#composerHint{display:none!important}
#statusBtn .small{opacity:.55;font-size:11px}
/* ---- Conversa objetiva ---- */
#chat .welcome h1,#chat .welcome h2{font-size:22px!important;margin:6px 0 2px!important}
#chat .welcome p{font-size:13px!important;opacity:.75;margin:0 0 8px!important}
#chat .suggestions,#chat .welcome .grid,#chat .welcomeCards{
 display:flex!important;gap:8px;overflow-x:auto;padding:2px 2px 8px;
 scrollbar-width:none;-webkit-overflow-scrolling:touch}
#chat .suggestions::-webkit-scrollbar,#chat .welcome .grid::-webkit-scrollbar{display:none}
#chat .suggestions>* ,#chat .welcome .grid>*{flex:0 0 auto!important;min-height:44px!important;
 padding:10px 14px!important;font-size:13px!important;border-radius:999px!important}
#v44bar{padding:4px 8px!important;gap:6px!important}
#v44bar button{min-height:36px!important;font-size:12.5px!important;padding:6px 12px!important}
/* ---- Imagens: resultado + galeria + prompt, mais nada ---- */
#v59hero{padding:8px 4px 2px!important;text-align:left!important}
#v59hero h1,#v59hero h2{font-size:24px!important;margin:0!important}
#v59hero p,#v59chips,#v59count,#v59styleName{display:none!important}
#images>#imageFeedback,#images>#toolsExtra,#images>#libExamples,
#images>#gallery .small,#images .galStats,#images>#v34galStats{display:none!important}
#v59galHead{padding:10px 2px 6px!important}
#v59galHead h2,#v59galHead h3{font-size:16px!important;margin:0!important}
#v59stage{margin:6px 0!important}
#v59composer{border-radius:24px!important;padding:10px!important}
#v64mode button{min-height:40px!important;font-size:13.5px!important}
/* ---- Definições: tudo colapsado, uma coluna ---- */
#settingsSheet .sheet{padding:14px!important}
#settingsSheet details.v65sec{border:1px solid #22352c;border-radius:16px;
 margin:0 0 8px;background:#101713;overflow:hidden}
#settingsSheet details.v65sec>summary{cursor:pointer;list-style:none;
 padding:14px 16px;font-weight:800;font-size:15px;min-height:48px;
 display:flex;align-items:center}
#settingsSheet details.v65sec>summary::-webkit-details-marker{display:none}
#settingsSheet details.v65sec>summary:after{content:"›";margin-left:auto;opacity:.6;font-size:20px}
#settingsSheet details.v65sec[open]>summary:after{content:"⌄"}
#settingsSheet .v65body{padding:0 14px 14px}
#settingsSheet .v65body .small,#settingsSheet .v65body p{font-size:12.5px;opacity:.8}
/* ---- menu lateral objetivo ---- */
#drawer .small,#drawer p{display:none!important}
#drawer button{min-height:48px!important}
`;
document.head.appendChild(css);

/* Definições: agrupar cada secção (título + conteúdo) num <details>
   colapsado. Mover nós preserva listeners e valores dos campos. */
function collapseSettings(){
 const sheet=document.querySelector('#settingsSheet .sheet');
 if(!sheet||sheet.dataset.v65done)return;
 const heads=[...sheet.querySelectorAll(':scope > h2, :scope > h3, :scope > .card > h2, :scope > .card > h3')];
 if(heads.length<2)return; /* ainda a montar; tenta outra vez */
 sheet.dataset.v65done='1';
 const seen=new Set();
 heads.forEach(h=>{
  const card=h.closest('.card')&&h.parentElement!==sheet?h.closest('.card'):null;
  const start=card||h;
  if(seen.has(start)||start.closest('details.v65sec'))return;
  seen.add(start);
  const det=document.createElement('details');det.className='v65sec';
  const sum=document.createElement('summary');
  sum.textContent=(h.textContent||'Secção').trim().slice(0,60);
  const body=document.createElement('div');body.className='v65body';
  det.appendChild(sum);det.appendChild(body);
  start.parentNode.insertBefore(det,start);
  if(card){body.appendChild(card);h.remove();}
  else{
   let n=start.nextSibling;h.remove();
   while(n&&!(n.nodeType===1&&/^H[23]$/.test(n.tagName))){
    const next=n.nextSibling;body.appendChild(n);n=next;
   }
  }
 });
}
function version(){
 document.querySelectorAll('#statusBtn .small').forEach(el=>{
  if(el.textContent!=='· v65')el.textContent='· v65';});
 const st=$('status');
 if(st&&/v\d+/.test(st.textContent)&&!st.textContent.includes('v65'))
  st.textContent=st.textContent.replace(/v\d+/g,'v65');
}
function tick(){collapseSettings();version();}
tick();setInterval(tick,2500);
try{const L=JSON.parse(localStorage.getItem('sm_learnings')||'[]');
 const t='v65 painel objetivo estilo Google Flow/Recraft: uma superficie por ecra, Conversa=mensagens+compositor, Imagens=resultado+galeria+prompt, avancado/ferramentas/chaves so nas Definicoes colapsado, editor so como folha, texto minimo.';
 if(!L.some(x=>(x.text||x).includes('v65 painel'))){L.push({kind:'correcao',text:t});
  localStorage.setItem('sm_learnings',JSON.stringify(L.slice(-60)));}}catch(e){}
window.__sm65={collapseSettings};
})();
