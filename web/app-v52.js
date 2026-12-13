/* v52: imagem eco/quota, Editor Pro visível, anexo no chat com visão. */
(()=>{'use strict';const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css=document.createElement('style');css.textContent=`
#v52quota,#v52editor{background:#0e1512;border:1px solid #23402f;border-radius:22px;padding:14px;margin:12px 0}
#v52quota select{width:100%;min-height:48px;margin:8px 0}
#v52cv{width:100%;aspect-ratio:1;border-radius:18px;background:repeating-conic-gradient(#222 0 25%,#151515 0 50%) 0 0/28px 28px;touch-action:none}
.v52tabs,.v52row{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}.v52tabs button,.v52row button,.v52row label{flex:1;min-width:30%;min-height:46px;border-radius:14px}
.v52tabs button.on{background:#10b981;color:#04120c;font-weight:900}
.v52grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}.v52grid label{font-size:12px}.v52grid input,.v52grid select{width:100%;min-height:42px}
.v52layer{display:flex;gap:7px;align-items:center;background:#18231e;border-radius:13px;padding:9px;margin:6px 0}.v52layer b{flex:1}
#v52attachPreview{display:none;max-width:760px;margin:0 auto 7px;background:#18231e;border:1px solid #2a4a38;border-radius:15px;padding:8px;align-items:center;gap:9px}
#v52attachPreview img{width:52px;height:52px;object-fit:cover;border-radius:11px}#v52attachPreview span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#v52attachBtn{min-width:50px;min-height:50px;border-radius:50%;font-size:22px}`;
document.head.appendChild(css);
document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v52')el.textContent='· v52';});
/* ---------- quota / qualidade ---------- */
function quotaText(){const q=load('sm_cf_quota',null),today=new Date().toISOString().slice(0,10);
 const used=q&&q.day===today?q.neurons:0,imgs=q&&q.day===today?q.images:0;
 return 'Estimativa neste aparelho hoje: <b>'+used.toLocaleString('pt-PT')+' / 10.000 neurons</b> · '+imgs+' imagem(ns) Cloudflare. '+
 'Eco tenta SDXL-Lightning 768/4 passos; se descontinuado, Phoenix 512/12 (~650, ~15/dia). Alta 1024/25 custava ~2.370 (~4/dia) — foi isso que esgotou. Repõe 00:00 UTC. Repetir o mesmo prompt reutiliza a galeria (0 créditos).';}
function quotaCard(){const images=$('images');if(!images||$('v52quota'))return;
 const d=document.createElement('section');d.id='v52quota';
 d.innerHTML='<h3>💚 Imagem económica</h3><label>Qualidade<select id="v52quality">'+
 '<option value="eco">Eco — SDXL-Lightning rápido / Phoenix 512 (recomendado)</option>'+
 '<option value="alta">Alta — Leonardo Phoenix 1024 (gasta ~4× mais)</option></select></label>'+
 '<p class="small" id="v52quotaText"></p><p class="small">Outras rotas grátis honestas: Hugging Face (crédito pequeno, já esgotado), AI Studio manual grátis na interface, Kaggle SDXL com GPU grátis para lotes. Sem Pollinations/Puter/FLUX, como pediste.</p>';
 const bar=document.querySelector('.createBar');if(bar)bar.after(d);else images.prepend(d);
 const sel=$('v52quality');sel.value=localStorage.getItem('sm_image_quality')||'eco';
 sel.onchange=()=>{localStorage.setItem('sm_image_quality',sel.value);$('v52quotaText').innerHTML=quotaText();};
 $('v52quotaText').innerHTML=quotaText();}
window.addEventListener('sm-quota',()=>{const e=$('v52quotaText');if(e)e.innerHTML=quotaText();});
/* ---------- Editor Pro visível ---------- */
let base=null,over=null,rot=0,flip=1,crop=1,hist=[],future=[],brushOn=false,erase=false,last=null;
const adj={bri:100,con:100,sat:100,hue:0,blur:0,sep:0,gray:0,op:100,scale:100,x:0,y:0};
let blend='source-over',filter='',texts=[],show={base:true,over:true,text:true,draw:true};
let drawCv=document.createElement('canvas');drawCv.width=drawCv.height=900;
function snapshot(){const cv=$('v52cv');if(!cv)return;try{hist.push(cv.toDataURL('image/jpeg',.82));if(hist.length>20)hist.shift();future=[];}catch(e){}}
function draw(push){
 const cv=$('v52cv');if(!cv)return;const x=cv.getContext('2d');
 x.clearRect(0,0,900,900);
 const cover=(img,op,mode,dx,dy,sc)=>{const s=Math.max(900/img.width,900/img.height)*sc*crop;
  x.save();x.globalAlpha=op;x.globalCompositeOperation=mode;x.translate(450+dx,450+dy);x.rotate(rot*Math.PI/180);x.scale(flip,1);
  x.drawImage(img,-img.width*s/2,-img.height*s/2,img.width*s,img.height*s);x.restore();};
 x.filter='brightness('+adj.bri+'%) contrast('+adj.con+'%) saturate('+adj.sat+'%) hue-rotate('+adj.hue+'deg) blur('+adj.blur+'px) sepia('+adj.sep+'%) grayscale('+adj.gray+'%) '+filter;
 if(base&&show.base)cover(base,1,'source-over',0,0,1);x.filter='none';
 if(over&&show.over)cover(over,adj.op/100,blend,adj.x,adj.y,adj.scale/100);
 if(show.draw)x.drawImage(drawCv,0,0);
 if(show.text)texts.forEach(t=>{x.save();x.font='900 '+t.size+'px system-ui';x.textAlign='center';
  x.shadowColor='rgba(0,0,0,.85)';x.shadowBlur=10;x.fillStyle=t.color;x.fillText(t.text,t.x,t.y);x.restore();});
 if(push)snapshot();
}
function loadImg(src,cb){const img=new Image();img.crossOrigin='anonymous';
 img.onload=()=>cb(img);img.onerror=()=>{const i=new Image();i.onload=()=>cb(i);i.src=src;};img.src=src;}
function loadLatest(){const it=load('sm_library',[])[0];const src=($('modalImg')&&$('modalImg').src)||(it&&it.url);
 if(!src){msg('Cria ou envia uma imagem primeiro.');return;}
 loadImg(src,img=>{base=img;hist=[];draw(true);msg('✅ Imagem no Editor Pro. Ajusta luz/contraste ou adiciona camada.');});}
function msg(t){const e=$('v52msg');if(e)e.textContent=t;}
function layersUI(){const box=$('v52layers');if(!box)return;
 box.innerHTML=[['base','🖼️ Imagem base'],['over','🧩 Imagem adicionada'],['draw','🖌️ Pincel'],['text','T Texto']].map(([k,n])=>
 '<div class="v52layer"><b>'+n+'</b><button class="chip" data-v52layer="'+k+'">'+(show[k]?'👁️ Mostrar':'🙈 Oculta')+'</button></div>').join('');
 box.querySelectorAll('[data-v52layer]').forEach(b=>b.onclick=()=>{show[b.dataset.v52layer]=!show[b.dataset.v52layer];layersUI();draw();});}
function editor(){const images=$('images');if(!images||$('v52editor'))return;
 const d=document.createElement('section');d.id='v52editor';
 const sliders=[['bri','☀️ Luz',40,180],['con','◐ Contraste',40,200],['sat','🌈 Saturação',0,220],['hue','🎨 Matiz',-180,180],['blur','💧 Desfoque',0,12],['sep','🟤 Sépia',0,100],['gray','⬛ Preto/branco',0,100],['op','👻 Opacidade camada',0,100],['scale','↔️ Tamanho camada',20,220],['x','Mover ↔',-450,450],['y','Mover ↕',-450,450]]
 .map(a=>'<label>'+a[1]+'<input type="range" data-adj="'+a[0]+'" min="'+a[2]+'" max="'+a[3]+'" value="'+adj[a[0]]+'"></label>').join('');
 d.innerHTML='<h3>🎛️ Editor Pro — Photoshop</h3><canvas id="v52cv" width="900" height="900"></canvas>'+
 '<div class="v52tabs">'+['Ajustes','Efeitos','Camadas','Texto','Pincel','Cortar'].map((t,i)=>'<button type="button" class="'+(i===0?'on':'')+'">'+t+'</button>').join('')+'</div>'+
 '<div class="v52grid">'+sliders+
 '<label>Mesclagem<select id="v52blend"><option value="source-over">Normal</option><option value="multiply">Multiplicar</option><option value="overlay">Sobrepor</option><option value="screen">Ecrã</option><option value="soft-light">Luz suave</option><option value="darken">Escurecer</option><option value="lighten">Clarear</option></select></label>'+
 '<label>Efeito<select id="v52filter"><option value="">Nenhum</option><option value="saturate(165%) contrast(115%)">Vivo</option><option value="sepia(38%) saturate(135%)">Quente</option><option value="hue-rotate(18deg) saturate(115%)">Frio</option><option value="sepia(55%) contrast(90%)">Vintage</option><option value="contrast(140%) brightness(92%)">Dramático</option></select></label></div>'+
 '<div class="v52row"><label class="btn secondary" style="text-align:center;padding:13px">➕ Adicionar imagem<input id="v52add" type="file" accept="image/*" hidden></label>'+
 '<label class="btn secondary" style="text-align:center;padding:13px">📂 Abrir foto<input id="v52open" type="file" accept="image/*" hidden></label>'+
 '<button class="btn secondary" id="v52latest">🖼️ Última da galeria</button></div>'+
 '<div class="v52row"><input id="v52text" placeholder="Texto para adicionar" style="flex:2;min-height:46px"><input id="v52color" type="color" value="#10b981" style="flex:0 0 58px;min-height:46px"><button class="btn secondary" id="v52addText">T Adicionar</button></div>'+
 '<div class="v52row"><button class="btn secondary" id="v52brush">🖌️ Pincel</button><button class="btn secondary" id="v52erase">🧽 Borracha</button>'+
 '<button class="btn secondary" id="v52rot">⟳ Rodar</button><button class="btn secondary" id="v52flip">⇋ Espelhar</button>'+
 '<button class="btn secondary" id="v52crop">✂️ Cortar/zoom</button></div>'+
 '<div id="v52layers"></div>'+
 '<div class="v52row"><button class="btn secondary" id="v52undo">↩️ Desfazer</button><button class="btn secondary" id="v52redo">↪️ Refazer</button>'+
 '<button class="btn" id="v52save">💾 Guardar</button><button class="btn secondary" id="v52dl">⬇ PNG</button></div>'+
 '<p class="small" id="v52msg">Tudo visível aqui: luz, contraste, saturação, efeitos, camadas, mesclagem, texto, pincel, cortar, rodar e histórico.</p>';
 const anchor=$('v52quota')||document.querySelector('.createBar');
 if(anchor)anchor.after(d);else images.appendChild(d);
 d.querySelectorAll('[data-adj]').forEach(el=>el.addEventListener('input',()=>{adj[el.dataset.adj]=+el.value;draw();}));
 d.querySelectorAll('[data-adj]').forEach(el=>el.addEventListener('change',()=>snapshot()));
 $('v52blend').onchange=e=>{blend=e.target.value;draw(true);};
 $('v52filter').onchange=e=>{filter=e.target.value;draw(true);};
 $('v52add').onchange=e=>{const f=e.target.files[0];if(f)loadImg(URL.createObjectURL(f),img=>{over=img;show.over=true;layersUI();draw(true);msg('🧩 Camada adicionada: usa mesclagem/opacidade/tamanho/posição.');});};
 $('v52open').onchange=e=>{const f=e.target.files[0];if(f)loadImg(URL.createObjectURL(f),img=>{base=img;hist=[];draw(true);msg('📂 Foto aberta no editor.');});};
 $('v52latest').onclick=loadLatest;
 $('v52addText').onclick=()=>{const t=$('v52text').value.trim();if(!t)return;
  texts.push({text:t,x:450,y:820,size:64,color:$('v52color').value});show.text=true;layersUI();draw(true);};
 $('v52brush').onclick=()=>{brushOn=!brushOn;erase=false;msg(brushOn?'🖌️ Pincel ligado: desenha no canvas.':'Pincel desligado.');};
 $('v52erase').onclick=()=>{brushOn=true;erase=true;msg('🧽 Borracha ligada.');};
 $('v52rot').onclick=()=>{rot=(rot+90)%360;draw(true);};
 $('v52flip').onclick=()=>{flip*=-1;draw(true);};
 $('v52crop').onclick=()=>{crop=crop>=1.8?1:crop+.2;draw(true);msg('✂️ Zoom/corte '+Math.round(crop*100)+'%');};
 $('v52undo').onclick=()=>{if(hist.length<2)return;future.push(hist.pop());loadImg(hist[hist.length-1],img=>{base=img;over=null;texts=[];drawCv.getContext('2d').clearRect(0,0,900,900);draw();});};
 $('v52redo').onclick=()=>{const u=future.pop();if(u)loadImg(u,img=>{base=img;hist.push(u);draw();});};
 $('v52save').onclick=()=>{try{const url=$('v52cv').toDataURL('image/jpeg',.9);
  if(window.__smAddToLibrary)window.__smAddToLibrary(url,'imagem editada Editor Pro','editor');msg('✅ Guardada na galeria.');}
  catch(e){msg('Guardar protegido; usa ⬇ PNG.');}};
 $('v52dl').onclick=()=>{const a=document.createElement('a');a.download='space-memory-editor-pro.png';a.href=$('v52cv').toDataURL('image/png');a.click();};
 const cv=$('v52cv');
 const pos=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*900/r.width,y:(e.clientY-r.top)*900/r.height};};
 cv.addEventListener('pointerdown',e=>{if(!brushOn)return;last=pos(e);cv.setPointerCapture(e.pointerId);});
 cv.addEventListener('pointermove',e=>{if(!brushOn||!last)return;const p=pos(e),g=drawCv.getContext('2d');
  g.globalCompositeOperation=erase?'destination-out':'source-over';g.strokeStyle=$('v52color').value;
  g.lineWidth=erase?34:14;g.lineCap='round';g.beginPath();g.moveTo(last.x,last.y);g.lineTo(p.x,p.y);g.stroke();last=p;draw();});
 cv.addEventListener('pointerup',()=>{if(last)snapshot();last=null;});
 layersUI();loadLatest();
}
/* ---------- anexo no chat ---------- */
let attachment=null,attBusy=false;
function attachUI(){const row=$('composerRow'),form=$('composer');if(!row||!form||$('v52attachBtn'))return;
 const btn=document.createElement('button');btn.type='button';btn.id='v52attachBtn';btn.className='icon secondary';
 btn.textContent='＋';btn.title='Anexar imagem ou ficheiro';btn.setAttribute('aria-label','Anexar imagem ou ficheiro');
 const input=document.createElement('input');input.type='file';input.id='v52attachInput';input.hidden=true;
 input.accept='image/*,.txt,.md,.json,.csv,.pdf,text/*';
 const prev=document.createElement('div');prev.id='v52attachPreview';
 prev.innerHTML='<img alt="" hidden><span></span><button type="button" class="chip">✕</button>';
 row.prepend(btn);form.prepend(prev);document.body.appendChild(input);
 btn.onclick=()=>input.click();
 prev.querySelector('button').onclick=()=>{attachment=null;input.value='';prev.style.display='none';};
 input.onchange=()=>{const f=input.files[0];if(!f)return;attachment=f;
  prev.style.display='flex';prev.querySelector('span').textContent='📎 '+f.name+' ('+Math.max(1,Math.round(f.size/1024))+' KB)';
  const img=prev.querySelector('img');
  if(f.type.startsWith('image/')){img.src=URL.createObjectURL(f);img.hidden=false;}else img.hidden=true;
  const t=$('text');if(t)t.focus();};
 form.addEventListener('submit',async e=>{
  if(!attachment||attBusy)return;
  e.preventDefault();e.stopImmediatePropagation();attBusy=true;
  const f=attachment,q=($('text').value||'').trim()||'Analisa este anexo.';
  attachment=null;input.value='';prev.style.display='none';$('text').value='';
  let context='';
  try{
   if(f.type.startsWith('image/')){
    const url=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f);});
    if(window.__smAddToLibrary)window.__smAddToLibrary(url,'anexo: '+f.name,'anexo chat');
    const out=window.__smAnalyseImage?await window.__smAnalyseImage(url,f.name):{text:'Imagem anexada e guardada na galeria.',model:'local'};
    context='[Imagem anexada: '+f.name+'. Análise visual ('+out.model+'): '+out.text+']\n';
   }else if(f.type.startsWith('text/')||/\.(txt|md|json|csv)$/i.test(f.name)){
    context='[Ficheiro anexado: '+f.name+']\n'+(await f.text()).slice(0,6000)+'\n';
   }else context='[Ficheiro anexado: '+f.name+' ('+f.type+'). Não consigo ler este formato diretamente; pede texto ou imagem se precisares do conteúdo.]\n';
  }catch(err){context='[Anexo '+f.name+': não consegui analisar ('+err.message+').]\n';}
  attBusy=false;
  const t=$('text');t.value=context+'Pergunta do João: '+q;
  form.requestSubmit();
 },true);
}
function boot(){quotaCard();editor();attachUI();}
boot();let queued=false;
new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;boot();});})
 .observe(document.body,{childList:true,subtree:true});
try{const L=load('sm_learnings',[]);const t='v52: Leonardo alta esgotava quota em 4 imagens; eco SDXL-Lightning/Phoenix512, cache reutiliza, quota visivel reset UTC; editor pro completo visivel; anexo chat imagem/ficheiro com visao.';
if(!L.some(x=>(x.text||x)===t)){L.push({kind:'correcao',text:t});save('sm_learnings',L.slice(-120));}}catch(e){}
window.__smV52={quotaText,draw,loadLatest};
})();
