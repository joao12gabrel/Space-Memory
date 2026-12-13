/* v59: Imagens estilo Recraft — estúdio limpo mobile.
   Hero "O que vais criar?", imagem grande no topo, chips de estilo,
   compositor de prompt fixo em baixo, galeria limpa 2 colunas.
   Chaves só nas Definições, colapsadas, uma coluna, sem duplicados. */
(()=>{'use strict';
window.__SM_VERSION='v59';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const STYLES=[
 ['foto','📸 Imagem fotorrealista',', fotografia realista, luz natural, detalhe alto'],
 ['ilustracao','🎨 Ilustração',', ilustração digital bonita, cores vivas'],
 ['cartaz','🖼️ Cartaz',', cartaz/poster, composição forte, espaço para título'],
 ['logo','✒️ Logo vetorial',', logo vetorial simples, fundo limpo, formas claras'],
 ['editar','🪄 Editar imagem com IA',''],
 ['codigo','🧩 Desenho por código',''],
 ['video','🎬 Vídeo · em breve','']];
let style='foto';
const css=document.createElement('style');css.id='v59css';css.textContent=`
#images{padding:6px 2px 150px!important;background:transparent!important;border:0!important;box-shadow:none!important}
#images .studioHead,#images .createBar,#images #styleChips,#images #v53keys,#images #v53keysSettings{display:none!important}
#v59hero{text-align:center;padding:14px 6px 4px}
#v59hero h2{font-size:30px;letter-spacing:-.03em;margin:10px 0 6px}
#v59hero p{color:#a8bbb2;margin:0;font-size:14px}
#v59stage{position:relative;margin:14px auto 4px;max-width:430px}
#v59stage .fan{display:flex;justify-content:center;align-items:flex-end;height:150px}
#v59stage .fan i{width:104px;height:132px;border-radius:14px;border:3px solid #1e2b25;display:block;background:linear-gradient(150deg,#123528,#0b3b4a);box-shadow:0 16px 34px rgba(0,0,0,.55)}
#v59stage .fan i:first-child{transform:rotate(-9deg) translateY(8px);background:linear-gradient(150deg,#1d3a8a,#0ea5e9)}
#v59stage .fan i:last-child{transform:rotate(9deg) translateY(8px);background:linear-gradient(150deg,#7c2d12,#f59e0b)}
#v59stage .fan i.mid{width:122px;height:150px;z-index:2;margin:0 -16px;background:linear-gradient(160deg,#064e3b,#10B981 55%,#38bdf8)}
#v59big{display:none;width:100%;max-height:52dvh;object-fit:cover;border-radius:22px;border:1px solid #22352c;box-shadow:0 22px 48px rgba(0,0,0,.6)}
#v59bigCap{display:none;color:#a8bbb2;font-size:13px;margin:8px 4px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#v59stage.has #v59big,#v59stage.has #v59bigCap{display:block}
#v59stage.has .fan{display:none}
#v59chips{display:flex;flex-wrap:wrap;gap:9px;justify-content:center;margin:16px 2px 6px}
#v59chips button{min-height:50px;padding:0 18px;border-radius:999px;border:1px solid #26382f;background:#141b18;color:#f4fff9;font:inherit;font-weight:750;cursor:pointer}
#v59chips button.on{background:#10B981;color:#04120c;border-color:#10B981}
#v59chips button:disabled{opacity:.45}
#v59galHead{display:flex;align-items:baseline;justify-content:space-between;margin:20px 4px 8px}
#v59galHead h3{margin:0;font-size:19px}
#images #libSearch{border-radius:999px;min-height:48px;background:#121a17}
#libGrid{display:grid!important;grid-template-columns:1fr 1fr!important;gap:10px!important}
.libCard{position:relative;border-radius:18px!important;overflow:hidden;background:#101713;border:1px solid #1e2b25}
.libCard img{width:100%;aspect-ratio:1;object-fit:cover;display:block}
.libCard .cap,.libCard figcaption{position:absolute;left:0;right:0;bottom:0;padding:22px 10px 8px;background:linear-gradient(transparent,rgba(0,0,0,.88));color:#fff;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#v59composer{position:fixed;left:10px;right:10px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:8;display:none;background:rgba(16,22,19,.98);border:1px solid #2a3d33;border-radius:26px;padding:10px 12px;box-shadow:0 20px 46px rgba(0,0,0,.65);max-width:740px;margin:auto}
body[data-tab="images"] #v59composer{display:block}
#v59prompt{width:100%;min-height:52px;max-height:110px;resize:none;border:0;background:transparent;color:#fff;font:inherit;font-size:16px;outline:none}
#v59row{display:flex;align-items:center;gap:8px}
#v59attach{width:46px;height:46px;border-radius:50%;border:1px solid #2a3d33;background:#18231e;color:#fff;font-size:19px;cursor:pointer}
#v59styleName{color:#a8bbb2;font-size:13px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#v59go{width:50px;height:50px;border-radius:50%;border:0;background:#23352c;color:#9fb8ab;font-size:21px;font-weight:900;cursor:pointer}
#v59composer.has #v59go{background:#10B981;color:#04120c;box-shadow:0 0 24px rgba(16,185,129,.55)}
#v53keys label{display:block!important;width:100%!important}
#settingsSheet .sheet{overflow-x:hidden}
#v56code{margin-top:18px}
@media(max-width:380px){#v59hero h2{font-size:26px}#v59chips button{padding:0 14px}}`;
document.head.appendChild(css);

function hero(){
 const images=$('images');if(!images||$('v59hero'))return;
 const h=document.createElement('div');h.id='v59hero';
 h.innerHTML='<div id="v59stage"><div class="fan"><i></i><i class="mid"></i><i></i></div>'+
  '<img id="v59big" alt="Imagem mais recente"><p id="v59bigCap"></p></div>'+
  '<h2>O que vais criar?</h2><p>Descreve a ideia ou junta uma imagem de referência.</p>'+
  '<div id="v59chips">'+STYLES.map(s=>'<button type="button" data-style="'+s[0]+'"'+
   (s[0]==='video'?' disabled title="Vídeo volta mais tarde"':'')+
   (s[0]===style?' class="on"':'')+'>'+s[1]+'</button>').join('')+'</div>';
 images.prepend(h);
 const gh=document.createElement('div');gh.id='v59galHead';
 gh.innerHTML='<h3>A tua galeria</h3><span class="small" id="v59count"></span>';
 const search=$('libSearch'),grid=$('libGrid');
 if(search)search.before(gh);else if(grid)grid.before(gh);
 h.querySelectorAll('#v59chips button').forEach(b=>b.onclick=()=>{
  style=b.dataset.style;
  h.querySelectorAll('#v59chips button').forEach(x=>x.classList.toggle('on',x===b));
  const sn=$('v59styleName');if(sn)sn.textContent=b.textContent;
  if(style==='codigo'){const p=$('v56code');if(p){p.scrollIntoView({behavior:'smooth'});const i=$('v56prompt');if(i)i.focus();}}
  if(style==='editar'){const t=$('toolsBox');if(t){t.open=true;t.scrollIntoView({behavior:'smooth'});}}
  const pr=$('v59prompt');if(pr&&style!=='codigo'&&style!=='editar')pr.focus();
 });
}
function composer(){
 if($('v59composer'))return;
 const c=document.createElement('div');c.id='v59composer';
 c.innerHTML='<textarea id="v59prompt" rows="2" placeholder="Descreve a tua ideia… Ex.: um gato e um cão no jardim" aria-label="Descreve a imagem"></textarea>'+
  '<div id="v59row"><button type="button" id="v59attach" title="Juntar imagem de referência">📎</button>'+
  '<input type="file" id="v59file" accept="image/*" hidden>'+
  '<span id="v59styleName">📸 Imagem fotorrealista</span>'+
  '<button type="button" id="v59go" aria-label="Criar imagem">➤</button></div>';
 document.body.appendChild(c);
 const pr=$('v59prompt');
 pr.addEventListener('input',()=>c.classList.toggle('has',!!pr.value.trim()));
 $('v59attach').onclick=()=>$('v59file').click();
 $('v59file').onchange=e=>{const f=e.target.files[0];if(!f)return;
  const fr=new FileReader();fr.onload=()=>{
   if(window.__smAddToLibrary)window.__smAddToLibrary(fr.result,'referência: '+f.name,'referência');
   pr.value=(pr.value?pr.value+' ':'')+'(usa a imagem de referência que juntei)';
   pr.dispatchEvent(new Event('input'));refreshBig();};
  fr.readAsDataURL(f);};
 function go(){
  const prompt=pr.value.trim();if(!prompt){pr.focus();return;}
  if(style==='codigo'){const i=$('v56prompt'),m=$('v56make');
   if(i&&m){i.value=prompt;m.click();$('v56code').scrollIntoView({behavior:'smooth'});return;}}
  const suffix=(STYLES.find(s=>s[0]===style)||[])[2]||'';
  const lp=$('libPrompt'),lc=$('libCreate');
  if(lp&&lc){lp.value=prompt+suffix;lc.click();
   const st=$('v59stage');if(st)st.scrollIntoView({behavior:'smooth'});}
 }
 $('v59go').onclick=go;
 pr.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();go();}});
}
function refreshBig(){
 const stage=$('v59stage');if(!stage)return;
 const items=load('sm_library',[]).filter(i=>i&&i.url);
 const cnt=$('v59count');if(cnt)cnt.textContent=items.length?items.length+' imagem(ns)':'';
 const big=$('v59big'),cap=$('v59bigCap');
 if(items.length&&big){
  if(big.dataset.id!==String(items[0].id||items[0].url.slice(0,60))){
   big.dataset.id=String(items[0].id||items[0].url.slice(0,60));
   big.src=items[0].url;cap.textContent=items[0].prompt||'';}
  stage.classList.add('has');
 }else stage.classList.remove('has');
}
function dedupeKeys(){
 document.querySelectorAll('#images #v53keys,#images #v53keysSettings').forEach(x=>x.remove());
 const all=[...document.querySelectorAll('#v53keys,#v53keysSettings')];
 all.slice(1).forEach(x=>x.remove());
}
function version(){
 document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v59')el.textContent='· v59';});
 const st=$('status');if(st&&/v\d+/.test(st.textContent)&&!st.textContent.includes('v59'))
  st.textContent=st.textContent.replace(/v\d+/g,'v59');
}
function mount(){hero();composer();refreshBig();dedupeKeys();version();}
mount();setInterval(mount,3000);
try{const L=load('sm_learnings',[]);
 if(!L.some(x=>(x.text||x).includes('v59 recraft'))){
  L.push({kind:'regra',text:'v59 recraft: Imagens redesenhada estilo Recraft (hero O que vais criar, imagem grande topo, chips foto/ilustracao/cartaz/logo/editar/codigo, compositor prompt fixo com anexo, galeria limpa 2 colunas); chaves so Definicoes colapsadas uma coluna sem duplicados; painel v56 corrigido (ler campos dentro do elemento antes de montar).'});
  localStorage.setItem('sm_learnings',JSON.stringify(L.slice(-60)));}}catch(e){}
})();
