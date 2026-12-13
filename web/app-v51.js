/* v51 hotfix: fim do loop de mutações/loading; memória primária no telemóvel.
   Render grátis tem disco efémero: ao adormecer/reiniciar perde ficheiros
   locais. Por isso a memória verdadeira vive no localStorage do aparelho;
   o Render é só router + cache de aprendizagem. Backup exportável e
   sincronização de lições quando o servidor está acordado. */
(()=>{'use strict';const $=id=>document.getElementById(id);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
/* versão guardada: só escreve se mudar (nunca gerar mutações em ciclo) */
document.querySelectorAll('#statusBtn .small').forEach(el=>{if(el.textContent!=='· v51')el.textContent!== '· v51' && (el.textContent='· v51');});
/* watchdog: nenhum overlay de loading pode ficar preso */
setTimeout(()=>{document.querySelectorAll('.loading,#loading,.splash,#splash').forEach(e=>{e.style.display='none';});},4000);
const KEYS=['sm_memory','sm_memories','sm_learnings','sm_lessons','sm_harness_lessons','sm_references','sm_rules','sm_projects','sm_library','sm_feedback'];
function backupData(){const o={app:'Space Memory',version:51,exportedAt:new Date().toISOString(),data:{}};
 KEYS.forEach(k=>{const v=localStorage.getItem(k);if(v!=null)o.data[k]=v;});return o;}
function exportBackup(){const blob=new Blob([JSON.stringify(backupData(),null,2)],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);
 a.download='space-memory-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
function importBackup(file,msg){file.text().then(t=>{const o=JSON.parse(t);
 if(!o||!o.data)throw new Error('ficheiro inválido');
 Object.entries(o.data).forEach(([k,v])=>{if(KEYS.includes(k))localStorage.setItem(k,v);});
 msg.textContent='✅ Backup restaurado. A recarregar…';setTimeout(()=>location.reload(),700);
}).catch(()=>{msg.textContent='😕 Backup inválido.';});}
/* sincronizar lições com o Render quando acordado (cache, não fonte única) */
async function syncLessons(msg){
 const cfg=load('sm_providers',{});const base=(cfg.apiUrl||'https://space-memory-api.onrender.com').replace(/\/$/,'');
 const lessons=load('sm_learnings',[]).map(x=>typeof x==='string'?x:(x.text||'')).filter(Boolean).slice(-40);
 let sent=0;
 for(const text of lessons.slice(-10)){
  try{const r=await fetch(base+'/learn',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({kind:'sync',text,context:'v51 telemovel'})});if(r.ok)sent++;}catch(e){break;}
 }
 try{const r=await fetch(base+'/export');if(r.ok){const j=await r.json();
  const remote=(j.learnings||[]).map(x=>x.text||'').filter(Boolean);
  const cur=load('sm_learnings',[]);const have=new Set(cur.map(x=>typeof x==='string'?x:x.text));
  let added=0;remote.forEach(text=>{if(!have.has(text)){cur.push({kind:'sync',text});added++;}});
  if(added)save('sm_learnings',cur.slice(-120));
  if(msg)msg.textContent='✅ Sincronizado: '+sent+' enviadas, '+added+' recebidas. Memória principal continua no telemóvel.';
  return;}}catch(e){}
 if(msg)msg.textContent='ℹ️ Render a dormir/indisponível. Sem problema: a memória está guardada no telemóvel.';
}
function card(){
 const sheet=$('settingsSheet')||document.querySelector('#settings,.settings');
 if(!sheet||$('v51memory'))return;
 const box=document.createElement('section');box.id='v51memory';box.className='card';
 box.innerHTML='<h3>🧠 Memória e backup</h3>'+
 '<p class="small">A memória principal vive <b>neste telemóvel</b>. O Render grátis adormece e perde ficheiros locais ao reiniciar, por isso ele é só router e cache — nunca a única cópia.</p>'+
 '<p class="small">Para memória persistente na nuvem (opcional, grátis): cria conta em <b>Supabase</b> ou <b>Neon</b>, cria uma base de dados e cola a ligação nas variáveis do Render (<code>DATABASE_URL</code>). Nunca envies chaves no chat.</p>'+
 '<div style="display:flex;gap:8px;flex-wrap:wrap">'+
 '<button class="btn" id="v51export">⬇ Exportar backup</button>'+
 '<label class="btn secondary" style="padding:12px;border-radius:999px">⬆ Importar<input id="v51import" type="file" accept="application/json" hidden></label>'+
 '<button class="btn secondary" id="v51sync">🔄 Sincronizar lições</button></div>'+
 '<p class="small" id="v51msg"></p>';
 sheet.appendChild(box);
 $('v51export').onclick=exportBackup;
 $('v51import').onchange=e=>{if(e.target.files[0])importBackup(e.target.files[0],$('v51msg'));};
 $('v51sync').onclick=()=>{$('v51msg').textContent='🔄 A sincronizar…';syncLessons($('v51msg'));};
}
card();document.addEventListener('click',()=>setTimeout(card,300),true);
try{const L=load('sm_learnings',[]);const t='v51: Render gratis disco efemero perde ficheiros ao dormir; memoria principal no telemovel localStorage + backup exportavel; Render so router/cache; Supabase/Neon opcional persistente.';
if(!L.some(x=>(x.text||x)===t)){L.push({kind:'sistema',text:t});save('sm_learnings',L.slice(-120));}}catch(e){}
window.__smBackupV51={exportBackup,syncLessons,backupData};
})();
