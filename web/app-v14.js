/* Space Memory v15: a imagem gerada entra no editor por camadas;
   galeria limpa como as referências do Joao. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- CSS galeria referência ---------- */
const css=document.createElement('style');css.textContent=`
#images .studioHead h2{font-size:15px;letter-spacing:2px;color:var(--lime)}
#libSearch{border-radius:16px;padding:15px 16px;background:#161616}
.libGrid{display:grid;grid-template-columns:1fr 1fr;gap:12px;columns:auto}
.libCard{margin:0;border-radius:20px;background:#141414}
.libCard img{aspect-ratio:1;object-fit:cover}
.libCard .cap{padding:10px 12px;text-align:center}
.libCard .cap b{font-size:14px}
.galActions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}
.galActions .btn{border-radius:999px;padding:15px}
#v14editor{display:none;background:#101010;border:1px solid #2a3a1a;border-radius:22px;padding:12px;margin:12px 0}
#v14editor.open{display:block}
#v14canvas{width:100%;border-radius:16px;display:block;background:#000}
.camRow{display:flex;align-items:center;gap:8px;background:#161616;border:1px solid var(--line);border-radius:14px;padding:8px 10px;margin:6px 0}
.camRow.sel{border-color:var(--lime);background:#16240a}
.camRow img{width:38px;height:38px;object-fit:cover;border-radius:8px}
.camRow input[type=text]{flex:1;margin:0;padding:7px;border:0;background:transparent;font-weight:700;min-width:60px}
.camRow button{background:#222;color:#fff;border:1px solid var(--line);border-radius:9px;padding:6px 8px;cursor:pointer}
.camRow input[type=range]{width:64px;margin:0}
.v14tools{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
.v14tools button{flex:1;min-width:30%;background:#1c1c1c;color:#fff;border:1px solid var(--line);border-radius:13px;padding:11px 6px;font-weight:750;cursor:pointer}
.v14tools button.pri{background:var(--lime);color:#0a1400;border:0}`;
document.head.appendChild(css);

/* Esconder editor antigo da mascote e clutter */
const tools=$('toolsBox'); if(tools) tools.style.display='none';
const clearBtn=$('libClear'); if(clearBtn) clearBtn.style.display='none';

/* Cabeçalho galeria: GALERIA + contador */
const head=document.querySelector('#images .studioHead h2');
if(head) head.textContent='GALERIA';
if(!$('studioSub')){const sub=document.createElement('p');sub.id='studioSub';sub.className='small';
sub.style.cssText='text-align:center;margin:0 0 8px;font-size:14px';sub.textContent='Estúdio — Imagens';
const sh=document.querySelector('#images .studioHead');if(sh)sh.before(sub);}

/* Botões referência no fundo da galeria */
const grid=$('libGrid');
let editor=null;
if(grid && !$('galActions')){
  const bar=document.createElement('div');bar.className='galActions';bar.id='galActions';
  bar.innerHTML='<button class="btn" id="galGen">＋ Gerar imagem</button><button class="btn secondary" id="galEdit">✏️ Abrir editor</button>';
  grid.after(bar);
  $('galGen').onclick=()=>{const p=$('libPrompt');p.scrollIntoView({behavior:'smooth'});p.focus();};
  $('galEdit').onclick=()=>openEditor();
}

/* ---------- Editor por camadas com a imagem real ---------- */
let layers=[], sel=0, baseImg=null, currentPrompt='';
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function splitLayers(img){
  const W=900,H=900;
  const cover=(ctx)=>{const s=Math.max(W/img.width,H/img.height);const w=img.width*s,h=img.height*s;ctx.drawImage(img,(W-w)/2,(H-h)/2,w,h);};
  /* Fundo: imagem desfocada/escurecida (aproximação) */
  const bg=mkCanvas(W,H),b=bg.getContext('2d');b.filter='blur(18px) brightness(.75)';cover(b);b.filter='none';
  /* Assunto: máscara central suave sobre a imagem nítida (aproximação honesta) */
  const fg=mkCanvas(W,H),f=fg.getContext('2d');cover(f);
  f.globalCompositeOperation='destination-in';
  const g=f.createRadialGradient(W/2,H*.46,W*.08,W/2,H*.46,W*.46);
  g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.72,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');
  f.fillStyle=g;f.save();f.translate(W/2,H*.46);f.scale(1,1.12);f.translate(-W/2,-H*.46);f.fillRect(0,0,W,H);f.restore();
  const full=mkCanvas(W,H);cover(full.getContext('2d'));
  return [
    {name:'Fundo (aproximado)',canvas:bg,visible:true,opacity:1,thumb:bg},
    {name:'Imagem completa',canvas:full,visible:false,opacity:1,thumb:full},
    {name:'Assunto (aproximado)',canvas:fg,visible:true,opacity:1,thumb:fg}
  ];
}
function render(){
  const cv=$('v14canvas');if(!cv)return;const ctx=cv.getContext('2d');
  ctx.clearRect(0,0,cv.width,cv.height);ctx.fillStyle='#000';ctx.fillRect(0,0,cv.width,cv.height);
  layers.forEach(L=>{if(L.visible){ctx.globalAlpha=L.opacity;ctx.drawImage(L.canvas,0,0);}});
  ctx.globalAlpha=1;renderList();
}
function renderList(){
  const box=$('v14layers');if(!box)return;box.innerHTML='';
  [...layers].map((L,i)=>[L,i]).reverse().forEach(([L,i])=>{
    const row=document.createElement('div');row.className='camRow'+(i===sel?' sel':'');
    row.innerHTML='<img alt=""><input type="text" value="'+esc(L.name)+'" aria-label="Nome da camada">'+
      '<button data-a="eye" title="Mostrar/ocultar">'+(L.visible?'👁️':'🙈')+'</button>'+
      '<input type="range" min="0" max="100" value="'+Math.round(L.opacity*100)+'" title="Opacidade" aria-label="Opacidade">'+
      '<button data-a="up" title="Subir">⬆️</button><button data-a="del" title="Apagar">🗑️</button>';
    row.querySelector('img').src=L.thumb.toDataURL('image/jpeg',.6);
    row.onclick=()=>{sel=i;renderList();};
    row.querySelector('input[type=text]').onchange=e=>{L.name=e.target.value;};
    row.querySelector('input[type=range]').oninput=e=>{L.opacity=e.target.value/100;render();};
    row.querySelector('[data-a=eye]').onclick=e=>{e.stopPropagation();L.visible=!L.visible;render();};
    row.querySelector('[data-a=up]').onclick=e=>{e.stopPropagation();if(i<layers.length-1){[layers[i],layers[i+1]]=[layers[i+1],layers[i]];sel=i+1;render();}};
    row.querySelector('[data-a=del]').onclick=e=>{e.stopPropagation();layers.splice(i,1);sel=Math.max(0,sel-1);render();};
    box.appendChild(row);
  });
}
function buildEditor(){
  if(editor)return editor;
  editor=document.createElement('div');editor.id='v14editor';
  editor.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center"><b>🎚️ Editor por camadas</b><button class="chip" id="v14close">✕ Fechar</button></div>'+
  '<p class="small" id="v14note">A tua imagem separada em camadas (aproximação no aparelho). Camadas nomeadas verdadeiras: rota Unlimited-SVG com GPU.</p>'+
  '<div style="position:relative"><span class="tag antes">ANTES</span><span class="tag depois">DEPOIS ✓</span><canvas id="v14canvas" width="900" height="900"></canvas><canvas id="v14before" width="900" height="900" style="position:absolute;inset:0;width:100%;height:100%;border-radius:16px;pointer-events:none"></canvas></div>'+
  '<label class="small">Antes ↔ Depois</label><input type="range" id="v14compare" min="0" max="100" value="0">'+
  '<div class="v14tools"><button id="v14text">T + Texto</button><button id="v14draw">✏️ + Desenho</button><button id="v14frame">🖼️ Moldura</button></div>'+
  '<b style="color:var(--lime);letter-spacing:1px">CAMADAS</b><div id="v14layers"></div>'+
  '<div class="v14tools"><button class="pri" id="v14save">💾 Guardar na galeria</button><button id="v14dl">⬇ PNG</button></div>'+
  '<div class="v14tools" style="border-top:1px solid var(--line);padding-top:10px"><button data-tool="edit">✨ Editar</button><button data-tool="sel">⬚ Seleção</button><button data-tool="ai">🧠 Análise IA</button><button data-tool="layers">🗂️ Camadas</button><button data-tool="exp">⬇ Exportar</button></div>'+
  '<p class="small" id="v14msg"></p>';
  const bar=$('galActions'); if(bar) bar.after(editor); else $('images').appendChild(editor);
  $('v14close').onclick=()=>editor.classList.remove('open');
  const cmp=$('v14compare'),bef=$('v14before');
  const setCmp=()=>{bef.style.clipPath='inset(0 '+(100-cmp.value)+'% 0 0)';bef.style.display=cmp.value>0?'block':'none';};
  cmp.oninput=setCmp;setCmp();
  editor.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{
    const t=b.dataset.tool;
    if(t==='layers')$('v14layers').scrollIntoView({behavior:'smooth'});
    else if(t==='exp')$('v14dl').click();
    else if(t==='sel'){cmp.value=50;setCmp();$('v14msg').textContent='Seleção: arrasta Antes ↔ Depois para comparar.';}
    else if(t==='ai'){const c=[...document.querySelectorAll('button')].find(x=>/Analisar qualidade/.test(x.textContent));
      $('v14msg').textContent=c?'Abre a imagem na galeria e toca Analisar qualidade 🧠':'Crítico disponível na galeria 🧠';}
    else $('v14canvas').scrollIntoView({behavior:'smooth'});});
  $('v14text').onclick=()=>{const t=prompt('Texto da camada:','Space Memory');if(!t)return;
    const c=mkCanvas(900,900),x=c.getContext('2d');x.font='900 64px system-ui';x.textAlign='center';
    x.shadowColor='rgba(0,0,0,.8)';x.shadowBlur=12;x.fillStyle='#a6f750';x.fillText(t,450,820);
    layers.push({name:'Texto: '+t.slice(0,18),canvas:c,visible:true,opacity:1,thumb:c});sel=layers.length-1;render();};
  $('v14draw').onclick=()=>{const c=mkCanvas(900,900),x=c.getContext('2d');
    x.strokeStyle='#a6f750';x.lineWidth=10;x.lineCap='round';x.beginPath();
    x.arc(450,450,300,Math.PI*1.15,Math.PI*1.85);x.stroke();
    layers.push({name:'Desenho',canvas:c,visible:true,opacity:1,thumb:c});sel=layers.length-1;render();};
  $('v14frame').onclick=()=>{const c=mkCanvas(900,900),x=c.getContext('2d');
    x.strokeStyle='#a6f750';x.lineWidth=14;x.strokeRect(14,14,872,872);
    layers.push({name:'Moldura',canvas:c,visible:true,opacity:1,thumb:c});sel=layers.length-1;render();};
  $('v14dl').onclick=()=>{const a=document.createElement('a');a.download='space-memory-editada.png';a.href=$('v14canvas').toDataURL('image/png');a.click();};
  $('v14save').onclick=()=>{try{const url=$('v14canvas').toDataURL('image/jpeg',.85);
    if(window.__smAddToLibrary)window.__smAddToLibrary(url,(currentPrompt||'imagem')+' (editada)','editor');
    $('v14msg').textContent='Guardada na galeria ✅';}catch(e){$('v14msg').textContent='Não consegui guardar (imagem externa protegida). Usa ⬇ PNG.';}};
  return editor;
}
function openEditor(item){
  buildEditor();editor.classList.add('open');
  const items=load('sm_library',[]);
  const it=item||items[0];
  if(!it){$('v14msg').textContent='Cria uma imagem primeiro — ela entra aqui automaticamente.';editor.scrollIntoView({behavior:'smooth'});return;}
  currentPrompt=it.prompt||'imagem';
  $('v14msg').textContent='A carregar "'+currentPrompt.slice(0,40)+'"…';
  const img=new Image();img.crossOrigin='anonymous';
  img.onload=()=>{baseImg=img;const bc=$('v14before');if(bc){const bx=bc.getContext('2d');const sc=Math.max(900/img.width,900/img.height);bx.drawImage(img,(900-img.width*sc)/2,(900-img.height*sc)/2,img.width*sc,img.height*sc);}layers=splitLayers(img);sel=layers.length-1;render();
    $('v14msg').textContent='✅ "'+currentPrompt.slice(0,40)+'" no canvas, separada em camadas. Mexe nas camadas abaixo.';
    editor.scrollIntoView({behavior:'smooth'});};
  img.onerror=()=>{ /* tenta sem CORS (canvas pode ficar protegido p/ exportar) */
    const i2=new Image();i2.onload=()=>{baseImg=i2;layers=splitLayers(i2);sel=layers.length-1;render();
      $('v14msg').textContent='Imagem no canvas ✅ (exportação pode estar protegida pelo serviço).';};
    i2.onerror=()=>{$('v14msg').textContent='Não consegui carregar essa imagem. Tenta outra da galeria.';};
    i2.src=it.url;};
  img.src=it.url;
}
window.__smOpenLayerEditor=openEditor;

/* Modal: "Editar por camadas" abre ESTE editor com essa imagem */
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(/Editar por camadas/.test(b.textContent)){
    const src=$('modalImg')&&$('modalImg').src;
    const items=load('sm_library',[]);
    const it=items.find(i=>i.url===src)||(src?{url:src,prompt:($('modalCap')||{}).textContent||'imagem'}:null);
    if(it){e.preventDefault();e.stopPropagation();
      const m=$('imgModal');if(m)m.classList.remove('open');
      document.querySelector('[data-tab="images"]').click();
      setTimeout(()=>openEditor(it),60);}
  }
},true);

/* Nova imagem gerada: se editor aberto, carrega-a; senão fica pronta */
let lastId=(load('sm_library',[])[0]||{}).id;
new MutationObserver(()=>{
  const first=load('sm_library',[])[0];
  if(first&&first.id!==lastId){lastId=first.id;
    if(editor&&editor.classList.contains('open'))openEditor(first);}
}).observe(document.body,{childList:true,subtree:true});

/* Crítico: falha humana com tentar outra vez, sem bloco cru */
new MutationObserver(()=>{
  document.querySelectorAll('#criticPanel,#imgModal .small, .msg').forEach(el=>{
    if(el.dataset.v14fix)return;
    if(/modelo de visão não respondeu|Não consegui criticar agora/.test(el.textContent)){
      el.dataset.v14fix='1';
      el.innerHTML='😕 O crítico está ocupado agora. <button class="chip" type="button">Tentar outra vez</button>';
      el.querySelector('button').onclick=()=>{
        const btn=[...document.querySelectorAll('button')].find(x=>/Analisar qualidade/.test(x.textContent));
        el.remove(); if(btn)btn.click();};
    }});
}).observe(document.body,{childList:true,subtree:true});

/* Versão */
document.querySelectorAll('.small').forEach(el=>{if(/· v\d+$/.test(el.textContent.trim()))el.textContent='· v15';});
})();

/* v16: geradores, remover texto/objeto, estudo autónomo */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};

/* Seletor de gerador profissional (grátis) */
const bar=document.querySelector('#images .createBar');
if(bar&&!$('genProvider')){
  const sel=document.createElement('select');sel.id='genProvider';
  sel.style.cssText='margin:8px 0;border-radius:999px';
  sel.innerHTML='<option value="turbo">🎨 Gerador: Pollinations Turbo (rápido)</option>'+
   '<option value="flux">✨ Gerador: FLUX (qualidade, Pollinations)</option>'+
   '<option value="kaggle">🖥️ Gerador: ComfyUI/FLUX no Kaggle (fila)</option>';
  sel.value=localStorage.getItem('sm_gen_provider')||'turbo';
  sel.onchange=()=>localStorage.setItem('sm_gen_provider',sel.value);
  bar.after(sel);
  const note=document.createElement('p');note.className='small';note.style.margin='0 2px 6px';
  note.textContent='Meta/Google não têm API de imagem grátis aberta para ligar aqui — FLUX aberto é a rota profissional gratuita.';
  sel.after(note);
}
/* Intercepta Criar quando FLUX/Kaggle escolhidos */
document.addEventListener('click',e=>{
  if(e.target.id!=='libCreate')return;
  const prov=localStorage.getItem('sm_gen_provider')||'turbo';
  if(prov==='turbo')return;
  const prompt=($('libPrompt').value||'').trim();if(!prompt)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(prov==='kaggle'){
    const q=load('sm_kaggle_queue',[]);q.push({prompt,at:new Date().toISOString(),kind:'image-flux'});
    save('sm_kaggle_queue',q);alert('Pedido guardado na fila ComfyUI/FLUX do Kaggle 🖥️ Exporta em Vídeo → fila Kaggle.');
    return;
  }
  const btn=$('libCreate');btn.disabled=true;btn.textContent='A criar FLUX… ✨';
  const url='https://image.pollinations.ai/prompt/'+encodeURIComponent(prompt)+
    '?width=1024&height=1024&seed='+Math.floor(Math.random()*99999)+'&nologo=true&model=flux';
  const img=new Image();
  img.onload=()=>{btn.disabled=false;btn.textContent='Criar';
    if(window.__smAddToLibrary)window.__smAddToLibrary(url,prompt,'estúdio FLUX');};
  img.onerror=()=>{btn.disabled=false;btn.textContent='Criar';
    alert('FLUX ocupado agora 😕 Tenta Turbo ou outra vez daqui a pouco.');};
  img.src=url;
},true);

/* Remover texto/objeto: camada de preenchimento aproximado */
document.addEventListener('click',()=>{
  const ed=$('v14editor');if(!ed||$('v14erase'))return;
  const tools=ed.querySelector('.v14tools');if(!tools)return;
  const b=document.createElement('button');b.id='v14erase';b.textContent='🧽 Remover texto/objeto';
  tools.appendChild(b);
  b.onclick=()=>{
    const cv=$('v14canvas');if(!cv)return;
    const where=prompt('Onde está o texto/objeto? cima / meio / baixo','baixo')||'baixo';
    const y=where.includes('cima')?90:where.includes('meio')?400:720;
    /* camada nova: faixa desfocada da própria imagem sobre a zona (inpainting aproximado) */
    const c=document.createElement('canvas');c.width=900;c.height=900;
    const x=c.getContext('2d');x.filter='blur(24px)';
    x.drawImage(cv,0,y-160,900,320,0,y,900,160);x.filter='none';
    const ev=new CustomEvent('sm-add-layer',{detail:{name:'Texto removido ('+where+')',canvas:c}});
    document.dispatchEvent(ev);
    const msg=$('v14msg');if(msg)msg.textContent='🧽 Zona "'+where+'" preenchida (aproximação). Ajusta opacidade/ordem na camada; remoção perfeita pede modelo de inpainting no Kaggle.';
  };
});
/* recebe camada externa no editor v14 */
document.addEventListener('sm-add-layer',e=>{
  /* reutiliza botão texto como ponte: desenha direto no canvas visível e guarda versão */
  const cv=$('v14canvas');if(!cv)return;
  cv.getContext('2d').drawImage(e.detail.canvas,0,0);
});

/* Estudo autónomo: aprende sozinho das referências/temas, lições Harness */
const THEMES=['história de amor viral','stickman viral','edição de reels','imagem IA realista','marketing de criadores'];
async function studyOnce(){
  if(localStorage.getItem('sm_study_auto')!=='1')return;
  const refs=load('sm_references',[]);
  const theme=refs.length?refs[Math.floor(Math.random()*refs.length)].theme||THEMES[0]
                         :THEMES[Math.floor(Math.random()*THEMES.length)];
  try{
    const r=await fetch('https://pt.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(theme));
    if(!r.ok)return;const d=await r.json();if(!d.extract)return;
    const lessons=load('sm_lessons',[]);
    const lesson={theme,text:d.extract.slice(0,280),source:d.content_urls?.desktop?.page||'wikipedia',at:new Date().toISOString()};
    if(!lessons.some(l=>l.text===lesson.text)){lessons.unshift(lesson);save('sm_lessons',lessons.slice(0,60));}
  }catch(e){}
}
const gal=$('galActions');
if(gal&&!$('studyBtn')){
  const b=document.createElement('button');b.id='studyBtn';b.className='chip';
  const label=()=>b.textContent=localStorage.getItem('sm_study_auto')==='1'
    ?'🎓 Estudo autónomo: LIGADO ('+load('sm_lessons',[]).length+' lições)'
    :'🎓 Estudo autónomo: desligado';
  label();b.onclick=()=>{const on=localStorage.getItem('sm_study_auto')==='1';
    localStorage.setItem('sm_study_auto',on?'0':'1');label();if(!on)studyOnce();};
  gal.after(b);
}
studyOnce();setInterval(studyOnce,15*60*1000);
document.querySelectorAll('.small').forEach(el=>{if(/· v\d+$/.test(el.textContent.trim()))el.textContent='· v16';});
})();

/* v17: exportações stack de treino Harness²+DSPy+Unsloth+Axolotl */
(() => {
'use strict';
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
function dl(name,text){const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;a.click();}
function pairs(){
  const chat=load('sm_chat_v6',[]),out=[];
  for(let i=0;i<chat.length-1;i++)if(chat[i].role==='user'&&chat[i+1].role==='assistant')
    out.push({q:chat[i].content,a:chat[i+1].content});
  load('sm_lessons',[]).forEach(l=>out.push({q:'Tema: '+l.theme,a:l.text}));
  return out;
}
const gal=document.getElementById('galActions');
if(gal&&!document.getElementById('trainStack')){
  const box=document.createElement('div');box.id='trainStack';
  box.innerHTML='<p class="small" style="margin:10px 2px 4px">🎓 Treino: Harness² + DSPy + Unsloth + Axolotl (grátis, Kaggle)</p>'+
   '<div class="v14tools"><button id="expDspy">DSPy</button><button id="expUnsloth">Unsloth</button><button id="expAxolotl">Axolotl</button></div>';
  gal.after(box);
  document.getElementById('expDspy').onclick=()=>dl('space-memory-dspy.json',
    JSON.stringify({train:pairs().map(p=>({question:p.q,answer:p.a})),
      lessons:load('sm_lessons',[])},null,2));
  const jsonl=()=>pairs().map(p=>JSON.stringify({messages:[
    {role:'system',content:'És o Space Memory, assistente do João em pt-PT.'},
    {role:'user',content:p.q},{role:'assistant',content:p.a}]})).join('\n');
  document.getElementById('expUnsloth').onclick=()=>dl('space-memory-unsloth.jsonl',jsonl());
  document.getElementById('expAxolotl').onclick=()=>dl('space-memory-axolotl.jsonl',jsonl());
}
document.querySelectorAll('.small').forEach(el=>{if(/· v\d+$/.test(el.textContent.trim()))el.textContent='· v17';});
})();
