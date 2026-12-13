/* Space Memory v34 — qualidade gate do Joao:
   1) Congelamento: guardas anti-ciclo nos observers (v26/v27/v33) +
      cartões das Definições preservados entre aberturas (v11).
   2) SVG Pro: cores/detalhe/suavização, paleta median-cut, fusão de
      faixas, grupos com nome de cor, comparar original vs SVG.
   3) Efeitos diretos na galeria (modal) e no editor: sliders + presets,
      rodar/espelhar, guardar nova versão.
   4) Stickman por código: poses, cenas, efeitos, balão, PNG/WebM.
   5) Galeria avançada: ordenar, filtrar por origem, densidade, stats.
   Sem observers de subtree a mutar o DOM (anti-congelamento). */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const css=document.createElement('style');css.textContent=`
.v34card{background:linear-gradient(160deg,#141f0a,#101010);border:1px solid #2f451c;border-radius:18px;padding:12px;margin:10px 0}
.v34card h3{margin:2px 0 8px;color:var(--lime);font-size:16px}
.v34card label{display:block;font-size:13px;margin:8px 0 2px;color:var(--muted)}
.v34card input[type=range]{width:100%;min-height:40px}
.v34card select,.v34card input[type=text]{width:100%;min-height:48px;border-radius:12px;background:#0a0a0a;color:#fff;border:1px solid var(--line);padding:10px;font-size:16px;box-sizing:border-box}
.v34row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.v34row button{flex:1;min-width:44%;min-height:48px}
.v34cmp{position:relative;border-radius:16px;overflow:hidden;background:#000;margin-top:8px}
.v34cmp img{display:block;width:100%}
.v34cmp .top{position:absolute;inset:0}
.v34cmp .tag{position:absolute;top:8px;background:rgba(0,0,0,.7);color:#fff;font-size:11px;font-weight:800;padding:3px 8px;border-radius:8px;z-index:2}
#v34stickCv{width:100%;border-radius:16px;background:#000;display:block;margin-top:8px}
#v34fxCv{width:100%;border-radius:16px;background:#000;display:none;margin-top:8px}
.libCard{border-radius:18px;overflow:hidden}
.libCard .cap{padding:8px 10px}
#v34galBar{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}
#v34galBar select{flex:1;min-width:30%;min-height:48px;border-radius:12px;background:#101010;color:#fff;border:1px solid var(--line);padding:8px;font-size:14px}
#v34galStats{font-size:12px;color:var(--muted);margin:2px 0 6px}`;
document.head.appendChild(css);

/* ================= SVG Pro ================= */
function medianCutPalette(px,nColors){
  let boxes=[px];
  while(boxes.length<nColors){
    let bi=-1,br=-1,bc=0;
    boxes.forEach((box,i)=>{
      if(box.length<2)return;
      const mn=[255,255,255],mx=[0,0,0];
      box.forEach(p=>{for(let c=0;c<3;c++){if(p[c]<mn[c])mn[c]=p[c];if(p[c]>mx[c])mx[c]=p[c];}});
      const r=Math.max(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]);
      if(r>br){br=r;bi=i;bc=[mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]].indexOf(r);}
    });
    if(bi<0)break;
    const box=boxes.splice(bi,1)[0].sort((a,b)=>a[bc]-b[bc]);
    const mid=box.length>>1;
    boxes.push(box.slice(0,mid),box.slice(mid));
  }
  return boxes.filter(b=>b.length).map(box=>{
    const s=[0,0,0];box.forEach(p=>{s[0]+=p[0];s[1]+=p[1];s[2]+=p[2];});
    return s.map(v=>Math.round(v/box.length));
  });
}
function colorName(c){
  const[r,g,b]=c,mx=Math.max(r,g,b),mn=Math.min(r,g,b);
  if(mx<40)return'preto';if(mn>215)return'branco';if(mx-mn<24)return'cinzento';
  if(r>g&&r>b)return g>b+40?'laranja':'vermelho';
  if(g>r&&g>b)return'verde';
  if(b>r&&b>g)return r>g+30?'roxo':'azul';
  return'amarelo';
}
function vectorizePro(srcCanvas,opts){
  const S=opts.detail,small=document.createElement('canvas');
  small.width=S;small.height=S;
  const sx=small.getContext('2d');
  if(opts.smooth>0){
    const t=document.createElement('canvas');
    const f=Math.max(8,Math.round(S/(1+opts.smooth*1.6)));
    t.width=f;t.height=f;t.getContext('2d').drawImage(srcCanvas,0,0,f,f);
    sx.imageSmoothingEnabled=true;sx.drawImage(t,0,0,S,S);
  }else sx.drawImage(srcCanvas,0,0,S,S);
  const data=sx.getImageData(0,0,S,S).data;
  const px=[];for(let i=0;i<data.length;i+=4)px.push([data[i],data[i+1],data[i+2]]);
  const pal=medianCutPalette(px,opts.colors);
  const grid=new Int16Array(S*S);
  for(let i=0;i<S*S;i++){
    let best=1e12,bi=0;const p=px[i];
    pal.forEach((c,ci)=>{const d=(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2;
      if(d<best){best=d;bi=ci;}});
    grid[i]=bi;
  }
  /* filtro de maioria 3x3 (suavização): limpa ruído, formas maiores */
  if(opts.smooth>0){
    for(let pass=0;pass<opts.smooth;pass++){
      const src=Int16Array.from(grid);
      for(let y=1;y<S-1;y++)for(let x=1;x<S-1;x++){
        const cnt={};let bv=src[y*S+x],bn=0;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
          const v=src[(y+dy)*S+x+dx];cnt[v]=(cnt[v]||0)+1;
          if(cnt[v]>bn){bn=cnt[v];bv=v;}}
        if(bn>=5)grid[y*S+x]=bv;
      }
    }
  }
  /* fusão vertical de faixas iguais -> rects maiores, SVG leve */
  const groups=pal.map(()=>[]);
  const open=new Map();
  for(let y=0;y<=S;y++){
    const runs=[];
    if(y<S){let run=grid[y*S],start=0;
      for(let x=1;x<=S;x++){const v=x<S?grid[y*S+x]:-1;
        if(v!==run){runs.push([run,start,x-start]);run=v;start=x;}}}
    const seen=new Set();
    runs.forEach(([ci,x,w])=>{
      const k=ci+':'+x+':'+w;seen.add(k);
      if(open.has(k))open.get(k).h++;
      else open.set(k,{ci,x,y,w,h:1});
    });
    [...open.keys()].forEach(k=>{
      if(!seen.has(k)){const r=open.get(k);open.delete(k);
        groups[r.ci].push('<rect x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.h+'"/>');}
    });
  }
  const hex=c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');
  const names={};
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+S+' '+S+'">'+
    groups.map((g,i)=>{
      const base=colorName(pal[i]);names[base]=(names[base]||0)+1;
      const nm=base+(names[base]>1?'-'+names[base]:'');
      return '<g id="'+nm+'" fill="'+hex(pal[i])+'">'+g.join('')+'</g>';
    }).join('')+'</svg>';
  return {svg,rects:groups.reduce((a,g)=>a+g.length,0),colors:pal.length};
}
window.__smVectorizePro=vectorizePro;

function injectSvgPro(){
  const ed=$('v14editor');if(!ed||$('v34svg'))return;
  const box=document.createElement('div');box.id='v34svg';box.className='v34card';
  box.innerHTML='<h3>✒️ SVG Pro — imitar a imagem por código</h3>'+
   '<label>Cores: <b id="v34colV">16</b> (mais = mais fiel)</label>'+
   '<input type="range" id="v34col" min="4" max="32" step="1" value="16">'+
   '<label>Detalhe: <b id="v34detV">160</b></label>'+
   '<input type="range" id="v34det" min="80" max="240" step="10" value="160">'+
   '<label>Suavização: <b id="v34smoV">1</b> (tira ruído, formas limpas)</label>'+
   '<input type="range" id="v34smo" min="0" max="3" step="1" value="1">'+
   '<div class="v34row"><button class="btn" id="v34go">✒️ Vetorizar Pro</button>'+
   '<button class="btn secondary" id="v34code">📋 Código SVG</button></div>'+
   '<div class="v34cmp" id="v34cmp" hidden><span class="tag" style="left:8px">ORIGINAL</span>'+
   '<span class="tag" style="right:8px">SVG</span><img id="v34orig" alt="Original">'+
   '<img id="v34vec" class="top" alt="Vetor SVG"></div>'+
   '<label id="v34cmpLab" hidden>Comparar original ↔ SVG</label>'+
   '<input type="range" id="v34cmpR" min="0" max="100" value="50" hidden>'+
   '<p class="small" id="v34svgMsg">Grupos com nome de cor (verde, azul…) editáveis no código. Quanto mais cores/detalhe, mais imita a imagem — ficheiro maior.</p>';
  const tools=$('v28tools');
  if(tools)tools.after(box);else ed.appendChild(box);
  const bind=(id,vid)=>{$(id).oninput=e=>$(vid).textContent=e.target.value;};
  bind('v34col','v34colV');bind('v34det','v34detV');bind('v34smo','v34smoV');
  let lastSvg='';
  $('v34go').onclick=()=>{
    const cv=$('v14canvas');
    if(!cv){$('v34svgMsg').textContent='Abre uma imagem no editor primeiro.';return;}
    $('v34svgMsg').textContent='A vetorizar…';
    setTimeout(()=>{
      try{
        const t0=performance.now();
        const r=vectorizePro(cv,{colors:+$('v34col').value,detail:+$('v34det').value,smooth:+$('v34smo').value});
        lastSvg=r.svg;window.__smLastSvg=r.svg;
        $('v34orig').src=cv.toDataURL('image/jpeg',.85);
        $('v34vec').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(r.svg);
        $('v34cmp').hidden=false;$('v34cmpLab').hidden=false;$('v34cmpR').hidden=false;
        const set=()=>{$('v34vec').style.clipPath='inset(0 0 0 '+$('v34cmpR').value+'%)';};
        $('v34cmpR').oninput=set;set();
        $('v34svgMsg').textContent='✅ SVG com '+r.colors+' cores e '+r.rects+' formas ('+
          Math.round(r.svg.length/1024)+' KB, '+Math.round(performance.now()-t0)+' ms). Arrasta o comparar para ver a imitação.';
      }catch(e){$('v34svgMsg').textContent='😕 Não consegui vetorizar (imagem protegida?). Guarda na galeria e edita a cópia.';}
    },30);
  };
  $('v34code').onclick=()=>{
    if(!lastSvg){$('v34go').click();setTimeout(()=>{if(window.__smOpenSvgViewer&&lastSvg)window.__smOpenSvgViewer(lastSvg);},600);return;}
    if(window.__smOpenSvgViewer)window.__smOpenSvgViewer(lastSvg);
  };
}

/* ================= Efeitos diretos (modal galeria) ================= */
const FX=[['bri','Brilho',50,150,100],['con','Contraste',50,150,100],
  ['sat','Saturação',0,200,100],['hue','Matiz',-180,180,0],['blur','Desfoque',0,8,0]];
function injectEffects(){
  const modal=$('imgModal');if(!modal||$('v34fx'))return;
  const box=document.createElement('div');box.id='v34fx';box.className='v34card';
  box.innerHTML='<h3>🎨 Efeitos — editar já aqui</h3><canvas id="v34fxCv" width="900" height="900"></canvas>'+
   FX.map(([id,n,mn,mx,v])=>'<label>'+n+': <b id="v34fx_'+id+'v">'+v+'</b></label>'+
     '<input type="range" id="v34fx_'+id+'" min="'+mn+'" max="'+mx+'" value="'+v+'">').join('')+
   '<div class="v34row"><button class="btn secondary" data-preset="vivo">🌈 Vivo</button>'+
   '<button class="btn secondary" data-preset="pb">⚫ Preto e branco</button>'+
   '<button class="btn secondary" data-preset="quente">🌅 Quente</button>'+
   '<button class="btn secondary" data-preset="frio">❄️ Frio</button></div>'+
   '<div class="v34row"><button class="btn secondary" id="v34rot">🔄 Rodar</button>'+
   '<button class="btn secondary" id="v34flip">↔️ Espelhar</button>'+
   '<button class="btn secondary" id="v34fxReset">↩️ Repor</button></div>'+
   '<div class="v34row"><button class="btn" id="v34fxSave">💾 Guardar editada na galeria</button></div>'+
   '<p class="small" id="v34fxMsg">Mexe nos sliders e vê ao vivo. Guardar cria uma nova versão — a original fica.</p>';
  modal.appendChild(box);
  let rot=0,flip=1,imgEl=null;
  const vals=()=>Object.fromEntries(FX.map(([id])=>[id,+$('v34fx_'+id).value]));
  function draw(){
    const src=$('modalImg')&&$('modalImg').src;if(!src)return;
    const cv=$('v34fxCv'),x=cv.getContext('2d'),v=vals();
    const paint=img=>{
      cv.style.display='block';
      x.save();x.clearRect(0,0,900,900);x.fillStyle='#000';x.fillRect(0,0,900,900);
      x.filter='brightness('+v.bri+'%) contrast('+v.con+'%) saturate('+v.sat+'%) hue-rotate('+v.hue+'deg) blur('+v.blur+'px)';
      x.translate(450,450);x.rotate(rot*Math.PI/180);x.scale(flip,1);
      const s=Math.max(900/img.width,900/img.height);
      x.drawImage(img,-img.width*s/2,-img.height*s/2,img.width*s,img.height*s);
      x.restore();x.filter='none';
    };
    if(imgEl&&imgEl.dataset.src===src){paint(imgEl);return;}
    const img=new Image();img.crossOrigin='anonymous';img.dataset.src=src;
    img.onload=()=>{imgEl=img;paint(img);};
    img.onerror=()=>{const i2=new Image();i2.dataset.src=src;
      i2.onload=()=>{imgEl=i2;paint(i2);
        $('v34fxMsg').textContent='Pré-visualização ok; guardar pode estar protegido pelo serviço.';};
      i2.src=src;};
    img.src=src;
  }
  FX.forEach(([id])=>{$('v34fx_'+id).oninput=e=>{$('v34fx_'+id+'v').textContent=e.target.value;draw();};});
  const setFx=o=>{FX.forEach(([id,,,d])=>{const v=o[id]!=null?o[id]:d;
    $('v34fx_'+id).value=v;$('v34fx_'+id+'v').textContent=v;});draw();};
  box.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{
    const p=b.dataset.preset;
    if(p==='vivo')setFx({bri:108,con:118,sat:165});
    if(p==='pb')setFx({sat:0,con:122});
    if(p==='quente')setFx({bri:106,sat:125,hue:-14});
    if(p==='frio')setFx({bri:102,sat:110,hue:22});
  });
  $('v34rot').onclick=()=>{rot=(rot+90)%360;draw();};
  $('v34flip').onclick=()=>{flip*=-1;draw();};
  $('v34fxReset').onclick=()=>{rot=0;flip=1;setFx({});};
  $('v34fxSave').onclick=()=>{
    draw();
    setTimeout(()=>{
      try{
        const url=$('v34fxCv').toDataURL('image/jpeg',.88);
        const cap=($('modalCap')||{}).textContent||'imagem';
        if(window.__smAddToLibrary)window.__smAddToLibrary(url,cap+' (efeitos)','efeitos');
        $('v34fxMsg').textContent='✅ Editada guardada na galeria como nova versão.';
      }catch(e){$('v34fxMsg').textContent='😕 Guardar protegido pelo serviço — abre no editor de camadas.';}
    },120);
  };
  /* desenha quando o modal abre com imagem nova (clique, sem observer) */
  document.addEventListener('click',e=>{
    if(e.target.closest&&e.target.closest('.libCard'))setTimeout(()=>{rot=0;flip=1;imgEl=null;draw();},250);
  },true);
}

/* ================= Stickman por código ================= */
const POSES={
  pe:{cabeca:[0,-150],pescoco:[0,-105],anca:[0,-20],cotE:[-52,-58],maoE:[-70,-6],cotD:[52,-58],maoD:[70,-6],joeE:[-30,55],peE:[-38,128],joeD:[30,55],peD:[38,128]},
  acenar:{cabeca:[0,-150],pescoco:[0,-105],anca:[0,-20],cotE:[-52,-58],maoE:[-70,-6],cotD:[58,-128],maoD:[86,-178],joeE:[-30,55],peE:[-38,128],joeD:[30,55],peD:[38,128]},
  correr:{cabeca:[26,-148],pescoco:[18,-104],anca:[0,-22],cotE:[-38,-66],maoE:[-8,-30],cotD:[58,-84],maoD:[30,-42],joeE:[-58,28],peE:[-96,74],joeD:[52,42],peD:[88,108]},
  saltar:{cabeca:[0,-168],pescoco:[0,-122],anca:[0,-44],cotE:[-66,-150],maoE:[-96,-196],cotD:[66,-150],maoD:[96,-196],joeE:[-44,18],peE:[-70,78],joeD:[44,18],peD:[70,78]},
  sentado:{cabeca:[0,-132],pescoco:[0,-88],anca:[0,-8],cotE:[-50,-42],maoE:[-58,8],cotD:[50,-42],maoD:[58,8],joeE:[-66,26],peE:[-66,104],joeD:[66,26],peD:[66,104]},
  dancar:{cabeca:[-12,-152],pescoco:[-6,-106],anca:[8,-20],cotE:[-70,-118],maoE:[-104,-84],cotD:[44,-52],maoD:[88,-18],joeE:[-48,44],peE:[-84,112],joeD:[26,58],peD:[64,122]}
};
function drawStick(ctx,W,H,pose,scene,fx,text,t){
  const cx=W/2,ground=H*0.78,bounce=pose==='saltar'?-Math.abs(Math.sin(t/280))*46:
    pose==='correr'?-Math.abs(Math.sin(t/150))*14:pose==='dancar'?-Math.abs(Math.sin(t/220))*20:0;
  const cy=ground+bounce;
  /* cena */
  const sky=ctx.createLinearGradient(0,0,0,H);
  if(scene==='praia'){sky.addColorStop(0,'#7dd3fc');sky.addColorStop(.62,'#bae6fd');sky.addColorStop(.63,'#fde68a');sky.addColorStop(1,'#f59e0b');}
  else if(scene==='espaco'){sky.addColorStop(0,'#020617');sky.addColorStop(1,'#1e1b4b');}
  else if(scene==='quarto'){sky.addColorStop(0,'#292524');sky.addColorStop(1,'#44403c');}
  else{sky.addColorStop(0,'#0f172a');sky.addColorStop(.7,'#164e63');sky.addColorStop(1,'#111827');}
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  if(scene==='espaco'||scene==='lisboa'){
    ctx.fillStyle='#fff';
    for(let i=0;i<90;i++){const x=(i*137)%W,y=(i*89)%(H*.6);
      ctx.globalAlpha=.35+((i*7)%10)/16;ctx.beginPath();ctx.arc(x,y,2,0,7);ctx.fill();}
    ctx.globalAlpha=1;
  }
  if(scene==='lisboa'){
    ctx.fillStyle='#fbbf24';ctx.beginPath();ctx.arc(W*.82,H*.14,42,0,7);ctx.fill();
    for(let i=0;i<7;i++){const bw=W/7,bh=120+((i*53)%130);
      ctx.fillStyle=i%2?'#1f2937':'#111827';ctx.fillRect(i*bw,ground-bh,bw-6,bh);
      ctx.fillStyle='#fde68a';
      for(let wy=ground-bh+18;wy<ground-16;wy+=30)for(let wx=i*bw+12;wx<i*bw+bw-20;wx+=26)
        if((wx+wy)%3)ctx.fillRect(wx,wy,10,13);}
    ctx.fillStyle='#374151';ctx.fillRect(0,ground,W,H-ground);
  }
  if(scene==='praia'){
    ctx.fillStyle='#fbbf24';ctx.beginPath();ctx.arc(W*.16,H*.14,48,0,7);ctx.fill();
    ctx.fillStyle='#0ea5e9';ctx.fillRect(0,H*.5,W,H*.13);
    ctx.strokeStyle='#fff';ctx.lineWidth=5;
    for(let i=0;i<4;i++){ctx.beginPath();
      for(let x=0;x<=W;x+=24)ctx.lineTo(x,H*.52+i*26+Math.sin(x/46+t/320+i)*7);ctx.stroke();}
  }
  if(scene==='espaco'){
    ctx.fillStyle='#a6f750';ctx.beginPath();ctx.arc(W*.8,H*.18,54,0,7);ctx.fill();
    ctx.strokeStyle='#f58220';ctx.lineWidth=10;
    ctx.beginPath();ctx.ellipse(W*.8,H*.18,96,26,-.35,0,7);ctx.stroke();
    ctx.fillStyle='#334155';ctx.beginPath();ctx.ellipse(cx,ground+44,W*.46,66,0,0,7);ctx.fill();
  }
  if(scene==='quarto'){
    ctx.fillStyle='#78350f';ctx.fillRect(0,ground,W,H-ground);
    ctx.fillStyle='#0ea5e9';ctx.fillRect(W*.08,H*.1,W*.3,H*.3);
    ctx.strokeStyle='#e7e5e4';ctx.lineWidth=8;ctx.strokeRect(W*.08,H*.1,W*.3,H*.3);
    ctx.fillStyle='#7c2d12';ctx.fillRect(W*.62,ground-86,W*.3,86);
  }
  /* efeitos atrás */
  if(fx==='velocidade'){
    ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=7;ctx.lineCap='round';
    for(let i=0;i<9;i++){const y=cy-190+i*42,x=cx-150-((t/3+i*70)%190);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+92,y);ctx.stroke();}
  }
  if(fx==='estrelas'||fx==='coracoes'){
    ctx.font='44px system-ui';ctx.textAlign='center';
    for(let i=0;i<10;i++){const x=cx-230+((i*97)%460),
      y=cy-300+((i*61+t/9)%330);
      ctx.fillText(fx==='estrelas'?'⭐':'❤️',x,y);}
  }
  /* stickman: fato teal, gorro vermelho, sapatos vermelhos */
  const P=POSES[pose]||POSES.pe;
  const J={};Object.entries(P).forEach(([k,[x,y]])=>J[k]=[cx+x*1.55,cy+y*1.55]);
  const line=(a,b,w2,col)=>{ctx.strokeStyle=col;ctx.lineWidth=w2;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();};
  ctx.fillStyle='rgba(0,0,0,.35)';
  ctx.beginPath();ctx.ellipse(cx,ground+16,120,20,0,0,7);ctx.fill();
  line(J.pescoco,J.anca,34,'#0f766e');
  line(J.pescoco,J.cotE,24,'#0f766e');line(J.cotE,J.maoE,20,'#115e59');
  line(J.pescoco,J.cotD,24,'#0f766e');line(J.cotD,J.maoD,20,'#115e59');
  line(J.anca,J.joeE,26,'#134e4a');line(J.joeE,J.peE,22,'#134e4a');
  line(J.anca,J.joeD,26,'#134e4a');line(J.joeD,J.peD,22,'#134e4a');
  [J.maoE,J.maoD].forEach(m=>{ctx.fillStyle='#fcd9b8';ctx.beginPath();ctx.arc(m[0],m[1],17,0,7);ctx.fill();});
  [J.peE,J.peD].forEach(p=>{ctx.fillStyle='#dc2626';
    ctx.beginPath();ctx.ellipse(p[0]+10,p[1]+4,30,15,0,0,7);ctx.fill();});
  ctx.fillStyle='#fff7ed';ctx.beginPath();ctx.arc(J.cabeca[0],J.cabeca[1],58,0,7);ctx.fill();
  ctx.fillStyle='#dc2626';ctx.beginPath();
  ctx.arc(J.cabeca[0],J.cabeca[1]-16,58,Math.PI,0);ctx.fill();
  ctx.fillRect(J.cabeca[0]-62,J.cabeca[1]-24,124,17);
  ctx.beginPath();ctx.arc(J.cabeca[0],J.cabeca[1]-78,17,0,7);ctx.fill();
  ctx.fillStyle='#111';
  ctx.beginPath();ctx.arc(J.cabeca[0]-20,J.cabeca[1]+2,6,0,7);ctx.fill();
  ctx.beginPath();ctx.arc(J.cabeca[0]+20,J.cabeca[1]+2,6,0,7);ctx.fill();
  ctx.strokeStyle='#111';ctx.lineWidth=5;ctx.beginPath();
  ctx.arc(J.cabeca[0],J.cabeca[1]+14,24,.15*Math.PI,.85*Math.PI);ctx.stroke();
  if(text){
    ctx.font='800 40px system-ui';
    const tw=Math.min(W-90,ctx.measureText(text).width+52);
    const bx=cx-tw/2+40,by=cy-430;
    ctx.fillStyle='#fff';
    ctx.beginPath();ctx.roundRect?ctx.roundRect(bx,by,tw,76,24):ctx.rect(bx,by,tw,76);ctx.fill();
    ctx.beginPath();ctx.moveTo(cx+30,by+76);ctx.lineTo(cx+66,by+76);ctx.lineTo(cx+38,by+116);ctx.closePath();ctx.fill();
    ctx.fillStyle='#111';ctx.textAlign='center';
    ctx.fillText(text.slice(0,34),bx+tw/2,by+50,tw-28);
  }
}
function injectStickman(){
  const gal=$('galActions');if(!gal||$('v34stick'))return;
  const box=document.createElement('div');box.id='v34stick';box.className='v34card';
  box.innerHTML='<h3>🧍 Stickman por código</h3>'+
   '<label>Pose</label><select id="v34pose"><option value="pe">De pé</option>'+
   '<option value="acenar">A acenar</option><option value="correr">A correr</option>'+
   '<option value="saltar">A saltar</option><option value="sentado">Sentado</option>'+
   '<option value="dancar">A dançar</option></select>'+
   '<label>Cena</label><select id="v34scene"><option value="lisboa">Lisboa à noite</option>'+
   '<option value="praia">Praia</option><option value="espaco">Espaço</option>'+
   '<option value="quarto">Quarto</option></select>'+
   '<label>Efeitos</label><select id="v34fxSel"><option value="">Sem efeitos</option>'+
   '<option value="velocidade">💨 Linhas de velocidade</option>'+
   '<option value="estrelas">⭐ Estrelas</option><option value="coracoes">❤️ Corações</option></select>'+
   '<label>Balão de fala</label><input type="text" id="v34speech" placeholder="Ex.: Olá, eu sou o Space!">'+
   '<canvas id="v34stickCv" width="720" height="1280"></canvas>'+
   '<div class="v34row"><button class="btn" id="v34stickSave">💾 Guardar PNG na galeria</button>'+
   '<button class="btn secondary" id="v34stickVid">🎬 Vídeo WebM (3s)</button></div>'+
   '<p class="small" id="v34stickMsg">Desenhado 100% por código — grátis, sem limites, sempre funciona no Android.</p>';
  const adv=$('v28adv');
  if(adv)adv.after(box);else gal.after(box);
  const cv=$('v34stickCv'),x=cv.getContext('2d');
  let raf=null;
  const draw=t=>drawStick(x,720,1280,$('v34pose').value,$('v34scene').value,
    $('v34fxSel').value,$('v34speech').value.trim(),t||0);
  const animate=()=>{cancelAnimationFrame(raf);
    const t0=performance.now();
    const frame=now=>{draw(now-t0);raf=requestAnimationFrame(frame);};
    raf=requestAnimationFrame(frame);
    setTimeout(()=>cancelAnimationFrame(raf),6000);};
  ['v34pose','v34scene','v34fxSel'].forEach(id=>$(id).onchange=animate);
  $('v34speech').oninput=()=>draw(0);
  draw(0);
  $('v34stickSave').onclick=()=>{
    draw(400);
    const url=cv.toDataURL('image/jpeg',.9);
    if(window.__smAddToLibrary)window.__smAddToLibrary(url,
      'Stickman '+$('v34pose').value+' · '+$('v34scene').value,'stickman código');
    $('v34stickMsg').textContent='✅ Stickman guardado na galeria.';
  };
  $('v34stickVid').onclick=()=>{
    if(!cv.captureStream||!window.MediaRecorder){
      $('v34stickMsg').textContent='Este browser não grava vídeo do canvas — o PNG funciona ✅';return;}
    $('v34stickMsg').textContent='🎬 A gravar 3 segundos…';
    const rec=new MediaRecorder(cv.captureStream(30),{mimeType:'video/webm'}),ch=[];
    rec.ondataavailable=e=>ch.push(e.data);
    rec.onstop=()=>{const a=document.createElement('a');
      a.download='stickman-space-memory.webm';
      a.href=URL.createObjectURL(new Blob(ch,{type:'video/webm'}));a.click();
      $('v34stickMsg').textContent='🎬 Vídeo stickman descarregado (WebM).';};
    rec.start();const t0=performance.now();
    (function fr(now){draw(now-t0);if(now-t0<3000)requestAnimationFrame(fr);else rec.stop();})(t0);
  };
}

/* ================= Galeria avançada ================= */
function injectGalleryBar(){
  const grid=$('libGrid');if(!grid||$('v34galBar'))return;
  const bar=document.createElement('div');bar.id='v34galBar';
  bar.innerHTML='<select id="v34sort" aria-label="Ordenar">'+
   '<option value="recent">🕐 Mais recentes</option><option value="old">🕐 Mais antigas</option>'+
   '<option value="name">🔤 Nome A–Z</option></select>'+
   '<select id="v34src" aria-label="Origem"><option value="">Todas as origens</option></select>'+
   '<select id="v34dens" aria-label="Densidade"><option value="2">Grelha 2</option>'+
   '<option value="3">Grelha 3</option><option value="1">Grelha 1 (grande)</option></select>';
  const stats=document.createElement('p');stats.id='v34galStats';
  grid.before(bar);bar.after(stats);
  const apply=()=>{
    const items=load('sm_library',[]);
    const srcSel=$('v34src'),cur=srcSel.value;
    const sources=[...new Set(items.map(i=>i.source||'estúdio'))];
    if(srcSel.options.length!==sources.length+1){
      srcSel.innerHTML='<option value="">Todas as origens</option>'+
        sources.map(s=>'<option'+(s===cur?' selected':'')+'>'+esc(s)+'</option>').join('');
    }
    const cards=[...grid.querySelectorAll('.libCard')];
    const byPrompt=new Map(items.map(i=>[i.prompt,i]));
    const info=cards.map(card=>{
      const cap=card.querySelector('.cap b');
      const item=byPrompt.get(cap?cap.textContent:'')||{};
      return {card,item};
    });
    const src=srcSel.value;
    info.forEach(({card,item})=>{
      card.style.display=(!src||(item.source||'estúdio')===src)?'':'none';
    });
    const sort=$('v34sort').value;
    info.sort((a,b)=>{
      if(sort==='name')return String(a.item.prompt||'').localeCompare(String(b.item.prompt||''));
      const da=new Date(a.item.date||0),db=new Date(b.item.date||0);
      return sort==='old'?da-db:db-da;
    }).forEach(({card})=>grid.appendChild(card));
    grid.style.gridTemplateColumns='repeat('+$('v34dens').value+',1fr)';
    const favs=items.filter(i=>i.fav).length;
    stats.textContent=items.length+' imagens · '+sources.length+' origens · '+favs+' favoritos ⭐';
  };
  ['v34sort','v34src','v34dens'].forEach(id=>$(id).onchange=apply);
  apply();
  /* reaplica quando a biblioteca muda, com guarda anti-ciclo */
  let lastCount=-1;
  setInterval(()=>{
    const n=load('sm_library',[]).length;
    if(n!==lastCount){lastCount=n;apply();}
  },2500);
}

/* ================= arranque sem observers pesados ================= */
function boot(){
  injectSvgPro();injectEffects();injectStickman();injectGalleryBar();
}
boot();
let tries=0;
const iv=setInterval(()=>{boot();if(++tries>30)clearInterval(iv);},1000);
document.addEventListener('click',()=>setTimeout(boot,150),true);

document.querySelectorAll('.small').forEach(el=>{
  if(/· v\d+$/.test(el.textContent.trim()))el.textContent='· v34';});
const st=$('status');if(st)st.textContent=st.textContent.replace(/v\d+/,'v34');
if('serviceWorker' in navigator){
  navigator.serviceWorker.getRegistration().then(r=>{if(r)r.update();}).catch(()=>{});
}
/* treino: lições v34 */
const lessons=load('sm_lessons',[]);
[['svg-pro','SVG Pro: mais cores/detalhe imita melhor a imagem; suavização limpa ruído; grupos têm nome de cor e são editáveis no código.'],
 ['efeitos','Efeitos diretos na galeria: sliders ao vivo, presets Vivo/PB/Quente/Frio, guardar cria nova versão sem perder a original.'],
 ['stickman','Stickman por código: poses, cenas e efeitos desenhados em canvas, grátis e sem limites; PNG e WebM no Android.'],
 ['anti-congelamento','Nunca mutar DOM dentro de MutationObserver sem guarda: classList.add repetido gera mutações e congela a página.']]
 .forEach(([src,t])=>{if(!lessons.some(l=>l.src==='v34-'+src))
   lessons.push({t,at:Date.now(),src:'v34-'+src});});
save('sm_lessons',lessons.slice(-80));
})();
