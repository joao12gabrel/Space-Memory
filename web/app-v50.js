/* v50: redesign Google AI Studio — OLED, emerald, chatbot com cara, estúdio/editor pro. */
(()=>{'use strict';const $=id=>document.getElementById(id);
const css=document.createElement('style');css.textContent=`
:root{--sm-bg:#000;--sm-surface:#0c1210;--sm-card:#121a17;--sm-line:#22352c;--sm-text:#f4fff9;--sm-muted:#a8bbb2;--sm-primary:#10B981;--sm-accent:#38bdf8;--sm-danger:#fb7185}
body{background:radial-gradient(700px 360px at 50% -80px,rgba(16,185,129,.22),transparent 65%),#000!important;color:var(--sm-text)}
.card,.hero,#images,#v49pro{background:linear-gradient(180deg,#101713,#090d0b)!important;border:1px solid var(--sm-line)!important;border-radius:26px!important;box-shadow:0 18px 44px rgba(0,0,0,.5)}
.mascot{width:74px!important;height:74px!important;border-radius:50%;padding:7px;background:radial-gradient(circle,#123528,#07110d);box-shadow:0 0 0 2px rgba(16,185,129,.65),0 0 34px rgba(16,185,129,.45);animation:smBreath 3.2s ease-in-out infinite}
@keyframes smBreath{50%{transform:scale(1.045);box-shadow:0 0 0 3px rgba(56,189,248,.55),0 0 44px rgba(16,185,129,.6)}}
h1{font-size:30px!important;letter-spacing:-.02em}.hero{padding:18px!important}.hero h2{font-size:22px}
.hero .chips,.hero .row{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto;gap:8px;padding:4px 2px 8px;scrollbar-width:none}
.chip{min-height:46px!important;border-radius:999px!important;white-space:nowrap;border:1px solid var(--sm-line)!important;background:#14201a!important;color:var(--sm-text)!important}
#composer{left:10px!important;right:10px!important;bottom:82px!important;border:1px solid var(--sm-line)!important;border-radius:28px!important;background:rgba(10,16,13,.96)!important;box-shadow:0 18px 44px rgba(0,0,0,.65);padding:8px!important}
#composerRow{align-items:center!important}#text{border-radius:22px!important;background:#18231e!important;color:#fff!important;min-height:48px}
#mic{min-width:48px;min-height:48px;border-radius:50%!important}
#composer button[type=submit],#composer .icon:last-child{min-width:50px;min-height:50px;border-radius:50%!important;background:#23352c!important;color:#9fb8ab!important;transition:.2s}
#composer.sm-has-text button[type=submit],#composer.sm-has-text .icon:last-child{background:var(--sm-primary)!important;color:#04120c!important;box-shadow:0 0 24px rgba(16,185,129,.55)}
.v44bar,.v44projects{display:flex;gap:8px;overflow-x:auto;padding:4px 0 8px;scrollbar-width:none}
.v44bar button,.v44projects button{border-radius:999px!important;min-height:44px;white-space:nowrap}
#libGrid{display:grid!important;grid-template-columns:1fr 1fr!important;gap:12px!important}
.libCard{position:relative;border-radius:22px!important;overflow:hidden;background:var(--sm-card)}
.libCard img{aspect-ratio:1;object-fit:cover;width:100%}
.libCard .cap,.libCard figcaption{background:linear-gradient(transparent,rgba(0,0,0,.88));color:#fff}
#imgModal{inset:auto 0 0 0!important;max-height:92dvh;overflow:auto;border-radius:28px 28px 0 0!important;background:#0b100e!important;border-top:1px solid var(--sm-line);padding:16px!important}
#modalDelete{color:#fff!important;background:#7f1d2d!important;border-color:var(--sm-danger)!important;margin-top:10px}
#v49gen{transition:opacity .45s ease,filter .45s ease}
#v49pro canvas{background:repeating-conic-gradient(#1c2420 0 25%,#111713 0 50%) 0 0/24px 24px!important}
#v50tools{position:sticky;bottom:76px;z-index:5;display:flex;gap:7px;overflow-x:auto;background:rgba(8,13,10,.96);border:1px solid var(--sm-line);border-radius:20px;padding:8px;margin-top:10px;scrollbar-width:none}
#v50tools button{min-height:46px;border-radius:14px;white-space:nowrap;flex:1}
@media(max-width:560px){#libGrid{grid-template-columns:1fr 1fr!important}.mascot{width:66px!important;height:66px!important}}
@media(prefers-reduced-motion:reduce){.mascot,#v49gen:before,#v49gen:after{animation:none!important;transition:none!important}}`;
document.head.appendChild(css);
/* versão */
const fixVersion=()=>{document.querySelectorAll('body *').forEach(e=>{if(e.children.length===0&&/v4[0-9]\b/.test(e.textContent||'')&&/IA ligada|Space Memory/.test(e.parentElement?.textContent||''))e.textContent=e.textContent.replace(/v4[0-9]/g,'v50');});};
fixVersion();setTimeout(fixVersion,800);
/* composer highlight */
const text=$('text'),composer=$('composer');
if(text&&composer){const upd=()=>composer.classList.toggle('sm-has-text',!!text.value.trim());text.addEventListener('input',upd);upd();}
/* editor: undo/redo/export + pinch zoom + bottom tools */
function buildTools(){const pro=$('v49pro'),cv=$('v49cv');if(!pro||!cv||$('v50tools'))return;
 const bar=document.createElement('div');bar.id='v50tools';
 bar.innerHTML='<button class="btn secondary" id="v50undo">↩️ Desfazer</button><button class="btn secondary" id="v50redo">↪️ Refazer</button><button class="btn secondary" id="v50zoom">🔍 Zoom</button><button class="btn" id="v50export">⬇ Exportar</button>';
 pro.appendChild(bar);
 let hist=[],idx=-1,zoom=1,timer;
 const snap=()=>{try{const d=cv.toDataURL('image/jpeg',.72);if(hist[idx]===d)return;hist=hist.slice(0,idx+1);hist.push(d);if(hist.length>18)hist.shift();idx=hist.length-1;}catch(e){}};
 const restore=d=>{if(!d)return;const im=new Image();im.onload=()=>cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);im.src=d;};
 setTimeout(snap,600);
 pro.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(snap,700);});
 pro.addEventListener('pointerup',()=>{clearTimeout(timer);timer=setTimeout(snap,500);});
 $('v50undo').onclick=()=>{if(idx>0)restore(hist[--idx]);};
 $('v50redo').onclick=()=>{if(idx<hist.length-1)restore(hist[++idx]);};
 $('v50zoom').onclick=()=>{zoom=zoom>=2?1:zoom+.5;cv.style.transform=`scale(${zoom})`;cv.style.transformOrigin='center top';};
 $('v50export').onclick=()=>{const a=document.createElement('a');a.download='space-memory-editor.png';a.href=cv.toDataURL('image/png');a.click();};
 let lastDist=0;
 cv.addEventListener('touchmove',e=>{if(e.touches.length!==2)return;const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
  if(lastDist){zoom=Math.min(3,Math.max(1,zoom*d/lastDist));cv.style.transform=`scale(${zoom})`;}lastDist=d;},{passive:true});
 cv.addEventListener('touchend',()=>lastDist=0);
}
buildTools();new MutationObserver(buildTools).observe(document.body,{childList:true,subtree:true});
try{const L=JSON.parse(localStorage.getItem('sm_lessons')||'[]');const t='v50 redesign AI Studio: OLED emerald, mascote avatar, chips, composer flutuante, galeria 2 colunas, viewer bottom-sheet, editor checker undo/redo/export/zoom.';
if(!L.includes(t)){L.push(t);localStorage.setItem('sm_lessons',JSON.stringify(L.slice(-120)));}}catch(e){}
})();
