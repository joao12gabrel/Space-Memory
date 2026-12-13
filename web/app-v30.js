/* Space Memory v30 — mais APIs grátis ao lado do Groq (Definições só).
   Verificado 2026-12-13: Cerebras free ~1M tokens/dia (contexto 8K);
   SambaNova free 20 req/dia por modelo, 200K tokens/dia; Mistral free
   com créditos mensais (limites na consola); Gemini free tier (Google
   pode usar dados grátis p/ melhorar produtos; limites no AI Studio);
   Hugging Face crédito pequeno mensal; Together é trial, não free tier.
   Chaves só neste aparelho, nunca por chat. CORS pode bloquear alguns
   no browser — botão Testar diz a verdade e o router salta p/ reserva. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const APIS=[
 {id:'cerebras',key:'cerebrasKey',name:'⚡ Cerebras',model:'GPT-OSS 120B / Llama',quota:'Grátis ~1M tokens/dia, muito rápido, contexto 8K. Chave em cloud.cerebras.ai',url:'https://api.cerebras.ai/v1/chat/completions',m:'gpt-oss-120b'},
 {id:'sambanova',key:'sambanovaKey',name:'🦙 SambaNova',model:'Llama 3.3 70B',quota:'Grátis 20 pedidos/dia por modelo, 200K tokens/dia. Chave em cloud.sambanova.ai',url:'https://api.sambanova.ai/v1/chat/completions',m:'Meta-Llama-3.3-70B-Instruct'},
 {id:'mistral',key:'mistralKey',name:'🇫🇷 Mistral',model:'Mistral Small',quota:'Plano free com créditos mensais; limites na consola. Chave em console.mistral.ai',url:'https://api.mistral.ai/v1/chat/completions',m:'mistral-small-latest'},
 {id:'gemini',key:'geminiKey',name:'✨ Gemini (Google AI Studio)',model:'Gemini 2.5 Flash',quota:'Free tier sem cartão; Google pode usar dados grátis p/ melhorar produtos. Chave em aistudio.google.com',url:'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',m:'gemini-2.5-flash'},
 {id:'huggingface',key:'hfKey',name:'🤗 Hugging Face',model:'Llama 3.3 70B',quota:'Crédito mensal pequeno na conta free. Token em huggingface.co/settings/tokens',url:'https://router.huggingface.co/v1/chat/completions',m:'meta-llama/Llama-3.3-70B-Instruct'},
 {id:'together',key:'togetherKey',name:'🤝 Together',model:'Llama 3.3 70B Turbo',quota:'Trial com créditos, não é free tier permanente. Chave em api.together.ai',url:'https://api.together.xyz/v1/chat/completions',m:'meta-llama/Llama-3.3-70B-Instruct-Turbo'}
];
new MutationObserver(()=>{
  const sheet=$('settingsSheet');if(!sheet||$('v30apis'))return;
  const cfg=load('sm_providers',{});
  const card=document.createElement('div');card.id='v30apis';card.className='card';
  card.innerHTML='<h3>🔌 Mais APIs grátis (ao lado do Groq)</h3>'+
   '<p class="small">Cola a chave de cada uma — fica só neste aparelho, nunca a envies por chat. O router usa-as como reserva automática.</p>'+
   APIS.map(a=>'<div style="margin:12px 0"><b>'+a.name+'</b> <span class="small">'+a.model+'</span>'+
    '<p class="small" style="margin:2px 0">'+a.quota+'</p>'+
    '<div style="display:flex;gap:8px"><input type="password" id="k_'+a.id+'" placeholder="chave…" value="'+esc(cfg[a.key]||'')+'" style="flex:1;min-height:48px">'+
    '<button class="btn secondary" data-test="'+a.id+'" style="min-height:48px">Testar</button></div>'+
    '<p class="small" id="s_'+a.id+'">'+(cfg[a.key]?'🟢 chave guardada':'⚪ sem chave')+'</p></div>').join('')+
   '<button class="btn" id="v30save" style="width:100%;min-height:52px">Guardar chaves</button>';
  sheet.appendChild(card);
  /* opções no seletor de modelos */
  const sel=$('provSel');
  if(sel)APIS.forEach(a=>{if(![...sel.options].some(o=>o.value===a.id)){
    const o=document.createElement('option');o.value=a.id;o.textContent=a.name.replace(/^[^ ]+ /,'')+' ('+a.model+')';sel.appendChild(o);}});
  $('v30save').onclick=()=>{
    const c=load('sm_providers',{});
    APIS.forEach(a=>{c[a.key]=$('k_'+a.id).value.trim();
      $('s_'+a.id).textContent=c[a.key]?'🟢 chave guardada':'⚪ sem chave';});
    save('sm_providers',c);$('v30save').textContent='✅ Guardado neste aparelho';
  };
  card.querySelectorAll('[data-test]').forEach(b=>b.onclick=async()=>{
    const a=APIS.find(x=>x.id===b.dataset.test),key=$('k_'+a.id).value.trim(),st=$('s_'+a.id);
    if(!key){st.textContent='⚪ Cola a chave primeiro.';return;}
    st.textContent='A testar…';
    try{
      const r=await fetch(a.url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
        body:JSON.stringify({model:a.m,messages:[{role:'user',content:'Responde só: ok'}],max_tokens:8})});
      st.textContent=r.ok?'✅ Funciona neste telemóvel':('😕 Respondeu '+r.status+' — chave/limite/modelo. Reserva automática cobre.');
    }catch(e){st.textContent='😕 Bloqueado no browser (CORS/rede). Fica como reserva via nossa API/Kaggle.';}
  });
}).observe(document.body,{childList:true,subtree:true});

const lessons=load('sm_lessons',[]);
if(!lessons.some(l=>l.src==='v30')){
  lessons.push({t:'APIs grátis: Groq Llama principal; Cerebras rápido 1M tok/dia; SambaNova 20 req/dia; Nemotron OpenRouter; Mistral/Gemini/HF com caveats; Together trial. Router salta quotas.',at:Date.now(),src:'v30'});
  save('sm_lessons',lessons.slice(-80));
}
document.querySelectorAll('.small').forEach(el=>{if(/· v\d+$/.test(el.textContent.trim()))el.textContent!== '· v51' && (el.textContent='· v51');});
})();
