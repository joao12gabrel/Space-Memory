/* v64: cartão de código bonito outra vez (cerca a meio da frase e HTML
   sem cerca também viram cartão) + Imagens unificada estilo Recraft:
   um só compositor em baixo, escolhes imagem real ou desenho por código,
   escreves e gera ali. Painéis empilhados escondidos. */
(()=>{'use strict';window.__SM_VERSION='v64';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css=document.createElement('style');css.id='v64css';css.textContent=`
.sm64card{margin:10px 0;background:#070b05;border:1px solid #2a3d33;border-radius:18px;overflow:hidden;box-shadow:0 12px 30px rgba(0,0,0,.45)}
.sm64head{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:9px;background:#101a14;border-bottom:1px solid #22352c}
.sm64lang{font:800 12px ui-monospace,Menlo,monospace;letter-spacing:.06em;color:#10B981;background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.45);padding:7px 10px;border-radius:999px;margin-right:auto}
.sm64btn{min-height:42px;border:1px solid #2a4a38;background:#16241c;color:#eafff3;border-radius:12px;padding:8px 12px;font-weight:800;font-size:13px;cursor:pointer}
.sm64btn.primary{background:#10B981;color:#04120c;border-color:#10B981}
.sm64wrap{position:relative}
.sm64card pre{margin:0;padding:13px;overflow:auto;max-height:230px}
.sm64card.open pre{max-height:none}
.sm64card:not(.open) .sm64wrap:after{content:"";position:absolute;left:0;right:0;bottom:0;height:70px;background:linear-gradient(transparent,#070b05);pointer-events:none}
.sm64card code{font:12.5px/1.55 ui-monospace,Menlo,Consolas,monospace;color:#e8f5d8;white-space:pre}
.sm64foot{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px;background:#0c140f;border-top:1px solid #1e2b25}
.sm64meta{color:#9fb8ab;font-size:12px;margin-right:auto}
.sm64editor{display:none;padding:10px;background:#0c140f;border-top:1px solid #1e2b25}
.sm64card.editing .sm64editor{display:block}
.sm64editor textarea{width:100%;min-height:220px;box-sizing:border-box;background:#050805;color:#e8f5d8;border:1px solid #2a4a38;border-radius:12px;padding:12px;font:12.5px/1.55 ui-monospace,Menlo,monospace}
#sm64preview{position:fixed;inset:0;z-index:260;background:#050705;display:none;flex-direction:column;padding:calc(10px + env(safe-area-inset-top)) 10px calc(10px + env(safe-area-inset-bottom))}
#sm64preview.open{display:flex}
#sm64preview iframe{flex:1;width:100%;border:1px solid #2a3d33;border-radius:16px;background:#fff}
.sm64prevHead{display:flex;gap:8px;align-items:center;padding:4px 2px 10px;color:#fff}
.sm64prevHead b{margin-right:auto}
/* Imagens: uma só coisa, sem painéis empilhados */
#images>#v52quota,#images>#v52editor,#images>#v56code,#images>#v55code,#images>#v49pro,
#images>#toolsBox,#images>#v28adv,#images>#v34galBar,#images>#v34galStats,#images>#v41eye,
#images>#v46imgGuide,#images>#v53kaggle,#images>#v61free,#images>#v60quota,#images>.createBar,
#images>.studioHead,#images>#styleChips{display:none!important}
#images>#v52editor.sm64sheet{display:block!important;position:fixed;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top));bottom:calc(8px + env(safe-area-inset-bottom));z-index:250;overflow:auto;background:#0e1512;border:1px solid #23402f;border-radius:22px;padding:14px}
#v64mode{display:flex;gap:8px;margin-bottom:8px}
#v64mode button{flex:1;min-height:44px;border-radius:999px;border:1px solid #2a3d33;background:#141b18;color:#f4fff9;font:inherit;font-weight:800;cursor:pointer}
#v64mode button.on{background:#10B981;color:#04120c;border-color:#10B981}
#v64closeEd{width:100%;min-height:46px;margin-bottom:10px}`;
document.head.appendChild(css);

/* ---------- extrair código: cerca em qualquer sítio / HTML sem cerca ---------- */
function extract(raw){
 const src=String(raw||'').replace(/\r\n?/g,'\n');
 const fence=/(```|''')\s*([A-Za-z0-9+#.-]*)\s*\n?([\s\S]*?)(?:\n?\1(?=\s|$)|$)/;
 const m=src.match(fence);
 if(m&&m[3].trim().length>20){
  let lang=(m[2]||'').toLowerCase();
  const code=m[3].replace(/\n$/,'');
  if(!lang&&/<!doctype html|<html[\s>]/i.test(code))lang='html';
  return{before:src.slice(0,m.index).trim(),code,lang:lang||'texto',after:src.slice(m.index+m[0].length).trim()};
 }
 const doc=src.search(/<!doctype html|<html[\s>]/i);
 if(doc>=0){
  const end=src.toLowerCase().lastIndexOf('</html>');
  const codeEnd=end>=0?end+7:src.length;
  const code=src.slice(doc,codeEnd).trim();
  if(code.length>30)return{before:src.slice(0,doc).trim(),code,lang:'html',after:src.slice(codeEnd).trim()};
 }
 return null;
}
function textHtml(t){
 if(!t)return'';
 return t.split(/\n{2,}/).map(p=>'<p style="margin:0 0 10px;line-height:1.55">'+
  esc(p).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\n/g,'<br>')+'</p>').join('');
}
const EXT={html:'html',css:'css',js:'js',javascript:'js',svg:'svg',python:'py',py:'py',json:'json'};
let seq=0;const store=new Map();
function cardHtml(code,lang){
 const id='k'+(++seq);store.set(id,{code,lang});
 const lines=code.split('\n').length;
 const preview=['html','css','js','javascript','svg'].includes(lang)||/<!doctype|<html/i.test(code);
 return '<section class="sm64card" data-sm64="'+id+'"><div class="sm64head">'+
  '<span class="sm64lang">'+esc(lang.toUpperCase())+'</span>'+
  '<button type="button" class="sm64btn" data-a="copy">⧉ Copiar</button>'+
  '<button type="button" class="sm64btn" data-a="edit">✏️ Editar</button>'+
  (preview?'<button type="button" class="sm64btn primary" data-a="test">▶ Testar</button>':'')+
  '<button type="button" class="sm64btn" data-a="dl">⬇ Descarregar</button></div>'+
  '<div class="sm64wrap"><pre><code>'+esc(code)+'</code></pre></div>'+
  '<div class="sm64editor"><textarea aria-label="Editar código" spellcheck="false"></textarea>'+
  '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">'+
  '<button type="button" class="sm64btn primary" data-a="saveEdit">💾 Guardar edição</button>'+
  '<button type="button" class="sm64btn" data-a="testEdit">▶ Testar edição</button>'+
  '<button type="button" class="sm64btn" data-a="cancelEdit">Cancelar</button></div></div>'+
  '<div class="sm64foot"><span class="sm64meta">'+lines+' linhas · recolhido</span>'+
  '<button type="button" class="sm64btn" data-a="toggle">Mostrar tudo</button></div></section>';
}
function rawOf(el){
 if(el._smRaw!=null)return el._smRaw;
 const c=el.cloneNode(true);
 c.querySelectorAll('.feedback,.msgCopy,img,button,a.chip,br').forEach(n=>n.remove());
 return c.textContent.trim();
}
function enhance(el){
 if(!el||el.dataset.sm64done)return;
 const raw=rawOf(el);
 if(!raw||raw.length<80)return;
 if(!/(```|''')|<!doctype html|<html[\s>]/i.test(raw))return;
 const parts=extract(raw);if(!parts)return;
 el.dataset.sm64done='1';el._smRaw=raw;
 const keep=[...el.childNodes].filter(n=>n.nodeType===1&&
  (n.classList.contains('feedback')||n.classList.contains('msgCopy')||n.tagName==='IMG'));
 el.innerHTML='';
 const box=document.createElement('div');box.className='smMd';
 box.innerHTML=textHtml(parts.before)+cardHtml(parts.code,parts.lang)+textHtml(parts.after);
 el.appendChild(box);keep.forEach(n=>el.appendChild(n));
 el.classList.add('sm-rendered','sm-has-code');
}
function scan(){document.querySelectorAll('#messages .msg').forEach(enhance);}
let q=false;function queue(){if(q)return;q=true;requestAnimationFrame(()=>{q=false;scan();unify();});}
const msgs=$('messages');
if(msgs)new MutationObserver(queue).observe(msgs,{childList:true,subtree:true,characterData:true});

/* ações do cartão */
let prev=null;
function openPreview(code,lang){
 if(!prev){prev=document.createElement('div');prev.id='sm64preview';
  prev.innerHTML='<div class="sm64prevHead"><b>▶ Testar no browser</b>'+
   '<button type="button" class="sm64btn primary" id="sm64prevClose">✕ Fechar</button></div>'+
   '<iframe title="Testar código" sandbox="allow-scripts"></iframe>'+
   '<p style="color:#9fb8ab;font-size:12px">Pré-visualização isolada, sem acesso à tua conta.</p>';
  document.body.appendChild(prev);
  prev.querySelector('#sm64prevClose').onclick=()=>{prev.classList.remove('open');
   const f=prev.querySelector('iframe');f.removeAttribute('srcdoc');f.src='about:blank';};}
 let doc=code;
 if(lang==='css')doc='<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+code+'</style></head><body><h1>Pré-visualização CSS</h1><p>Texto de exemplo.</p><button>Botão</button></body></html>';
 if(lang==='js'||lang==='javascript')doc='<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:system-ui;padding:16px}</style></head><body><div id="app"></div><script>'+code.replace(/<\/script>/gi,'<\\/script>')+'<\/script></body></html>';
 if(lang==='svg')doc='<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;display:grid;place-items:center;min-height:100vh;background:#111}svg{max-width:100%;height:auto}</style></head><body>'+code+'</body></html>';
 const f=prev.querySelector('iframe');f.removeAttribute('src');f.srcdoc=doc;
 prev.classList.add('open');
}
document.addEventListener('click',ev=>{
 const btn=ev.target.closest&&ev.target.closest('[data-a]');
 if(!btn)return;const card=btn.closest('.sm64card');if(!card)return;
 const item=store.get(card.dataset.sm64);if(!item)return;
 const a=btn.dataset.a;
 if(a==='toggle'){card.classList.toggle('open');
  btn.textContent=card.classList.contains('open')?'Recolher':'Mostrar tudo';}
 else if(a==='copy'){const done=ok=>{const o=btn.textContent;btn.textContent=ok?'✓ Copiado':'Não consegui';setTimeout(()=>btn.textContent=o,1800);};
  if(navigator.clipboard)navigator.clipboard.writeText(item.code).then(()=>done(true)).catch(()=>done(false));else done(false);}
 else if(a==='edit'){const ta=card.querySelector('textarea');ta.value=item.code;card.classList.add('editing','open');ta.focus();}
 else if(a==='cancelEdit')card.classList.remove('editing');
 else if(a==='saveEdit'||a==='testEdit'){item.code=card.querySelector('textarea').value;
  card.querySelector('pre code').textContent=item.code;
  if(a==='saveEdit')card.classList.remove('editing');else openPreview(item.code,item.lang);}
 else if(a==='test')openPreview(item.code,item.lang);
 else if(a==='dl'){const ext=EXT[item.lang]||'txt';
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([item.code],{type:(ext==='html'?'text/html':'text/plain')+';charset=utf-8'}));
  link.download='space-memory-codigo.'+ext;document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),4000);}
});

/* ---------- Imagens unificada: um compositor, dois modos ---------- */
let mode='real';
function unify(){
 const comp=$('v59composer');
 if(comp&&!$('v64mode')){
  const bar=document.createElement('div');bar.id='v64mode';
  bar.innerHTML='<button type="button" data-mode="real" class="on">🖼️ Imagem real</button>'+
   '<button type="button" data-mode="codigo">🧩 Desenho por código</button>';
  comp.prepend(bar);
  bar.querySelectorAll('button').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
  const pr=$('v59prompt');
  if(pr)pr.placeholder='Descreve o que queres… Ex.: um gato e um cão no jardim';
 }
 /* chips antigos: código/editar já não fazem scroll para painéis */
 document.querySelectorAll('#v59chips button').forEach(b=>{
  if(b.dataset.sm64wired)return;b.dataset.sm64wired='1';
  b.addEventListener('click',()=>{
   if(b.dataset.style==='codigo')setMode('codigo');
   else if(b.dataset.style==='editar')openEditor();
   else setMode('real');
  },true);
 });
}
function setMode(m){
 mode=m;
 document.querySelectorAll('#v64mode button').forEach(b=>b.classList.toggle('on',b.dataset.mode===m));
 const sn=$('v59styleName');
 if(sn)sn.textContent=m==='codigo'?'🧩 Desenho por código — escreve e eu desenho':'🖼️ Imagem real';
 const pr=$('v59prompt');if(pr)pr.focus();
 /* sincroniza o chip visual */
 document.querySelectorAll('#v59chips button').forEach(b=>{
  if(m==='codigo')b.classList.toggle('on',b.dataset.style==='codigo');
  else if(b.dataset.style==='codigo')b.classList.remove('on');});
}
function openEditor(){
 const ed=$('v52editor');if(!ed)return;
 ed.classList.add('sm64sheet');
 if(!$('v64closeEd')){const c=document.createElement('button');
  c.type='button';c.id='v64closeEd';c.className='sm64btn primary';c.textContent='✕ Fechar editor';
  c.onclick=()=>ed.classList.remove('sm64sheet');ed.prepend(c);}
 const latest=$('v52latest');if(latest)latest.click();
}
/* gerar: modo código usa o motor v56 escondido, sem mostrar painel */
document.addEventListener('click',ev=>{
 if(ev.target.closest&&ev.target.closest('#v59go')&&mode==='codigo'){
  const pr=$('v59prompt'),i=$('v56prompt'),mk=$('v56make');
  if(pr&&i&&mk&&pr.value.trim()){
   ev.stopPropagation();ev.preventDefault();
   i.value=pr.value.trim();mk.click();
   const st=$('v59stage');if(st)st.scrollIntoView({behavior:'smooth'});
  }
 }
},true);
function version(){
 document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v64')el.textContent='· v64';});
 const st=$('status');if(st&&/v\d+/.test(st.textContent)&&!st.textContent.includes('v64'))
  st.textContent=st.textContent.replace(/v\d+/g,'v64');
}
scan();unify();version();setInterval(()=>{unify();version();},3000);
try{const L=JSON.parse(localStorage.getItem('sm_learnings')||'[]');
 const t='v64 codigo+recraft: codigo NUNCA cru no chat; cerca a meio da frase e HTML sem cerca viram cartao bonito recolhido com Copiar/Editar/Testar no browser/Descarregar, explicacao em cima e passos em baixo. Imagens UMA so coisa estilo Recraft: um compositor em baixo, modo Imagem real ou Desenho por codigo, escreve e gera ali; paineis empilhados escondidos, editor abre como folha.';
 if(!L.some(x=>(x.text||x).includes('v64 codigo'))){L.push({kind:'correcao',text:t});
  localStorage.setItem('sm_learnings',JSON.stringify(L.slice(-60)));}}catch(e){}
window.__sm64={extract,enhance,setMode};
})();
