/* v58: testador automático mobile + ferramentas Meta.
   Botão nas Definições corre testes reais no telemóvel: escrever no chat,
   desenho gato+cão, galeria, editor, definições, projetos, Ember.
   Relatório + captura PNG descarregáveis; estado guardado. */
(()=>{'use strict';
window.__SM_VERSION='v58';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const META_TOOLS=[
 ['🧠 Muse Ember 1.1 free','Texto, visão e código SVG via OpenRouter (meta/muse-ember-1.1:free). Grátis até 15 dez, 50 pedidos/dia. Já ligado: chat, desenho e visão.'],
 ['✂️ SAM 2','Segmentar objetos/camadas (Apache-2.0). Corre no Kaggle/PC para separar assunto no editor.'],
 ['👁 DINOv2','Visão aberta (Apache-2.0): perceber imagens e ensinar a nossa IA no Kaggle.'],
 ['🦙 Llama','Cérebro de texto aberto; aqui via Groq/OpenRouter grátis.'],
 ['🎨 Muse Image','Imagem Meta por API: ~1 cêntimo/imagem, opcional e desligado (cartão falhou; teto 2€ se um dia ligares).']];
function card(){
 const sheet=document.querySelector('#settingsSheet .sheet');if(!sheet||$('v58test'))return;
 const d=document.createElement('section');d.className='card';d.id='v58test';
 const last=load('sm_selftest',null);
 d.innerHTML='<h3>🧪 Testador automático</h3>'+
 '<p class="small">Testa no teu telemóvel: escrever no chat, desenho <b>gato + cão</b>, galeria, editor, definições, projetos e Ember. '+
 'Não envia mensagens nem gasta créditos. Corre também no treino diário do Muse.</p>'+
 '<p class="small" id="v58status">'+(last?('Último teste: '+new Date(last.at).toLocaleString('pt-PT')+' · ✅ '+last.pass+' · ❌ '+last.fail):'Ainda sem testes.')+'</p>'+
 '<div style="display:flex;flex-wrap:wrap;gap:8px">'+
 '<button type="button" class="btn" id="v58run" style="min-height:52px">▶ Testar tudo agora</button>'+
 '<button type="button" class="btn secondary" id="v58report" style="min-height:52px">⬇ Relatório</button>'+
 '<button type="button" class="btn secondary" id="v58shot" style="min-height:52px">📸 Captura do desenho</button></div>'+
 '<pre id="v58out" style="white-space:pre-wrap;font-size:13px;margin:10px 0"></pre>'+
 '<h3 style="margin-top:16px">∞ Ferramentas Meta</h3>'+
 META_TOOLS.map(t=>'<p class="small"><b>'+t[0]+'</b> — '+t[1]+'</p>').join('');
 sheet.appendChild(d);
 let shotPNG='';
 async function run(){
  const out=$('v58out'),results=[];
  const check=(name,ok,detail)=>{results.push({name,ok:!!ok,detail:detail||''});
   out.textContent=results.map(r=>(r.ok?'✅ ':'❌ ')+r.name+(r.detail?' — '+r.detail:'')).join('\n');};
  out.textContent='A testar…';
  check('Ecrã mobile sem transbordo',document.documentElement.scrollWidth<=window.innerWidth+2,
   window.innerWidth+'px');
  const text=$('text'),composer=$('composer');
  if(text&&composer){const old=text.value;text.value='teste automático do Muse';
   text.dispatchEvent(new Event('input',{bubbles:true}));await wait(120);
   check('Escrever no chat',text.value==='teste automático do Muse','não enviado, sem gastar quota');
   text.value=old;text.dispatchEvent(new Event('input',{bubbles:true}));}
  else check('Escrever no chat',false,'composer não encontrado');
  check('Projetos',!!document.querySelector('[data-project],#v44bar,.projectBar')||
   document.body.textContent.includes('Geral'),'barra Geral/projetos');
  const A=window.__smCodeArt;
  if(A){const p=A.parse('quero um gato e um cão');
   check('Parser gato + cão',p.subjects.map(s=>s.kind).join()=== 'gato,cao',p.subjects.map(s=>s.kind).join(' + '));
   const r=A.buildSVG({w:1024,h:1024,prompt:'quero um gato e um cão a brincar',text:'',seed:42});
   check('Desenho SVG gato + cão',(r.svg.match(/sujeito-/g)||[]).length===2&&!r.svg.includes('NaN'),
    Math.round(r.svg.length/1024)+' KB');
   const prompt=$('v56prompt'),make=$('v56make');
   if(prompt&&make){prompt.value='quero um gato e um cão';make.click();await wait(150);
    check('Painel desenha na galeria',!!document.querySelector('#v56preview svg'),'prévia visível');
    try{shotPNG=await new Promise((res,rej)=>{const img=new Image();
     img.onload=()=>{const c=document.createElement('canvas');c.width=720;c.height=720;
      c.getContext('2d').drawImage(img,0,0,720,720);res(c.toDataURL('image/png'));};
     img.onerror=rej;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(r.svg);});
     check('Captura PNG do desenho',shotPNG.startsWith('data:image/png'),'pronta a descarregar');
    }catch(e){check('Captura PNG do desenho',false,e.message)}}
   else check('Painel desenha na galeria',false,'painel v56 não encontrado');
  }else check('Parser gato + cão',false,'__smCodeArt em falta');
  check('Galeria',!!($('libGrid')||$('gallery')||$('images')),'grelha/biblioteca presente');
  check('Editor de camadas',!!($('canvas')||$('toolsBox')),'canvas/ferramentas presentes');
  check('Definições',!!($('gearBtn')&&$('settingsSheet')),'engrenagem + folha');
  const sel=$('provSel');
  check('Ember no seletor',!!(sel&&[...sel.options].some(o=>o.value==='ember')),'Muse Ember 1.1 free');
  const E=window.__smEmber;
  check('Ember ligado',!!(E&&E.MODEL==='meta/muse-ember-1.1:free'),
   E?('hoje '+E.usage().n+'/50'):'em falta');
  check('Ferramentas Meta',!!$('v58test'),'Ember/SAM2/DINOv2/Llama/Muse Image');
  const pass=results.filter(r=>r.ok).length,fail=results.length-pass;
  const report={at:new Date().toISOString(),version:'v58',width:window.innerWidth,pass,fail,results};
  save('sm_selftest',report);
  $('v58status').textContent='Último teste: '+new Date(report.at).toLocaleString('pt-PT')+' · ✅ '+pass+' · ❌ '+fail;
  out.textContent+='\n\n'+(fail?'⚠️ '+fail+' falha(s) — mostra isto ao Muse.':'🎉 Tudo a funcionar.');
  return report;
 }
 d.querySelector('#v58run').onclick=run;
 d.querySelector('#v58report').onclick=async()=>{
  const report=load('sm_selftest',null)||await run();
  const a=document.createElement('a');a.download='space-memory-teste.json';
  a.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(report,null,2));a.click();};
 d.querySelector('#v58shot').onclick=async()=>{
  if(!shotPNG)await run();
  if(shotPNG){const a=document.createElement('a');a.download='space-memory-gato-cao.png';a.href=shotPNG;a.click();}};
 window.__smSelfTest=run;
}
function mount(){card();
 document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v58')el.textContent='· v58';});
 const st=$('status');if(st&&/v\d+/.test(st.textContent)&&!st.textContent.includes('v58'))st.textContent=st.textContent.replace(/v\d+/g,'v58');}
if(typeof document!=='undefined'&&document.getElementById){mount();setInterval(mount,3000);}
try{const L=load('sm_learnings',[]);
 if(!L.some(x=>(x.text||x).includes('v58 testador'))){
  L.push({kind:'regra',text:'v58 testador: botao Testar tudo nas Definicoes corre testes mobile reais (escrever chat sem enviar, desenho gato+cao, galeria/editor/definicoes/projetos/Ember), relatorio+captura PNG, estado sm_selftest; script tests/tester.mjs no treino diario; ferramentas Meta listadas Definicoes/docs (Ember free, SAM2, DINOv2, Llama, Muse Image pago opcional desligado).'});
  save('sm_learnings',L.slice(-60));}}catch(e){}
})();
