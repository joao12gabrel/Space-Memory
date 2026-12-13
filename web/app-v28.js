/* Space Memory v28 — inteligência de edição + criação programada.
   1) Identificar objetos: COCO-SSD (TensorFlow.js, Apache-2.0) lazy-load
      só no editor; objetos viram regiões nomeadas (mostrar/ocultar,
      selecionar, remover aprox., exportar). Falha -> aproximação atual.
   2) Vetores: quantização de cor + traçado por faixas -> SVG com grupos
      nomeados por cor (aproximação no aparelho; verdadeiro = Unlimited-SVG GPU).
   3) CFG/seed/passos: geradores grátis não expõem CFG/passos;
      CFG mapeia para força do prompt + fica guardado p/ fila ComfyUI/Kaggle.
   4) Estúdio programado: arte por código (canvas, seed) + vídeo WebM
      animado quando o telemóvel suporta. Rotulado "programado", não IA. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const PT={person:'pessoa',cat:'gato',dog:'cão',car:'carro',bicycle:'bicicleta',motorcycle:'mota',bus:'autocarro',train:'comboio',bird:'pássaro',horse:'cavalo',chair:'cadeira',couch:'sofá',bed:'cama','dining table':'mesa',tv:'televisão',laptop:'portátil','cell phone':'telemóvel',book:'livro',clock:'relógio',bottle:'garrafa',cup:'copo',bowl:'taça',umbrella:'guarda-chuva',handbag:'mala',tie:'gravata',kite:'papagaio',skateboard:'skate',surfboard:'prancha',banana:'banana',apple:'maçã',orange:'laranja',pizza:'pizza',cake:'bolo',flower:'flor',tree:'árvore'};

const css=document.createElement('style');css.textContent=`
#v28tools{background:#121a08;border:1px solid #2a3a1a;border-radius:16px;padding:10px;margin:10px 0}
#v28tools .row{display:flex;gap:8px;flex-wrap:wrap}
#v28tools button{flex:1;min-width:44%;min-height:48px;background:#1c1c1c;color:#fff;border:1px solid var(--line);border-radius:13px;padding:10px 6px;font-weight:750;cursor:pointer}
#v28tools button.pri{background:var(--lime);color:#0a1400;border:0}
.objRow{display:flex;align-items:center;gap:8px;background:#161616;border:1px solid var(--line);border-radius:12px;padding:8px;margin:6px 0}
.objRow.sel{border-color:var(--lime)}
.objRow b{flex:1;font-size:14px}
.objRow button{flex:0 0 auto;min-width:44px;min-height:44px;padding:6px}
#v28overlay{position:absolute;inset:0;pointer-events:none}
#v28overlay .box{position:absolute;border:2px solid var(--lime);border-radius:6px}
#v28overlay .box span{position:absolute;top:-22px;left:0;background:var(--lime);color:#0a1400;font-size:11px;font-weight:800;padding:2px 6px;border-radius:6px;white-space:nowrap}
#v28adv{background:#121212;border:1px solid var(--line);border-radius:16px;padding:10px 12px;margin:10px 0}
#v28adv summary{font-weight:800;cursor:pointer;min-height:44px;display:flex;align-items:center}
#v28adv label{display:block;font-size:13px;margin:8px 0 2px}
#v28adv input[type=range]{width:100%;min-height:36px}
#v28prog{width:100%;border-radius:16px;display:none;margin-top:8px;background:#000}`;
document.head.appendChild(css);

/* ---------- painel no editor ---------- */
let objects=[], selObj=-1, model=null, modelLoading=null;
function status(t){const s=$('v28status');if(s)s.textContent=t;}
function injectEditor(){
  const ed=$('v14editor'); if(!ed||$('v28tools'))return;
  const box=document.createElement('div');box.id='v28tools';
  box.innerHTML='<b style="color:var(--lime)">🔍 Objetos &amp; vetores</b>'+
   '<div class="row" style="margin-top:8px"><button class="pri" id="v28detect">🔍 Identificar objetos</button>'+
   '<button id="v28svg">✒️ Vetorizar SVG</button></div>'+
   '<p class="small" id="v28status">Deteção real no aparelho (COCO-SSD, ~5 MB, só carrega ao tocar). Vetor = aproximação por cores.</p>'+
   '<div id="v28objs"></div>';
  const layersHead=[...ed.querySelectorAll('b')].find(b=>/CAMADAS/.test(b.textContent));
  if(layersHead)layersHead.before(box);else ed.appendChild(box);
  const wrap=$('v14canvas')&&$('v14canvas').parentElement;
  if(wrap&&!$('v28overlay')){const ov=document.createElement('div');ov.id='v28overlay';wrap.appendChild(ov);}
  $('v28detect').onclick=detect;
  $('v28svg').onclick=vectorize;
}
new MutationObserver(injectEditor).observe(document.body,{childList:true,subtree:true});
injectEditor();

function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s);});}
async function getModel(){
  if(model)return model;
  if(!modelLoading)modelLoading=(async()=>{
    status('A carregar modelo de deteção (só desta vez)…');
    await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.17.0/dist/tf.min.js');
    await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js');
    model=await window.cocoSsd.load({base:'lite_mobilenet_v2'});
    return model;
  })();
  return modelLoading;
}
async function detect(){
  const cv=$('v14canvas'); if(!cv){status('Abre uma imagem no editor primeiro.');return;}
  try{
    const m=await getModel();
    status('A identificar objetos…');
    const preds=await m.detect(cv,12,0.45);
    objects=preds.map((p,i)=>({name:(PT[p.class]||p.class)+' '+(i+1),cls:p.class,score:p.score,
      x:p.bbox[0],y:p.bbox[1],w:p.bbox[2],h:p.bbox[3],visible:true}));
    selObj=objects.length?0:-1;
    status(objects.length?('✅ '+objects.length+' objeto(s) identificado(s) — são regiões nomeadas, mexe nelas abaixo.')
      :'Nenhum objeto conhecido nesta imagem. Ficam as camadas Fundo/Assunto (aproximação).');
    renderObjects();
    const lessons=load('sm_lessons',[]);
    lessons.push({t:'Objetos identificados viram regiões nomeadas editáveis; deteção COCO-SSD corre no aparelho, sem servidor.',at:Date.now(),src:'v28'});
    save('sm_lessons',lessons.slice(-80));
  }catch(e){
    status('😕 Deteção indisponível agora (rede/modelo). Ficam Fundo/Assunto aproximados — tenta outra vez com internet.');
  }
}
function renderObjects(){
  const ov=$('v28overlay'),list=$('v28objs'); if(!list)return;
  if(ov)ov.innerHTML=objects.map((o,i)=>o.visible?
    '<div class="box" style="left:'+(o.x/9)+'%;top:'+(o.y/9)+'%;width:'+(o.w/9)+'%;height:'+(o.h/9)+'%;'+(i===selObj?'border-color:#fff':'')+'"><span>'+esc(o.name)+' '+Math.round(o.score*100)+'%</span></div>':'').join('');
  list.innerHTML='';
  objects.forEach((o,i)=>{
    const row=document.createElement('div');row.className='objRow'+(i===selObj?' sel':'');
    row.innerHTML='<b>'+esc(o.name)+'</b><span class="small">'+Math.round(o.score*100)+'%</span>'+
      '<button data-a="eye" aria-label="Mostrar/ocultar">'+(o.visible?'👁️':'🙈')+'</button>'+
      '<button data-a="rm" aria-label="Remover região">🧽</button>'+
      '<button data-a="exp" aria-label="Exportar região">⬇</button>';
    row.onclick=()=>{selObj=i;renderObjects();};
    row.querySelector('[data-a=eye]').onclick=e=>{e.stopPropagation();o.visible=!o.visible;renderObjects();};
    row.querySelector('[data-a=rm]').onclick=e=>{e.stopPropagation();removeRegion(o);};
    row.querySelector('[data-a=exp]').onclick=e=>{e.stopPropagation();exportRegion(o);};
    list.appendChild(row);
  });
}
function removeRegion(o){
  const cv=$('v14canvas');if(!cv)return;const x=cv.getContext('2d');
  /* preenchimento aproximado: faixa vizinha desfocada sobre a região */
  const sx=Math.max(0,o.x-o.w*0.6);
  x.save();x.filter='blur(14px)';
  x.drawImage(cv,sx,o.y,Math.max(10,o.w*0.6),o.h,o.x-8,o.y-8,o.w+16,o.h+16);
  x.restore();x.filter='none';
  status('🧽 "'+o.name+'" removido (preenchimento aproximado no aparelho; perfeito pede inpainting GPU/Kaggle). Guarda na galeria se ficou bem.');
  o.visible=false;renderObjects();
}
function exportRegion(o){
  const cv=$('v14canvas');if(!cv)return;
  const c=document.createElement('canvas');c.width=Math.max(1,o.w);c.height=Math.max(1,o.h);
  c.getContext('2d').drawImage(cv,o.x,o.y,o.w,o.h,0,0,o.w,o.h);
  const a=document.createElement('a');a.download=o.name.replace(/\s+/g,'-')+'.png';
  a.href=c.toDataURL('image/png');a.click();
}

/* ---------- vetorização SVG (quantização + faixas) ---------- */
function vectorize(){
  const cv=$('v14canvas');if(!cv){status('Abre uma imagem no editor primeiro.');return;}
  status('A vetorizar por cores…');
  const S=140,small=document.createElement('canvas');small.width=S;small.height=S;
  const sx=small.getContext('2d');sx.drawImage(cv,0,0,S,S);
  let data;try{data=sx.getImageData(0,0,S,S).data;}
  catch(e){status('Imagem protegida pelo serviço — guarda primeiro na galeria e edita a cópia.');return;}
  /* paleta: 8 cores mais frequentes (bins 4 bits) */
  const bins={};
  for(let i=0;i<data.length;i+=4){const k=(data[i]>>5)+','+(data[i+1]>>5)+','+(data[i+2]>>5);
    bins[k]=(bins[k]||0)+1;}
  const pal=Object.entries(bins).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k])=>{
    const[r,g,b]=k.split(',').map(Number);return[r*32+16,g*32+16,b*32+16];});
  const hex=c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');
  const groups=pal.map(()=>[]);
  for(let y=0;y<S;y++){let run=-1,start=0;
    for(let x=0;x<=S;x++){
      let idx=-1;
      if(x<S){const i=(y*S+x)*4;let best=1e12;
        pal.forEach((c,ci)=>{const d=(data[i]-c[0])**2+(data[i+1]-c[1])**2+(data[i+2]-c[2])**2;
          if(d<best){best=d;idx=ci;}});}
      if(idx!==run){if(run>=0)groups[run].push('<rect x="'+start+'" y="'+y+'" width="'+(x-start)+'" height="1"/>');
        run=idx;start=x;}
    }}
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+S+' '+S+'">'+
    groups.map((g,i)=>'<g id="cor-'+(i+1)+'" fill="'+hex(pal[i])+'">'+g.join('')+'</g>').join('')+'</svg>';
  const a=document.createElement('a');a.download='space-memory-vetor.svg';
  a.href='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);a.click();
  window.__smLastSvg=svg;openSvgViewer(svg);
  status('✒️ SVG gerado e aberto no editor de código: 8 grupos de cor nomeados (cor-1…cor-8), editáveis. Aproximação no aparelho; camadas nomeadas verdadeiras = Unlimited-SVG com GPU.');
}

/* ---------- CFG/seed/passos + estúdio programado ---------- */
function injectAdvanced(){
  const bar=$('galActions');if(!bar||$('v28adv'))return;
  const p=Object.assign({cfg:7,seed:'',steps:28,model:'nano'},load('sm_gen_params',{}));
  const d=document.createElement('details');d.id='v28adv';
  d.innerHTML='<summary>🎛️ Avançado — CFG, seed, passos &amp; arte programada</summary>'+
   '<label>Modelo <select id="v28model"><option value="auto">Automático grátis (Cloudflare/HF)</option><option value="stickman">Stickman por código</option><option value="programmed">Arte programada</option></select></label>'+
   '<label>CFG (força do prompt): <b id="v28cfgv">'+p.cfg+'</b> — o serviço grátis não expõe CFG; mapeia p/ força do prompt e fica guardado p/ ComfyUI/Kaggle</label>'+
   '<input type="range" id="v28cfg" min="1" max="15" step="0.5" value="'+p.cfg+'">'+
   '<label>Passos: <b id="v28stepsv">'+p.steps+'</b> (idem: guardado p/ Kaggle)</label>'+
   '<input type="range" id="v28steps" min="10" max="50" step="1" value="'+p.steps+'">'+
   '<label>Seed (vazio = aleatória; mesma seed + prompt = imagem parecida)</label>'+
   '<input id="v28seed" inputmode="numeric" placeholder="Ex.: 12345" value="'+esc(p.seed)+'">'+
   '<div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">'+
   '<button class="btn" id="v28gen" style="flex:1;min-height:48px">Criar com parâmetros</button>'+
   '<button class="btn secondary" id="v28code" style="flex:1;min-height:48px">🎨 Arte programada (código)</button>'+
   '<button class="btn secondary" id="v28vid" style="flex:1;min-height:48px">🎬 Vídeo programado (WebM)</button></div>'+
   '<canvas id="v28prog" width="720" height="720"></canvas>'+
   '<p class="small" id="v28advmsg">Arte/vídeo programados são desenhados por código com seed — não é modelo de IA, é o nosso motor.</p>';
  bar.after(d);
  $('v28model').value=p.model;
  const saveP=()=>save('sm_gen_params',{cfg:+$('v28cfg').value,steps:+$('v28steps').value,
    seed:$('v28seed').value.trim(),model:$('v28model').value});
  $('v28cfg').oninput=e=>{$('v28cfgv').textContent=e.target.value;saveP();};
  $('v28steps').oninput=e=>{$('v28stepsv').textContent=e.target.value;saveP();};
  $('v28seed').onchange=saveP;$('v28model').onchange=saveP;
  $('v28gen').onclick=genParams;
  $('v28code').onclick=()=>programmed(false);
  $('v28vid').onclick=()=>programmed(true);
}
new MutationObserver(injectAdvanced).observe(document.body,{childList:true,subtree:true});
injectAdvanced();

function genParams(){
  const prompt=($('libPrompt')||{}).value||'';
  if(!prompt.trim()){$('v28advmsg').textContent='Escreve a descrição na barra da galeria primeiro 👆';return;}
  const cfg=+$('v28cfg').value,seed=$('v28seed').value.trim()||String(Math.floor(Math.random()*999999));
  const strength=cfg>=10?', ultra detailed, exact composition, sharp focus':cfg>=6?', detailed, sharp focus':'';
  const url='https://sm-gen.local/?p='+encodeURIComponent(prompt+strength)+'&seed='+encodeURIComponent(seed);
  $('v28advmsg').textContent='A criar (seed '+seed+', CFG '+cfg+' como força do prompt)… respeita a fila grátis.';
  const img=new Image();img.crossOrigin='anonymous';
  img.onload=()=>{if(window.__smAddToLibrary)window.__smAddToLibrary(url,prompt+' [seed '+seed+' CFG '+cfg+']','estúdio parâmetros');
    $('v28advmsg').textContent='✅ Na galeria (seed '+seed+'). Mesma seed + prompt repete o estilo.';};
  img.onerror=()=>{$('v28advmsg').textContent='😕 Serviço ocupado/limite — espera ~60s e tenta outra vez.';};
  img.src=url;
}

/* arte programada determinística por seed+prompt */
function rng(seedStr){let h=2166136261;for(const c of seedStr)h=Math.imul(h^c.charCodeAt(0),16777619);
  return()=>{h=Math.imul(h^h>>>15,2246822507);h^=h>>>13;return(h>>>0)/4294967296;};}
function drawProgrammed(ctx,W,H,prompt,seed,t){
  const r=rng(seed+prompt),hue=Math.floor(r()*360);
  const g=ctx.createLinearGradient(0,0,W,H);
  g.addColorStop(0,'hsl('+hue+',70%,12%)');g.addColorStop(1,'hsl('+((hue+90)%360)+',75%,26%)');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  for(let i=0;i<46;i++){const x=r()*W,y=r()*H,rad=8+r()*90;
    ctx.globalAlpha=.16+r()*.5;ctx.fillStyle='hsl('+((hue+i*23)%360)+',85%,'+(45+r()*30)+'%)';
    ctx.beginPath();
    if(i%3===0)ctx.arc(x+Math.sin(t/700+i)*14,y+Math.cos(t/900+i)*14,rad,0,7);
    else if(i%3===1)ctx.rect(x,y,rad*1.6,rad);
    else{ctx.moveTo(x,y-rad);ctx.lineTo(x+rad,y+rad);ctx.lineTo(x-rad,y+rad);ctx.closePath();}
    ctx.fill();}
  ctx.globalAlpha=1;
  for(let i=0;i<130;i++){ctx.fillStyle='#fff';ctx.globalAlpha=.3+r()*.7;
    ctx.beginPath();ctx.arc(r()*W,(r()*H+t/28)%H,1+r()*2.4,0,7);ctx.fill();}
  ctx.globalAlpha=1;ctx.textAlign='center';
  ctx.font='900 44px system-ui';ctx.shadowColor='rgba(0,0,0,.85)';ctx.shadowBlur=14;
  ctx.fillStyle='#a6f750';
  const words=(prompt||'Space Memory').slice(0,42);
  ctx.fillText(words,W/2,H-56);
  ctx.font='700 24px system-ui';ctx.fillStyle='#fff';
  ctx.fillText('arte programada · seed '+seed,W/2,H-22);
}
async function programmed(video){
  const cv=$('v28prog');if(!cv)return;cv.style.display='block';
  const prompt=($('libPrompt')||{}).value||'Space Memory';
  const seed=$('v28seed').value.trim()||String(Math.floor(Math.random()*999999));
  const ctx=cv.getContext('2d');
  if(!video){
    drawProgrammed(ctx,720,720,prompt,seed,0);
    try{const url=cv.toDataURL('image/jpeg',.88);
      if(window.__smAddToLibrary)window.__smAddToLibrary(url,prompt+' [programada seed '+seed+']','arte programada');
      $('v28advmsg').textContent='🎨 Arte programada guardada na galeria (seed '+seed+').';}
    catch(e){$('v28advmsg').textContent='Arte desenhada ✅ (guardar falhou).';}
    return;
  }
  if(!cv.captureStream||!window.MediaRecorder){
    $('v28advmsg').textContent='Este browser não grava vídeo do canvas. A imagem programada funciona 🎨';return;}
  $('v28advmsg').textContent='🎬 A gravar vídeo programado (4s)…';
  const stream=cv.captureStream(30),rec=new MediaRecorder(stream,{mimeType:'video/webm'}),chunks=[];
  rec.ondataavailable=e=>chunks.push(e.data);
  rec.onstop=()=>{const blob=new Blob(chunks,{type:'video/webm'});
    const a=document.createElement('a');a.download='space-memory-programado.webm';
    a.href=URL.createObjectURL(blob);a.click();
    $('v28advmsg').textContent='🎬 Vídeo programado descarregado (WebM, seed '+seed+').';};
  rec.start();const t0=performance.now();
  (function frame(now){drawProgrammed(ctx,720,720,prompt,seed,now-t0);
    if(now-t0<4000)requestAnimationFrame(frame);else rec.stop();})(t0);
}


/* ---------- editor de código SVG ---------- */
let lastSvg='';
function openSvgViewer(svg){
  lastSvg=svg||lastSvg; if(!lastSvg)return;
  let m=$('v28svgModal');
  if(!m){m=document.createElement('div');m.id='v28svgModal';
    m.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.92);overflow:auto;padding:14px;box-sizing:border-box';
    m.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center"><b style="color:var(--lime)">✒️ Código SVG da imagem</b><button class="chip" id="v28svgClose">✕ Fechar</button></div>'+
    '<img id="v28svgPrev" alt="Pré-visualização SVG" style="width:100%;border-radius:16px;background:#111;margin:10px 0">'+
    '<textarea id="v28svgCode" spellcheck="false" style="width:100%;min-height:180px;box-sizing:border-box;background:#0d0d0d;color:#c8f7a0;border:1px solid var(--line);border-radius:14px;padding:10px;font:12px monospace"></textarea>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'+
    '<button class="btn" id="v28svgApply" style="flex:1;min-height:48px">▶️ Pré-visualizar edição</button>'+
    '<button class="btn secondary" id="v28svgCopy" style="flex:1;min-height:48px">📋 Copiar código</button>'+
    '<button class="btn secondary" id="v28svgDl" style="flex:1;min-height:48px">⬇ SVG</button>'+
    '<button class="btn secondary" id="v28svgSave" style="flex:1;min-height:48px">💾 Guardar na galeria</button></div>'+
    '<p class="small">Grupos cor-1…cor-8 são editáveis: muda fill="#…" para trocar cores. Aproximação vetorial no aparelho.</p>';
    document.body.appendChild(m);
    $('v28svgClose').onclick=()=>m.remove();
    $('v28svgApply').onclick=()=>{lastSvg=$('v28svgCode').value;previewSvg();};
    $('v28svgCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('v28svgCode').value);
      $('v28svgCopy').textContent='✅ Copiado';}catch(e){$('v28svgCode').select();document.execCommand('copy');}};
    $('v28svgDl').onclick=()=>{const a=document.createElement('a');a.download='space-memory.svg';
      a.href='data:image/svg+xml;charset=utf-8,'+encodeURIComponent($('v28svgCode').value);a.click();};
    $('v28svgSave').onclick=()=>{const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent($('v28svgCode').value);
      if(window.__smAddToLibrary)window.__smAddToLibrary(url,'SVG editado (código)','vetor SVG');
      $('v28svgSave').textContent='✅ Guardado';};
  }
  $('v28svgCode').value=lastSvg;previewSvg();
  function previewSvg(){$('v28svgPrev').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(lastSvg);}
}
window.__smOpenSvgViewer=openSvgViewer;

/* Galeria: botão Gerar SVG (código) no modal da imagem IA */
new MutationObserver(()=>{
  const modal=$('imgModal');if(!modal||$('v28modalSvg'))return;
  const row=modal.querySelector('.row');if(!row)return;
  const b=document.createElement('button');b.className='btn secondary';b.id='v28modalSvg';
  b.textContent='✒️ Gerar SVG (código)';row.appendChild(b);
  b.onclick=()=>{
    const src=$('modalImg')&&$('modalImg').src;if(!src)return;
    modal.classList.remove('open');
    const tab=document.querySelector('[data-tab="images"]');if(tab)tab.click();
    const items=load('sm_library',[]);const it=items.find(i=>i.url===src)||{url:src,prompt:'imagem'};
    if(window.__smOpenLayerEditor)window.__smOpenLayerEditor(it);
    setTimeout(()=>{const v=$('v28svg');if(v)v.click();},900);
  };
}).observe(document.body,{childList:true,subtree:true});

/* lições */
const lessons=load('sm_lessons',[]);
if(!lessons.some(l=>l.src==='v28-cfg')){
  lessons.push({t:'CFG/seed/passos: seed repete estilo; CFG alto segue o prompt à risca, baixo liberta. Serviço grátis só expõe seed/modelo.',at:Date.now(),src:'v28-cfg'});
  lessons.push({t:'Arte programada por código (canvas+seed) é grátis e instantânea; rotular sempre programado vs modelo IA.',at:Date.now(),src:'v28-cfg'});
  save('sm_lessons',lessons.slice(-80));
}
document.querySelectorAll('.small').forEach(el=>{if(/· v\d+$/.test(el.textContent.trim()))el.textContent!== '· v51' && (el.textContent='· v51');});
})();
