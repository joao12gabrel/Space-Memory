/* v66: estudio profissional limpo. Imagens = resultado + galeria +
   compositor, mais nada. Meta/stickman/seletor de gerador/textos e
   paineis antigos fora da vista (motores escondidos continuam a
   funcionar por tras; configuracao so nas Definicoes colapsadas).
   Compositor nunca sobrepoe conteudo: reserva dinamica em baixo. */
(()=>{'use strict';window.__SM_VERSION='v66';
const $=id=>document.getElementById(id);
const css=document.createElement('style');css.id='v66css';css.textContent=`
/* lista branca: so resultado, galeria e pesquisa vivem em Imagens */
#images>*:not(#v59hero):not(#v59galHead):not(#libSearch):not(#libGrid):not(#libEmpty):not(#v52editor){display:none!important}
#images>#v52editor{display:none!important}
#images>#v52editor.sm64sheet{display:block!important;position:fixed;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top));bottom:calc(8px + env(safe-area-inset-bottom));z-index:250;overflow:auto;background:#0e1512;border:1px solid #23402f;border-radius:22px;padding:14px}
body:has(#v52editor.sm64sheet) #v59composer{display:none!important}
/* hero = so o resultado, sem titulo/chips/textos */
#v59hero{padding:4px 2px 0!important}
#v59hero>h2,#v59hero>p,#v59chips{display:none!important}
#v59stage{margin:2px auto!important}
#v59galHead{margin:14px 4px 8px!important}
#v59count{display:none!important}
/* compositor fixo sem tapar conteudo: espaco reservado medido */
#images{padding-bottom:calc(var(--sm66composer,190px) + 96px + env(safe-area-inset-bottom))!important;scroll-padding-bottom:calc(var(--sm66composer,190px) + 96px)}
html{scroll-padding-bottom:calc(var(--sm66composer,190px) + 96px)}
#v59composer{bottom:calc(76px + env(safe-area-inset-bottom))!important}
#libGrid{margin-bottom:8px}
`;
document.head.appendChild(css);
function reserve(){
 const c=$('v59composer');if(!c)return;
 const h=Math.ceil(c.getBoundingClientRect().height)||190;
 const cur=parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sm66composer'))||0;
 if(Math.abs(h-cur)>2)document.documentElement.style.setProperty('--sm66composer',h+'px');
}
function version(){
 document.querySelectorAll('#statusBtn .small').forEach(el=>{
  if(el.textContent!=='· v66')el.textContent='· v66';});
 const st=$('status');
 if(st&&/v\d+/.test(st.textContent)&&!st.textContent.includes('v66'))
  st.textContent=st.textContent.replace(/v\d+/g,'v66');
}
function tick(){reserve();version();}
tick();setInterval(tick,1500);
addEventListener('resize',reserve);
try{const L=JSON.parse(localStorage.getItem('sm_learnings')||'[]');
 const t='v66 estudio limpo: Imagens = resultado + galeria + compositor, mais nada; Meta/stickman/seletor/textos fora da vista, configuracao so Definicoes colapsadas, editor folha, compositor com reserva dinamica nunca sobrepoe conteudo.';
 if(!L.some(x=>(x.text||x).includes('v66 estudio'))){L.push({kind:'correcao',text:t});
  localStorage.setItem('sm_learnings',JSON.stringify(L.slice(-60)));}}catch(e){}
window.__sm66={reserve};
})();
